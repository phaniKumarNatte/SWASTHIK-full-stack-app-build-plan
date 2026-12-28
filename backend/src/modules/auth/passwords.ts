import { hash, verify } from '@node-rs/argon2';

// OWASP's recommended Argon2id parameters (the library defaults to Argon2id).
const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string) => hash(password, OPTIONS);

let decoy: Promise<string> | undefined;

/** Does equal work when there is no account, so timing does not reveal who is registered. */
export async function checkPassword(passwordHash: string | null | undefined, password: string) {
  if (passwordHash) return verify(passwordHash, password);
  await verify(await (decoy ??= hashPassword('decoy-password')), password);
  return false;
}
