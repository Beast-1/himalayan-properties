/**
 * Cheap abuse protection for the public endpoints: a per-visitor request limit and a
 * honeypot field that real visitors never see or fill.
 *
 * The limit is an exact counter in D1 (table `rate_hits`), not Cloudflare's rate-limit
 * binding: that one is approximate by design and let bursts of 40 through on the live site.
 */

type Endpoint = "contact" | "list-property" | "upload" | "login" | "hello" | "set-password";

const LIMITS: Record<Endpoint, { max: number; windowSeconds: number }> = {
  contact: { max: 5, windowSeconds: 60 },
  "list-property": { max: 5, windowSeconds: 60 },
  upload: { max: 20, windowSeconds: 60 },
  login: { max: 10, windowSeconds: 60 },
  // Email searches on the home page (routes/api.hello.tsx), so staff emails can't be tested in bulk.
  hello: { max: 10, windowSeconds: 60 },
  // The one-time "set your password" page: every attempt that gets past the token costs a password hash.
  "set-password": { max: 10, windowSeconds: 60 },
};

export const TOO_MANY_REQUESTS = "Too many attempts. Please wait a minute and try again.";

/** IPv4 as is; IPv6 reduced to its /64 network, since one household can rotate through billions of addresses. */
function visitorKey(request: Request): string {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

/**
 * Counts this request and returns true when the visitor is over their allowance for `endpoint`.
 * Fails open: if the database call errors, nobody is blocked.
 */
export async function isRateLimited(env: Env, request: Request, endpoint: Endpoint): Promise<boolean> {
  const { max, windowSeconds } = LIMITS[endpoint];
  return isKeyLimited(env, `${endpoint}:${visitorKey(request)}`, max, windowSeconds);
}

/**
 * The same exact counter for anything that isn't a visitor's IP, such as one Telegram chat or one
 * admin. `key` names what is being limited; the window is added to it. Fails open like the above.
 */
export async function isKeyLimited(env: Env, key: string, max: number, windowSeconds: number): Promise<boolean> {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_hits (key, hits, expires_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET hits = hits + 1
       RETURNING hits`
    )
      .bind(`${key}:${window}`, (window + 1) * windowSeconds)
      .first<{ hits: number }>();

    // Housekeeping: now and then, drop counters from windows that are over.
    if (Math.random() < 0.02) {
      await env.DB.prepare("DELETE FROM rate_hits WHERE expires_at < ?1").bind(Math.floor(Date.now() / 1000)).run();
    }
    return (row?.hits ?? 0) > max;
  } catch (e) {
    console.error("Rate limit check failed", key.split(":")[0], e instanceof Error ? e.message : "unknown error");
    return false;
  }
}

const PHONE_WINDOW_SECONDS = 60 * 60;

export const ALREADY_SENT =
  "We already have a message from this number and will get back to you shortly. If it's urgent, please call or WhatsApp us.";

/**
 * Same number however it's typed (+91 98765 43210, 098765-43210, 9876543210): Indian numbers by their
 * last 10 digits, numbers from other countries by every digit so the country code keeps them apart. Hashed.
 */
async function phoneKey(form: "contact" | "list-property", phone: string): Promise<string> {
  const all = phone.replace(/\D/g, "");
  const digits = phone.trim().startsWith("+") && !phone.trim().startsWith("+91") ? all : all.slice(-10);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(digits));
  const hex = [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `phone:${form}:${hex}`;
}

/**
 * One submission per phone number per hour, per form. The first call for a number wins and
 * returns true; later calls return false until an hour after that first one. A single atomic
 * upsert, so two simultaneous submissions can't both get through. Fails open on a database error.
 */
export async function claimPhone(env: Env, form: "contact" | "list-property", phone: string): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_hits (key, hits, expires_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         hits = CASE WHEN expires_at <= ?3 THEN 1 ELSE hits + 1 END,
         expires_at = CASE WHEN expires_at <= ?3 THEN ?2 ELSE expires_at END
       RETURNING hits`
    )
      .bind(await phoneKey(form, phone), now + PHONE_WINDOW_SECONDS, now)
      .first<{ hits: number }>();
    return (row?.hits ?? 1) === 1;
  } catch (e) {
    console.error("Phone check failed", e instanceof Error ? e.message : "unknown error");
    return true;
  }
}

/** Gives the hour back when saving failed, so a server error doesn't lock the visitor out. */
export async function releasePhone(env: Env, form: "contact" | "list-property", phone: string): Promise<void> {
  try {
    await env.DB.prepare("DELETE FROM rate_hits WHERE key = ?1").bind(await phoneKey(form, phone)).run();
  } catch {
    /* nothing more to do */
  }
}

/** The hidden "hp_ref" field is invisible to people, so anything typed into it is a script. */
export const HONEYPOT_FIELD = "hp_ref";

export function filledHoneypot(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}
