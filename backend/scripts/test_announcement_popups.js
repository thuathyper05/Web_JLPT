const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mkdtemp, rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const express = require('express');

const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ioAAAAASUVORK5CYII=';

test('announcement schedule, authorization, targeting and dismissal', async t => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'jlpt-announcement-test-'));
  process.env.POPUP_SNAPSHOT_PATH = path.join(folder, 'popups.json');
  process.env.NODE_ENV = 'development';
  process.env.RENDER = '';
  process.env.DATABASE_URL = '';
  process.env.DB_HOST = '';
  const { registerAnnouncementRoutes } = require('../services/announcementService');
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((req, _res, next) => {
    const member = req.get('X-Test-Member');
    if (member) req.user = { id: member };
    next();
  });
  const admin = (req, res, next) => req.get('X-Test-Admin') === 'yes' ? next() : res.sendStatus(401);
  const pass = (_req, _res, next) => next();
  registerAnnouncementRoutes(app, admin, pass, pass);
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(folder, { recursive: true, force: true });
  });

  const staff = { 'X-Test-Admin': 'yes' };
  const customer = { 'X-Test-Member': '42' };
  const otherCustomer = { 'X-Test-Member': '91' };
  const adminPath = '/api/admin/announcement-popups';
  const publicPath = '/api/announcement-popups';
  const startsAt = new Date(Date.now() - 60000).toISOString();
  const endsAt = new Date(Date.now() + 60000).toISOString();
  const form = { name: 'Test campaign', alt: 'Banner', startsAt, endsAt, audience: 'selected', memberIds: ['42'], enabled: true, image };

  async function api(url, method = 'GET', headers = {}, body) {
    return fetch('http://127.0.0.1:' + server.address().port + url, {
      method, headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  }

  assert.equal((await api(adminPath, 'POST', {}, form)).status, 401);
  assert.equal((await api(adminPath, 'POST', staff, { ...form, image: 'data:image/svg+xml;base64,PHN2Zz4=' })).status, 400);
  assert.equal((await api(adminPath, 'POST', staff, { ...form, startsAt: endsAt })).status, 400);

  const stored = await api(adminPath, 'POST', staff, form);
  assert.equal(stored.status, 201);
  const { item } = await stored.json();
  const asset = '/' + item.id + '/image';

  const index = async headers => (await (await api(publicPath, 'GET', headers)).json()).items;
  const active = await index(customer);
  assert.deepEqual(active, [{ id: item.id, alt: form.alt, endsAt }]);
  assert.deepEqual(await index(otherCustomer), []);
  assert.deepEqual(await index(), []);
  assert.equal((await api(publicPath + asset, 'GET', otherCustomer)).status, 404);

  const download = await api(publicPath + asset, 'GET', customer);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'image/png');
  assert.match(download.headers.get('cache-control'), /no-store/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), Buffer.from(image.split(',')[1], 'base64'));
  assert.equal((await api(adminPath + asset, 'GET', staff)).status, 200);

  assert.equal((await api(adminPath + '/' + item.id, 'PUT', staff, { ...form, audience: 'all', startsAt: endsAt, endsAt: new Date(Date.now() + 120000).toISOString(), image: '' })).status, 200);
  assert.deepEqual(await index(customer), []);
  assert.equal((await api(adminPath + '/' + item.id, 'PUT', staff, { ...form, audience: 'all', enabled: false, image: '' })).status, 200);
  assert.deepEqual(await index(customer), []);
  assert.equal((await api(adminPath + '/' + item.id, 'PUT', staff, { ...form, audience: 'all', image: '' })).status, 200);
  assert.equal((await index()).length, 1);
  assert.equal((await api(publicPath + '/' + item.id + '/dismiss', 'POST', customer)).status, 204);
  assert.equal((await api(publicPath + '/' + item.id + '/dismiss', 'POST', customer)).status, 204);
  assert.deepEqual(await index(customer), []);
  assert.equal((await index(otherCustomer)).length, 1);
  assert.equal((await api(adminPath + '/' + item.id, 'DELETE', staff)).status, 204);
  assert.deepEqual(await index(otherCustomer), []);
});
