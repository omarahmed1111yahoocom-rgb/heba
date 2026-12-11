-- Challenge stickers, part 3: award them automatically whenever she logs something.
-- Never lets a problem here stop her log from saving.
create or replace function public.day_logs_award() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  begin
    perform public.award_achievements(new.device_id);
  exception when others then
    raise warning 'award_achievements failed for %: %', new.device_id, sqlerrm;
  end;
  return null;
end
$$;
revoke all on function public.day_logs_award() from public, anon, authenticated;

drop trigger if exists day_logs_award on public.day_logs;
create trigger day_logs_award after insert or update on public.day_logs
  for each row execute function public.day_logs_award();
