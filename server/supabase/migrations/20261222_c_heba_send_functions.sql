-- Heba → Omar: kisses, notes and stickers she makes (sticker: text = big line, line2 = small line).
-- Full bodies of every heba_sends function as they run live.
alter table public.heba_sends add column if not exists shape text;
alter table public.heba_sends add column if not exists line2 text not null default '';
alter table public.heba_sends drop constraint if exists heba_sends_kind_check;
alter table public.heba_sends add constraint heba_sends_kind_check check (kind in ('kiss', 'note', 'sticker'));

create or replace function public.heba_send(p_device uuid, p_kind text, p_text text, p_count int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_text text := left(btrim(coalesce(p_text, '')), 500); -- kept as typed ("<3" included); both pages escape it when showing
  v_count int := least(99, greatest(1, coalesce(p_count, 1)));
  v_id bigint;
begin
  if not exists (select 1 from public.devices d where d.id = p_device) then raise exception 'unknown phone' using errcode = '28000'; end if;
  if p_kind not in ('kiss', 'note') then raise exception 'unknown kind' using errcode = '22023'; end if;
  if p_kind = 'note' and v_text = '' then raise exception 'empty note' using errcode = '22023'; end if;
  if (select count(*) from public.heba_sends s where s.device_id = p_device and s.created_at > now() - interval '1 day') >= 300 then
    raise exception 'slow down' using errcode = '22023';
  end if;
  insert into public.heba_sends (device_id, kind, text, count)
  values (p_device, p_kind, case when p_kind = 'note' then v_text else '' end, case when p_kind = 'kiss' then v_count else 1 end)
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end
$$;

create or replace function public.heba_send_sticker(p_device uuid, p_shape text, p_line1 text, p_line2 text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_l1 text := left(btrim(regexp_replace(coalesce(p_line1, ''), '[<>]', '', 'g')), 24);
  v_l2 text := left(btrim(regexp_replace(coalesce(p_line2, ''), '[<>]', '', 'g')), 24);
  v_id bigint;
begin
  if not exists (select 1 from public.devices d where d.id = p_device) then raise exception 'unknown phone' using errcode = '28000'; end if;
  if v_l1 = '' then raise exception 'empty sticker' using errcode = '22023'; end if;
  if p_shape is null or not (p_shape = any (array['star', 'heart', 'drop', 'badge', 'crown', 'bee', 'flower', 'moon', 'sun', 'cloud',
      'bottle', 'cupcake', 'butterfly', 'medal', 'trophy', 'gem', 'rainbow', 'lantern', 'letter', 'strawberry', 'honeypot', 'bunny',
      'potato', 'duck', 'chick'])) then
    raise exception 'unknown shape' using errcode = '22023';
  end if;
  if (select count(*) from public.heba_sends s where s.device_id = p_device and s.created_at > now() - interval '1 day') >= 300 then
    raise exception 'slow down' using errcode = '22023';
  end if;
  insert into public.heba_sends (device_id, kind, text, line2, shape) values (p_device, 'sticker', v_l1, v_l2, p_shape) returning id into v_id;
  return jsonb_build_object('id', v_id);
end
$$;

create or replace function public.heba_sent(p_device uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'text', s.text, 'line2', s.line2, 'shape', s.shape, 'count', s.count, 'at', s.created_at, 'seen', s.seen_at) order by s.created_at desc, s.id desc), '[]'::jsonb)
  from (select * from public.heba_sends where device_id = p_device order by created_at desc, id desc limit 20) s
$$;

create or replace function public.omar_inbox(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_dev uuid := public.omar_device(p_key);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'text', s.text, 'line2', s.line2, 'shape', s.shape, 'count', s.count, 'at', s.created_at, 'seen', s.seen_at) order by s.created_at desc, s.id desc)
    from (select * from public.heba_sends where device_id = v_dev order by created_at desc, id desc limit 60) s), '[]'::jsonb);
end
$$;

create or replace function public.omar_inbox_seen(p_key text) returns int
language plpgsql security definer set search_path = '' as $$
declare v_dev uuid := public.omar_device(p_key); n int;
begin
  update public.heba_sends set seen_at = now() where device_id = v_dev and seen_at is null;
  get diagnostics n = row_count;
  return n;
end
$$;

revoke all on function public.heba_send(uuid, text, text, int), public.heba_send_sticker(uuid, text, text, text), public.heba_sent(uuid),
  public.omar_inbox(text), public.omar_inbox_seen(text) from public, anon, authenticated;
grant execute on function public.heba_send(uuid, text, text, int), public.heba_send_sticker(uuid, text, text, text), public.heba_sent(uuid),
  public.omar_inbox(text), public.omar_inbox_seen(text) to anon;
