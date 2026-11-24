#!/usr/bin/env node
/**
 * Connects the Telegram bot to the website, so invited staff can prove their phone number to the
 * bot and get a one-time link to set their password (see "Staff sign-up through Telegram" in the README).
 *
 *   node scripts/telegram-webhook.mjs            # saves a secret on the live Worker and registers the webhook
 *   node scripts/telegram-webhook.mjs --status   # shows what Telegram currently has registered, changes nothing
 *   node scripts/telegram-webhook.mjs --remove   # turns the webhook off again
 *   node scripts/telegram-webhook.mjs --url https://example.com   # the site's address, if it isn't in app/business.ts
 *
 * Do this AFTER the website with the /api/telegram route is deployed. The bot token is typed at a
 * hidden prompt (or read from SETUP_TELEGRAM_TOKEN) and is only sent to Telegram. A random secret
 * is created, saved on the Worker as TELEGRAM_WEBHOOK_SECRET and given to Telegram, which sends it
 * back on every call; the website refuses anything without it. Run `npx wrangler login` as the
 * client's account first.
 *
 * While a webhook is registered Telegram will not hand messages to `getUpdates`, so
 * scripts/setup-telegram.mjs cannot find new chats; staff link themselves through the bot instead.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import readline from "node:readline";

const API = process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
const args = process.argv.slice(2);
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
  if (run.status !== 0) die(`Wrangler couldn't save ${name} (see above). Nothing was registered with Telegram.`);
}

// The site's address: --url, else the one in app/business.ts (kept out of GitHub).
function siteUrl() {
  const flag = args.indexOf("--url");
  let url = flag >= 0 ? args[flag + 1] : null;
  if (!url) {
    try {
      url = readFileSync(new URL("../app/business.ts", import.meta.url), "utf8").match(/\burl:\s*["']([^"']+)["']/)?.[1];
    } catch {
      /* falls through to the error below */
    }
  }
  if (!url || !/^https:\/\/[^/\s]+$/.test(url.replace(/\/$/, ""))) {
    die("Couldn't work out the site's address. Pass it like: --url https://your-domain.example (https, no path).");
  }
  return url.replace(/\/$/, "");
}

const pasted = process.env.SETUP_TELEGRAM_TOKEN || (await ask("Paste the bot token from BotFather: ", { hidden: true }));
const token = pasted.match(/\d{5,}:[A-Za-z0-9_-]{30,}/)?.[0];
if (!token) die("That doesn't look like a bot token (a long line like 123456789:AAH...). Nothing was changed.");

const me = await telegram(token, "getMe");
if (!me.ok) die("Telegram didn't accept that token. Copy it again from @BotFather. Nothing was changed.");
console.log(`Bot found: @${me.result.username}`);

if (args.includes("--status")) {
  const info = (await telegram(token, "getWebhookInfo")).result ?? {};
  console.log(info.url ? `Webhook is on: ${info.url}` : "No webhook is registered.");
  if (info.last_error_message) console.log(`Last Telegram error: ${info.last_error_message}`);
  if (info.pending_update_count) console.log(`Messages waiting: ${info.pending_update_count}`);
  process.exit(0);
}

if (args.includes("--remove")) {
  const done = await telegram(token, "deleteWebhook", {});
  if (!done.ok) die("Telegram didn't turn the webhook off. Nothing was changed.");
  console.log("Webhook removed. The bot still sends alerts; it just no longer hears from staff.");
  process.exit(0);
}

const url = `${siteUrl()}/api/telegram`;
const secret = randomBytes(32).toString("hex");

// The secret goes live on the Worker first, so the very first call from Telegram is already accepted.
putSecret("TELEGRAM_WEBHOOK_SECRET", secret);

const set = await telegram(token, "setWebhook", { url, secret_token: secret, allowed_updates: ["message"] });
if (!set.ok) {
  die(
    `Telegram refused the webhook (${set.description ?? "no reason given"}).\n` +
      "Is the website with the /api/telegram route deployed, and is the address right? The secret was saved but nothing is registered."
  );
}

const info = (await telegram(token, "getWebhookInfo")).result ?? {};
console.log(`Done. Telegram will now send the bot's messages to ${url}`);
if (info.last_error_message) console.log(`Note: Telegram reports "${info.last_error_message}". Check that the site is deployed.`);
console.log(`Next: invite someone on the Team page, then have them open https://t.me/${me.result.username} and tap Start.`);
