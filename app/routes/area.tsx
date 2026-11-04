import { Link } from "react-router";
import { PropertyGrid } from "~/components/property/PropertyGrid";
import { AreaLinks } from "~/components/property/AreaLinks";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import {
  areaInDecimal,
  getCommercial,
  getLandListings,
  getSecondHomes,
  groupByArea,
  pricePerDecimal,
} from "~/data/properties";
import type { Property } from "~/data/types";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { formatArea, formatPriceLabel } from "~/lib/utils";
import { breadcrumbJsonLd, pageMeta } from "~/lib/seo";
import { siteConfig } from "~/config";
import type { Route } from "./+types/area";

/**
 * One page per place listings are in ("Land for Sale in Nok Dara, Kalimpong"), built entirely from
 * the listings, so it appears, changes and disappears as the admin adds, edits and deletes them.
 */
export async function loader({ params, context }: Route.LoaderArgs) {
  const areas = groupByArea(await getProperties(context.get(cloudflareContext).env));
  const area = areas.find((a) => a.slug === params.slug);
  if (!area) throw new Response("Area not found", { status: 404 });

  const available = area.listings.filter((p) => p.status !== "sold");
  const sold = area.listings.filter((p) => p.status === "sold");
  return {
    area: { name: area.name, slug: area.slug, district: area.district },
    available,
    sold,
    otherAreas: areas.filter((a) => a.slug !== area.slug).map((a) => ({ name: a.name, slug: a.slug })),
  };
}

function range(values: number[], format: (n: number) => string): string | null {
  if (!values.length) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return lo === hi ? format(lo) : `${format(lo)} – ${format(hi)}`;
}

const lowest = (values: number[]) => (values.length ? formatPriceLabel(Math.min(...values)) : null);

/** "All have road access, water and electricity" or "3 of 4 have road access, 2 have water ...". */
function utilitiesLine(land: Property[]): string {
  const n = land.length;
  const counts = [
    ["road access", land.filter((p) => p.utilities.road).length],
    ["water", land.filter((p) => p.utilities.water).length],
    ["electricity", land.filter((p) => p.utilities.electricity).length],
  ] as const;
  const all = counts.filter(([, c]) => c === n).map(([name]) => name);
  if (all.length === counts.length) {
    return n === 1 ? "It has road access, water and electricity." : "All of them have road access, water and electricity.";
  }
  const parts = counts.filter(([, c]) => c > 0).map(([name, c]) => (c === n ? `all have ${name}` : `${c} of ${n} have ${name}`));
  return parts.length ? `${parts.join(", ").replace(/^./, (ch) => ch.toUpperCase())}.` : "Utilities are still being connected.";
}

function summarise(available: Property[], sold: Property[]) {
  const land = getLandListings(available);
  const homes = getSecondHomes(available);
  const commercial = getCommercial(available);
  const perDecimal = land.map(pricePerDecimal).filter((n): n is number => n != null);
  return {
    land,
    homes,
    commercial,
    landSizes: (() => {
      const r = range(land.map(areaInDecimal), (n) => String(Math.round(n * 10) / 10));
      return r && `${r} decimal`;
    })(),
    landPrices: range(land.map((p) => p.price), formatPriceLabel),
    perDecimal: range(perDecimal, formatPriceLabel),
    homePrices: range(homes.map((p) => p.price), formatPriceLabel),
    landFrom: lowest(land.map((p) => p.price)),
    homesFrom: lowest(homes.map((p) => p.price)),
    commercialPrices: range(commercial.map((p) => p.price), formatPriceLabel),
    commercialFrom: lowest(commercial.map((p) => p.price)),
    soldCount: sold.length,
  };
}

function heading(name: string, district: string, s: { land: unknown[]; homes: unknown[]; commercial: unknown[] }): string {
  const place = name === district ? name : `${name}, ${district}`;
  const kinds = [
    s.land.length > 0 && "Land",
    s.homes.length > 0 && "Cottages",
    s.commercial.length > 0 && "Commercial Property",
  ].filter((k): k is string => !!k);
  if (!kinds.length) kinds.push("Land");
  const list = kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} and ${kinds[kinds.length - 1]}` : kinds[0];
  return `${list} for Sale in ${place}`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Area not found — ${siteConfig.name}` }, { name: "robots", content: "noindex" }];
  const { area, available, sold } = loaderData;
  const s = summarise(available, sold);
  const parts = [
    s.land.length && `${plural(s.land.length, "plot", "plots")} from ${s.landFrom}`,
    s.homes.length && `${plural(s.homes.length, "cottage", "cottages")} from ${s.homesFrom}`,
    s.commercial.length &&
      `${plural(s.commercial.length, "commercial property", "commercial properties")} from ${s.commercialFrom}`,
  ].filter(Boolean);
  const path = `/areas/${area.slug}`;
  return pageMeta(matches, {
    title: `${heading(area.name, area.district, s)} — ${siteConfig.name}`,
    description: parts.length
      ? `${parts.join(" and ")} in ${area.name}, ${area.district}. Every title checked and a private site visit for each one.`
      : `Recent sales in ${area.name}, ${area.district}, and land for sale in nearby areas.`,
    path,
    // Nothing left to buy here: keep the page for visitors but out of search results.
    noindex: available.length === 0,
    jsonLd: [
      breadcrumbJsonLd(matches, [
        { name: "Home", path: "/" },
        { name: "Find your plot", path: "/find-your-plot" },
        { name: area.name, path },
      ]),
    ],
  });
}

export default function AreaPage({ loaderData }: Route.ComponentProps) {
  const { area, available, sold, otherAreas } = loaderData;
  const s = summarise(available, sold);
  const facts = [
    s.land.length > 0 && { label: "Plots for sale", value: String(s.land.length) },
    s.landSizes && { label: "Plot sizes", value: s.landSizes },
    s.landPrices && { label: "Plot prices", value: s.landPrices },
    s.perDecimal && { label: "Price per decimal", value: s.perDecimal },
    s.homes.length > 0 && { label: "Cottages", value: `${s.homes.length} · ${s.homePrices}` },
    s.commercial.length > 0 && { label: "Commercial", value: `${s.commercial.length} · ${s.commercialPrices}` },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-20 sm:pt-36">
        <Container>
          <nav className="mb-6 flex items-center gap-2 text-sm text-ink-500">
            <Link
              to="/find-your-plot"
              className="-my-3 inline-flex min-h-11 items-center transition-colors hover:text-navy-950 sm:my-0 sm:min-h-0"
            >
              Find Your Plot
            </Link>
            <span aria-hidden>/</span>
            <span className="truncate text-navy-950">{area.name}</span>
          </nav>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">{area.district}</p>
          <h1 className="max-w-3xl font-display text-3xl text-navy-950 sm:text-4xl">
            {heading(area.name, area.district, s)}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-500">
            {available.length === 0
              ? `Everything we listed in ${area.name} has sold. See the plots in nearby areas below, or message us to hear about new land here first.`
              : [
                  s.land.length > 0 &&
                    `${plural(s.land.length, "plot", "plots")} for sale in ${area.name}${s.landSizes ? `, ${s.landSizes}` : ""}${s.landPrices ? `, priced ${s.landPrices}` : ""}.`,
                  s.land.length > 0 && utilitiesLine(s.land),
                  s.homes.length > 0 &&
                    `${plural(s.homes.length, "cottage", "cottages")} ${s.homes.length === 1 ? "is" : "are"} planned here, from ${s.homesFrom}.`,
                  s.commercial.length > 0 &&
                    `${plural(s.commercial.length, "commercial property", "commercial properties")} for sale, from ${s.commercialFrom}.`,
                  "We have walked every plot ourselves and check the title before you pay anything.",
                ]
                  .filter(Boolean)
                  .join(" ")}
          </p>

          {facts.length > 0 && (
            <dl className="mt-8 grid max-w-4xl grid-cols-2 gap-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:grid-cols-4">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">{f.label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-navy-950">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container>
          {available.length > 0 && <PropertyGrid properties={available} priority />}

          {sold.length > 0 && (
            <div className={available.length > 0 ? "mt-16" : undefined}>
              <h2 className="font-display text-2xl text-navy-950">Recently sold in {area.name}</h2>
              <p className="mt-2 text-sm text-ink-500">
                Shown for reference: {sold.map((p) => `${formatArea(p.area, p.areaUnit).toLowerCase()} at ${p.priceLabel}`).join(", ")}.
              </p>
              <div className="mt-8">
                <PropertyGrid properties={sold} />
              </div>
            </div>
          )}

          <div className="mt-16 grid gap-10 border-t border-mist-200 pt-10 lg:grid-cols-2">
            {otherAreas.length > 0 && <AreaLinks title="Other areas" areas={otherAreas} />}
            <div>
              <h2 className="font-display text-xl text-navy-950">Before you buy</h2>
              <ul className="mt-4 space-y-2 text-sm">
                <li>
                  <Link to="/land-price-in-kalimpong" className="text-ice-600 hover:text-ice-500">
                    Land prices in Kalimpong, per decimal and by area →
                  </Link>
                </li>
                <li>
                  <Link to="/decimal-to-sq-ft" className="text-ice-600 hover:text-ice-500">
                    Decimal to sq ft, katha and bigha converter →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
