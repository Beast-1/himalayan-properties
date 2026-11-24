import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

const whyUsPoints = [
  {
    title: "Local Knowledge",
    description: "We work these hills every day, so we know the terrain, the access and the title history of each plot.",
    icon: CompassIcon,
  },
  {
    title: "Checked First",
    description: "Title, boundary and access are checked before a plot goes on the site, not after you make an offer.",
    icon: ShieldCheckIcon,
  },
  {
    title: "Clear Paperwork",
    description: "Prices and paperwork are clear from the start, with nothing added at the last stage.",
    icon: DocumentIcon,
  },
  {
    title: "Site Visits",
    description: "We walk the plot with you before any decision. Nothing is sold from a photo.",
    icon: MapPinIcon,
  },
  {
    title: "After the Sale",
    description: "We stay involved once the sale closes, from registration through construction.",
    icon: SupportIcon,
  },
];

export function WhyUsSection() {
  return (
    <section className="bg-navy-950 py-16 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading title={`Why ${siteConfig.name}`} tone="light" align="center" />
        </Reveal>

        {/* Phones: plain text rows split by hairlines, no icons. `sm` up keeps the icon columns. */}
        <div className="mt-8 grid grid-cols-1 divide-y divide-white/15 border-y border-white/15 sm:mt-14 sm:grid-cols-2 sm:gap-10 sm:divide-y-0 sm:border-y-0 lg:grid-cols-5">
          {whyUsPoints.map(({ title, description, icon: Icon }, i) => (
            <Reveal key={title} delay={i * 80} className="py-5 sm:py-0">
              <Icon className="hidden h-8 w-8 text-brass-400 sm:block" />
              <h3 className="font-display text-lg leading-snug text-white sm:mt-5 sm:text-xl sm:leading-normal">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75 sm:mt-2.5 sm:text-white/55">{description}</p>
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
