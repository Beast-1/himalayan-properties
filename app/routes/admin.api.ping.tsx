import { requireAdmin } from "~/lib/auth";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/admin.api.ping";

/** Nothing to return: the admin layout's middleware renews the session cookie on any request that gets here. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  return Response.json({ ok: true });
}
