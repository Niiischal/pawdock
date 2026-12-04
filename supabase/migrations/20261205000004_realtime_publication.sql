-- Sprint 2A: add care_logs, pets, care_routines and household_members
-- to the supabase_realtime publication so clients can subscribe to changes.
--
-- Important notes:
--   • postgres_changes filters (e.g. household_id=X) do NOT apply to DELETE
--     events — Postgres does not include the old row's columns in the WAL
--     replication stream used by Realtime for DELETEs unless REPLICA IDENTITY
--     FULL is set. We do NOT set REPLICA IDENTITY FULL (it bloats WAL).
--     Instead, the client hook invalidates on any DELETE (RLS still applies
--     on the subsequent refetch, so no data leaks).
--   • RLS is enforced by Supabase Realtime for INSERT/UPDATE events —
--     the row is checked against the subscriber's JWT before delivery.
--   • household_members is included so member list and invite acceptance
--     propagate in real time.

alter publication supabase_realtime
  add table public.care_logs,
            public.pets,
            public.care_routines,
            public.household_members;
