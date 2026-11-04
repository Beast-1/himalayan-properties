import { PropertyGrid } from "~/components/property/PropertyGrid";
import { Reveal } from "~/components/ui/Reveal";
import { SectionHeading } from "~/components/ui/SectionHeading";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import { PhotoGallery, type GalleryPhoto } from "~/components/home/PhotoGallery";
import { getSecondHomes } from "~/data/properties";
import { getProperties } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/second-homes";
import { siteConfig } from "~/config";

export async function loader({ context }: Route.LoaderArgs) {
  const properties = await getProperties(context.get(cloudflareContext).env);
  return { cottages: getSecondHomes(properties) };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Cottages and Houses for Sale in Kalimpong — ${siteConfig.name}`,
    description:
      "Cottages and second homes for sale in Kalimpong: our designs, prices, and how land and construction come together as one managed process.",
    path: "/second-homes",
  });
}

const completedPhotos: GalleryPhoto[] = [
  { src: "/assets/photos/completed/completed-04-exterior.jpg", caption: "Exterior, nearing handover" },
  { src: "/assets/photos/completed/completed-05-exterior.jpg", caption: "Exterior, side elevation" },
  { src: "/assets/photos/completed/completed-06-terrace-a.jpg", caption: "Terrace, evening" },
  { src: "/assets/photos/completed/completed-07-terrace-b.jpg", caption: "Terrace, valley view" },
  { src: "/assets/photos/completed/completed-01-living.jpg", caption: "Living room" },
  { src: "/assets/photos/completed/completed-02-bedroom.jpg", caption: "Bedroom" },
  { src: "/assets/photos/completed/completed-03-kitchen.jpg", caption: "Kitchen" },
];

const constructionSites: { title: string; description: string; photos: GalleryPhoto[] }[] = [
  {
    title: "3-Storey Build, With the Crew",
    description: "Framework up, roofing underway — our own construction team on site.",
    photos: [
      { src: "/assets/photos/construction/site-a-01-team.jpg", caption: `The ${siteConfig.name} construction team` },
      { src: "/assets/photos/construction/site-a-02-structure.jpg", caption: "Structure, framework stage" },
    ],
  },
  {
    title: "2 BHK Cottage — 1,200 sqft",
    description: "A smaller cottage, roofing being finished.",
    photos: [{ src: "/assets/photos/construction/site-b-01-cottage.jpg", caption: "2 BHK cottage, roofing in progress" }],
  },
];

const reasons = [
  {
    title: "An escape that's actually yours",
    body: "Not a resort booking. A place in the hills that's already set up for when you arrive — and earning its keep when you're not there.",
  },
  {
    title: "Land holds its value here",
    body: "Kalimpong land has moved steadily as more people look for a second base outside the plains. A second home is a place to live and an asset in one.",
  },
  {
    title: "Built for how you'll actually use it",
    body: "Weekend trips, family holidays, eventual retirement, or a rental when it's empty — the design brief changes accordingly.",
  },
];

export default function SecondHomes({ loaderData }: Route.ComponentProps) {
  const { cottages } = loaderData;

  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-24 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
            Second Homes
          </p>
          <h1 className="max-w-2xl font-display text-3xl text-navy-950 sm:text-4xl">
            Why Own a Second Home in the Himalayas?
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
            A second home here isn&rsquo;t just a holiday house — it&rsquo;s land you own, a
            building we help you shape, and a place that can support itself when you&rsquo;re not
            using it.
          </p>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {reasons.map((r, i) => (
              <Reveal key={r.title} delay={i * 90}>
                <h2 className="font-display text-xl text-navy-950">{r.title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-500">{r.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-mist-50 py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Our Cottage Designs"
              title="Land + Construction, Managed as One"
              description="Rather than selling a plot and leaving you to find a contractor, we design and build the cottage ourselves — so the home matches the land it sits on."
            />
          </Reveal>
          <Reveal delay={100} className="mt-12">
            <PropertyGrid properties={cottages} priority />
          </Reveal>
        </Container>
      </section>

      <section className="py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Completed Projects"
              title="Two Homes Handed Over, More on the Way"
              description="We've handed over 2 homes so far, and more units are being built now. Real photos and walkthroughs of completed homes will go here as they're ready, not renders."
            />
          </Reveal>
          <Reveal delay={100} className="mt-10">
            <PhotoGallery photos={completedPhotos} />
          </Reveal>
        </Container>
      </section>

      <section className="bg-mist-50 py-14 sm:py-24">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Right Now"
              title="Under Construction"
              description="Two more units are on site today. We'd rather show the scaffolding than a render."
            />
          </Reveal>
          <div className="mt-12 space-y-14">
            {constructionSites.map((site, i) => (
              <Reveal key={site.title} delay={100 + i * 90}>
                <h3 className="font-display text-lg text-navy-950">{site.title}</h3>
                <p className="mt-1.5 text-sm text-ink-500">{site.description}</p>
                <PhotoGallery photos={site.photos} className="mt-5" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
