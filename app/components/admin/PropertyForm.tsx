import { useState, type FormEvent, type ReactNode } from "react";
import { useFetcher, useNavigate } from "react-router";
import { MediaUploader } from "~/components/ui/MediaUploader";
import { purposeLabels } from "~/data/types";
import { slugify } from "~/lib/utils";
import { cn } from "~/lib/utils";
import type { Property, PropertyTier, CollectionSlug, PropertyStatus, AreaUnit, Purpose } from "~/data/types";

type FormValue = Omit<Property, "priceLabel" | "id" | "createdAt">;

const purposeOptions: Purpose[] = [
  "weekend-home",
  "family-second-home",
  "retirement",
  "rental-potential",
  "farmhouse",
];

const defaultValue: FormValue = {
  title: "",
  slug: "",
  tier: "land",
  collection: "kalimpong",
  status: "for-sale",
  price: 0,
  comingSoon: false,
  location: "",
  district: "Kalimpong",
  description: "",
  images: [],
  area: 0,
  areaUnit: "decimal",
  purpose: [],
  utilities: { water: false, electricity: false, road: false },
  bedrooms: undefined,
  bathrooms: undefined,
  facing: "",
  features: [],
  coordinates: undefined,
  featured: false,
};

interface PropertyFormProps {
  initialValue?: Property;
  action: string;
  submitLabel: string;
}

export function PropertyForm({ initialValue, action, submitLabel }: PropertyFormProps) {
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const [value, setValue] = useState<FormValue>(() =>
    initialValue
      ? {
          title: initialValue.title,
          slug: initialValue.slug,
          tier: initialValue.tier,
          collection: initialValue.collection,
          status: initialValue.status,
          price: initialValue.price,
          comingSoon: initialValue.comingSoon ?? false,
          location: initialValue.location,
          district: initialValue.district,
          description: initialValue.description,
          images: initialValue.images,
          area: initialValue.area,
          areaUnit: initialValue.areaUnit,
          purpose: initialValue.purpose,
          utilities: initialValue.utilities,
          bedrooms: initialValue.bedrooms,
          bathrooms: initialValue.bathrooms,
          facing: initialValue.facing ?? "",
          features: initialValue.features,
          coordinates: initialValue.coordinates,
          featured: initialValue.featured,
        }
      : defaultValue
  );
  const [featuresText, setFeaturesText] = useState(initialValue?.features.join("\n") ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValue));

  function update<K extends keyof FormValue>(key: K, val: FormValue[K]) {
    setValue((v) => ({ ...v, [key]: val }));
  }

  function togglePurpose(p: Purpose) {
    setValue((v) => ({
      ...v,
      purpose: v.purpose.includes(p) ? v.purpose.filter((x) => x !== p) : [...v.purpose, p],
    }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      ...value,
      features: featuresText.split("\n").map((f) => f.trim()).filter(Boolean),
      createdAt: initialValue?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetcher.submit(payload as any, { method: "post", action, encType: "application/json" });
  }

  const saving = fetcher.state !== "idle";

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Section title="Basics">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Title">
            <input
              required
              value={value.title}
              onChange={(e) => {
                update("title", e.target.value);
                if (!slugTouched) update("slug", slugify(e.target.value));
              }}
              className={inputCls}
            />
          </Field>
          <Field label="Slug">
            <input
              required
              value={value.slug}
              onChange={(e) => {
                setSlugTouched(true);
                update("slug", e.target.value);
              }}
              className={inputCls}
            />
          </Field>
          <Field label="Type">
            <select value={value.tier} onChange={(e) => update("tier", e.target.value as PropertyTier)} className={inputCls}>
              <option value="land">Land to Build</option>
              <option value="second-home">Second Home</option>
              <option value="commercial">Commercial (shop, office, commercial plot)</option>
            </select>
          </Field>
          <Field label="Collection">
            <select
              value={value.collection}
              onChange={(e) => update("collection", e.target.value as CollectionSlug)}
              className={inputCls}
            >
              <option value="kalimpong">Kalimpong</option>
              <option value="dooars">Dooars</option>
              <option value="future">Future</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={value.status} onChange={(e) => update("status", e.target.value as PropertyStatus)} className={inputCls}>
              <option value="for-sale">For Sale</option>
              <option value="under-offer">Under Offer</option>
              <option value="sold">Sold</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2.5 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={value.comingSoon}
              onChange={(e) => update("comingSoon", e.target.checked)}
            />
            Coming soon (price shown as "Starting ₹...")
          </label>
        </div>
      </Section>

      <Section title="Location">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Location">
            <input required value={value.location} onChange={(e) => update("location", e.target.value)} className={inputCls} />
          </Field>
          <Field label="District">
            <input required value={value.district} onChange={(e) => update("district", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Latitude">
            <input
              type="number"
              step="any"
              value={value.coordinates?.lat ?? ""}
              onChange={(e) =>
                update("coordinates", {
                  lat: Number(e.target.value),
                  lng: value.coordinates?.lng ?? 0,
                })
              }
              className={inputCls}
            />
          </Field>
          <Field label="Longitude">
            <input
              type="number"
              step="any"
              value={value.coordinates?.lng ?? ""}
              onChange={(e) =>
                update("coordinates", {
                  lat: value.coordinates?.lat ?? 0,
                  lng: Number(e.target.value),
                })
              }
              className={inputCls}
            />
          </Field>
        </div>
      </Section>

      <Section title="Pricing & Size">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Price (₹)">
            <input
              required
              type="number"
              min={0}
              value={value.price}
              onChange={(e) => update("price", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Area">
            <input
              required
              type="number"
              min={0}
              step="any"
              value={value.area}
              onChange={(e) => update("area", Number(e.target.value))}
              className={inputCls}
            />
          </Field>
          <Field label="Area Unit">
            <select value={value.areaUnit} onChange={(e) => update("areaUnit", e.target.value as AreaUnit)} className={inputCls}>
              <option value="decimal">Decimal</option>
              <option value="sqft">Sqft</option>
              <option value="acre">Acre</option>
            </select>
          </Field>
          <Field label="Facing">
            <input value={value.facing ?? ""} onChange={(e) => update("facing", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Bedrooms">
            <input
              type="number"
              min={0}
              value={value.bedrooms ?? ""}
              onChange={(e) => update("bedrooms", e.target.value ? Number(e.target.value) : undefined)}
              className={inputCls}
            />
          </Field>
          <Field label="Bathrooms">
            <input
              type="number"
              min={0}
              value={value.bathrooms ?? ""}
              onChange={(e) => update("bathrooms", e.target.value ? Number(e.target.value) : undefined)}
              className={inputCls}
            />
          </Field>
        </div>
      </Section>

      <Section title="Utilities (land and commercial)">
        <div className="flex flex-wrap gap-5">
          {(["water", "electricity", "road"] as const).map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm capitalize text-ink-700">
              <input
                type="checkbox"
                checked={value.utilities[key]}
                onChange={(e) => update("utilities", { ...value.utilities, [key]: e.target.checked })}
              />
              {key}
            </label>
          ))}
        </div>
      </Section>

      <Section title="Purpose">
        <div className="flex flex-wrap gap-3">
          {purposeOptions.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePurpose(p)}
              className={cn(
                "rounded-lg border px-4 py-2.5 text-sm transition-colors lg:px-3.5 lg:py-1.5 lg:text-xs",
                value.purpose.includes(p)
                  ? "border-ice-400 bg-ice-100 text-ice-600"
                  : "border-mist-200 text-ink-500"
              )}
            >
              {purposeLabels[p]}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Description & Highlights">
        <Field label="Description">
          <textarea
            required
            rows={5}
            value={value.description}
            onChange={(e) => update("description", e.target.value)}
            className={inputCls}
          />
        </Field>
        <div className="mt-5">
          <Field label="Features (one per line)">
            <textarea
              rows={5}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
        <label className="mt-5 flex items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" checked={value.featured} onChange={(e) => update("featured", e.target.checked)} />
          Featured on homepage
        </label>
      </Section>

      <Section title="Photos & Video">
        <MediaUploader value={value.images} onChange={(images) => update("images", images)} discardOnRemove />
      </Section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600 disabled:opacity-60"
        >
          {saving ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={() => navigate("/admin/properties")}
          className="text-sm text-ink-500 hover:text-navy-950"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:p-8">
      <h2 className="mb-5 font-display text-lg text-navy-950">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">{label}</span>
      {children}
    </label>
  );
}
