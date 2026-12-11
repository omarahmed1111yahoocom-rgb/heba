/* Bumble Lab only: fake data so the lab never touches Heba's real data.
   Loaded before app.js. Intercepts every call to the real server and answers from memory. */
(() => {
  // show the app even in Safari (skip the "add to home screen" page)
  if (!location.search.includes("preview")) history.replaceState(null, "", location.pathname + "?preview" + location.hash);

  // keep the lab's saved things separate from the real app on the same phone
  const P = "bumblelab.";
  const g = Storage.prototype.getItem, s = Storage.prototype.setItem, r = Storage.prototype.removeItem;
  const k = (key) => (String(key).startsWith("heba.") ? P + key : key);
  Storage.prototype.getItem = function (key) { return g.call(this, k(key)); };
  Storage.prototype.setItem = function (key, v) { return s.call(this, k(key), v); };
  Storage.prototype.removeItem = function (key) { return r.call(this, k(key)); };

  const API = "https://jnxwejzqcecwemmdihuw.supabase.co/functions/v1/heba";
  const tz = "Africa/Cairo";
  const local = new Date(Date.now() + 2 * 3600e3 - 3 * 3600e3); // Cairo time, app day starts 3 AM
  const day = local.toISOString().slice(0, 10);
  const iso = (h, m) => new Date(`${day}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+02:00`).toISOString();
  const dayMinus = (n) => new Date(Date.parse(day + "T12:00:00Z") - n * 864e5).toISOString().slice(0, 10);

  const S = {
    today: day, tz, place: "Belqas", lat: 31.2145, lon: 31.358, method: "Egyptian", methods: ["Egyptian", "MuslimWorldLeague"],
    settings: { waterOn: true, waterGoalMl: 2000, bottleMl: 500, waterEvery: 120, wake: "09:00", sleep: "23:30", mealsOn: true,
      meals: ["11:00", "16:00", "21:00"],
      prayersOn: true, fajrOn: true, prayerNudge: true, prayerPauseUntil: "", medsOn: false, meds: [{ name: "Vitamins", time: "10:00" }], nightOn: true },
    subscribed: true,
    log: { water_ml: 1000, drinks: [{ at: iso(10, 0), ml: 500 }, { at: iso(12, 30), ml: 500 }],
      meals: [{ at: iso(10, 12), type: "Breakfast", what: "Eggs 🍳, cheese" }], prayers: { Fajr: iso(5, 20), Dhuhr: iso(12, 5) }, meds: {}, mood: null },
    waterExpected: 1050, prayersPaused: false,
    latestNote: { id: 7, text: "This is the Bumble Lab 🐝 (fake data, nothing here is real)", at: iso(13, 10), read: true },
    omarCanSee: true,
    omarNotes: [{ id: 7, text: "This is the Bumble Lab 🐝 (fake data, nothing here is real)", at: iso(13, 10) }],
    stickers: [
      { id: 2, kind: "water-x", shape: "drop", line1: "مية مية", line2: "يا كتكوتة", source: "earned", created_at: iso(12, 40), seen: true, sent: true },
      { id: 1, kind: "hello-stickers", shape: "star", line1: "شطورة", line2: "يا هبة", source: "earned", created_at: iso(9, 1), seen: true, sent: false },
    ],
    prayerTimes: { Fajr: iso(5, 9), Dhuhr: iso(11, 49), Asr: iso(14, 34), Maghrib: iso(16, 53), Isha: iso(18, 16) },
    tomorrowFajr: iso(5, 10),
    history: [[1, 1500, 3, 5, "good"], [2, 2000, 3, 5, "great"], [3, 1750, 2, 4, "meh"], [4, 1250, 3, 5, "good"], [5, 2000, 2, 3, "tired"], [6, 750, 1, 2, "sad"]]
      .map(([n, w, m, p, mood]) => ({ day: dayMinus(n), water_ml: w, meals: m, prayers: p, mood })),
  };
  let nextId = 100;

  function handle(b) {
    const L = S.log;
    if (b.action === "settings" && b.settings) Object.assign(S.settings, b.settings);
    if (b.action === "subscribe") S.subscribed = true;
    if (b.action === "noteRead") S.latestNote.read = true;
    if (b.action === "stickersSeen") S.stickers.forEach((st) => { if ((b.ids || []).includes(st.id)) st.seen = true; });
    if (b.action === "stickerToOmar") S.stickers.forEach((st) => { if (st.id === b.id) st.sent = true; });
    if (b.action === "log") {
      const at = new Date().toISOString();
      if (b.what === "water") {
        const before = L.water_ml;
        L.water_ml = Math.min(6000, L.water_ml + (Number(b.ml) || 0)); L.drinks.push({ at, ml: Number(b.ml) || 0 });
        if (before < S.settings.waterGoalMl && L.water_ml >= S.settings.waterGoalMl)
          S.stickers.unshift({ id: nextId++, kind: "water-" + day, shape: "drop", line1: "مية مية", line2: "يا هبة", source: "earned", created_at: at, seen: false, sent: false });
      }
      if (b.what === "unwater" && L.drinks.length) L.water_ml = Math.max(0, L.water_ml - L.drinks.pop().ml);
      if (b.what === "meal") {
        if (b.type !== "Snack") L.meals = L.meals.filter((m) => m.type !== b.type);
        L.meals.push({ at, type: b.type, ...(b.text ? { what: String(b.text).replace(/[<>]/g, "") } : {}) });
      }
      if (b.what === "unmeal") L.meals.splice(b.index, 1);
      if (b.what === "mood") L.mood = b.mood ? { mood: b.mood, at } : null;
      if (b.what === "prayer") { if (b.done) L.prayers[b.prayer] = at; else delete L.prayers[b.prayer]; }
      if (b.what === "med") { if (b.done) L.meds[b.name] = at; else delete L.meds[b.name]; }
    }
    return JSON.parse(JSON.stringify(S));
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = (url, opts = {}) => {
    if (String(url).startsWith(API)) {
      let body = {};
      try { body = JSON.parse(opts.body || "{}"); } catch {}
      const data = body.action === "test" ? { ok: true } : handle(body);
      return new Promise((res) => setTimeout(() => res(new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } })), 120));
    }
    return realFetch(url, opts);
  };

  // no reminder banners in the lab
  const st = document.createElement("style");
  st.textContent = ".banner{display:none!important}";
  document.head.appendChild(st);
  window.BUMBLE_LAB = true;
})();
