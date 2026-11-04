/** What kind of listing it is: land to build on, a second home, or commercial property (shop, office, commercial plot). */
export type PropertyTier = "second-home" | "land" | "commercial";

export const tierLabels: Record<PropertyTier, string> = {
  land: "Land to Build",
  "second-home": "Second Home",
  commercial: "Commercial",
};

export type PropertyStatus = "for-sale" | "under-offer" | "sold";

export type AreaUnit = "sqft" | "acre" | "decimal";

/** What a buyer is likely using the property for — drives the Find Your Plot filter. */
export type Purpose =
  | "weekend-home"
  | "family-second-home"
  | "retirement"
  | "rental-potential"
  | "farmhouse";

/** Which regional collection a listing/location belongs to. */
export type CollectionSlug = "kalimpong" | "dooars" | "future";

interface Utilities {
  water: boolean;
  electricity: boolean;
  road: boolean;
}

export interface Property {
  id: string;
  title: string;
  slug: string;
  tier: PropertyTier;
  collection: CollectionSlug;
  status: PropertyStatus;
  /** Price in INR, used for sorting/filtering. For "coming soon" listings, this is the starting price. */
  price: number;
  /** Precomputed display label, e.g. "₹20 Lakh" or "Starting ₹50 Lakh" */
  priceLabel: string;
  comingSoon?: boolean;
  location: string;
  district: string;
  description: string;
  images: string[];
  area: number;
  areaUnit: AreaUnit;
  purpose: Purpose[];
  utilities: Utilities;
  bedrooms?: number;
  bathrooms?: number;
  facing?: string;
  features: string[];
  coordinates?: { lat: number; lng: number };
  createdAt: string;
  /** Last edit in the admin; used as the sitemap's lastmod. Missing on the bundled seed data. */
  updatedAt?: string;
  featured: boolean;
}

export interface Collection {
  slug: CollectionSlug;
  name: string;
  tagline: string;
  status: "active" | "coming-soon" | "future";
  image: string;
}

export interface SikkimLocation {
  name: string;
  district: string;
  collection: CollectionSlug;
}

export interface PropertyFilterState {
  query: string;
  tier: PropertyTier | "all";
  location: string | "all";
  purpose: Purpose | "all";
  minPrice: number | null;
  maxPrice: number | null;
  minArea: number | null;
  status: PropertyStatus | "all";
  sort: "featured" | "price-asc" | "price-desc" | "area-desc" | "newest";
}

export const purposeLabels: Record<Purpose, string> = {
  "weekend-home": "Weekend Home",
  "family-second-home": "Family Second Home",
  retirement: "Retirement",
  "rental-potential": "Rental Potential",
  farmhouse: "Farmhouse",
};
