create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists "pg_trgm" with schema extensions;
-- pgtap is used only in tests; it must live in public so plan(), ok() etc are on the search_path.
create extension if not exists "pgtap" with schema public;
