import { cloudflareContext } from "~/lib/cloudflare-context";
import { TOO_MANY_REQUESTS, isRateLimited } from "~/lib/guards";
import { uploadMedia } from "~/lib/media";
import type { Route } from "./+types/api.public-media";

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB — landowners attaching photos from the List Property form

/**
 * Public upload endpoint for the List Property form's photo field. No login
 * required (it's a public lead-gen form), but capped in size and type —
 * this is the one upload route that isn't behind Cloudflare Access.
 */
export async function action({ request, context }: Route.ActionArgs) {
  if (request.method !== "POST") {
    throw new Response("Method not allowed", { status: 405 });
  }

  const { env } = context.get(cloudflareContext);
  if (await isRateLimited(env, request, "upload")) {
    return Response.json({ error: TOO_MANY_REQUESTS }, { status: 429 });
  }
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }
  if (!/^(image|video)\//.test(file.type)) {
    return Response.json({ error: "Only image or video files are allowed" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "File is too large (20 MB max)" }, { status: 400 });
  }

  return Response.json(await uploadMedia(env, file));
}
