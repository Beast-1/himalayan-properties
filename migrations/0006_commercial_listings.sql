-- Listings can be commercial property (shops, offices, commercial plots) as well as land and
-- second homes. SQLite can't change a CHECK constraint in place, so the table is rebuilt with the
-- same columns and the rows copied across unchanged.

CREATE TABLE properties_new (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL CHECK (tier IN ('second-home','land','commercial')),
  collection TEXT NOT NULL CHECK (collection IN ('kalimpong','dooars','future')),
  status TEXT NOT NULL CHECK (status IN ('for-sale','under-offer','sold')),
  price INTEGER NOT NULL,
  coming_soon INTEGER NOT NULL DEFAULT 0,
  location TEXT NOT NULL,
  district TEXT NOT NULL,
  description TEXT NOT NULL,
  images TEXT NOT NULL DEFAULT '[]',
  area REAL NOT NULL,
  area_unit TEXT NOT NULL CHECK (area_unit IN ('sqft','acre','decimal')),
  purpose TEXT NOT NULL DEFAULT '[]',
  utilities TEXT NOT NULL DEFAULT '{"water":false,"electricity":false,"road":false}',
  bedrooms INTEGER,
  bathrooms INTEGER,
  facing TEXT,
  features TEXT NOT NULL DEFAULT '[]',
  lat REAL,
  lng REAL,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO properties_new
  (id, title, slug, tier, collection, status, price, coming_soon, location, district, description,
   images, area, area_unit, purpose, utilities, bedrooms, bathrooms, facing, features, lat, lng,
   featured, created_at, updated_at)
SELECT
  id, title, slug, tier, collection, status, price, coming_soon, location, district, description,
  images, area, area_unit, purpose, utilities, bedrooms, bathrooms, facing, features, lat, lng,
  featured, created_at, updated_at
FROM properties;

DROP TABLE properties;
ALTER TABLE properties_new RENAME TO properties;

CREATE INDEX idx_properties_tier ON properties(tier);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_slug ON properties(slug);
