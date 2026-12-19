-- Wipes all rows from public tables (dev/staging only). Schema + RLS remain.
-- Run before re-applying seed.sql.

BEGIN;

DO $$
DECLARE
  stmt text;
BEGIN
  SELECT 'TRUNCATE TABLE '
         || string_agg(format('%I.%I', schemaname, tablename), ', ')
         || ' RESTART IDENTITY CASCADE'
  INTO stmt
  FROM pg_tables
  WHERE schemaname = 'public';

  IF stmt IS NOT NULL THEN
    EXECUTE stmt;
  END IF;
END $$;

COMMIT;