/**
 * Search and share-preview tags for every public page, built in one place so no page
 * forgets the canonical link, the share image or the structured data.
 */
import type { MetaDescriptor } from "react-router";
import { siteConfig } from "~/config";
import type { Property } from "~/data/types";

const LOCALHOSTS = new Set(["localhost", "127.0.0.1"]);

/** The temporary Cloudflare address. Kept out of Google until the real domain takes over. */
export function isWorkersDev(hostname: string): boolean {
  return hostname.endsWith(".workers.dev");
}

/**
 * The address a page should call its own: the real domain in production, and the request's own
 * address on workers.dev and localhost, so share previews and links work before the domain is connected.
 */
export function siteBase(request: Request): string {
  const { hostname, origin } = new URL(request.url);
  return isWorkersDev(hostname) || LOCALHOSTS.has(hostname) ? origin : siteConfig.url;
}

type Matches = ReadonlyArray<{ id: string; loaderData?: unknown } | undefined>;

function baseFrom(matches: Matches): string {
  const root = matches.find((m) => m?.id === "root")?.loaderData as { siteUrl?: string } | undefined;
  return root?.siteUrl ?? siteConfig.url;
}

export function absoluteUrl(base: string, path: string): string {
  return /^https?:\/\//.test(path) ? path : `${base}${path}`;
}

/** The share image's real size, so WhatsApp and Facebook can draw the preview before downloading it. */
const DEFAULT_IMAGE_SIZE = { width: "1200", height: "630" };

export interface PageSeo {
  title: string;
  description: string;
  /** Path on the site, like "/contact"; "" for the home page. */
  path: string;
  /** Share-preview image, as a path or full URL. Defaults to the site image. */
  image?: string;
  /** Keep the page out of search results (thin or placeholder pages). */
  noindex?: boolean;
  jsonLd?: Record<string, unknown>[];
}

export function pageMeta(matches: Matches, seo: PageSeo): MetaDescriptor[] {
  const base = baseFrom(matches);
  // The home page is "https://example.com/" (with the slash), the same address the sitemap and breadcrumbs use.
  const url = `${base}${seo.path || "/"}`;
  const image = absoluteUrl(base, seo.image ?? siteConfig.ogImage);

  return [
    { title: seo.title },
    { name: "description", content: seo.description },
    seo.noindex
      ? { name: "robots", content: "noindex, follow" }
      : { tagName: "link", rel: "canonical", href: url },
    { property: "og:site_name", content: siteConfig.name },
    { property: "og:locale", content: "en_IN" },
    { property: "og:type", content: "website" },
    { property: "og:title", content: seo.title },
    { property: "og:description", content: seo.description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    ...(seo.image
      ? []
      : [
          { property: "og:image:width", content: DEFAULT_IMAGE_SIZE.width },
          { property: "og:image:height", content: DEFAULT_IMAGE_SIZE.height },
        ]),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: seo.title },
    { name: "twitter:description", content: seo.description },
    { name: "twitter:image", content: image },
    ...(seo.jsonLd ?? []).map((ld) => ({ "script:ld+json": ld })),
  ];
}

/** The site's name for Google's results (the business name instead of the bare domain). Home page only. */
export function websiteJsonLd(matches: Matches): Record<string, unknown> {
  const base = baseFrom(matches);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: siteConfig.name,
    url: `${base}/`,
    inLanguage: "en-IN",
    publisher: { "@id": `${base}/#business` },
  };
}

/** Business details for Google. Mirrors what the Contact page and footer already show. */
export function businessJsonLd(matches: Matches): Record<string, unknown> {
  const base = baseFrom(matches);
  const { address, phone, email } = siteConfig.contact;
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": `${base}/#business`,
    name: siteConfig.name,
    description: siteConfig.description,
    url: `${base}/`,
    logo: `${base}/apple-touch-icon.png`,
    image: absoluteUrl(base, siteConfig.ogImage),
    telephone: phone,
    ...(email ? { email } : {}),
    ...(siteConfig.profiles.length ? { sameAs: siteConfig.profiles } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      addressLocality: address.locality,
      addressRegion: address.region,
      postalCode: address.postalCode,
      addressCountry: "IN",
    },
    areaServed: { "@type": "City", name: address.locality },
  };
}

export function breadcrumbJsonLd(matches: Matches, trail: { name: string; path: string }[]): Record<string, unknown> {
  const base = baseFrom(matches);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

const AVAILABILITY: Record<Property["status"], string> = {
  "for-sale": "https://schema.org/InStock",
  "under-offer": "https://schema.org/LimitedAvailability",
  sold: "https://schema.org/SoldOut",
};

/** One listing for Google: price, availability, size and place, tied to the business as the seller. */
export function listingJsonLd(matches: Matches, property: Property): Record<string, unknown> {
  const base = baseFrom(matches);
  const url = `${base}/properties/${property.slug}`;

  // UN/CEFACT codes for square feet and acres; "decimal" (1/100 acre) has none, so it is spelled out.
  const unit =
    property.areaUnit === "sqft"
      ? { unitCode: "FTK" }
      : property.areaUnit === "acre"
        ? { unitCode: "ACR" }
        : { unitText: "decimal" };

  const place: Record<string, unknown> = {
    "@type": property.tier === "second-home" ? "House" : "Place",
    name: property.title,
    address: {
      "@type": "PostalAddress",
      addressLocality: `${property.location}, ${property.district}`,
      addressCountry: "IN",
    },
    ...(property.coordinates
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: property.coordinates.lat,
            longitude: property.coordinates.lng,
          },
        }
      : {}),
    ...(property.tier === "second-home"
      ? {
          floorSize: { "@type": "QuantitativeValue", value: property.area, ...unit },
          ...(property.bedrooms != null ? { numberOfBedrooms: property.bedrooms } : {}),
          ...(property.bathrooms != null ? { numberOfBathroomsTotal: property.bathrooms } : {}),
        }
      : {
          additionalProperty: {
            "@type": "PropertyValue",
            name: property.tier === "land" ? "Plot area" : "Area",
            value: property.area,
            ...unit,
          },
        }),
  };

  // A "coming soon" price is a starting price, not the price of this exact unit.
  const offer = {
    "@type": "Offer",
    url,
    priceCurrency: "INR",
    ...(property.comingSoon
      ? {
          priceSpecification: { "@type": "PriceSpecification", minPrice: property.price, priceCurrency: "INR" },
          availability: "https://schema.org/PreOrder",
        }
      : { price: property.price, availability: AVAILABILITY[property.status] }),
    seller: { "@type": "RealEstateAgent", "@id": `${base}/#business`, name: siteConfig.name, url: `${base}/` },
  };

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": `${url}#listing`,
    name: property.title,
    description: property.description,
    url,
    image: property.images.map((src) => absoluteUrl(base, src)),
    datePosted: property.createdAt.slice(0, 10),
    offers: offer,
    about: place,
  };
}
