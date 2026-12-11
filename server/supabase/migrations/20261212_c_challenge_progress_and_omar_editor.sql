-- Challenge stickers, part 2: break days, progress for her app, and Omar's editor.

-- A day logged while her prayer reminders are paused (or switched off) can still be a perfect day.
alter table public.day_logs add column if not exists prayers_excused boolean not null default false;

create or replace function public.day_logs_mark_excused() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  begin
    -- only today's row is ever written by the app, so the current setting tells us about this day
    select new.day >= ((now() - interval '3 hours') at time zone d.tz)::date - 1
        and (coalesce(d.settings->>'prayersOn', 'true') = 'false'
          or coalesce(d.settings->>'prayerPauseUntil', '') >= new.day::text)
      into new.prayers_excused
      from public.devices d where d.id = new.device_id;
  exception when others then
    null;
  end;
  new.prayers_excused := coalesce(new.prayers_excused, false);
  return new;
end
$$;

drop trigger if exists day_logs_mark_excused on public.day_logs;
create trigger day_logs_mark_excused before insert or update on public.day_logs
  for each row execute function public.day_logs_mark_excused();

-- Everything the challenges count, in one place.
create or replace function public.achievement_metrics(p_device uuid) returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_tz text;
  v_goal int;
  m jsonb;
begin
  select coalesce(d.tz, 'Africa/Cairo'), coalesce(nullif(d.settings->>'waterGoalMl', '')::int, 2000)
    into v_tz, v_goal from public.devices d where d.id = p_device;
  if not found then return null; end if;

  with dl as (
    select l.day,
      coalesce(l.water_ml, 0) as water_ml,
      case when jsonb_typeof(l.drinks) = 'array' then l.drinks else '[]'::jsonb end as drinks,
      case when jsonb_typeof(l.meals) = 'array' then l.meals else '[]'::jsonb end as meals,
      case when jsonb_typeof(l.prayers) = 'object' then l.prayers else '{}'::jsonb end as prayers,
      l.mood,
      l.prayers_excused
    from public.day_logs l where l.device_id = p_device
  ), d as (
    select day, water_ml, prayers_excused,
      water_ml >= v_goal as wgoal,
      (select count(distinct x->>'type') from jsonb_array_elements(meals) x
        where jsonb_typeof(x) = 'object' and x->>'type' in ('Breakfast', 'Lunch', 'Dinner')) = 3 as all3,
      exists (select 1 from jsonb_array_elements(meals) x where jsonb_typeof(x) = 'object' and x->>'type' = 'Breakfast') as breakfast,
      (select count(*) from jsonb_array_elements(meals) x where jsonb_typeof(x) = 'object' and coalesce(x->>'what', '') <> '') as described,
      jsonb_array_length(meals) as nmeals,
      (select count(*) from jsonb_object_keys(prayers)) as nprayers,
      prayers ? 'Fajr' as fajr,
      mood is not null and jsonb_typeof(mood) = 'object' as mooded,
      jsonb_array_length(drinks) as ndrinks,
      (select count(*) from jsonb_array_elements(drinks) x where jsonb_typeof(x) = 'object' and coalesce((x->>'ml')::numeric, 0) >= 500) as nbottles,
      exists (select 1 from jsonb_array_elements(drinks) x where jsonb_typeof(x) = 'object' and x ? 'at'
        and extract(hour from ((x->>'at')::timestamptz at time zone v_tz)) < 10) as early
    from dl
  ), s as (
    select d.*, (wgoal and all3) as care, (wgoal and all3 and (nprayers >= 5 or prayers_excused)) as perfect,
      (water_ml > 0 or nmeals > 0 or nprayers > 0 or mooded) as used
    from d
  ), runs as (
    select 'water' as k, day - (row_number() over (order by day))::int as grp from s where wgoal
    union all select 'meals', day - (row_number() over (order by day))::int from s where all3
    union all select 'mood', day - (row_number() over (order by day))::int from s where mooded
    union all select 'perfect', day - (row_number() over (order by day))::int from s where perfect
  ), best as (
    select k, max(c) as c from (select k, grp, count(*) as c from runs group by k, grp) x group by k
  )
  select jsonb_build_object(
    'water_days', (select count(*) from s where wgoal),
    'water_streak', coalesce((select c from best where k = 'water'), 0),
    'water_liters', (select floor(coalesce(sum(water_ml), 0) / 1000.0) from s),
    'early_days', (select count(*) from s where early),
    'max_drinks', (select coalesce(max(ndrinks), 0) from s),
    'max_bottles', (select coalesce(max(nbottles), 0) from s),
    'meal_days', (select count(*) from s where all3),
    'meal_streak', coalesce((select c from best where k = 'meals'), 0),
    'breakfast_days', (select count(*) from s where breakfast),
    'described', (select coalesce(sum(described), 0) from s),
    'meals_total', (select coalesce(sum(nmeals), 0) from s),
    'prayer_days', (select count(*) from s where nprayers >= 5),
    'fajr_days', (select count(*) from s where fajr),
    'prayers_total', (select coalesce(sum(nprayers), 0) from s),
    'mood_days', (select count(*) from s where mooded),
    'mood_streak', coalesce((select c from best where k = 'mood'), 0),
    'selfcare_days', (select count(*) from s where care),
    'perfect_days', (select count(*) from s where perfect),
    'perfect_streak', coalesce((select c from best where k = 'perfect'), 0),
    'used_days', (select count(*) from s where used)
  ) into m;
  return m;
end
$$;

create or replace function public.award_achievements(p_device uuid) returns int
language plpgsql
set search_path = ''
as $$
declare
  m jsonb;
  n int;
begin
  m := public.achievement_metrics(p_device);
  if m is null then return 0; end if;
  insert into public.stickers (device_id, kind, shape, line1, line2, source)
  select p_device, a.kind, a.shape, a.line1, a.line2, 'earned'
  from public.achievements a
  where coalesce((m->>a.metric)::numeric, 0) >= a.target
  order by a.sort
  on conflict (device_id, kind) do nothing;
  get diagnostics n = row_count;
  return n;
end
$$;

-- Her phone: how far along each challenge is (the device id is how the app already identifies itself).
create or replace function public.heba_progress(p_device uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.achievement_metrics(p_device)
$$;

-- Omar's page: which device is Heba's (same choice the server makes).
create or replace function public.omar_device(p_key text) returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_dev uuid;
begin
  select c.value into v_key from public.config c where c.key = 'partner_key';
  if v_key is null or v_key = '' or p_key is null or p_key <> v_key then
    raise exception 'wrong link' using errcode = '28000';
  end if;
  select d.id into v_dev from public.devices d
    where d.id::text = (select c.value from public.config c where c.key = 'partner_device');
  if v_dev is null then
    select d.id into v_dev from public.devices d
      order by (d.subscription is not null) desc, d.last_seen desc nulls last limit 1;
  end if;
  return v_dev;
end
$$;

create or replace function public.omar_challenges(p_key text) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_dev uuid := public.omar_device(p_key);
  v_hide boolean := false;
  m jsonb;
begin
  if v_dev is not null then
    -- her break days stay private: while prayer reminders are paused or off, prayer challenges are not shown
    select coalesce(d.settings->>'prayersOn', 'true') = 'false'
        or coalesce(d.settings->>'prayerPauseUntil', '') >= ((now() - interval '3 hours') at time zone d.tz)::date::text
      into v_hide from public.devices d where d.id = v_dev;
    m := public.achievement_metrics(v_dev);
    if v_hide then m := m - 'prayer_days' - 'fajr_days' - 'prayers_total'; end if;
  end if;
  return jsonb_build_object(
    'prayersHidden', coalesce(v_hide, false),
    'progress', m,
    'challenges', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', a.kind, 'cat', a.cat, 'shape', a.shape, 'line1', a.line1, 'line2', a.line2,
          'metric', a.metric, 'target', a.target, 'earned', s.created_at) order by a.sort), '[]'::jsonb)
      from public.achievements a
      left join public.stickers s on s.device_id = v_dev and s.kind = a.kind
      where not (coalesce(v_hide, false) and a.kind like 'prayers-%')
    )
  );
end
$$;

-- Omar rewrites the words on a challenge sticker; if she already has it, her copy changes too.
create or replace function public.omar_set_challenge(p_key text, p_kind text, p_line1 text, p_line2 text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dev uuid := public.omar_device(p_key);
  v_l1 text := left(btrim(regexp_replace(coalesce(p_line1, ''), '[<>]', '', 'g')), 24);
  v_l2 text := left(btrim(regexp_replace(coalesce(p_line2, ''), '[<>]', '', 'g')), 24);
begin
  if v_l1 = '' then raise exception 'empty sticker' using errcode = '22023'; end if;
  update public.achievements set line1 = v_l1, line2 = v_l2 where kind = p_kind;
  if not found then raise exception 'no such challenge' using errcode = '22023'; end if;
  if v_dev is not null then
    update public.stickers set line1 = v_l1, line2 = v_l2 where device_id = v_dev and kind = p_kind and source = 'earned';
  end if;
  return jsonb_build_object('kind', p_kind, 'line1', v_l1, 'line2', v_l2);
end
$$;

-- Omar's sticker maker: the server sends the sticker (and the notification), then this gives it any of the 25 shapes.
create or replace function public.omar_sticker_shape(p_key text, p_id bigint, p_shape text) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dev uuid := public.omar_device(p_key);
begin
  if p_shape is null or not (p_shape = any (array['star', 'heart', 'drop', 'badge', 'crown', 'bee', 'flower', 'moon', 'sun', 'cloud',
      'bottle', 'cupcake', 'butterfly', 'medal', 'trophy', 'gem', 'rainbow', 'lantern', 'letter', 'strawberry', 'honeypot', 'bunny',
      'potato', 'duck', 'chick'])) then
    raise exception 'unknown shape' using errcode = '22023';
  end if;
  update public.stickers set shape = p_shape where id = p_id and device_id = v_dev and source = 'omar';
  return found;
end
$$;

-- Only these three are reachable from the web pages; everything else stays server-only.
revoke all on function public.day_logs_mark_excused() from public, anon, authenticated;
revoke all on function public.achievement_metrics(uuid) from public, anon, authenticated;
revoke all on function public.award_achievements(uuid) from public, anon, authenticated;
revoke all on function public.omar_device(text) from public, anon, authenticated;
revoke all on function public.heba_progress(uuid) from public, anon, authenticated;
revoke all on function public.omar_challenges(text) from public, anon, authenticated;
revoke all on function public.omar_set_challenge(text, text, text, text) from public, anon, authenticated;
revoke all on function public.omar_sticker_shape(text, bigint, text) from public, anon, authenticated;
grant execute on function public.heba_progress(uuid) to anon;
grant execute on function public.omar_challenges(text) to anon;
grant execute on function public.omar_set_challenge(text, text, text, text) to anon;
grant execute on function public.omar_sticker_shape(text, bigint, text) to anon;
