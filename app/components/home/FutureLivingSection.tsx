import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

const icons = [SunIcon, DropletIcon, WindIcon, LeafIcon, BoltIcon, RecycleIcon];

export function FutureLivingSection() {
  return (
    <section className="bg-mist-50 py-16 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="The Future of Himalayan Living"
            title="Homes That Ask Less of the Grid"
            description="We&rsquo;re building toward homes that depend less on the grid and connect more closely with nature."
          />
        </Reveal>

        {/* Phones: two columns of short notes, so six items read as one block rather than a long list. */}
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 sm:mt-14 sm:gap-10 lg:grid-cols-3">
          {siteConfig.future.map((item, i) => {
            const Icon = icons[i % icons.length];
            return (
              <Reveal key={item.title} delay={i * 70}>
                <Icon className="h-7 w-7 text-ice-600 sm:h-8 sm:w-8" />
                <h3 className="mt-4 font-display text-base leading-snug text-navy-950 sm:mt-5 sm:text-xl sm:leading-normal">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-500 sm:mt-2.5 sm:text-sm">{item.body}</p>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <circle cx="12" cy="12" r="4.5" />
      <path strokeLinecap="round" d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </svg>
  );
}

function DropletIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.5s6.5 7.2 6.5 12a6.5 6.5 0 1 1-13 0c0-4.8 6.5-12 6.5-12Z" />
    </svg>
  );
}

function WindIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5" />
      <path strokeLinecap="round" d="M3 13h14a2.5 2.5 0 1 1-2.5 2.5" />
      <path strokeLinecap="round" d="M3 18h8a2 2 0 1 0-2-2" />
    </svg>
  );
}

function LeafIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 20c8-1 13-6 15-15-9 1-14 6-15 15Z" />
      <path strokeLinecap="round" d="M6.5 17.5 15 9" />
    </svg>
  );
}

function BoltIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </svg>
  );
}

function RecycleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m7 5-3 5.2h5M4 10.2A9 9 0 0 1 12 4" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m17 19 3-5.2h-5M20 13.8A9 9 0 0 1 12 20" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m12 4 2.5 4.3M12 20l-2.5-4.3" />
    </svg>
  );
}
