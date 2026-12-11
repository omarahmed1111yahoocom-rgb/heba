-- Challenge stickers: catalog + a function that awards whatever she has earned.
create table if not exists public.achievements (
  kind text primary key,
  cat text not null,
  sort int not null,
  shape text not null,
  line1 text not null,
  line2 text not null default '',
  metric text not null,
  target numeric not null
);
alter table public.achievements enable row level security;

create or replace function public.award_achievements(p_device uuid) returns int
language plpgsql
set search_path = ''
as $$
declare
  v_tz text;
  v_goal int;
  m jsonb;
  n int;
begin
  select coalesce(d.tz, 'Africa/Cairo'), coalesce(nullif(d.settings->>'waterGoalMl', '')::int, 2000)
    into v_tz, v_goal from public.devices d where d.id = p_device;
  if not found then return 0; end if;

  with dl as (
    select l.day,
      coalesce(l.water_ml, 0) as water_ml,
      case when jsonb_typeof(l.drinks) = 'array' then l.drinks else '[]'::jsonb end as drinks,
      case when jsonb_typeof(l.meals) = 'array' then l.meals else '[]'::jsonb end as meals,
      case when jsonb_typeof(l.prayers) = 'object' then l.prayers else '{}'::jsonb end as prayers,
      l.mood
    from public.day_logs l where l.device_id = p_device
  ), d as (
    select day, water_ml,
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
    select d.*, (wgoal and all3) as care, (wgoal and all3 and nprayers >= 5) as perfect,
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

insert into public.achievements (kind, cat, sort, shape, line1, line2, metric, target) values
  ('ach-water-days-1', 'water', 0, 'chick', 'أول ٢ لتر!', 'يا كتكوتة', 'water_days', 1),
  ('ach-water-days-3', 'water', 1, 'drop', '٣ أيام مية', 'يا بنوتي', 'water_days', 3),
  ('ach-water-days-7', 'water', 2, 'bottle', 'أسبوع مية', 'يا فراولتي', 'water_days', 7),
  ('ach-water-days-14', 'water', 3, 'cloud', '١٤ يوم مية', 'إنتي جامدة', 'water_days', 14),
  ('ach-water-days-30', 'water', 4, 'rainbow', 'شهر مية!', 'يا بطلة', 'water_days', 30),
  ('ach-water-days-60', 'water', 5, 'gem', '٦٠ يوم مية', 'يا ألماظة', 'water_days', 60),
  ('ach-water-days-100', 'water', 6, 'trophy', '١٠٠ يوم مية', 'أسطورة', 'water_days', 100),
  ('ach-water-streak-3', 'water', 7, 'duck', '٣ ورا بعض', 'يا بطتي', 'water_streak', 3),
  ('ach-water-streak-5', 'water', 8, 'star', '٥ ورا بعض', 'شطورة', 'water_streak', 5),
  ('ach-water-streak-7', 'water', 9, 'bee', 'أسبوع كامل', 'نحلتي', 'water_streak', 7),
  ('ach-water-streak-14', 'water', 10, 'medal', 'أسبوعين!', 'مكملة يا بطلة', 'water_streak', 14),
  ('ach-water-streak-21', 'water', 11, 'gem', '٢١ يوم', 'مفيش زيك', 'water_streak', 21),
  ('ach-water-streak-30', 'water', 12, 'crown', 'شهر ورا بعض', 'ملكة المية', 'water_streak', 30),
  ('ach-water-total-10', 'water', 13, 'bottle', '١٠ لتر', 'يا مزتي', 'water_liters', 10),
  ('ach-water-total-25', 'water', 14, 'drop', '٢٥ لتر', 'بحر يا قمر', 'water_liters', 25),
  ('ach-water-total-50', 'water', 15, 'cloud', '٥٠ لتر', 'سحابة حلوة', 'water_liters', 50),
  ('ach-water-total-100', 'water', 16, 'rainbow', '١٠٠ لتر!', 'قوس قزح', 'water_liters', 100),
  ('ach-water-total-250', 'water', 17, 'sun', '٢٥٠ لتر', 'نهر النيل', 'water_liters', 250),
  ('ach-water-total-500', 'water', 18, 'trophy', '٥٠٠ لتر', 'محيط يا بطاطتي', 'water_liters', 500),
  ('ach-water-early-3', 'water', 19, 'sun', 'صباح المية', '٣ أيام بدري', 'early_days', 3),
  ('ach-water-early-10', 'water', 20, 'bunny', 'أرنوبة بدري', '١٠ أيام', 'early_days', 10),
  ('ach-water-sips-8', 'water', 21, 'drop', '٨ شربات', 'في يوم واحد', 'max_drinks', 8),
  ('ach-water-bottles-4', 'water', 22, 'bottle', '٤ إزايز', 'يا جامدة', 'max_bottles', 4),
  ('ach-meals-days-1', 'meals', 23, 'strawberry', '٣ وجبات', 'بالهنا يا فراولتي', 'meal_days', 1),
  ('ach-meals-days-3', 'meals', 24, 'cupcake', '٣ أيام أكل', 'بالشفا', 'meal_days', 3),
  ('ach-meals-days-7', 'meals', 25, 'heart', 'أسبوع أكل', 'حلو كده', 'meal_days', 7),
  ('ach-meals-days-14', 'meals', 26, 'cupcake', '١٤ يوم أكل', 'صحتك بالدنيا', 'meal_days', 14),
  ('ach-meals-days-30', 'meals', 27, 'crown', 'شهر أكل!', 'ملكة الأكل', 'meal_days', 30),
  ('ach-meals-streak-3', 'meals', 28, 'strawberry', '٣ ورا بعض', 'أكلتي كويس', 'meal_streak', 3),
  ('ach-meals-streak-7', 'meals', 29, 'medal', 'أسبوع شبعانة', 'برافو عليكي', 'meal_streak', 7),
  ('ach-meals-breakfast-5', 'meals', 30, 'sun', 'فطار ٥ أيام', 'صباح الفل', 'breakfast_days', 5),
  ('ach-meals-breakfast-15', 'meals', 31, 'chick', 'ملكة الفطار', 'يا كتكوتة', 'breakfast_days', 15),
  ('ach-meals-told-10', 'meals', 32, 'letter', '١٠ وجبات', 'حكيتيلي أكلك', 'described', 10),
  ('ach-meals-told-50', 'meals', 33, 'letter', '٥٠ حكاية أكل', 'بحب أعرف', 'described', 50),
  ('ach-meals-total-25', 'meals', 34, 'cupcake', '٢٥ وجبة', 'بالهنا', 'meals_total', 25),
  ('ach-meals-total-100', 'meals', 35, 'honeypot', '١٠٠ وجبة', 'يا عسل', 'meals_total', 100),
  ('ach-meals-total-300', 'meals', 36, 'trophy', '٣٠٠ وجبة', 'بطلة الأكل', 'meals_total', 300),
  ('prayers-ach-days-1', 'prayers', 37, 'moon', '٥ صلوات', 'تقبل الله', 'prayer_days', 1),
  ('prayers-ach-days-3', 'prayers', 38, 'badge', '٣ أيام صلاة', 'ربنا يتقبل', 'prayer_days', 3),
  ('prayers-ach-days-7', 'prayers', 39, 'moon', 'أسبوع صلاة', 'يا رب دايماً', 'prayer_days', 7),
  ('prayers-ach-days-15', 'prayers', 40, 'lantern', '١٥ يوم صلاة', 'نوّرتي', 'prayer_days', 15),
  ('prayers-ach-days-30', 'prayers', 41, 'star', 'شهر صلاة', 'ربنا يثبتك', 'prayer_days', 30),
  ('prayers-ach-days-60', 'prayers', 42, 'crown', '٦٠ يوم صلاة', 'الله يباركلك', 'prayer_days', 60),
  ('prayers-ach-fajr-3', 'prayers', 43, 'sun', 'الفجر ٣ مرات', 'صباح النور', 'fajr_days', 3),
  ('prayers-ach-fajr-10', 'prayers', 44, 'moon', 'الفجر ١٠ مرات', 'بطلة الفجر', 'fajr_days', 10),
  ('prayers-ach-fajr-30', 'prayers', 45, 'lantern', 'شهر فجر', 'ربنا يحفظك', 'fajr_days', 30),
  ('prayers-ach-total-50', 'prayers', 46, 'badge', '٥٠ صلاة', 'تقبل الله', 'prayers_total', 50),
  ('prayers-ach-total-150', 'prayers', 47, 'star', '١٥٠ صلاة', 'ما شاء الله', 'prayers_total', 150),
  ('prayers-ach-total-500', 'prayers', 48, 'trophy', '٥٠٠ صلاة', 'ما شاء الله', 'prayers_total', 500),
  ('ach-mood-days-1', 'mood', 49, 'cloud', 'حكيتيلي', 'إحساسك يهمني', 'mood_days', 1),
  ('ach-mood-days-7', 'mood', 50, 'butterfly', '٧ أيام', 'قلبك يهمني', 'mood_days', 7),
  ('ach-mood-days-30', 'mood', 51, 'heart', 'شهر مشاعر', 'أنا جنبك', 'mood_days', 30),
  ('ach-mood-streak-7', 'mood', 52, 'rainbow', '٧ ورا بعض', 'أنا معاكي', 'mood_streak', 7),
  ('ach-care-days-1', 'care', 53, 'flower', 'يوم حلو', 'اهتميتي بنفسك', 'selfcare_days', 1),
  ('ach-care-days-5', 'care', 54, 'butterfly', '٥ أيام حلوة', 'يا قمري', 'selfcare_days', 5),
  ('ach-care-days-15', 'care', 55, 'flower', '١٥ يوم حلو', 'فخور بيكي', 'selfcare_days', 15),
  ('ach-perfect-days-1', 'care', 56, 'honeypot', 'يوم كامل!', 'يا عسل', 'perfect_days', 1),
  ('ach-perfect-days-3', 'care', 57, 'crown', '٣ أيام كاملة', 'يا ملكة', 'perfect_days', 3),
  ('ach-perfect-days-7', 'care', 58, 'trophy', '٧ أيام كاملة', 'مفيش زيك', 'perfect_days', 7),
  ('ach-perfect-days-14', 'care', 59, 'gem', '١٤ يوم كامل', 'ألماظة', 'perfect_days', 14),
  ('ach-perfect-days-30', 'care', 60, 'rainbow', 'شهر كامل!!', 'أسطورة', 'perfect_days', 30),
  ('ach-perfect-streak-7', 'care', 61, 'crown', 'أسبوع مثالي', 'ملكة الملكات', 'perfect_streak', 7),
  ('ach-days-3', 'together', 62, 'potato', '٣ أيام سوا', 'يا بطاطتي', 'used_days', 3),
  ('ach-days-7', 'together', 63, 'chick', 'أسبوع سوا', 'يا كتكوتة', 'used_days', 7),
  ('ach-days-14', 'together', 64, 'duck', 'أسبوعين سوا', 'يا بطتي', 'used_days', 14),
  ('ach-days-30', 'together', 65, 'bunny', 'شهر سوا', 'يا أرنوبة', 'used_days', 30),
  ('ach-days-60', 'together', 66, 'strawberry', '٦٠ يوم سوا', 'يا فراولتي', 'used_days', 60),
  ('ach-days-100', 'together', 67, 'honeypot', '١٠٠ يوم سوا', 'يا عسل', 'used_days', 100),
  ('ach-days-200', 'together', 68, 'flower', '٢٠٠ يوم سوا', 'يا وردتي', 'used_days', 200),
  ('ach-days-365', 'together', 69, 'crown', 'سنة سوا!', 'بحبك', 'used_days', 365)
on conflict (kind) do update set cat = excluded.cat, sort = excluded.sort, shape = excluded.shape,
  metric = excluded.metric, target = excluded.target;  -- never overwrite words Omar rewrote
