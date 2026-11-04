import { useState } from "react";
import { data, useFetcher } from "react-router";
import { COUNTRY_CODE, cleanIndianNumber } from "~/lib/phone";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";
import { buildGeneralEnquiryLink } from "~/lib/whatsapp";
import { createEnquiry } from "~/lib/db";
import { parseEnquiry } from "~/lib/forms";
import {
  ALREADY_SENT,
  HONEYPOT_FIELD,
  TOO_MANY_REQUESTS,
  claimPhone,
  filledHoneypot,
  isRateLimited,
  releasePhone,
} from "~/lib/guards";
import { enquiryAlert, notifyStaff } from "~/lib/notify";
import { cloudflareContext } from "~/lib/cloudflare-context";
import { pageMeta, businessJsonLd } from "~/lib/seo";
import type { Route } from "./+types/contact";

export async function action({ request, context }: Route.ActionArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const form = await request.formData().catch(() => null);
  // A script filled the hidden field: look successful, store and send nothing.
  if (form && filledHoneypot(form.get(HONEYPOT_FIELD))) return { ok: true as const };
  if (await isRateLimited(env, request, "contact")) {
    return data({ ok: false as const, error: TOO_MANY_REQUESTS }, { status: 429 });
  }
  const parsed = form ? parseEnquiry(form) : { ok: false as const, error: "Invalid submission." };
  if (!parsed.ok) return data({ ok: false as const, error: parsed.error }, { status: 400 });
  // One message per phone number per hour. Claimed only after validation, so a typo doesn't use it up.
  if (!(await claimPhone(env, "contact", parsed.data.phone))) {
    return data({ ok: false as const, error: ALREADY_SENT }, { status: 429 });
  }
  try {
    await createEnquiry(env.DB, parsed.data);
  } catch (e) {
    await releasePhone(env, "contact", parsed.data.phone);
    throw e;
  }
  notifyStaff(env, ctx, enquiryAlert(parsed.data, new URL(request.url).origin));
  return { ok: true as const };
}

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Contact ${siteConfig.name} — ${siteConfig.contact.area}`,
    description: `Visit our office on ${siteConfig.contact.area}, call or WhatsApp us, or book a private site visit.`,
    path: "/contact",
    jsonLd: [businessJsonLd(matches)],
  });
}

export default function Contact() {
  const fetcher = useFetcher<typeof action>();
  const sent = fetcher.data?.ok === true;
  const [number, setNumber] = useState("");

  return (
    <div className="bg-mist-50 pb-24 pt-32 sm:pt-36">
      <Container>
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">
              Contact
            </p>
            <h1 className="font-display text-3xl text-navy-950 sm:text-4xl">
              Let&rsquo;s Talk Property
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-500">
              Reach us directly — by WhatsApp, phone, or the form here. We respond personally, not
              through an automated queue.
            </p>

            <dl className="mt-10 space-y-6 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">Office</dt>
                <dd className="mt-1 text-navy-950">{siteConfig.contact.addressLine}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">Phone</dt>
                <dd className="mt-1 text-navy-950">
                  <a
                    href={`tel:${siteConfig.contact.phone.replace(/\s/g, "")}`}
                    className="inline-flex min-h-11 items-center sm:min-h-0"
                  >
                    {siteConfig.contact.phone}
                  </a>
                </dd>
              </div>
              {siteConfig.contact.email && (
                <div>
                  <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">Email</dt>
                  <dd className="mt-1 text-navy-950">
                    <a
                      href={`mailto:${siteConfig.contact.email}`}
                      className="inline-flex min-h-11 items-center sm:min-h-0"
                    >
                      {siteConfig.contact.email}
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-10 flex flex-wrap gap-4">
              <a
                href={buildGeneralEnquiryLink(`Hi ${siteConfig.name}, I'd like to book a private site visit.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-ice-600"
              >
                Book a Private Site Visit
                <span aria-hidden>→</span>
              </a>
              <a
                href={buildGeneralEnquiryLink()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-navy-950/15 px-6 py-3.5 text-sm text-navy-950 transition-colors hover:border-navy-950/30"
              >
                WhatsApp Us
              </a>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:p-8">
            {sent ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <p className="font-display text-xl text-navy-950">Message received</p>
                <p className="mt-2 max-w-xs text-sm text-ink-500">
                  Thank you for reaching out — we&rsquo;ll get back to you shortly.
                </p>
              </div>
            ) : (
              <fetcher.Form method="post" className="space-y-5">
                {/* Spam trap: invisible to people, so only scripts fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    Leave this field empty
                    <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <label>
                    <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
                      Name
                    </span>
                    <input
                      required
                      name="name"
                      className="w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                    />
                  </label>
                  <label>
                    <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
                      Email (optional)
                    </span>
                    <input
                      type="email"
                      name="email"
                      className="w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                    />
                  </label>
                </div>
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500"
                  >
                    Phone
                  </label>
                  <div className="flex gap-2">
                    {/* India only: +91 is fixed, the visitor types just the 10 digits. */}
                    <span
                      aria-hidden="true"
                      className="flex w-16 shrink-0 select-none items-center justify-center rounded-lg border border-mist-200 bg-mist-50 text-sm text-navy-950"
                    >
                      {COUNTRY_CODE}
                    </span>
                    <input
                      id="contact-phone"
                      required
                      type="tel"
                      name="phone"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      aria-describedby="contact-phone-hint"
                      value={number}
                      onChange={(e) => setNumber(cleanIndianNumber(e.target.value))}
                      pattern="[6-9][0-9]{9}"
                      title="Enter a 10-digit mobile number"
                      placeholder="98765 43210"
                      className="min-w-0 flex-1 rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                    />
                  </div>
                  <p id="contact-phone-hint" className="mt-1.5 text-xs text-ink-500">
                    10-digit mobile number. Country code +91 (India).
                  </p>
                </div>
                <label>
                  <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
                    Message
                  </span>
                  <textarea
                    required
                    name="message"
                    rows={5}
                    className="w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                  />
                </label>
                {fetcher.data && !fetcher.data.ok && (
                  <p role="alert" className="text-sm text-red-600">
                    {fetcher.data.error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={fetcher.state !== "idle"}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-900 disabled:opacity-60"
                >
                  {fetcher.state !== "idle" ? "Sending..." : "Send Message"}
                  <span aria-hidden>→</span>
                </button>
              </fetcher.Form>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
