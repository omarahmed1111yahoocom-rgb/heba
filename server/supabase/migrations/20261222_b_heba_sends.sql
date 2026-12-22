-- Heba → Omar: kisses and notes (she sends from her app, he reads them on his page).
-- Applied as two migrations: heba_sends_kisses_and_notes + heba_sends_keep_text_and_order.
create table if not exists public.heba_sends (
  id bigserial primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  kind text not null check (kind in ('kiss', 'note')),
  text text not null default '',
  count int not null default 1,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
alter table public.heba_sends enable row level security;
create index if not exists heba_sends_device_created on public.heba_sends (device_id, created_at desc);
-- functions: heba_send(device, kind, text, count), heba_sent(device), omar_inbox(key), omar_inbox_seen(key)
-- (see the live database for their bodies; all key- or device-checked, visitors can call only these four)
