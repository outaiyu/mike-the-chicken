create extension if not exists pgcrypto;

create type public.user_role as enum ('fan', 'admin');
create type public.upload_status as enum ('personal', 'pending', 'public');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role public.user_role not null default 'fan',
  created_at timestamptz not null default now()
);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now()
);

create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  file_path text not null,
  file_name text not null,
  status public.upload_status not null default 'personal',
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('update', 'upload')),
  target_id uuid not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('update', 'upload', 'comment')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index updates_created_at_idx on public.updates (created_at desc);
create index uploads_created_at_idx on public.uploads (created_at desc);
create index comments_target_idx on public.comments (target_type, target_id, created_at);
create index reports_status_idx on public.reports (status, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.updates enable row level security;
alter table public.uploads enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;

drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable" on public.profiles
for select to anon, authenticated using (true);

drop policy if exists "users edit own profile" on public.profiles;
create policy "users edit own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

drop policy if exists "updates are readable" on public.updates;
create policy "updates are readable" on public.updates
for select to anon, authenticated using (true);

drop policy if exists "admins manage updates" on public.updates;
create policy "admins manage updates" on public.updates
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "visible uploads are readable" on public.uploads;
create policy "visible uploads are readable" on public.uploads
for select to anon, authenticated
using (status = 'public' or owner_id = auth.uid());

drop policy if exists "users create own uploads" on public.uploads;
create policy "users create own uploads" on public.uploads
for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "users edit own upload state" on public.uploads;
create policy "users edit own upload state" on public.uploads
for update to authenticated
using (auth.uid() = owner_id and status in ('personal', 'pending'))
with check (auth.uid() = owner_id and status in ('personal', 'pending'));

drop policy if exists "admins manage uploads" on public.uploads;
create policy "admins manage uploads" on public.uploads
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "comments are readable" on public.comments;
create policy "comments are readable" on public.comments
for select to anon, authenticated using (true);

drop policy if exists "users write own comments" on public.comments;
create policy "users write own comments" on public.comments
for insert to authenticated with check (auth.uid() = author_id);

drop policy if exists "users and admins remove comments" on public.comments;
create policy "users and admins remove comments" on public.comments
for delete to authenticated using (auth.uid() = author_id or public.is_admin());

drop policy if exists "users see own reports" on public.reports;
create policy "users see own reports" on public.reports
for select to authenticated using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "users create reports" on public.reports;
create policy "users create reports" on public.reports
for insert to authenticated with check (auth.uid() = reporter_id);

drop policy if exists "admins resolve reports" on public.reports;
create policy "admins resolve reports" on public.reports
for update to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fan-uploads',
  'fan-uploads',
  false,
  26214400,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'application/pdf'
  ]
)
on conflict (id) do nothing;

drop policy if exists "upload own files" on storage.objects;
create policy "upload own files" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'fan-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "public files readable by guests" on storage.objects;
create policy "public files readable by guests" on storage.objects
for select to anon
using (
  bucket_id = 'fan-uploads'
  and exists (
    select 1 from public.uploads
    where file_path = storage.objects.name and status = 'public'
  )
);

drop policy if exists "own and public files readable by users" on storage.objects;
create policy "own and public files readable by users" on storage.objects
for select to authenticated
using (
  bucket_id = 'fan-uploads'
  and exists (
    select 1 from public.uploads
    where file_path = storage.objects.name
      and (status = 'public' or owner_id = auth.uid())
  )
);

drop policy if exists "delete own files" on storage.objects;
create policy "delete own files" on storage.objects
for delete to authenticated
using (
  bucket_id = 'fan-uploads'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

do $$
declare
  t text;
begin
  foreach t in array array['updates', 'uploads', 'comments', 'reports'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
