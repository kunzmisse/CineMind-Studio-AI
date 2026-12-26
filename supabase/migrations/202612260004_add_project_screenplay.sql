alter table public.projects add column if not exists screenplay text not null default '';
grant update on public.projects to authenticated;
