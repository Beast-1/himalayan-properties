/**
 * Browser-only: makes a large photo smaller before it is uploaded. Phone photos are often
 * 4000+ px and 3-8 MB; the site never shows them wider than about 1200 px, so they are scaled
 * to at most MAX_EDGE on the long side and saved as a high-quality JPEG, which looks the same on
 * screen at a fraction of the size. Re-encoding also drops the photo's hidden metadata, such as
 * the GPS position where it was taken.
 *
 * Left untouched: videos, GIFs (animation), images with transparency, anything the browser
 * can't decode, and any photo that would not come out smaller.
 */

const MAX_EDGE = 2000;
const QUALITY = 0.85;
/** Below this size, and already within MAX_EDGE, a photo is left as it is. */
const SMALL_ENOUGH = 600 * 1024;
const SHRINKABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"]);

export async function shrinkImage(file: File): Promise<File> {
  if (!SHRINKABLE.has(file.type)) return file;

  let bitmap: ImageBitmap;
  try {
    // Turns the photo upright from its camera orientation before resizing.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SMALL_ENOUGH) return file;

    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = drawScaled(bitmap, width, height);
    if (!canvas) return file;
    if (file.type !== "image/jpeg" && hasTransparency(canvas)) return file;

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    if (!blob || blob.size >= file.size) return file;

    const name = `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`;
    return new File([blob], name, { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}

/**
 * Halves the image step by step before the last resize: one big jump (say 6000 px to 2000 px)
 * skips pixels and leaves fine detail like leaves and roof lines jagged.
 */
function drawScaled(source: ImageBitmap, width: number, height: number): HTMLCanvasElement | null {
  let current: CanvasImageSource = source;
  let w = source.width;
  let h = source.height;

  while (w / 2 >= width && h / 2 >= height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const step = paint(current, w, h);
    if (!step) return null;
    current = step;
  }
  return paint(current, width, height);
}

function paint(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

/** True when any pixel is see-through, which a JPEG would turn black. Sampled for speed. */
function hasTransparency(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext("2d");
  if (!ctx) return true;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4 * 7) {
    if (data[i] < 255) return true;
  }
  return false;
}
