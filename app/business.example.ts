// Template for app/business.ts, which holds the real name, domain, slogans and contact details and is
// kept out of GitHub (so are the logo, icons and photos; see README).
// Copy this file to app/business.ts and fill it in before building:  cp app/business.example.ts app/business.ts
import type { Business } from "./config";

export const business: Business = {
  name: "Example Realty",
  url: "https://example.com",
  description: "Example Realty lists verified land and homes, with a site visit for every property.",
  tagline: "Land and Homes",
  slogans: {
    heroEyebrow: ["Find", "Build", "Live"],
    heroTitle: { line1: "Your next home", line2: "starts", accent: "here." },
    heroIntro: "A short line about what you offer and who it is for.",
    heroNotes: { top: ["Based in", "Your Town"], bottom: ["Land and homes", "Checked by us"] },
    aboutTitle: ["About Line One.", "About Line Two."],
    aboutQuote: "A sentence that sums up how you work.",
    ctaTitle: { line1: "A Closing Headline.", accent: "With a Highlight." },
    collectionsTitle: "Every Property We List.",
  },
  whatsappNumber: "910000000000",
  phone: "+91 00000 00000",
  email: null,
  address: { street: "Street", locality: "Town", region: "State", postalCode: "000000" },
  area: "Street, Town",
  profiles: [],
  googleRating: null,
  stats: [
    { value: "0+", label: "Years on these hills" },
    { value: "0+", label: "Titles transferred" },
    { value: "0+", label: "Acres in our land bank" },
  ],
};
