import { Reveal } from "~/components/ui/Reveal";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/client-stories";
import { siteConfig } from "~/config";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Client Stories — ${siteConfig.name}`,
    description:
      `Real stories from buyers who purchased land, built a cottage, or completed a second home with ${siteConfig.name}.`,
    path: "/client-stories",
    // Placeholder until real stories are added.
    noindex: true,
  });
}

const categories = [
  { title: "Plot Purchase Stories", body: "How buyers found and verified their plot with us." },
  { title: "Construction Stories", body: "Following a build from site clearance to a finished cottage." },
  { title: "Completed Second Homes", body: "Owners on what it's like living with — or renting out — their home." },
];

export default function ClientStories() {
  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-24 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            Client Stories
          </p>
          <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
            Told by the People Who Bought and Built
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
            We&rsquo;re building this page out with real stories, on the record, from our own
            clients — not stock quotes. It's early, so this section is honest about what's here so
            far.
          </p>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {categories.map((c, i) => (
              <Reveal
                key={c.title}
                delay={i * 90}
                className="rounded-2xl border border-dashed border-mist-200 bg-mist-50 p-8 text-center"
              >
                <h2 className="font-display text-lg text-navy-950">{c.title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-500">{c.body}</p>
                <p className="mt-5 text-xs uppercase tracking-[0.14em] text-ice-600">
                  Stories added soon
                </p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={280} className="mt-14 rounded-2xl bg-navy-950 px-8 py-12 text-center sm:px-16">
            <p className="font-display text-xl text-white">Bought land or built with us?</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-white/60">
              We&rsquo;d rather have five real stories than fifty invented ones. If you&rsquo;re a
              client and want to share yours, tell us on WhatsApp.
            </p>
            <a
              href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to share my experience for your Client Stories page.`)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600"
            >
              Share Your Story
              <span aria-hidden>→</span>
            </a>
          </Reveal>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
