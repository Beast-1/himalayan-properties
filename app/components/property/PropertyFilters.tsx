import type { ReactNode } from "react";
import { locations } from "~/data/locations";
import { cn } from "~/lib/utils";
import { purposeLabels } from "~/data/types";
import type { PropertyFilterState, PropertyTier, Purpose } from "~/data/types";

interface PropertyFiltersProps {
  filters: PropertyFilterState;
  onChange: (patch: Partial<PropertyFilterState>) => void;
  onClear: () => void;
  className?: string;
}

const budgetOptions = [
  { min: null, max: null, label: "All Prices" },
  { min: 0, max: 1_500_000, label: "Under ₹15 Lakh" },
  { min: 1_500_000, max: 2_500_000, label: "₹15 – ₹25 Lakh" },
  { min: 2_500_000, max: 4_000_000, label: "₹25 – ₹40 Lakh" },
  { min: 4_000_000, max: null, label: "₹40 Lakh and above" },
];

const landSizeOptions = [
  { min: null, label: "Any Size" },
  { min: 6, label: "6+ Decimal" },
  { min: 10, label: "10+ Decimal" },
  { min: 15, label: "15+ Decimal" },
];

const lookingFor: { tier: PropertyTier; label: string }[] = [
  { tier: "land", label: "Land" },
  { tier: "second-home", label: "Second Homes" },
  { tier: "commercial", label: "Commercial" },
];

const purposeOptions: Purpose[] = [
  "weekend-home",
  "family-second-home",
  "retirement",
  "rental-potential",
  "farmhouse",
];

export function PropertyFilters({ filters, onChange, onClear, className }: PropertyFiltersProps) {
  const activeBudgetIndex = budgetOptions.findIndex(
    (o) => o.min === filters.minPrice && o.max === filters.maxPrice
  );
  const activeSizeIndex = landSizeOptions.findIndex((o) => o.min === filters.minArea);

  return (
    <div className={cn("space-y-8", className)}>
      <Field label="Looking For">
        <div className="grid grid-cols-3 gap-2">
          {lookingFor.map((option) => (
            <button
              key={option.tier}
              type="button"
              onClick={() => onChange({ tier: option.tier })}
              className={cn(
                "rounded-lg border px-2 py-3 text-sm leading-tight transition-colors lg:py-2 lg:text-xs",
                filters.tier === option.tier
                  ? "border-ice-400 bg-ice-100 text-ice-600"
                  : "border-mist-200 text-ink-500 hover:border-ice-300"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Keyword">
        <input
          type="text"
          value={filters.query}
          onChange={(e) => onChange({ query: e.target.value })}
          placeholder="Title, location..."
          className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-3 text-sm text-navy-950 lg:py-2.5 placeholder:text-ink-500/60 focus:border-ice-400 focus:outline-none"
        />
      </Field>

      <Field label="Location">
        <select
          value={filters.location}
          onChange={(e) => onChange({ location: e.target.value })}
          className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-3 text-sm text-navy-950 lg:py-2.5 focus:border-ice-400 focus:outline-none"
        >
          <option value="all">All Locations</option>
          {locations.map((l) => (
            <option key={l.name} value={l.name}>
              {l.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Budget">
        <div className="grid grid-cols-1 gap-2">
          {budgetOptions.map((option, i) => (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange({ minPrice: option.min, maxPrice: option.max })}
              className={cn(
                "rounded-lg border px-3 py-3 text-left text-sm transition-colors lg:py-2 lg:text-xs",
                activeBudgetIndex === i
                  ? "border-ice-400 bg-ice-100 text-ice-600"
                  : "border-mist-200 text-ink-500 hover:border-ice-300"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Land Size">
        <div className="grid grid-cols-2 gap-2">
          {landSizeOptions.map((option, i) => (
            <button
              key={option.label}
              type="button"
              onClick={() => onChange({ minArea: option.min })}
              className={cn(
                "rounded-lg border px-3 py-3 text-sm transition-colors lg:py-2 lg:text-xs",
                activeSizeIndex === i
                  ? "border-ice-400 bg-ice-100 text-ice-600"
                  : "border-mist-200 text-ink-500 hover:border-ice-300"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Purpose">
        <select
          value={filters.purpose}
          onChange={(e) => onChange({ purpose: e.target.value as PropertyFilterState["purpose"] })}
          className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-3 text-sm text-navy-950 lg:py-2.5 focus:border-ice-400 focus:outline-none"
        >
          <option value="all">Any Purpose</option>
          {purposeOptions.map((p) => (
            <option key={p} value={p}>
              {purposeLabels[p]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Status">
        <select
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value as never })}
          className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-3 text-sm text-navy-950 lg:py-2.5 focus:border-ice-400 focus:outline-none"
        >
          <option value="all">Any Status</option>
          <option value="for-sale">For Sale</option>
          <option value="under-offer">Under Offer</option>
          <option value="sold">Sold (reference)</option>
        </select>
      </Field>

      <button
        type="button"
        onClick={onClear}
        className="w-full rounded-lg border border-mist-200 py-3 text-sm text-ink-500 lg:py-2.5 transition-colors hover:border-navy-950/20 hover:text-navy-950"
      >
        Clear Filters
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">
        {label}
      </label>
      {children}
    </div>
  );
}
