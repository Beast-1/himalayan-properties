import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import { pageMeta } from "~/lib/seo";
import { getProperties } from "~/lib/db";
import { getSecondHomes } from "~/data/properties";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/build-your-home";
import { siteConfig } from "~/config";

/** The cottages named in "Our Projects" come from the second-home listings. */
export async function loader({ context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  const oldestFirst = getSecondHomes(properties).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return { cottages: oldestFirst.map((p) => p.title) };
}

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

function projectsIntro(cottages: string[]): { title: string; description: string } {
  const n = cottages.length;
  const count = COUNT_WORDS[n] ?? String(n);
  const later = "details and photography will be added here as construction progresses.";
  if (n === 0) return { title: "Cottages in Design", description: `Our first builds are being designed — ${later}` };
  const names = n === 1 ? cottages[0] : `${cottages.slice(0, -1).join(", ")} and ${cottages[n - 1]}`;
  return {
    title: `${count} ${n === 1 ? "Cottage" : "Cottages"} Currently in Design`,
    description: `${names} ${n === 1 ? "is our first build" : `are our first ${count.toLowerCase()} builds`} — ${later}`,
  };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Build Your Home in Kalimpong — ${siteConfig.name}`,
    description:
      "How we design and build your cottage on your own plot, from first sketch to a finished second home, managed end to end.",
    path: "/build-your-home",
  });
}

const constructionSteps = [
  { n: "01", title: "Site Study", body: "We survey the plot's slope, sun path and access before drawing anything." },
  { n: "02", title: "Design", body: "A layout built around the site, not a stock plan dropped onto it." },
  { n: "03", title: "Approvals", body: "Permissions and paperwork handled before the first foundation stone." },
  { n: "04", title: "Construction", body: "Managed build with a fixed schedule and regular photo updates." },
  { n: "05", title: "Handover", body: "Walkthrough, snag list closed, and keys handed over." },
];

export default function BuildYourHome({ loaderData }: Route.ComponentProps) {
  const projects = projectsIntro(loaderData.cottages);
  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-24 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            Build Your Home
          </p>
          <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
            Design Your Cottage
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
            Buying the land is step one. We stay involved through design and construction, so the
            cottage you end up with is the one you actually pictured.
          </p>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading eyebrow="Construction Process" title="From Sketch to Second Home" />
          </Reveal>
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-5">
            {constructionSteps.map((step, i) => (
              <Reveal key={step.n} delay={i * 80}>
                <span className="font-display text-3xl text-ice-300">{step.n}</span>
                <h2 className="mt-3 font-display text-lg text-navy-950">{step.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{step.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-mist-50 py-14 sm:py-24">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Custom Construction
            </p>
            <h2 className="font-display text-3xl text-navy-950">Already Own Land in Kalimpong?</h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-500">
              You don&rsquo;t need to buy through us to build with us. If you already hold a plot
              in the area, our design and construction team can take it on as a standalone project.
            </p>
          </Reveal>
          <Reveal delay={120} className="overflow-hidden rounded-2xl">
            <img
              src="/assets/photos/about-interior.jpg"
              alt="Interior of a hillside cottage under construction"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </Reveal>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Our Projects"
              title={projects.title}
              description={projects.description}
              action={
                <a
                  href="/second-homes"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ice-600 transition-colors hover:text-ice-500 md:min-h-0"
                >
                  View Cottage Collection
                  <span aria-hidden>→</span>
                </a>
              }
            />
          </Reveal>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
