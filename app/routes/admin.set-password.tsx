import { Form, data, redirect, useActionData, useNavigation } from "react-router";
import { siteConfig } from "~/config";
import { consumePasswordToken, getSessionVersion, peekPasswordToken, setAdminPassword } from "~/lib/admins";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { TOO_MANY_REQUESTS, isRateLimited } from "~/lib/guards";
import { MIN_PASSWORD_LENGTH, checkPasswordStrength } from "~/lib/password";
import { createSessionCookieValue, setSessionCookieHeader } from "~/lib/session";
import type { Route } from "./+types/admin.set-password";

const EXPIRED = "This link has expired or was already used. Ask an admin to send you a new one.";

/**
 * Where the link the Telegram bot sends leads. The token in the URL is the proof; it works once and
 * expires after 30 minutes. Looking at the page doesn't use the link up (chat apps fetch links for
 * previews); only a valid password submission does. Registered outside the /admin layout, like the
 * login page, because the person has no session yet.
 */
export async function loader({ params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const who = await peekPasswordToken(env.DB, params.token);
  if (!who) return data({ valid: false as const }, { status: 410 });
  return { valid: true as const, username: who.username, name: who.name };
}

export async function action({ params, request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  // Checked first: every real attempt costs a password hash, so floods stop here.
  if (await isRateLimited(env, request, "set-password")) {
    return data({ error: TOO_MANY_REQUESTS }, { status: 429 });
  }

  const form = await request.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");
  if (password !== String(form?.get("confirm") ?? "")) {
    return data({ error: "The two passwords don't match." }, { status: 400 });
  }

  const who = await peekPasswordToken(env.DB, params.token);
  if (!who) return data({ error: EXPIRED }, { status: 410 });

  const weak = checkPasswordStrength(password, who.username ?? undefined);
  if (weak) return data({ error: weak }, { status: 400 });

  // Uses the link up atomically; if someone else got there first this returns null.
  const adminId = await consumePasswordToken(env.DB, params.token);
  if (!adminId) return data({ error: EXPIRED }, { status: 410 });

  await setAdminPassword(env.DB, adminId, password);
  const version = (await getSessionVersion(env.DB, adminId)) ?? 1;
  const cookie = await createSessionCookieValue(env.SESSION_SECRET, { sub: adminId, v: version });
  return redirect("/admin", { headers: { "Set-Cookie": setSessionCookieHeader(cookie) } });
}

// The link is a secret: never cached, and never sent on as a referrer.
export function headers() {
  return { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
}

export function meta({}: Route.MetaArgs) {
  return [{ title: `Set your password — ${siteConfig.name}` }, { name: "robots", content: "noindex, nofollow" }];
}

const inputClass =
  "w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none";
const labelClass = "mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500";

export default function SetPassword({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<{ error?: string }>();
  const saving = useNavigation().state !== "idle";

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-card">
        <p className="font-display text-lg text-navy-950">{siteConfig.name}</p>

        {!loaderData.valid ? (
          <>
            <p className="mt-1 text-sm text-ink-500">Set your password</p>
            <p role="alert" className="mt-6 text-sm leading-relaxed text-red-600">
              {EXPIRED}
            </p>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-500">
              {loaderData.name ? `Welcome, ${loaderData.name}. ` : ""}Choose a password for your admin account.
            </p>
            <Form method="post" className="mt-6 space-y-4">
              {loaderData.username && (
                <>
                  <p className="text-sm text-navy-950">
                    Username: <span className="font-medium">{loaderData.username}</span>
                  </p>
                  {/* Lets a password manager save the password against the right username. */}
                  <input type="text" name="username" value={loaderData.username} autoComplete="username" readOnly hidden />
                </>
              )}
              <label className="block">
                <span className={labelClass}>New password</span>
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  autoFocus
                  className={inputClass}
                />
                <span className="mt-1.5 block text-xs text-ink-500">At least {MIN_PASSWORD_LENGTH} characters.</span>
              </label>
              <label className="block">
                <span className={labelClass}>Repeat the password</span>
                <input
                  required
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  className={inputClass}
                />
              </label>
              {actionData?.error && (
                <p role="alert" className="text-xs leading-relaxed text-red-600">
                  {actionData.error}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-navy-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-900 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save and sign in"}
              </button>
            </Form>
          </>
        )}
      </div>
    </div>
  );
}
