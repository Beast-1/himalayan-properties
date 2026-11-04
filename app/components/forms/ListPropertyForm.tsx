import { useState, type FormEvent, type ReactNode } from "react";
import { useFetcher } from "react-router";
import { MediaUploader } from "~/components/ui/MediaUploader";
import { locations } from "~/data/locations";
import { HONEYPOT_FIELD } from "~/lib/guards";

const listingTypes = ["Land / Plot", "Existing Home or Cottage", "Commercial Property (shop, office, commercial plot)"];

export function ListPropertyForm() {
  const fetcher = useFetcher();
  const [images, setImages] = useState<string[]>([]);
  const submitted = fetcher.data?.ok === true;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      whatsapp: String(form.get("whatsapp") ?? ""),
      email: form.get("email") ? String(form.get("email")) : null,
      listingType: String(form.get("listingType") ?? ""),
      location: String(form.get("location") ?? ""),
      title: String(form.get("title") ?? ""),
      price: Number(form.get("price") ?? 0),
      area: String(form.get("area") ?? ""),
      description: String(form.get("description") ?? ""),
      additionalDetails: form.get("additionalDetails") ? String(form.get("additionalDetails")) : null,
      imageKeys: images,
      [HONEYPOT_FIELD]: String(form.get(HONEYPOT_FIELD) ?? ""),
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetcher.submit(payload as any, { method: "post", encType: "application/json" });
  }

  if (submitted) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center shadow-card ring-1 ring-navy-950/[0.04]">
        <p className="font-display text-2xl text-navy-950">Thank you</p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-500">
          We&rsquo;ve received your submission. Our team reviews new listings by hand and will
          reach out on WhatsApp or phone within 1–2 business days to confirm details.
        </p>
        <a
          href="/properties"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600"
        >
          Browse Properties
        </a>
      </div>
    );
  }

  const saving = fetcher.state !== "idle";

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Spam trap: invisible to people, so only scripts fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <FormSection title="Your Details">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField label="Full Name" name="name" required />
          <TextField label="Phone Number" name="phone" type="tel" required />
          <TextField label="WhatsApp Number" name="whatsapp" type="tel" required />
          <TextField label="Email (optional)" name="email" type="email" />
        </div>
      </FormSection>

      <FormSection title="Property Details">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectField label="Listing Type" name="listingType" required>
            {listingTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Location"
            name="location"
            list="location-suggestions"
            placeholder="e.g. Kalimpong, Gangtok, Darjeeling"
            required
          />
          <datalist id="location-suggestions">
            {locations.map((l) => (
              <option key={l.name} value={l.name} />
            ))}
          </datalist>
          <TextField label="Property Title" name="title" required className="sm:col-span-2" />
          <TextField label="Asking Price (₹)" name="price" type="number" required />
          <TextField label="Area" name="area" placeholder="e.g. 6 decimal or 1800 sqft" required />
        </div>

        <div className="mt-5">
          <TextareaField label="Description" name="description" required rows={5} />
        </div>

        <div className="mt-5">
          <label className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
            Property Images
          </label>
          <MediaUploader
            value={images}
            onChange={setImages}
            endpoint="/api/public-media"
            label="Drag photos here, or click to choose files"
          />
        </div>

        <div className="mt-5">
          <TextareaField
            label="Additional Details (optional)"
            name="additionalDetails"
            rows={3}
            required={false}
          />
        </div>
      </FormSection>

      {fetcher.data && fetcher.data.ok === false && (
        <p role="alert" className="text-sm text-red-600">
          {fetcher.data.error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-ice-500 px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-ice-600 disabled:opacity-60"
      >
        {saving ? "Submitting..." : "Submit Property"}
        <span aria-hidden>→</span>
      </button>
    </form>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:p-8">
      <h2 className="mb-6 font-display text-lg text-navy-950">{title}</h2>
      {children}
    </section>
  );
}

function TextField({
  label,
  name,
  type = "text",
  required = false,
  placeholder,
  className,
  list,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  list?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
        {label}
      </span>
      <input
        type={type}
        name={name}
        required={required}
        placeholder={placeholder}
        list={list}
        autoComplete={list ? "off" : undefined}
        className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-ink-500/60 focus:border-ice-400 focus:outline-none"
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  required,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label>
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
        {label}
      </span>
      <select
        name={name}
        required={required}
        defaultValue=""
        className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
      >
        <option value="" disabled>
          Select {label.toLowerCase()}
        </option>
        {children}
      </select>
    </label>
  );
}

function TextareaField({
  label,
  name,
  required = false,
  rows = 4,
}: {
  label: string;
  name: string;
  required?: boolean;
  rows?: number;
}) {
  return (
    <label>
      <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
        {label}
      </span>
      <textarea
        name={name}
        required={required}
        rows={rows}
        className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-ink-500/60 focus:border-ice-400 focus:outline-none"
      />
    </label>
  );
}
