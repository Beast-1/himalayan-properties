/**
 * Tells the team when a form arrives, so enquiries don't sit unread in the admin.
 * Sends a Telegram message through a bot (free, no approval). The enquiry is already
 * saved in D1 by the time this runs, so a failed alert never loses anything.
 *
 * Needs two Worker secrets, set by `node scripts/setup-telegram.mjs`: TELEGRAM_BOT_TOKEN
 * and TELEGRAM_CHAT_ID. Without them every function here quietly does nothing.
 */
import type { EnquiryInput, SubmissionInput } from "./forms";
import { formatPriceLabel } from "./utils";

const TELEGRAM_MAX = 3800; // Telegram's hard limit is 4096 characters
const DEFAULT_API = "https://api.telegram.org";

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function receivedAt(): string {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function enquiryAlert(input: EnquiryInput, origin: string): string {
  return [
    "New enquiry",
    "",
    `Name: ${input.name}`,
    `Phone: ${input.phone}`,
    input.email ? `Email: ${input.email}` : null,
    "",
    clip(input.message, 1500),
    "",
    `Received ${receivedAt()} IST`,
    `${origin}/admin/enquiries`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function submissionAlert(input: SubmissionInput, origin: string): string {
  return [
    "New property listing submitted",
    "",
    `Name: ${input.name}`,
    `Phone: ${input.phone}`,
    `WhatsApp: ${input.whatsapp}`,
    input.email ? `Email: ${input.email}` : null,
    "",
    `${input.listingType} in ${input.location}`,
    `${input.title}`,
    `Asking ${formatPriceLabel(input.price)}, ${input.area}`,
    input.imageKeys.length ? `${input.imageKeys.length} photo${input.imageKeys.length === 1 ? "" : "s"} attached` : null,
    "",
    clip(input.description, 600),
    "",
    `Received ${receivedAt()} IST`,
    `${origin}/admin/submissions`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

/** Sends the alert after the response has gone out, so a slow Telegram never slows the visitor. */
export function notifyStaff(env: Env, ctx: ExecutionContext, text: string): void {
  ctx.waitUntil(sendTelegram(env, text));
}

/** TELEGRAM_CHAT_ID holds one chat id, or several separated by commas (each person, or a group). */
function chatIds(env: Env): string[] {
  return (env.TELEGRAM_CHAT_ID ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

async function sendTelegram(env: Env, text: string): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN;
  const ids = chatIds(env);
  if (!token || ids.length === 0) return;

  // Each recipient is sent separately, so one person blocking the bot never stops the others.
  await Promise.all(
    ids.map(async (chatId) => {
      try {
        const res = await fetch(`${env.TELEGRAM_API_BASE ?? DEFAULT_API}/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: chatId, text: clip(text, TELEGRAM_MAX), disable_web_page_preview: true }),
          signal: AbortSignal.timeout(8000),
        });
        // Only the status and Telegram's own error text are logged, never the URL (it contains the token).
        if (!res.ok) console.error("Telegram alert failed", res.status, (await res.text()).slice(0, 200));
      } catch (e) {
        console.error("Telegram alert failed", e instanceof Error ? e.name : "unknown error");
      }
    })
  );
}
