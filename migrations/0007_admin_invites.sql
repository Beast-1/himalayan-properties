-- Staff are invited by phone number and set their own password through the Telegram bot.
--
--  * Accounts get a username (sign-in), a phone number (checked against the number Telegram
--    verifies when the person shares their contact with the bot) and the Telegram chat the bot
--    uses to message them. Email becomes optional.
--  * An invited account has password_hash '!', which never matches a real hash, until the person
--    sets a password from the one-time link the bot sends them.
--  * invite_expires_at is the end of the 7-day window to claim an invite.
--
-- SQLite can't relax NOT NULL in place, so the table is rebuilt with the same rows copied across.

CREATE TABLE admins_new (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE COLLATE NOCASE,
  username TEXT UNIQUE COLLATE NOCASE,
  name TEXT,
  phone TEXT UNIQUE,
  telegram_chat_id TEXT,
  telegram_username TEXT,
  invite_expires_at INTEGER,
  password_hash TEXT NOT NULL,
  session_version INTEGER NOT NULL DEFAULT 1,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO admins_new
  (id, email, name, password_hash, session_version, failed_attempts, locked_until, last_login_at, created_at)
SELECT
  id, email, name, password_hash, session_version, failed_attempts, locked_until, last_login_at, created_at
FROM admins;

DROP TABLE admins;
ALTER TABLE admins_new RENAME TO admins;

-- One Telegram chat belongs to one account.
CREATE UNIQUE INDEX idx_admins_telegram_chat ON admins(telegram_chat_id) WHERE telegram_chat_id IS NOT NULL;

-- One-time "set your password" links. Only a SHA-256 of the token is stored, so a copy of the
-- database can't be used to take over an invite. A link works once and expires after 30 minutes.
CREATE TABLE admin_tokens (
  token_hash TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE INDEX idx_admin_tokens_admin ON admin_tokens(admin_id);
