import { Form, useNavigation } from "react-router";
import { requireAdmin } from "~/lib/auth";
import { getGoogleRatingSetting, saveGoogleRatingSetting } from "~/lib/db";
import { cloudflareContext } from "~/lib/cloudflare-context";
import type { Route } from "./+types/admin.settings";
import { siteConfig } from "~/config";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  return { google: await getGoogleRatingSetting(env.DB) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  await requireAdmin(request, env);
  const form = await request.formData();

  const enabled = form.get("enabled") === "on";
  const rating = Number(form.get("rating"));
  const reviewCount = Number(form.get("reviewCount"));
  const url = String(form.get("url") ?? "").trim();

  const errors: Record<string, string> = {};
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) errors.rating = "Enter a rating between 1.0 and 5.0.";
  if (!Number.isInteger(reviewCount) || reviewCount < 1) errors.reviewCount = "Enter a whole number of reviews, 1 or more.";
  if (url && !/^https:\/\//i.test(url)) errors.url = "The link must start with https://";
  if (Object.keys(errors).length > 0) return { ok: false as const, errors };

  await saveGoogleRatingSetting(env.DB, {
    enabled,
    rating: Math.round(rating * 10) / 10,
    reviewCount,
    url,
  });
  return { ok: true as const, errors: {} as Record<string, string> };
}

export default function AdminSettings({ loaderData, actionData }: Route.ComponentProps) {
  const { google } = loaderData;
  const navigation = useNavigation();
  const saving = navigation.state !== "idle";
  const errors = actionData?.errors ?? {};

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl text-navy-950">Settings</h1>

      <Form
        method="post"
        className="mt-8 rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:p-8"
      >
        <h2 className="font-display text-lg text-navy-950">Google rating</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Shown as a badge on the homepage hero and as a figure in the stats sections. Copy the
          numbers from the {siteConfig.name} Google Business Profile and update them here
          whenever they change.
        </p>

        <label className="mt-6 flex items-center gap-3 text-sm text-navy-950">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={google.enabled}
            className="h-4 w-4 rounded border-mist-200 accent-ice-500"
          />
          Show the Google rating on the website
        </label>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Rating (1.0 – 5.0)" error={errors.rating}>
            <input
              type="number"
              name="rating"
              step="0.1"
              min="1"
              max="5"
              required
              defaultValue={google.rating}
              className={inputClass}
            />
          </Field>
          <Field label="Number of reviews" error={errors.reviewCount}>
            <input
              type="number"
              name="reviewCount"
              step="1"
              min="1"
              required
              defaultValue={google.reviewCount}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="mt-5">
          <Field label="Link to the Google reviews (optional)" error={errors.url}>
            <input
              type="url"
              name="url"
              placeholder="https://maps.app.goo.gl/…"
              defaultValue={google.url}
              className={inputClass}
            />
          </Field>
          <p className="mt-2 text-xs text-ink-500">
            Where the badge takes visitors when clicked. Leave blank to use the default Google Maps
            search for the business.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
          {actionData?.ok && !saving && <p className="text-sm text-emerald-700">Saved. The website is updated.</p>}
          {google.updatedAt && !actionData?.ok && (
            <p className="text-xs text-ink-500">Last saved {google.updatedAt} UTC</p>
          )}
        </div>
      </Form>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-ink-500/60 focus:border-ice-400 focus:outline-none";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
