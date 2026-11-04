import { PropertyCard } from "./PropertyCard";
import type { Property } from "~/data/types";
import { cn } from "~/lib/utils";

interface PropertyGridProps {
  properties: Property[];
  emptyMessage?: string;
  /** Load the first row of photos right away. Only for grids at the top of a page; further down,
   * eager photos just compete with the hero image for bandwidth. */
  priority?: boolean;
  /** Phones only: a sideways-scrolling row with the next card peeking in, for short collections
   * (home page, previews, related listings). Search results stay a plain list. */
  rail?: boolean;
}

export function PropertyGrid({ properties, emptyMessage, priority, rail }: PropertyGridProps) {
  if (properties.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-mist-200 bg-white/60 px-6 py-20 text-center">
        <p className="font-display text-xl text-navy-950">No properties match your search</p>
        <p className="mt-2 text-sm text-ink-500">
          {emptyMessage ?? "Try adjusting your filters or search for a different location."}
        </p>
      </div>
    );
  }

  const asRail = rail && properties.length > 1;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3",
        // The row runs to the screen edges; the padding gives the card shadows room inside the scroller.
        asRail &&
          "max-sm:-mx-6 max-sm:-mb-8 max-sm:-mt-2 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-6 max-sm:gap-4 max-sm:overflow-x-auto max-sm:px-6 max-sm:pb-10 max-sm:pt-2 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden"
      )}
    >
      {properties.map((property, index) => (
        <PropertyCard
          key={property.id}
          property={property}
          priority={priority && index < 3}
          className={asRail ? "max-sm:w-[84%] max-sm:shrink-0 max-sm:snap-start" : undefined}
        />
      ))}
    </div>
  );
}
