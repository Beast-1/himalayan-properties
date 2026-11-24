/**
 * Talking to the Telegram bot: the one place that holds the token, so nothing else builds a
 * Telegram URL. Used by the enquiry alerts (notify.ts), the staff sign-up bot
 * (routes/api.telegram.tsx) and the Team page.
 */

const DEFAULT_API = "https://api.telegram.org";

interface TelegramReply<T> {
  ok: boolean;
  result?: T;
}

/**
 * Calls one Bot API method. Returns null when the bot isn't set up or Telegram can't be reached.
 * Only the status and Telegram's own error text are logged, never the URL (it contains the token).
 */
async function call<T>(env: Env, method: string, body: Record<string, unknown>): Promise<TelegramReply<T> | null> {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`${env.TELEGRAM_API_BASE ?? DEFAULT_API}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`Telegram ${method} failed`, res.status, (await res.text()).slice(0, 200));
      return { ok: false };
    }
    return (await res.json()) as TelegramReply<T>;
  } catch (e) {
    console.error(`Telegram ${method} failed`, e instanceof Error ? e.name : "unknown error");
    return null;
  }
}

/** The extra keyboard options Telegram accepts on a message; only what this site uses. */
export type ReplyMarkup =
  | { keyboard: { text: string; request_contact?: boolean }[][]; resize_keyboard: boolean; one_time_keyboard: boolean }
  | { remove_keyboard: true };

/** Sends a plain-text message to one chat. True when Telegram accepted it. */
export async function sendMessage(env: Env, chatId: string | number, text: string, replyMarkup?: ReplyMarkup): Promise<boolean> {
  const reply = await call(env, "sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
  return reply?.ok === true;
}

let botUsername: string | null = null;

/** The bot's @username, for the "open the bot" link on the Team page. Looked up once per Worker instance. */
export async function getBotUsername(env: Env): Promise<string | null> {
  if (botUsername) return botUsername;
  const reply = await call<{ username?: string }>(env, "getMe", {});
  botUsername = reply?.result?.username ?? null;
  return botUsername;
}

/** Compares two secrets without stopping at the first different character. */
export function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
