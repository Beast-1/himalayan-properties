import { getProperties } from "~/lib/db";
import { groupByArea } from "~/data/properties";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { absoluteUrl, siteBase } from "~/lib/seo";
import { whyUsPath } from "~/config";
import type { Route } from "./+types/sitemap[.]xml";

// Pages left out on purpose: journal, client-stories, privacy and terms are placeholders (noindex),
// and the admin is private.
const staticRoutes = [
  "/",
  "/properties",
  "/find-your-plot",
  "/second-homes",
  "/build-your-home",
  whyUsPath,
  "/about",
  "/contact",
  "/list-property",
  "/land-price-in-kalimpong",
  "/decimal-to-sq-ft",
];

// These pages show listings or figures from them, so they change whenever a listing does.
const listingPages = new Set(["/", "/properties", "/find-your-plot", "/second-homes", "/land-price-in-kalimpong"]);

interface Entry {
  loc: string;
  lastmod?: string;
  images?: string[];
}

/** "2026-11-03 06:16:01" (D1) or "2026-11-03" (seed data) to the sitemap's date format. */
function day(value: string | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

function xml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function render({ loc, lastmod, images = [] }: Entry): string {
  return [
    "  <url>",
    `    <loc>${xml(loc)}</loc>`,
    lastmod && `    <lastmod>${lastmod}</lastmod>`,
    ...images.map((src) => `    <image:image><image:loc>${xml(src)}</image:loc></image:image>`),
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const base = siteBase(request);
  const properties = await getProperties(context.get(cloudflareContext).env);
  const latest = properties
    .map((p) => day(p.updatedAt ?? p.createdAt))
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);

  const entries: Entry[] = [
    ...staticRoutes.map((path) => ({
      loc: `${base}${path}`,
      lastmod: listingPages.has(path) ? latest : undefined,
    })),
    // Area pages with something still for sale (an all-sold area is noindex, see routes/area.tsx).
    ...groupByArea(properties)
      .filter((a) => a.listings.some((p) => p.status !== "sold"))
      .map((a) => ({
        loc: `${base}/areas/${a.slug}`,
        lastmod: a.listings
          .map((p) => day(p.updatedAt ?? p.createdAt))
          .filter((d): d is string => !!d)
          .sort()
          .at(-1),
      })),
    ...properties.map((p) => ({
      loc: `${base}/properties/${p.slug}`,
      lastmod: day(p.updatedAt ?? p.createdAt),
      images: [...new Set(p.images)].map((src) => absoluteUrl(base, src)),
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(render).join("\n")}
</urlset>`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
  });
}
