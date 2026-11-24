/**
 * Admin and helper accounts (table `admins`). Staff only: a username (or email) and a salted
 * password hash. Nothing about customers is stored here.
 *
 * New staff are invited by phone number: the Team page creates the account without a password,
 * the person proves the number to the Telegram bot, and the bot sends them a one-time link to
 * set their own password (see routes/api.telegram.tsx and routes/admin.set-password.tsx).
 */
import { siteConfig } from "~/config";
import { locations } from "~/data/locations";
import { hashPassword, spendVerifyTime, verifyPassword } from "./password";

/** After this many wrong passwords in a row the account is locked for LOCK_MINUTES. */
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

/** The password_hash of an invited account that hasn't set a password yet. It never verifies. */
const NO_PASSWORD = "!";

/** How long an invite can be claimed in the bot, and how long a "set your password" link lives. */
const INVITE_DAYS = 7;
export const SET_PASSWORD_MINUTES = 30;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME = /^[a-z0-9][a-z0-9._@-]{2,31}$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/**
 * 'admin' can do everything. 'assistant' can do the day-to-day work, but a listing they add stays
 * hidden until an admin approves it, and they can only ask for a listing to be deleted.
 */
type AdminRole = "admin" | "assistant";

export const roleLabel: Record<AdminRole, string> = { admin: "Admin", assistant: "Assistant admin" };

export function normalizeRole(raw: unknown): AdminRole | null {
  return raw === "admin" || raw === "assistant" ? raw : null;
}

export interface Admin {
  id: string;
  email: string | null;
  username: string | null;
  name: string | null;
  role: AdminRole;
}

export interface AdminSummary extends Admin {
  name: string | null;
  phone: string | null;
  telegramUsername: string | null;
  telegramLinked: boolean;
  hasPassword: boolean;
  /** Unix seconds; the end of the window to claim the invite in the bot. */
  inviteExpiresAt: number | null;
  createdAt: string;
  lastLoginAt: string | null;
}

interface SessionAdmin extends Admin {
  sessionVersion: number;
}

/** What to call an admin where there is no name: their username, else their email. */
export function adminLabel(admin: { username: string | null; email: string | null }): string {
  return admin.username ?? admin.email ?? "Admin";
}

/** How to name someone to their team mates: the name they were given, else their username or email. */
export function adminDisplayName(admin: { name: string | null; username: string | null; email: string | null }): string {
  return admin.name ?? adminLabel(admin);
}

/** Trims and lower-cases; returns null when it isn't a plausible email address. */
export function normalizeEmail(raw: unknown): string | null {
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return email.length <= 254 && EMAIL.test(email) ? email : null;
}

/** 3-32 letters, digits, dots, dashes, underscores or @; a leading @ (as in a Telegram handle) is dropped. */
export function normalizeUsername(raw: unknown): string | null {
  const username = typeof raw === "string" ? raw.trim().replace(/^@/, "").toLowerCase() : "";
  return USERNAME.test(username) ? username : null;
}

/**
 * Words a username can't be. The home page search bar treats a search that is exactly a staff
 * username as the quiet sign-in, so a username that is also a word visitors really search for
 * (an area, "plot", the business name) would turn their search into a login box.
 */
const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "root", "staff", "support", "owner", "login", "logout", "team", "user", "test",
  "info", "help", "mail", "www", "plot", "plots", "land", "home", "homes", "house", "cottage", "cottages",
  "sale", "rent", "buy", "price", "prices", "contact", "about", "properties", "property", "kalimpong",
  "darjeeling", "sikkim", "siliguri", "gangtok", "dooars", "himalaya", "himalayan", "himalayas",
]);

function reservedUsernames(): Set<string> {
  const words = new Set(RESERVED_USERNAMES);
  const addWords = (text: string) => {
    for (const w of text.toLowerCase().split(/[^a-z0-9]+/)) if (w.length >= 3) words.add(w);
  };
  addWords(siteConfig.name);
  for (const l of locations) addWords(l.name);
  return words;
}

export type UsernameResult = { ok: true; value: string } | { ok: false; error: string };

/** Checks a username an admin enters for someone: the right shape, and not a word the public searches for. */
export function checkUsername(raw: unknown): UsernameResult {
  const value = normalizeUsername(raw);
  if (!value) {
    return { ok: false, error: "Username: 3 to 32 letters, numbers, dots, dashes, underscores or @, starting with a letter or number." };
  }
  // The sign-in form takes a username or an email, so a username must never read as someone's email.
  if (EMAIL.test(value)) return { ok: false, error: "A username can't look like an email address." };
  if (reservedUsernames().has(value)) return { ok: false, error: "That username can't be used. Please choose another." };
  return { ok: true, value };
}

/** What someone typed on the sign-in form: a username or an email, trimmed and lower-cased. */
export function normalizeLoginId(raw: unknown): string | null {
  const id = typeof raw === "string" ? raw.trim().replace(/^@/, "").toLowerCase() : "";
  return id && id.length <= 254 ? id : null;
}

/** Trims and collapses spaces; null when empty. Shown as "Hello, <name>". */
export function normalizeName(raw: unknown): string | null {
  const name = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  return name || null;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

export async function listAdmins(db: D1Database): Promise<AdminSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT id, email, username, role, name, phone, telegram_chat_id, telegram_username, invite_expires_at,
              password_hash <> ?1 AS has_password, created_at, last_login_at
         FROM admins ORDER BY created_at, COALESCE(username, email)`,
    )
    .bind(NO_PASSWORD)
    .all<{
      id: string;
      email: string | null;
      username: string | null;
      role: AdminRole;
      name: string | null;
      phone: string | null;
      telegram_chat_id: string | null;
      telegram_username: string | null;
      invite_expires_at: number | null;
      has_password: number;
      created_at: string;
      last_login_at: string | null;
    }>();
  return results.map((r) => ({
    id: r.id,
    email: r.email,
    username: r.username,
    role: r.role,
    name: r.name,
    phone: r.phone,
    telegramUsername: r.telegram_username,
    telegramLinked: r.telegram_chat_id !== null,
    hasPassword: r.has_password === 1,
    inviteExpiresAt: r.invite_expires_at,
    createdAt: r.created_at,
    lastLoginAt: r.last_login_at,
  }));
}

/**
 * The account behind a username or an email, for the home page search bar's greeting; null when
 * there is none. An invite that hasn't set a password yet can't sign in, so it doesn't count.
 */
export async function findAdminByLoginId(db: D1Database, loginId: string): Promise<{ id: string; name: string | null } | null> {
  const row = await db
    .prepare("SELECT id, name FROM admins WHERE (username = ?1 OR email = ?1) AND password_hash <> ?2")
    .bind(loginId, NO_PASSWORD)
    .first<{ id: string; name: string | null }>();
  return row ?? null;
}

export async function setAdminName(db: D1Database, id: string, name: string | null): Promise<void> {
  await db.prepare("UPDATE admins SET name = ? WHERE id = ?").bind(name, id).run();
}

/** How many main admins can actually sign in (an invite that hasn't set a password yet doesn't count). */
export async function countMainAdmins(db: D1Database): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM admins WHERE password_hash <> ? AND role = 'admin'")
    .bind(NO_PASSWORD)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/**
 * Changes someone's level. Demoting an admin only goes through while another admin who can sign in
 * is left, checked in the same statement so two demotions at once can't empty the team of admins.
 */
export async function setAdminRole(db: D1Database, id: string, role: AdminRole): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE admins SET role = ?1
        WHERE id = ?2
          AND (?1 = 'admin' OR EXISTS (SELECT 1 FROM admins o WHERE o.id <> ?2 AND o.role = 'admin' AND o.password_hash <> ?3))`,
    )
    .bind(role, id, NO_PASSWORD)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

/** The admin a session cookie points at, only while the cookie's version still matches. */
export async function getAdminForSession(db: D1Database, id: string, sessionVersion: number): Promise<Admin | null> {
  const row = await db
    .prepare("SELECT id, email, username, name, role FROM admins WHERE id = ? AND session_version = ?")
    .bind(id, sessionVersion)
    .first<Admin>();
  return row ?? null;
}

export async function getSessionVersion(db: D1Database, id: string): Promise<number | null> {
  const row = await db.prepare("SELECT session_version AS v FROM admins WHERE id = ?").bind(id).first<{ v: number }>();
  return row?.v ?? null;
}

// ---------------------------------------------------------------------------------------------
// Invites
// ---------------------------------------------------------------------------------------------

export type InviteResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Creates an account with no password yet. `phone` is optional: when given (the canonical
 * "+91 9876543210" from parsePhone) the number the person shares with the bot must match it; when
 * left out, the number they share is recorded instead.
 */
export async function inviteAdmin(
  db: D1Database,
  input: { username: string; name: string | null; phone: string | null; role: AdminRole },
): Promise<InviteResult> {
  const id = crypto.randomUUID();
  try {
    await db
      .prepare(
        `INSERT INTO admins (id, username, name, phone, role, password_hash, invite_expires_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
      )
      .bind(id, input.username, input.name, input.phone, input.role, NO_PASSWORD, nowSeconds() + INVITE_DAYS * 86400)
      .run();
    return { ok: true, id };
  } catch (e) {
    const message = String(e);
    if (message.includes("admins.username")) return { ok: false, error: "That username is already taken." };
    if (message.includes("admins.phone")) return { ok: false, error: "That phone number already belongs to someone on the team." };
    throw e;
  }
}

/** Gives a new 7 days to an invite nobody has claimed in the bot yet. False when there was nothing to renew. */
export async function renewInvite(db: D1Database, id: string): Promise<boolean> {
  const res = await db
    .prepare("UPDATE admins SET invite_expires_at = ?1 WHERE id = ?2 AND password_hash = ?3 AND telegram_chat_id IS NULL")
    .bind(nowSeconds() + INVITE_DAYS * 86400, id, NO_PASSWORD)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

export interface InvitedAdmin {
  id: string;
  name: string | null;
  username: string | null;
  role: AdminRole;
  phone: string | null;
  telegramChatId: string | null;
  hasPassword: boolean;
  inviteExpiresAt: number | null;
}

interface InviteRow {
  id: string;
  name: string | null;
  username: string | null;
  role: AdminRole;
  phone: string | null;
  telegram_chat_id: string | null;
  invite_expires_at: number | null;
  has_password: number;
}

function rowToInvited(row: InviteRow): InvitedAdmin {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    phone: row.phone,
    telegramChatId: row.telegram_chat_id,
    hasPassword: row.has_password === 1,
    inviteExpiresAt: row.invite_expires_at,
  };
}

const INVITE_SELECT = `SELECT id, name, username, role, phone, telegram_chat_id, invite_expires_at,
                              password_hash <> ?1 AS has_password FROM admins`;

/** The account with this username (already lower-cased by normalizeUsername), if any. */
export async function findInviteByUsername(db: D1Database, username: string): Promise<InvitedAdmin | null> {
  const row = await db.prepare(`${INVITE_SELECT} WHERE username = ?2`).bind(NO_PASSWORD, username).first<InviteRow>();
  return row ? rowToInvited(row) : null;
}

export async function findInviteById(db: D1Database, id: string): Promise<InvitedAdmin | null> {
  const row = await db.prepare(`${INVITE_SELECT} WHERE id = ?2`).bind(NO_PASSWORD, id).first<InviteRow>();
  return row ? rowToInvited(row) : null;
}

/** Can this invite still be claimed from `chatId`? Not if it has a password, is in another chat, or has expired. */
export function inviteOpenFor(invite: InvitedAdmin, chatId: string): boolean {
  if (invite.hasPassword) return false;
  if (invite.telegramChatId !== null) return invite.telegramChatId === chatId;
  return (invite.inviteExpiresAt ?? 0) >= nowSeconds();
}

/** How long a chat has, after typing its username, to share its phone number. */
const CLAIM_MINUTES = 15;

/** The bot remembers "this chat says it is this invited account" until the phone number arrives. */
export async function startClaim(db: D1Database, chatId: string, adminId: string): Promise<void> {
  const now = nowSeconds();
  await db.batch([
    db.prepare("DELETE FROM bot_claims WHERE expires_at < ?1").bind(now),
    db
      .prepare("INSERT OR REPLACE INTO bot_claims (chat_id, admin_id, expires_at) VALUES (?1, ?2, ?3)")
      .bind(chatId, adminId, now + CLAIM_MINUTES * 60),
  ]);
}

/** The account this chat said it was, while that is still fresh; null otherwise. */
export async function getClaim(db: D1Database, chatId: string): Promise<string | null> {
  const row = await db
    .prepare("SELECT admin_id FROM bot_claims WHERE chat_id = ?1 AND expires_at >= ?2")
    .bind(chatId, nowSeconds())
    .first<{ admin_id: string }>();
  return row?.admin_id ?? null;
}

export async function clearClaim(db: D1Database, chatId: string): Promise<void> {
  await db.prepare("DELETE FROM bot_claims WHERE chat_id = ?1").bind(chatId).run();
}

export type LinkResult = "ok" | "chat-taken" | "phone-taken" | "unavailable";

/**
 * Ties this Telegram chat to the invited account and records the phone number Telegram confirmed
 * (an invite that already had a number keeps it). Only works while the account has no password and
 * isn't linked to a different chat, in one statement, so two chats can't both claim it.
 */
export async function linkTelegram(
  db: D1Database,
  id: string,
  chatId: string,
  telegramUsername: string | null,
  phone: string,
): Promise<LinkResult> {
  try {
    const res = await db
      .prepare(
        `UPDATE admins SET telegram_chat_id = ?1, telegram_username = ?2, phone = COALESCE(phone, ?4)
          WHERE id = ?3 AND password_hash = ?5 AND (telegram_chat_id IS NULL OR telegram_chat_id = ?1)`,
      )
      .bind(chatId, telegramUsername, id, phone, NO_PASSWORD)
      .run();
    return (res.meta.changes ?? 0) > 0 ? "ok" : "unavailable";
  } catch (e) {
    const message = String(e);
    if (message.includes("admins.phone")) return "phone-taken";
    if (message.includes("admins.telegram_chat_id")) return "chat-taken";
    throw e;
  }
}

/** The Telegram chat to message for this account, or null when they haven't linked one. */
export async function getTelegramChat(db: D1Database, id: string): Promise<{ chatId: string; username: string | null; name: string | null } | null> {
  const row = await db
    .prepare("SELECT telegram_chat_id, username, name FROM admins WHERE id = ? AND telegram_chat_id IS NOT NULL")
    .bind(id)
    .first<{ telegram_chat_id: string; username: string | null; name: string | null }>();
  return row ? { chatId: row.telegram_chat_id, username: row.username, name: row.name } : null;
}

// ---------------------------------------------------------------------------------------------
// One-time "set your password" links
// ---------------------------------------------------------------------------------------------

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A fresh link token for this admin (any earlier unused one stops working). Only its SHA-256 is
 * stored, so the raw token exists only in the message the bot sends.
 */
export async function createPasswordToken(db: D1Database, adminId: string): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await db.batch([
    db.prepare("DELETE FROM admin_tokens WHERE admin_id = ?1").bind(adminId),
    db
      .prepare("INSERT INTO admin_tokens (token_hash, admin_id, expires_at) VALUES (?1, ?2, ?3)")
      .bind(await hashToken(token), adminId, nowSeconds() + SET_PASSWORD_MINUTES * 60),
  ]);
  return token;
}

/** Who a link is for, without using it up (the page shows this before the password is typed). */
export async function peekPasswordToken(db: D1Database, token: string): Promise<{ username: string | null; name: string | null } | null> {
  if (!TOKEN.test(token)) return null;
  const row = await db
    .prepare(
      `SELECT a.username, a.name FROM admin_tokens t JOIN admins a ON a.id = t.admin_id
        WHERE t.token_hash = ?1 AND t.used_at IS NULL AND t.expires_at > ?2`,
    )
    .bind(await hashToken(token), nowSeconds())
    .first<{ username: string | null; name: string | null }>();
  return row ?? null;
}

/** Uses the link up in one atomic statement, so two submissions can't both succeed. Returns the admin's id. */
export async function consumePasswordToken(db: D1Database, token: string): Promise<string | null> {
  if (!TOKEN.test(token)) return null;
  const row = await db
    .prepare(
      `UPDATE admin_tokens SET used_at = ?2
        WHERE token_hash = ?1 AND used_at IS NULL AND expires_at > ?2
        RETURNING admin_id`,
    )
    .bind(await hashToken(token), nowSeconds())
    .first<{ admin_id: string }>();
  return row?.admin_id ?? null;
}

// ---------------------------------------------------------------------------------------------
// Passwords and sign-in
// ---------------------------------------------------------------------------------------------

/** Changes the password and signs that admin out everywhere (their old cookies stop matching). */
export async function setAdminPassword(db: D1Database, id: string, password: string): Promise<void> {
  await db
    .prepare(
      `UPDATE admins
         SET password_hash = ?, session_version = session_version + 1, failed_attempts = 0, locked_until = NULL,
             invite_expires_at = NULL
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

// One message for every failure (unknown account, wrong password, locked or not yet set up) so
// the form never reveals which usernames or emails have accounts.
const LOGIN_FAILED =
  `Incorrect username or password. After ${MAX_FAILED_ATTEMPTS} wrong attempts an account is locked for ${LOCK_MINUTES} minutes.`;

/** An invite with no password still costs a full hash to "check", so it can't be told apart by timing. */
async function passwordMatches(password: string, stored: string): Promise<boolean> {
  if (stored === NO_PASSWORD) {
    await spendVerifyTime(password);
    return false;
  }
  return verifyPassword(password, stored);
}

/** `loginId` is the username or the email, already lower-cased by normalizeLoginId. */
export async function attemptLogin(db: D1Database, loginId: string, password: string): Promise<LoginResult> {
  const row = await db
    .prepare(
      `SELECT id, email, username, name, role, password_hash, session_version, locked_until > datetime('now') AS locked
         FROM admins WHERE username = ?1 OR email = ?1`,
    )
    .bind(loginId)
    .first<{
      id: string;
      email: string | null;
      username: string | null;
      name: string | null;
      role: AdminRole;
      password_hash: string;
      session_version: number;
      locked: number | null;
    }>();

  if (!row) {
    await spendVerifyTime(password);
    return { ok: false, error: LOGIN_FAILED };
  }
  if (row.locked) {
    await spendVerifyTime(password);
    return { ok: false, error: LOGIN_FAILED };
  }

  if (!(await passwordMatches(password, row.password_hash))) {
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
  return {
    ok: true,
    admin: {
      id: row.id,
      email: row.email,
      username: row.username,
      name: row.name,
      role: row.role,
      sessionVersion: row.session_version,
    },
  };
}
