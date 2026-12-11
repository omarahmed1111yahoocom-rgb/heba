// Heba's reminder server: a tiny JSON API for the app + a once-a-minute "tick" that sends due reminders.
import postgres from "npm:postgres@3.4.5";
import {
  addDays, appDay, cleanSettings, DayLog, DEFAULT_SETTINGS, defaultsForTz, eventsForDay, expectedWaterMl, isPrayerPaused,
  messageFor, METHOD_NAMES, pickNick, PRAYERS, PRIORITY, prayerTimes, ReminderEvent, Settings, settingsOf, shouldSkip, urlFor,
  validTz,
} from "./logic.ts";
import { PushSubscriptionJSON, sendPush, Vapid } from "./webpush.ts";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3, idle_timeout: 20 });
const MAX_DEVICES = 40;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

let configCache: Record<string, string> | null = null;
async function config() {
  if (!configCache) {
    const rows = await sql`select key, value from public.config`;
    configCache = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
  return configCache!;
}
async function vapid(): Promise<Vapid> {
  const c = await config();
  return { publicKey: c.vapid_public, privateJwk: JSON.parse(c.vapid_private_jwk), subject: c.vapid_subject };
}

type Device = {
  id: string; subscription: PushSubscriptionJSON | null; tz: string; lat: number; lon: number; place: string;
  method: string; settings: Partial<Settings>; last_tick: Date | null; last_nick: string | null;
};
type LogRow = DayLog & { water_last: string | null; drinks: { at: string; ml: number }[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getDevice(id: unknown): Promise<Device | null> {
  if (typeof id !== "string" || !UUID.test(id)) return null;
  const rows = await sql<Device[]>`select * from public.devices where id = ${id}`;
  return rows[0] ?? null;
}

async function getLog(deviceId: string, day: string): Promise<LogRow> {
  const rows = await sql`select water_ml, water_last, drinks, meals, prayers, meds from public.day_logs where device_id = ${deviceId} and day = ${day}`;
  const r = rows[0];
  return r
    ? {
      water_ml: r.water_ml, water_last: r.water_last ? new Date(r.water_last).toISOString() : null, drinks: r.drinks ?? [],
      meals: r.meals ?? [], prayers: r.prayers ?? {}, meds: r.meds ?? {},
    }
    : { water_ml: 0, water_last: null, drinks: [], meals: [], prayers: {}, meds: {} };
}

async function state(dev: Device) {
  const now = Date.now();
  const today = appDay(now, dev.tz);
  const settings = settingsOf(dev.settings);
  const log = await getLog(dev.id, today);
  const pt = prayerTimes(today, dev.lat, dev.lon, dev.method);
  const tomorrowFajr = prayerTimes(addDays(today, 1), dev.lat, dev.lon, dev.method).Fajr;
  const hist = await sql`
    select day::text as day, water_ml, jsonb_array_length(meals) as meals, (select count(*) from jsonb_object_keys(prayers))::int as prayers
    from public.day_logs where device_id = ${dev.id} and day > ${addDays(today, -14)}::date order by day desc`;
  return {
    today,
    tz: dev.tz,
    place: dev.place,
    lat: dev.lat,
    lon: dev.lon,
    method: dev.method,
    methods: METHOD_NAMES,
    settings,
    subscribed: !!dev.subscription,
    log: { water_ml: log.water_ml, drinks: log.drinks, meals: log.meals, prayers: log.prayers, meds: log.meds },
    waterExpected: expectedWaterMl(today, settings, dev.tz, now),
    prayersPaused: isPrayerPaused(settings, today),
    prayerTimes: Object.fromEntries(PRAYERS.map((p) => [p, new Date(pt[p]).toISOString()])),
    tomorrowFajr: new Date(tomorrowFajr).toISOString(),
    history: hist,
  };
}

async function handleApi(body: Record<string, unknown>) {
  const action = body.action;

  if (typeof body.device !== "string" || !UUID.test(body.device)) return json({ error: "bad device" }, 400);
  const tz = validTz(body.tz) ? body.tz : "Africa/Cairo";

  if (action === "hello") {
    const dev = await getDevice(body.device);
    if (dev) {
      await sql`update public.devices set last_seen = now(), tz = ${tz} where id = ${dev.id}`;
      return json(await state({ ...dev, tz }));
    }
    // Not saved until she actually does something, so link-preview bots don't fill the table.
    const d = defaultsForTz(tz);
    return json(await state({
      id: body.device, subscription: null, tz, lat: d.lat, lon: d.lon, place: d.place, method: d.method,
      settings: DEFAULT_SETTINGS, last_tick: null, last_nick: null,
    }));
  }

  let dev = await getDevice(body.device);
  if (!dev) {
    const [{ n }] = await sql`select count(*)::int as n from public.devices`;
    if (n >= MAX_DEVICES) return json({ error: "full" }, 403);
    const d = defaultsForTz(tz);
    await sql`insert into public.devices (id, tz, lat, lon, place, method, settings, last_seen)
      values (${body.device}, ${tz}, ${d.lat}, ${d.lon}, ${d.place}, ${d.method}, ${sql.json(DEFAULT_SETTINGS)}, now())
      on conflict (id) do nothing`;
    dev = (await getDevice(body.device))!;
  }

  if (action === "subscribe") {
    const sub = body.subscription as PushSubscriptionJSON | null;
    if (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) {
      return json({ error: "bad subscription" }, 400);
    }
    await sql`update public.devices set subscription = ${sql.json(sub)}, last_tick = now() where id = ${dev.id}`;
    return json(await state({ ...dev, subscription: sub }));
  }

  if (action === "log") {
    const day = appDay(Date.now(), dev.tz);
    await sql`insert into public.day_logs (device_id, day) values (${dev.id}, ${day}) on conflict do nothing`;
    const what = body.what;
    if (what === "water") {
      const ml = typeof body.ml === "number" ? Math.round(body.ml) : NaN;
      if (!(ml >= 10 && ml <= 3000)) return json({ error: "bad amount" }, 400);
      await sql`update public.day_logs set water_ml = water_ml + ${ml}, water_last = now(),
        drinks = drinks || ${sql.json([{ at: new Date().toISOString(), ml }])} where device_id = ${dev.id} and day = ${day}`;
    } else if (what === "unwater") {
      await sql`update public.day_logs set water_ml = greatest(0, water_ml - coalesce((drinks -> -1 ->> 'ml')::int, 0)),
        drinks = drinks - (-1) where device_id = ${dev.id} and day = ${day}`;
    } else if (what === "med" && typeof body.name === "string" && settingsOf(dev.settings).meds.some((m) => m.name === body.name)) {
      if (body.done === false) {
        await sql`update public.day_logs set meds = meds - ${body.name} where device_id = ${dev.id} and day = ${day}`;
      } else {
        await sql`update public.day_logs set meds = meds || ${sql.json({ [body.name]: new Date().toISOString() })}
          where device_id = ${dev.id} and day = ${day}`;
      }
    } else if (what === "meal") {
      await sql`update public.day_logs set meals = meals || ${sql.json([new Date().toISOString()])} where device_id = ${dev.id} and day = ${day}`;
    } else if (what === "unmeal") {
      await sql`update public.day_logs set meals = case when jsonb_array_length(meals) > 0 then meals - (jsonb_array_length(meals) - 1) else meals end
        where device_id = ${dev.id} and day = ${day}`;
    } else if (what === "prayer" && typeof body.prayer === "string" && (PRAYERS as readonly string[]).includes(body.prayer)) {
      if (body.done === false) {
        await sql`update public.day_logs set prayers = prayers - ${body.prayer} where device_id = ${dev.id} and day = ${day}`;
      } else {
        await sql`update public.day_logs set prayers = prayers || ${sql.json({ [body.prayer]: new Date().toISOString() })}
          where device_id = ${dev.id} and day = ${day}`;
      }
    } else {
      return json({ error: "bad log" }, 400);
    }
    return json(await state(dev));
  }

  if (action === "settings") {
    const settings = cleanSettings(body.settings, settingsOf(dev.settings));
    let { lat, lon, place, method } = dev;
    if (typeof body.lat === "number" && typeof body.lon === "number" && Math.abs(body.lat) <= 90 && Math.abs(body.lon) <= 180) {
      lat = body.lat;
      lon = body.lon;
    }
    if (typeof body.place === "string" && body.place.length <= 60) place = body.place;
    if (typeof body.method === "string" && METHOD_NAMES.includes(body.method)) method = body.method;
    await sql`update public.devices set settings = ${sql.json(settings)}, lat = ${lat}, lon = ${lon}, place = ${place}, method = ${method}
      where id = ${dev.id}`;
    return json(await state({ ...dev, settings, lat, lon, place, method }));
  }

  if (action === "test") {
    if (!dev.subscription) return json({ error: "not subscribed" }, 400);
    const nick = pickNick(dev.last_nick);
    const r = await deliver(dev, "test", `🐝 Hi ${nick}!`, "This is how your Bumble Bee reminders will look. Love you 💕", "./");
    await sql`update public.devices set last_nick = ${nick} where id = ${dev.id}`;
    return json({ status: r.status });
  }

  return json({ error: "unknown action" }, 400);
}

async function deliver(dev: Device, kind: string, title: string, body: string, url: string) {
  let r: { status: number; text: string };
  try {
    r = await sendPush(dev.subscription!, { title, body, url, tag: kind }, await vapid(), kind === "night" ? 6 * 3600 : 3600);
  } catch (e) {
    r = { status: 0, text: String(e).slice(0, 300) };
  }
  await sql`insert into public.push_log (device_id, kind, title, body, status, info) values (${dev.id}, ${kind}, ${title}, ${body}, ${r.status}, ${r.text || null})`;
  if (r.status === 404 || r.status === 410) {
    await sql`update public.devices set subscription = null where id = ${dev.id}`;
  }
  return r;
}

async function tick() {
  const now = Date.now();
  const devices = await sql<Device[]>`select * from public.devices where subscription is not null`;
  let sent = 0;
  for (const dev of devices) {
    const prev = dev.last_tick ? dev.last_tick.getTime() : now - 60_000;
    const from = Math.max(prev, now - 15 * 60_000); // never flood after downtime
    // claim this window so overlapping ticks can't double-send
    const claimed = dev.last_tick
      ? await sql`update public.devices set last_tick = ${new Date(now)} where id = ${dev.id} and last_tick = ${dev.last_tick} returning id`
      : await sql`update public.devices set last_tick = ${new Date(now)} where id = ${dev.id} and last_tick is null returning id`;
    if (!claimed.length) continue;

    const days = new Set([addDays(appDay(from, dev.tz), -1), appDay(from, dev.tz), appDay(now, dev.tz)]);
    const due: ReminderEvent[] = [];
    for (const day of days) for (const ev of eventsForDay(dev, day)) if (ev.at > from && ev.at <= now) due.push(ev);
    if (!due.length) continue;

    const s = settingsOf(dev.settings);
    let lastNick = dev.last_nick;
    // if several are due at once (e.g. a meal and a water reminder), send only the most important one
    due.sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind]);
    let sentHere = 0;
    for (const ev of due) {
      // one notification at a time is plenty; a second only if it's a different important one (never extra water/check-ins)
      if (sentHere >= 2 || (sentHere === 1 && !["prayer", "med", "meal", "night"].includes(ev.kind))) continue;
      const log = await getLog(dev.id, ev.day);
      if (shouldSkip(ev, log, s, now)) continue;
      const nick = pickNick(lastNick);
      lastNick = nick;
      const [title, body] = messageFor(ev, nick, log, s, expectedWaterMl(ev.day, s, dev.tz, now));
      await deliver(dev, ev.kind === "mednudge" ? "med" : ev.kind, title, body, urlFor(ev));
      sent++;
      sentHere++;
    }
    await sql`update public.devices set last_nick = ${lastNick} where id = ${dev.id}`;
  }
  if (new Date(now).getUTCMinutes() === 7) {
    await sql`delete from public.push_log where at < now() - interval '30 days'`;
    // tidy up visitors who never used the app
    await sql`delete from public.devices d where subscription is null and created_at < now() - interval '3 days'
      and not exists (select 1 from public.day_logs l where l.device_id = d.id)`;
  }
  return json({ ok: true, devices: devices.length, sent });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ ok: true, hello: "Heba's reminder server 💕" });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  try {
    if (body.action === "tick") {
      if (body.secret !== (await config()).cron_secret) return json({ error: "nope" }, 403);
      return await tick();
    }
    return await handleApi(body);
  } catch (e) {
    console.error(e);
    return json({ error: "server error" }, 500);
  }
});
