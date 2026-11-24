/**
 * Password hashing for admin accounts: PBKDF2-HMAC-SHA256 through Web Crypto.
 *
 * A hash is stored as "pbkdf2-sha256$<iterations>$<salt>$<hash>" (base64), so
 * the cost can be changed later and existing hashes keep verifying. 100,000 is
 * the most iterations the Workers runtime allows. If a deploy ever runs out of
 * CPU time on a small plan, re-create the account with fewer iterations
 * (scripts/create-admin.mjs --iterations N) — no redeploy needed.
 */

const PBKDF2_ITERATIONS = 100_000;
export const MIN_PASSWORD_LENGTH = 12;

const SCHEME = "pbkdf2-sha256";
const SALT_BYTES = 16;
const HASH_BYTES = 32;

function toB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, HASH_BYTES * 8);
  return new Uint8Array(bits);
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, iterations);
  return `${SCHEME}$${iterations}$${toB64(salt)}$${toB64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, hash] = stored.split("$");
  const n = Number(iterations);
  if (scheme !== SCHEME || !Number.isInteger(n) || n < 1 || n > 100_000 || !salt || !hash) return false;
  try {
    return sameBytes(await derive(password, fromB64(salt), n), fromB64(hash));
  } catch {
    return false;
  }
}

/** Spends the same time as a real check, so "no such email" can't be told apart from "wrong password" by timing. */
export async function spendVerifyTime(password: string): Promise<void> {
  await derive(password, new Uint8Array(SALT_BYTES), PBKDF2_ITERATIONS);
}

/**
 * Returns a message when the password is too weak, otherwise null. `identity` is the person's
 * username or email; the part before any @ can't appear inside the password.
 */
export function checkPasswordStrength(password: string, identity?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > 200) return "That password is too long.";
  if (new Set(password).size < 5) return "That password is too repetitive.";
  const local = identity?.split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && password.toLowerCase().includes(local)) {
    return "The password can't contain your username or email name.";
  }
  return null;
}
