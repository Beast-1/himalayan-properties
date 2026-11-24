-- The Telegram bot asks for a username first and the phone number second, so it has to remember
-- which invited account a chat said it was between the two messages. One row per chat, valid for
-- a few minutes; the row goes away with the account if that is removed.

CREATE TABLE bot_claims (
  chat_id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
