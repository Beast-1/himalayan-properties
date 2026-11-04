/**
 * Admin and helper accounts (table `admins`). Staff only: an email and a salted
 * password hash. Nothing about customers is stored here.
 */
import { hashPassword, spendVerifyTime, verifyPassword } from "./password";

/** After this many wrong passwords in a row the account is locked for LOCK_MINUTES. */
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Admin {
  id: string;
  email: string;
}

export interface AdminSummary extends Admin {
  name: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

interface SessionAdmin extends Admin {
  sessionVersion: number;
}

/** Trims and lower-cases; returns null when it isn't a plausible email address. */
export function normalizeEmail(raw: unknown): string | null {
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

/** Trims and collapses spaces; null when empty. Shown as "Hello, <name>". */
export function normalizeName(raw: unknown): string | null {
  const name = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  return name || null;
}

export async function listAdmins(db: D1Database): Promise<AdminSummary[]> {
  const { results } = await db
    .prepare("SELECT id, email, name, created_at, last_login_at FROM admins ORDER BY created_at, email")
    .all<{ id: string; email: string; name: string | null; created_at: string; last_login_at: string | null }>();
  return results.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.name,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at,
  }));
}

/** The account behind an email, for the home page search bar's greeting; null when there is none. */
export async function findAdminByEmail(db: D1Database, email: string): Promise<{ id: string; name: string | null } | null> {
  const row = await db
    .prepare("SELECT id, name FROM admins WHERE email = ?")
    .bind(email)
    .first<{ id: string; name: string | null }>();
  return row ?? null;
}

export async function setAdminName(db: D1Database, id: string, name: string | null): Promise<void> {
  await db.prepare("UPDATE admins SET name = ? WHERE id = ?").bind(name, id).run();
}

export async function countAdmins(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM admins").first<{ n: number }>();
  return row?.n ?? 0;
}

/** The admin a session cookie points at, only while the cookie's version still matches. */
export async function getAdminForSession(db: D1Database, id: string, sessionVersion: number): Promise<Admin | null> {
  const row = await db
    .prepare("SELECT id, email FROM admins WHERE id = ? AND session_version = ?")
    .bind(id, sessionVersion)
    .first<Admin>();
  return row ?? null;
}

export async function getSessionVersion(db: D1Database, id: string): Promise<number | null> {
  const row = await db.prepare("SELECT session_version AS v FROM admins WHERE id = ?").bind(id).first<{ v: number }>();
  return row?.v ?? null;
}

export type CreateResult = { ok: true } | { ok: false; error: string };

export async function createAdmin(
  db: D1Database,
  email: string,
  password: string,
  name: string | null,
): Promise<CreateResult> {
  try {
    await db
      .prepare("INSERT INTO admins (id, email, name, password_hash) VALUES (?, ?, ?, ?)")
      .bind(crypto.randomUUID(), email, name, await hashPassword(password))
      .run();
    return { ok: true };
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { ok: false, error: "An admin with that email already exists." };
    throw e;
  }
}

/** Changes the password and signs that admin out everywhere (their old cookies stop matching). */
export async function setAdminPassword(db: D1Database, id: string, password: string): Promise<void> {
  await db
    .prepare(
      `UPDATE admins
         SET password_hash = ?, session_version = session_version + 1, failed_attempts = 0, locked_until = NULL
       WHERE id = ?`,
    )
    .bind(await hashPassword(password), id)
    .run();
}

export async function checkCurrentPassword(db: D1Database, id: string, password: string): Promise<boolean> {
  const row = await db.prepare("SELECT password_hash AS h FROM admins WHERE id = ?").bind(id).first<{ h: string }>();
  return row ? verifyPassword(password, row.h) : false;
}

export async function deleteAdmin(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM admins WHERE id = ?").bind(id).run();
}

export type LoginResult = { ok: true; admin: SessionAdmin } | { ok: false; error: string };

// One message for every failure (unknown email, wrong password, locked account) so
// the form never reveals which emails have accounts.
const LOGIN_FAILED =
  `Incorrect email or password. After ${MAX_FAILED_ATTEMPTS} wrong attempts an account is locked for ${LOCK_MINUTES} minutes.`;

export async function attemptLogin(db: D1Database, email: string, password: string): Promise<LoginResult> {
  const row = await db
    .prepare(
      `SELECT id, email, password_hash, session_version, locked_until > datetime('now') AS locked
         FROM admins WHERE email = ?`,
    )
    .bind(email)
    .first<{ id: string; email: string; password_hash: string; session_version: number; locked: number | null }>();

  if (!row) {
    await spendVerifyTime(password);
    return { ok: false, error: LOGIN_FAILED };
  }
  if (row.locked) {
    await spendVerifyTime(password);
    return { ok: false, error: LOGIN_FAILED };
  }

  if (!(await verifyPassword(password, row.password_hash))) {
    // Single statement, so concurrent guesses can't slip past the counter.
    await db
      .prepare(
        `UPDATE admins
           SET failed_attempts = CASE WHEN failed_attempts + 1 >= ?1 THEN 0 ELSE failed_attempts + 1 END,
               locked_until = CASE WHEN failed_attempts + 1 >= ?1 THEN datetime('now', '+${LOCK_MINUTES} minutes') ELSE locked_until END
         WHERE id = ?2`,
      )
      .bind(MAX_FAILED_ATTEMPTS, row.id)
      .run();
    return { ok: false, error: LOGIN_FAILED };
  }

  await db
    .prepare("UPDATE admins SET failed_attempts = 0, locked_until = NULL, last_login_at = datetime('now') WHERE id = ?")
    .bind(row.id)
    .run();
  return { ok: true, admin: { id: row.id, email: row.email, sessionVersion: row.session_version } };
}
