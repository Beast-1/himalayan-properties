import { redirect } from "react-router";
import { getAdminForSession, type Admin } from "./admins";
import { readSessionCookie, verifySessionCookieValue } from "./session";

/**
 * The admin this request belongs to, or null. The cookie is signed, and on top of
 * that the admin must still exist and the cookie's version must still match, so
 * removing an admin or changing their password ends their sessions immediately.
 */
export async function getCurrentAdmin(request: Request, env: Env): Promise<Admin | null> {
  const claims = await verifySessionCookieValue(readSessionCookie(request), env.SESSION_SECRET);
  if (!claims) return null;
  return getAdminForSession(env.DB, claims.sub, claims.v);
}

/**
 * Gates /admin/* — throws a redirect to /admin/login when the request has
 * no valid session. Runs as middleware on the admin layout (see admin.tsx),
 * and again in every admin loader and action: a client-side navigation only
 * calls the child route's loader, and fetcher.submit skips parent loaders.
 */
export async function requireAdmin(request: Request, env: Env): Promise<Admin> {
  const admin = await getCurrentAdmin(request, env);
  if (!admin) {
    // Client-side navigations call the route's ".data" URL; send the person back to the page itself.
    const next = new URL(request.url).pathname.replace(/\.data$/, "") || "/admin";
    throw redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  }
  return admin;
}

/**
 * For what only a main admin may do: approving or deleting listings, and managing the team. An
 * assistant gets a 403, so the check holds even if they post the form by hand.
 */
export async function requireMainAdmin(request: Request, env: Env): Promise<Admin> {
  const admin = await requireAdmin(request, env);
  if (admin.role !== "admin") throw new Response("Only a main admin can do this.", { status: 403 });
  return admin;
}
