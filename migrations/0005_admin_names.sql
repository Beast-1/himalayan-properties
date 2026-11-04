-- The name each admin or helper is greeted by ("Hello, <name>") when they sign in from the
-- home page search bar. Optional; set it on /admin/team.

ALTER TABLE admins ADD COLUMN name TEXT;
