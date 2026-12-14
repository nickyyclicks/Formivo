/** Short random ids for questions/options and the public slug (lowercase letters + digits). */
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export function randomId(len = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}
export const newSlug = () => randomId(8);
