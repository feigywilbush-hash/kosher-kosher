-- Kosher Kosher: security hardening. Run after schema.sql and mashgiach.sql. Safe to run again.

-- ───────────── Visitors see content, not who edited it ─────────────
-- updated_by holds staff emails; visitors only need the content itself.
-- Signed-in users keep full read access, which the admin's saves (upsert) need.
revoke select on public.content from anon;
grant select (collection, id, data, sort, updated_at) on public.content to anon;
grant select on public.content to authenticated;

-- ───────────── Mashgiach updates carry his card id, not his email ─────────────
update public.content u
   set data = jsonb_set(u.data, '{postedBy}', to_jsonb(m.id))
  from public.content m
 where u.collection = 'updates' and m.collection = 'mashgichim'
   and u.data ? 'postedBy' and position('@' in u.data->>'postedBy') > 0
   and lower(trim(m.data->>'email')) = lower(u.data->>'postedBy');

create or replace function public.mashgiach_post_update(
  p_kind text, p_text text, p_date date, p_business jsonb, p_images jsonb default '[]'
) returns text
language plpgsql security definer set search_path = public as $$
declare me jsonb := public.my_mashgiach(); new_id text := 'm' || replace(gen_random_uuid()::text, '-', '');
begin
  if me is null then raise exception 'אין הרשאת משגיח'; end if;
  if p_kind not in ('new', 'renewal', 'suspension', 'removal', 'warning') then raise exception 'סוג עדכון לא מוכר'; end if;
  if coalesce(trim(p_text), '') = '' or length(p_text) > 5000 then raise exception 'נוסח העדכון חסר או ארוך מדי'; end if;
  if jsonb_typeof(coalesce(p_images, '[]')) <> 'array' or jsonb_array_length(coalesce(p_images, '[]')) > 10 then raise exception 'יותר מדי תמונות'; end if;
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
      'postedBy', me->>'id'
    )),
    -extract(epoch from now()), auth.jwt()->>'email'
  );
  insert into public.activity_log (who, action, collection, title)
    values (auth.jwt()->>'email', 'create', 'updates', coalesce(p_business->>'name', '') || ' (משגיח)');
  return new_id;
end $$;

create or replace function public.mashgiach_delete_update(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare me jsonb := public.my_mashgiach();
begin
  if me is null then raise exception 'אין הרשאת משגיח'; end if;
  delete from public.content
    where collection = 'updates' and id = p_id and data->>'postedBy' = me->>'id';
end $$;

-- ───────────── What visitors may send ─────────────
drop policy if exists "request size" on public.requests;
drop policy if exists "anyone sends" on public.requests;
create policy "anyone sends" on public.requests for insert to anon, authenticated
  with check (
    status = 'new' and admin_note is null and result_id is null
    and reply is null and replied_at is null and replied_by is null and handled_at is null and handled_by is null
    and pg_column_size(data) < 20000 and pg_column_size(contact) < 2000 and cardinality(files) <= 10
  );

-- ───────────── Files: pictures and PDFs only, 15MB ─────────────
-- Blocks HTML/SVG files, which could run scripts from the storage address.
update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif', 'application/pdf'],
       file_size_limit = 15728640
 where id = 'media';

-- ───────────── Functions: only signed-in users call the mashgiach ones ─────────────
revoke execute on function public.my_mashgiach() from public, anon;
revoke execute on function public.is_mashgiach() from public, anon;
revoke execute on function public.mashgiach_restaurants() from public, anon;
revoke execute on function public.mashgiach_owns(text) from public, anon;
revoke execute on function public.mashgiach_post_update(text, text, date, jsonb, jsonb) from public, anon;
revoke execute on function public.mashgiach_delete_update(text) from public, anon;
grant execute on function public.my_mashgiach() to authenticated;
grant execute on function public.is_mashgiach() to authenticated;
grant execute on function public.mashgiach_restaurants() to authenticated;
grant execute on function public.mashgiach_owns(text) to authenticated;
grant execute on function public.mashgiach_post_update(text, text, date, jsonb, jsonb) to authenticated;
grant execute on function public.mashgiach_delete_update(text) to authenticated;

-- ───────────── General messages from the site's contact form ─────────────
alter table public.requests drop constraint if exists requests_kind_check;
alter table public.requests add constraint requests_kind_check
  check (kind in ('restaurant', 'hotel', 'supermarket', 'product', 'question', 'report', 'contact', 'message'));
