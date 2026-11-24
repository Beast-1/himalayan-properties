/**
 * Signed, HttpOnly session cookie for /admin auth. Cloudflare Access would
 * normally sit in front of /admin, but Access (and R2) both require a
 * payment method on the Cloudflare account, which isn't available yet — so
 * admin login is a single shared password checked here, backed by an
 * HMAC-signed cookie instead of Access's identity headers.
 */

const COOKIE_NAME = "hp_admin_session";
// Idle timeout: every admin request and the page's heartbeat push this forward, so a person who is
// working stays signed in and one who stops for 5 minutes has to enter the password again.
const SESSION_TTL_MS = 5 * 60 * 1000;

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let str = "";
  for (const b of arr) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64url.length / 4) * 4, "=");
  const str = atob(b64);
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i);
  return arr;
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/** Who the cookie belongs to: the admin's id and the `session_version` it was issued under. */
export interface SessionClaims {
  sub: string;
  v: number;
}

export async function createSessionCookieValue(secret: string, claims: SessionClaims): Promise<string> {
  const payloadB64 = toBase64Url(
    new TextEncoder().encode(JSON.stringify({ sub: claims.sub, v: claims.v, exp: Date.now() + SESSION_TTL_MS })),
  );
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(sig)}`;
}

/** Returns the claims for a genuine, unexpired cookie, otherwise null. */
export async function verifySessionCookieValue(value: string | undefined, secret: string): Promise<SessionClaims | null> {
  if (!value) return null;
  const [payloadB64, sigB64] = value.split(".");
  if (!payloadB64 || !sigB64) return null;

  const key = await hmacKey(secret);
  let sigBytes: Uint8Array<ArrayBuffer>;
  try {
    sigBytes = fromBase64Url(sigB64);
  } catch {
    return null;
  }
  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payloadB64));
  if (!valid) return null;

  try {
    const { sub, v, exp } = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (typeof sub !== "string" || typeof v !== "number" || typeof exp !== "number" || exp <= Date.now()) return null;
    return { sub, v };
  } catch {
    return null;
  }
}

export function readSessionCookie(request: Request): string | undefined {
  const header = request.headers.get("Cookie");
  if (!header) return undefined;
  const match = header.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  return match?.[1];
}

export function setSessionCookieHeader(value: string): string {
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookieHeader(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
