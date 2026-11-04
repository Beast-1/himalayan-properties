import { Link } from "react-router";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import {
  areaInDecimal,
  areaSlug,
  getCommercial,
  getLandListings,
  getSecondHomes,
  pricePerDecimal,
} from "~/data/properties";
import type { Property } from "~/data/types";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { formatArea, formatPriceLabel } from "~/lib/utils";
import { breadcrumbJsonLd, pageMeta } from "~/lib/seo";
import { siteConfig } from "~/config";
import type { Route } from "./+types/land-prices";

/**
 * "Land price in Kalimpong", worked out from the live listings, so it changes whenever the admin
 * adds, edits, sells or deletes a plot. Asking prices of our own listings only, and it says so.
 */
export async function loader({ context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  const updated = properties
    .map((p) => (p.updatedAt ?? p.createdAt).slice(0, 10))
    .sort()
    .at(-1);
  return {
    land: getLandListings(properties).filter((p) => p.status !== "sold"),
    sold: getLandListings(properties).filter((p) => p.status === "sold"),
    homes: getSecondHomes(properties).filter((p) => p.status !== "sold"),
    commercial: getCommercial(properties).filter((p) => p.status !== "sold"),
    updated: updated ?? null,
    year: new Date().getFullYear(),
  };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const perDecimal = (p: Property) => pricePerDecimal(p) ?? 0;
const decimalLabel = (p: Property) => `${Math.round(areaInDecimal(p) * 10) / 10} decimal`;

function byArea(land: Property[]) {
  const rows = new Map<string, { name: string; slug: string; plots: Property[] }>();
  for (const p of land) {
    const slug = areaSlug(p);
    const row = rows.get(slug) ?? { name: p.location, slug, plots: [] };
    row.plots.push(p);
    rows.set(slug, row);
  }
  return [...rows.values()]
    .map((r) => {
      const rates = r.plots.map(perDecimal);
      const prices = r.plots.map((p) => p.price);
      return { ...r, low: Math.min(...rates), high: Math.max(...rates), from: Math.min(...prices) };
    })
    .sort((a, b) => a.low - b.low);
}

function readableDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  const rates = (loaderData?.land ?? []).map(perDecimal);
  const span = rates.length
    ? `from ${formatPriceLabel(Math.min(...rates))} to ${formatPriceLabel(Math.max(...rates))} per decimal`
    : "per decimal";
  return pageMeta(matches, {
    title: `Land Price in Kalimpong per Decimal (${loaderData?.year ?? ""}) — ${siteConfig.name}`,
    description: `Current asking prices for land in Kalimpong, ${span}, by area, based on the plots we list. Plot sizes, prices and recent sales.`,
    path: "/land-price-in-kalimpong",
    noindex: rates.length === 0,
    jsonLd: [
      breadcrumbJsonLd(matches, [
        { name: "Home", path: "/" },
        { name: "Land price in Kalimpong", path: "/land-price-in-kalimpong" },
      ]),
    ],
  });
}

const th = "px-4 py-3 font-medium";
const td = "px-4 py-2.5";

export default function LandPrices({ loaderData }: Route.ComponentProps) {
  const { land, sold, homes, commercial, updated } = loaderData;
  const rates = land.map(perDecimal);
  const typical = median(rates);
  const areas = byArea(land);
  const updatedOn = readableDate(updated);

  const cards = rates.length
    ? [
        { label: "Lowest per decimal", value: formatPriceLabel(Math.min(...rates)) },
        { label: "Typical per decimal", value: formatPriceLabel(typical ?? 0) },
        { label: "Highest per decimal", value: formatPriceLabel(Math.max(...rates)) },
        { label: "Plots counted", value: String(land.length) },
      ]
    : [];

  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-20 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">Price Guide</p>
          <h1 className="max-w-3xl font-display text-3xl text-navy-950 sm:text-4xl">Land Price in Kalimpong</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-500">
            Asking prices for the plots we list in Kalimpong, worked out per decimal so plots of different sizes can
            be compared. The figures update whenever a listing changes
            {updatedOn ? `; the last change was on ${updatedOn}` : ""}.
          </p>

          {cards.length > 0 && (
            <dl className="mt-8 grid max-w-4xl grid-cols-2 gap-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:grid-cols-4">
              {cards.map((c) => (
                <div key={c.label}>
                  <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">{c.label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-navy-950">{c.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="space-y-16">
          {areas.length > 0 ? (
            <div>
              <h2 className="font-display text-2xl text-navy-950">Price per decimal by area</h2>
              <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-mist-200">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-mist-50 text-xs uppercase tracking-[0.08em] text-ink-500">
                    <tr>
                      <th className={th}>Area</th>
                      <th className={th}>Plots</th>
                      <th className={th}>Sizes</th>
                      <th className={th}>From</th>
                      <th className={th}>Per decimal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist-200 text-ink-700">
                    {areas.map((a) => (
                      <tr key={a.slug}>
                        <td className={td}>
                          <Link to={`/areas/${a.slug}`} className="font-medium text-ice-600 hover:text-ice-500">
                            {a.name}
                          </Link>
                        </td>
                        <td className={td}>{a.plots.length}</td>
                        <td className={td}>{[...new Set(a.plots.map(decimalLabel))].join(", ")}</td>
                        <td className={td}>{formatPriceLabel(a.from)}</td>
                        <td className={td}>
                          {a.low === a.high
                            ? formatPriceLabel(a.low)
                            : `${formatPriceLabel(a.low)} – ${formatPriceLabel(a.high)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-ink-500">There are no plots listed right now. Message us to hear about new land first.</p>
          )}

          {sold.length > 0 && (
            <div>
              <h2 className="font-display text-2xl text-navy-950">Recently sold</h2>
              <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-mist-200">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-mist-50 text-xs uppercase tracking-[0.08em] text-ink-500">
                    <tr>
                      <th className={th}>Area</th>
                      <th className={th}>Size</th>
                      <th className={th}>Price</th>
                      <th className={th}>Per decimal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist-200 text-ink-700">
                    {sold.map((p) => (
                      <tr key={p.id}>
                        <td className={td}>{p.location}</td>
                        <td className={td}>{decimalLabel(p)}</td>
                        <td className={td}>{p.priceLabel}</td>
                        <td className={td}>{formatPriceLabel(perDecimal(p))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {homes.length > 0 && (
            <div>
              <h2 className="font-display text-2xl text-navy-950">Cottages</h2>
              <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-mist-200">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-mist-50 text-xs uppercase tracking-[0.08em] text-ink-500">
                    <tr>
                      <th className={th}>Cottage</th>
                      <th className={th}>Area</th>
                      <th className={th}>Size</th>
                      <th className={th}>Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist-200 text-ink-700">
                    {homes.map((p) => (
                      <tr key={p.id}>
                        <td className={td}>
                          <Link to={`/properties/${p.slug}`} className="font-medium text-ice-600 hover:text-ice-500">
                            {p.title}
                          </Link>
                        </td>
                        <td className={td}>{p.location}</td>
                        <td className={td}>{formatArea(p.area, p.areaUnit)}</td>
                        <td className={td}>{p.priceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {commercial.length > 0 && (
            <div>
              <h2 className="font-display text-2xl text-navy-950">Commercial property</h2>
              <div className="mt-6 overflow-x-auto rounded-2xl ring-1 ring-mist-200">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="bg-mist-50 text-xs uppercase tracking-[0.08em] text-ink-500">
                    <tr>
                      <th className={th}>Property</th>
                      <th className={th}>Area</th>
                      <th className={th}>Size</th>
                      <th className={th}>Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist-200 text-ink-700">
                    {commercial.map((p) => (
                      <tr key={p.id}>
                        <td className={td}>
                          <Link to={`/properties/${p.slug}`} className="font-medium text-ice-600 hover:text-ice-500">
                            {p.title}
                          </Link>
                        </td>
                        <td className={td}>{p.location}</td>
                        <td className={td}>{formatArea(p.area, p.areaUnit)}</td>
                        <td className={td}>{p.priceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid gap-10 border-t border-mist-200 pt-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-xl text-navy-950">How to read these prices</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-500">
                These are the asking prices of plots we list, not government rates or every sale in the district.
                Two plots of the same size can differ a lot in price: road access, how steep the land is, the view,
                water and electricity, and the kind of title all count. We walk each plot with you so you can judge
                it in person.
              </p>
            </div>
            <ul className="space-y-2 text-sm lg:pt-10">
              <li>
                <Link to="/decimal-to-sq-ft" className="text-ice-600 hover:text-ice-500">
                  Convert decimal to sq ft, katha and bigha →
                </Link>
              </li>
              <li>
                <Link to="/find-your-plot" className="text-ice-600 hover:text-ice-500">
                  See every plot for sale in Kalimpong →
                </Link>
              </li>
            </ul>
          </div>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
