-- Family trees, one row per tree. The people of a tree are stored together
-- as a JSON document (the same shape the app exports), so a save is a single
-- row update. Row-level security limits every row to its owner.

-- Number of people in a tree, for the tree list (without sending every person).
create function public.jsonb_key_count(doc jsonb) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer from jsonb_object_keys(doc)
$$;

create table public.trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Our Family' check (char_length(name) <= 200),
  people jsonb not null default '{}'::jsonb check (jsonb_typeof(people) = 'object'),
  person_count integer generated always as (public.jsonb_key_count(people)) stored,
  -- Bumped by the client on every save, so two tabs can't silently overwrite each other.
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trees_owner_updated_idx on public.trees (owner_id, updated_at desc);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trees_set_updated_at
  before update on public.trees
  for each row execute function public.set_updated_at();

alter table public.trees enable row level security;

create policy "Owners can read their trees" on public.trees
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "Owners can create trees" on public.trees
  for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "Owners can update their trees" on public.trees
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their trees" on public.trees
  for delete to authenticated using ((select auth.uid()) = owner_id);
