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
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {value.map((key, i) => (
            <div key={key} className={cn("group relative aspect-square overflow-hidden rounded-lg bg-mist-100")}>
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <img
                src={mediaUrl(key)}
                alt=""
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-navy-950/70 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
