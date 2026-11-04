import { Link } from "react-router";
import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { cn } from "~/lib/utils";

export interface AreaCard {
  name: string;
  slug: string;
  district: string;
  /** Plots and cottages still for sale. */
  count: number;
  fromPrice: string | null;
  image: string | null;
}

interface LocationsSectionProps {
  areas: AreaCard[];
  /** Places we work in that have nothing listed right now. */
  scouting: string[];
}

/** One photo card per area with listings, linking to its area page (routes/area.tsx). */
export function LocationsSection({ areas, scouting }: LocationsSectionProps) {
  if (!areas.length) return null;
  return (
    <section className="bg-mist-50 py-16 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Where We Work"
            title="Land by Area"
            description="Every plot we list sits in one of these areas, walked and title-checked by our team."
          />
        </Reveal>

        <Reveal delay={100}>
          {/* Phones: two tiles a row; with an odd number of areas the first one runs full width. */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:grid-cols-4">
            {areas.map((area, i) => {
              const wide = areas.length % 2 === 1 && i === 0;
              return (
                <Link
                  key={area.slug}
                  to={`/areas/${area.slug}`}
                  className={cn(
                    "group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-navy-950 sm:col-span-1 sm:aspect-[3/4]",
                    wide ? "col-span-2 aspect-[16/10]" : "aspect-[4/5]"
                  )}
                >
                  {area.image && (
                    <img
                      src={area.image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
                  <div className="relative p-4 sm:p-5">
                    <p className="text-[0.6875rem] uppercase tracking-[0.16em] text-white/70 sm:text-xs sm:tracking-[0.14em]">
                      {area.district}
                    </p>
                    <h3 className="mt-1 font-display text-lg leading-tight text-white sm:text-2xl sm:leading-normal">
                      {area.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:mt-2 sm:text-sm">
                      {area.count} {area.count === 1 ? "listing" : "listings"}
                      {area.fromPrice && (
                        <>
                          <span className="hidden sm:inline"> · </span>
                          <span className="block sm:inline">from {area.fromPrice}</span>
                        </>
                      )}
                    </p>
                    <span className="mt-3 hidden items-center gap-1.5 text-sm font-medium text-white sm:inline-flex">
                      See the area
                      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Reveal>

        {scouting.length > 0 && (
          <p className="mt-8 text-sm text-ink-500">Also scouting: {scouting.join(", ")}.</p>
        )}
      </Container>
    </section>
  );
}
