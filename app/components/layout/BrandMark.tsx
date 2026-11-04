import { siteConfig } from "~/config";
import { cn } from "~/lib/utils";

interface BrandMarkProps {
  className?: string;
  /** "wordmark" (the name as text, used in the navbar), "icon" (the logo's mark
   * alone, available but currently unused), or "full" (the complete logo — icon + wordmark +
   * tagline, used in the footer). */
  variant?: "wordmark" | "icon" | "full";
  /** "navy" (default, matches the source artwork) or "white" (for dark surfaces). Only the
   * wordmark has both — "icon" and "full" are single fixed-color assets already suited to
   * their one usage context. */
  tone?: "navy" | "white";
  /** Soft light halo for legibility on dark surfaces. Only meaningful for the navy wordmark —
   * "icon" is full-color photographic art and never needs it, and "full" already has clean
   * white text baked in, so a blurred halo would only smear its fine detail. */
  glow?: boolean;
}

const sources = {
  wordmark: {
    navy: "/assets/brand/wordmark-navy.png",
    white: "/assets/brand/wordmark-white.png",
  },
  // logo.svg is the 1.9 MB master (a 1901 px photo inside an SVG); logo-icon.png is a small copy of
  // it for this ~48 px slot, so phones don't download the master on every page.
  icon: {
    navy: "/assets/brand/logo-icon.png",
    white: "/assets/brand/logo-icon.png",
  },
  full: {
    navy: "/assets/brand/logo-full.svg",
    white: "/assets/brand/logo-full.svg",
  },
};

/** Intrinsic sizes of the files above, so the browser reserves the right space before they load. */
const intrinsicSize = {
  wordmark: { width: 839, height: 155 },
  icon: { width: 152, height: 148 },
  full: { width: 440, height: 301 },
};

const sizeClasses = {
  wordmark: "h-9 w-auto sm:h-10",
  icon: "h-11 w-auto sm:h-12",
  full: "h-28 w-auto sm:h-32",
};

/**
 * Renders a crop of the official logo (the files in public/assets/brand, kept out of GitHub) — background
 * removed, artwork otherwise untouched — with no card or plate behind it.
 */
export function BrandMark({ className, variant = "wordmark", tone = "navy", glow }: BrandMarkProps) {
  const showGlow = glow ?? (variant === "wordmark" && tone === "navy");
  return (
    <img
      src={sources[variant][tone]}
      alt={siteConfig.name}
      {...intrinsicSize[variant]}
      className={cn(
        sizeClasses[variant],
        "object-contain",
        showGlow && "drop-shadow-[0_1px_10px_rgba(255,255,255,0.55)]",
        className
      )}
    />
  );
}
