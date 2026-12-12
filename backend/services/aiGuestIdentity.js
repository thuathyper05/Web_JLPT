const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const ipaddr = require('ipaddr.js');
const secret = require('./authConfig');

const cookieName = 'jlpt_ai_device';

function sign(id) {
  return createHmac('sha256', secret).update('ai-device:' + id).digest('hex');
}

function deviceId(req, res) {
  const token = /(?:^|;\s*)jlpt_ai_device=([a-f0-9]{32})\.([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '');
  if (token && timingSafeEqual(Buffer.from(token[2], 'hex'), Buffer.from(sign(token[1]), 'hex'))) {
    return token[1];
  }
  const id = randomBytes(16).toString('hex');
  res.cookie(cookieName, id + '.' + sign(id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || process.env.NODE_ENV === 'production',
    path: '/api',
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
  return id;
}

function guestQuotaKeys(req, res) {
  const address = req.ip || req.socket?.remoteAddress || '';
  const ip = ipaddr.isValid(address) ? ipaddr.process(address) : null;
  const network = !ip ? 'guest' : ip.kind() === 'ipv4' ? ip.toString() : ip.parts.slice(0, 4).join(':') + '::/64';
  const keys = ['ip:' + network, 'device:' + deviceId(req, res)];
  // Carry over this week's counts stored before IP normalization.
  if (ip && address !== network) keys.push('ip:' + address);
  return keys;
}

module.exports = { guestQuotaKeys };
