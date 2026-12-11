// Pure logic: time zones, prayer times, the daily reminder schedule and the cute messages.
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "npm:adhan@4.4.3";

export const NICKNAMES = ["honey pie", "sweetie", "bobo", "banoty", "my daughter", "bunny", "ktkota", "batbota"];
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = typeof PRAYERS[number];

export type Settings = {
  waterOn: boolean;
  waterGoal: number;
  waterEvery: number; // minutes
  wake: string; // "HH:MM"
  sleep: string; // "HH:MM"
  mealsOn: boolean;
  meals: string[]; // "HH:MM"
  prayersOn: boolean;
  fajrOn: boolean;
  prayerNudge: boolean;
  nightOn: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  waterOn: true,
  waterGoal: 8,
  waterEvery: 120,
  wake: "09:00",
  sleep: "23:30",
  mealsOn: true,
  meals: ["11:00", "16:00", "21:00"],
  prayersOn: true,
  fajrOn: true,
  prayerNudge: true,
  nightOn: true,
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cleanSettings(input: unknown, base: Settings): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS, ...base };
  if (!input || typeof input !== "object") return s;
  const i = input as Record<string, unknown>;
  for (const k of ["waterOn", "mealsOn", "prayersOn", "fajrOn", "prayerNudge", "nightOn"] as const) {
    if (typeof i[k] === "boolean") s[k] = i[k] as boolean;
  }
  if (typeof i.waterGoal === "number") s.waterGoal = Math.min(20, Math.max(1, Math.round(i.waterGoal)));
  if (typeof i.waterEvery === "number") s.waterEvery = Math.min(360, Math.max(30, Math.round(i.waterEvery)));
  for (const k of ["wake", "sleep"] as const) if (typeof i[k] === "string" && HHMM.test(i[k] as string)) s[k] = i[k] as string;
  if (Array.isArray(i.meals)) {
    s.meals = (i.meals as unknown[]).filter((x) => typeof x === "string" && HHMM.test(x as string)).slice(0, 5) as string[];
  }
  return s;
}

// ---------- time zone helpers ----------
const pad = (n: number) => String(n).padStart(2, "0");
const fmtCache = new Map<string, Intl.DateTimeFormat>();

function partsInTz(ms: number, tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, s: +p.second };
}

export function validTz(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function localDateStr(ms: number, tz: string): string {
  const p = partsInTz(ms, tz);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

function tzOffsetMs(ms: number, tz: string): number {
  const p = partsInTz(ms, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000;
}

/** Local wall-clock time on a local date -> UTC milliseconds. */
export function zonedToUtc(dateStr: string, hhmm: string, tz: string, addMin = 0): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm + addMin);
  const off = tzOffsetMs(guess, tz);
  let t = guess - off;
  const off2 = tzOffsetMs(t, tz);
  if (off2 !== off) t = guess - off2;
  return t;
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** The app's "day" starts at 3 AM, so a late Isha or a midnight snack counts for the evening before. */
export const DAY_START_HOURS = 3;
export function appDay(ms: number, tz: string): string {
  return localDateStr(ms - DAY_START_HOURS * 3600_000, tz);
}

// ---------- prayer times ----------
const METHODS: Record<string, () => ReturnType<typeof CalculationMethod.Egyptian>> = {
  Egyptian: () => CalculationMethod.Egyptian(),
  MuslimWorldLeague: () => CalculationMethod.MuslimWorldLeague(),
  UmmAlQura: () => CalculationMethod.UmmAlQura(),
  Dubai: () => CalculationMethod.Dubai(),
  Kuwait: () => CalculationMethod.Kuwait(),
  Qatar: () => CalculationMethod.Qatar(),
  Karachi: () => CalculationMethod.Karachi(),
  Turkey: () => CalculationMethod.Turkey(),
  NorthAmerica: () => CalculationMethod.NorthAmerica(),
  MoonsightingCommittee: () => CalculationMethod.MoonsightingCommittee(),
  Singapore: () => CalculationMethod.Singapore(),
};
export const METHOD_NAMES = Object.keys(METHODS);

export function prayerTimes(dateStr: string, lat: number, lon: number, method: string): Record<PrayerName, number> {
  const [y, m, d] = dateStr.split("-").map(Number);
  const params = (METHODS[method] ?? METHODS.Egyptian)();
  params.madhab = Madhab.Shafi;
  // adhan reads the calendar date with local getters; the server runs in UTC so this is the plain date.
  const pt = new PrayerTimes(new Coordinates(lat, lon), new Date(y, m - 1, d, 12), params);
  return {
    Fajr: pt.fajr.getTime(),
    Dhuhr: pt.dhuhr.getTime(),
    Asr: pt.asr.getTime(),
    Maghrib: pt.maghrib.getTime(),
    Isha: pt.isha.getTime(),
  };
}

// ---------- schedule ----------
export type DeviceLike = { tz: string; lat: number; lon: number; method: string; settings: Partial<Settings> };

export type ReminderEvent = {
  at: number;
  day: string; // app day it belongs to
  kind: "water" | "meal" | "prayer" | "nudge" | "night";
  key: string;
  first?: boolean;
  prayer?: PrayerName;
};

export function eventsForDay(dev: DeviceLike, day: string): ReminderEvent[] {
  const s = { ...DEFAULT_SETTINGS, ...dev.settings };
  const tz = dev.tz;
  const evs: ReminderEvent[] = [];

  const wake = zonedToUtc(day, s.wake, tz);
  let sleep = zonedToUtc(day, s.sleep, tz);
  if (sleep <= wake) sleep = zonedToUtc(addDays(day, 1), s.sleep, tz);

  if (s.waterOn) {
    const step = Math.max(30, s.waterEvery) * 60_000;
    for (let t = wake, i = 0; t < sleep - 20 * 60_000 && i < 40; t += step, i++) {
      evs.push({ at: t, day, kind: "water", key: `water-${i}`, first: i === 0 });
    }
  }

  if (s.mealsOn) {
    s.meals.forEach((hhmm, i) => {
      let t = zonedToUtc(day, hhmm, tz);
      // times after midnight but before the app day starts belong to the next calendar date
      if (Number(hhmm.slice(0, 2)) < DAY_START_HOURS) t = zonedToUtc(addDays(day, 1), hhmm, tz);
      evs.push({ at: t, day, kind: "meal", key: `meal-${i}` });
    });
  }

  if (s.prayersOn) {
    const pt = prayerTimes(day, dev.lat, dev.lon, dev.method);
    PRAYERS.forEach((p, idx) => {
      if (p === "Fajr" && !s.fajrOn) return;
      evs.push({ at: pt[p], day, kind: "prayer", key: `prayer-${p}`, prayer: p });
      if (s.prayerNudge && p !== "Fajr") {
        const nudgeAt = pt[p] + 45 * 60_000;
        const next = idx < PRAYERS.length - 1 ? pt[PRAYERS[idx + 1]] : sleep;
        if (nudgeAt < next - 10 * 60_000) evs.push({ at: nudgeAt, day, kind: "nudge", key: `nudge-${p}`, prayer: p });
      }
    });
  }

  if (s.nightOn) evs.push({ at: sleep, day, kind: "night", key: "night" });

  return evs.sort((a, b) => a.at - b.at);
}

// ---------- cute messages ----------
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

export function pickNick(last?: string | null): string {
  const options = NICKNAMES.filter((n) => n !== last);
  return pick(options);
}

type T = [string, string];
const WATER: T[] = [
  ["💧 Water time!", "Psst {n}... drink a glass of water for me 🥺"],
  ["💦 Sip sip hooray!", "Time for some water, {n} 🎉"],
  ["💧 Hydration check", "{N}, your cells are thirsty! One glass please 🥤"],
  ["🥤 Water o'clock", "Hey {n}, your water bottle misses you 🥹"],
  ["✨ Glow-up reminder", "Water = pretty skin, {n}. Drink up 💧"],
  ["💧 Heba!", "Yes you, {n} 😤 go drink some water"],
  ["🌊 Tiny reminder", "A few sips right now, {n}? Pleaaase 💙"],
  ["💧 Don't make me come over there", "Drink your water, {n} 😠💕"],
  ["🐳 Be like a whale", "Stay hydrated, {n}! One glass now 💧"],
  ["💧 Knock knock", "Who's there? WATER 💦 Drink it, {n}"],
  ["🌷 Flowers need water", "And so do you, {n} 💧"],
];
const WATER_MORNING: T[] = [
  ["☀️ Good morning, {n}!", "Start your day with a big glass of water 💧"],
  ["🌸 Rise and shine, Heba", "First thing today: a glass of water, {n} 💧"],
  ["☀️ Morning, {n}", "Wake up your body with some water 💦"],
];
const MEAL: T[] = [
  ["🍽️ Food time!", "Did you eat, {n}? Don't skip meals 🥺"],
  ["🍓 Yummy time", "Go eat something tasty, {n} 😋"],
  ["📞 Your tummy is calling", "{N}, it says it's hungry 🍕"],
  ["🥪 Snack attack!", "Eat something please, {n} 💕"],
  ["🍝 Have you eaten yet?", "Eat well for me, {n} 🥰"],
  ["🧁 Hungry?", "Go eat something yummy, {n} 🍽️"],
];
const PRAYER: T[] = [
  ["🤍 {P} time", "It's time for {P}, {n} 🕌"],
  ["🕌 {P} is here", "Go pray {P}, {n}. May Allah accept it 🤲"],
  ["🤲 Time for {P}", "Don't forget me in your duaa, {n} 🤍"],
  ["🌙 {P}", "{N}, it's {P} time. Pray and come back 💕"],
];
const FAJR: T[] = [
  ["🌅 Fajr time", "Wake up for Fajr, {n} 🤍 You can sleep again after"],
  ["🌅 Good morning, {n}", "Fajr is here 🤲 May your day be blessed"],
];
const NUDGE: T[] = [
  ["🤍 Did you pray {P}?", "Just checking on you, {n}. Tap to mark it 🤲"],
  ["🕌 {P} check-in", "Did you pray {P} yet, {n}? 🥺"],
];

export function fill([title, body]: T, nick: string, prayer?: string): T {
  const f = (s: string) => s.replaceAll("{n}", nick).replaceAll("{N}", cap(nick)).replaceAll("{P}", prayer ?? "");
  return [f(title), f(body)];
}

export type DayLog = { water: number; meals: string[]; prayers: Record<string, string> };

export function messageFor(ev: ReminderEvent, nick: string, log: DayLog, goal: number): T {
  switch (ev.kind) {
    case "water":
      return fill(pick(ev.first ? WATER_MORNING : WATER), nick);
    case "meal":
      return fill(pick(MEAL), nick);
    case "prayer":
      return fill(pick(ev.prayer === "Fajr" ? FAJR : PRAYER), nick, ev.prayer);
    case "nudge":
      return fill(pick(NUDGE), nick, ev.prayer);
    case "night": {
      const prayed = Object.keys(log.prayers).length;
      const stats = `💧 ${log.water}/${goal} glasses · 🍽️ ${log.meals.length} meals · 🤲 ${prayed}/5 prayers`;
      const great = log.water >= goal && prayed >= 5 && log.meals.length >= 2;
      return [
        great ? `🌟 You did amazing today, ${nick}!` : `🌙 Good night, ${nick}`,
        `${stats}. Sleep well 💕`,
      ];
    }
  }
}

/** Should this reminder be skipped because she already did the thing? */
export function shouldSkip(ev: ReminderEvent, log: DayLog & { water_last?: string | null }, goal: number, now: number): boolean {
  switch (ev.kind) {
    case "water":
      if (log.water >= goal) return true;
      if (log.water_last && now - Date.parse(log.water_last) < 40 * 60_000) return true;
      return false;
    case "meal":
      return log.meals.some((m) => now - Date.parse(m) < 2 * 3600_000);
    case "prayer":
    case "nudge":
      return !!(ev.prayer && log.prayers[ev.prayer]);
    case "night":
      return false;
  }
}

export function urlFor(ev: ReminderEvent): string {
  if (ev.kind === "water") return "./?do=water";
  if (ev.kind === "meal") return "./?do=meal";
  if (ev.kind === "prayer" || ev.kind === "nudge") return `./?do=prayer&p=${ev.prayer}`;
  return "./";
}

// Sensible starting place + calculation method from the phone's time zone.
export const TZ_DEFAULTS: Record<string, { place: string; lat: number; lon: number; method: string }> = {
  "Africa/Cairo": { place: "Cairo", lat: 30.0444, lon: 31.2357, method: "Egyptian" },
  "Asia/Dubai": { place: "Dubai", lat: 25.2048, lon: 55.2708, method: "Dubai" },
  "Asia/Riyadh": { place: "Riyadh", lat: 24.7136, lon: 46.6753, method: "UmmAlQura" },
  "Asia/Kuwait": { place: "Kuwait City", lat: 29.3759, lon: 47.9774, method: "Kuwait" },
  "Asia/Qatar": { place: "Doha", lat: 25.2854, lon: 51.531, method: "Qatar" },
  "Asia/Bahrain": { place: "Manama", lat: 26.2285, lon: 50.586, method: "UmmAlQura" },
  "Asia/Muscat": { place: "Muscat", lat: 23.588, lon: 58.3829, method: "Dubai" },
  "Asia/Amman": { place: "Amman", lat: 31.9454, lon: 35.9284, method: "MuslimWorldLeague" },
  "Europe/Istanbul": { place: "Istanbul", lat: 41.0082, lon: 28.9784, method: "Turkey" },
  "Europe/London": { place: "London", lat: 51.5072, lon: -0.1276, method: "MoonsightingCommittee" },
};

export function defaultsForTz(tz: string) {
  return TZ_DEFAULTS[tz] ?? { place: "Cairo", lat: 30.0444, lon: 31.2357, method: tz.startsWith("America/") ? "NorthAmerica" : "MuslimWorldLeague" };
}
