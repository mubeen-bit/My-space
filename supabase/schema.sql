-- Paste into the Supabase SQL editor and run. Safe to run again.
begin;

-- Admins: rows are added only from the SQL editor, never through the API.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security; -- no policies: API sees nothing
revoke all on public.admins from public, anon, authenticated;
grant all on public.admins to service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint posts_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null
    constraint posts_title_not_empty check (title ~ '\S'),
  tags text[] not null default '{}'
    constraint posts_tags_known check (
      tags <@ array['book', 'adventure', 'learning', 'work', 'personal', 'achievement']
    ),
  summary text not null default '',
  label text not null default '',
  body text not null default '',
  tech text[] not null default '{}'
    constraint posts_tech_no_nulls check (array_position(tech, null) is null),
  image text,
  event_date date not null default current_date,
  status text not null default 'draft'
    constraint posts_status_known check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_tags_idx on public.posts using gin (tags);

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
create or replace trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

alter table public.posts enable row level security;
-- Revoke first: Supabase's defaults can include TRUNCATE, which RLS does not stop.
revoke all on public.posts from public, anon, authenticated;
grant select on public.posts to anon;
grant select, insert, update, delete on public.posts to authenticated;
grant all on public.posts to service_role;

drop policy if exists "Anyone reads published posts" on public.posts;
create policy "Anyone reads published posts" on public.posts
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins manage posts" on public.posts;
create policy "Admins manage posts" on public.posts
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Images: a public bucket serves files by URL to everyone. The policy below covers
-- the storage API, so only admins can upload, replace, delete or list files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images', 'images', true, 5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins manage images" on storage.objects;
create policy "Admins manage images" on storage.objects
  for all to authenticated
  using (bucket_id = 'images' and (select public.is_admin()))
  with check (bucket_id = 'images' and (select public.is_admin()));

commit;
