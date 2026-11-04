import { requireAdmin } from "~/lib/auth";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { deleteUnusedMedia, uploadMedia } from "~/lib/media";
import type { Route } from "./+types/admin.api.media";

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);

  // A photo taken off the form before saving. Files a saved listing still uses are kept here;
  // saving the edit removes those (app/lib/db.ts updateProperty).
  if (request.method === "DELETE") {
    const { src } = (await request.json().catch(() => ({}))) as { src?: unknown };
    if (typeof src === "string") await deleteUnusedMedia(env, [src]);
    return Response.json({ ok: true });
  }

  if (request.method !== "POST") {
    throw new Response("Method not allowed", { status: 405 });
  }

  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  return Response.json(await uploadMedia(env, file));
}
