-- Kosher Kosher: the mashgichim's own area (/mashgiach). Run after schema.sql. Safe to run again.
-- A mashgiach signs in with the email written on his card in the admin (משגיחי כשרות → אימייל).
-- Everything he can do goes through the functions below, which check he is assigned to the restaurant.

-- ───────────── Requests: visitor messages to a restaurant's mashgiach, and replies ─────────────
alter table public.requests drop constraint if exists requests_kind_check;
alter table public.requests add constraint requests_kind_check
  check (kind in ('restaurant', 'hotel', 'supermarket', 'product', 'question', 'report', 'contact'));
alter table public.requests add column if not exists reply text;
alter table public.requests add column if not exists replied_at timestamptz;
alter table public.requests add column if not exists replied_by text;

-- ───────────── Who is this mashgiach ─────────────
create or replace function public.my_mashgiach() returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.content
  where collection = 'mashgichim'
    and coalesce((data->>'active')::boolean, true)
    and auth.jwt()->>'email' is not null
    and lower(trim(data->>'email')) = lower(auth.jwt()->>'email')
  limit 1;
$$;

create or replace function public.is_mashgiach() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_mashgiach() is not null;
$$;

-- Restaurants whose "משגיח" is this mashgiach (matched by name, as chosen in the admin).
create or replace function public.mashgiach_restaurants() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select c.data from public.content c
  where c.collection = 'restaurants'
    and public.my_mashgiach() is not null
    and lower(trim(c.data->>'mashgiach')) = lower(trim(public.my_mashgiach()->>'name'))
  order by c.sort;
$$;

create or replace function public.mashgiach_owns(p_restaurant text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mashgiach_restaurants() r where r->>'id' = p_restaurant);
$$;

-- ───────────── Posting updates ─────────────
-- A general kashrut notice on the updates page. Returns its id.
create or replace function public.mashgiach_post_update(
  p_kind text, p_text text, p_date date, p_business jsonb, p_images jsonb default '[]'
) returns text
language plpgsql security definer set search_path = public as $$
declare me jsonb := public.my_mashgiach(); new_id text := 'm' || replace(gen_random_uuid()::text, '-', '');
begin
  if me is null then raise exception 'אין הרשאת משגיח'; end if;
  if p_kind not in ('new', 'renewal', 'suspension', 'removal', 'warning') then raise exception 'סוג עדכון לא מוכר'; end if;
  if coalesce(trim(p_text), '') = '' then raise exception 'חסר נוסח העדכון'; end if;
  if p_business ? 'restaurantId' and not public.mashgiach_owns(p_business->>'restaurantId') then
    raise exception 'העסק לא משויך אליך';
  end if;
  insert into public.content (collection, id, data, sort, updated_by) values (
    'updates', new_id,
    jsonb_strip_nulls(jsonb_build_object(
      'id', new_id, 'date', p_date, 'kind', p_kind, 'text', p_text,
      'business', coalesce(p_business, '{}'::jsonb),
      'publisher', (me->>'name') || ', משגיח כשרות',
      'images', coalesce(p_images, '[]'::jsonb),
      'postedBy', lower(auth.jwt()->>'email')
    )),
    -extract(epoch from now()), auth.jwt()->>'email'
  );
  insert into public.activity_log (who, action, collection, title)
    values (auth.jwt()->>'email', 'create', 'updates', coalesce(p_business->>'name', '') || ' (משגיח)');
  return new_id;
end $$;

-- A notice on one restaurant's page; optionally also on the general updates page.
create or replace function public.mashgiach_post_restaurant_update(
  p_restaurant text, p_text text, p_date date, p_general boolean default false,
  p_kind text default 'warning', p_images jsonb default '[]'
) returns void
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.mashgiach_owns(p_restaurant) then raise exception 'העסק לא משויך אליך'; end if;
  if coalesce(trim(p_text), '') = '' then raise exception 'חסר נוסח העדכון'; end if;
  update public.content
    set data = jsonb_set(data, '{updates}', jsonb_build_array(jsonb_build_object('date', p_date, 'text', p_text)) || coalesce(data->'updates', '[]'::jsonb)),
        updated_at = now(), updated_by = auth.jwt()->>'email'
    where collection = 'restaurants' and id = p_restaurant
    returning data into r;
  insert into public.activity_log (who, action, collection, title)
    values (auth.jwt()->>'email', 'update', 'restaurants', (r->>'name') || ' · הודעת משגיח');
  if p_general then
    perform public.mashgiach_post_update(p_kind, p_text, p_date,
      jsonb_build_object('name', r->>'name', 'type', 'מסעדה', 'city', r->>'city', 'country', r->>'country', 'restaurantId', p_restaurant),
      p_images);
  end if;
end $$;

-- Removes a general notice the mashgiach posted himself.
create or replace function public.mashgiach_delete_update(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_mashgiach() then raise exception 'אין הרשאת משגיח'; end if;
  delete from public.content
    where collection = 'updates' and id = p_id and data->>'postedBy' = lower(auth.jwt()->>'email');
end $$;

-- Removes one notice from a restaurant page (by its position, newest first).
create or replace function public.mashgiach_delete_restaurant_update(p_restaurant text, p_index int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.mashgiach_owns(p_restaurant) then raise exception 'העסק לא משויך אליך'; end if;
  update public.content set data = data #- array['updates', p_index::text], updated_at = now(), updated_by = auth.jwt()->>'email'
    where collection = 'restaurants' and id = p_restaurant;
end $$;

-- ───────────── Visitor messages ─────────────
drop policy if exists "mashgiach reads his messages" on public.requests;
create policy "mashgiach reads his messages" on public.requests for select to authenticated
  using (kind = 'contact' and public.mashgiach_owns(data->>'restaurantId'));

create or replace function public.mashgiach_reply(p_id uuid, p_reply text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.requests
    set reply = p_reply, replied_at = now(), replied_by = auth.jwt()->>'email',
        status = 'handled', handled_at = now(), handled_by = auth.jwt()->>'email'
    where id = p_id and kind = 'contact' and public.mashgiach_owns(data->>'restaurantId');
  if not found then raise exception 'הפנייה לא נמצאה'; end if;
end $$;

-- ───────────── Pictures for updates ─────────────
drop policy if exists "media mashgiach upload" on storage.objects;
create policy "media mashgiach upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'updates' and public.is_mashgiach());

-- ───────────── Access ─────────────
revoke all on function public.mashgiach_post_update(text, text, date, jsonb, jsonb) from public, anon;
revoke all on function public.mashgiach_post_restaurant_update(text, text, date, boolean, text, jsonb) from public, anon;
revoke all on function public.mashgiach_delete_update(text) from public, anon;
revoke all on function public.mashgiach_delete_restaurant_update(text, int) from public, anon;
revoke all on function public.mashgiach_reply(uuid, text) from public, anon;
grant execute on function public.my_mashgiach() to authenticated;
grant execute on function public.is_mashgiach() to authenticated;
grant execute on function public.mashgiach_restaurants() to authenticated;
grant execute on function public.mashgiach_owns(text) to authenticated;
grant execute on function public.mashgiach_post_update(text, text, date, jsonb, jsonb) to authenticated;
grant execute on function public.mashgiach_post_restaurant_update(text, text, date, boolean, text, jsonb) to authenticated;
grant execute on function public.mashgiach_delete_update(text) to authenticated;
grant execute on function public.mashgiach_delete_restaurant_update(text, int) to authenticated;
grant execute on function public.mashgiach_reply(uuid, text) to authenticated;

-- Visitors can't write a reply into their own message.
drop policy if exists "anyone sends" on public.requests;
create policy "anyone sends" on public.requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null and result_id is null and reply is null and pg_column_size(data) < 20000);
