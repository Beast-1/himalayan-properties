import { cloudflareContext } from "~/lib/cloudflare-context";
import { findAdminByLoginId, normalizeLoginId } from "~/lib/admins";
import { getCurrentAdmin } from "~/lib/auth";
import { isRateLimited } from "~/lib/guards";
import type { Route } from "./+types/api.hello";

export type HelloResult = { staff: false } | { staff: true; name: string | null; signedIn: boolean };

const NOT_STAFF: HelloResult = { staff: false };

function reply(result: HelloResult): Response {
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}

/**
 * The home page search bar's quiet way into the admin: when someone searches for the username (or
 * email) of an admin or helper, the bar greets them by name and asks for the password instead of
 * searching.
 * Every other search gets NOT_STAFF and runs as usual. The password is still checked by
 * /admin/login, and this lookup is rate-limited so a list of usernames can't be tested quickly.
 */
export async function action({ request, context }: Route.ActionArgs) {
  if (request.method !== "POST") {
    throw new Response("Method not allowed", { status: 405 });
  }

  const { env } = context.get(cloudflareContext);
  if (await isRateLimited(env, request, "hello")) return reply(NOT_STAFF);

  const loginId = normalizeLoginId((await request.formData().catch(() => null))?.get("id"));
  if (!loginId) return reply(NOT_STAFF);

  const admin = await findAdminByLoginId(env.DB, loginId);
  if (!admin) return reply(NOT_STAFF);

  const current = await getCurrentAdmin(request, env);
  return reply({ staff: true, name: admin.name, signedIn: current?.id === admin.id });
}
