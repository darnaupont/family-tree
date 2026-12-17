-- Newer Supabase projects don't grant API roles access to new tables
-- automatically. Signed-in users get table access here; row-level security
-- still limits each of them to their own trees. Signed-out visitors (anon)
-- get nothing.
grant select, insert, update, delete on public.trees to authenticated;
