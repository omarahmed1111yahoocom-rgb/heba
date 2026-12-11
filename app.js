/* Heba 💕 — water, meals & prayers, with love */
"use strict";

const API = "https://jnxwejzqcecwemmdihuw.supabase.co/functions/v1/heba";
const VAPID_PUBLIC = "BD8S-Rb1xrQ6RuEd7k1TKqhpldexJklVsDMLfujs30xW3D9qqlBWbI7EXzna-Q7cU3W5qFC7HD3q_0f3q60DTBo";
const NICKS = ["honey pie", "sweetie", "bobo", "banoty", "my daughter", "bunny", "ktkota", "batbota"];
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PRAYER_EMOJI = { Fajr: "🌅", Dhuhr: "☀️", Asr: "🌤️", Maghrib: "🌇", Isha: "🌙" };
const METHOD_LABELS = {
  Egyptian: "Egypt (Egyptian Authority)",
  Dubai: "UAE (Dubai)",
  UmmAlQura: "Saudi Arabia (Umm al-Qura)",
  Kuwait: "Kuwait",
  Qatar: "Qatar",
  MuslimWorldLeague: "Muslim World League",
  Turkey: "Turkey (Diyanet)",
  Karachi: "Karachi",
  NorthAmerica: "North America (ISNA)",
  MoonsightingCommittee: "Moonsighting Committee",
  Singapore: "Singapore",
};
const CITIES = [
  ["Cairo", 30.0444, 31.2357, "Egyptian"], ["Giza", 30.0131, 31.2089, "Egyptian"], ["Alexandria", 31.2001, 29.9187, "Egyptian"],
  ["Mansoura", 31.0409, 31.3785, "Egyptian"], ["Tanta", 30.7865, 31.0004, "Egyptian"], ["Zagazig", 30.5877, 31.502, "Egyptian"],
  ["Ismailia", 30.5965, 32.2715, "Egyptian"], ["Port Said", 31.2653, 32.3019, "Egyptian"], ["Suez", 29.9668, 32.5498, "Egyptian"],
  ["Minya", 28.0871, 30.7618, "Egyptian"], ["Asyut", 27.1783, 31.1859, "Egyptian"], ["Sohag", 26.5591, 31.6957, "Egyptian"],
  ["Luxor", 25.6872, 32.6396, "Egyptian"], ["Aswan", 24.0889, 32.8998, "Egyptian"], ["Hurghada", 27.2579, 33.8116, "Egyptian"],
  ["Sharm El Sheikh", 27.9158, 34.33, "Egyptian"],
  ["Dubai", 25.2048, 55.2708, "Dubai"], ["Abu Dhabi", 24.4539, 54.3773, "Dubai"], ["Sharjah", 25.3463, 55.4209, "Dubai"],
  ["Ajman", 25.4052, 55.5136, "Dubai"], ["Al Ain", 24.2075, 55.7447, "Dubai"],
  ["Riyadh", 24.7136, 46.6753, "UmmAlQura"], ["Jeddah", 21.4858, 39.1925, "UmmAlQura"], ["Mecca", 21.3891, 39.8579, "UmmAlQura"],
  ["Medina", 24.5247, 39.5692, "UmmAlQura"], ["Dammam", 26.4207, 50.0888, "UmmAlQura"],
  ["Kuwait City", 29.3759, 47.9774, "Kuwait"], ["Doha", 25.2854, 51.531, "Qatar"], ["Amman", 31.9454, 35.9284, "MuslimWorldLeague"],
];
const LOVE = [
  "You're doing great, {n} 💕", "Proud of you, Heba 🌸", "Drink, eat, pray, repeat 🔁💗", "Someone loves you very much 💌",
  "Take care of yourself for me, {n} 🥰", "Tiny steps, big hugs 🤗", "You + water = glowing ✨", "Made with love, just for Heba 💗",
];

// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function b64uToU8(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

const deviceId = store.get("heba.device", null) || uuid();
store.set("heba.device", deviceId);
let S = store.get("heba.state", null); // last state from the server
let nick = pick(NICKS);
let tab = "today";
let pending = 0;

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo"; } catch { return "Africa/Cairo"; } })();

function timeFmt(iso) {
  try {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: (S && S.tz) || tz }).format(new Date(iso));
  } catch { return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
}

// ---------- sounds ----------
let actx = null;
const buffers = {};
function unlockAudio() {
  if (actx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  for (const n of ["water", "meal", "prayer", "pop"]) {
    fetch(`sounds/${n}.mp3`).then((r) => r.arrayBuffer())
      .then((b) => new Promise((ok, bad) => actx.decodeAudioData(b, ok, bad)))
      .then((buf) => { buffers[n] = buf; }).catch(() => {});
  }
}
function play(n) {
  try {
    unlockAudio();
    if (!actx) return;
    if (actx.state === "suspended") actx.resume();
    const b = buffers[n];
    if (!b) return;
    const src = actx.createBufferSource();
    src.buffer = b;
    src.connect(actx.destination);
    src.start(0);
  } catch { /* no sound, no problem */ }
}
document.addEventListener("pointerdown", unlockAudio, { once: true, capture: true });

// ---------- api ----------
async function api(body) {
  pending++;
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, device: deviceId, tz }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    // while several taps are still on their way, keep the optimistic numbers on screen
    if (data.today && (pending <= 1 || body.action !== "log")) {
      S = data;
      store.set("heba.state", S);
    }
    return data;
  } finally {
    pending--;
  }
}

function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

function hearts(emojis = ["💖", "💕", "💗", "🌸", "✨", "💧"], n = 16) {
  const fx = $("#fx");
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.textContent = pick(emojis);
    s.style.left = `${Math.random() * 100}%`;
    s.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
    s.style.setProperty("--rot", `${(Math.random() - 0.5) * 80}deg`);
    s.style.animationDelay = `${Math.random() * 0.5}s`;
    fx.appendChild(s);
    setTimeout(() => s.remove(), 2600);
  }
}

// ---------- push ----------
async function enableReminders() {
  if (!pushSupported) {
    toast(isIOS ? "Open me from your home screen first 🏠" : "This browser can't do reminders 🥺", 4000);
    return;
  }
  const perm = await Notification.requestPermission(); // must be first: iPhone needs it straight from the tap
  if (perm !== "granted") {
    toast("Reminders are blocked 🥺 Turn them on in iPhone Settings → Notifications → Heba 💕", 6000);
    render();
    return;
  }
  try {
    await subscribe();
    play("pop");
    hearts(["🔔", "💕", "💖", "✨"], 12);
    toast(`Yay! I'll remind you now, ${nick} 🔔💕`, 3500);
  } catch (e) {
    console.error(e);
    toast("Couldn't turn on reminders. Check your internet and try again 🥺", 4500);
  }
  render();
}

async function subscribe() {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToU8(VAPID_PUBLIC) });
  const j = sub.toJSON();
  await api({ action: "subscribe", subscription: { endpoint: j.endpoint, keys: j.keys } });
  store.set("heba.endpoint", j.endpoint);
}

// keep the server's copy of the subscription fresh (iPhone sometimes rotates it)
async function refreshSubscription() {
  if (!pushSupported || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub || !S || !S.subscribed || store.get("heba.endpoint", "") !== sub.endpoint) await subscribe();
  } catch (e) { console.warn("refresh sub", e); }
}

// ---------- logging ----------
async function log(what, extra = {}) {
  if (!S) return;
  const before = JSON.parse(JSON.stringify(S.log));
  const L = S.log;
  if (what === "water") { L.water++; play("water"); }
  if (what === "unwater") { L.water = Math.max(0, L.water - 1); play("pop"); }
  if (what === "meal") { L.meals.push(new Date().toISOString()); play("meal"); }
  if (what === "unmeal") { L.meals.pop(); play("pop"); }
  if (what === "prayer") {
    if (extra.done === false) { delete L.prayers[extra.prayer]; play("pop"); }
    else { L.prayers[extra.prayer] = new Date().toISOString(); play("prayer"); }
  }
  render({ splash: what === "water" });
  celebrate(what, extra);
  try {
    await api({ action: "log", what, ...extra });
    render();
  } catch (e) {
    console.error(e);
    S.log = before;
    render();
    toast("No internet 🥺 Try again in a bit", 3000);
  }
}

function celebrate(what, extra) {
  const L = S.log, goal = S.settings.waterGoal;
  if (what === "water") {
    if (L.water === goal) { hearts(["💧", "💦", "💖", "🎉", "✨"], 22); toast(`Goal reached, ${nick}! 🎉💧 So proud of you`, 3500); }
    else if (L.water < goal) toast(pick([`Good job, ${nick}! 💧`, `Sip sip hooray 🎉`, `${goal - L.water} more to go 💪`, `Yaaay ${nick} 💙`, "Hydrated queen 👑💧"]), 1800);
    else toast(pick(["Extra hydrated 🐳", `Wow ${nick} 💧✨`]), 1600);
  }
  if (what === "meal") toast(pick([`Yummy! Good girl, ${nick} 😋`, "Bon appétit 🍓", `Eating well, ${nick} 🥰`, "Tummy happy, me happy 💕"]), 2000);
  if (what === "prayer" && extra.done !== false) {
    const done = PRAYERS.filter((p) => L.prayers[p]).length;
    if (done === 5) { hearts(["🤍", "🤲", "✨", "🌙", "💖"], 20); toast(`All 5 prayers done, mashallah ${nick} 🤍`, 3500); }
    else toast(pick([`May Allah accept it, ${nick} 🤍`, "Mashallah 🤲", `Taqabbal Allah, ${nick} 🌸`]), 2000);
  }
}

// ---------- views ----------
function greeting() {
  const h = new Date().getHours();
  if (h >= 4 && h < 12) return "Good morning ☀️";
  if (h >= 12 && h < 17) return "Good afternoon 🌼";
  if (h >= 17 && h < 21) return "Good evening 🌇";
  return "Hey night owl 🌙";
}

function glassSVG(frac) {
  const f = Math.max(0, Math.min(1, frac));
  const y = 12 + (1 - f) * 112; // water surface
  return `
  <svg viewBox="0 0 100 132" aria-hidden="true">
    <defs>
      <clipPath id="gclip"><path d="M14 8 H86 L78 120 Q77 128 69 128 H31 Q23 128 22 120 Z"/></clipPath>
      <linearGradient id="wgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#4f97f2"/></linearGradient>
    </defs>
    <path d="M14 8 H86 L78 120 Q77 128 69 128 H31 Q23 128 22 120 Z" fill="#f3f9ff"/>
    <g clip-path="url(#gclip)">
      <g class="level" style="transform: translateY(${y.toFixed(1)}px)">
        <g class="wave">
          <path d="M0 4 Q12.5 -2 25 4 T50 4 T75 4 T100 4 T125 4 T150 4 V140 H0 Z" fill="url(#wgrad)" opacity=".55"/>
          <path d="M0 6 Q12.5 12 25 6 T50 6 T75 6 T100 6 T125 6 T150 6 V140 H0 Z" fill="url(#wgrad)"/>
        </g>
      </g>
    </g>
    <path d="M14 8 H86 L78 120 Q77 128 69 128 H31 Q23 128 22 120 Z" fill="none" stroke="#cfe6ff" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="40" cy="78" r="4" fill="#3a2e4f"/><circle cx="60" cy="78" r="4" fill="#3a2e4f"/>
    <circle cx="41.4" cy="76.6" r="1.4" fill="#fff"/><circle cx="61.4" cy="76.6" r="1.4" fill="#fff"/>
    <ellipse cx="33" cy="87" rx="5" ry="3" fill="#ff9ec0" opacity=".8"/><ellipse cx="67" cy="87" rx="5" ry="3" fill="#ff9ec0" opacity=".8"/>
    <path d="M45 86 Q50 ${f >= 1 ? 93 : 90} 55 86" fill="none" stroke="#3a2e4f" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M24 20 L27 60" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
  </svg>`;
}

function nextPrayer() {
  const now = Date.now();
  for (const p of PRAYERS) {
    const t = Date.parse(S.prayerTimes[p]);
    if (t > now) return { p, t };
  }
  return { p: "Fajr", t: Date.parse(S.tomorrowFajr), tomorrow: true };
}
function untilText(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `in ${h}h ${r}m` : `in ${h}h`;
}

function viewToday() {
  const L = S.log, set = S.settings, goal = set.waterGoal;
  const drops = Array.from({ length: Math.max(goal, L.water) }, (_, i) => `<span class="${i < L.water ? "on" : "off"}">💧</span>`).join("");
  const meals = L.meals.length
    ? `${"🍽️".repeat(Math.min(L.meals.length, 6))}${L.meals.length > 6 ? ` <small>+${L.meals.length - 6}</small>` : ""}`
    : `<span class="none">Nothing yet today 🥺</span>`;
  const chips = L.meals.map((m) => `<span class="chip">${timeFmt(m)}</span>`).join("");
  const np = nextPrayer();
  const now = Date.now();
  const prayed = PRAYERS.filter((p) => L.prayers[p]).length;
  const rows = PRAYERS.map((p) => {
    const t = Date.parse(S.prayerTimes[p]);
    const done = !!L.prayers[p];
    const cls = ["prayer", done && "done", !np.tomorrow && np.p === p && "next", t > now && !done && "future"].filter(Boolean).join(" ");
    return `<button class="${cls}" data-act="prayer" data-p="${p}" aria-pressed="${done}">
      <span class="p-emoji">${PRAYER_EMOJI[p]}</span><span class="p-name">${p}</span>
      <span class="p-time">${timeFmt(S.prayerTimes[p])}</span><span class="p-check">✓</span></button>`;
  }).join("");

  let banner = "";
  if (!S.subscribed || (pushSupported && Notification.permission !== "granted")) {
    if (isIOS && !isStandalone) {
      banner = `<div class="banner"><div class="b-emoji">🏠</div><div class="b-text"><b>Add me to your home screen</b>so I can send you reminders</div><button class="small-btn" data-act="showInstall">How?</button></div>`;
    } else if (pushSupported) {
      banner = `<div class="banner"><div class="b-emoji">🔔</div><div class="b-text"><b>Turn on my reminders</b>for water, food and prayers</div><button class="small-btn" data-act="enable">Turn on</button></div>`;
    }
  }

  return `
  <header class="hello">
    <div class="when">${greeting()}</div>
    <h1><button class="nick" data-act="nick">${esc(cap(nick))}</button> 💕</h1>
    <div class="date">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
  </header>
  ${banner}
  <section class="card">
    <div class="card-head"><h2>💧 Water</h2><span class="pill">${L.water >= goal ? "Goal reached 🎉" : `${goal - L.water} to go`}</span></div>
    <div class="water-row">
      <div class="glass" id="glass">${glassSVG(L.water / goal)}</div>
      <div class="water-info">
        <div class="count">${L.water}<small> / ${goal}</small></div>
        <div class="count-label">glasses today</div>
        <div class="drops">${drops}</div>
      </div>
    </div>
    <div class="row-btns">
      <button class="big-btn blue" data-act="water">I drank a glass 💧</button>
      <button class="undo" data-act="unwater" aria-label="Undo one glass">−</button>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>🍽️ Meals</h2><span class="pill">${L.meals.length} today</span></div>
    <div class="plates">${meals}</div>
    ${chips ? `<div class="chips">${chips}</div>` : ""}
    <div class="row-btns">
      <button class="big-btn peach" data-act="meal">I ate! 🍓</button>
      <button class="undo" data-act="unmeal" aria-label="Undo last meal">−</button>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>🤲 Prayers</h2><span class="pill" id="nextPill">${np.p} ${untilText(np.t - now)}</span></div>
    <div class="prayers">${rows}</div>
    ${prayed === 5 ? `<div class="all-done">All 5 done today, mashallah 🤍</div>` : ""}
    <div class="muted tiny" style="margin-top:10px;text-align:center">Times for ${esc(S.place)} · tap a prayer to mark it</div>
  </section>
  <p class="love">${esc(pick(LOVE).replace("{n}", nick))}</p>`;
}

function viewHistory() {
  const goal = S.settings.waterGoal;
  const byDay = Object.fromEntries((S.history || []).map((h) => [h.day, h]));
  const days = [];
  const [y, m, d] = S.today.split("-").map(Number);
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    const key = dt.toISOString().slice(0, 10);
    const h = key === S.today
      ? { water: S.log.water, meals: S.log.meals.length, prayers: PRAYERS.filter((p) => S.log.prayers[p]).length }
      : byDay[key] || { water: 0, meals: 0, prayers: 0 };
    const name = i === 0 ? "Today" : i === 1 ? "Yesterday" : dt.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    days.push({ key, name, ...h });
  }
  let streak = 0;
  for (const dd of days.slice(1)) { if (dd.water >= goal) streak++; else break; }
  if (days[0].water >= goal) streak++;
  const rows = days.map((dd) => `
    <div class="day-row">
      <div class="day-name">${dd.name}</div>
      <div class="day-stats"><span>💧 ${dd.water}/${goal}</span><span>🍽️ ${dd.meals}</span><span>🤲 ${dd.prayers}/5</span></div>
      <div class="bar"><i style="width:${Math.min(100, (dd.water / goal) * 100).toFixed(0)}%"></i></div>
    </div>`).join("");
  return `
  <header class="hello"><div class="when">Your week</div><h1>Look at you, <span class="nick">${esc(nick)}</span> 🥰</h1></header>
  ${streak >= 2 ? `<div class="card streak">🔥 ${streak} days in a row of reaching your water goal!</div>` : ""}
  <section class="card">${rows}</section>`;
}

function sw(key, label, hint) {
  return `<div class="set-row"><label for="s-${key}">${label}${hint ? `<span class="hint">${hint}</span>` : ""}</label>
    <span class="switch"><input type="checkbox" id="s-${key}" data-set="${key}" ${S.settings[key] ? "checked" : ""}><span></span></span></div>`;
}
function timeRow(key, label, value, idx) {
  return `<div class="set-row"><label>${label}</label><input type="time" value="${value}" data-set="${key}" ${idx !== undefined ? `data-idx="${idx}"` : ""}></div>`;
}

function viewSettings() {
  const s = S.settings;
  const perm = pushSupported ? Notification.permission : "unsupported";
  const on = S.subscribed && perm === "granted";
  const mealNames = ["Breakfast 🥐", "Lunch 🍝", "Dinner 🍲", "Snack 🍪", "Snack 🍫"];
  const methods = (S.methods || Object.keys(METHOD_LABELS)).map((m) => `<option value="${m}" ${m === S.method ? "selected" : ""}>${METHOD_LABELS[m] || m}</option>`).join("");
  const cityOpts = [`<option value="">${esc(S.place)} ✓</option>`, `<option value="__gps">📍 Use my exact location</option>`]
    .concat(CITIES.filter((c) => c[0] !== S.place).map((c) => `<option value="${esc(c[0])}">${esc(c[0])}</option>`)).join("");
  const everyOpts = [60, 90, 120, 150, 180, 240].map((v) => `<option value="${v}" ${v === s.waterEvery ? "selected" : ""}>${v % 60 ? `${v / 60} hours` : `${v / 60} hour${v > 60 ? "s" : ""}`}</option>`).join("");

  return `
  <header class="hello"><div class="when">Settings</div><h1>Just how you like it ✨</h1></header>

  <section class="card">
    <div class="card-head"><h2>🔔 Reminders</h2>${on ? `<span class="status-ok">On</span>` : `<span class="status-off">Off</span>`}</div>
    ${on
      ? `<button class="set-btn" data-act="test">Send me a test reminder 💌</button>`
      : isIOS && !isStandalone
        ? `<p class="muted">Add me to your home screen first, then open me from there 🏠</p><button class="set-btn" data-act="showInstall">Show me how</button>`
        : pushSupported
          ? `<button class="big-btn" data-act="enable">Turn on reminders 🔔</button>`
          : `<p class="muted">This browser can't show reminders 🥺</p>`}
    ${perm === "denied" ? `<p class="muted tiny">Reminders are blocked. Turn them on in iPhone Settings → Notifications → Heba.</p>` : ""}
  </section>

  <section class="card">
    <div class="card-head"><h2>💧 Water</h2></div>
    ${sw("waterOn", "Water reminders")}
    <div class="set-row"><label>Daily goal<span class="hint">glasses</span></label>
      <div class="stepper"><button data-act="goal" data-d="-1">−</button><b>${s.waterGoal}</b><button data-act="goal" data-d="1">+</button></div></div>
    <div class="set-row"><label>Remind me every</label><select data-set="waterEvery">${everyOpts}</select></div>
    ${timeRow("wake", "I wake up at ☀️", s.wake)}
    ${timeRow("sleep", "I go to sleep at 🌙", s.sleep)}
  </section>

  <section class="card">
    <div class="card-head"><h2>🍽️ Meals</h2></div>
    ${sw("mealsOn", "Meal reminders", "skipped if you already ate in the last 2 hours")}
    ${s.meals.map((t, i) => timeRow("meals", mealNames[i] || "Meal", t, i)).join("")}
  </section>

  <section class="card">
    <div class="card-head"><h2>🤲 Prayers</h2></div>
    ${sw("prayersOn", "Prayer time reminders")}
    ${sw("fajrOn", "Wake me up for Fajr 🌅")}
    ${sw("prayerNudge", "Check on me if I forget", "45 min later, only if you didn't mark it")}
    <div class="set-row"><label>City</label><select data-act="city">${cityOpts}</select></div>
    <div class="set-row"><label>Calculation</label><select data-set="method">${methods}</select></div>
  </section>

  <section class="card">
    ${sw("nightOn", "Good night summary 🌙", "a little recap of your day at bedtime")}
  </section>

  <p class="footer-note">Made with 💗 just for Heba<br>Reminders keep working even when the app is closed.</p>`;
}

function render(opts = {}) {
  if (!S) {
    $("#view").innerHTML = `<header class="hello"><div class="when">${greeting()}</div><h1><span class="nick">${esc(cap(nick))}</span> 💕</h1><div class="date">Getting your day ready… 🌸</div></header>`;
    return;
  }
  const v = $("#view");
  if (tab === "today") v.innerHTML = viewToday();
  else if (tab === "history") v.innerHTML = viewHistory();
  else v.innerHTML = viewSettings();
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  if (opts.splash) { const g = $("#glass"); if (g) { g.classList.remove("splash"); void g.offsetWidth; g.classList.add("splash"); } }
}

// ---------- settings changes ----------
let saveTimer = null;
let pendingSettings = {};
function saveSettings(patch, immediate = false) {
  Object.assign(pendingSettings, patch);
  clearTimeout(saveTimer);
  const go = async () => {
    const body = { action: "settings", ...pendingSettings, settings: pendingSettings.settings };
    pendingSettings = {};
    try { await api(body); toast("Saved 💕", 1200); } catch { toast("Couldn't save, check your internet 🥺"); }
    if (tab === "settings") render();
  };
  if (immediate) go(); else saveTimer = setTimeout(go, 700);
}
function patchSettings(p) {
  Object.assign(S.settings, p);
  const settings = { ...(pendingSettings.settings || {}), ...p };
  saveSettings({ settings });
}

document.addEventListener("change", (e) => {
  const el = e.target;
  if (!S) return;
  if (el.dataset.act === "city") {
    if (el.value === "__gps") {
      if (!navigator.geolocation) { toast("Location isn't available 🥺"); render(); return; }
      toast("Finding you… 📍");
      navigator.geolocation.getCurrentPosition(
        (pos) => saveSettings({ lat: +pos.coords.latitude.toFixed(4), lon: +pos.coords.longitude.toFixed(4), place: "your location" }, true),
        () => { toast("Couldn't get your location. Pick your city instead 🌸", 3500); render(); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 },
      );
    } else if (el.value) {
      const c = CITIES.find((x) => x[0] === el.value);
      if (c) saveSettings({ place: c[0], lat: c[1], lon: c[2], method: c[3] }, true);
    }
    return;
  }
  const key = el.dataset.set;
  if (!key) return;
  if (key === "method") { saveSettings({ method: el.value }, true); return; }
  if (el.type === "checkbox") { play("pop"); patchSettings({ [key]: el.checked }); return; }
  if (key === "waterEvery") { patchSettings({ waterEvery: Number(el.value) }); return; }
  if (key === "meals") {
    if (!/^\d{2}:\d{2}$/.test(el.value)) return;
    const meals = [...S.settings.meals];
    meals[Number(el.dataset.idx)] = el.value;
    patchSettings({ meals });
    return;
  }
  if ((key === "wake" || key === "sleep") && /^\d{2}:\d{2}$/.test(el.value)) patchSettings({ [key]: el.value });
});

// ---------- taps ----------
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act],[data-tab]");
  if (!t) return;
  if (t.dataset.tab) {
    tab = t.dataset.tab;
    play("pop");
    render();
    window.scrollTo({ top: 0 });
    return;
  }
  const act = t.dataset.act;
  if (act === "enable") { enableReminders(); return; }
  if (act === "showInstall") { $("#install").hidden = false; $("#app").hidden = true; $("#tabs").hidden = true; return; }
  if (!S) return;
  if (act === "water" || act === "unwater" || act === "meal") log(act);
  else if (act === "unmeal") { if (S.log.meals.length) log("unmeal"); }
  else if (act === "prayer") {
    const p = t.dataset.p;
    const done = !S.log.prayers[p];
    if (done && Date.parse(S.prayerTimes[p]) > Date.now() + 10 * 60000) { toast(`It's not ${p} time yet, ${nick} 🙈`); return; }
    log("prayer", { prayer: p, done });
  } else if (act === "nick") {
    nick = pick(NICKS.filter((n) => n !== nick));
    play("pop");
    render();
    const n = document.querySelector(".hello .nick");
    if (n) n.classList.add("bounce");
  } else if (act === "goal") {
    const g = Math.min(20, Math.max(1, S.settings.waterGoal + Number(t.dataset.d)));
    play("pop");
    patchSettings({ waterGoal: g });
    render();
  } else if (act === "test") {
    api({ action: "test" })
      .then((r) => toast(r.status >= 200 && r.status < 300 ? "Sent! Look at the top of your screen 💌" : "Hmm, that didn't arrive 🥺 Try turning reminders off and on", 4000))
      .catch(() => toast("Couldn't reach the server 🥺"));
  }
});

// ---------- "did you…?" sheet (opened from a notification) ----------
function openSheet(kind, prayer) {
  if (!S) { setTimeout(() => openSheet(kind, prayer), 600); return; }
  const sh = $("#sheet");
  let emoji, title, yes, onYes;
  if (kind === "water") { emoji = "💧"; title = `Did you drink your water, ${nick}?`; yes = "Yes, I did! 💧"; onYes = () => log("water"); }
  else if (kind === "meal") { emoji = "🍓"; title = `Did you eat, ${nick}?`; yes = "Yes, I ate! 😋"; onYes = () => log("meal"); }
  else if (kind === "prayer" && PRAYERS.includes(prayer)) {
    if (S.log.prayers[prayer]) return;
    emoji = PRAYER_EMOJI[prayer]; title = `Did you pray ${prayer}, ${nick}? 🤍`; yes = "Yes, alhamdulillah 🤲"; onYes = () => log("prayer", { prayer, done: true });
  } else return;
  $("#sheetEmoji").textContent = emoji;
  $("#sheetTitle").textContent = title;
  $("#sheetYes").textContent = yes;
  $("#sheetYes").onclick = () => { sh.hidden = true; onYes(); };
  $("#sheetNo").onclick = () => { sh.hidden = true; toast(pick(["Okay, but don't forget 😤💕", "I'll remind you again 👀", "Pleaaase do it soon 🥺"]), 2400); };
  sh.hidden = false;
}
$("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") e.currentTarget.hidden = true; });

function handleDeepLink(url) {
  try {
    const u = new URL(url, location.href);
    const d = u.searchParams.get("do");
    if (d) openSheet(d, u.searchParams.get("p"));
    if (u.searchParams.has("do")) history.replaceState(null, "", location.pathname);
  } catch { /* ignore */ }
}

// ---------- start ----------
async function refresh() {
  try {
    await api({ action: "hello" });
    render();
    refreshSubscription();
  } catch (e) {
    console.warn(e);
    if (!S) $("#view").innerHTML = `<header class="hello"><h1>No internet 🥺</h1><div class="date">Connect and open me again, ${esc(nick)} 💕</div></header>`;
  }
}

function showApp() {
  $("#install").hidden = true;
  $("#app").hidden = false;
  $("#tabs").hidden = false;
  render();
  refresh();
  handleDeepLink(location.href);
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("sw", e));
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data && e.data.type === "open") handleDeepLink(e.data.url);
  });
}
if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});

$("#skipInstall").addEventListener("click", showApp);

if (isIOS && !isStandalone && !location.search.includes("preview")) {
  $("#install").hidden = false;
} else {
  showApp();
}

// keep things fresh when she comes back to the app
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !$("#app").hidden) {
    if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    if (S && S.today && !pending) refresh();
  }
});
setInterval(() => {
  const pill = $("#nextPill");
  if (pill && S && tab === "today") { const np = nextPrayer(); pill.textContent = `${np.p} ${untilText(np.t - Date.now())}`; }
}, 30000);
