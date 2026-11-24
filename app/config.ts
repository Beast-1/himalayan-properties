import { business } from "./business";
import { slugify } from "./lib/utils";

export interface GoogleRating {
  /** Average star rating, e.g. 4.8 */
  rating: number;
  /** Total number of Google reviews */
  reviewCount: number;
  /** Link to the Google Business Profile reviews page */
  url: string;
}

/** The brand's own lines, shown on the home page, the About page and the Properties page. */
export interface Slogans {
  /** Small capitals above the home headline, e.g. ["Discover", "Build", "Belong"]. */
  heroEyebrow: string[];
  /** Home headline: a first line, then the second line's start and its highlighted end. */
  heroTitle: { line1: string; line2: string; accent: string };
  /** The paragraph under the home headline. */
  heroIntro: string;
  /** Two small notes on the right of the home photo (wider screens only), two lines each. */
  heroNotes: { top: [string, string]; bottom: [string, string] };
  /** Headline of the About section and page, two lines, and the section's pull quote. */
  aboutTitle: [string, string];
  aboutQuote: string;
  /** Closing banner headline: a first line and a highlighted second line. */
  ctaTitle: { line1: string; accent: string };
  /** Headline of the Properties page. */
  collectionsTitle: string;
}

/**
 * The business's name, address, contact details, rating, figures and slogans. They live in
 * app/business.ts, which is kept out of GitHub (.gitignore) along with the logo and photos; a fresh
 * copy of the project starts from app/business.example.ts.
 */
export interface Business {
  name: string;
  /** The live address, without a trailing slash, e.g. "https://example.com". */
  url: string;
  /** One sentence for search results and share previews. */
  description: string;
  /** Follows the name in the browser tab on pages without their own title. */
  tagline: string;
  slogans: Slogans;
  /** Digits only, with the country code, for wa.me links. */
  whatsappNumber: string;
  phone: string;
  /** null hides the email until a mailbox exists on the domain. */
  email: string | null;
  address: { street: string; locality: string; region: string; postalCode: string };
  /** How the office's area reads in page titles, e.g. "Main Road, Town". */
  area: string;
  /** Public pages elsewhere (Google Business Profile, Facebook, Instagram, portals). */
  profiles: string[];
  /** Default Google rating, used until it is edited in /admin/settings (stored in D1). */
  googleRating: GoogleRating | null;
  /** Verified figures shown on the home page. */
  stats: { value: string; label: string }[];
  /** Person named on the Terms page for complaints. Leave out to show the business's contact details only. */
  grievanceOfficer?: string;
}

const { address } = business;

export const siteConfig = {
  name: business.name,
  tagline: business.tagline,
  description: business.description,
  url: business.url,
  ogImage: "/og-image.jpg",
  slogans: business.slogans,
  grievanceOfficer: business.grievanceOfficer ?? null,

  whatsappNumber: business.whatsappNumber,

  // Set email in app/business.ts and it shows on the Contact page, the footer and the structured data.
  contact: {
    address,
    addressLine: `${address.street}, ${address.locality}, ${address.region} ${address.postalCode}`,
    area: business.area,
    phone: business.phone,
    email: business.email,
  },

  // Google reads these as "same business" links.
  profiles: business.profiles,

  googleRating: business.googleRating,

  stats: business.stats,

  /** Journey: Land → Site Visit → Verification → Purchase → Design → Construction → Second Home */
  journey: [
    { step: "01", title: "Land", body: "We shortlist verified plots that match your budget and purpose." },
    { step: "02", title: "Site Visit", body: "You walk the ground with us. No buying decisions over a phone call." },
    { step: "03", title: "Verification", body: "Title, boundary and access checked before an offer is made." },
    { step: "04", title: "Purchase", body: "A transparent process, documented end to end." },
    { step: "05", title: "Design", body: "Your cottage laid out around the site, not a stock floor plan." },
    { step: "06", title: "Construction", body: "Managed build, with regular updates as work progresses." },
    { step: "07", title: "Second Home", body: "Ready to use, rent out, or simply return to." },
  ],

  /** LAND → HOME → RENTAL → MANAGEMENT → SUSTAINABLE LIVING */
  businessModel: [
    { title: "Land", body: "Verified plots across the hills of North Bengal." },
    { title: "Home", body: "Cottages designed and built for the site they sit on." },
    { title: "Rental", body: "Optional rental potential when you're not using it yourself." },
    { title: "Management", body: "We look after the property in your absence." },
    { title: "Sustainable Living", body: "Built to depend less on the grid over time." },
  ],

  future: [
    { title: "Solar Energy", body: "Rooftop solar as standard on new cottage builds." },
    { title: "Rainwater Harvesting", body: "Collection and storage built into the design, not added after." },
    { title: "Natural Ventilation", body: "Orientation and openings designed around the hill breeze." },
    { title: "Food Gardens", body: "Space set aside for a kitchen garden on larger plots." },
    { title: "Energy Efficiency", body: "Materials and glazing chosen for the hill climate of North Bengal." },
    { title: "Waste Management", body: "Composting and responsible waste handling on every build." },
  ],
} as const;

export interface DisplayStat {
  value: string;
  label: string;
  href?: string;
}

/** The verified figures, plus the Google rating as a final stat when one is given. */
export function getDisplayStats(g: GoogleRating | null): DisplayStat[] {
  const stats: DisplayStat[] = siteConfig.stats.map((s) => ({ value: s.value, label: s.label }));
  if (g) {
    stats.push({
      value: `${g.rating.toFixed(1)} ★`,
      label: `Google rating · ${g.reviewCount} reviews`,
      href: g.url,
    });
  }
  return stats;
}

/** The "why choose us" page lives at /why-<business name>, e.g. /why-example-realty. */
export const whyUsPath = `/why-${slugify(business.name)}`;
