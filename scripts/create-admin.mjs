#!/usr/bin/env node
/**
 * Creates an admin account, or resets the password of an existing one.
 *
 *   node scripts/create-admin.mjs you@example.com --remote     # the live site
 *   node scripts/create-admin.mjs you@example.com --local      # local dev database
 *
 * Options
 *   --iterations N   PBKDF2 cost (default 100000, the most Workers allow). Lower it only if
 *                    logins fail on a small Cloudflare plan with a CPU-time error.
 *
 * The password is typed at a hidden prompt (or read from CREATE_ADMIN_PASSWORD for scripts)
 * and never written anywhere: only its salted hash goes to the database. The hash format
 * matches app/lib/password.ts. Run `npx wrangler login` as the client's account first for --remote.
 */
import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import readline from "node:readline";

// The D1 database named in wrangler.jsonc (kept out of GitHub; see wrangler.example.jsonc).
const DB_NAME = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8").match(/"database_name"\s*:\s*"([^"]+)"/)?.[1];
if (!DB_NAME) {
  console.error("No database_name found in wrangler.jsonc. Copy wrangler.example.jsonc to wrangler.jsonc and fill it in.");
  process.exit(1);
}
const MIN_LENGTH = 12;

const args = process.argv.slice(2);
const email = (args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a)) ?? "").trim().toLowerCase();
const target = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const iterIdx = args.indexOf("--iterations");
const iterations = iterIdx >= 0 ? Number(args[iterIdx + 1]) : 100_000;

function die(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

if (!/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) || email.length > 254) {
  die("Usage: node scripts/create-admin.mjs <email> --remote|--local [--iterations N]");
}
if (!target) die("Say where: add --remote (the live site) or --local (your dev database).");
if (!Number.isInteger(iterations) || iterations < 1 || iterations > 100_000) die("--iterations must be between 1 and 100000.");

function askHidden(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(prompt, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    rl._writeToOutput = () => {}; // typed characters are not echoed
  });
}

let password = process.env.CREATE_ADMIN_PASSWORD;
if (!password) {
  password = await askHidden(`Password for ${email} (at least ${MIN_LENGTH} characters): `);
  if (password !== (await askHidden("Type it again: "))) die("Those didn't match. Nothing was changed.");
}
if (password.length < MIN_LENGTH) die(`Use at least ${MIN_LENGTH} characters. Nothing was changed.`);
if (password.length > 200) die("That password is too long. Nothing was changed.");
if (new Set(password).size < 5) die("That password is too repetitive. Nothing was changed.");

const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, iterations, 32, "sha256");
const stored = `pbkdf2-sha256$${iterations}$${salt.toString("base64")}$${hash.toString("base64")}`;

// Creating a new admin, or resetting an existing one (which also signs them out everywhere).
const sql =
  `INSERT INTO admins (id, email, password_hash) VALUES ('${randomUUID()}', '${email}', '${stored}') ` +
  `ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, ` +
  `session_version = session_version + 1, failed_attempts = 0, locked_until = NULL`;

const wranglerBin = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
const run = spawnSync(process.execPath, [wranglerBin, "d1", "execute", DB_NAME, target, "--command", sql], {
  stdio: ["ignore", "ignore", "inherit"],
});
if (run.status !== 0) die("Wrangler could not write to the database (see above). Nothing was changed.");

console.log(`Done. ${email} can now sign in${target === "--remote" ? " at /admin on the live site" : " locally"}.`);
