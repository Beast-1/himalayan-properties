-- Admin and helper accounts for /admin. Staff only: customers and visitors never get an account.
-- Passwords are never stored, only a salted PBKDF2 hash (see app/lib/password.ts).

CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  -- Bumped on every password change/reset; a session cookie only works while it matches
  session_version INTEGER NOT NULL DEFAULT 1,
  -- Lockout after repeated wrong passwords (see app/lib/admins.ts)
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
