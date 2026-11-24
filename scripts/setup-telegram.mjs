#!/usr/bin/env node
/**
 * One-time setup for the Telegram alerts that fire when a Contact or List Property form arrives.
 *
 *   node scripts/setup-telegram.mjs            # saves the secrets on the live Worker
 *   node scripts/setup-telegram.mjs --dry-run  # checks the bot and the chats, saves nothing
 *   node scripts/setup-telegram.mjs --all      # alerts everyone who has messaged the bot, no questions
 *
 * Before running it:
 *   1. In Telegram, open @BotFather, send /newbot, pick a name, and copy the token it gives you.
 *   2. Everyone who should get alerts opens the bot, taps Start and sends it any message
 *      (a bot can't message someone first). Or add the bot to a group and write in the group.
 *      Telegram only keeps these messages for about 24 hours, so do this just before running.
 *
 * The token is typed at a hidden prompt and goes straight to Cloudflare as a secret
 * (TELEGRAM_BOT_TOKEN). The chats it found are saved as TELEGRAM_CHAT_ID (comma separated).
 * Run `npx wrangler login` as the client's account first.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import readline from "node:readline";

const API = process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
const dryRun = process.argv.includes("--dry-run");
const wranglerBin = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));

function die(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function ask(prompt, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: hidden });
    rl.question(prompt, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    if (hidden) rl._writeToOutput = () => {}; // typed characters are not echoed
  });
}

async function telegram(token, method, body) {
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    return await res.json();
  } catch {
    die("Couldn't reach Telegram. Check your internet connection and try again.");
  }
}

function putSecret(name, value) {
  const run = spawnSync(process.execPath, [wranglerBin, "secret", "put", name], {
    input: value,
    stdio: ["pipe", "ignore", "inherit"],
  });
  if (run.status !== 0) die(`Wrangler couldn't save ${name} (see above). Nothing was finished; run this again.`);
}

const pasted = process.env.SETUP_TELEGRAM_TOKEN || (await ask("Paste the bot token from BotFather: ", { hidden: true }));
// Pull the token out of whatever was pasted, so BotFather's whole message, quotes or stray spaces still work.
const token = pasted.match(/\d{5,}:[A-Za-z0-9_-]{30,}/)?.[0];
if (!token) {
  const hint = pasted.length === 0
    ? "Nothing arrived. The paste may not have reached the prompt."
    : `${pasted.length} characters arrived${pasted.includes(":") ? "" : " and none of them is a colon"}.`;
  die(
    `That doesn't look like a bot token. ${hint}\n` +
      "A token is one long line like 123456789:AAH..., with a colon in the middle. It is not the bot's name, username or t.me link.\n" +
      "Nothing was changed."
  );
}

const me = await telegram(token, "getMe");
if (!me.ok) die("Telegram didn't accept that token. Copy it again from @BotFather. Nothing was changed.");
console.log(`Bot found: @${me.result.username}`);

if (process.stdin.isTTY) {
  console.log(`\nNow open https://t.me/${me.result.username}, tap Start and send it any message.`);
  console.log("(For a team, add the bot to a group and send a message in the group instead.)");
  await ask("Press Enter once you've done that: ");
}

const updates = await telegram(token, "getUpdates", { limit: 100 });
if (updates.error_code === 409) {
  die(
    "The bot's webhook is on, so Telegram won't hand over its messages this way. Staff now link their own chat\n" +
      "through the bot (invite them on the Team page), or run `node scripts/telegram-webhook.mjs --remove` first. Nothing was changed."
  );
}
const chats = new Map();
for (const u of updates.result ?? []) {
  const chat = (u.message ?? u.edited_message ?? u.channel_post ?? u.my_chat_member)?.chat;
  if (chat) chats.set(chat.id, chat);
}
const list = [...chats.values()];
if (!list.length) die("The bot hasn't received a message yet. Send it one in Telegram, then run this again. Nothing was changed.");

const label = (c) => (c.title ? `${c.title} (group)` : [c.first_name, c.last_name].filter(Boolean).join(" ") || c.username || String(c.id));

// Everyone who has messaged the bot can get alerts: one person, several people, or a group.
let chosen = list;
if (list.length > 1 && !process.argv.includes("--all")) {
  console.log("\nThe bot has been messaged from more than one place:");
  list.forEach((c, i) => console.log(`  ${i + 1}. ${label(c)}`));
  const answer = await ask("Who should get the alerts? Type their numbers separated by commas (like 1,2), or 'all': ");
  if (answer.toLowerCase() === "all") {
    chosen = list;
  } else {
    const picks = [...new Set(answer.split(",").map((s) => Number(s.trim())))];
    if (!picks.length || picks.some((n) => !Number.isInteger(n) || n < 1 || n > list.length)) {
      die("Those weren't numbers from the list. Nothing was changed.");
    }
    chosen = picks.map((n) => list[n - 1]);
  }
}
console.log(`\nAlerts will go to: ${chosen.map(label).join(", ")}`);

if (dryRun) {
  console.log("Dry run: nothing saved and no test message sent.");
  process.exit(0);
}

putSecret("TELEGRAM_BOT_TOKEN", token);
putSecret("TELEGRAM_CHAT_ID", chosen.map((c) => String(c.id)).join(","));

let delivered = 0;
for (const c of chosen) {
  const sent = await telegram(token, "sendMessage", {
    chat_id: c.id,
    text: "Alerts are on. New enquiries and property listings from the website will appear here.",
  });
  if (sent.ok) delivered++;
  else console.log(`Couldn't send the test message to ${label(c)}. They may need to open the bot and tap Start.`);
}
console.log(
  delivered === chosen.length
    ? `Done. A test message just arrived for ${delivered === 1 ? "1 person" : `${delivered} people`}, and real enquiries will show up the same way.`
    : `Saved, but the test message reached ${delivered} of ${chosen.length}.`
);
