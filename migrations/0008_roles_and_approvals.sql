-- Two levels of staff, and an approval step for what the lower level does to listings.
--
--  * admins.role: 'admin' (the main admin: everything) or 'assistant' (can do the day-to-day work,
--    but a new listing stays hidden until an admin approves it, and deleting a listing is only a
--    request that an admin has to approve). Everyone who exists now stays an admin.
--  * properties.approval: 'approved' listings are on the website; 'pending' ones are not. Every
--    existing listing is approved, so nothing disappears when this is applied.
--  * properties.submitted_by / delete_requested_*: who added a pending listing and who asked for a
--    deletion, so the admin can see it. If that person is removed from the team the link is cleared.

ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'assistant'));

ALTER TABLE properties ADD COLUMN approval TEXT NOT NULL DEFAULT 'approved' CHECK (approval IN ('approved', 'pending'));
ALTER TABLE properties ADD COLUMN submitted_by TEXT REFERENCES admins(id) ON DELETE SET NULL;
ALTER TABLE properties ADD COLUMN delete_requested_at TEXT;
ALTER TABLE properties ADD COLUMN delete_requested_by TEXT REFERENCES admins(id) ON DELETE SET NULL;

CREATE INDEX idx_properties_approval ON properties(approval);
