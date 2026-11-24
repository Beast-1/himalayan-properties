import { Fragment, useEffect, useRef } from "react";
import { Link } from "react-router";
import { PropertySearch } from "./PropertySearch";
import { Container } from "~/components/ui/Container";
import { GoogleRating } from "~/components/ui/GoogleRating";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { siteConfig } from "~/config";

const { slogans } = siteConfig;

interface HeroProps {
  /** Areas with plots for sale right now, and the lowest asking price, so the line under the headline is true today. */
  areaNames?: string[];
  fromPrice?: string | null;
}

/** "Plots in Nok Dara, Lolay Khasmahal, Pala Khasmahal and more, from ₹12 Lakh. We walk every plot before we list it." */
function stockLine(areaNames: string[], fromPrice: string | null): string | null {
  if (!areaNames.length) return null;
  const shown = areaNames.slice(0, 3);
  const places =
    areaNames.length > shown.length
      ? `${shown.join(", ")} and more`
      : shown.length > 1
        ? `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`
        : shown[0];
  return `Plots in ${places}${fromPrice ? `, from ${fromPrice}` : ""}. We walk every plot before we list it.`;
}

// The photo's lower part dissolves in many small steps rather than one straight ramp, so it reads
// as light falling away into black instead of a gradient laid over a picture.
const FADE_TO_BLACK =
  "linear-gradient(to bottom, #000 0%, #000 44%, rgba(0,0,0,0.93) 54%, rgba(0,0,0,0.78) 63%, rgba(0,0,0,0.55) 72%, rgba(0,0,0,0.3) 82%, rgba(0,0,0,0.1) 92%, transparent 100%)";

// Fine film grain. It stops the dark gradient from showing visible bands on a phone screen.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function Hero({ areaNames = [], fromPrice = null }: HeroProps) {
  const bgRef = useRef<HTMLDivElement>(null);
  const intro = stockLine(areaNames, fromPrice) ?? slogans.heroIntro;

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
    <>
      {/* Phones: the whole picture (sunset with the villa feathered in) sits across the top at its
          own shape, 16:9, and dissolves into black as the text begins. The only trace of colour left
          in the black is one faint warm light below the horizon. The black ends at the search bar;
          the buttons and rating are the separate white block below. From `sm` up the picture is the
          full-bleed background for the whole section. */}
      <section className="relative flex items-start overflow-hidden bg-navy-950 pb-10 pt-[calc(56.25vw_-_1.75rem)] sm:min-h-[92vh] sm:items-end sm:pb-20 sm:pt-40">
        {/* Phones only: the picture at full width, nothing cropped away, fading into the black. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 aspect-video sm:hidden"
          style={{ maskImage: FADE_TO_BLACK, WebkitMaskImage: FADE_TO_BLACK }}
        >
          <img src="/assets/photos/hero-sunset.jpg" alt="" className="h-full w-full object-cover" fetchPriority="high" />
          <div
            className="absolute inset-y-0 right-0 w-[46%]"
            style={{
              maskImage: "linear-gradient(to right, transparent, black 38%)",
              WebkitMaskImage: "linear-gradient(to right, transparent, black 38%)",
            }}
          >
            <img
              src="/assets/photos/category-house.jpg"
              alt=""
              className="h-full w-full object-cover object-[62%_center]"
            />
          </div>
          {/* Darkens the top so the logo and menu stay readable. */}
          <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-navy-950/75 to-transparent" />
        </div>

        {/* Phones only: the sun's light, still faintly visible on the dark ground under the horizon. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-[40vw] h-[64vw] sm:hidden"
          style={{
            background:
              "radial-gradient(ellipse 80% 62% at 30% 0%, rgba(199,150,84,0.17), rgba(199,150,84,0.06) 48%, transparent 74%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06] sm:hidden"
          style={{ backgroundImage: GRAIN }}
        />

        <div ref={bgRef} className="absolute inset-0 hidden will-change-transform sm:block">
          <img
            src="/assets/photos/hero-sunset.jpg"
            alt="Sunset over the layered hills of North Bengal"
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

        <div className="absolute inset-0 hidden bg-gradient-to-t from-navy-950 via-navy-950/45 to-navy-950/10 sm:block" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-navy-950/60 via-transparent to-navy-950/20 sm:block" />

        <Container className="relative">
          {/* Desktop only: the small caps label and rule. Phones go straight to the headline. */}
          <p className="hidden text-xs font-semibold uppercase tracking-[0.32em] text-white [text-shadow:0_1px_12px_rgba(3,6,12,0.65)] sm:block">
            {slogans.heroEyebrow.map((word, i) => (
              <Fragment key={word}>
                {i > 0 && <span className="text-brass-400"> · </span>}
                {word}
              </Fragment>
            ))}
          </p>
          <span aria-hidden className="mt-4 hidden h-0.5 w-10 bg-brass-400 sm:block" />

          {/* Always two lines. Cinzel is wide, so on phones the size follows the screen width and
              the second line always fits. */}
          <h1 className="max-w-2xl font-display text-[clamp(1.75rem,calc((100vw_-_3rem)/9.3),2.375rem)] leading-[1.1] text-white [text-shadow:0_2px_18px_rgba(3,6,12,0.55)] sm:mt-6 sm:text-5xl sm:leading-[1.08] sm:[text-shadow:none] lg:text-[3.75rem]">
            {slogans.heroTitle.line1}
            <br />
            {`${slogans.heroTitle.line2} `}
            <span className="text-brass-400">{slogans.heroTitle.accent}</span>
          </h1>

          <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-white/85 [text-shadow:0_1px_12px_rgba(3,6,12,0.6)] sm:mt-6 sm:text-base sm:text-white/80 sm:[text-shadow:none]">
            {intro}
          </p>

          <div className="mt-8 max-w-3xl sm:mt-10">
            <PropertySearch />
          </div>

          {/* Desktop only: the photo is one continuous section here, so the buttons and rating stay
              with it. Phones have their own copy below, once the black has ended. */}
          <div className="mt-6 hidden gap-4 sm:flex">
            <a
              href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to book a private site visit.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-none bg-white px-6 text-sm font-medium text-navy-950 shadow-soft transition-colors hover:bg-ice-100"
            >
              <CalendarIcon className="h-[18px] w-[18px] shrink-0" />
              Book a Private Site Visit
              <ArrowIcon className="h-4 w-4 shrink-0" />
            </a>
            <Link
              to="/build-your-home"
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-none border border-white/40 px-6 text-sm font-medium text-white transition-colors hover:border-white/60 hover:bg-white/5"
            >
              <HomeIcon className="h-[18px] w-[18px] shrink-0" />
              Build Your Second Home
            </Link>
          </div>

          <div className="mt-4 hidden sm:block">
            <GoogleRating />
          </div>
        </Container>
      </section>

      {/* Phones only: the black ends at the search bar, in a straight line. The buttons and rating sit
          on the white block that follows. */}
      <div className="relative z-10 border-t border-brass-400/70 bg-white pb-8 pt-6 sm:hidden">
        <Container>
          <div className="flex gap-3">
            <a
              href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to book a private site visit.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 flex-auto items-center justify-center gap-2 rounded-none bg-navy-950 px-3.5 text-sm font-medium text-brass-300 transition-colors hover:bg-navy-900"
            >
              <CalendarIcon className="h-[18px] w-[18px] shrink-0 max-[369px]:hidden" />
              Book a Site Visit
            </a>
            <Link
              to="/build-your-home"
              className="inline-flex h-12 flex-auto items-center justify-center gap-2 rounded-none border border-navy-950/30 px-3.5 text-sm font-medium text-navy-950 transition-colors hover:border-navy-950/60 hover:bg-navy-950/5"
            >
              <HomeIcon className="h-[18px] w-[18px] shrink-0 max-[369px]:hidden" />
              Build Your Home
            </Link>
          </div>

          <GoogleRating tone="light" className="mt-4" />
        </Container>
      </div>
    </>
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
