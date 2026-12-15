-- Kosher Kosher: database for the site's admin.
-- Run once in Supabase: SQL Editor -> New query -> paste all -> Run. Safe to run again.

-- ───────────── Who may manage the site ─────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid() and role = 'admin');
$$;

drop policy if exists "admins read" on public.admins;
create policy "admins read" on public.admins for select using (public.is_admin());
drop policy if exists "owners manage" on public.admins;
create policy "owners manage" on public.admins for all using (public.is_owner()) with check (public.is_owner());

-- ───────────── Site content ─────────────
-- One row per item. collection: restaurants, hotels, products, updates, qa, rabbis, supermarkets, mashgichim.
create table if not exists public.content (
  collection text not null,
  id text not null,
  data jsonb not null,
  sort double precision not null default 0,
  updated_at timestamptz not null default now(),
  updated_by text,
  primary key (collection, id)
);
alter table public.content enable row level security;

-- Everyone may read published content, except the internal list of mashgichim.
drop policy if exists "public read" on public.content;
create policy "public read" on public.content for select
  using (collection <> 'mashgichim' or public.is_admin());
drop policy if exists "admins write" on public.content;
create policy "admins write" on public.content for all using (public.is_admin()) with check (public.is_admin());

-- Mashgichim as the site may show them: name, photo, areas, and the phone only when allowed.
create or replace view public.mashgichim_public with (security_invoker = false) as
  select id,
    jsonb_strip_nulls(jsonb_build_object(
      'id', data->'id', 'name', data->'name', 'photo', data->'photo', 'role', data->'role',
      'countries', data->'countries', 'cities', data->'cities',
      'phone', case when (data->>'showPhone')::boolean then data->'phone' end,
      'whatsapp', case when (data->>'showPhone')::boolean then data->'whatsapp' end
    )) as data
  from public.content
  where collection = 'mashgichim' and coalesce((data->>'active')::boolean, true);
grant select on public.mashgichim_public to anon, authenticated;

-- ───────────── Requests from the site's forms ─────────────
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('restaurant', 'hotel', 'supermarket', 'product', 'question', 'report')),
  status text not null default 'new' check (status in ('new', 'approved', 'rejected', 'handled')),
  created_at timestamptz not null default now(),
  data jsonb not null default '{}',
  contact jsonb not null default '{}',
  files text[] not null default '{}',
  admin_note text,
  result_id text,
  handled_at timestamptz,
  handled_by text
);
alter table public.requests enable row level security;

-- Visitors may only send new requests; they can't read anyone's requests.
drop policy if exists "anyone sends" on public.requests;
create policy "anyone sends" on public.requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null and result_id is null and pg_column_size(data) < 20000);
drop policy if exists "admins manage" on public.requests;
create policy "admins manage" on public.requests for all using (public.is_admin()) with check (public.is_admin());

-- ───────────── Activity log ─────────────
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text,
  action text not null,
  collection text,
  title text
);
alter table public.activity_log enable row level security;
drop policy if exists "admins log" on public.activity_log;
create policy "admins log" on public.activity_log for all using (public.is_admin()) with check (public.is_admin());

-- ───────────── Files (pictures, PDFs) ─────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 15728640)
on conflict (id) do update set public = true, file_size_limit = 15728640;

drop policy if exists "media admins write" on storage.objects;
create policy "media admins write" on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
-- Visitors may attach pictures to a request (folder requests/ only, images and PDFs only).
drop policy if exists "media visitors upload" on storage.objects;
create policy "media visitors upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'requests'
              and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp', 'heic', 'pdf'));

-- ───────────── Managing admins from the admin screen ─────────────
-- An owner gives access to someone who already has an account (signed up on the admin login page).
create or replace function public.grant_admin(p_email text, p_role text default 'editor') returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_owner() then raise exception 'רק מנהל ראשי יכול להוסיף משתמשים'; end if;
  if p_role not in ('admin', 'editor') then raise exception 'הרשאה לא מוכרת'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'not_found'; end if;
  insert into public.admins (user_id, email, role) values (uid, lower(trim(p_email)), p_role)
  on conflict (user_id) do update set role = excluded.role;
  return 'ok';
end $$;
revoke all on function public.grant_admin(text, text) from public, anon;
grant execute on function public.grant_admin(text, text) to authenticated;

-- ───────────── Table privileges ─────────────
-- New Supabase projects don't grant these by default; the policies above still decide which rows.
grant usage on schema public to anon, authenticated;
grant select on public.content to anon, authenticated;
grant insert, update, delete on public.content to authenticated;
grant insert on public.requests to anon, authenticated;
grant select, update, delete on public.requests to authenticated;
grant select, insert, update, delete on public.admins to authenticated;
grant select, insert on public.activity_log to authenticated;
grant usage on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;
