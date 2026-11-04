import { Fragment, useEffect, useRef } from "react";
import { Link } from "react-router";
import { PropertySearch } from "./PropertySearch";
import { Container } from "~/components/ui/Container";
import { GoogleRating } from "~/components/ui/GoogleRating";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { siteConfig } from "~/config";

const { slogans } = siteConfig;

export function Hero() {
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 700);
        if (bgRef.current) {
          bgRef.current.style.transform = `translateY(${y * 0.15}px) scale(1.08)`;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    // Phones: the content starts under the header with the photo showing below it, and the first
    // section below slides up over the photo's last 1.75rem (FeaturedProperties).
    <section className="relative flex min-h-[100svh] items-start overflow-hidden bg-navy-950 pb-24 pt-32 sm:min-h-[92vh] sm:items-end sm:pb-20 sm:pt-40">
      <div ref={bgRef} className="absolute inset-0 will-change-transform">
        <img
          src="/assets/photos/hero-sunset.jpg"
          alt="Sunset over the layered hills of Kalimpong"
          className="h-full w-full scale-[1.08] object-cover object-center"
          fetchPriority="high"
        />
      </div>

      {/* Villa image, feathered into the mountain backdrop */}
      <div
        className="absolute inset-y-0 right-0 hidden w-[42%] md:block"
        style={{
          maskImage: "linear-gradient(to right, transparent, black 32%)",
          WebkitMaskImage: "linear-gradient(to right, transparent, black 32%)",
        }}
      >
        <img
          src="/assets/photos/category-house.jpg"
          alt=""
          aria-hidden
          className="h-full w-full object-cover opacity-90"
        />
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/45 to-navy-950/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-navy-950/60 via-transparent to-navy-950/20" />

      <span className="absolute right-6 top-28 hidden text-right text-[11px] uppercase tracking-[0.28em] text-white/50 sm:block lg:right-10">
        {slogans.heroNotes.top[0]}
        <br />
        {slogans.heroNotes.top[1]}
      </span>
      <span className="absolute bottom-16 right-6 hidden max-w-[16ch] text-right text-[11px] uppercase leading-relaxed tracking-[0.2em] text-white/40 lg:right-10 xl:block">
        {slogans.heroNotes.bottom[0]}
        <br />
        {slogans.heroNotes.bottom[1]}
      </span>

      <Container className="relative">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-white [text-shadow:0_1px_12px_rgba(3,6,12,0.65)]">
          {slogans.heroEyebrow.map((word, i) => (
            <Fragment key={word}>
              {i > 0 && <span className="text-brass-400"> · </span>}
              {word}
            </Fragment>
          ))}
        </p>
        <span aria-hidden className="mt-4 block h-0.5 w-10 bg-brass-400" />

        {/* Always two lines. Cinzel is wide, so on phones the size follows the screen width and
            the second line always fits. */}
        <h1 className="mt-6 max-w-2xl font-display text-[clamp(1.75rem,calc((100vw_-_3rem)/9.3),2.375rem)] leading-[1.1] text-white sm:text-5xl sm:leading-[1.08] lg:text-[3.75rem]">
          {slogans.heroTitle.line1}
          <br />
          {`${slogans.heroTitle.line2} `}
          <span className="text-brass-400">{slogans.heroTitle.accent}</span>
        </h1>

        <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-white/85 sm:mt-6 sm:text-base sm:text-white/80">
          {slogans.heroIntro}
        </p>

        <div className="mt-8 max-w-3xl sm:mt-10">
          <PropertySearch />
        </div>

        {/* Phones: both buttons share one row; the icons and the arrow only show where they fit. */}
        <div className="mt-6 flex gap-3 sm:gap-4">
          <a
            href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to book a private site visit.`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 flex-auto items-center justify-center gap-2 rounded-lg bg-white px-3.5 text-sm font-medium text-navy-950 shadow-soft transition-colors hover:bg-ice-100 sm:flex-none sm:gap-2.5 sm:px-6"
          >
            <CalendarIcon className="h-[18px] w-[18px] shrink-0 max-[369px]:hidden" />
            <span className="sm:hidden">Book a Site Visit</span>
            <span className="hidden sm:inline">Book a Private Site Visit</span>
            <ArrowIcon className="hidden h-4 w-4 shrink-0 min-[400px]:block" />
          </a>
          <Link
            to="/build-your-home"
            className="inline-flex h-12 flex-auto items-center justify-center gap-2 rounded-lg border border-white/40 px-3.5 text-sm font-medium text-white transition-colors hover:border-white/60 hover:bg-white/5 sm:flex-none sm:gap-2.5 sm:px-6"
          >
            <HomeIcon className="h-[18px] w-[18px] shrink-0 max-[369px]:hidden" />
            <span className="sm:hidden">Build Your Home</span>
            <span className="hidden sm:inline">Build Your Second Home</span>
          </Link>
        </div>

        <GoogleRating className="mt-4" />
      </Container>
    </section>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className={className} aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path strokeLinecap="round" d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5.5v-6h-5v6H4a.5.5 0 0 1-.5-.5v-9.5Z" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16m-6-6 6 6-6 6" />
    </svg>
  );
}
