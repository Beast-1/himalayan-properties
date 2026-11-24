# Property Listing Site

A real-estate site for one agency: land, homes and commercial property listings, a filterable search, area and price-guide pages, enquiry and "list your property" forms, and a login-protected admin. Built with React Router (framework/SSR mode) on Cloudflare Workers, with D1 and R2.

The business's name, domain, slogans, contact details, logo and photos are private and kept out of this repository (see [Private files](#private-files)). The code reads them from `app/business.ts` and `public/`, which exist only on the machine that deploys the site.

## Tech Stack

- **React Router v8** (SSR framework mode) + TypeScript
- **Tailwind CSS v4**
- **Cloudflare Workers** via `@cloudflare/vite-plugin`: the same Worker serves the app and its static assets, with D1 (listings, enquiries, settings, admin accounts) and R2 (uploaded photos/videos, served from `/media/:name`) bound to it
- Self-hosted fonts via `@fontsource`: **Cinzel** (display) + **Josefin Sans** (body)
- No animation library: a single `Reveal` component (IntersectionObserver + CSS transitions) drives all scroll motion

## Private files

These are gitignored and must be present before building or deploying. A fresh clone needs them copied in from the deploying machine or recreated from the templates.

| Path | What it holds | Template |
| --- | --- | --- |
| `app/business.ts` | Name, domain, description, slogans, phone, WhatsApp, address, Google rating, profiles, stats | `app/business.example.ts` |
| `wrangler.jsonc` | Worker name, Cloudflare account id, D1 and R2 names and ids, custom domains | `wrangler.example.jsonc` |
| `public/assets/brand/` | Logo files: `logo-full.svg`, `logo.svg`, `logo-icon.png`, `wordmark-navy.png`, `wordmark-white.png` | none |
| `public/assets/photos/` | Site photography, plus `completed/` and `construction/` project photos | none |
| `public/favicon.ico`, `public/apple-touch-icon.png`, `public/og-image.jpg` | Browser icon, home-screen icon, share-preview image (1200 x 630) | none |
| `.dev.vars` | `SESSION_SECRET` for local development | none |

Before every push, check that none of these values reached a tracked file: `git grep --cached -nIi` for the name, domain, phone, address, emails and ids.

## Project Structure

```
app/
  routes/
    home.tsx                Hero with search, featured plots and homes, areas, stats, journey, why-us, about, sustainability, CTA
    properties.tsx          Collections hub, plus land, homes and commercial previews
    find-your-plot.tsx      Filterable listing grid (type, keyword, location, budget, land size, purpose, status)
    property-detail.tsx     Title and price, gallery, specs, utilities, highlights, map, site-visit and call buttons
    area.tsx                One page per area that has listings (/areas/:slug)
    land-prices.tsx         Price guide built from the listings
    land-converter.tsx      Decimal / katha / bigha / sq ft converter
    second-homes.tsx, build-your-home.tsx, why-us.tsx (served at /why-<business name>), about.tsx
    client-stories.tsx, journal.tsx   Honest empty states until real content exists (noindex)
    contact.tsx, list-property.tsx, privacy.tsx, terms.tsx
    sitemap[.]xml.tsx, robots[.]txt.tsx   Both built from the domain in app/business.ts
    admin.*.tsx             /admin: listings, List Property submissions, enquiries, team accounts, Google-rating settings
    media.$name.tsx         Serves uploaded photos/videos out of R2 at /media/:name
    api.public-media.tsx    Capped public upload used by the List Property form
    api.hello.tsx           Staff email check behind the home search bar's sign-in
  components/   layout (Navbar, Footer, BrandMark), home, property, forms, ui
  data/
    types.ts        Property / Collection / Purpose / filter types, type labels
    properties.ts   Listing filter and lookup helpers (the data itself is in D1)
    locations.ts    Areas and collections
  lib/          db (D1 data layer), media (R2), seo, guards (rate limits), notify (Telegram), whatsapp, utils
  config.ts     Site-wide content and the Business type; reads the private values from business.ts
workers/app.ts  Worker entry: redirects, security and robots headers, request handler
migrations/     D1 schema
scripts/        create-admin.mjs, setup-telegram.mjs
```

Listings live only in D1 and are managed from `/admin`; their photos and videos live in R2 and are stored as `/media/<uuid>.<ext>`. Nothing about a listing is in the code. `app/lib/db.ts` is the data layer, and every public page reads through the helpers in `app/data/properties.ts`.

Each listing has a type: land, second home, or commercial (shop, office, commercial plot). The List Property form offers the same three.

Deleting a listing in the admin removes it everywhere at once: the D1 row (so it drops off every page, search, the sitemap and structured data, and its page returns 404) and its files in R2. Taking a photo off a listing deletes that file when the edit is saved, or straight away if it was uploaded and removed before saving. A file that another listing or a List Property submission still uses is kept (`deleteUnusedMedia` in `app/lib/media.ts`). Large photos are shrunk in the browser before upload (`app/lib/shrink-image.ts`).

## Development

```bash
npm install
npm run dev
```

Runs on the actual Cloudflare Workers runtime (via `@cloudflare/vite-plugin`), not a generic Node server. Add `--port <n>` if 5173 is taken.

To check the production build on a phone on the same Wi-Fi: `npm run build`, then `npx vite preview --host 0.0.0.0 --port 4317` and open `http://<this machine's LAN IP>:4317`. On Windows a running preview locks `build/`, so stop it before the next `npm run build`.

## Deploying to Cloudflare

The Worker, its D1 database and its R2 bucket must sit on the same Cloudflare account. `wrangler.jsonc` pins that account, so deploying while logged in to any other account fails instead of landing somewhere wrong.

```bash
npx wrangler login   # sign in as the account that owns the site
npm run deploy        # builds, then wrangler deploy
```

Deploy from the machine that holds the [private files](#private-files); a fresh clone deploys without the logo and photos.

Database changes: add a numbered file to `migrations/`, back up the affected table first (`npx wrangler d1 export <db> --remote --table <table> --output backup.sql`), then `npx wrangler d1 migrations apply <db> --remote` before deploying the code that needs it. SQLite cannot change a CHECK constraint in place, so changing an allowed value means rebuilding the table (see `migrations/0006_commercial_listings.sql`).

After editing `wrangler.jsonc`, run `npm run build` before `wrangler deploy`: the build generates the config that gets deployed. Keep `workers_dev: true` next to `routes`, or Wrangler switches the `workers.dev` address off. Custom Domains refuse a hostname that still has an A/AAAA/CNAME record, so delete any parking records first.

### One-time setup on a fresh account

```bash
npx wrangler d1 create <db-name>          # put the name and id in wrangler.jsonc
npx wrangler r2 bucket create <bucket-name>
npx wrangler d1 migrations apply <db-name> --remote
npx wrangler secret put SESSION_SECRET
node scripts/create-admin.mjs you@example.com --remote   # the first admin
```

To move listings from another account, export the `properties` table there (`wrangler d1 export ... --table properties`), load it with `--file`, then copy the R2 objects the rows point at.

## Configuration

Site-wide content (journey steps, sustainability points) is in `app/config.ts`. Everything that identifies the business is in `app/business.ts`:

- **`name`, `url`, `description`, `tagline`, `slogans`**: used in page titles, share previews, structured data, the sitemap, robots.txt and the home page.
- **`email`**: `null` hides it until a working mailbox exists on the domain.
- **`profiles`**: Google Business Profile, social and portal links; added to the structured data as "same business" links.
- **`stats`** and **`googleRating`**: the figures on the home page; the rating can also be edited in `/admin/settings`.

No `.env` file is needed. The only secret is `SESSION_SECRET` (it signs the login cookie): locally it lives in `.dev.vars`, in production set it with `npx wrangler secret put SESSION_SECRET`. Add any future API key the same way.

## Admin accounts

Staff sign in at `/admin` with a username (or an email) and password. Accounts live in the D1 `admins` table: the username and/or email, an optional phone number and Telegram chat, and a salted PBKDF2 hash, never the password itself. Five wrong passwords lock an account for 15 minutes, and changing or resetting a password signs that person out everywhere.

- **First admin / forgotten password:** `node scripts/create-admin.mjs you@example.com --remote` (after `npx wrangler login`). It prompts for the password with hidden input; running it for an existing email resets that password. It reads the database name from `wrangler.jsonc`.
- **More admins or helpers:** sign in and use **Team** in the admin menu to invite people (see "Staff sign-up through Telegram" below), remove them, set the name each person is greeted by, and change your own password.
- **Quiet way in from the home page:** type a staff username (or email) into the hero search bar and press Search. The bar turns into "Hello, <name>" with a password field, which posts to the normal `/admin/login` (same lockout and rate limit) and lands in `/admin`. Any other search runs as usual. The lookup is `routes/api.hello.tsx`, limited to 10 a minute per visitor, and only recognises accounts that have a password (an unclaimed invite doesn't count). Trade-offs: someone who types a staff member's exact username or email sees their greeting name; and a username that is also a word visitors search for (an area name, "plot", the business name) would turn their search into a login box, so the Team page refuses those, and anything that looks like an email.
- **If login fails with a CPU-time error (Cloudflare error 1102)** on a small Workers plan, re-create the account with a lighter hash: `node scripts/create-admin.mjs you@example.com --remote --iterations 20000`.

## Two staff levels and approvals

Every account is either an **Admin** or an **Assistant admin** (chosen when inviting, and changeable by an admin on the Team page; takes effect straight away). Accounts that existed before this was added are Admins.

- **Admin:** everything, including approving and deleting listings and the whole Team page.
- **Assistant admin:** the day-to-day work (listings, owner submissions, enquiries, settings), with two limits. A listing they add is saved **hidden** (`properties.approval = 'pending'`): it is left out of every public page, search and the sitemap until an admin opens it and presses **Approve and publish**. They can't delete a listing, only **Request deletion**; the listing stays live until an admin presses **Approve and delete** or **Keep the listing**, and the assistant can withdraw the request. Edits they make to a listing that is already live go live at once.
- **Team page:** admins only, because anyone who could invite or promote people could skip the approval. An assistant sees only **My account** (change your own password). Every check is repeated on the server for each action, so posting a form by hand gets a 403.
- **Alerts:** when an assistant adds a listing or asks for a deletion, the admins (the chats in `TELEGRAM_CHAT_ID` and linked Admin accounts, not other assistants) get a Telegram message with a link. The Properties list and dashboard also show what is waiting.
- At least one Admin who can sign in must always exist: the last one can't be removed or demoted.

## Staff sign-up through Telegram

New staff never get a password from anyone. On **Team → Invite** an admin enters the person's name, the username they will sign in with (3 to 32 letters, numbers, dots, dashes, underscores or `@`; capitals don't matter), and their level (a mobile number is optional); the person then types that username to the Telegram bot, proves their phone number, and the bot sends them a one-time link to choose their own password.

1. The invited person opens the bot (the Team page shows the link), taps **Start** and types the username they were given.
2. If an invite with that username is still open (7 days), the bot asks them to tap **Share my phone number**. Telegram itself supplies the number, and the shared contact must be the sender's own, so it can't be typed in or forwarded. If the invite already had a number, it must match; if not, the number is recorded on the account. The chat is then linked to the account and the bot sends `/admin/set-password/<token>`. The bot remembers "this chat typed this username" for 15 minutes in the `bot_claims` table (migration 0009).
3. The link works once and expires in 30 minutes (only a SHA-256 of the token is stored). Opening it doesn't use it up, so chat-app link previews are harmless; submitting a valid password does. They are signed in straight after.
4. Every username that can't be set up (unknown, already set up, expired, or taken by another chat) gets the same reply, so the bot never says which usernames have accounts. Whoever claims an invite first wins, so **the admins get a Telegram message the moment someone connects, with the number and Telegram handle**: if it isn't the person you expected, remove them on the Team page. Only private chats are answered (a number typed as plain text is never accepted, only the share button), each chat is limited to 12 messages a minute, and the webhook refuses every request that doesn't carry Telegram's secret header (404).
5. Staff who linked their Telegram also get the enquiry and listing alerts, in addition to the chats in `TELEGRAM_CHAT_ID`.

On **Team**, an invite nobody has claimed shows "Invited" (or "Invite expired", with **Renew invite**), and anyone with a linked Telegram has **Send new password link**, which is also how a forgotten password is reset for them.

**Connect the bot to the site (once):**
1. Apply migrations `0007_admin_invites.sql`, `0008_roles_and_approvals.sql` and `0009_bot_claims.sql` to the live database (back up first, as 0007 rebuilds the `admins` table; existing accounts are copied across unchanged and stay full admins, and every existing listing stays live), then deploy the site.
2. `npx wrangler login` as the client's account, then `node scripts/telegram-webhook.mjs`. It takes the bot token at a hidden prompt, saves a random `TELEGRAM_WEBHOOK_SECRET` on the Worker and registers `https://<site>/api/telegram` with Telegram. `--status` shows what is registered; `--remove` turns it off.
3. Invite people on the Team page.

While the webhook is on, Telegram refuses `getUpdates`, so `scripts/setup-telegram.mjs` can no longer discover chats (it says so); staff link themselves through the bot instead. The bot token still has to be saved first with `setup-telegram.mjs`, or by hand with `wrangler secret put TELEGRAM_BOT_TOKEN`, as before.

Local testing without Telegram: put `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` and `TELEGRAM_API_BASE=http://127.0.0.1:<port>` in `.dev.vars`, run a tiny server on that port that answers `{"ok":true}`, and POST a fake update to `/api/telegram` with the header `X-Telegram-Bot-Api-Secret-Token`.

## Enquiry alerts and spam protection

Contact and List Property submissions are saved in D1 (read them in `/admin/enquiries` and `/admin/submissions`) and, once set up, also sent to Telegram the moment they arrive. The alert goes out after the visitor's response, so a slow or failed Telegram never loses an enquiry or slows the form.

- **Set up the alerts (once):** in Telegram, message @BotFather, send `/newbot` and copy the token. Open the new bot and send it any message. Then, after `npx wrangler login`, run `node scripts/setup-telegram.mjs`. It takes the token at a hidden prompt, finds the chat, saves `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as Worker secrets, and sends a test message. `--dry-run` checks the bot without saving anything.
- **More than one person:** invite them on the Team page and they link themselves through the bot (see "Staff sign-up through Telegram"); every linked staff member gets the alerts automatically. Before the webhook is on you can instead have everyone open the bot, tap Start and send any message (Telegram keeps those about 24 hours), then run the script and pick them, or add `--all`; it replaces the `TELEGRAM_CHAT_ID` list, so include everyone who should still get alerts.
- **Spam protection:** both forms have a hidden field that only scripts fill in, and exact per-visitor limits kept in the D1 `rate_hits` table (`app/lib/guards.ts`): 5 submissions a minute per form, 20 public photo uploads a minute, 10 login attempts a minute, and one message per phone number per hour on each form. Cloudflare's own rate-limit binding is approximate and let bursts through on the live site, so it is not used. The Contact form takes Indian mobile numbers only (`app/lib/phone.ts`).

## Search visibility (SEO)

Every public page builds its tags with `pageMeta` in `app/lib/seo.ts`: a unique title and description, a canonical link, Open Graph and Twitter tags with absolute image URLs, and structured data (`WebSite` and `RealEstateAgent` on the home page, `RealEstateListing` and a breadcrumb trail on each listing). Filtered `/find-your-plot` URLs point their canonical at the plain page. Placeholder and legal pages (`/journal`, `/client-stories`, `/privacy`, `/terms`) are `noindex` and left out of the sitemap.

`sitemap.xml` lists every listing with its photos and last-edited date. The domain in `app/business.ts` is the one address for every page: `www` and `workers.dev` redirect to it with a 301 for reads, and so does a trailing slash (`workers/app.ts`). Everything under `/admin`, and the whole `workers.dev` address, carries `X-Robots-Tag: noindex`. Cache times for static files are in `public/_headers`.

## Not yet connected

- **Email notifications**: alerts go to Telegram only.
- **Client Stories, Journal articles, completed-project photos, team bios**: honest empty or coming-soon states until real content exists.
- **`/privacy`**: a placeholder; replace it with a reviewed policy.
- **`/terms`**: written for a real-estate agency; have it reviewed by a lawyer before relying on it.
