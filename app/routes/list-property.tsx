import { ListPropertyForm } from "~/components/forms/ListPropertyForm";
import { Container } from "~/components/ui/Container";
import { createSubmission } from "~/lib/db";
import { parseSubmission } from "~/lib/forms";
import {
  ALREADY_SENT,
  HONEYPOT_FIELD,
  TOO_MANY_REQUESTS,
  claimPhone,
  filledHoneypot,
  isRateLimited,
  releasePhone,
} from "~/lib/guards";
import { notifyStaff, submissionAlert } from "~/lib/notify";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { data } from "react-router";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/list-property";
import { siteConfig } from "~/config";

export async function action({ request, context }: Route.ActionArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const body = await request.json().catch(() => null);
  // A script filled the hidden field: look successful, store and send nothing.
  if (body && typeof body === "object" && filledHoneypot((body as Record<string, unknown>)[HONEYPOT_FIELD])) {
    return { ok: true as const };
  }
  if (await isRateLimited(env, request, "list-property")) {
    return data({ ok: false as const, error: TOO_MANY_REQUESTS }, { status: 429 });
  }
  const parsed = parseSubmission(body);
  if (!parsed.ok) return data({ ok: false as const, error: parsed.error }, { status: 400 });
  // One listing per phone number per hour. Claimed only after validation, so a typo doesn't use it up.
  if (!(await claimPhone(env, "list-property", parsed.data.phone))) {
    return data({ ok: false as const, error: ALREADY_SENT }, { status: 429 });
  }
  try {
    await createSubmission(env.DB, parsed.data);
  } catch (e) {
    await releasePhone(env, "list-property", parsed.data.phone);
    throw e;
  }
  notifyStaff(env, ctx, submissionAlert(parsed.data, new URL(request.url).origin));
  return { ok: true as const };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `List Your Property in Kalimpong — ${siteConfig.name}`,
    description:
      `Submit your land, house, apartment or commercial property for listing with ${siteConfig.name}.`,
    path: "/list-property",
  });
}

export default function ListProperty() {
  return (
    <div className="bg-mist-50 pb-24 pt-32 sm:pt-36">
      <Container className="max-w-3xl">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
          List Property
        </p>
        <h1 className="font-display text-3xl text-navy-950 sm:text-4xl">
          Tell Us About Your Property
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-500">
          Share the details below and our team will review your listing by hand — no automated
          approval, no hidden fees to submit.
        </p>

        <div className="mt-10">
          <ListPropertyForm />
        </div>
      </Container>
    </div>
  );
}
