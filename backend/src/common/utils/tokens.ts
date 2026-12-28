import { createHash, randomBytes, randomInt } from 'node:crypto';

export const randomToken = () => randomBytes(32).toString('base64url');

/** High-entropy tokens need no salt; only their hash is stored. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

// No 0/O, 1/I/L or U: these codes are read aloud and typed at shop counters.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

export const randomCode = (length: number) =>
  Array.from({ length }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
