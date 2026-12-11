-- Fix (2026-12-12): reminders were never sent.
-- The once-a-minute tick claims each device with `where last_tick = <value read in JavaScript>`.
-- Postgres stored last_tick with microseconds (set by now() on subscribe), but JavaScript dates only
-- carry milliseconds, so the claim never matched and every tick skipped the device.
-- Keep last_tick at millisecond precision so the comparison always matches.
create or replace function public.devices_ms_last_tick() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.last_tick is not null then
    new.last_tick := date_trunc('milliseconds', new.last_tick);
  end if;
  return new;
end
$$;

drop trigger if exists devices_ms_last_tick on public.devices;
create trigger devices_ms_last_tick
  before insert or update of last_tick on public.devices
  for each row execute function public.devices_ms_last_tick();

update public.devices set last_tick = date_trunc('milliseconds', last_tick) where last_tick is not null;
