import { formatPriceLabel } from "~/lib/utils";
import { deleteUnusedMedia } from "~/lib/media";
import { siteConfig, type GoogleRating } from "~/config";
import type { Property } from "~/data/types";

/**
 * The listings the public website shows, newest first. D1 is the only place listings live. A
 * listing an assistant added is left out until an admin approves it.
 */
export async function getProperties(env: Env): Promise<Property[]> {
  return getPropertiesFromD1(env.DB, { onlyApproved: true });
}

interface PropertyRow {
  id: string;
  title: string;
  slug: string;
  tier: string;
  collection: string;
  status: string;
  price: number;
  coming_soon: number;
  location: string;
  district: string;
  description: string;
  images: string;
  area: number;
  area_unit: string;
  purpose: string;
  utilities: string;
  bedrooms: number | null;
  bathrooms: number | null;
  facing: string | null;
  features: string;
  lat: number | null;
  lng: number | null;
  featured: number;
  created_at: string;
  updated_at: string;
}

function rowToProperty(row: PropertyRow): Property {
  const price = row.price;
  const comingSoon = !!row.coming_soon;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    tier: row.tier as Property["tier"],
    collection: row.collection as Property["collection"],
    status: row.status as Property["status"],
    price,
    priceLabel: comingSoon ? `Starting ${formatPriceLabel(price)}` : formatPriceLabel(price),
    comingSoon,
    location: row.location,
    district: row.district,
    description: row.description,
    images: JSON.parse(row.images || "[]"),
    area: row.area,
    areaUnit: row.area_unit as Property["areaUnit"],
    purpose: JSON.parse(row.purpose || "[]"),
    utilities: JSON.parse(row.utilities || '{"water":false,"electricity":false,"road":false}'),
    bedrooms: row.bedrooms ?? undefined,
    bathrooms: row.bathrooms ?? undefined,
    facing: row.facing ?? undefined,
    features: JSON.parse(row.features || "[]"),
    coordinates: row.lat != null && row.lng != null ? { lat: row.lat, lng: row.lng } : undefined,
    featured: !!row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Every listing, including ones still waiting for approval, unless `onlyApproved` is set. */
export async function getPropertiesFromD1(db: D1Database, opts: { onlyApproved?: boolean } = {}): Promise<Property[]> {
  const { results } = await db
    .prepare(`SELECT * FROM properties ${opts.onlyApproved ? "WHERE approval = 'approved'" : ""} ORDER BY created_at DESC`)
    .all<PropertyRow>();
  return results.map(rowToProperty);
}

export async function getPropertyByIdFromD1(db: D1Database, id: string): Promise<Property | null> {
  const row = await db.prepare("SELECT * FROM properties WHERE id = ?").bind(id).first<PropertyRow>();
  return row ? rowToProperty(row) : null;
}

export type PropertyInput = Omit<Property, "priceLabel">;

function bindingsFor(input: PropertyInput) {
  return [
    input.id,
    input.title,
    input.slug,
    input.tier,
    input.collection,
    input.status,
    input.price,
    input.comingSoon ? 1 : 0,
    input.location,
    input.district,
    input.description,
    JSON.stringify(input.images ?? []),
    input.area,
    input.areaUnit,
    JSON.stringify(input.purpose ?? []),
    JSON.stringify(input.utilities ?? { water: false, electricity: false, road: false }),
    input.bedrooms ?? null,
    input.bathrooms ?? null,
    input.facing ?? null,
    JSON.stringify(input.features ?? []),
    input.coordinates?.lat ?? null,
    input.coordinates?.lng ?? null,
    input.featured ? 1 : 0,
  ] as const;
}

/**
 * Saves a new listing. With `pendingBy` (an assistant's id) it is saved hidden, waiting for an
 * admin to approve it; without, it goes straight onto the website.
 */
export async function createPropertyInD1(db: D1Database, input: PropertyInput, opts: { pendingBy?: string } = {}): Promise<void> {
  await db
    .prepare(
      `INSERT INTO properties
        (id, title, slug, tier, collection, status, price, coming_soon, location, district,
         description, images, area, area_unit, purpose, utilities, bedrooms, bathrooms, facing,
         features, lat, lng, featured, created_at, updated_at, approval, submitted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?)`
    )
    .bind(...bindingsFor(input), input.createdAt, opts.pendingBy ? "pending" : "approved", opts.pendingBy ?? null)
    .run();
}

/** Saves an edit, then deletes from R2 any photo or video the edit took off the listing. */
export async function updateProperty(env: Env, id: string, input: PropertyInput): Promise<void> {
  const before = await getPropertyByIdFromD1(env.DB, id);
  await updatePropertyInD1(env.DB, id, input);
  const kept = new Set(input.images ?? []);
  await deleteUnusedMedia(env, (before?.images ?? []).filter((src) => !kept.has(src)));
}

/**
 * Removes a listing everywhere: its D1 row, then its photos and videos in R2. The public pages,
 * search and sitemap all read D1, so the listing disappears from them at once and its page
 * returns 404. A file another listing or submission still uses is left alone.
 */
export async function deleteProperty(env: Env, id: string): Promise<void> {
  const property = await getPropertyByIdFromD1(env.DB, id);
  await env.DB.prepare("DELETE FROM properties WHERE id = ?").bind(id).run();
  await deleteUnusedMedia(env, property?.images ?? []);
}

async function updatePropertyInD1(db: D1Database, id: string, input: PropertyInput): Promise<void> {
  await db
    .prepare(
      `UPDATE properties SET
        title = ?, slug = ?, tier = ?, collection = ?, status = ?, price = ?, coming_soon = ?,
        location = ?, district = ?, description = ?, images = ?, area = ?, area_unit = ?,
        purpose = ?, utilities = ?, bedrooms = ?, bathrooms = ?, facing = ?, features = ?,
        lat = ?, lng = ?, featured = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      input.title,
      input.slug,
      input.tier,
      input.collection,
      input.status,
      input.price,
      input.comingSoon ? 1 : 0,
      input.location,
      input.district,
      input.description,
      JSON.stringify(input.images ?? []),
      input.area,
      input.areaUnit,
      JSON.stringify(input.purpose ?? []),
      JSON.stringify(input.utilities ?? { water: false, electricity: false, road: false }),
      input.bedrooms ?? null,
      input.bathrooms ?? null,
      input.facing ?? null,
      JSON.stringify(input.features ?? []),
      input.coordinates?.lat ?? null,
      input.coordinates?.lng ?? null,
      input.featured ? 1 : 0,
      id
    )
    .run();
}

// ---- Approvals ----

export interface ListingReview {
  approval: "approved" | "pending";
  /** Who added a listing that is waiting for approval; null once it is approved, or if they've left the team. */
  addedBy: string | null;
  /** When a deletion was asked for, and by whom; null when none is pending. */
  deleteRequestedAt: string | null;
  deleteRequestedBy: string | null;
}

interface ReviewRow {
  id: string;
  approval: "approved" | "pending";
  added_by: string | null;
  delete_requested_at: string | null;
  delete_requested_by: string | null;
}

const REVIEW_SELECT = `SELECT p.id, p.approval, p.delete_requested_at,
         CASE WHEN p.approval = 'pending' THEN COALESCE(s.name, s.username, s.email) END AS added_by,
         COALESCE(d.name, d.username, d.email) AS delete_requested_by
    FROM properties p
    LEFT JOIN admins s ON s.id = p.submitted_by
    LEFT JOIN admins d ON d.id = p.delete_requested_by`;

function rowToReview(r: ReviewRow): ListingReview {
  return {
    approval: r.approval,
    addedBy: r.added_by,
    deleteRequestedAt: r.delete_requested_at,
    deleteRequestedBy: r.delete_requested_by,
  };
}

/** Approval state of every listing, by id, for the admin's Properties list. */
export async function getListingReviews(db: D1Database): Promise<Record<string, ListingReview>> {
  const { results } = await db.prepare(REVIEW_SELECT).all<ReviewRow>();
  return Object.fromEntries(results.map((r) => [r.id, rowToReview(r)]));
}

export async function getListingReview(db: D1Database, id: string): Promise<ListingReview | null> {
  const row = await db.prepare(`${REVIEW_SELECT} WHERE p.id = ?`).bind(id).first<ReviewRow>();
  return row ? rowToReview(row) : null;
}

/** How much is waiting for an admin: listings to approve, and deletions to approve or decline. */
export async function countPendingReviews(db: D1Database): Promise<{ listings: number; deletions: number }> {
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(approval = 'pending'), 0) AS listings,
              COALESCE(SUM(delete_requested_at IS NOT NULL), 0) AS deletions
         FROM properties`
    )
    .first<{ listings: number; deletions: number }>();
  return { listings: row?.listings ?? 0, deletions: row?.deletions ?? 0 };
}

/** Puts a waiting listing on the website. False when it was already approved or doesn't exist. */
export async function approveProperty(db: D1Database, id: string): Promise<boolean> {
  const res = await db
    .prepare("UPDATE properties SET approval = 'approved' WHERE id = ? AND approval = 'pending'")
    .bind(id)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

/** Records that an assistant wants a listing deleted. Nothing is deleted until an admin agrees. */
export async function requestPropertyDeletion(db: D1Database, id: string, adminId: string): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE properties SET delete_requested_at = datetime('now'), delete_requested_by = ?
        WHERE id = ? AND delete_requested_at IS NULL`
    )
    .bind(adminId, id)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

/** Withdraws a deletion request (the requester) or declines it (an admin): the listing stays. */
export async function clearDeletionRequest(db: D1Database, id: string): Promise<void> {
  await db.prepare("UPDATE properties SET delete_requested_at = NULL, delete_requested_by = NULL WHERE id = ?").bind(id).run();
}

// ---- List Property submissions ----

export interface ListPropertySubmission {
  id: string;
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
  status: "new" | "reviewed" | "archived";
  createdAt: string;
}

interface SubmissionRow {
  id: string;
  name: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  listing_type: string;
  location: string;
  title: string;
  price: number;
  area: string;
  description: string;
  additional_details: string | null;
  image_keys: string;
  status: string;
  created_at: string;
}

function rowToSubmission(row: SubmissionRow): ListPropertySubmission {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    listingType: row.listing_type,
    location: row.location,
    title: row.title,
    price: row.price,
    area: row.area,
    description: row.description,
    additionalDetails: row.additional_details,
    imageKeys: JSON.parse(row.image_keys || "[]"),
    status: row.status as ListPropertySubmission["status"],
    createdAt: row.created_at,
  };
}

export async function listSubmissions(db: D1Database): Promise<ListPropertySubmission[]> {
  const { results } = await db
    .prepare("SELECT * FROM list_property_submissions ORDER BY created_at DESC")
    .all<SubmissionRow>();
  return results.map(rowToSubmission);
}

export async function createSubmission(
  db: D1Database,
  input: Omit<ListPropertySubmission, "id" | "status" | "createdAt">
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO list_property_submissions
        (id, name, phone, whatsapp, email, listing_type, location, title, price, area,
         description, additional_details, image_keys, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', datetime('now'))`
    )
    .bind(
      crypto.randomUUID(),
      input.name,
      input.phone,
      input.whatsapp,
      input.email,
      input.listingType,
      input.location,
      input.title,
      input.price,
      input.area,
      input.description,
      input.additionalDetails,
      JSON.stringify(input.imageKeys ?? [])
    )
    .run();
}

export async function updateSubmissionStatus(
  db: D1Database,
  id: string,
  status: ListPropertySubmission["status"]
): Promise<void> {
  await db.prepare("UPDATE list_property_submissions SET status = ? WHERE id = ?").bind(status, id).run();
}

// ---- Contact messages ----

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: "new" | "read" | "archived";
  createdAt: string;
}

interface ContactRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: string;
  created_at: string;
}

function rowToContact(row: ContactRow): ContactMessage {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    message: row.message,
    status: row.status as ContactMessage["status"],
    createdAt: row.created_at,
  };
}

export async function listEnquiries(db: D1Database): Promise<ContactMessage[]> {
  const { results } = await db
    .prepare("SELECT * FROM contact_messages ORDER BY created_at DESC")
    .all<ContactRow>();
  return results.map(rowToContact);
}

export async function createEnquiry(
  db: D1Database,
  input: { name: string; phone: string; email: string | null; message: string }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO contact_messages (id, name, phone, email, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'new', datetime('now'))`
    )
    .bind(crypto.randomUUID(), input.name, input.phone, input.email, input.message)
    .run();
}

export async function updateEnquiryStatus(
  db: D1Database,
  id: string,
  status: ContactMessage["status"]
): Promise<void> {
  await db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").bind(status, id).run();
}

// ---- Site settings ----

export interface GoogleRatingSetting {
  enabled: boolean;
  rating: number;
  reviewCount: number;
  url: string;
  updatedAt: string | null;
}

const GOOGLE_RATING_KEY = "google_rating";

const defaultGoogleRating = (): GoogleRatingSetting => ({
  enabled: siteConfig.googleRating != null,
  rating: siteConfig.googleRating?.rating ?? 5,
  reviewCount: siteConfig.googleRating?.reviewCount ?? 0,
  url: siteConfig.googleRating?.url ?? "",
  updatedAt: null,
});

/** The stored setting, or the config.ts defaults until someone edits it in /admin/settings. */
export async function getGoogleRatingSetting(db: D1Database | undefined): Promise<GoogleRatingSetting> {
  if (!db) return defaultGoogleRating();
  try {
    const row = await db
      .prepare("SELECT value, updated_at FROM site_settings WHERE key = ?")
      .bind(GOOGLE_RATING_KEY)
      .first<{ value: string; updated_at: string }>();
    if (!row) return defaultGoogleRating();
    const v = JSON.parse(row.value) as Partial<GoogleRatingSetting>;
    return {
      enabled: v.enabled !== false,
      rating: Number(v.rating ?? 5),
      reviewCount: Number(v.reviewCount ?? 0),
      url: String(v.url ?? ""),
      updatedAt: row.updated_at,
    };
  } catch {
    // Table missing (migration not applied yet) or corrupt value: never break public pages.
    return defaultGoogleRating();
  }
}

/** The rating for public pages, or null when it should not be shown. */
export async function getPublicGoogleRating(db: D1Database | undefined): Promise<GoogleRating | null> {
  const s = await getGoogleRatingSetting(db);
  if (!s.enabled || !(s.rating > 0) || !(s.reviewCount > 0)) return null;
  return { rating: s.rating, reviewCount: s.reviewCount, url: s.url || defaultGoogleRating().url };
}

export async function saveGoogleRatingSetting(
  db: D1Database,
  input: Pick<GoogleRatingSetting, "enabled" | "rating" | "reviewCount" | "url">
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .bind(GOOGLE_RATING_KEY, JSON.stringify(input))
    .run();
}
