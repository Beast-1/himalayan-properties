import { CTABanner } from "~/components/home/CTABanner";
import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/about";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `About ${siteConfig.name} — Kalimpong`,
    description:
      `Our story, vision and philosophy: why ${siteConfig.name} exists and how we work in Kalimpong.`,
    path: "/about",
  });
}

export default function About() {
  return (
    <div className="bg-white">
      <section className="relative overflow-hidden bg-navy-950 pb-20 pt-40 sm:pb-28 sm:pt-48">
        <img
          src="/assets/photos/hero-mountains.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/70 to-navy-950/40" />
        <Container className="relative">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-ice-300">About Us</p>
          <h1 className="max-w-2xl font-display text-4xl leading-[1.1] text-white text-balance sm:text-5xl lg:text-6xl">
            {siteConfig.slogans.aboutTitle[0]}
            <br />
            {siteConfig.slogans.aboutTitle[1]}
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70">
            {siteConfig.description}
          </p>
        </Container>
      </section>

      <section className="py-16 sm:py-28">
        <Container className="grid grid-cols-1 gap-16 lg:grid-cols-2">
          <Reveal>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Our Story
            </p>
            <h2 className="font-display text-2xl text-navy-950">
              We started with the plots we&rsquo;d buy ourselves
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-500">
              {siteConfig.name} began in Kalimpong, working the same hills we grew up in. We saw
              how much of the land market here still moves on trust and word of mouth — and how
              often that trust gets tested when a buyer isn&rsquo;t local. We built a business
              around closing that gap: verified land, honest pricing, and a team that stays on the
              ground after the sale closes.
            </p>
          </Reveal>

          <Reveal delay={100}>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Our Vision
            </p>
            <h2 className="font-display text-2xl text-navy-950">
              From one town to a Himalayan brand
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-500">
              Kalimpong is where we operate today. The Dooars and other Himalayan foothill
              destinations are next — built the same way, with land we&rsquo;ve verified ourselves
              before it ever reaches a listing page.
            </p>
          </Reveal>
        </Container>
      </section>

      <section className="bg-mist-50 py-16 sm:py-28">
        <Container className="grid grid-cols-1 gap-16 lg:grid-cols-2">
          <Reveal>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Our Philosophy
            </p>
            <h2 className="font-display text-2xl text-navy-950">
              A second home should hold up to scrutiny
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-500">
              We&rsquo;d rather lose a sale than sell a plot we haven&rsquo;t verified ourselves.
              That means fewer listings than a typical marketplace, and slower growth — but it
              also means the people who buy from us tend to stay clients for the next
              plot, or the next cottage.
            </p>
          </Reveal>

          <Reveal delay={100}>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Our Team
            </p>
            <h2 className="font-display text-2xl text-navy-950">
              Local, and on the ground
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-500">
              Our team is based in Kalimpong and handles verification, site visits and
              construction locally — not through a call centre elsewhere. Individual profiles are
              being added to this page.
            </p>
          </Reveal>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
