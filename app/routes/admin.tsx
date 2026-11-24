import { useEffect } from "react";
import { Form, NavLink, Outlet } from "react-router";
import { adminLabel } from "~/lib/admins";
import { requireAdmin } from "~/lib/auth";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { createSessionCookieValue, readSessionCookie, setSessionCookieHeader, verifySessionCookieValue } from "~/lib/session";
import { cn } from "~/lib/utils";
import {
  DashboardIcon,
  EnquiriesIcon,
  LogoutIcon,
  PropertiesIcon,
  SettingsIcon,
  SubmissionsIcon,
  TeamIcon,
} from "~/components/admin/icons";
import type { Route } from "./+types/admin";
import { siteConfig } from "~/config";

/**
 * Runs for every request under /admin: page loads, client-side navigations and
 * actions. A loader here is not enough on its own — React Router answers a
 * client-side navigation with only the child route's loader, so
 * /admin/enquiries.data?_routes=routes/admin.enquiries would skip this layout's
 * loader and hand the data to anyone. Each child loader also checks, as a backstop.
 */
export const middleware: Route.MiddlewareFunction[] = [
  async ({ request, context }, next) => {
    const { env } = context.get(cloudflareContext);
    await requireAdmin(request, env);
    const claims = await verifySessionCookieValue(readSessionCookie(request), env.SESSION_SECRET);
    const response = await next();
    if (!claims) return response;
    // Sliding timeout: each request hands back a fresh cookie, so the 5 minutes count from the last use.
    const cookie = await createSessionCookieValue(env.SESSION_SECRET, claims);
    const headers = new Headers(response.headers);
    headers.append("Set-Cookie", setSessionCookieHeader(cookie));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const admin = await requireAdmin(request, env);
  return { who: adminLabel(admin), isMainAdmin: admin.role === "admin" };
}

const navItems = [
  { to: "/admin", label: "Dashboard", end: true, icon: DashboardIcon },
  { to: "/admin/properties", label: "Properties", icon: PropertiesIcon },
  { to: "/admin/submissions", label: "Submissions", icon: SubmissionsIcon },
  { to: "/admin/enquiries", label: "Enquiries", icon: EnquiriesIcon },
  { to: "/admin/team", label: "Team", icon: TeamIcon },
  { to: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

/** An assistant can't manage the team, but still needs a way to change their own password. */
function navFor(isMainAdmin: boolean) {
  return isMainAdmin ? navItems : navItems.map((item) => (item.to === "/admin/team" ? { ...item, label: "My account" } : item));
}

function LogoutButton({ className }: { className?: string }) {
  return (
    <Form method="post" action="/admin/logout">
      <button
        type="submit"
        className={cn(
          "flex min-h-11 items-center gap-2 text-sm text-white/60 transition-colors hover:text-white lg:min-h-0",
          className
        )}
      >
        <LogoutIcon className="h-4 w-4" />
        Log out
      </button>
    </Form>
  );
}

const PING_EVERY_MS = 60 * 1000;

/**
 * While the person is typing, tapping or scrolling, tell the server now and then so the 5-minute idle
 * timeout does not end a long edit. If it has already run out, go to the login page.
 */
function useKeepAlive() {
  useEffect(() => {
    let last = Date.now();
    async function ping() {
      last = Date.now();
      try {
        const res = await fetch("/admin/api/ping", { credentials: "same-origin" });
        if (res.redirected && new URL(res.url).pathname === "/admin/login") window.location.assign(res.url);
      } catch {
        // Offline for a moment: the next activity tries again.
      }
    }
    function onActivity() {
      if (document.visibilityState === "visible" && Date.now() - last > PING_EVERY_MS) void ping();
    }
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const e of events) window.addEventListener(e, onActivity, { passive: true });
    return () => {
      for (const e of events) window.removeEventListener(e, onActivity);
    };
  }, []);
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  useKeepAlive();
  const items = navFor(loaderData.isMainAdmin);
  return (
    <div className="min-h-screen bg-mist-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:bg-navy-950 lg:text-white">
        <div>
          <div className="px-6 py-7">
            <p className="font-display text-lg">{siteConfig.name}</p>
            <p className="mt-0.5 text-xs uppercase tracking-[0.14em] text-white/40">Admin</p>
          </div>
          <nav className="mt-2 flex flex-col gap-1 px-3">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white",
                    isActive && "bg-white/10 text-white"
                  )
                }
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="border-t border-white/10 px-6 py-5">
          <p className="mb-3 truncate text-xs text-white/40" title={loaderData.who}>
            {loaderData.who}
          </p>
          <LogoutButton />
        </div>
      </aside>

      <div className="flex-1">
        {/* Mobile top bar */}
        <header className="border-b border-mist-200 bg-navy-950 text-white lg:hidden">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="font-display text-lg">{siteConfig.name}</p>
              <p className="max-w-[12rem] truncate text-xs text-white/50">{loaderData.who}</p>
            </div>
            <LogoutButton />
          </div>
          <nav className="flex gap-6 overflow-x-auto px-6">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent py-3 text-sm text-white/70 transition-colors hover:text-white",
                    isActive && "border-ice-400 text-white"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
