import { siteConfig } from "~/config";
import {
  SET_PASSWORD_MINUTES,
  clearClaim,
  createPasswordToken,
  findInviteById,
  findInviteByUsername,
  getClaim,
  inviteOpenFor,
  linkTelegram,
  normalizeUsername,
  roleLabel,
  startClaim,
} from "~/lib/admins";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { isKeyLimited } from "~/lib/guards";
import { notifyAdmins, staffJoinedAlert } from "~/lib/notify";
import { parsePhone } from "~/lib/phone";
import { sameSecret, sendMessage } from "~/lib/telegram";
import type { Route } from "./+types/api.telegram";

/** The parts of a Telegram update this bot reads. */
interface TelegramUpdate {
  message?: {
    chat: { id: number; type: string };
    from?: { id: number; username?: string; is_bot?: boolean };
    text?: string;
    contact?: { phone_number: string; user_id?: number };
  };
}

const ok = () => new Response("ok");

const SHARE_NUMBER_KEYBOARD = {
  keyboard: [[{ text: "Share my phone number", request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

// One message for every username that can't be set up (unknown, already set up, expired, taken by
// another chat), so the bot never says which usernames have accounts.
const NOT_READY =
  "That username isn't ready to be set up. Check it with the person who invited you, and ask them to renew the invite if it has expired.";

/**
 * Where Telegram delivers every message sent to the bot. It is how invited staff connect their
 * Telegram and get their one-time "set your password" link:
 *
 *   1. They type the username they were given.
 *   2. If an open invite has that username, the bot asks them to tap "Share my phone number".
 *      Telegram itself supplies the number (and the shared contact must be the sender's own), so
 *      it can't be typed or forwarded. If the invite already had a number, it must match.
 *   3. The chat is linked to the account, the number is recorded, and the bot sends a link that
 *      works once and expires in 30 minutes. The admins are told, with the number, so they can
 *      see it is the right person.
 *
 * Only Telegram can call this: it sends the secret set by scripts/telegram-webhook.mjs in a header,
 * and anything without it gets a 404. Always answers 200 once past that check, so Telegram doesn't
 * keep retrying a message that was simply refused.
 */
export async function action({ request, context }: Route.ActionArgs) {
  if (request.method !== "POST") {
    throw new Response("Method not allowed", { status: 405 });
  }

  const { env, ctx } = context.get(cloudflareContext);
  const secret = env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !sameSecret(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", secret)) {
    return new Response("Not found", { status: 404 });
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  const message = update?.message;
  // Private chats only: the bot ignores groups, channels and other bots.
  if (!message?.from || message.from.is_bot || message.chat.type !== "private") return ok();

  const chatId = String(message.chat.id);
  // Telegram's own servers make these calls, so the limit is per chat, not per IP.
  if (await isKeyLimited(env, `telegram:${chatId}`, 12, 60)) return ok();

  const reply = (text: string, keyboard = false) =>
    sendMessage(env, chatId, text, keyboard ? SHARE_NUMBER_KEYBOARD : { remove_keyboard: true });

  /** A fresh one-time link, sent to this chat. */
  const sendLink = async (adminId: string, intro: string) => {
    const token = await createPasswordToken(env.DB, adminId);
    await reply(
      `${intro}\n\nSet your password here. The link works once and expires in ${SET_PASSWORD_MINUTES} minutes:\n` +
        `${new URL(`/admin/set-password/${token}`, siteConfig.url)}\n\n` +
        "New enquiries and property listings from the website will also appear in this chat.",
    );
  };

  // ---- A shared contact: the second step ----
  const contact = message.contact;
  if (contact) {
    // The button only ever shares your own contact; a forwarded or typed-in contact is someone else's.
    if (contact.user_id !== message.from.id) {
      await reply("Please use the button below to share your own phone number.", true);
      return ok();
    }

    const claimedId = await getClaim(env.DB, chatId);
    if (!claimedId) {
      await reply("Please type your username first.");
      return ok();
    }
    const found = await findInviteById(env.DB, claimedId);
    if (!found || !inviteOpenFor(found, chatId)) {
      await reply(NOT_READY);
      return ok();
    }
    const invite = found;

    const phone = parsePhone(contact.phone_number);
    if (!phone.ok) {
      await reply("Only Indian mobile numbers (+91) can be used here. Ask an admin for help.");
      return ok();
    }
    if (invite.phone && invite.phone !== phone.value) {
      await reply("This number doesn't match the one you were invited with. Ask an admin to check it on the Team page.");
      return ok();
    }

    const linked = await linkTelegram(env.DB, invite.id, chatId, message.from.username ?? null, phone.value);
    if (linked !== "ok") {
      await reply(
        linked === "phone-taken"
          ? "This number already belongs to someone else on the team. Ask an admin for help."
          : "This account is already connected to another Telegram account. Ask an admin for help.",
      );
      return ok();
    }
    await clearClaim(env.DB, chatId);

    await sendLink(invite.id, `Thanks. Your number is confirmed${invite.name ? `, ${invite.name}` : ""}.`);
    notifyAdmins(
      env,
      ctx,
      staffJoinedAlert(
        {
          username: invite.username ?? "(no username)",
          name: invite.name,
          level: roleLabel[invite.role],
          phone: invite.phone ?? phone.value,
          telegramUsername: message.from.username ?? null,
        },
        String(new URL("/admin/team", siteConfig.url)),
      ),
      chatId,
    );
    return ok();
  }

  // ---- Text: the first step is the username ----
  const text = message.text?.trim() ?? "";
  const username = text.startsWith("/") ? null : normalizeUsername(text);
  if (!username) {
    await reply(`Hello. To set up your ${siteConfig.name} admin access, type the username you were given.`);
    return ok();
  }

  const found = await findInviteByUsername(env.DB, username);
  if (!found || !inviteOpenFor(found, chatId)) {
    await reply(NOT_READY);
    return ok();
  }
  const invite = found;

  // Already connected from this very chat (the number was confirmed earlier): just send a new link.
  if (invite.telegramChatId === chatId) {
    await sendLink(invite.id, "Here is a new link.");
    return ok();
  }

  await startClaim(env.DB, chatId, invite.id);
  await reply("Thanks. Now tap the button below to share your phone number. Telegram confirms that it is really yours.", true);
  return ok();
}
