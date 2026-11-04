-- Per-visitor request counters for the public endpoints (see app/lib/guards.ts).
-- One row per visitor, endpoint and time window; rows are deleted once their window has passed.
CREATE TABLE rate_hits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX idx_rate_hits_expires ON rate_hits (expires_at);
