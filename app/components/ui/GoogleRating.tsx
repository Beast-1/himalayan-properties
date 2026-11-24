import { useGoogleRating } from "~/lib/use-google-rating";
import { cn } from "~/lib/utils";

/**
 * Google star rating line: "4.9 ★★★★★ | 23 Google reviews". Reads the rating edited in
 * /admin/settings; renders nothing when it is switched off. `tone="dark"` (the default) is for a
 * dark surface, such as the hero photo; `tone="light"` is for a white or pale background.
 */
export function GoogleRating({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const g = useGoogleRating();
  if (!g) return null;

  return (
    <a
      href={g.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex min-h-11 items-center gap-3 text-sm transition-opacity hover:opacity-85",
        tone === "light" ? "text-navy-950" : "text-white",
        className
      )}
    >
      <span className="font-semibold">
        {g.rating.toFixed(1)}
        <span className="sr-only"> out of 5,</span>
      </span>
      <span className="flex gap-1 text-brass-400" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} filled={g.rating >= i + 0.75} half={g.rating > i + 0.25 && g.rating < i + 0.75} />
        ))}
      </span>
      <span aria-hidden className={cn("h-5 w-px", tone === "light" ? "bg-navy-950/20" : "bg-white/30")} />
      <span className={tone === "light" ? "text-ink-500" : "text-white/75"}>{g.reviewCount} Google reviews</span>
    </a>
  );
}

function StarIcon({ filled, half }: { filled: boolean; half: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <defs>
        <linearGradient id="half-star">
          <stop offset="50%" stopColor="currentColor" />
          <stop offset="50%" stopColor="currentColor" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <path
        d="m12 2.5 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.4l-5.9 3.3 1.2-6.6L2.5 9.5l6.6-.9z"
        fill={half ? "url(#half-star)" : "currentColor"}
        fillOpacity={filled || half ? 1 : 0.25}
      />
    </svg>
  );
}
