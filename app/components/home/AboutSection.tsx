import { Link } from "react-router";
import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";

const sideLabels = ["Land", "Design", "Construction", "Second Homes"];

export function AboutSection() {
  return (
    <section className="bg-white py-16 sm:py-28">
      <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            About {siteConfig.name}
          </p>
          <h2 className="font-display text-[2rem] leading-[1.12] text-navy-950 text-balance sm:text-5xl sm:leading-[1.1]">
            {siteConfig.slogans.aboutTitle[0]}
            <br />
            {siteConfig.slogans.aboutTitle[1]}
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-500">
            We help you discover, buy and build a second home in the Himalayas — starting with
            verified land in Kalimpong. Every plot is checked, every site visited, before it ever
            reaches a listing page.
          </p>
          {/* Cinzel has no italic (the browser only slants it), so the quote uses the body face's real italic. */}
          <blockquote className="mt-8 max-w-lg border-l-2 border-ice-300 pl-5 text-lg italic leading-relaxed text-navy-800">
            &ldquo;{siteConfig.slogans.aboutQuote}&rdquo;
          </blockquote>
          <Link
            to="/about"
            className="mt-9 inline-flex items-center gap-2 rounded-lg border border-navy-950/15 px-6 py-3 text-sm font-medium text-navy-950 transition-colors hover:border-navy-950/30"
          >
            Learn More
            <span aria-hidden>→</span>
          </Link>
        </Reveal>

        <Reveal delay={120} className="relative aspect-[5/4] overflow-hidden rounded-2xl">
          <img
            src="/assets/photos/about-interior.jpg"
            alt="Living room with floor-to-ceiling glass overlooking the Kalimpong hills"
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-navy-950/5 to-transparent sm:from-navy-950/40 sm:via-transparent" />
          <ul className="absolute bottom-5 right-5 space-y-1 text-right text-[0.6875rem] uppercase tracking-[0.22em] text-white/85 sm:bottom-6 sm:right-6 sm:text-white/80">
            {sideLabels.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
