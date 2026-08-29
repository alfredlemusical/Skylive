-- L'espace membre a été retiré. Cette migration supprime uniquement ses données
-- et ses anciennes tables, sans toucher au CMS administrateur.
DROP TABLE IF EXISTS planning_attendance CASCADE;
DROP TABLE IF EXISTS planning_events CASCADE;
DROP TABLE IF EXISTS show_dates CASCADE;
DROP TABLE IF EXISTS members CASCADE;
