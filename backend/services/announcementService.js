const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const db = require('../db');

const localPath = process.env.POPUP_SNAPSHOT_PATH || path.join(__dirname, '../runtime/announcement-popups.json');
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const audiences = ['all', 'guests', 'members', 'selected'];
const maxBytes = 650 * 1024;
const png = Buffer.from('89504e470d0a1a0a', 'hex');
let schema;
let writes = Promise.resolve();

async function sharedStorage() {
  if (process.env.NODE_ENV !== 'production' && !process.env.RENDER) return false;
  if (!db.isDbConnected()) throw new Error('Announcement storage unavailable');
  schema ||= db.pool.query(`
    CREATE TABLE IF NOT EXISTS announcement_popups (
      id uuid PRIMARY KEY, settings jsonb NOT NULL, mime text NOT NULL, image bytea NOT NULL
    );
    CREATE TABLE IF NOT EXISTS announcement_popup_dismissals (
      popup_id uuid REFERENCES announcement_popups(id) ON DELETE CASCADE,
      member_id text NOT NULL,
      PRIMARY KEY (popup_id, member_id)
    )
  `).catch(error => { schema = undefined; throw error; });
  await schema;
  return true;
}

async function readLocal() {
  try { return JSON.parse(await fs.readFile(localPath, 'utf8')); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { items: {}, hidden: {} };
  }
}

function changeLocal(change) {
  const pending = writes.then(async () => {
    const state = await readLocal();
    const value = change(state);
    const temporary = localPath + '.' + randomUUID() + '.tmp';
    await fs.mkdir(path.dirname(localPath), { recursive: true });
    try {
      await fs.writeFile(temporary, JSON.stringify(state), { mode: 0o600 });
      await fs.rename(temporary, localPath);
    } finally {
      await fs.unlink(temporary).catch(() => {});
    }
    return value;
  });
  writes = pending.catch(() => {});
  return pending;
}

function parseImage(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(maxBytes / 3) * 4 + 30) return null;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]+={0,2})$/i.exec(value);
  if (!match) return null;
  const [, mime, payload] = match;
  const data = Buffer.from(payload, 'base64');
  if (data.length > maxBytes || data.length < 16) return null;
  const valid = mime === 'image/png' ? data.subarray(0, 8).equals(png) :
    mime === 'image/jpeg' ? data[0] === 255 && data[1] === 216 && data[2] === 255 :
    mime === 'image/webp' && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
  return valid ? { mime, data } : null;
}

function readSettings(body) {
  if (!body || typeof body.name !== 'string' || !body.name.trim() || body.name.length > 120 ||
      typeof body.alt !== 'string' || !body.alt.trim() || body.alt.length > 180 ||
      typeof body.enabled !== 'boolean' || !audiences.includes(body.audience) ||
      typeof body.startsAt !== 'string' || typeof body.endsAt !== 'string') return null;
  const start = Date.parse(body.startsAt);
  const end = Date.parse(body.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  const memberIds = body.audience === 'selected' ? body.memberIds : [];
  if (!Array.isArray(memberIds) || memberIds.length > 200 || (body.audience === 'selected' && !memberIds.length) ||
      !memberIds.every(id => typeof id === 'string' && /^\d{1,16}$/.test(id))) return null;
  return { name: body.name.trim(), alt: body.alt.trim(), startsAt: new Date(start).toISOString(),
    endsAt: new Date(end).toISOString(), audience: body.audience, enabled: body.enabled, memberIds: [...new Set(memberIds)] };
}

function eligible(settings, member, now) {
  return settings.enabled && settings.startsAt <= now && settings.endsAt > now &&
    (settings.audience === 'all' || (settings.audience === 'guests' && !member) ||
    (settings.audience === 'members' && !!member) ||
    (settings.audience === 'selected' && settings.memberIds.includes(member)));
}

function route(handler) {
  return (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    return handler(req, res).catch(error => {
      console.error('[Announcement popup]', error.code || error.name);
      if (!res.headersSent) res.status(503).json({ message: 'Kho thông báo ảnh tạm thời chưa khả dụng.' });
    });
  };
}

function listPublic(item) {
  return { id: item.id, alt: item.settings.alt, endsAt: item.settings.endsAt };
}

async function findEligible(req, withImage = false) {
  const member = req.user?.id ? String(req.user.id) : '';
  const id = req.params.id || null;
  const now = new Date().toISOString();
  if (await sharedStorage()) {
    const result = await db.pool.query(`
      SELECT p.id, p.settings ${withImage ? ', p.mime, p.image' : ''}
      FROM announcement_popups p
      WHERE ($1::uuid IS NULL OR p.id = $1)
        AND p.settings->>'enabled' = 'true'
        AND p.settings->>'startsAt' <= $3 AND p.settings->>'endsAt' > $3
        AND (p.settings->>'audience' = 'all' OR (p.settings->>'audience' = 'guests' AND $2 = '')
             OR (p.settings->>'audience' = 'members' AND $2 <> '')
             OR (p.settings->>'audience' = 'selected' AND (p.settings->'memberIds') ? $2))
        AND NOT EXISTS (SELECT 1 FROM announcement_popup_dismissals d WHERE d.popup_id = p.id AND d.member_id = $2)
      ORDER BY p.settings->>'startsAt' DESC, p.id DESC LIMIT 10
    `, [id, member, now]);
    return result.rows;
  }
  const state = await readLocal();
  return Object.entries(state.items)
    .filter(([key, item]) => (!id || id === key) && eligible(item.settings, member, now) && !state.hidden[key]?.includes(member))
    .map(([key, item]) => ({ id: key, ...item }))
    .sort((a, b) => b.settings.startsAt.localeCompare(a.settings.startsAt) || b.id.localeCompare(a.id)).slice(0, 10);
}

function sendImage(res, item) {
  if (!item) return res.sendStatus(404);
  return res.type(item.mime).send(Buffer.isBuffer(item.image) ? item.image : Buffer.from(item.image, 'base64'));
}

function registerAnnouncementRoutes(app, requireAdmin, limitAdmin, limitDismiss) {
  app.get('/api/admin/announcement-popups', requireAdmin, route(async (_req, res) => {
    const items = await sharedStorage()
      ? (await db.pool.query('SELECT id, settings FROM announcement_popups ORDER BY settings->>\'startsAt\' DESC')).rows
      : Object.entries((await readLocal()).items).map(([id, item]) => ({ id, settings: item.settings }));
    res.json({ items: items.map(({ id, settings }) => ({ id, ...settings })) });
  }));
  app.get('/api/admin/announcement-popups/:id/image', requireAdmin, route(async (req, res) => {
    if (!idPattern.test(req.params.id)) return res.sendStatus(404);
    const item = await sharedStorage()
      ? (await db.pool.query('SELECT mime, image FROM announcement_popups WHERE id = $1', [req.params.id])).rows[0]
      : (await readLocal()).items[req.params.id];
    return sendImage(res, item);
  }));

  async function save(req, res) {
    const id = req.params.id || randomUUID();
    if (!idPattern.test(id)) return res.sendStatus(404);
    const settings = readSettings(req.body);
    const image = parseImage(req.body?.image);
    if (!settings) return res.status(400).json({ message: 'Kiểm tra tên, mô tả ảnh, thời gian và đối tượng nhận.' });
    if ((!req.params.id || req.body.image) && !image) {
      return res.status(400).json({ message: 'Tải ảnh PNG, JPG hoặc WebP hợp lệ, tối đa 650 KB.' });
    }
    let saved;
    if (await sharedStorage()) {
      const result = req.params.id
        ? await db.pool.query('UPDATE announcement_popups SET settings = $2, mime = COALESCE($3, mime), image = COALESCE($4, image) WHERE id = $1', [id, settings, image?.mime, image?.data])
        : await db.pool.query('INSERT INTO announcement_popups (id, settings, mime, image) VALUES ($1, $2, $3, $4)', [id, settings, image.mime, image.data]);
      saved = result.rowCount > 0;
    } else {
      saved = await changeLocal(state => {
        const existing = state.items[id];
        if (req.params.id && !existing) return false;
        state.items[id] = image ? { settings, mime: image.mime, image: image.data.toString('base64') } : { ...existing, settings };
        return true;
      });
    }
    if (!saved) return res.sendStatus(404);
    return res.status(req.params.id ? 200 : 201).json({ item: { id, ...settings } });
  }
  app.post('/api/admin/announcement-popups', requireAdmin, limitAdmin, route(save));
  app.put('/api/admin/announcement-popups/:id', requireAdmin, limitAdmin, route(save));
  app.delete('/api/admin/announcement-popups/:id', requireAdmin, limitAdmin, route(async (req, res) => {
    const { id } = req.params;
    if (!idPattern.test(id)) return res.sendStatus(404);
    if (await sharedStorage()) await db.pool.query('DELETE FROM announcement_popups WHERE id = $1', [id]);
    else await changeLocal(state => { delete state.items[id]; delete state.hidden[id]; });
    return res.sendStatus(204);
  }));

  app.get('/api/announcement-popups', route(async (req, res) => {
    res.json({ items: (await findEligible(req)).map(listPublic) });
  }));
  app.get('/api/announcement-popups/:id/image', route(async (req, res) => {
    if (!idPattern.test(req.params.id)) return res.sendStatus(404);
    return sendImage(res, (await findEligible(req, true))[0]);
  }));
  app.post('/api/announcement-popups/:id/dismiss', limitDismiss, route(async (req, res) => {
    if (!req.user?.id) return res.sendStatus(401);
    if (!idPattern.test(req.params.id)) return res.sendStatus(404);
    if (!(await findEligible(req)).length) return res.sendStatus(204);
    const { id } = req.params;
    const member = String(req.user.id);
    if (await sharedStorage()) {
      await db.pool.query(`
        INSERT INTO announcement_popup_dismissals (popup_id, member_id)
        SELECT id, $2 FROM announcement_popups WHERE id = $1 ON CONFLICT DO NOTHING
      `, [id, member]);
    } else {
      await changeLocal(state => {
        if (state.items[id]) state.hidden[id] = [...new Set([...(state.hidden[id] || []), member])];
      });
    }
    return res.sendStatus(204);
  }));
}

module.exports = { registerAnnouncementRoutes };
