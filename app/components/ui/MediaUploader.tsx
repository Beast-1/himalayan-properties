import { useRef, useState } from "react";
import { mediaUrl } from "~/lib/media";
import { shrinkImage } from "~/lib/shrink-image";
import { cn } from "~/lib/utils";

interface MediaUploaderProps {
  value: string[];
  onChange: (keys: string[]) => void;
  /** Upload endpoint — admin uploads and the public List Property form use different routes. */
  endpoint?: string;
  label?: string;
  /** Admin only: tell the endpoint to delete a removed file from storage unless a saved listing uses it. */
  discardOnRemove?: boolean;
}

const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)$/i.test(src);

export function MediaUploader({
  value,
  onChange,
  endpoint = "/admin/api/media",
  label = "Drag photos/videos here, or click to choose files",
  discardOnRemove = false,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The photo that is waiting for a Yes or No before it is taken off. */
  const [confirming, setConfirming] = useState<string | null>(null);

  async function uploadFiles(files: FileList | File[]) {
    setUploading(true);
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.set("file", await shrinkImage(file));
        const res = await fetch(endpoint, { method: "POST", body });
        const data = (await res.json()) as { key?: string; error?: string };
        if (!res.ok || !data.key) throw new Error(data.error ?? `Upload failed for ${file.name}`);
        uploaded.push(data.key);
      }
      onChange([...value, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function removeAt(index: number) {
    if (discardOnRemove) {
      void fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ src: value[index] }),
      }).catch(() => {});
    }
    onChange(value.filter((_, i) => i !== index));
  }

  /** Moves one photo to the front; the first photo is the one shown on cards and as the cover. */
  function makeCover(index: number) {
    onChange([value[index], ...value.filter((_, i) => i !== index)]);
  }

  return (
    <div>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length) void uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-lg border border-dashed border-mist-200 bg-white px-4 py-8 text-center text-sm text-ink-500 transition-colors hover:border-ice-300"
      >
        {uploading ? "Uploading..." : label}
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {value.length > 0 && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {value.map((key, i) => (
              <div key={key} className={cn("relative aspect-square overflow-hidden rounded-lg bg-mist-100")}>
                {isVideo(key) ? (
                  <video src={mediaUrl(key)} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                ) : (
                  <img
                    src={mediaUrl(key)}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
                {/* Always visible, so it works on a phone where there is no hover. */}
                <button
                  type="button"
                  onClick={() => setConfirming(key)}
                  className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-md bg-navy-950/80 text-lg leading-none text-white"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  ×
                </button>
                {confirming === key && (
                  <div
                    role="alertdialog"
                    aria-label="Remove this photo?"
                    className="absolute inset-0 z-10 flex flex-col items-stretch justify-center gap-1 bg-navy-950 p-1.5 text-center"
                  >
                    <p className="text-xs font-medium leading-tight text-white">Remove?</p>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(null);
                        removeAt(i);
                      }}
                      className="bg-white py-1.5 text-xs font-semibold text-navy-950"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      autoFocus
                      onClick={() => setConfirming(null)}
                      className="border border-white/40 py-1.5 text-xs font-semibold text-white"
                    >
                      No
                    </button>
                  </div>
                )}
                {i === 0 ? (
                  <span className="absolute bottom-0 left-0 bg-navy-950/85 px-2 py-1 text-[0.6875rem] font-medium uppercase tracking-wide text-white">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    className="absolute bottom-0 left-0 whitespace-nowrap bg-white/90 px-2 py-1 text-xs font-medium text-navy-950"
                  >
                    Make cover
                  </button>
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-500">
            The cover is the first photo. {discardOnRemove ? "Changes are kept when you press Save." : ""}
          </p>
        </>
      )}
    </div>
  );
}
