import { WhyUsSection } from "~/components/home/WhyUsSection";
import { CTABanner } from "~/components/home/CTABanner";
import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { getDisplayStats, siteConfig, whyUsPath } from "~/config";
import { useGoogleRating } from "~/lib/use-google-rating";
import { cn } from "~/lib/utils";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/why-us";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Why Choose Us for Land in Kalimpong — ${siteConfig.name}`,
    description:
      `Local expertise, property verification, a transparent process, site visits and after-sale support: how ${siteConfig.name} works.`,
    path: whyUsPath,
  });
}

export default function WhyUs() {
  const displayStats = getDisplayStats(useGoogleRating());
  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-24 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            Why {siteConfig.name}
          </p>
          <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
            Trust Isn&rsquo;t Assumed. It&rsquo;s Verified.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
            Land changes hands informally here more often than not. We built our process to close
            that gap — so what you&rsquo;re buying is exactly what you think you&rsquo;re buying.
          </p>
        </Container>
      </section>

      <WhyUsSection />

      <section className="py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Verified Figures"
              title="Numbers We Can Actually Stand Behind"
              description="No inflated claims — this is where we are today, and we'll update it as it moves."
            />
          </Reveal>
          <Reveal
            delay={100}
            className={cn(
              "mt-12 grid grid-cols-1 gap-8 border-t border-mist-200 pt-12",
              displayStats.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"
            )}
          >
            {displayStats.map((stat) => {
              const content = (
                <>
                  <p className="font-display text-4xl text-navy-950">{stat.value}</p>
                  <p className="mt-2 text-sm text-ink-500">{stat.label}</p>
                </>
              );
              return stat.href ? (
                <a
                  key={stat.label}
                  href={stat.href}
                  target="_blank"
                  rel="noreferrer"
                  className="block transition-opacity hover:opacity-80"
                >
                  {content}
                </a>
              ) : (
                <div key={stat.label}>{content}</div>
              );
            })}
          </Reveal>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
