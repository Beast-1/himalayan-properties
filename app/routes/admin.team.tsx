import { Form, data, useActionData, useNavigation } from "react-router";
import { requireAdmin } from "~/lib/auth";
import {
  checkCurrentPassword,
  countAdmins,
  createAdmin,
  deleteAdmin,
  getSessionVersion,
  listAdmins,
  normalizeEmail,
  normalizeName,
  setAdminName,
  setAdminPassword,
} from "~/lib/admins";
import { checkPasswordStrength, MIN_PASSWORD_LENGTH } from "~/lib/password";
import { createSessionCookieValue, setSessionCookieHeader } from "~/lib/session";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/admin.team";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const me = await requireAdmin(request, env);
  return { me, admins: await listAdmins(env.DB) };
}

type Outcome = { intent: string; ok: boolean; message: string };

const fail = (intent: string, message: string) => data<Outcome>({ intent, ok: false, message }, { status: 400 });

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  const me = await requireAdmin(request, env);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "add") {
    const email = normalizeEmail(form.get("email"));
    const name = normalizeName(form.get("name"));
    const password = String(form.get("password") ?? "");
    if (!email) return fail(intent, "Enter a valid email address.");
    const weak = checkPasswordStrength(password, email);
    if (weak) return fail(intent, weak);
    const created = await createAdmin(env.DB, email, password, name);
    if (!created.ok) return fail(intent, created.error);
    return data<Outcome>({ intent, ok: true, message: `${name ?? email} can now sign in.` });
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
    const weak = checkPasswordStrength(next, me.email);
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
    if ((await countAdmins(env.DB)) <= 1) return fail(intent, "There must always be at least one admin.");
    await deleteAdmin(env.DB, id);
    return data<Outcome>({ intent, ok: true, message: "Admin removed. They are signed out." });
  }

  return fail(intent, "Unknown action.");
}

const inputClass =
  "w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none";
const labelClass = "mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500";
const buttonClass =
  "rounded-lg bg-navy-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-900 disabled:opacity-60";

function Result({ outcome, intent }: { outcome: Outcome | undefined; intent: string }) {
  if (!outcome || outcome.intent !== intent) return null;
  return (
    <p role={outcome.ok ? "status" : "alert"} className={`text-sm ${outcome.ok ? "text-emerald-700" : "text-red-600"}`}>
      {outcome.message}
    </p>
  );
}

export default function AdminTeam({ loaderData }: Route.ComponentProps) {
  const { me, admins } = loaderData;
  const outcome = useActionData<Outcome>();
  const busy = useNavigation().state !== "idle";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl text-navy-950">Team</h1>
        <p className="mt-2 max-w-xl text-sm text-ink-500">
          Everyone here can sign in to this admin and manage listings, enquiries and settings. Only staff are listed;
          visitors never get an account.
        </p>
        <p className="mt-2 max-w-xl text-sm text-ink-500">
          Quick way in: type your email into the search bar on the home page and press Search. It greets you by the
          name below and asks for your password.
        </p>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
        <h2 className="font-display text-lg text-navy-950">Admins ({admins.length})</h2>
        <ul className="mt-4 divide-y divide-mist-200">
          {admins.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm text-navy-950">
                  {a.email}
                  {a.id === me.id && <span className="ml-2 rounded-full bg-ice-100 px-2 py-0.5 text-xs text-ice-600">You</span>}
                </p>
                <p className="text-xs text-ink-500">
                  {a.lastLoginAt ? `Last sign-in ${a.lastLoginAt} UTC` : "Has not signed in yet"}
                </p>
                <Form method="post" className="mt-2 flex items-center gap-2">
                  <input type="hidden" name="intent" value="rename" />
                  <input type="hidden" name="id" value={a.id} />
                  <input
                    name="name"
                    defaultValue={a.name ?? ""}
                    maxLength={40}
                    placeholder="Name for the greeting"
                    aria-label={`Name for ${a.email}`}
                    className="w-44 rounded-lg border border-mist-200 bg-white px-3 py-1.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                  />
                  <button type="submit" disabled={busy} className="min-h-11 px-2 text-sm text-ice-600 hover:text-ice-500 lg:min-h-0">
                    Save
                  </button>
                </Form>
              </div>
              {a.id !== me.id && (
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(`Remove ${a.email}? They will be signed out immediately.`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="intent" value="remove" />
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" disabled={busy} className="min-h-11 px-2 text-sm text-red-600 hover:text-red-700 lg:min-h-0">
                    Remove
                  </button>
                </Form>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-2">
          <Result outcome={outcome} intent="remove" />
          <Result outcome={outcome} intent="rename" />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
        <h2 className="font-display text-lg text-navy-950">Add an admin or helper</h2>
        <Form method="post" className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="intent" value="add" />
          <label>
            <span className={labelClass}>Name (for the greeting)</span>
            <input name="name" maxLength={40} autoComplete="off" className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>Email</span>
            <input required type="email" name="email" autoComplete="off" autoCapitalize="none" className={inputClass} />
          </label>
          <label>
            <span className={labelClass}>Password (at least {MIN_PASSWORD_LENGTH} characters)</span>
            <input required type="password" name="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} className={inputClass} />
          </label>
          <div className="space-y-3 sm:col-span-2">
            <Result outcome={outcome} intent="add" />
            <button type="submit" disabled={busy} className={buttonClass}>
              Add admin
            </button>
            <p className="text-xs text-ink-500">Tell them their password in person; they can change it here after signing in.</p>
          </div>
        </Form>
      </section>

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
