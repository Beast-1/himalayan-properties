import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PropertyGrid } from "~/components/property/PropertyGrid";
import { AreaLinks } from "~/components/property/AreaLinks";
import { PropertyFilters } from "~/components/property/PropertyFilters";
import { FilterDrawer } from "~/components/property/FilterDrawer";
import { Container } from "~/components/ui/Container";
import { filterProperties, defaultFilterState, groupByArea } from "~/data/properties";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Property, PropertyFilterState, PropertyStatus, PropertyTier, Purpose } from "~/data/types";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/find-your-plot";
import { siteConfig } from "~/config";

export async function loader({ context }: Route.LoaderArgs) {
  const allProperties = await getProperties(context.get(cloudflareContext).env);
  return { allProperties };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Land and Plots for Sale in Kalimpong — ${siteConfig.name}`,
    description:
      "Land and residential plots for sale in Kalimpong. Filter by area, budget, size and purpose, then book a private site visit.",
    path: "/find-your-plot",
  });
}

const sortLabels: Record<PropertyFilterState["sort"], string> = {
  featured: "Featured",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
  "area-desc": "Size: Largest First",
  newest: "Newest Listings",
};

function readFiltersFromParams(params: URLSearchParams): PropertyFilterState {
  const num = (key: string) => (params.get(key) ? Number(params.get(key)) : null);
  return {
    ...defaultFilterState,
    query: params.get("q") ?? "",
    tier: (params.get("tier") as PropertyTier) ?? "land",
    location: params.get("location") ?? "all",
    purpose: (params.get("purpose") as Purpose) ?? "all",
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    minArea: num("minArea"),
    status: (params.get("status") as PropertyStatus) ?? "all",
    sort: (params.get("sort") as PropertyFilterState["sort"]) ?? "featured",
  };
}

function writeFiltersToParams(filters: PropertyFilterState): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.tier !== "land") params.set("tier", filters.tier);
  if (filters.location !== "all") params.set("location", filters.location);
  if (filters.purpose !== "all") params.set("purpose", filters.purpose);
  if (filters.minPrice != null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.minArea != null) params.set("minArea", String(filters.minArea));
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.sort !== "featured") params.set("sort", filters.sort);
  return params;
}

export default function FindYourPlot({ loaderData }: Route.ComponentProps) {
  const { allProperties } = loaderData;
  const areas = useMemo(() => groupByArea(allProperties).map(({ name, slug }) => ({ name, slug })), [allProperties]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filters = useMemo(() => readFiltersFromParams(searchParams), [searchParams]);
  const results = useMemo<Property[]>(
    () => filterProperties(allProperties, filters),
    [allProperties, filters]
  );

  function updateFilters(patch: Partial<PropertyFilterState>) {
    setSearchParams(writeFiltersToParams({ ...filters, ...patch }), { replace: true });
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  const activeCount = Object.entries(filters).filter(([key, value]) => {
    if (key === "sort" || key === "tier") return false;
    if (key === "query") return Boolean(value);
    return value !== "all" && value !== null;
  }).length;

  return (
    <div className="bg-mist-50 pb-24 pt-32 sm:pt-36">
      <Container>
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Find Your Plot
            </p>
            <h1 className="font-display text-3xl text-navy-950 sm:text-4xl">
              Land &amp; Plots for Sale in Kalimpong
            </h1>
            <p className="mt-3 max-w-xl text-sm text-ink-500">
              Every plot listed here is one we&rsquo;ve walked ourselves. Filter by what matters to
              you, then book a private visit before deciding.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-mist-200 bg-white px-4 py-2.5 text-sm text-navy-950 lg:hidden"
            >
              Filters
              {activeCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ice-500 text-[11px] text-white">
                  {activeCount}
                </span>
              )}
            </button>

            <label className="hidden items-center gap-2 text-sm text-ink-500 sm:flex">
              Sort
              <select
                value={filters.sort}
                onChange={(e) => updateFilters({ sort: e.target.value as PropertyFilterState["sort"] })}
                className="rounded-lg border border-mist-200 bg-white px-3.5 py-2 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
              >
                {Object.entries(sortLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
              <PropertyFilters filters={filters} onChange={updateFilters} onClear={clearFilters} />
            </div>
          </aside>

          <div>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-ink-500">
                {results.length} {results.length === 1 ? "listing" : "listings"} found
              </p>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="hidden text-sm text-ice-600 hover:text-ice-500 sm:block"
                >
                  Clear all filters
                </button>
              )}
            </div>

            <PropertyGrid properties={results} priority />
          </div>
        </div>

        <div className="mt-16 grid gap-10 border-t border-mist-200 pt-10 lg:grid-cols-2">
          <AreaLinks title="Browse by area" areas={areas} />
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

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        onChange={updateFilters}
        onClear={clearFilters}
        resultCount={results.length}
      />
    </div>
  );
}
