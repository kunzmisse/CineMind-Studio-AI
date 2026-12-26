-- CineMind Studio AI — initial production schema
-- Apply only to the Supabase project whose URL matches the application environment.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  idea text not null check (char_length(idea) between 12 and 12000),
  genre text not null default 'Autre',
  target_duration text not null default '3 à 5 minutes',
  status text not null default 'draft' check (status in ('draft','planning','queued','generating','completed','failed','archived')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_owner_updated_idx on public.projects(owner_id, updated_at desc);
create index if not exists projects_status_idx on public.projects(owner_id, status);

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('story','script','image','video','voice','audio')),
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','canceled')),
  prompt text not null,
  provider text,
  model text,
  provider_job_id text,
  progress smallint not null default 0 check (progress between 0 and 100),
  error_code text,
  error_message text,
  usage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists generations_owner_created_idx on public.generations(owner_id, created_at desc);
create index if not exists generations_project_created_idx on public.generations(project_id, created_at desc);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  generation_id uuid references public.generations(id) on delete set null,
  kind text not null check (kind in ('image','video','audio','document','thumbnail')),
  bucket text not null default 'cinemind-assets',
  object_path text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(bucket, object_path)
);

create index if not exists assets_owner_created_idx on public.assets(owner_id, created_at desc);

create table if not exists public.credit_balances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  reason text not null check (reason in ('signup_bonus','purchase','generation','refund','admin_adjustment')),
  reference_id uuid,
  idempotency_key text unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists credit_transactions_user_created_idx on public.credit_transactions(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists generations_set_updated_at on public.generations;
create trigger generations_set_updated_at before update on public.generations
for each row execute function public.set_updated_at();

drop trigger if exists credit_balances_set_updated_at on public.credit_balances;
create trigger credit_balances_set_updated_at before update on public.credit_balances
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.generations enable row level security;
alter table public.assets enable row level security;
alter table public.credit_balances enable row level security;
alter table public.credit_transactions enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own" on public.projects for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own" on public.projects for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own" on public.projects for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_delete_own" on public.projects for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists "generations_select_own" on public.generations;
create policy "generations_select_own" on public.generations for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "generations_insert_own" on public.generations;
create policy "generations_insert_own" on public.generations for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists (
    select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())
  )
);
drop policy if exists "assets_select_own" on public.assets;
create policy "assets_select_own" on public.assets for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "assets_insert_own" on public.assets;
create policy "assets_insert_own" on public.assets for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists (
    select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())
  )
);

drop policy if exists "credit_balances_select_own" on public.credit_balances;
create policy "credit_balances_select_own" on public.credit_balances for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "credit_transactions_select_own" on public.credit_transactions;
create policy "credit_transactions_select_own" on public.credit_transactions for select to authenticated using ((select auth.uid()) = user_id);



-- Explicit Data API grants: RLS remains the row-level security boundary.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.profiles, public.projects to authenticated;
grant select, insert on public.generations, public.assets to authenticated;
grant select on public.credit_balances, public.credit_transactions to authenticated;
grant all on public.profiles, public.projects, public.generations, public.assets, public.credit_balances, public.credit_transactions to service_role;

-- Private bucket. Object names must start with the authenticated user's UUID.
insert into storage.buckets (id, name, public, file_size_limit)
values ('cinemind-assets', 'cinemind-assets', false, 1073741824)
on conflict (id) do update set public = false, file_size_limit = 1073741824;

drop policy if exists "cinemind_storage_read_own" on storage.objects;
create policy "cinemind_storage_read_own" on storage.objects for select to authenticated
using (bucket_id = 'cinemind-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "cinemind_storage_insert_own" on storage.objects;
create policy "cinemind_storage_insert_own" on storage.objects for insert to authenticated
with check (bucket_id = 'cinemind-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "cinemind_storage_update_own" on storage.objects;
create policy "cinemind_storage_update_own" on storage.objects for update to authenticated
using (bucket_id = 'cinemind-assets' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'cinemind-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "cinemind_storage_delete_own" on storage.objects;
create policy "cinemind_storage_delete_own" on storage.objects for delete to authenticated
using (bucket_id = 'cinemind-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
