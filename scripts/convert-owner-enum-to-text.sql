-- Convert the legacy `owner` enum author columns to TEXT (run once in Neon SQL Editor)
--
-- Root cause of the "Failed to save activity" bug Brett reported (2026-07):
--   activities.created_by and stage_transitions.transitioned_by were typed by the
--   Postgres enum `owner` (values 'kyle' | 'duane' | 'steve' — lowercase). The app
--   writes the authenticated user's display name ('Kyle' | 'Duane' | 'Steve' | 'Brett'),
--   none of which match the enum labels, so every INSERT failed:
--     - activities        → hard 500 "invalid input value for enum owner" → the UI's
--                           "Failed to save activity" (broke Log Activity for ALL users,
--                           Brett doubly so — he isn't an enum label at all)
--     - stage_transitions → the same error, silently swallowed by best-effort logging,
--                           so NO stage transitions were ever recorded (funnel/velocity
--                           analytics received nothing)
--   opportunities.owner was already converted to TEXT in an earlier pass; these two
--   author columns were missed. This finishes the job.
--
-- api/opportunities.js self-heals this on deploy: convertEnumColumnsToText() now lists
-- both columns in TEXT_CONVERSION_TARGETS. This script is for reproducibility /
-- applying immediately without waiting for a redeploy. Idempotent — a no-op once the
-- columns are already TEXT. ALTER COLUMN TYPE preserves the NOT NULL on created_by.

DO $$
DECLARE
  rec record;
BEGIN
  FOR rec IN
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE data_type = 'USER-DEFINED'
      AND (
        (table_name = 'activities' AND column_name = 'created_by')
        OR (table_name = 'stage_transitions' AND column_name = 'transitioned_by')
      )
  LOOP
    EXECUTE format('ALTER TABLE %I ALTER COLUMN %I DROP DEFAULT', rec.table_name, rec.column_name);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN %I TYPE TEXT USING %I::text',
                   rec.table_name, rec.column_name, rec.column_name);
    RAISE NOTICE 'Converted %.% to TEXT', rec.table_name, rec.column_name;
  END LOOP;
END $$;

-- The now-orphaned `owner` enum type is left in place (harmless). Drop it manually
-- later with `DROP TYPE IF EXISTS owner;` only once nothing references it.
