import { Link } from "react-router";
import { PropertyGrid } from "~/components/property/PropertyGrid";
import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import type { Property } from "~/data/types";
import { formatArea, formatPriceLabel } from "~/lib/utils";

interface FeaturedPropertiesProps {
  land: Property[];
  homes: Property[];
  /** Cheapest unsold plot and cottage, so the "Starting at" lines follow the listings. */
  landFrom: Property | null;
  homesFrom: Property | null;
}

export function FeaturedProperties({ land, homes, landFrom, homesFrom }: FeaturedPropertiesProps) {
  return (
    // Phones: the white sheet slides up over the bottom of the hero photo instead of cutting straight to it.
    <section className="relative z-10 -mt-7 rounded-t-[1.75rem] bg-white pb-16 pt-12 sm:mt-0 sm:rounded-none sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Land to Build Your Own"
            title="Featured Plots in Kalimpong"
            description={
              landFrom
                ? `Starting at ${formatPriceLabel(landFrom.price)} for ${formatArea(landFrom.area, landFrom.areaUnit).toLowerCase()} — road-connected, with water and electricity in place.`
                : "Road-connected, with water and electricity in place."
            }
            action={
              <Link
                to="/find-your-plot"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ice-600 transition-colors hover:text-ice-500 md:min-h-0"
              >
                Find Your Plot
                <span aria-hidden>→</span>
              </Link>
            }
          />
        </Reveal>

        <Reveal delay={100} className="mt-8 sm:mt-12">
          <PropertyGrid properties={land} rail />
        </Reveal>
      </Container>

      <Container className="mt-14 sm:mt-24">
        <Reveal>
          <SectionHeading
            eyebrow="Featured Second Homes"
            title={
              homesFrom ? `A Cottage Collection, Starting at ${formatPriceLabel(homesFrom.price)}` : "A Cottage Collection"
            }
            description="Currently in design and construction — reserve early to shape the final layout."
            action={
              <Link
                to="/second-homes"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ice-600 transition-colors hover:text-ice-500 md:min-h-0"
              >
                See Second Homes
                <span aria-hidden>→</span>
              </Link>
            }
          />
        </Reveal>

        <Reveal delay={100} className="mt-8 sm:mt-12">
          <PropertyGrid properties={homes} rail />
        </Reveal>
      </Container>
    </section>
  );
}
