// Heba's reminder server: a tiny JSON API for the app + a once-a-minute "tick" that sends due reminders.
import postgres from "npm:postgres@3.4.5";
import {
  addDays, appDay, cleanSettings, DayLog, DEFAULT_SETTINGS, defaultsForTz, eventsForDay, expectedWaterMl, isPrayerPaused,
  MEAL_TYPES, MealEntry, messageFor, METHOD_NAMES, MOODS, normalizeMeals, pickNick, PRAYERS, PRIORITY, prayerTimes, ReminderEvent,
  Settings, settingsOf, shouldSkip, STICKER_SHAPES, stickersFor, urlFor, validTz,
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
type LogRow = DayLog & { water_last: string | null; drinks: { at: string; ml: number }[]; mood: { mood: string; at: string } | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getDevice(id: unknown): Promise<Device | null> {
  if (typeof id !== "string" || !UUID.test(id)) return null;
  const rows = await sql<Device[]>`select * from public.devices where id = ${id}`;
  return rows[0] ?? null;
}

async function getLog(deviceId: string, day: string): Promise<LogRow> {
  const rows = await sql`select water_ml, water_last, drinks, meals, prayers, meds, mood from public.day_logs where device_id = ${deviceId} and day = ${day}`;
  const r = rows[0];
  return r
    ? {
      water_ml: r.water_ml, water_last: r.water_last ? new Date(r.water_last).toISOString() : null, drinks: r.drinks ?? [],
      meals: normalizeMeals(r.meals), prayers: r.prayers ?? {}, meds: r.meds ?? {}, mood: r.mood ?? null,
    }
    : { water_ml: 0, water_last: null, drinks: [], meals: [], prayers: {}, meds: {}, mood: null };
}

async function state(dev: Device) {
  const now = Date.now();
  const today = appDay(now, dev.tz);
  const settings = settingsOf(dev.settings);
  const log = await getLog(dev.id, today);
  const pt = prayerTimes(today, dev.lat, dev.lon, dev.method);
  const tomorrowFajr = prayerTimes(addDays(today, 1), dev.lat, dev.lon, dev.method).Fajr;
  const hist = await sql`
    select day::text as day, water_ml, jsonb_array_length(meals) as meals, (select count(*) from jsonb_object_keys(prayers))::int as prayers,
      mood->>'mood' as mood
    from public.day_logs where device_id = ${dev.id} and day > ${addDays(today, -14)}::date order by day desc`;
  const notes = await sql`select id, text, at, read_at from public.love_notes where device_id = ${dev.id} order by at desc limit 40`;
  const note = notes[0];
  const stickers = await sql`select id, kind, shape, line1, line2, source, created_at, seen_at is not null as seen,
      sent_to_omar_at is not null as sent from public.stickers where device_id = ${dev.id} order by created_at desc limit 300`;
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
    log: { water_ml: log.water_ml, drinks: log.drinks, meals: log.meals, prayers: log.prayers, meds: log.meds, mood: log.mood },
    latestNote: note ? { id: Number(note.id), text: note.text, at: new Date(note.at).toISOString(), read: !!note.read_at } : null,
    omarNotes: notes.map((n) => ({ id: Number(n.id), text: n.text, at: new Date(n.at).toISOString() })),
    stickers: stickers.map((x) => ({ ...x, id: Number(x.id), created_at: new Date(x.created_at).toISOString() })),
    omarCanSee: true,
    waterExpected: expectedWaterMl(today, settings, dev.tz, now),
    prayersPaused: isPrayerPaused(settings, today),
    prayerTimes: Object.fromEntries(PRAYERS.map((p) => [p, new Date(pt[p]).toISOString()])),
    tomorrowFajr: new Date(tomorrowFajr).toISOString(),
    history: hist,
  };
}

// ---------- stickers ----------
async function addSticker(devId: string, st: { kind: string; shape: string; line1: string; line2: string }, source = "earned") {
  await sql`insert into public.stickers (device_id, kind, shape, line1, line2, source)
    values (${devId}, ${st.kind}, ${st.shape}, ${st.line1}, ${st.line2}, ${source}) on conflict (device_id, kind) do nothing`;
}

async function awardStickers(dev: Device, day: string) {
  const s = settingsOf(dev.settings);
  const log = await getLog(dev.id, day);
  const rows = await sql`select day::text as day from public.day_logs where device_id = ${dev.id} and day > ${addDays(day, -61)}::date
    and day <= ${day}::date and water_ml >= ${s.waterGoalMl}`;
  const waterDays = new Set(rows.map((r) => r.day as string));
  for (const st of stickersFor(day, s, log, waterDays)) await addSticker(dev.id, st);
}

// ---------- Omar's private page ----------
async function partnerDevice(): Promise<{ dev: Device | null; devices: Record<string, unknown>[] }> {
  const devices = await sql`select d.id, d.created_at, d.last_seen, d.subscription is not null as subscribed, d.tz,
      (select count(*) from public.day_logs l where l.device_id = d.id)::int as days_used
    from public.devices d order by d.last_seen desc nulls last`;
  const chosen = (await config()).partner_device;
  let id = devices.find((d) => d.id === chosen)?.id;
  if (!id) id = (devices.find((d) => d.subscribed) ?? devices[0])?.id;
  return { dev: id ? await getDevice(id) : null, devices: devices.map((d) => ({ ...d, selected: d.id === id })) };
}

async function partnerView() {
  const { dev, devices } = await partnerDevice();
  if (!dev) return json({ devices: [], heba: null, notes: [] });
  const st = await state(dev);
  const s = settingsOf(dev.settings);
  // her break days stay private: when prayer reminders are paused, prayers are simply not shown
  const view: Record<string, unknown> = { ...st, latestNote: undefined };
  if (st.prayersPaused || !s.prayersOn) {
    delete view.prayerTimes;
    view.log = { ...st.log, prayers: undefined };
    view.history = (st.history as Record<string, unknown>[]).map((h) => ({ ...h, prayers: null }));
    view.prayersHidden = true;
  }
  delete view.prayersPaused;
  delete (view.settings as Record<string, unknown>).prayerPauseUntil;
  view.lastSeen = (devices.find((d) => d.selected) as Record<string, unknown>)?.last_seen ?? null;
  delete view.omarNotes;
  // her break days stay private here too
  view.stickers = (st.stickers as Record<string, unknown>[]).filter((x) => !(view.prayersHidden && String(x.kind).startsWith("prayers-"))).slice(0, 60);
  const notes = await sql`select id, text, at, read_at, push_status from public.love_notes where device_id = ${dev.id} order by at desc limit 15`;
  return json({ devices, heba: view, notes });
}

async function handlePartner(body: Record<string, unknown>) {
  const key = (await config()).partner_key;
  if (!key || body.key !== key) return json({ error: "wrong link" }, 403);
  if (body.action === "partnerSelect" && typeof body.id === "string" && UUID.test(body.id)) {
    await sql`insert into public.config (key, value) values ('partner_device', ${body.id}) on conflict (key) do update set value = excluded.value`;
    configCache = null;
    return partnerView();
  }
  if (body.action === "partnerSticker") {
    const clean = (x: unknown) => typeof x === "string" ? x.replace(/[<>]/g, "").trim().slice(0, 24) : "";
    const shape = (STICKER_SHAPES as readonly string[]).includes(body.shape as string) ? body.shape as string : "star";
    const line1 = clean(body.line1), line2 = clean(body.line2);
    if (!line1) return json({ error: "empty sticker" }, 400);
    const { dev } = await partnerDevice();
    if (!dev) return json({ error: "Heba hasn't opened the app yet" }, 404);
    await addSticker(dev.id, { kind: `omar-${Date.now()}`, shape, line1, line2 }, "omar");
    if (dev.subscription) await deliver(dev, "sticker", "💌 Omar sent you a sticker!", `${line1} ${line2}`.trim(), "./?do=stickers");
    return partnerView();
  }
  if (body.action === "partnerNote") {
    const text = typeof body.text === "string" ? body.text.replace(/[<>]/g, "").trim().slice(0, 300) : "";
    if (!text) return json({ error: "empty note" }, 400);
    const { dev } = await partnerDevice();
    if (!dev) return json({ error: "Heba hasn't opened the app yet" }, 404);
    const [row] = await sql`insert into public.love_notes (device_id, text) values (${dev.id}, ${text}) returning id`;
    if (dev.subscription) {
      const r = await deliver(dev, "note", "💌 A note from Omar", text, "./?do=note");
      await sql`update public.love_notes set push_status = ${r.status} where id = ${row.id}`;
    }
    return partnerView();
  }
  return partnerView();
}

async function handleApi(body: Record<string, unknown>) {
  const action = body.action;
  if (typeof action === "string" && action.startsWith("partner")) return handlePartner(body);

  if (typeof body.device !== "string" || !UUID.test(body.device)) return json({ error: "bad device" }, 400);
  const tz = validTz(body.tz) ? body.tz : "Africa/Cairo";

  if (action === "hello") {
    const dev = await getDevice(body.device);
    if (dev) {
      await sql`update public.devices set last_seen = now(), tz = ${tz} where id = ${dev.id}`;
      const [{ n }] = await sql`select count(*)::int as n from public.stickers where device_id = ${dev.id}`;
      if (n === 0) await addSticker(dev.id, { kind: "hello-stickers", shape: "star", line1: "شطورة", line2: "يا هبة" });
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
    await addSticker(dev.id, { kind: "welcome", shape: "heart", line1: "نورتي", line2: "يا هبة" });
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
    } else if (what === "meal" || what === "unmeal") {
      const meals: MealEntry[] = (await getLog(dev.id, day)).meals;
      if (what === "meal") {
        const type = (MEAL_TYPES as readonly string[]).includes(body.type as string) ? body.type as string : "Snack";
        const text = typeof body.text === "string" ? body.text.replace(/[<>]/g, "").trim().slice(0, 80) : "";
        const kept = type === "Snack" ? meals : meals.filter((m) => m.type !== type); // re-logging lunch replaces it
        kept.push({ at: new Date().toISOString(), type, ...(text ? { what: text } : {}) });
        await sql`update public.day_logs set meals = ${sql.json(kept)} where device_id = ${dev.id} and day = ${day}`;
      } else {
        const i = typeof body.index === "number" ? body.index : meals.length - 1;
        if (i >= 0 && i < meals.length) meals.splice(i, 1);
        await sql`update public.day_logs set meals = ${sql.json(meals)} where device_id = ${dev.id} and day = ${day}`;
      }
    } else if (what === "mood") {
      const mood = (MOODS as readonly string[]).includes(body.mood as string) ? { mood: String(body.mood), at: new Date().toISOString() } : null;
      await sql`update public.day_logs set mood = ${mood ? sql.json(mood) : null} where device_id = ${dev.id} and day = ${day}`;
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
    await awardStickers(dev, day);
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

  if (action === "stickersSeen" && Array.isArray(body.ids)) {
    const ids = (body.ids as unknown[]).filter((x) => typeof x === "number").slice(0, 50) as number[];
    if (ids.length) await sql`update public.stickers set seen_at = now() where device_id = ${dev.id} and id in ${sql(ids)} and seen_at is null`;
    return json(await state(dev));
  }

  if (action === "stickerToOmar" && typeof body.id === "number") {
    await sql`update public.stickers set sent_to_omar_at = now() where device_id = ${dev.id} and id = ${body.id}`;
    return json(await state(dev));
  }

  if (action === "noteRead") {
    if (typeof body.id === "number") {
      await sql`update public.love_notes set read_at = now() where id = ${body.id} and device_id = ${dev.id} and read_at is null`;
    }
    return json(await state(dev));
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
    // (the database keeps last_tick at millisecond precision, see migration devices_last_tick_millisecond_precision)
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
