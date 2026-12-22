-- Omar can set her daily water goal from his page (she can still change it in her Settings).
create or replace function public.omar_set_water_goal(p_key text, p_ml int) returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dev uuid := public.omar_device(p_key);
  v_ml int := least(5000, greatest(500, round(coalesce(p_ml, 2000) / 50.0)::int * 50));
begin
  if v_dev is null then raise exception 'no phone yet' using errcode = '22023'; end if;
  update public.devices set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{waterGoalMl}', to_jsonb(v_ml)) where id = v_dev;
  return v_ml;
end
$$;
revoke all on function public.omar_set_water_goal(text, int) from public, anon, authenticated;
grant execute on function public.omar_set_water_goal(text, int) to anon;

-- the goal is now 1.25 L, so the "first goal" sticker can't say "first 2 litres"
update public.achievements set line1 = 'أول هدف مية!' where kind = 'ach-water-days-1' and line1 = 'أول ٢ لتر!';

-- Omar's call (Dec 22): her daily water goal goes from 2 L to 1.25 L
update public.devices set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{waterGoalMl}', '1250'::jsonb)
where id = 'e2fc23b6-26cb-4796-b37c-f3950e81cc7b';
