const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const db = require('../db');

const localFile = path.join(__dirname, '../runtime/resources.json');
const maxPDFBytes = 8 * 1024 * 1024;
let localWrites = Promise.resolve();

function validUrl(value, kind) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    if (kind === 'image') return true;
    return ['shopee.vn', 'tiktok.com'].some(domain =>
      url.hostname === domain || url.hostname.endsWith('.' + domain));
  } catch {
    return false;
  }
}

async function readLocal() {
  try { return JSON.parse(await fs.readFile(localFile, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}

async function useDatabase() {
  // Development uses project-local storage, including when the cloud database is unavailable.
  if (process.env.NODE_ENV !== 'production' && !process.env.RENDER) return false;
  if (!db.isDbConnected()) throw new Error('Resource storage unavailable');
  await db.pool.query(`
    CREATE TABLE IF NOT EXISTS learning_resources (
      id text PRIMARY KEY,
      metadata jsonb NOT NULL,
      pdf bytea
    )
  `);
  return true;
}

async function listResources() {
  if (await useDatabase()) {
    const result = await db.pool.query('SELECT id, metadata, pdf IS NOT NULL AS "hasFile" FROM learning_resources');
    return result.rows.map(row => ({ ...row.metadata, id: row.id, hasFile: row.hasFile }));
  }
  return Object.entries(await readLocal()).map(([id, item]) => ({ ...item.metadata, id, hasFile: Boolean(item.pdf) }));
}

async function getResource(id) {
  if (await useDatabase()) {
    return (await db.pool.query('SELECT metadata, pdf FROM learning_resources WHERE id = $1', [id])).rows[0];
  }
  const item = (await readLocal())[id];
  return item && { metadata: item.metadata, pdf: item.pdf ? Buffer.from(item.pdf, 'base64') : null };
}

async function saveResource(id, metadata, pdf) {
  if (await useDatabase()) {
    await db.pool.query(`
      INSERT INTO learning_resources (id, metadata, pdf) VALUES ($1, $2, $3)
      ON CONFLICT (id) DO UPDATE SET metadata = EXCLUDED.metadata,
        pdf = CASE WHEN EXCLUDED.metadata->>'kind' NOT IN ('document', 'exam_asset') THEN NULL
                   ELSE COALESCE(EXCLUDED.pdf, learning_resources.pdf) END
    `, [id, JSON.stringify(metadata), pdf]);
    return;
  }
  const save = localWrites.then(async () => {
    const entries = await readLocal();
    entries[id] = { metadata, pdf: !['document', 'exam_asset'].includes(metadata.kind) ? null : pdf?.toString('base64') ?? entries[id]?.pdf ?? null };
    await fs.mkdir(path.dirname(localFile), { recursive: true });
    const temp = localFile + '.' + randomUUID() + '.tmp';
    await fs.writeFile(temp, JSON.stringify(entries), { mode: 0o600 });
    await fs.rename(temp, localFile);
  });
  localWrites = save.catch(() => {});
  await save;
}

function safeRoute(handler) {
  return (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    return Promise.resolve(handler(req, res)).catch(error => {
      console.error('[Resources]', error.code || error.name);
      if (!res.headersSent) res.status(503).json({ message: 'Chưa kết nối được kho tài liệu.' });
    });
  };
}

function registerResourceRoutes(app, requireAdmin, canUsePremium) {
  app.get('/api/resources', safeRoute(async (req, res) => {
    const paid = canUsePremium(req);
    const items = (await listResources()).filter(item => item.published && ['document', 'book'].includes(item.kind));
    res.json({ items: items.map(item => ({ ...item, locked: item.access === 'premium' && !paid })) });
  }));

  app.get('/api/resources/:id/pdf', safeRoute(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.sendStatus(404);
    const item = await getResource(req.params.id);
    if (!item?.metadata.published || item.metadata.kind !== 'document' || !item.pdf) return res.sendStatus(404);
    if (item.metadata.access === 'premium' && !canUsePremium(req)) {
      return res.status(req.user ? 403 : 401).json({ message: 'Tài liệu này dành cho tài khoản đã nâng cấp.' });
    }
    res.setHeader('Content-Disposition', 'attachment; filename="hyper-jlpt.pdf"');
    res.type('application/pdf').send(item.pdf);
  }));

  app.get('/api/admin/resources', requireAdmin, safeRoute(async (_req, res) => {
    res.json({ items: (await listResources()).filter(item => item.kind !== 'exam') });
  }));

  app.put('/api/admin/resources/:id', requireAdmin, express.json({ limit: '12mb' }),
    safeRoute(async (req, res) => {
      const id = req.params.id === 'new' ? randomUUID() : req.params.id;
      if (!/^[0-9a-f-]{36}$/.test(id)) return res.sendStatus(404);
      const previous = req.params.id === 'new' ? null : await getResource(id);
      if (req.params.id !== 'new' && (!previous || !['document', 'book'].includes(previous.metadata.kind))) return res.sendStatus(404);
      const input = req.body || {};
      const title = typeof input.title === 'string' ? input.title.trim().slice(0, 120) : '';
      const kind = input.kind;
      if (!title || !['document', 'book'].includes(kind)) {
        return res.status(400).json({ message: 'Nhập tên và chọn loại tài liệu.' });
      }
      if (input.image && !validUrl(input.image, 'image')) return res.status(400).json({ message: 'Ảnh bìa cần đường dẫn HTTPS hợp lệ.' });
      const crop = input.imageCrop;
      const validCrop = crop && Number.isFinite(crop.x) && crop.x >= 0 && crop.x <= 100 &&
        Number.isFinite(crop.y) && crop.y >= 0 && crop.y <= 100 &&
        Number.isFinite(crop.zoom) && crop.zoom >= 1 && crop.zoom <= 3;
      if (crop != null && !validCrop) return res.status(400).json({ message: 'Thông số cắt ảnh không hợp lệ.' });
      const metadata = {
        imageCrop: validCrop ? { x: crop.x, y: crop.y, zoom: crop.zoom } : null,
        kind, title, published: input.published === true,
        level: /^N[1-5]$/.test(input.level) ? input.level : '',
        access: kind === 'document' && input.access === 'premium' ? 'premium' : 'free',
        description: typeof input.description === 'string' ? input.description.trim().slice(0, 600) : '',
        image: validUrl(input.image, 'image') ? input.image : '',
        shop: validUrl(input.shop, 'shop') ? input.shop : ''
      };
      let pdf = null;
      if (kind === 'book' && (!metadata.image || !metadata.shop)) {
        return res.status(400).json({ message: 'Sách cần ảnh HTTPS và liên kết Shopee hoặc TikTok Shop.' });
      }
      if (kind === 'document') {
        if (typeof input.pdf === 'string' && input.pdf) {
          pdf = Buffer.from(input.pdf, 'base64');
          if (pdf.length > maxPDFBytes || pdf.subarray(0, 5).toString() !== '%PDF-') {
            return res.status(400).json({ message: 'Chọn tệp PDF hợp lệ, tối đa 8 MB.' });
          }
        }
        if (!pdf && !previous?.pdf) return res.status(400).json({ message: 'Vui lòng chọn tệp PDF.' });
      }
      await saveResource(id, metadata, pdf);
      res.json({ id });
    }));
}

function validateExam(input, previous) {
  const level = input.level;
  const sectionIds = ['N5', 'N4', 'N3'].includes(level) ? ['vocab', 'grammar_read', 'listen'] : ['lang_read_combined', 'listen'];
  if (!/^N[1-5]$/.test(level) || typeof input.title !== 'string' || !input.title.trim() ||
      !Array.isArray(input.sections) || input.sections.length !== sectionIds.length) return null;
  const sections = [];
  for (const id of sectionIds) {
    const section = input.sections.find(item => item?.id === id);
    if (!section || !Array.isArray(section.questions) || section.questions.length < 1 || section.questions.length > 100 ||
        !Number.isInteger(section.minutes) || section.minutes < 1 || section.minutes > 180) return null;
    const questions = [];
    for (const item of section.questions) {
      if (typeof item?.q !== 'string' || !item.q.trim() || item.q.length > 2000 ||
          !Array.isArray(item.opts) || item.opts.length !== 4 || new Set(item.opts).size !== 4 ||
          item.opts.some(opt => typeof opt !== 'string' || !opt.trim() || opt.length > 500) ||
          !item.opts.includes(item.ans)) return null;

      questions.push({
        q: item.q, opts: item.opts, ans: item.ans,
        scoreGroup: id === 'listen' ? 'listen' : item.scoreGroup === 'read' && id !== 'vocab' ? 'read' : 'lang',
        mondai: typeof item.mondai === 'string' ? item.mondai.slice(0, 60) : '問題1',
        ex: typeof item.ex === 'string' ? item.ex.slice(0, 1800) : '',
        passage: typeof item.passage === 'string' ? item.passage.slice(0, 6000) : '',
        audioScript: id === 'listen' && typeof item.audioScript === 'string' ? item.audioScript.slice(0, 1800) : ''
      });
    }
    sections.push({ id, minutes: section.minutes, questions });
  }
  const scoreGroups = new Set(sections.flatMap(section => section.questions.map(item => item.scoreGroup)));
  if (['N3', 'N2', 'N1'].includes(level) && (!scoreGroups.has('lang') || !scoreGroups.has('read'))) return null;
  return { kind: 'exam', level, title: input.title.trim().slice(0, 120), sections,
    published: input.published === true, access: input.access === 'premium' ? 'premium' : 'free',
    year: previous?.year || new Date().getFullYear(), deleted: false };
}

function registerExamRoutes(app, requireAdmin, canUsePremium) {
  app.put('/api/admin/custom-exams/:id/file/:type', requireAdmin,
    express.raw({ type: 'application/octet-stream', limit: '24mb' }), safeRoute(async (req, res) => {
      const { id, type } = req.params;
      if (!/^[0-9a-f-]{36}$/.test(id) || !['paper', 'audio'].includes(type)) return res.sendStatus(404);
      const exam = (await getResource(id))?.metadata;
      if (exam?.kind !== 'exam' || exam.deleted) return res.sendStatus(404);
      const bytes = req.body;
      if (!Buffer.isBuffer(bytes) || !bytes.length) return res.sendStatus(400);
      const isPdf = bytes.subarray(0, 5).toString() === '%PDF-';
      const isMp3 = bytes.length > 3 && (bytes.subarray(0, 3).toString() === 'ID3' ||
        (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0));
      const isWav = bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WAVE';
      if (type === 'paper' ? !isPdf || bytes.length > maxPDFBytes : !isMp3 && !isWav) {
        return res.status(400).json({ message: 'Tệp đề phải là PDF tối đa 8 MB. File nghe dùng MP3 hoặc WAV tối đa 24 MB.' });
      }
      const mime = type === 'paper' ? 'application/pdf' : isWav ? 'audio/wav' : 'audio/mpeg';
      await saveResource(id + '-' + type, { kind: 'exam_asset', mime }, bytes);
      res.sendStatus(204);
    }));
  app.get('/api/custom-exams/:id/file/:type', safeRoute(async (req, res) => {
    const { id, type } = req.params;
    if (!/^[0-9a-f-]{36}$/.test(id) || !['paper', 'audio'].includes(type)) return res.sendStatus(404);
    const exam = (await getResource(id))?.metadata;
    if (exam?.kind !== 'exam' || !exam.published || exam.deleted) return res.sendStatus(404);
    if (exam.access === 'premium' && !canUsePremium(req)) return res.sendStatus(req.user ? 403 : 401);
    const asset = await getResource(id + '-' + type);
    if (asset?.metadata.kind !== 'exam_asset' || !asset.pdf) return res.sendStatus(404);
    res.type(asset.metadata.mime).send(asset.pdf);
  }));

  app.get('/api/custom-exams', safeRoute(async (req, res) => {
    const items = (await listResources()).filter(item => item.kind === 'exam' && item.published && !item.deleted);
    res.json({ items: items.map(({ id, level, title, access, sections, year }) => ({
      id, level, label: title, code: 'HYPER', year, custom: true, locked: access === 'premium' && !canUsePremium(req),
      minutes: sections.reduce((sum, section) => sum + section.minutes, 0),
      questionCount: sections.reduce((sum, section) => sum + section.questions.length, 0)
    })) });
  }));
  app.get('/api/custom-exams/:id', safeRoute(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.sendStatus(404);
    const item = (await getResource(req.params.id))?.metadata;
    if (item?.kind !== 'exam' || !item.published || item.deleted) return res.sendStatus(404);
    if (item.access === 'premium' && !canUsePremium(req)) return res.sendStatus(req.user ? 403 : 401);
    const [paper, audio] = await Promise.all([getResource(req.params.id + '-paper'), getResource(req.params.id + '-audio')]);
    res.json({ item, files: { paper: Boolean(paper?.pdf), audio: Boolean(audio?.pdf) } });
  }));
  app.get('/api/admin/custom-exams', requireAdmin, safeRoute(async (_req, res) => {
    res.json({ items: (await listResources()).filter(item => item.kind === 'exam' && !item.deleted) });
  }));
  app.put('/api/admin/custom-exams/:id', requireAdmin, safeRoute(async (req, res) => {
    const id = req.params.id === 'new' ? randomUUID() : req.params.id;
    if (!/^[0-9a-f-]{36}$/.test(id)) return res.sendStatus(404);
    const current = req.params.id === 'new' ? null : (await getResource(id))?.metadata;
    if (req.params.id !== 'new' && (current?.kind !== 'exam' || current.deleted)) return res.sendStatus(404);
    const next = validateExam(req.body || {}, current);
    if (!next) return res.status(400).json({ message: 'Kiểm tra cấp độ, mục thi, thời gian, 4 lựa chọn khác nhau và đáp án. N3–N1 cần đủ nhóm ngôn ngữ và đọc.' });
    if (next.published && next.sections.find(section => section.id === 'listen').questions.some(q => !q.audioScript.trim()) &&
        !(await getResource(id + '-audio'))?.pdf) {
      return res.status(400).json({ message: 'Cần file nghe hoặc kịch bản cho mọi câu nghe trước khi xuất bản.' });
    }
    await saveResource(id, next, null);
    res.json({ id });
  }));
  app.delete('/api/admin/custom-exams/:id', requireAdmin, safeRoute(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.sendStatus(404);
    const current = (await getResource(req.params.id))?.metadata;
    if (current?.kind !== 'exam' || current.deleted) return res.sendStatus(404);
    await saveResource(req.params.id, { ...current, deleted: true, published: false }, null);
    res.sendStatus(204);
  }));
}

module.exports = { registerResourceRoutes, registerExamRoutes };
