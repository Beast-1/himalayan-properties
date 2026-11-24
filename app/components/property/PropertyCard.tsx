import { Link } from "react-router";
import { useFavorites } from "~/lib/useFavorites";
import { formatArea, cn } from "~/lib/utils";
import { tierLabels, type Property } from "~/data/types";

const statusLabel: Record<Property["status"], string> = {
  "for-sale": "For Sale",
  "under-offer": "Under Offer",
  sold: "Sold",
};

interface PropertyCardProps {
  property: Property;
  priority?: boolean;
  className?: string;
}

/** Size, rooms and services as one line, e.g. "6 Decimal · Water · Electricity · Road". */
function factsLine(property: Property): string {
  const facts = [formatArea(property.area, property.areaUnit)];
  if (typeof property.bedrooms === "number") facts.push(`${property.bedrooms} ${property.bedrooms === 1 ? "Bed" : "Beds"}`);
  if (typeof property.bathrooms === "number") facts.push(`${property.bathrooms} ${property.bathrooms === 1 ? "Bath" : "Baths"}`);
  if (property.tier !== "second-home") {
    if (property.utilities.water) facts.push("Water");
    if (property.utilities.electricity) facts.push("Electricity");
    if (property.utilities.road) facts.push("Road");
  }
  return facts.join(" · ");
}

export function PropertyCard({ property, priority, className }: PropertyCardProps) {
  const { isFavorite, toggle } = useFavorites();
  const favorite = isFavorite(property.id);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-none bg-white shadow-card ring-1 ring-navy-950/[0.04] transition-transform duration-500 hover:-translate-y-1",
        className
      )}
    >
      <Link to={`/properties/${property.slug}`} className="relative block aspect-[4/3] overflow-hidden">
        <img
          src={property.images[0]}
          alt={`${property.title} in ${property.location}`}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/50 via-transparent to-transparent" />

        <span
          className={cn(
            "absolute left-4 top-4 rounded-none px-3 py-1 text-xs font-medium uppercase tracking-wide backdrop-blur-sm sm:text-[11px]",
            property.comingSoon && "bg-brass-400/90 text-navy-950",
            !property.comingSoon && property.status === "for-sale" && "bg-navy-950/85 text-white",
            !property.comingSoon && property.status === "under-offer" && "bg-brass-400/90 text-navy-950",
            !property.comingSoon && property.status === "sold" && "bg-white/85 text-navy-950"
          )}
        >
          {property.comingSoon ? "Coming Soon" : statusLabel[property.status]}
        </span>

        <span className="absolute bottom-4 left-4 text-xs font-medium uppercase tracking-[0.14em] text-white/85">
          {tierLabels[property.tier]}
        </span>
      </Link>

      <button
        type="button"
        onClick={() => toggle(property.id)}
        aria-pressed={favorite}
        aria-label={favorite ? "Remove from favorites" : "Save to favorites"}
        className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-none bg-white/90 text-navy-900 shadow-soft transition-transform hover:scale-105 sm:right-4 sm:top-4 sm:h-9 sm:w-9"
      >
        <HeartIcon filled={favorite} className="h-4 w-4" />
      </button>

      {/* Place, name and facts read top-down; the price and the way in share the bottom row. */}
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-ink-500">
          <PinIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{property.location}</span>
        </p>

        <Link to={`/properties/${property.slug}`} className="mt-2">
          <h3 className="line-clamp-2 text-[1.0625rem] font-semibold leading-snug text-navy-950 sm:text-base">
            {property.title}
          </h3>
        </Link>

        <p className="mb-4 mt-2 text-[0.8125rem] leading-relaxed text-ink-500 sm:text-sm">{factsLine(property)}</p>

        {/* mt-auto keeps the price rows level across a grid row of cards with different title lengths. */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-mist-200 pt-3">
          <p className="text-lg font-semibold text-navy-950">{property.priceLabel}</p>
          <Link
            to={`/properties/${property.slug}`}
            className="-mr-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-navy-950 transition-colors hover:text-brass-600 sm:min-h-0 sm:py-1"
          >
            Details
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 20.25c-.3 0-.6-.09-.85-.28C7.6 17.4 3.75 14.02 3.75 9.94 3.75 7.2 5.94 5 8.67 5c1.42 0 2.77.64 3.66 1.72A4.86 4.86 0 0 1 15.99 5c2.73 0 4.92 2.2 4.92 4.94 0 4.08-3.85 7.46-7.4 10.03-.25.19-.55.28-.85.28-.02 0-.04 0-.06 0-.02 0-.04 0-.06 0z"
      />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
