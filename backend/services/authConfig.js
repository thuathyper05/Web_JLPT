const { createHash, randomBytes } = require('node:crypto');

const configuredSecret = process.env.JWT_SECRET?.trim();
const usableSecret = configuredSecret?.length >= 32 &&
  createHash('sha256').update(configuredSecret).digest('hex') !==
    '076b9b7cff938abb49f42ffe515eea5ec99a616df6ae71fd7e185971fe4e9d20';

if (process.env.NODE_ENV === 'production' && !usableSecret) {
  throw new Error('Set JWT_SECRET to a randomly generated secret of at least 32 characters.');
}

module.exports = usableSecret ? configuredSecret : randomBytes(48).toString('hex');
