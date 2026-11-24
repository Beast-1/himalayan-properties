import { Hero } from "~/components/home/Hero";
import { JourneySection } from "~/components/home/JourneySection";
import { FeaturedProperties } from "~/components/home/FeaturedProperties";
import { AboutSection } from "~/components/home/AboutSection";
import { StatsBar } from "~/components/home/StatsBar";
import { WhyUsSection } from "~/components/home/WhyUsSection";
import { FutureLivingSection } from "~/components/home/FutureLivingSection";
import { LocationsSection, type AreaCard } from "~/components/home/LocationsSection";
import { CTABanner } from "~/components/home/CTABanner";
import {
  getCheapestAvailable,
  getFeaturedProperties,
  getLandListings,
  getSecondHomes,
  groupByArea,
} from "~/data/properties";
import { locations } from "~/data/locations";
import { formatPriceLabel, slugify } from "~/lib/utils";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { pageMeta, businessJsonLd, websiteJsonLd } from "~/lib/seo";
import type { Route } from "./+types/home";
import { siteConfig } from "~/config";

export async function loader({ context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  const areas: AreaCard[] = groupByArea(properties)
    .map((a) => {
      const available = a.listings.filter((p) => p.status !== "sold");
      return {
        name: a.name,
        slug: a.slug,
        district: a.district,
        count: available.length,
        fromPrice: getCheapestAvailable(available)?.priceLabel.replace(/^Starting /, "") ?? null,
        image: (available[0] ?? a.listings[0])?.images[0] ?? null,
      };
    })
    .filter((a) => a.count > 0);
  const listed = new Set(areas.map((a) => a.slug));
  return {
    land: getFeaturedProperties(properties, 3),
    homes: getSecondHomes(properties),
    landFrom: getCheapestAvailable(getLandListings(properties)),
    homesFrom: getCheapestAvailable(getSecondHomes(properties)),
    areas,
    scouting: locations.map((l) => l.name).filter((name) => !listed.has(slugify(name))),
  };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Land and Property for Sale in North Bengal — ${siteConfig.name}`,
    description:
      "Verified land and cottages in North Bengal. We check the title, show you the plot in person, and can design and build your second home.",
    path: "",
    jsonLd: [websiteJsonLd(matches), businessJsonLd(matches)],
  });
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <>
      {/* What's for sale first, then why buy from us, then the longer story. */}
      <Hero
        areaNames={loaderData.areas.map((a) => a.name)}
        fromPrice={loaderData.landFrom ? formatPriceLabel(loaderData.landFrom.price) : null}
      />
      <FeaturedProperties
        land={loaderData.land}
        homes={loaderData.homes}
        landFrom={loaderData.landFrom}
        homesFrom={loaderData.homesFrom}
      />
      <LocationsSection areas={loaderData.areas} scouting={loaderData.scouting} />
      <StatsBar />
      <JourneySection />
      <WhyUsSection />
      <AboutSection />
      <FutureLivingSection />
      <CTABanner />
    </>
  );
}
