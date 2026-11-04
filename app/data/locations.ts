import type { SikkimLocation, Collection } from "./types";

export const collections: Collection[] = [
  {
    slug: "kalimpong",
    name: "Kalimpong Collection",
    tagline: "Where we operate today — verified land and second-home plots.",
    status: "active",
    image: "/assets/photos/category-land.jpg",
  },
  {
    slug: "dooars",
    name: "Dooars Collection",
    tagline: "Forest-edge land in the plains below — coming soon.",
    status: "coming-soon",
    image: "/assets/photos/category-other.jpg",
  },
  {
    slug: "future",
    name: "Future Himalayan Collections",
    tagline: "Where we're headed next across the Himalayan foothills.",
    status: "future",
    image: "/assets/photos/hero-mountains.jpg",
  },
];

/** Areas we currently hold inventory in (Kalimpong) or are actively scouting. */
export const locations: SikkimLocation[] = [
  { name: "Nok Dara", district: "Kalimpong", collection: "kalimpong" },
  { name: "Lolay Khasmahal", district: "Kalimpong", collection: "kalimpong" },
  { name: "Pala Khasmahal", district: "Kalimpong", collection: "kalimpong" },
  { name: "Kankebong Khasmahal", district: "Kalimpong", collection: "kalimpong" },
  { name: "Relli Valley", district: "Kalimpong", collection: "kalimpong" },
  { name: "Algarah", district: "Kalimpong", collection: "kalimpong" },
];

export const popularLocationNames = ["Nok Dara", "Lolay Khasmahal", "Pala Khasmahal"];
