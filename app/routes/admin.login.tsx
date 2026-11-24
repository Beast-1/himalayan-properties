import { Form, data, redirect, useActionData, useNavigation, useSearchParams } from "react-router";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { attemptLogin, normalizeLoginId } from "~/lib/admins";
import { getCurrentAdmin } from "~/lib/auth";
import { TOO_MANY_REQUESTS, isRateLimited } from "~/lib/guards";
import { createSessionCookieValue, setSessionCookieHeader } from "~/lib/session";
import { siteConfig } from "~/config";
import type { Route } from "./+types/admin.login";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  if (await getCurrentAdmin(request, env)) throw redirect("/admin");
  return null;
}

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  // Checked first: every password attempt costs real CPU time to hash, so floods stop here.
  if (await isRateLimited(env, request, "login")) {
    return data({ error: TOO_MANY_REQUESTS }, { status: 429 });
  }
  const form = await request.formData().catch(() => null);
  // The page sends "username"; the home page's quiet staff sign-in still sends "email". Either can
  // hold a username or an email.
  const loginId = normalizeLoginId(form?.get("username") ?? form?.get("email"));
  const password = String(form?.get("password") ?? "");
  const next = String(form?.get("next") ?? "/admin");

  if (!loginId || !password || password.length > 200) {
    return data({ error: "Enter your username and password." }, { status: 400 });
  }

  const result = await attemptLogin(env.DB, loginId, password);
  if (!result.ok) return data({ error: result.error }, { status: 401 });

  const cookieValue = await createSessionCookieValue(env.SESSION_SECRET, {
    sub: result.admin.id,
    v: result.admin.sessionVersion,
  });
  return redirect(next.startsWith("/admin") ? next : "/admin", {
    headers: { "Set-Cookie": setSessionCookieHeader(cookieValue) },
  });
}

export function meta({}: Route.MetaArgs) {
  return [{ title: `Admin Login — ${siteConfig.name}` }];
}

const inputClass =
  "w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none";
const labelClass = "mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500";

export default function AdminLogin() {
  const actionData = useActionData<{ error?: string }>();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next") ?? "/admin";
  const signingIn = navigation.state !== "idle";

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-card">
        <p className="font-display text-lg text-navy-950">{siteConfig.name}</p>
        <p className="mt-1 text-sm text-ink-500">Admin login</p>

        <Form method="post" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />
          <label className="block">
            <span className={labelClass}>Username or email</span>
            <input
              required
              type="text"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Password</span>
            <input required type="password" name="password" autoComplete="current-password" className={inputClass} />
          </label>
          {actionData?.error && (
            <p role="alert" className="text-xs leading-relaxed text-red-600">
              {actionData.error}
            </p>
          )}
          <button
            type="submit"
            disabled={signingIn}
            className="w-full rounded-lg bg-navy-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-900 disabled:opacity-60"
          >
            {signingIn ? "Signing in..." : "Log In"}
          </button>
        </Form>
      </div>
    </div>
  );
}
