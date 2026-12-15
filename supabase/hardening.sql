-- Kosher Kosher: second round of hardening (after the site audit). Run after security.sql. Safe to run again.

-- ───────────── Mashgiach: verified email only, no internal notes ─────────────
create or replace function public.my_mashgiach() returns jsonb
language sql stable security definer set search_path = public as $$
  select c.data - 'notes' from public.content c
  where c.collection = 'mashgichim'
    and coalesce((c.data->>'active')::boolean, true)
    and auth.uid() is not null
    and exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
                and lower(u.email) = lower(trim(c.data->>'email')))
  limit 1;
$$;

-- ───────────── Mashgiach updates: checked input ─────────────
-- A notice about a business he supervises may be any kind. About any other business he may
-- only post a public warning; granting, renewing, suspending or removing kashrut stays with the admin.
create or replace function public.mashgiach_post_update(
  p_kind text, p_text text, p_date date, p_business jsonb, p_images jsonb default '[]'
) returns text
language plpgsql security definer set search_path = public as $$
declare me jsonb := public.my_mashgiach(); new_id text := 'm' || replace(gen_random_uuid()::text, '-', '');
        owned boolean;
begin
  if me is null then raise exception 'אין הרשאת משגיח'; end if;
  if p_kind not in ('new', 'renewal', 'suspension', 'removal', 'warning') then raise exception 'סוג עדכון לא מוכר'; end if;
  if coalesce(trim(p_text), '') = '' or length(p_text) > 5000 then raise exception 'נוסח העדכון חסר או ארוך מדי'; end if;
  if p_business is null or jsonb_typeof(p_business) <> 'object' or coalesce(trim(p_business->>'name'), '') = '' then
    raise exception 'חסר שם העסק';
  end if;
  if pg_column_size(p_business) > 2000 then raise exception 'פרטי העסק ארוכים מדי'; end if;
  if jsonb_typeof(coalesce(p_images, '[]')) <> 'array' or jsonb_array_length(coalesce(p_images, '[]')) > 10 then raise exception 'יותר מדי תמונות'; end if;
  owned := p_business ? 'restaurantId' and public.mashgiach_owns(p_business->>'restaurantId');
  if p_business ? 'restaurantId' and not owned then raise exception 'העסק לא משויך אליך'; end if;
  if not owned and p_kind <> 'warning' then
    raise exception 'על עסק שלא בהשגחתך אפשר לפרסם רק אזהרה לציבור';
  end if;
  insert into public.content (collection, id, data, sort, updated_by) values (
    'updates', new_id,
    jsonb_strip_nulls(jsonb_build_object(
      'id', new_id, 'date', coalesce(p_date, current_date), 'kind', p_kind, 'text', p_text,
      'business', p_business,
      'publisher', (me->>'name') || ', משגיח כשרות',
      'images', coalesce(p_images, '[]'::jsonb),
      'postedBy', me->>'id'
    )),
    -extract(epoch from now()), auth.jwt()->>'email'
  );
  insert into public.activity_log (action, collection, title)
    values ('create', 'updates', (p_business->>'name') || ' (משגיח)');
  return new_id;
end $$;

create or replace function public.mashgiach_post_restaurant_update(
  p_restaurant text, p_text text, p_date date, p_general boolean default false,
  p_kind text default 'warning', p_images jsonb default '[]'
) returns void
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.mashgiach_owns(p_restaurant) then raise exception 'העסק לא משויך אליך'; end if;
  if coalesce(trim(p_text), '') = '' or length(p_text) > 3000 then raise exception 'נוסח העדכון חסר או ארוך מדי'; end if;
  update public.content
    set data = jsonb_set(data, '{updates}', jsonb_build_array(jsonb_build_object('date', coalesce(p_date, current_date), 'text', p_text)) || coalesce(data->'updates', '[]'::jsonb)),
        updated_at = now(), updated_by = auth.jwt()->>'email'
    where collection = 'restaurants' and id = p_restaurant
    returning data into r;
  insert into public.activity_log (action, collection, title)
    values ('update', 'restaurants', (r->>'name') || ' · הודעת משגיח');
  if p_general then
    perform public.mashgiach_post_update(p_kind, p_text, p_date,
      jsonb_build_object('name', r->>'name', 'type', 'מסעדה', 'city', r->>'city', 'country', r->>'country', 'restaurantId', p_restaurant),
      p_images);
  end if;
end $$;

-- Removes one notice from a restaurant page, matched by its text and date (not its position).
create or replace function public.mashgiach_delete_restaurant_notice(p_restaurant text, p_date text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.mashgiach_owns(p_restaurant) then raise exception 'העסק לא משויך אליך'; end if;
  update public.content
     set data = jsonb_set(data, '{updates}', coalesce((
           select jsonb_agg(u) from jsonb_array_elements(coalesce(data->'updates', '[]'::jsonb)) u
           where not (u->>'date' = p_date and u->>'text' = p_text)), '[]'::jsonb)),
         updated_at = now(), updated_by = auth.jwt()->>'email'
   where collection = 'restaurants' and id = p_restaurant;
end $$;
revoke all on function public.mashgiach_delete_restaurant_notice(text, text, text) from public, anon;
grant execute on function public.mashgiach_delete_restaurant_notice(text, text, text) to authenticated;

-- ───────────── Activity log: written once, by whoever is signed in ─────────────
create or replace function public.activity_log_who() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.who := coalesce(auth.jwt()->>'email', new.who);
  new.at := now();
  return new;
end $$;
drop trigger if exists activity_log_who on public.activity_log;
create trigger activity_log_who before insert on public.activity_log for each row execute function public.activity_log_who();

drop policy if exists "admins log" on public.activity_log;
drop policy if exists "admins read log" on public.activity_log;
drop policy if exists "admins add log" on public.activity_log;
create policy "admins read log" on public.activity_log for select to authenticated using (public.is_admin());
create policy "admins add log" on public.activity_log for insert to authenticated with check (public.is_admin());
revoke update, delete on public.activity_log from anon, authenticated;

-- ───────────── Files sent with requests: a private bucket ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('requests', 'requests', false, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 15728640,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'application/pdf'];

drop policy if exists "requests visitors upload" on storage.objects;
create policy "requests visitors upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'requests' and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'pdf'));
drop policy if exists "requests admins read" on storage.objects;
create policy "requests admins read" on storage.objects for select to authenticated
  using (bucket_id = 'requests' and public.is_admin());
drop policy if exists "requests admins delete" on storage.objects;
create policy "requests admins delete" on storage.objects for delete to authenticated
  using (bucket_id = 'requests' and public.is_admin());

-- Visitors no longer upload into the public bucket.
drop policy if exists "media visitors upload" on storage.objects;

-- ───────────── Content already moved into the database ─────────────
-- The site then trusts each list, even when empty, and the admin stops offering to import it.
insert into public.content (collection, id, data, sort)
values ('meta', 'imported', '{"id":"imported","collections":["restaurants","hotels","products","updates","qa","rabbis","supermarkets","mashgichim"]}', 0)
on conflict (collection, id) do nothing;
