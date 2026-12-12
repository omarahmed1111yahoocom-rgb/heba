-- Love coupons: Omar writes them, a challenge (or Omar's gift) unlocks them, Heba uses them, Omar marks them done.
create table if not exists public.coupons (
  id bigserial primary key,
  sort int not null default 0,
  emoji text not null default '🎟️',
  title text not null,
  details text not null default '',
  unlock_kind text,               -- a challenge kind; null = only when Omar gives it
  gifted_at timestamptz,          -- Omar gave it without a challenge
  requested_at timestamptz,       -- Heba used it
  done_at timestamptz,            -- Omar made it happen
  created_at timestamptz not null default now()
);
alter table public.coupons enable row level security;

insert into public.coupons (sort, emoji, title, details, unlock_kind)
select * from (values
  (1, '📞', 'A long call', 'You pick the time, and I''m all yours for as long as you want', 'ach-water-streak-3'),
  (2, '🍫', 'Your favorite chocolate or dessert', 'Delivered to you, you choose what', 'ach-meals-days-3'),
  (3, '❓', 'Ask me anything', 'Any question, and I have to answer honestly 😄', 'ach-mood-days-7'),
  (4, '🎬', 'Movie night', 'You pick the movie and we watch it at the same time', 'ach-water-days-7'),
  (5, '🎮', 'Game night', 'An online game, a quiz, or truth-or-dare (the cute version)', 'ach-care-days-5'),
  (6, '🎥', 'A video call date', 'We eat the same dinner together on video', 'ach-meals-streak-7'),
  (7, '📝', '10 things I love about you', 'Written by me, just for you', 'ach-water-streak-7'),
  (8, '🍦', 'An ice cream walk', 'When we meet: ice cream and a long walk', 'ach-water-streak-14'),
  (9, '🎁', 'A small surprise gift', 'I choose it, and you''re going to love it', 'ach-care-days-15'),
  (10, '📚', 'A book or anything you''ve been wanting', 'Up to a budget I set 😄', 'ach-water-days-30'),
  (11, '🍽️', 'Dinner wherever you want', 'When we meet, you choose the place', 'ach-meals-days-30'),
  (12, '🎡', 'A day out you plan completely', 'When we meet, you''re the boss of the whole day', 'ach-water-streak-30'),
  (13, '🎂', 'A wish coupon', 'Ask for anything reasonable and I''ll make it happen', 'ach-water-days-60')
) v(sort, emoji, title, details, unlock_kind)
where not exists (select 1 from public.coupons);

-- one row per coupon with its state for Heba's device
create or replace function public.coupon_list(p_device uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'emoji', c.emoji, 'title', c.title, 'details', c.details, 'unlock', c.unlock_kind,
    'earned', least(s.created_at, c.gifted_at), 'gift', c.gifted_at is not null and s.created_at is null,
    'requested', c.requested_at, 'done', c.done_at) order by c.sort, c.id), '[]'::jsonb)
  from public.coupons c
  left join public.stickers s on s.device_id = p_device and s.kind = c.unlock_kind
$$;

create or replace function public.heba_coupons(p_device uuid) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.devices d where d.id = p_device) then return null; end if;
  return public.coupon_list(p_device);
end
$$;

create or replace function public.heba_use_coupon(p_device uuid, p_id bigint) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.devices d where d.id = p_device) then raise exception 'unknown phone' using errcode = '28000'; end if;
  update public.coupons c set requested_at = now()
  where c.id = p_id and c.requested_at is null
    and (c.gifted_at is not null or exists (select 1 from public.stickers s where s.device_id = p_device and s.kind = c.unlock_kind));
  if not found then raise exception 'not available' using errcode = '22023'; end if;
  return public.coupon_list(p_device);
end
$$;

create or replace function public.omar_coupons(p_key text) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_dev uuid := public.omar_device(p_key);
begin
  return public.coupon_list(v_dev);
end
$$;

-- add (p_id null) or edit a coupon; p_unlock null = only as a gift. Prayer challenges can't unlock coupons.
create or replace function public.omar_coupon_save(p_key text, p_id bigint, p_emoji text, p_title text, p_details text, p_unlock text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dev uuid := public.omar_device(p_key);
  v_title text := left(btrim(regexp_replace(coalesce(p_title, ''), '[<>]', '', 'g')), 60);
  v_details text := left(btrim(regexp_replace(coalesce(p_details, ''), '[<>]', '', 'g')), 160);
  v_emoji text := left(btrim(regexp_replace(coalesce(nullif(btrim(p_emoji), ''), '🎟️'), '[<>]', '', 'g')), 8);
  v_unlock text := nullif(btrim(coalesce(p_unlock, '')), '');
begin
  if v_title = '' then raise exception 'empty coupon' using errcode = '22023'; end if;
  if v_unlock is not null and (v_unlock like 'prayers-%' or not exists (select 1 from public.achievements a where a.kind = v_unlock)) then
    raise exception 'no such challenge' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.coupons (sort, emoji, title, details, unlock_kind)
    values ((select coalesce(max(sort), 0) + 1 from public.coupons), v_emoji, v_title, v_details, v_unlock);
  else
    update public.coupons set emoji = v_emoji, title = v_title, details = v_details, unlock_kind = v_unlock where id = p_id;
    if not found then raise exception 'no such coupon' using errcode = '22023'; end if;
  end if;
  return public.coupon_list(v_dev);
end
$$;

create or replace function public.omar_coupon_delete(p_key text, p_id bigint) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_dev uuid := public.omar_device(p_key);
begin
  delete from public.coupons where id = p_id;
  return public.coupon_list(v_dev);
end
$$;

-- give it to her now (no challenge needed)
create or replace function public.omar_coupon_gift(p_key text, p_id bigint) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_dev uuid := public.omar_device(p_key);
begin
  update public.coupons set gifted_at = coalesce(gifted_at, now()) where id = p_id;
  return public.coupon_list(v_dev);
end
$$;

-- he made it happen ✅ (or p_again: give it back to her so she can use it again)
create or replace function public.omar_coupon_done(p_key text, p_id bigint, p_again boolean default false) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_dev uuid := public.omar_device(p_key);
begin
  if p_again then update public.coupons set requested_at = null, done_at = null where id = p_id;
  else update public.coupons set done_at = now() where id = p_id and requested_at is not null;
  end if;
  return public.coupon_list(v_dev);
end
$$;

revoke all on function public.coupon_list(uuid) from public, anon, authenticated;
revoke all on function public.heba_coupons(uuid) from public, anon, authenticated;
revoke all on function public.heba_use_coupon(uuid, bigint) from public, anon, authenticated;
revoke all on function public.omar_coupons(text) from public, anon, authenticated;
revoke all on function public.omar_coupon_save(text, bigint, text, text, text, text) from public, anon, authenticated;
revoke all on function public.omar_coupon_delete(text, bigint) from public, anon, authenticated;
revoke all on function public.omar_coupon_gift(text, bigint) from public, anon, authenticated;
revoke all on function public.omar_coupon_done(text, bigint, boolean) from public, anon, authenticated;
grant execute on function public.heba_coupons(uuid) to anon;
grant execute on function public.heba_use_coupon(uuid, bigint) to anon;
grant execute on function public.omar_coupons(text) to anon;
grant execute on function public.omar_coupon_save(text, bigint, text, text, text, text) to anon;
grant execute on function public.omar_coupon_delete(text, bigint) to anon;
grant execute on function public.omar_coupon_gift(text, bigint) to anon;
grant execute on function public.omar_coupon_done(text, bigint, boolean) to anon;
