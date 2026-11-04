-- Initial schema

CREATE TABLE properties (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL CHECK (tier IN ('second-home','land')),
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

CREATE INDEX idx_properties_tier ON properties(tier);
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_slug ON properties(slug);

CREATE TABLE list_property_submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  email TEXT,
  listing_type TEXT NOT NULL,
  location TEXT NOT NULL,
  title TEXT NOT NULL,
  price INTEGER NOT NULL,
  area TEXT NOT NULL,
  description TEXT NOT NULL,
  additional_details TEXT,
  image_keys TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewed','archived')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','archived')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
