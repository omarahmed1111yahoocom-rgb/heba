// Pure logic: time zones, prayer times, the daily reminder schedule and the cute messages.
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "npm:adhan@4.4.3";

export const NICKNAMES = [
  "honey pie", "sweetie", "bobo", "banoty", "my daughter", "bunny", "ktkota", "batbota",
  "cutie", "katakito", "batayty", "mozty", "bnty", "so8nonty", "bnty alktkota", "batety",
  "my strawberry", "fraolty", "my little daughter", "my girl",
];
// her nicknames the way Omar writes them in Arabic (used on stickers)
export const NICKNAMES_AR = ["هبة", "بطبوطة", "كتكوتة", "بنوتي", "فراولتي", "بنتي", "مزتي", "صغنونتي", "بطاطتي", "بطتي", "بنتي الكتكوتة"];
export const STICKER_SHAPES = ["star", "heart", "drop", "badge", "crown", "bee"] as const;
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = typeof PRAYERS[number];

export type Med = { name: string; time: string };
export type MealEntry = { at: string; type: string; what?: string };
export const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export const mealName = (i: number): string => ["Breakfast", "Lunch", "Dinner"][i] ?? "Snack";
export const MOODS = ["great", "good", "meh", "sad", "tired"] as const;

/** Older entries were plain timestamps; newer ones say which meal and what she ate. */
export function normalizeMeals(raw: unknown): MealEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((m) => typeof m === "string" ? { at: m, type: "Meal" } : m as MealEntry).filter((m) => m && typeof m.at === "string");
}

export type Settings = {
  waterOn: boolean;
  waterGoalMl: number;
  bottleMl: number;
  waterEvery: number; // minutes
  wake: string; // "HH:MM"
  sleep: string; // "HH:MM"
  mealsOn: boolean;
  meals: string[]; // "HH:MM"
  prayersOn: boolean;
  fajrOn: boolean;
  prayerNudge: boolean;
  prayerPauseUntil: string; // "YYYY-MM-DD" (last paused app day) or ""
  medsOn: boolean;
  meds: Med[];
  nightOn: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  waterOn: true,
  waterGoalMl: 2000,
  bottleMl: 500,
  waterEvery: 120,
  wake: "09:00",
  sleep: "23:30",
  mealsOn: true,
  meals: ["11:00", "16:00", "21:00"],
  prayersOn: true,
  fajrOn: true,
  prayerNudge: true,
  prayerPauseUntil: "",
  medsOn: false, // she can turn this on whenever she's ready
  meds: [{ name: "Vitamins", time: "10:00" }],
  nightOn: true,
};

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function cleanSettings(input: unknown, base: Settings): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS, ...base };
  if (!input || typeof input !== "object") return s;
  const i = input as Record<string, unknown>;
  for (const k of ["waterOn", "mealsOn", "prayersOn", "fajrOn", "prayerNudge", "medsOn", "nightOn"] as const) {
    if (typeof i[k] === "boolean") s[k] = i[k] as boolean;
  }
  if (typeof i.waterGoalMl === "number") s.waterGoalMl = Math.min(5000, Math.max(250, Math.round(i.waterGoalMl / 50) * 50));
  if (typeof i.bottleMl === "number") s.bottleMl = Math.min(2000, Math.max(150, Math.round(i.bottleMl / 10) * 10));
  if (typeof i.waterEvery === "number") s.waterEvery = Math.min(360, Math.max(30, Math.round(i.waterEvery)));
  for (const k of ["wake", "sleep"] as const) if (typeof i[k] === "string" && HHMM.test(i[k] as string)) s[k] = i[k] as string;
  if (Array.isArray(i.meals)) {
    s.meals = (i.meals as unknown[]).filter((x) => typeof x === "string" && HHMM.test(x as string)).slice(0, 5) as string[];
  }
  if (i.prayerPauseUntil === "" || i.prayerPauseUntil === null) s.prayerPauseUntil = "";
  else if (typeof i.prayerPauseUntil === "string" && YMD.test(i.prayerPauseUntil)) s.prayerPauseUntil = i.prayerPauseUntil;
  if (Array.isArray(i.meds)) {
    s.meds = (i.meds as unknown[])
      .filter((m): m is Med => !!m && typeof (m as Med).time === "string" && HHMM.test((m as Med).time) && typeof (m as Med).name === "string")
      .map((m) => ({ name: m.name.replace(/[<>]/g, "").trim().slice(0, 30) || "Vitamins", time: m.time }))
      .slice(0, 3);
  }
  return s;
}

export function settingsOf(raw: Partial<Settings> & { waterGoal?: number }): Settings {
  return { ...DEFAULT_SETTINGS, ...raw };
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

/** A local "HH:MM" on an app day; times before 3 AM belong to the next calendar date. */
function onAppDay(day: string, hhmm: string, tz: string): number {
  return Number(hhmm.slice(0, 2)) < DAY_START_HOURS ? zonedToUtc(addDays(day, 1), hhmm, tz) : zonedToUtc(day, hhmm, tz);
}

export function awakeWindow(day: string, s: Settings, tz: string): [number, number] {
  const wake = zonedToUtc(day, s.wake, tz);
  let sleep = zonedToUtc(day, s.sleep, tz);
  if (sleep <= wake) sleep = zonedToUtc(addDays(day, 1), s.sleep, tz);
  return [wake, sleep];
}

/** How much she "should" have drunk by now to finish the goal evenly before bed. */
export function expectedWaterMl(day: string, s: Settings, tz: string, now: number): number {
  const [wake, sleep] = awakeWindow(day, s, tz);
  // aim to finish an hour before bed
  const end = Math.max(wake + 3600_000, sleep - 3600_000);
  const f = Math.min(1, Math.max(0, (now - wake) / (end - wake)));
  return Math.round((s.waterGoalMl * f) / 50) * 50;
}

export function isPrayerPaused(s: Settings, day: string): boolean {
  return !!s.prayerPauseUntil && day <= s.prayerPauseUntil;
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
  kind: "water" | "meal" | "prayer" | "nudge" | "med" | "mednudge" | "night";
  key: string;
  first?: boolean;
  prayer?: PrayerName;
  med?: number; // index into settings.meds
  meal?: string; // Breakfast / Lunch / Dinner / Snack
};

export function eventsForDay(dev: DeviceLike, day: string): ReminderEvent[] {
  const s = settingsOf(dev.settings);
  const tz = dev.tz;
  const evs: ReminderEvent[] = [];
  const [wake, sleep] = awakeWindow(day, s, tz);

  if (s.waterOn) {
    const step = Math.max(30, s.waterEvery) * 60_000;
    for (let t = wake, i = 0; t < sleep - 20 * 60_000 && i < 40; t += step, i++) {
      evs.push({ at: t, day, kind: "water", key: `water-${i}`, first: i === 0 });
    }
  }

  if (s.mealsOn) {
    s.meals.forEach((hhmm, i) => evs.push({ at: onAppDay(day, hhmm, tz), day, kind: "meal", key: `meal-${i}`, meal: mealName(i) }));
  }

  if (s.medsOn) {
    s.meds.forEach((m, i) => {
      const t = onAppDay(day, m.time, tz);
      evs.push({ at: t, day, kind: "med", key: `med-${i}`, med: i });
      evs.push({ at: t + 60 * 60_000, day, kind: "mednudge", key: `mednudge-${i}`, med: i });
    });
  }

  if (s.prayersOn && !isPrayerPaused(s, day)) {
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

export function fmtMl(ml: number): string {
  if (ml < 1000) return `${ml} ml`;
  return `${(ml / 1000).toFixed(2).replace(/\.?0+$/, "")} L`;
}
export function fmtBottles(ml: number, bottle: number): string {
  const q = Math.round((ml / bottle) * 4) / 4; // nearest quarter bottle
  const whole = Math.floor(q);
  const frac = ({ 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" } as Record<number, string>)[q - whole] ?? "";
  if (whole === 0 && !frac) return "a few sips";
  const n = `${whole || ""}${frac}`;
  return `${n} bottle${q > 1 ? "s" : ""}`;
}

export function pickNick(last?: string | null): string {
  const options = NICKNAMES.filter((n) => n !== last);
  return pick(options);
}

type T = [string, string];
const WATER: T[] = [
  ["💧 Water time!", "Psst {n}... drink some water for me 🥺"],
  ["💦 Sip sip hooray!", "Time for some water, {n} 🎉"],
  ["💧 Hydration check", "{N}, your cells are thirsty! Grab your bottle 🥤"],
  ["🥤 Water o'clock", "Hey {n}, your bottle misses you 🥹"],
  ["✨ Glow-up reminder", "Water = pretty skin, {n}. Drink up 💧"],
  ["💧 Heba!", "Yes you, {n} 😤 go drink some water"],
  ["🌊 Tiny reminder", "A few sips right now, {n}? Pleaaase 💙"],
  ["💧 Don't make me come over there", "Drink your water, {n} 😠💕"],
  ["🐳 Be like a whale", "Stay hydrated, {n}! 💧"],
  ["💧 Knock knock", "Who's there? WATER 💦 Drink it, {n}"],
  ["🌷 Flowers need water", "And so do you, {n} 💧"],
  ["🐝 Buzz buzz, {n}!", "Little bees need their water too 💧"],
  ["🍯 Sweet as honey reminder", "Drink some water, {n} 💧"],
];
const WATER_BEHIND: T[] = [
  ["🥺 A little behind, {n}", "You're at {had} of {goal}. Drink {need} now? 💧"],
  ["💧 Bottle check!", "{N}, you've had {had} so far. Drink {need} and you're back on track 🥤"],
  ["🥤 Catch-up time", "Only {had} today, {n} 🥺 Drink {need} for me 💙"],
];
const WATER_LEFT: T[] = [
  ["💧 You're doing great, {n}!", "{had} down, {left} to go 💪"],
  ["🥤 Almost there!", "Just {left} more today, {n} 💧"],
];
const WATER_MORNING: T[] = [
  ["☀️ Good morning, {n}!", "Start your day with some water 💧 Today's goal: {goal}"],
  ["🌸 Rise and shine, Heba", "First thing today: a few sips of water, {n} 💧"],
  ["☀️ Morning, {n}", "Wake up your body with some water 💦"],
];
const MEAL_EMOJI: Record<string, string> = { Breakfast: "🥐", Lunch: "🍝", Dinner: "🍲", Snack: "🍪" };
const MEAL: T[] = [
  ["{E} {Meal} time!", "Did you eat your {meal}, {n}? Don't skip it 🥺"],
  ["🐝 Busy bee alert", "Even busy bees stop for {meal}, {n} 🍯"],
  ["{E} {Meal} o'clock", "Go eat something yummy, {n} 😋 Then tell me what you had"],
  ["📞 Your tummy is calling", "{N}, it says it's {meal} time 🍽️"],
  ["{E} Have you had {meal} yet?", "Eat well for me, {n} 🥰"],
  ["🍓 Yummy time", "{Meal} is waiting for you, {n} 💕"],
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
const MED: T[] = [
  ["💊 {M} time!", "Take your {m}, {n} 💕 Then tap to mark it"],
  ["💊 Don't forget, {n}", "It's time for your {m} ✨"],
  ["🌟 Health check, {n}", "Your {m} are waiting for you 💊"],
];
const MEDNUDGE: T[] = [
  ["💊 Did you take your {m}?", "Just checking, {n} 🥺 Tap to mark it"],
  ["💊 {M} check-in", "{N}, did you take your {m} yet? 💕"],
];

type Vars = Record<string, string>;
export function fill([title, body]: T, vars: Vars): T {
  const f = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  return [f(title), f(body)];
}

export type DayLog = { water_ml: number; meals: MealEntry[]; prayers: Record<string, string>; meds: Record<string, string> };

export function messageFor(ev: ReminderEvent, nick: string, log: DayLog, s: Settings, expectedMl: number): T {
  const v: Vars = { n: nick, N: cap(nick) };
  v.had = fmtMl(log.water_ml);
  v.goal = fmtMl(s.waterGoalMl);
  v.left = fmtMl(Math.max(0, s.waterGoalMl - log.water_ml));
  switch (ev.kind) {
    case "water": {
      if (ev.first) return fill(pick(WATER_MORNING), v);
      const behind = expectedMl - log.water_ml;
      if (behind >= s.bottleMl / 2) {
        const need = Math.min(s.bottleMl, Math.round(behind / 50) * 50);
        v.need = need >= s.bottleMl ? "a whole bottle" : need >= s.bottleMl / 2 ? "half a bottle" : fmtMl(need);
        return fill(pick(WATER_BEHIND), v);
      }
      if (log.water_ml >= s.waterGoalMl * 0.6 && Math.random() < 0.5) return fill(pick(WATER_LEFT), v);
      return fill(pick(WATER), v);
    }
    case "meal": {
      const meal = ev.meal ?? "Snack";
      return fill(pick(MEAL), { ...v, meal: meal.toLowerCase(), Meal: meal, E: MEAL_EMOJI[meal] ?? "🍽️" });
    }
    case "prayer":
      return fill(pick(ev.prayer === "Fajr" ? FAJR : PRAYER), { ...v, P: ev.prayer ?? "" });
    case "nudge":
      return fill(pick(NUDGE), { ...v, P: ev.prayer ?? "" });
    case "med":
    case "mednudge": {
      const name = s.meds[ev.med ?? 0]?.name ?? "vitamins";
      return fill(pick(ev.kind === "med" ? MED : MEDNUDGE), { ...v, m: name.toLowerCase(), M: cap(name) });
    }
    case "night": {
      const mains = s.meals.map((_, i) => mealName(i)).filter((m) => m !== "Snack");
      const ate = mains.filter((m) => log.meals.some((x) => x.type === m)).length || Math.min(mains.length, log.meals.filter((x) => x.type !== "Snack").length);
      const parts = [`💧 ${fmtMl(log.water_ml)}/${fmtMl(s.waterGoalMl)}`, `🍽️ ${ate}/${mains.length || 3} meals`];
      const paused = isPrayerPaused(s, ev.day);
      const prayed = Object.keys(log.prayers).length;
      if (s.prayersOn && !paused) parts.push(`🤲 ${prayed}/5`);
      const great = log.water_ml >= s.waterGoalMl && ate >= (mains.length || 3) && (paused || !s.prayersOn || prayed >= 5);
      const title = great ? `🌟 You did amazing today, ${nick}!` : pick([`🌙 Bedtime, ${nick}`, "😴 Phone down, little bee", `🌙 Time to sleep, ${nick}`]);
      return [title, `Put the phone down and rest 💕 Today: ${parts.join(" · ")}`];
    }
  }
}

/** Should this reminder be skipped because she already did the thing? */
export function shouldSkip(ev: ReminderEvent, log: DayLog & { water_last?: string | null }, s: Settings, now: number): boolean {
  switch (ev.kind) {
    case "water":
      if (log.water_ml >= s.waterGoalMl) return true;
      if (log.water_last && now - Date.parse(log.water_last) < 40 * 60_000) return true;
      return false;
    case "meal":
      if (ev.meal && ev.meal !== "Snack") return log.meals.some((m) => m.type === ev.meal);
      return log.meals.some((m) => now - Date.parse(m.at) < 2 * 3600_000);
    case "prayer":
    case "nudge":
      return !!(ev.prayer && log.prayers[ev.prayer]);
    case "med":
    case "mednudge": {
      const m = s.meds[ev.med ?? -1];
      return !m || !!log.meds[m.name];
    }
    case "night":
      return false;
  }
}

export function urlFor(ev: ReminderEvent): string {
  if (ev.kind === "water") return "./?do=water";
  if (ev.kind === "meal") return `./?do=meal&m=${ev.meal ?? "Snack"}`;
  if (ev.kind === "prayer" || ev.kind === "nudge") return `./?do=prayer&p=${ev.prayer}`;
  if (ev.kind === "med" || ev.kind === "mednudge") return `./?do=med&i=${ev.med}`;
  return "./";
}

export const PRIORITY: Record<ReminderEvent["kind"], number> = { prayer: 0, nudge: 1, med: 2, mednudge: 3, night: 4, meal: 5, water: 6 };

// Sensible starting place + calculation method from the phone's time zone.
export const TZ_DEFAULTS: Record<string, { place: string; lat: number; lon: number; method: string }> = {
  "Africa/Cairo": { place: "Belqas", lat: 31.2145, lon: 31.358, method: "Egyptian" }, // Heba's city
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

// ---------- stickers she earns ----------
export type StickerSpec = { kind: string; shape: string; line1: string; line2: string };
const pickAr = () => NICKNAMES_AR[Math.floor(Math.random() * NICKNAMES_AR.length)];

/** waterDays: the days (YYYY-MM-DD) she reached her water goal, recent first, including `day` if reached. */
export function stickersFor(day: string, s: Settings, log: DayLog, waterDays: Set<string>): StickerSpec[] {
  const out: StickerSpec[] = [];
  const waterDone = log.water_ml >= s.waterGoalMl;
  const mains = s.meals.map((_, i) => mealName(i)).filter((m) => m !== "Snack");
  const mealsDone = mains.length > 0 && mains.every((m) => log.meals.some((x) => x.type === m));
  const paused = isPrayerPaused(s, day);
  const prayersDone = s.prayersOn && !paused && PRAYERS.every((p) => log.prayers[p]);
  if (waterDone) out.push({ kind: `water-${day}`, shape: "drop", line1: "مية مية", line2: `يا ${pickAr()}` });
  if (mealsDone) out.push({ kind: `meals-${day}`, shape: "heart", line1: "بالهنا والشفا", line2: `يا ${pickAr()}` });
  if (prayersDone) out.push({ kind: `prayers-${day}`, shape: "badge", line1: "تقبل الله", line2: `يا ${pickAr()}` });
  if (waterDone && mealsDone && (prayersDone || paused || !s.prayersOn)) {
    out.push({ kind: `perfect-${day}`, shape: "crown", line1: "ملكة", line2: `يا ${pickAr()}` });
  }
  if (waterDone) {
    let streak = 0;
    for (let i = 0; i < 60 && waterDays.has(addDays(day, -i)); i++) streak++;
    if (streak > 0 && streak % 7 === 0) out.push({ kind: `week-${day}`, shape: "bee", line1: "نحلتي", line2: "الشطورة" });
    else if (streak >= 3 && streak % 3 === 0) out.push({ kind: `streak-${day}`, shape: "star", line1: "شطورة", line2: `يا ${pickAr()}` });
  }
  return out;
}
