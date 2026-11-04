import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

const whyUsPoints = [
  {
    title: "Local Expertise",
    description:
      "Every listing is grounded in on-the-ground understanding of Kalimpong's terrain, access and title history.",
    icon: CompassIcon,
  },
  {
    title: "Property Verification",
    description:
      "Title, boundary and access checked before a plot is ever listed — not after you've made an offer.",
    icon: ShieldCheckIcon,
  },
  {
    title: "Transparent Process",
    description:
      "Clear pricing, clear paperwork, and no surprises added at the last stage of a purchase.",
    icon: DocumentIcon,
  },
  {
    title: "Site Visits",
    description:
      "We walk the ground with you before any decision — no plot sold off a photo alone.",
    icon: MapPinIcon,
  },
  {
    title: "After-Sale Support",
    description:
      "From registration to construction and beyond, our team stays involved after the sale closes.",
    icon: SupportIcon,
  },
];

export function WhyUsSection() {
  return (
    <section className="bg-navy-950 py-16 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow={`Why ${siteConfig.name}`}
            title="A Different Way to Find a Second Home"
            tone="light"
            align="center"
          />
        </Reveal>

        {/* Phones: left-aligned like the heading above, icon beside the text in a fine ring. */}
        <div className="mt-10 grid grid-cols-1 gap-8 sm:mt-14 sm:grid-cols-2 sm:gap-10 lg:grid-cols-5">
          {whyUsPoints.map(({ title, description, icon: Icon }, i) => (
            <Reveal key={title} delay={i * 80} className="flex gap-4 sm:block">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-white/15 sm:block sm:h-auto sm:w-auto sm:rounded-none sm:ring-0">
                <Icon className="h-5 w-5 text-ice-300 sm:h-8 sm:w-8" />
              </span>
              <div>
                <h3 className="font-display text-lg leading-snug text-white sm:mt-5 sm:text-xl sm:leading-normal">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/60 sm:mt-2.5 sm:text-white/55">{description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m14.5 9.5-2 5-5 2 2-5 5-2z" />
    </svg>
  );
}

function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5 5 6v6c0 4.5 3 7.5 7 8.5 4-1 7-4 7-8.5V6l-7-2.5Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4.5" />
    </svg>
  );
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 3v4h4M9 12h6M9 15.5h6M9 8.5h2" />
    </svg>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SupportIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path strokeLinecap="round" d="m6 6 3 3m6 6 3 3m0-12-3 3M6 18l3-3" />
    </svg>
  );
}
