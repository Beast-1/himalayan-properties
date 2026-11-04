/**
 * Server-side validation for the two public forms (Contact, List Property).
 * The browser's `required` attributes are only a convenience: anyone can post
 * to these routes directly, so the Worker re-checks everything before it
 * touches D1.
 */
import { MEDIA_NAME_PATTERN } from "./media";
import { parsePhone } from "./phone";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

class Invalid extends Error {}

const PHONE = /^\+?[0-9][0-9\s().-]{5,18}[0-9]$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PHOTOS = 10;

function str(value: unknown, label: string, max: number, required = true): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (required && !s) throw new Invalid(`${label} is required.`);
  if (s.length > max) throw new Invalid(`${label} is too long (${max} characters at most).`);
  return s;
}

function phone(value: unknown, label: string): string {
  const s = str(value, label, 20);
  if (!PHONE.test(s)) throw new Invalid(`Enter a valid ${label.toLowerCase()}.`);
  return s;
}

function email(value: unknown): string | null {
  const s = str(value, "Email", 254, false);
  if (s && !EMAIL.test(s)) throw new Invalid("Enter a valid email address.");
  return s || null;
}

function run<T>(parse: () => T): Result<T> {
  try {
    return { ok: true, data: parse() };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}

export interface EnquiryInput {
  name: string;
  phone: string;
  email: string | null;
  message: string;
}

export function parseEnquiry(form: FormData): Result<EnquiryInput> {
  return run(() => {
    const name = str(form.get("name"), "Name", 100);
    const parsedPhone = parsePhone(form.get("phone"));
    if (!parsedPhone.ok) throw new Invalid(parsedPhone.error);
    return {
      name,
      phone: parsedPhone.value,
      email: email(form.get("email")),
      message: str(form.get("message"), "Message", 3000),
    };
  });
}

export interface SubmissionInput {
  name: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  listingType: string;
  location: string;
  title: string;
  price: number;
  area: string;
  description: string;
  additionalDetails: string | null;
  imageKeys: string[];
}

export function parseSubmission(body: unknown): Result<SubmissionInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid submission." };
  const b = body as Record<string, unknown>;

  return run(() => {
    const price = Number(b.price);
    if (!Number.isFinite(price) || price <= 0 || price > 10_000_000_000) {
      throw new Invalid("Enter a valid asking price.");
    }

    const keys = Array.isArray(b.imageKeys) ? b.imageKeys : [];
    if (keys.length > MAX_PHOTOS) throw new Invalid(`Attach ${MAX_PHOTOS} photos at most.`);
    // Only paths our own upload endpoint hands out; never arbitrary URLs or schemes.
    const imageKeys = keys.map((k) => {
      if (typeof k !== "string" || !k.startsWith("/media/") || !MEDIA_NAME_PATTERN.test(k.slice(7))) {
        throw new Invalid("One of the photos did not upload correctly. Remove it and try again.");
      }
      return k;
    });

    return {
      name: str(b.name, "Name", 100),
      phone: phone(b.phone, "Phone number"),
      whatsapp: phone(b.whatsapp, "WhatsApp number"),
      email: email(b.email),
      listingType: str(b.listingType, "Listing type", 60),
      location: str(b.location, "Location", 120),
      title: str(b.title, "Property title", 150),
      price: Math.round(price),
      area: str(b.area, "Area", 60),
      description: str(b.description, "Description", 3000),
      additionalDetails: str(b.additionalDetails, "Additional details", 3000, false) || null,
      imageKeys,
    };
  });
}
