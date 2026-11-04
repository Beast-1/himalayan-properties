import { Link } from "react-router";
import { PropertyGrid } from "~/components/property/PropertyGrid";
import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { getCommercial, getLandListings, getSecondHomes } from "~/data/properties";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { collections } from "~/data/locations";
import { cn } from "~/lib/utils";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/properties";
import { siteConfig } from "~/config";

export async function loader({ context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  return {
    landPreview: getLandListings(properties)
      .filter((p) => p.status !== "sold")
      .slice(0, 3),
    homesPreview: getSecondHomes(properties),
    commercial: getCommercial(properties).filter((p) => p.status !== "sold"),
  };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Property for Sale in Kalimpong — ${siteConfig.name}`,
    description:
      "Land, plots and cottages for sale in Kalimpong, each one walked and title-checked by our team, with the Dooars and other Himalayan destinations to follow.",
    path: "/properties",
  });
}

export default function Properties({ loaderData }: Route.ComponentProps) {
  const { landPreview, homesPreview, commercial } = loaderData;

  return (
    <div className="bg-mist-50 pb-24 pt-32 sm:pt-36">
      <Container>
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
          Explore Properties
        </p>
        <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
          {siteConfig.slogans.collectionsTitle}
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
          We operate in Kalimpong today, with the Dooars and further Himalayan destinations on the
          way as the collection grows.
        </p>
      </Container>

      {/* Phones: the open collection gets the full-width tile, the ones still to come share a row below. */}
      <Container className="mt-10 sm:mt-14">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
          {collections.map((c) => (
            <div
              key={c.slug}
              className={cn(
                "group relative flex flex-col justify-end overflow-hidden rounded-2xl sm:col-span-1 sm:aspect-[3/4]",
                c.status === "active" ? "col-span-2 aspect-[4/3]" : "aspect-[4/5]"
              )}
            >
              <img
                src={c.image}
                alt={c.name}
                loading="lazy"
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out",
                  c.status === "active" && "group-hover:scale-110"
                )}
              />
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-navy-950/0",
                  c.status !== "active" && "from-navy-950/95 via-navy-950/60"
                )}
              />
              <div className={cn("relative sm:p-6", c.status === "active" ? "p-5" : "p-4")}>
                {c.status !== "active" && (
                  <span className="mb-2 inline-block rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white sm:px-3 sm:text-[11px]">
                    {c.status === "coming-soon" ? "Coming Soon" : "Future"}
                  </span>
                )}
                <h2
                  className={cn(
                    "font-display leading-tight text-white sm:text-xl sm:leading-normal",
                    c.status === "active" ? "text-xl" : "text-base"
                  )}
                >
                  {c.name}
                </h2>
                <p
                  className={cn(
                    "mt-1.5 text-white/65 sm:text-sm",
                    c.status === "active" ? "text-sm" : "line-clamp-3 text-xs leading-relaxed sm:line-clamp-none sm:leading-normal"
                  )}
                >
                  {c.tagline}
                </p>
                {c.status === "active" && (
                  <Link
                    to="/find-your-plot"
                    className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white sm:min-h-0"
                  >
                    Explore Kalimpong
                    <span aria-hidden>→</span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </Container>

      <section className="mt-14 sm:mt-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Featured Plots"
              title="Land to Build Your Own"
              description="Verified plots in Nok Dara, Lolay Khasmahal and Pala Khasmahal — road-connected, with basic utilities in place."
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
            <PropertyGrid properties={landPreview} priority rail />
          </Reveal>
        </Container>
      </section>

      <section className="mt-14 sm:mt-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Second-Home Opportunities"
              title="Featured Second Homes"
              description="A cottage collection currently in design and construction — reserve early to shape the layout."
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
            <PropertyGrid properties={homesPreview} rail />
          </Reveal>
        </Container>
      </section>

      {commercial.length > 0 && (
        <section className="mt-14 sm:mt-24">
          <Container>
            <Reveal>
              <SectionHeading
                eyebrow="Commercial"
                title="Commercial Property"
                description="Shops, offices and commercial plots, checked the same way as every plot we list."
                action={
                  <Link
                    to="/find-your-plot?tier=commercial"
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ice-600 transition-colors hover:text-ice-500 md:min-h-0"
                  >
                    See All Commercial
                    <span aria-hidden>→</span>
                  </Link>
                }
              />
            </Reveal>
            <Reveal delay={100} className="mt-8 sm:mt-12">
              <PropertyGrid properties={commercial} rail />
            </Reveal>
          </Container>
        </section>
      )}
    </div>
  );
}
