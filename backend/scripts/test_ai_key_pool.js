const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const https = require('node:https');

test('Gemini rotates across all configured unique keys and skips cooling credentials', async t => {
  const keys = Array.from({ length: 13 }, (_, index) => 'fixture-key-' + index);
  for (const name of Object.keys(process.env)) {
    if (/^GEMINI_API_KEY(?:S|_\d+)?$/.test(name)) delete process.env[name];
  }
  process.env.GEMINI_API_KEYS = [...keys.slice(0, 12), keys[0]].join(', ');
  process.env.GEMINI_API_KEY = '';
  process.env.GEMINI_API_KEY_13 = keys[12];
  process.env.DATABASE_URL = '';
  process.env.DB_HOST = '';
  const attempted = [];
  let healthy = true;
  t.mock.method(https, 'request', (options, callback) => {
    const key = options.headers['x-goog-api-key'];
    attempted.push(key);
    const req = new EventEmitter();
    req.write = () => {};
    req.end = () => queueMicrotask(() => {
      const res = new EventEmitter();
      const success = healthy || key === keys[12];
      res.statusCode = success ? 200 : 429;
      res.headers = success ? {} : { 'retry-after': '120' };
      callback(res);
      res.emit('data', JSON.stringify(success
        ? { candidates: [{ content: { parts: [{ text: 'Test response' }] } }] }
        : { error: { message: 'Quota exceeded' } }));
      res.emit('end');
    });
    return req;
  });
  const { callGemini } = require('../services/aiService');
  for (const key of keys) {
    assert.equal((await callGemini('私')).text, 'Test response');
    assert.equal(attempted.at(-1), key);
  }
  attempted.length = 0;
  healthy = false;
  assert.equal((await callGemini('私')).text, 'Test response');
  assert.deepEqual(attempted, keys);
  attempted.length = 0;
  await callGemini('私');
  assert.deepEqual(attempted, [keys[12]]);
});
