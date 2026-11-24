import { useEffect, useRef } from "react";
import { Form, data, useActionData, useNavigation } from "react-router";
import { requireAdmin } from "~/lib/auth";
import {
  SET_PASSWORD_MINUTES,
  adminLabel,
  checkCurrentPassword,
  checkUsername,
  countMainAdmins,
  createPasswordToken,
  deleteAdmin,
  getSessionVersion,
  getTelegramChat,
  inviteAdmin,
  listAdmins,
  normalizeName,
  normalizeRole,
  renewInvite,
  roleLabel,
  setAdminName,
  setAdminPassword,
  setAdminRole,
  type AdminSummary,
} from "~/lib/admins";
import { isKeyLimited } from "~/lib/guards";
import { checkPasswordStrength, MIN_PASSWORD_LENGTH } from "~/lib/password";
import { parsePhone } from "~/lib/phone";
import { createSessionCookieValue, setSessionCookieHeader } from "~/lib/session";
import { getBotUsername, sendMessage } from "~/lib/telegram";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { siteConfig } from "~/config";
import type { Route } from "./+types/admin.team";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const me = await requireAdmin(request, env);
  const isMainAdmin = me.role === "admin";
  return {
    me: { id: me.id, who: adminLabel(me), isMainAdmin },
    // An assistant only gets the change-your-password form, so nothing about the team is sent to them.
    admins: isMainAdmin ? await listAdmins(env.DB) : [],
    // Without both the bot can't receive messages, so invites can't be claimed yet.
    botReady: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_WEBHOOK_SECRET),
    botUsername: isMainAdmin ? await getBotUsername(env) : null,
  };
}

type Outcome = { intent: string; ok: boolean; message: string };

const fail = (intent: string, message: string) => data<Outcome>({ intent, ok: false, message }, { status: 400 });

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  const me = await requireAdmin(request, env);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  // Changing your own password is open to everyone. Everything else here manages other people, so it
  // is for main admins only: an assistant who could invite or remove people could give themselves
  // the main admin's powers and skip the approval step.
  if (intent !== "password" && me.role !== "admin") throw new Response("Only a main admin can do this.", { status: 403 });

  if (intent === "invite") {
    const username = checkUsername(form.get("username"));
    // Optional: if it is given, the number the person shares with the bot has to match it.
    const rawPhone = String(form.get("phone") ?? "").trim();
    const phone = rawPhone ? parsePhone(rawPhone) : null;
    const name = normalizeName(form.get("name"));
    const role = normalizeRole(form.get("role"));
    if (!username.ok) return fail(intent, username.error);
    if (phone && !phone.ok) return fail(intent, phone.error);
    if (!role) return fail(intent, "Choose Admin or Assistant admin.");
    const invited = await inviteAdmin(env.DB, { username: username.value, name, phone: phone?.ok ? phone.value : null, role });
    if (!invited.ok) return fail(intent, invited.error);
    return data<Outcome>({
      intent,
      ok: true,
      message: `${name ?? username} is invited. Send them the bot link below; they have 7 days to open it, type their username and share their phone number.`,
    });
  }

  if (intent === "renew") {
    const id = String(form.get("id") ?? "");
    const renewed = await renewInvite(env.DB, id);
    return renewed
      ? data<Outcome>({ intent, ok: true, message: "Invite renewed for another 7 days." })
      : fail(intent, "That invite can't be renewed.");
  }

  if (intent === "sendlink") {
    const id = String(form.get("id") ?? "");
    if (await isKeyLimited(env, `sendlink:${me.id}`, 10, 3600)) {
      return fail(intent, "Too many links sent just now. Try again in an hour.");
    }
    const chat = await getTelegramChat(env.DB, id);
    if (!chat) return fail(intent, "They haven't shared their phone number with the bot yet.");
    const token = await createPasswordToken(env.DB, id);
    const sent = await sendMessage(
      env,
      chat.chatId,
      `${siteConfig.name} admin: you've been sent a link to set a new password. It works once and expires in ${SET_PASSWORD_MINUTES} minutes:\n` +
        `${new URL(`/admin/set-password/${token}`, siteConfig.url)}`,
    );
    if (!sent) return fail(intent, "Telegram didn't deliver it. Ask them to open the bot and tap Start, then try again.");
    return data<Outcome>({
      intent,
      ok: true,
      message: `Link sent to ${chat.name ?? chat.username ?? "them"} on Telegram. It works once and expires in ${SET_PASSWORD_MINUTES} minutes.`,
    });
  }

  if (intent === "setrole") {
    const id = String(form.get("id") ?? "");
    const role = normalizeRole(form.get("role"));
    if (!role) return fail(intent, "Choose Admin or Assistant admin.");
    if (id === me.id) return fail(intent, "You can't change your own level.");
    return (await setAdminRole(env.DB, id, role))
      ? data<Outcome>({ intent, ok: true, message: `Changed to ${roleLabel[role]}. It applies straight away.` })
      : fail(intent, "There must always be at least one admin.");
  }

  if (intent === "rename") {
    const id = String(form.get("id") ?? "");
    const name = normalizeName(form.get("name"));
    await setAdminName(env.DB, id, name);
    return data<Outcome>({ intent, ok: true, message: name ? `Saved. The greeting now says "Hello, ${name}".` : "Name removed." });
  }

  if (intent === "password") {
    const current = String(form.get("current") ?? "");
    const next = String(form.get("next") ?? "");
    if (next !== String(form.get("confirm") ?? "")) return fail(intent, "The new passwords don't match.");
    if (!(await checkCurrentPassword(env.DB, me.id, current))) return fail(intent, "Your current password is wrong.");
    const weak = checkPasswordStrength(next, me.username ?? me.email ?? undefined);
    if (weak) return fail(intent, weak);
    await setAdminPassword(env.DB, me.id, next);
    // Every old cookie of this admin just stopped working; hand this browser a fresh one.
    const version = (await getSessionVersion(env.DB, me.id)) ?? 1;
    const cookie = await createSessionCookieValue(env.SESSION_SECRET, { sub: me.id, v: version });
    return data<Outcome>(
      { intent, ok: true, message: "Password changed. Other devices have been signed out." },
      { headers: { "Set-Cookie": setSessionCookieHeader(cookie) } },
    );
  }

  if (intent === "remove") {
    const id = String(form.get("id") ?? "");
    if (id === me.id) return fail(intent, "You can't remove your own account.");
    const target = (await listAdmins(env.DB)).find((a) => a.id === id);
    // Someone still waiting to set a password isn't one of the admins who can sign in.
    if (target?.role === "admin" && target.hasPassword && (await countMainAdmins(env.DB)) <= 1) {
      return fail(intent, "There must always be at least one admin.");
    }
    await deleteAdmin(env.DB, id);
    return data<Outcome>({ intent, ok: true, message: "Removed. If they were signed in, they are signed out." });
  }

  return fail(intent, "Unknown action.");
}

const inputClass =
  "w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none";
const labelClass = "mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500";
const buttonClass =
  "rounded-lg bg-navy-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-900 disabled:opacity-60";
const linkButtonClass = "min-h-11 px-2 text-sm text-ice-600 hover:text-ice-500 disabled:opacity-60 lg:min-h-0";

function Result({ outcome, intent }: { outcome: Outcome | undefined; intent: string }) {
  if (!outcome || outcome.intent !== intent) return null;
  return (
    <p role={outcome.ok ? "status" : "alert"} className={`text-sm ${outcome.ok ? "text-emerald-700" : "text-red-600"}`}>
      {outcome.message}
    </p>
  );
}

/** One line on where this person is in getting set up. Dates are UTC so the server and browser agree. */
function statusLine(a: AdminSummary): string {
  if (a.hasPassword) return a.lastLoginAt ? `Last sign-in ${a.lastLoginAt} UTC` : "Has not signed in yet";
  if (a.telegramLinked) return "Phone confirmed on Telegram. Waiting for them to set a password.";
  if (a.inviteExpiresAt && a.inviteExpiresAt * 1000 > Date.now()) {
    return `Invited. Waiting for them to open the bot (until ${new Date(a.inviteExpiresAt * 1000).toISOString().slice(0, 10)}).`;
  }
  return "Invite expired.";
}

export default function AdminTeam({ loaderData }: Route.ComponentProps) {
  const { me, admins, botReady, botUsername } = loaderData;
  const outcome = useActionData<Outcome>();
  const busy = useNavigation().state !== "idle";
  const botLink = botUsername ? `https://t.me/${botUsername}` : null;

  // After a successful invite, empty the form so the same person can't be sent twice by accident.
  const inviteForm = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (outcome?.ok && outcome.intent === "invite") inviteForm.current?.reset();
  }, [outcome]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl text-navy-950">{me.isMainAdmin ? "Team" : "My account"}</h1>
        {me.isMainAdmin ? (
          <>
            <p className="mt-2 max-w-xl text-sm text-ink-500">
              Everyone here can sign in to this admin. An <strong className="font-medium">Admin</strong> can do everything.
              An <strong className="font-medium">Assistant admin</strong> can do the day-to-day work, but a listing they add
              stays off the website until an admin approves it, and they can only ask for a listing to be deleted. Only
              admins can open this page. Only staff are listed; visitors never get an account.
            </p>
            <p className="mt-2 max-w-xl text-sm text-ink-500">
              The quick way in: type your username (or email) into the search bar on the home page and press Search. It
              greets you by the name below and asks for your password. A username that is also a word people search for,
              like an area name, isn't allowed.
            </p>
          </>
        ) : (
          <p className="mt-2 max-w-xl text-sm text-ink-500">
            Signed in as {me.who}. Only an admin can manage the team.
          </p>
        )}
      </div>

      {me.isMainAdmin && (
        <>
      <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
        <h2 className="font-display text-lg text-navy-950">Admins ({admins.length})</h2>
        <ul className="mt-4 divide-y divide-mist-200">
          {admins.map((a) => {
            const label = adminLabel(a);
            const inviteOpen = !a.hasPassword && !a.telegramLinked;
            const inviteExpired = inviteOpen && !(a.inviteExpiresAt && a.inviteExpiresAt * 1000 > Date.now());
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-navy-950">
                    {label}
                    {a.id === me.id && <span className="ml-2 rounded-full bg-ice-100 px-2 py-0.5 text-xs text-ice-600">You</span>}
                    <span className="ml-2 rounded-full bg-mist-100 px-2 py-0.5 text-xs text-ink-500">{roleLabel[a.role]}</span>
                  </p>
                  {(a.phone || a.telegramUsername) && (
                    <p className="text-xs text-ink-500">
                      {[a.phone, a.telegramUsername ? `Telegram @${a.telegramUsername}` : null].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <p className="text-xs text-ink-500">{statusLine(a)}</p>
                  {a.id !== me.id && (
                    <Form method="post" className="mt-2 flex items-center gap-2">
                      <input type="hidden" name="intent" value="setrole" />
                      <input type="hidden" name="id" value={a.id} />
                      <select
                        name="role"
                        defaultValue={a.role}
                        aria-label={`Level for ${label}`}
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                        className="rounded-lg border border-mist-200 bg-white px-3 py-1.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                      >
                        <option value="admin">{roleLabel.admin}</option>
                        <option value="assistant">{roleLabel.assistant}</option>
                      </select>
                    </Form>
                  )}
                  <Form method="post" className="mt-2 flex items-center gap-2">
                    <input type="hidden" name="intent" value="rename" />
                    <input type="hidden" name="id" value={a.id} />
                    <input
                      name="name"
                      defaultValue={a.name ?? ""}
                      maxLength={40}
                      placeholder="Name for the greeting"
                      aria-label={`Name for ${label}`}
                      className="w-44 rounded-lg border border-mist-200 bg-white px-3 py-1.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                    />
                    <button type="submit" disabled={busy} className={linkButtonClass}>
                      Save
                    </button>
                  </Form>
                </div>
                <div className="flex items-center gap-1">
                  {a.telegramLinked && (
                    <Form method="post">
                      <input type="hidden" name="intent" value="sendlink" />
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" disabled={busy} className={linkButtonClass}>
                        {a.hasPassword ? "Send new password link" : "Resend password link"}
                      </button>
                    </Form>
                  )}
                  {inviteExpired && (
                    <Form method="post">
                      <input type="hidden" name="intent" value="renew" />
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" disabled={busy} className={linkButtonClass}>
                        Renew invite
                      </button>
                    </Form>
                  )}
                  {a.id !== me.id && (
                    <Form
                      method="post"
                      onSubmit={(e) => {
                        if (!confirm(`Remove ${label}? If they are signed in, they will be signed out immediately.`)) e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="intent" value="remove" />
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" disabled={busy} className="min-h-11 px-2 text-sm text-red-600 hover:text-red-700 lg:min-h-0">
                        Remove
                      </button>
                    </Form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 space-y-1">
          <Result outcome={outcome} intent="remove" />
          <Result outcome={outcome} intent="rename" />
          <Result outcome={outcome} intent="setrole" />
          <Result outcome={outcome} intent="renew" />
          <Result outcome={outcome} intent="sendlink" />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
        <h2 className="font-display text-lg text-navy-950">Invite someone</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-500">
          Add their name, the username they will sign in with and their level. They open the Telegram bot, type that
          username and share their phone number, and the bot sends them a one-time link to choose their own password.
          You never see or type it. A mobile number here is optional; if you add one, the number they share has to match
          it. You get a Telegram message when someone connects, showing their number, so you can tell it is the right
          person.
        </p>
        <Form ref={inviteForm} method="post" className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="intent" value="invite" />
          <label>
            <span className={labelClass}>Name (for the greeting)</span>
            <input name="name" maxLength={40} autoComplete="off" className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>Username</span>
            <input
              required
              name="username"
              minLength={3}
              maxLength={32}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>Mobile (optional)</span>
            <input type="tel" name="phone" inputMode="tel" autoComplete="off" placeholder="98765 43210" className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>Level</span>
            <select name="role" defaultValue="assistant" className={inputClass}>
              <option value="assistant">{roleLabel.assistant}</option>
              <option value="admin">{roleLabel.admin}</option>
            </select>
          </label>
          <div className="space-y-3 sm:col-span-2 lg:col-span-4">
            <Result outcome={outcome} intent="invite" />
            <button type="submit" disabled={busy} className={buttonClass}>
              Invite
            </button>
            {botReady && botLink ? (
              <p className="text-xs text-ink-500">
                Send them this link. They tap Start, type their username, then tap "Share my phone number":{" "}
                <a href={botLink} className="break-all text-ice-600 hover:text-ice-500">
                  {botLink}
                </a>
              </p>
            ) : (
              <p className="text-xs text-red-600">
                The Telegram bot isn't connected to the website yet, so invites can't be claimed. See "Staff sign-up through
                Telegram" in the README.
              </p>
            )}
          </div>
        </Form>
      </section>

        </>
      )}

      <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
        <h2 className="font-display text-lg text-navy-950">Change your password</h2>
        <Form method="post" className="mt-4 grid gap-4 sm:grid-cols-3">
          <input type="hidden" name="intent" value="password" />
          <label>
            <span className={labelClass}>Current password</span>
            <input required type="password" name="current" autoComplete="current-password" className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>New password</span>
            <input required type="password" name="next" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>Repeat new password</span>
            <input required type="password" name="confirm" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} className={inputClass} />
          </label>
          <div className="space-y-3 sm:col-span-3">
            <Result outcome={outcome} intent="password" />
            <button type="submit" disabled={busy} className={buttonClass}>
              Change password
            </button>
          </div>
        </Form>
      </section>
    </div>
  );
}
