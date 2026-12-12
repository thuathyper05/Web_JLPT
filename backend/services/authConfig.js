const { randomBytes } = require('node:crypto');

const configuredSecret = process.env.JWT_SECRET?.trim();
const usableSecret = configuredSecret?.length >= 32 &&
  configuredSecret !== 'hyper_nihongohub_secret_2026';

if (process.env.NODE_ENV === 'production' && !usableSecret) {
  throw new Error('Set JWT_SECRET to a randomly generated secret of at least 32 characters.');
}

module.exports = usableSecret ? configuredSecret : randomBytes(48).toString('hex');
