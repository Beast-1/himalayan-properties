import { Link } from "react-router";
import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { siteConfig } from "~/config";

export function CTABanner() {
  return (
    <section className="relative overflow-hidden bg-navy-950 py-20 sm:py-36">
      <img
        src="/assets/photos/cta-mountains.jpg"
        alt="Mountain range above the clouds"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/60 to-navy-950/30 sm:via-navy-950/70 sm:to-navy-950/40" />

      <Container className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
        <Reveal>
          <h2 className="max-w-xl font-display text-[2rem] leading-[1.12] text-white text-balance sm:text-5xl sm:leading-[1.1]">
            {siteConfig.slogans.ctaTitle.line1}
            <br />
            <span className="text-brass-400">{siteConfig.slogans.ctaTitle.accent}</span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/80">
            Pick a plot and we will take you there. A private site visit costs nothing to book.
          </p>
        </Reveal>

        {/* Phones: the closing call to action runs full width, with the quieter link centred under it. */}
        <Reveal
          delay={120}
          className="flex w-full shrink-0 flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
        >
          <a
            href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to book a private site visit.`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-none bg-brass-400 px-7 text-sm font-medium text-navy-950 transition-colors hover:bg-brass-300 sm:min-h-0 sm:py-3.5"
          >
            Book a Private Site Visit
            <span aria-hidden>→</span>
          </a>
          <Link
            to="/find-your-plot"
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-white/80 transition-colors hover:text-white sm:min-h-0"
          >
            Explore Properties
            <span aria-hidden>→</span>
          </Link>
        </Reveal>
      </Container>
    </section>
  );
}
