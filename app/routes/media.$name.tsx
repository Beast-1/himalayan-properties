import { cloudflareContext } from "~/lib/cloudflare-context";
import { MEDIA_NAME_PATTERN, contentTypeForName } from "~/lib/media";
import type { Route } from "./+types/media.$name";

/**
 * Resource route: streams an uploaded photo/video out of R2. Supports Range
 * requests so videos can seek. Objects are immutable (random names), so they
 * are cached hard.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const name = params.name;
  const contentType = MEDIA_NAME_PATTERN.test(name) ? contentTypeForName(name) : undefined;
  if (!contentType) throw new Response("Not found", { status: 404 });

  const rangeHeader = request.headers.get("range");
  const object = await env.MEDIA.get(name, rangeHeader ? { range: request.headers } : undefined);
  if (!object) throw new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    ETag: object.httpEtag,
    // These files are user-supplied: never let the browser sniff or run them as a page.
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });

  if (request.headers.get("if-none-match") === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }

  if (!("body" in object) || !object.body) {
    return new Response(null, { status: 200, headers });
  }

  if (rangeHeader && object.range && "offset" in object.range && object.range.offset !== undefined) {
    const start = object.range.offset;
    const length = object.range.length ?? object.size - start;
    headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${object.size}`);
    headers.set("Content-Length", String(length));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set("Content-Length", String(object.size));
  return new Response(object.body, { status: 200, headers });
}
