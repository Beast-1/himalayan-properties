/**
 * Worker secrets (set via `wrangler secret put`, not declared in
 * wrangler.jsonc, so `wrangler types` never generates these). Merges with
 * the auto-generated `Env` interface in worker-configuration.d.ts.
 */
interface Env {
  SESSION_SECRET: string;
  /** Telegram alerts for new enquiries. Optional: without both, no alert is sent. */
  TELEGRAM_BOT_TOKEN?: string;
  /** One chat id, or several separated by commas. */
  TELEGRAM_CHAT_ID?: string;
  /** Only for local testing against a fake Telegram server. Leave unset in production. */
  TELEGRAM_API_BASE?: string;
}
