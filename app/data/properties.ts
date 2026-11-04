// Listings live only in D1 and are managed from /admin (read through app/lib/db.ts).
// These helpers filter and look up whatever list a page loaded.
import { slugify } from "~/lib/utils";
import type { Property, PropertyFilterState } from "./types";

/** Square feet in one decimal (1/100 acre), the unit plots are sold in around Kalimpong. */
export const SQFT_PER_DECIMAL = 435.6;

/** A land listing's size in decimal, whatever unit it was entered in. */
export function areaInDecimal(p: Property): number {
  if (p.areaUnit === "decimal") return p.area;
  if (p.areaUnit === "acre") return p.area * 100;
  return p.area / SQFT_PER_DECIMAL;
}

/** Asking price per decimal of a land listing; null for cottages or a zero area. */
export function pricePerDecimal(p: Property): number | null {
  const decimals = p.tier === "land" ? areaInDecimal(p) : 0;
  return decimals > 0 ? p.price / decimals : null;
}

/** Listings grouped by the place they are in. Built from the listings, so a new place gets its own page. */
export interface Area {
  name: string;
  slug: string;
  district: string;
  listings: Property[];
}

export function groupByArea(properties: Property[]): Area[] {
  const areas = new Map<string, Area>();
  for (const p of properties) {
    const slug = slugify(p.location);
    if (!slug) continue;
    const area = areas.get(slug) ?? { name: p.location.trim(), slug, district: p.district, listings: [] };
    area.listings.push(p);
    areas.set(slug, area);
  }
  return [...areas.values()].sort((a, b) => b.listings.length - a.listings.length || a.name.localeCompare(b.name));
}

export function areaSlug(p: Property): string {
  return slugify(p.location);
}

export function getLandListings(properties: Property[]): Property[] {
  return properties.filter((p) => p.tier === "land");
}

export function getSecondHomes(properties: Property[]): Property[] {
  return properties.filter((p) => p.tier === "second-home");
}

export function getCommercial(properties: Property[]): Property[] {
  return properties.filter((p) => p.tier === "commercial");
}

export function getFeaturedProperties(properties: Property[], limit = 4): Property[] {
  return properties.filter((p) => p.featured && p.tier === "land").slice(0, limit);
}

/** The lowest-priced listing that isn't sold, for "Starting at ..." lines; null when there is none. */
export function getCheapestAvailable(properties: Property[]): Property | null {
  return properties.filter((p) => p.status !== "sold").sort((a, b) => a.price - b.price)[0] ?? null;
}

export function getPropertyBySlug(properties: Property[], slug: string): Property | undefined {
  return properties.find((p) => p.slug === slug);
}

export function getRelatedProperties(properties: Property[], property: Property, limit = 3): Property[] {
  return properties
    .filter((p) => p.id !== property.id && p.tier === property.tier)
    .slice(0, limit)
    .concat(properties.filter((p) => p.id !== property.id && p.tier !== property.tier))
    .slice(0, limit);
}

export const defaultFilterState: PropertyFilterState = {
  query: "",
  tier: "land",
  location: "all",
  purpose: "all",
  minPrice: null,
  maxPrice: null,
  minArea: null,
  status: "all",
  sort: "featured",
};

export function filterProperties(properties: Property[], filters: PropertyFilterState): Property[] {
  let result = properties.slice();

  if (filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q)
    );
  }
  if (filters.tier !== "all") {
    result = result.filter((p) => p.tier === filters.tier);
  }
  if (filters.location !== "all") {
    result = result.filter((p) => p.location === filters.location);
  }
  if (filters.purpose !== "all") {
    result = result.filter((p) => p.purpose.includes(filters.purpose as never));
  }
  if (filters.status !== "all") {
    result = result.filter((p) => p.status === filters.status);
  }
  if (filters.minPrice != null) {
    result = result.filter((p) => p.price >= filters.minPrice!);
  }
  if (filters.maxPrice != null) {
    result = result.filter((p) => p.price <= filters.maxPrice!);
  }
  if (filters.minArea != null) {
    result = result.filter((p) => p.area >= filters.minArea!);
  }

  switch (filters.sort) {
    case "price-asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "area-desc":
      result.sort((a, b) => b.area - a.area);
      break;
    case "newest":
      result.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      break;
    case "featured":
    default:
      result.sort((a, b) => Number(b.featured) - Number(a.featured));
      break;
  }

  return result;
}
