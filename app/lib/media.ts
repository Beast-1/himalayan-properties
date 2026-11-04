/**
 * Media storage on Cloudflare R2 (binding MEDIA; the bucket is named in wrangler.jsonc).
 * Uploaded files are stored under a random key
 * and served back through the /media/:name route (routes/media.$name.tsx).
 *
 * What goes into D1 is the site-relative path "/media/<key>". Older rows may
 * hold absolute URLs from the previous Supabase storage; those keep working
 * because mediaUrl() passes any stored value through untouched.
 */

/** Extensions we accept, keyed by the content type we store and serve them as. */
const TYPE_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

/** A stored value is already a usable URL (relative /media/... or legacy absolute). */
export function mediaUrl(key: string): string {
  return key;
}

/** Object names we generate: <uuid>.<ext>. Anything else is not served. */
export const MEDIA_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/;

export function contentTypeForName(name: string): string | undefined {
  return TYPE_BY_EXT[name.slice(name.lastIndexOf(".") + 1)];
}

const ascii = (b: Uint8Array, start: number, text: string) =>
  [...text].every((ch, i) => b[start + i] === ch.charCodeAt(0));

/**
 * Identifies the file from its leading bytes. The filename and declared MIME
 * type come from the client and can say anything, so they are never trusted:
 * the stored extension and content type both come from what the bytes are.
 */
function sniffExtension(b: Uint8Array): string | undefined {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(b, 1, "PNG\r\n") && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (ascii(b, 0, "GIF87a") || ascii(b, 0, "GIF89a")) return "gif";
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) return "webp";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  if (ascii(b, 4, "ftyp")) {
    if (ascii(b, 8, "avif") || ascii(b, 8, "avis")) return "avif";
    if (ascii(b, 8, "qt  ")) return "mov";
    return "mp4";
  }
  return undefined;
}

/** The R2 object name behind a stored "/media/<name>" path; null for anything else (bundled /assets files). */
export function mediaObjectName(src: string): string | null {
  const name = src.startsWith("/media/") ? src.slice("/media/".length) : "";
  return MEDIA_NAME_PATTERN.test(name) ? name : null;
}

/**
 * Server-only: deletes these files from R2 unless a listing or a List Property submission still
 * points at them. Never throws: a failed delete leaves a stray file, not a broken admin action.
 */
export async function deleteUnusedMedia(env: Env, srcs: string[]): Promise<void> {
  const names = [...new Set(srcs.map(mediaObjectName).filter((n): n is string => !!n))];
  if (!names.length) return;
  try {
    const unused: string[] = [];
    for (const name of names) {
      const src = `/media/${name}`;
      const inUse = await env.DB.prepare(
        `SELECT 1 FROM properties, json_each(properties.images) WHERE json_each.value = ?1
         UNION ALL
         SELECT 1 FROM list_property_submissions, json_each(list_property_submissions.image_keys) WHERE json_each.value = ?1
         LIMIT 1`,
      )
        .bind(src)
        .first();
      if (!inUse) unused.push(name);
    }
    if (unused.length) await env.MEDIA.delete(unused);
  } catch (e) {
    console.error("Media cleanup failed", e instanceof Error ? e.message : "unknown error");
  }
}

/** Server-only: stores an image/video in R2 and returns the path to save in D1. */
export async function uploadMedia(env: Env, file: File): Promise<{ key: string; url: string }> {
  const bytes = await file.arrayBuffer();
  const ext = sniffExtension(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 16)));
  if (!ext) {
    throw new Response(
      JSON.stringify({ error: "Unsupported file type. Use JPG, PNG, WebP, GIF, AVIF, MP4, WebM or MOV." }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const name = `${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(name, bytes, {
    httpMetadata: { contentType: TYPE_BY_EXT[ext] },
  });

  const url = `/media/${name}`;
  return { key: url, url };
}
