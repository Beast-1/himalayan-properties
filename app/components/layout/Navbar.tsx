import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { BrandMark } from "./BrandMark";
import { Container } from "~/components/ui/Container";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { siteConfig, whyUsPath } from "~/config";
import { cn } from "~/lib/utils";

const desktopNavItems = [
  { to: "/", label: "Home" },
  { to: "/properties", label: "Properties" },
  { to: "/find-your-plot", label: "Find Your Plot" },
  { to: "/second-homes", label: "Second Homes" },
  { to: "/build-your-home", label: "Build Your Home" },
  { to: "/about", label: "About" },
];

const mobileNavItems = [
  { to: "/", label: "Home" },
  { to: "/properties", label: "Explore Properties" },
  { to: "/find-your-plot", label: "Find Your Plot" },
  { to: "/second-homes", label: "Second Homes" },
  { to: "/build-your-home", label: "Build Your Home" },
  { to: whyUsPath, label: `Why ${siteConfig.name}` },
  { to: "/client-stories", label: "Client Stories" },
  { to: "/journal", label: "The Himalayan Journal" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
  { to: "/list-property", label: "List Your Land" },
];

const siteVisitLink = buildGeneralEnquiryLink(
  `Hi ${siteConfig.name}, I'd like to book a private site visit.`
);

/** Pages that open with a dark full-width photo the header can sit on transparently. */
const PHOTO_HEADER_PATHS = new Set(["/", "/about"]);

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Phone/tablet only: once the hero search bar has scrolled behind the header, the
  // header swaps the wordmark for the H mark and takes over the search itself.
  const [compact, setCompact] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const target = document.querySelector("[data-hero-search]");
    if (!target) {
      setCompact(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const headerBottom = entry.rootBounds?.top ?? 0;
        setCompact(!entry.isIntersecting && entry.boundingClientRect.bottom <= headerBottom);
      },
      { rootMargin: "-80px 0px 0px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [location.pathname]);

  function handleCompactSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    navigate(`/find-your-plot${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen]);

  // Transparent only over a dark photo at the top of the page (home and About). Everywhere else,
  // and once scrolled, a light bar so the dark-navy logo reads clearly. Menu open -> dark solid,
  // matching the dark dropdown panel below.
  const overPhoto = PHOTO_HEADER_PATHS.has(location.pathname);
  const light = (scrolled || !overPhoto) && !menuOpen;
  const dark = menuOpen;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-500",
        light && "bg-white/95 shadow-soft backdrop-blur-md",
        dark && "bg-navy-950/95 shadow-soft backdrop-blur-md",
        !light && !dark && "bg-gradient-to-b from-navy-950/70 via-navy-950/25 to-transparent"
      )}
    >
      <Container className="flex h-20 items-center justify-between gap-3">
        <Link to="/" className="shrink-0" aria-label={`${siteConfig.name} home`}>
          <BrandMark tone={light ? "navy" : "white"} glow={false} className={compact ? "max-lg:hidden" : undefined} />
          <BrandMark variant="icon" glow={false} className={cn("lg:hidden", compact ? "nav-swap-in" : "hidden")} />
        </Link>

        <form
          role="search"
          onSubmit={handleCompactSearch}
          className={cn(
            "min-w-0 max-w-[12rem] flex-1 items-center gap-2 rounded-none border px-3.5 transition-colors sm:max-w-xs lg:hidden",
            compact ? "nav-swap-in flex" : "hidden",
            light ? "border-navy-950/10 bg-navy-950/[0.04]" : "border-white/15 bg-white/10"
          )}
        >
          <SearchIcon className={cn("h-4 w-4 shrink-0", light ? "text-ink-500" : "text-white/60")} />
          <input
            type="text"
            name="q"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search properties by location"
            placeholder="Search location…"
            className={cn(
              "h-10 w-full min-w-0 bg-transparent text-base focus:outline-none",
              light ? "text-navy-950 placeholder:text-ink-500" : "text-white placeholder:text-white/50"
            )}
          />
        </form>

        <nav className="hidden items-center gap-8 lg:flex">
          {desktopNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "relative whitespace-nowrap py-2 text-sm transition-colors",
                  light
                    ? cn("text-navy-950/70 hover:text-navy-950", isActive && "text-navy-950")
                    : cn("text-white/80 hover:text-white", isActive && "text-white")
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  <span
                    className={cn(
                      "absolute inset-x-0 -bottom-0.5 h-px transition-opacity",
                      light ? "bg-brass-600" : "bg-brass-400",
                      isActive ? "opacity-100" : "opacity-0"
                    )}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block">
          <a
            href={siteVisitLink}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "group inline-flex items-center gap-2 whitespace-nowrap rounded-none border px-5 py-2.5 text-sm transition-colors",
              light
                ? "border-navy-950/15 text-navy-950 hover:border-navy-950/30 hover:bg-navy-950/5"
                : "border-white/25 text-white hover:border-white/50 hover:bg-white/5"
            )}
          >
            Book a Private Site Visit
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label="Toggle menu"
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-none lg:hidden",
            light ? "text-navy-950" : "text-white"
          )}
        >
          <span className="relative block h-4 w-5">
            <span
              className={cn(
                "absolute left-0 top-0 block h-px w-5 transition-transform duration-300",
                light ? "bg-navy-950" : "bg-white",
                menuOpen && "translate-y-[7px] rotate-45"
              )}
            />
            <span
              className={cn(
                "absolute left-0 top-1/2 block h-px w-5 -translate-y-1/2 transition-opacity duration-200",
                light ? "bg-navy-950" : "bg-white",
                menuOpen && "opacity-0"
              )}
            />
            <span
              className={cn(
                "absolute bottom-0 left-0 block h-px w-5 transition-transform duration-300",
                light ? "bg-navy-950" : "bg-white",
                menuOpen && "-translate-y-[7px] -rotate-45"
              )}
            />
          </span>
        </button>
      </Container>

      <div
        className={cn(
          "grid overflow-hidden bg-navy-950 transition-[grid-template-rows] duration-300 ease-out lg:hidden",
          menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="min-h-0 max-h-[calc(100dvh-5rem)] overflow-y-auto">
          <Container className="flex flex-col gap-1 pb-8 pt-2">
            {mobileNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "border-b border-white/10 py-4 text-lg text-white/80 transition-colors",
                    isActive && "text-white"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href={siteVisitLink}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-none bg-brass-400 px-5 py-3 text-sm font-medium text-navy-950"
            >
              Book a Private Site Visit
              <span aria-hidden>→</span>
            </a>
          </Container>
        </div>
      </div>
    </header>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" d="m20 20-3.5-3.5" />
    </svg>
  );
}
