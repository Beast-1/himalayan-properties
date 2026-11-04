import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/privacy";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Privacy Policy — ${siteConfig.name}`,
    description:
      `How ${siteConfig.name} handles your information.`,
    path: "/privacy",
    // Placeholder text until a reviewed policy replaces it.
    noindex: true,
  });
}

export default function Privacy() {
  return (
    <div className="bg-white pb-24 pt-32 sm:pt-36">
      <Container className="max-w-2xl">
        <h1 className="font-display text-3xl text-navy-950">Privacy Policy</h1>
        <p className="mt-6 rounded-lg bg-mist-100 px-4 py-3 text-sm text-ink-500">
          Placeholder — replace this page with a policy reviewed by counsel before launch. It
          should describe what enquiry and listing-form data {siteConfig.name} collects, how it is
          used, and how visitors can request it be removed.
        </p>
      </Container>
    </div>
  );
}
