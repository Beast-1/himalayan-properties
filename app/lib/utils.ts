import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Formats a rupee amount into a compact Indian-style label, e.g. 25000000 -> "₹2.50 Cr" */
export function formatPriceLabel(amount: number): string {
  if (amount >= 1_00_00_000) {
    return `₹${(amount / 1_00_00_000).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  if (amount >= 1_00_000) {
    return `₹${(amount / 1_00_000).toFixed(amount % 1_00_000 === 0 ? 0 : 2)} Lakh`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatArea(area: number, unit: "sqft" | "acre" | "decimal"): string {
  const value = area.toLocaleString("en-IN");
  if (unit === "sqft") return `${value} sqft`;
  if (unit === "decimal") return `${value} Decimal`;
  return `${value} ${area === 1 ? "acre" : "acres"}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
