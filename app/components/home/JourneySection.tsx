import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

export function JourneySection() {
  return (
    <section className="bg-white py-16 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="The Journey"
            title="From a Plot of Land to Your Second Home"
            description="Every purchase moves through the same seven steps — nothing skipped, nothing rushed."
          />
        </Reveal>

        {/* Phones: a numbered list with hairline dividers. `sm` up: the original step grid. */}
        <div className="mt-8 divide-y divide-mist-200 border-y border-mist-200 sm:mt-14 sm:grid sm:grid-cols-4 sm:gap-x-6 sm:gap-y-10 sm:divide-y-0 sm:border-y-0 lg:grid-cols-7">
          {siteConfig.journey.map((item, i) => (
            <Reveal key={item.step} delay={i * 60} className="flex gap-5 py-5 sm:block sm:py-0">
              <span className="w-9 shrink-0 font-display text-2xl text-ice-300 sm:w-auto">{item.step}</span>
              <div>
                <h3 className="font-display text-base text-navy-950 sm:mt-2">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500 sm:text-xs">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
