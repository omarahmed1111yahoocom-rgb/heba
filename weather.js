/* Bumble Bee 🐝 weather: the real sky where Heba is (from Open-Meteo, free, no key).
   Her phone (and Omar's page) ask directly; nothing goes through our server.
   BBWeather.now() → { kind, icon, temp, feels, … } or null when we don't know yet. */
(() => {
  "use strict";
  const KEY = "heba.weather";
  const FORECAST = "https://api.open-meteo.com/v1/forecast";
  const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
  const FRESH = 30 * 60e3, STALE = 3 * 3600e3;

  let place = null;          // { lat, lon, name }
  let data = load();
  let busy = false;
  let forced = null;         // Lab / tests: ?wx=rain
  const subs = [];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } }
  const r2 = (x) => Math.round(x * 100) / 100;

  // what the sky is doing, in Bumble's words
  function classify(d, now = Date.now()) {
    if (!d) return null;
    const c = d.code;
    const isDay = dayAt(d, now);
    const rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
    let kind;
    if (rain) kind = "rain";
    else if ((d.dust || 0) >= 250) kind = "dusty";
    else if (c === 45 || c === 48) kind = "fog";
    else if ((d.gust || 0) >= 50 || (d.wind || 0) >= 32) kind = "windy";
    else if (d.feels >= 32) kind = "hot";
    else if (d.feels <= 12) kind = "cold";
    else if (c <= 1) kind = isDay ? "sunny" : "clear";
    else kind = "cloudy";
    const icon = c >= 95 ? "⛈️" : rain ? (c <= 57 ? "🌦️" : "🌧️") : (c >= 71 && c <= 86) ? "❄️" : kind === "dusty" ? "🌪️"
      : kind === "fog" ? "🌫️" : kind === "windy" && c <= 2 ? "💨" : c <= 1 ? (isDay ? "☀️" : "🌙") : c === 2 ? (isDay ? "⛅" : "☁️") : "☁️";
    const label = { rain: c >= 95 ? "stormy" : c <= 57 ? "drizzly" : "raining", dusty: "dusty", fog: "foggy", windy: "windy", hot: "hot",
      cold: "chilly", sunny: "sunny", clear: "clear", cloudy: c === 2 ? "a bit cloudy" : "cloudy" }[kind];
    return {
      kind, icon, label, isDay, night: !isDay, thunder: c >= 95,
      temp: Math.round(d.t), feels: Math.round(d.feels), max: Math.round(d.max), min: Math.round(d.min),
      hotDay: d.feelsMax >= 33 || d.max >= 32, sunrise: d.rise ? d.rise[0] * 1000 : null, sunset: d.set ? d.set[0] * 1000 : null,
      place: (place && place.name) || d.name || "", at: d.at,
    };
  }
  // day or night from the real sunrise/sunset there (falls back to what the forecast said)
  function dayAt(d, now) {
    if (Array.isArray(d.rise) && Array.isArray(d.set)) {
      const s = now / 1000;
      for (let i = 0; i < d.rise.length; i++) if (s >= d.rise[i] && s < d.set[i]) return true;
      if (d.rise.length) return false;
    }
    return !!d.isDay;
  }

  async function refresh(force) {
    if (forced || busy || !place) return;
    const same = data && data.lat === place.lat && data.lon === place.lon;
    if (!force && same && Date.now() - data.at < FRESH) return;
    busy = true;
    try {
      const q = `latitude=${place.lat}&longitude=${place.lon}&timeformat=unixtime`;
      const res = await fetch(`${FORECAST}?${q}&timezone=auto&forecast_days=2&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,is_day&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,apparent_temperature_max`);
      if (!res.ok) throw new Error(`weather ${res.status}`);
      const j = await res.json();
      const cur = j.current || {}, day = j.daily || {};
      let dust = null;
      try {
        const a = await fetch(`${AIR}?${q}&current=dust`);
        if (a.ok) { const aj = await a.json(); dust = aj.current && typeof aj.current.dust === "number" ? aj.current.dust : null; }
      } catch { /* dust is a bonus */ }
      const before = now();
      data = {
        at: Date.now(), lat: place.lat, lon: place.lon, name: place.name,
        t: cur.temperature_2m, feels: cur.apparent_temperature ?? cur.temperature_2m, code: cur.weather_code ?? 0,
        wind: cur.wind_speed_10m ?? 0, gust: cur.wind_gusts_10m ?? 0, isDay: cur.is_day === 1,
        rise: day.sunrise || null, set: day.sunset || null,
        max: (day.temperature_2m_max || [cur.temperature_2m])[0], min: (day.temperature_2m_min || [cur.temperature_2m])[0],
        feelsMax: (day.apparent_temperature_max || [cur.apparent_temperature])[0], dust,
      };
      if (typeof data.t !== "number") throw new Error("no weather");
      save();
      notify(before);
    } catch { /* offline or the service is down: keep what we had */ }
    finally { busy = false; }
  }

  function now() {
    if (forced) return forced;
    if (!data || Date.now() - data.at > STALE) return null;
    if (place && (data.lat !== place.lat || data.lon !== place.lon)) return null;
    return classify(data);
  }
  function notify(before) {
    const w = now();
    if (JSON.stringify(before) === JSON.stringify(w)) return;
    subs.forEach((fn) => { try { fn(w); } catch { /* one listener can't break the rest */ } });
  }

  // made-up skies for the Lab and tests (?wx=rain, ?wx=hot …)
  const FAKE = {
    rain: { code: 63, t: 14, feels: 12 }, storm: { code: 95, t: 15, feels: 13 }, drizzle: { code: 53, t: 16, feels: 15 },
    hot: { code: 0, t: 35, feels: 38, feelsMax: 39, max: 36 }, cold: { code: 1, t: 9, feels: 6 }, windy: { code: 2, t: 18, feels: 16, wind: 38, gust: 62 },
    dusty: { code: 0, t: 27, feels: 27, dust: 900 }, fog: { code: 45, t: 13, feels: 12 }, sunny: { code: 0, t: 24, feels: 24 },
    clear: { code: 0, t: 17, feels: 16, night: true }, cloudy: { code: 3, t: 20, feels: 20 },
  };
  function force(kind) {
    const f = FAKE[kind];
    const before = now();
    if (!f) { forced = null; notify(before); return; }
    const t = Date.now() / 1000;
    const d = { at: Date.now(), name: place ? place.name : "Belqas", wind: 8, gust: 14, dust: 20, max: f.t + 3, min: f.t - 5, feelsMax: f.feels + 2, ...f,
      rise: f.night ? [t - 14 * 3600] : [t - 3600], set: f.night ? [t - 2 * 3600] : [t + 3600] };
    forced = classify(d);
    notify(before);
  }
  try { const m = location.search.match(/[?&]wx=(\w+)/); if (m) force(m[1]); } catch { /* ignore */ }

  window.BBWeather = {
    now,
    refresh,
    force,
    kinds: Object.keys(FAKE),
    setPlace(lat, lon, name) {
      if (typeof lat !== "number" || typeof lon !== "number") return;
      const p = { lat: r2(lat), lon: r2(lon), name: name || "" };
      const changed = !place || place.lat !== p.lat || place.lon !== p.lon;
      place = p;
      if (changed) refresh();
    },
    onChange(fn) { subs.push(fn); },
  };
  // keep it fresh while the app is open
  setInterval(() => { if (!document.hidden) refresh(); }, 5 * 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  // day turns to night (and back) even between refreshes
  let lastNight = null;
  setInterval(() => { const w = now(); const n = w ? w.night : null; if (n !== lastNight) { const was = lastNight; lastNight = n; if (was !== null) subs.forEach((fn) => { try { fn(w); } catch { /* ignore */ } }); } }, 60e3);
})();
