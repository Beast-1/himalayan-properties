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
    <section className="relative bg-white pb-16 pt-12 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            title="Featured Plots in North Bengal"
            description={
              landFrom
                ? `From ${formatPriceLabel(landFrom.price)} for ${formatArea(landFrom.area, landFrom.areaUnit).toLowerCase()}. Road access, water and electricity are in place.`
                : "Road access, water and electricity are in place."
            }
            action={
              <Link
                to="/find-your-plot"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy-950 transition-colors hover:text-brass-600 md:min-h-0"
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
            title={homesFrom ? `Cottages from ${formatPriceLabel(homesFrom.price)}` : "Cottages"}
            description="Still in design and construction. Book early and you can still change the layout."
            action={
              <Link
                to="/second-homes"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy-950 transition-colors hover:text-brass-600 md:min-h-0"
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
