import { Link } from "react-router";
import { PropertyGallery } from "~/components/property/PropertyGallery";
import { WhatsAppButton } from "~/components/property/WhatsAppButton";
import { PropertyGrid } from "~/components/property/PropertyGrid";
import { Container } from "~/components/ui/Container";
import { areaSlug, getPropertyBySlug, getRelatedProperties, pricePerDecimal } from "~/data/properties";
import { purposeLabels, tierLabels } from "~/data/types";
import { formatArea, formatPriceLabel } from "~/lib/utils";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { siteConfig } from "~/config";
import { pageMeta, breadcrumbJsonLd, listingJsonLd, siteBase } from "~/lib/seo";
import type { Route } from "./+types/property-detail";

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  const property = getPropertyBySlug(properties, params.slug);
  if (!property) {
    throw new Response("Property not found", { status: 404 });
  }
  return {
    property,
    related: getRelatedProperties(properties, property),
    pageUrl: `${siteBase(request)}/properties/${property.slug}`,
  };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: `Property not found — ${siteConfig.name}` }, { name: "robots", content: "noindex" }];
  const { property } = loaderData;
  const summary =
    property.description.length > 110
      ? `${property.description.slice(0, 110).replace(/\s+\S*$/, "")}…`
      : property.description;
  // Worded the way people search: "6 Decimal Plot for Sale in Nok Dara, Kalimpong".
  const where = `${property.location}, ${property.district}`;
  const sold = property.status === "sold";
  const subject = property.tier === "land" ? `${formatArea(property.area, property.areaUnit)} Plot` : property.title;
  const headline = sold ? `${subject} in ${where} (Sold)` : `${subject} for Sale in ${where}`;
  return pageMeta(matches, {
    title: `${headline} — ${siteConfig.name}`,
    description: `${property.priceLabel} · ${formatArea(property.area, property.areaUnit)} · ${property.location}, ${property.district}. ${summary}`,
    path: `/properties/${property.slug}`,
    image: property.images[0],
    jsonLd: [
      listingJsonLd(matches, property),
      breadcrumbJsonLd(matches, [
        { name: "Home", path: "/" },
        { name: "Find your plot", path: "/find-your-plot" },
        { name: property.title, path: `/properties/${property.slug}` },
      ]),
    ],
  });
}

const statusLabel: Record<string, string> = {
  "for-sale": "For Sale",
  "under-offer": "Under Offer",
  sold: "Sold",
};


export default function PropertyDetail({ loaderData }: Route.ComponentProps) {
  const { property, related, pageUrl } = loaderData;
  const perDecimal = pricePerDecimal(property);
  const area = { name: property.location, href: `/areas/${areaSlug(property)}` };
  // Opens WhatsApp with the listing ready to forward to family, with no number chosen.
  const shareLink = `https://wa.me/?text=${encodeURIComponent(`${property.title}, ${property.priceLabel}\n${pageUrl}`)}`;
  const telLink = `tel:${siteConfig.contact.phone.replace(/\s/g, "")}`;

  const specs = [
    { label: "Type", value: tierLabels[property.tier] },
    { label: "Area", value: formatArea(property.area, property.areaUnit) },
    perDecimal != null && { label: "Price per decimal", value: formatPriceLabel(perDecimal) },
    property.bedrooms != null && { label: "Bedrooms", value: property.bedrooms },
    property.bathrooms != null && { label: "Bathrooms", value: property.bathrooms },
    property.facing && { label: "Facing", value: property.facing },
  ].filter(Boolean) as { label: string; value: string | number }[];

  const utilityList = [
    property.utilities.water && "Water",
    property.utilities.electricity && "Electricity",
    property.utilities.road && "Road",
  ].filter(Boolean) as string[];

  return (
    <div className="bg-mist-50 pt-28 sm:pt-32 lg:pb-24">
      <Container>
        <nav className="mb-6 flex items-center gap-2 text-sm text-ink-500">
          <Link
            to="/properties"
            className="-my-3 inline-flex min-h-11 items-center transition-colors hover:text-navy-950 sm:my-0 sm:min-h-0"
          >
            Properties
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate text-navy-950">{property.title}</span>
        </nav>

        {/* Name, price and the booking button come first, so they are on screen before the photos. */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="mb-2 inline-block rounded-full bg-ice-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-ice-600">
              {property.comingSoon ? "Coming Soon" : statusLabel[property.status]}
            </span>
            <h1 className="font-display text-[1.75rem] leading-[1.14] text-navy-950 text-balance sm:text-4xl sm:leading-tight">{property.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-ink-500">
              <PinIcon className="h-4 w-4" />
              <span>
                <Link to={area.href} className="transition-colors hover:text-ice-600">
                  {area.name}
                </Link>
                , {property.district}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-3xl font-semibold text-navy-950">{property.priceLabel}</p>
            {/* Phones get the sticky bar at the bottom instead. */}
            <div className="hidden lg:block">
              <WhatsAppButton property={property} />
            </div>
          </div>
        </div>

        <PropertyGallery images={property.images} title={property.title} />

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:grid-cols-3">
              {specs.map((spec) => (
                <div key={spec.label}>
                  <p className="text-xs uppercase tracking-[0.1em] text-ink-500">{spec.label}</p>
                  <p className="mt-1 text-lg font-semibold text-navy-950">{spec.value}</p>
                </div>
              ))}
            </div>

            <section className="mt-10">
              <h2 className="font-display text-xl text-navy-950">Description</h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-500">
                {property.description}
              </p>
            </section>

            {property.tier !== "second-home" && (
              <section className="mt-10">
                <h2 className="font-display text-xl text-navy-950">Utilities</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {utilityList.map((u) => (
                    <span
                      key={u}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm text-ink-700 shadow-soft ring-1 ring-navy-950/[0.04]"
                    >
                      <CheckIcon className="h-3.5 w-3.5 text-ice-500" />
                      {u} available
                    </span>
                  ))}
                  {(["water", "electricity", "road"] as const)
                    .filter((key) => !property.utilities[key])
                    .map((key) => (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1.5 rounded-full bg-mist-100 px-3.5 py-1.5 text-sm text-ink-500 ring-1 ring-navy-950/[0.04]"
                      >
                        {key === "water" ? "Water" : key === "electricity" ? "Electricity" : "Road"} in progress
                      </span>
                    ))}
                </div>
              </section>
            )}

            {property.purpose.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-xl text-navy-950">Suited For</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {property.purpose.map((p) => (
                    <span
                      key={p}
                      className="rounded-full border border-mist-200 px-3.5 py-1.5 text-xs text-ink-500"
                    >
                      {purposeLabels[p]}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {property.features.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-xl text-navy-950">Property Highlights</h2>
                <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                  {property.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-ink-700">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ice-500" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {property.coordinates && (
              <section className="mt-10">
                <h2 className="font-display text-xl text-navy-950">Location</h2>
                <div className="mt-4 aspect-[16/7] overflow-hidden rounded-2xl shadow-card ring-1 ring-navy-950/[0.04]">
                  <iframe
                    title={`Map showing ${property.title}`}
                    src={`https://maps.google.com/maps?q=${property.coordinates.lat},${property.coordinates.lng}&z=15&output=embed`}
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${property.coordinates.lat},${property.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-ice-600 transition-colors hover:text-ice-500 sm:mt-3 sm:min-h-0"
                >
                  <PinIcon className="h-4 w-4" />
                  Get Directions
                </a>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <div className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04]">
              <h2 className="font-display text-lg text-navy-950">Walk the ground before you decide</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">
                We don&rsquo;t sell off a photo. Book a private site visit and our team will meet
                you at the plot.
              </p>
              <WhatsAppButton property={property} full className="mt-5" />
              <p className="mt-4 text-center text-xs text-ink-500">
                Or call{" "}
                <a href={telLink} className="text-navy-950 hover:text-ice-600">
                  {siteConfig.contact.phone}
                </a>
              </p>
              <a
                href={shareLink}
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-mist-200 text-sm text-navy-950 transition-colors hover:border-ice-300 hover:text-ice-600"
              >
                <ShareIcon className="h-4 w-4" />
                Share on WhatsApp
              </a>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-display text-2xl text-navy-950">You May Also Like</h2>
              <Link to={area.href} className="text-sm font-medium text-ice-600 transition-colors hover:text-ice-500">
                Everything in {area.name} →
              </Link>
            </div>
            <div className="mt-8">
              <PropertyGrid properties={related} rail />
            </div>
          </section>
        )}
      </Container>

      {/* Phones and tablets: the booking buttons stay on screen while reading. Sticky inside this page,
          so the bar stops above the footer instead of covering it. */}
      <div className="sticky bottom-0 z-40 mt-12 border-t border-mist-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(3,6,12,0.18)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <WhatsAppButton property={property} label="Book Site Visit" className="flex-1" />
          <a
            href={telLink}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-mist-200 px-5 py-3 text-sm font-medium text-navy-950 transition-colors hover:border-ice-300"
          >
            <PhoneIcon className="h-4 w-4" />
            Call
          </a>
        </div>
      </div>
    </div>
  );
}

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.28 6.72 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.37c0-.52-.35-.97-.85-1.09l-4.42-1.1a1.13 1.13 0 0 0-1.17.42l-.97 1.29a1.13 1.13 0 0 1-1.21.38 12.04 12.04 0 0 1-7.14-7.14 1.13 1.13 0 0 1 .38-1.21l1.29-.97c.36-.27.53-.73.42-1.17l-1.1-4.42a1.13 1.13 0 0 0-1.09-.85H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25z"
      />
    </svg>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path strokeLinecap="round" d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
    </svg>
  );
}
