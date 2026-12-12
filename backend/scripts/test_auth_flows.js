const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:net');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const bcrypt = require('bcryptjs');
const { createPasswordResetMailer } = require('../services/passwordResetEmail');

test('Gmail HTTPS password reset submits a real MIME message with a sender token', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options });
    return Response.json(calls.length === 1 ? { access_token: 'fixture-access-token' } : { id: 'fixture-message' });
  });
  const mailer = createPasswordResetMailer({
    OTP_FROM_EMAIL: 'HYPER JP <sender@example.test>',
    GMAIL_OTP_CLIENT_ID: 'fixture-client',
    GMAIL_OTP_CLIENT_SECRET: 'fixture-client-secret',
    GMAIL_OTP_REFRESH_TOKEN: 'fixture-refresh-token'
  });
  await mailer('recipient@example.test', '123456');
  assert.equal(calls[0].url, 'https://oauth2.googleapis.com/token');
  assert.equal(calls[0].body.get('grant_type'), 'refresh_token');
  assert.equal(calls[1].url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
  assert.equal(calls[1].headers.Authorization, 'Bearer fixture-access-token');
  const raw = Buffer.from(JSON.parse(calls[1].body).raw, 'base64url').toString('utf8');
  assert.match(raw, /From: HYPER JP <sender@example\.test>/);
  assert.match(raw, /To: recipient@example\.test/);
  assert.match(raw, /Content-Type: multipart\/alternative/);
  assert.match(raw, /123456/);
});

test('registration, verified Google identity and password reset over HTTP', { timeout: 20000 }, async t => {
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const origin = 'http://127.0.0.1:' + port;
  const startup = `
    const actualFetch = global.fetch;
    let deliveries = 0;
    global.fetch = async (input, options) => {
      const url = new URL(input);
      if (url.hostname === 'oauth2.googleapis.com') {
        return Response.json({
          aud: 'auth-test-google', iss: 'https://accounts.google.com',
          sub: 'auth-test-id', email: 'oauth-qa@gmail.com', email_verified: true, name: 'OAuth QA'
        });
      }
      if (url.hostname === 'graph.facebook.com' && url.pathname.endsWith('/debug_token')) {
        return Response.json({ data: { is_valid: true, app_id: 'auth-test-facebook', type: 'USER', user_id: '123456' } });
      }
      if (url.hostname === 'graph.facebook.com' && url.pathname.endsWith('/me')) {
        return Response.json({ id: '123456', name: 'Facebook QA' });
      }
      if (url.origin === 'https://api.resend.com') {
        if (++deliveries === 1) return Response.json({}, { status: 503 });
        const email = JSON.parse(options.body);
        process.send(email);
        return Response.json({ id: 'delivery-accepted' });
      }
      return actualFetch(input, options);
    };
    require('./backend/server');
  `;
  const child = spawn(process.execPath, ['-e', startup, '--', '--no-background-news'], {
    cwd: path.resolve(__dirname, '../..'),
    env: {
      ...process.env,
      PORT: String(port), DATABASE_URL: '', DB_HOST: '', RENDER: '', NODE_ENV: 'development',
      KEEP_ALIVE_URL: '', RENDER_EXTERNAL_URL: '', GOOGLE_CLIENT_ID: 'auth-test-google',
      FACEBOOK_APP_ID: 'auth-test-facebook', FACEBOOK_APP_SECRET: 'fixture-only',
      ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD_HASH: bcrypt.hashSync('admin-fixture-password', 8),
      RESEND_API_KEY: 'test-provider-key', OTP_FROM_EMAIL: 'HYPER JP <otp@example.test>'
    },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc']
  });
  t.after(() => child.kill());
  const outbox = [];
  child.on('message', email => outbox.push(email));
  let ready;
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await fetch(origin + '/api/health').then(response => response.ok).catch(() => false);
    if (!ready) await delay(100);
  }
  assert.ok(ready);

  async function request(endpoint, status, body, token) {
    const response = await fetch(origin + '/api/auth/' + endpoint, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body && JSON.stringify(body)
    });
    const payload = await response.json();
    assert.equal(response.status, status, JSON.stringify(payload));
    return payload;
  }

  const account = { username: 'QA Learner', email: 'learner@example.test', password: 'original-test-password' };
  const registered = await request('register', 200, account);
  assert.equal((await request('me', 200, null, registered.token)).user.id, registered.user.id);
  const google = { provider: 'google', credential: 'test-credential' };
  const signedIn = await request('social-login', 200, google);
  assert.equal(signedIn.user.email, 'oauth-qa@gmail.com');
  assert.equal((await request('social-login', 200, google)).user.id, signedIn.user.id);
  assert.equal((await request('register', 409, { ...account, email: ' OAUTH-QA@GMAIL.COM ' })).code, 'EMAIL_IN_USE');
  const facebook = { provider: 'facebook', accessToken: 'test-facebook-token' };
  const facebookUser = await request('social-login', 200, facebook);
  assert.equal((await request('social-login', 200, facebook)).user.id, facebookUser.user.id);

  const adminResponse = await fetch(origin + '/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.test', password: 'admin-fixture-password' })
  });
  assert.equal(adminResponse.status, 200);
  const { token: adminToken } = await adminResponse.json();
  const list = await fetch(origin + '/api/admin/users', { headers: { Authorization: 'Bearer ' + adminToken } });
  assert.equal(list.status, 200);
  const { users } = await list.json();
  for (const [identity, provider] of [[registered, 'local'], [signedIn, 'google'], [facebookUser, 'facebook']]) {
    const matching = users.filter(user => user.id === identity.user.id);
    assert.equal(matching.length, 1);
    assert.equal(matching[0].auth_provider, provider);
    assert.ok(matching[0].last_login_at);
  }

  const email = { email: account.email };
  const failed = await request('send-otp', 503, email);
  assert.equal(failed.success, false);
  assert.equal(outbox.length, 0);
  const sent = await request('send-otp', 200, email);
  assert.equal(sent.emailSent, true);
  for (let i = 0; i < 20 && !outbox.length; i++) await delay(10);
  assert.equal(outbox[0].to, account.email);
  const otp = outbox[0].text.match(/\b\d{6}\b/)[0];
  assert.ok(outbox[0].html.includes(otp));
  assert.ok(!outbox[0].subject.includes(otp));
  assert.ok(!JSON.stringify(sent).includes(otp));
  await request('send-otp', 429, email);
  const newPassword = 'updated-test-password';
  const reset = { ...email, otp, newPassword, confirmPassword: newPassword };
  await request('reset-password-otp', 400, { ...reset, otp: otp === '111111' ? '222222' : '111111' });
  await request('reset-password-otp', 200, reset);
  await request('reset-password-otp', 400, reset);
  await request('login', 401, { ...email, password: account.password });
  await request('login', 200, { ...email, password: newPassword });
});
