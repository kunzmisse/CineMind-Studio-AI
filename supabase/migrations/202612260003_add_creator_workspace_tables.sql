create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  appearance text not null default '',
  personality text not null default '',
  voice_profile_id uuid,
  reference_asset_id uuid references public.assets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists characters_owner_project_idx on public.characters(owner_id, project_id, created_at desc);

create table if not exists public.voice_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  language text not null default 'fr',
  provider text not null default 'local',
  voice_key text not null default 'fr',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists voice_profiles_owner_idx on public.voice_profiles(owner_id, created_at desc);
alter table public.characters add constraint characters_voice_profile_fk foreign key (voice_profile_id) references public.voice_profiles(id) on delete set null;

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language text not null default 'fr',
  default_tone text not null default 'Aventure',
  default_voice_profile_id uuid references public.voice_profiles(id) on delete set null,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger characters_set_updated_at before update on public.characters for each row execute function public.set_updated_at();
create trigger voice_profiles_set_updated_at before update on public.voice_profiles for each row execute function public.set_updated_at();

alter table public.characters enable row level security;
alter table public.voice_profiles enable row level security;
alter table public.user_preferences enable row level security;

create policy characters_select_own on public.characters for select to authenticated using ((select auth.uid()) = owner_id);
create policy characters_insert_own on public.characters for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists(select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy characters_update_own on public.characters for update to authenticated using ((select auth.uid()) = owner_id) with check (
  (select auth.uid()) = owner_id and exists(select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy characters_delete_own on public.characters for delete to authenticated using ((select auth.uid()) = owner_id);

create policy voice_profiles_select_own on public.voice_profiles for select to authenticated using ((select auth.uid()) = owner_id);
create policy voice_profiles_insert_own on public.voice_profiles for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy voice_profiles_update_own on public.voice_profiles for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy voice_profiles_delete_own on public.voice_profiles for delete to authenticated using ((select auth.uid()) = owner_id);

create policy user_preferences_select_own on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy user_preferences_insert_own on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_preferences_update_own on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.characters, public.voice_profiles, public.user_preferences to authenticated;
grant all on public.characters, public.voice_profiles, public.user_preferences to service_role;