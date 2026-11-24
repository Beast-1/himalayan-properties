/**
 * Tells the team when a form arrives, so enquiries don't sit unread in the admin.
 * Sends a Telegram message through a bot (free, no approval). The enquiry is already
 * saved in D1 by the time this runs, so a failed alert never loses anything.
 *
 * Needs the Worker secret TELEGRAM_BOT_TOKEN (set by `node scripts/setup-telegram.mjs`). Alerts go to
 * the chats in TELEGRAM_CHAT_ID and to every staff member linked through the bot; without a token
 * every function here quietly does nothing.
 */
import type { EnquiryInput, SubmissionInput } from "./forms";
import { sendMessage } from "./telegram";
import { formatPriceLabel } from "./utils";

const TELEGRAM_MAX = 3800; // Telegram's hard limit is 4096 characters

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

export function listingApprovalAlert(title: string, addedBy: string, listingId: string, origin: string): string {
  return [
    "New listing waiting for your approval",
    "",
    title,
    `Added by ${addedBy}. It is not on the website until you approve it.`,
    "",
    `${origin}/admin/properties/${listingId}`,
  ].join("\n");
}

export function deletionRequestAlert(title: string, requestedBy: string, listingId: string, origin: string): string {
  return [
    "Deletion requested",
    "",
    title,
    `${requestedBy} asked to delete this listing. It stays live until you decide.`,
    "",
    `${origin}/admin/properties/${listingId}`,
  ].join("\n");
}

export function staffJoinedAlert(
  who: { username: string; name: string | null; level: string; phone: string; telegramUsername: string | null },
  teamUrl: string,
): string {
  return [
    "A team member just connected",
    "",
    `${who.name ? `${who.name} (${who.username})` : who.username}, ${who.level}`,
    `Phone: ${who.phone}`,
    who.telegramUsername ? `Telegram: @${who.telegramUsername}` : null,
    "",
    "If this isn't who you expected, remove them on the Team page right away:",
    teamUrl,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

/** Sends the alert after the response has gone out, so a slow Telegram never slows the visitor. */
export function notifyStaff(env: Env, ctx: ExecutionContext, text: string): void {
  ctx.waitUntil(sendTelegram(env, text));
}

/** Like notifyStaff, but only to main admins: for things only they can act on. */
export function notifyAdmins(env: Env, ctx: ExecutionContext, text: string, exceptChatId?: string): void {
  ctx.waitUntil(sendTelegram(env, text, "admin", exceptChatId));
}

/**
 * Who gets the alerts: the chats in TELEGRAM_CHAT_ID (one id, or several separated by commas: each
 * person, or a group) plus every staff member who linked their Telegram through the bot. With
 * `onlyRole` set, linked staff of the other level are left out; the TELEGRAM_CHAT_ID chats are the
 * owner's own, so they always get everything.
 */
async function chatIds(env: Env, onlyRole?: "admin"): Promise<string[]> {
  const ids = new Set(
    (env.TELEGRAM_CHAT_ID ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)
  );
  try {
    const { results } = await env.DB.prepare(
      `SELECT telegram_chat_id AS id FROM admins WHERE telegram_chat_id IS NOT NULL ${onlyRole ? "AND role = ?1" : ""}`
    )
      .bind(...(onlyRole ? [onlyRole] : []))
      .all<{ id: string }>();
    for (const row of results) ids.add(row.id);
  } catch (e) {
    // A database hiccup must not stop the alert going to the chats we already know.
    console.error("Couldn't read linked staff chats", e instanceof Error ? e.message : "unknown error");
  }
  return [...ids];
}

async function sendTelegram(env: Env, text: string, onlyRole?: "admin", exceptChatId?: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  const ids = (await chatIds(env, onlyRole)).filter((id) => id !== exceptChatId);
  if (ids.length === 0) return;

  // Each recipient is sent separately, so one person blocking the bot never stops the others.
  await Promise.all(ids.map((chatId) => sendMessage(env, chatId, clip(text, TELEGRAM_MAX))));
}
