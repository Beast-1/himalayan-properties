import { Link } from "react-router";
import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/journal";
import { siteConfig } from "~/config";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Guides to Buying Land in Kalimpong — ${siteConfig.name}`,
    description:
      "Guides on buying land, verifying title, and building a second home in the Kalimpong hills.",
    path: "/journal",
    // Only teasers so far ("Full article coming soon"). Index it once the first full guide is up.
    noindex: true,
  });
}

const articles = [
  {
    title: "What 'Decimal' Means When You're Buying Land in Kalimpong",
    excerpt:
      "Plots here are measured in decimal, not acres or square feet. A quick guide to converting and what a 6-decimal plot actually gets you.",
    link: { to: "/decimal-to-sq-ft", label: "Use the converter now →" },
  },
  {
    title: "Five Things to Check Before You Pay a Token Amount",
    excerpt:
      "Title, boundary, road access, water and electricity — the checks worth doing before any money changes hands, formal or informal.",
  },
  {
    title: "Weekend Home vs. Rental Cottage: Designing for Two Different Lives",
    excerpt:
      "The same plot can support very different builds depending on whether you're optimising for your own weekends or for guests.",
  },
];

export default function Journal() {
  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-24 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            The Himalayan Journal
          </p>
          <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
            Notes on Buying and Owning Land in the Hills
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
            Practical guides, not brochure copy — starting with the questions our own buyers ask
            us most.
          </p>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {articles.map((article, i) => (
              <Reveal
                key={article.title}
                delay={i * 90}
                className="flex flex-col rounded-2xl border border-mist-200 p-7"
              >
                <span className="text-xs uppercase tracking-[0.14em] text-ice-600">Guide</span>
                <h2 className="mt-3 font-display text-lg leading-snug text-navy-950">
                  {article.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-500">
                  {article.excerpt}
                </p>
                <p className="mt-5 text-xs text-ink-500">Full article coming soon</p>
                {article.link && (
                  <Link to={article.link.to} className="mt-2 text-sm text-ice-600 hover:text-ice-500">
                    {article.link.label}
                  </Link>
                )}
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
