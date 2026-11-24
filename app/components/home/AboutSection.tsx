import { Link } from "react-router";
import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

export function AboutSection() {
  return (
    <section className="bg-white py-16 sm:py-28">
      <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <h2 className="font-display text-[2rem] leading-[1.12] text-navy-950 text-balance sm:text-5xl sm:leading-[1.1]">
            {siteConfig.slogans.aboutTitle[0]}
            <br />
            {siteConfig.slogans.aboutTitle[1]}
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-700">
            We help you find, buy and build a second home in the Himalayas, starting with verified
            land in North Bengal. Every plot is checked and every site visited before it reaches a
            listing page.
          </p>
          <Link
            to="/about"
            className="mt-8 inline-flex items-center gap-2 rounded-none border border-navy-950/35 px-6 py-3 text-sm font-medium text-navy-950 transition-colors hover:border-navy-950"
          >
            Learn More
            <span aria-hidden>→</span>
          </Link>
        </Reveal>

        <Reveal delay={120} className="relative aspect-[5/4] overflow-hidden rounded-none">
          <img
            src="/assets/photos/about-interior.jpg"
            alt="Living room with floor-to-ceiling glass overlooking the North Bengal hills"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Reveal>
      </Container>
    </section>
  );
}
