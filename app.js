/* Bumble Bee 🐝 — Heba's water, meals, prayers & vitamins, with love */
"use strict";

const API = "https://jnxwejzqcecwemmdihuw.supabase.co/functions/v1/heba";
// challenge progress comes straight from the database; this key is public by design (it only opens the functions the database allows)
const RPC = "https://jnxwejzqcecwemmdihuw.supabase.co/rest/v1/rpc/";
const PUBLIC_KEY = "sb_publishable_eZ_hyRhj-uj6If7GyL0M2Q_pg_FTCwH";
const VAPID_PUBLIC = "BD8S-Rb1xrQ6RuEd7k1TKqhpldexJklVsDMLfujs30xW3D9qqlBWbI7EXzna-Q7cU3W5qFC7HD3q_0f3q60DTBo";
const NICKS = [
  "honey pie", "sweetie", "bobo", "banoty", "my daughter", "bunny", "ktkota", "batbota",
  "cutie", "katakito", "batayty", "mozty", "bnty", "so8nonty", "bnty alktkota", "batety",
  "my strawberry", "fraolty", "my little daughter", "my girl",
];
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PRAYER_EMOJI = { Fajr: "🌅", Dhuhr: "☀️", Asr: "🌤️", Maghrib: "🌇", Isha: "🌙" };
const SIP_ML = 100;
const MEAL_EMOJI = { Breakfast: "🥐", Lunch: "🍝", Dinner: "🍲", Snack: "🍪", Meal: "🍽️" };
const mealName = (i) => ["Breakfast", "Lunch", "Dinner"][i] || "Snack";
const FOODS = ["Eggs 🍳", "Foul & falafel 🧆", "Sandwich 🥪", "Rice & chicken 🍗", "Pasta 🍝", "Koshari 🍛", "Molokhia 🥬", "Salad 🥗", "Soup 🍲", "Pizza 🍕", "Fruit 🍓", "Yogurt 🥛"];
const SNACKS = ["Fruit 🍓", "Chocolate 🍫", "Biscuits 🍪", "Nuts 🥜", "Yogurt 🥛", "Chips 🥔", "Ice cream 🍦", "Cake 🍰"];
const MOODS = [["great", "🥰", "Great"], ["good", "🙂", "Good"], ["meh", "😐", "Meh"], ["sad", "😢", "Sad"], ["tired", "😫", "Tired"]];
const MOOD_REPLIES = {
  great: ["Yaaay! Your happiness makes my whole day 🥰", "That's my girl! Keep shining ✨", "Love seeing you happy, {n} 💕 Save some for me"],
  good: ["Love that for you 🌸 Keep going, {n}", "Good days are the best days 💕 Proud of you", "Happy you're doing good, little bee 🐝"],
  meh: ["Meh days happen, {n}. Drink some water and be gentle with yourself 💧", "It's okay to feel meh. Tell me about it later? 💌", "Small win for today: some water and a yummy snack 🍓"],
  sad: ["I'm sorry you're sad, {n} 🥺 Call me, I'm always here for you 💕", "It's okay to cry. Then a hug, some water, and rest 🤗", "You're not alone. I love you so much, even from far away 💌", "Sending you the biggest hug in the world right now 🤗💕"],
  tired: ["Rest is allowed, {n}. You don't have to do everything today 😴", "Take a deep breath. One thing at a time 🌸", "You've been working so hard. Be soft with yourself tonight 🧸", "Tired bees need honey and naps 🐝🍯"],
};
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
  ["Belqas", 31.2145, 31.358, "Egyptian"], ["Mansoura", 31.0409, 31.3785, "Egyptian"], ["Talkha", 31.0539, 31.3779, "Egyptian"],
  ["Gamasa", 31.4433, 31.5308, "Egyptian"], ["Cairo", 30.0444, 31.2357, "Egyptian"], ["Giza", 30.0131, 31.2089, "Egyptian"], ["Alexandria", 31.2001, 29.9187, "Egyptian"],
  ["Tanta", 30.7865, 31.0004, "Egyptian"], ["Zagazig", 30.5877, 31.502, "Egyptian"],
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
// Little notes from Omar: a new one every time she opens the app (no repeats until she's seen them all).
const NOTES_FROM_OMAR = ["Proud of you 💕", "My girl rules 👑", "3mory is proud of you 🥹", "You are doing great 🌟"];
// Omar's newer notes: they show up early (about every other note) until she has seen each one once
const NEW_FROM_OMAR = [
  "No matter how far I am, I'm always on your side, {n} 🤍",
  "You don't have to be perfect today. Just be you, that's my favorite person 💕",
  "I think about you way more than you think 🥹",
  "Drink your water, eat your food, and remember 3mory loves you a lot 💧🍽️💌",
  "One day the distance will be a story we laugh about. Until then, I'm right here 🌙",
  "You make my days softer just by being in them 🌸",
  "I'm so lucky it's you. Every single day 🍀",
  "Hey {n}, proud of you for today. Even the small stuff counts 🐝",
  "If I were there right now, I'd hug you for a very long time 🫂",
  "You're my favorite notification 📱💕",
];
// notes that match the weather where she is ({p} = her town)
const NOTES_WEATHER = {
  rain: ["It's raining in {p} 🌧️ Stay cozy and dry, {n}", "Rainy day = warm drink + blanket ☔💕", "Take an umbrella if you go out, {n} ☔"],
  cold: ["It's chilly today 🧣 Wear something warm, {n}", "Cold outside, warm tea inside ☕💕", "Stay warm for me today 🧣"],
  hot: ["It's hot today 🥵 Keep your water close, {n} 💧", "Hot day in {p}! Extra water please 💧😤", "Stay in the shade today, my sunshine ☀️"],
  windy: ["Windy out there 💨 Hold your hijab tight 😄", "So windy today 💨 Don't fly away, {n} 🐝"],
  dusty: ["Dusty day 🌪️ Stay inside if you can, {n}", "Dust outside 😷 Close the windows and drink your water 💧"],
  fog: ["Foggy today 🌫️ Take it slow, {n}", "Can't see the street, but I can still see how pretty you are 🌫️💕"],
  sunny: ["Sunny day in {p} ☀️ Just like you", "The sun is out ☀️ Go get a little sunshine, {n}"],
  clear: ["Look outside, the sky is pretty tonight 🌙", "Same moon over both of us tonight 🌙💕"],
};
const NOTES = NOTES_FROM_OMAR.concat(NEW_FROM_OMAR, [
  // taking care of herself
  "Every sip of water is you being kind to yourself 💧",
  "Taking care of yourself is one of the most beautiful things you do 🌸",
  "Look at you, showing up for yourself again. I see it 🥹",
  "Proud of every little thing you do for yourself 💕",
  "Your body works so hard for you. Thank it with some water and a good meal 💧🍽️",
  "Eating well isn't a chore, it's a hug for your body 🤗",
  "Drink your water, eat your food, pray, and smile. You've got this 🌟",
  "The way you take care of yourself makes me so happy 🥰",
  "Heba, the girl who takes care of herself. I love that girl 💕",
  "Healthy Heba = happy me 💕",
  "A full bottle and a happy tummy. That's the plan today 😋💧",
  "Remembering your vitamins? That's my smart girl 💊✨",
  // her inner child
  "Little Heba would be so proud of who you are today 🧸",
  "Be gentle with yourself today, the way you'd be with little Heba 🎀",
  "Your inner child says: snacks, water, and a nap, please 🍓",
  "Give little you a hug today, {n}. She's doing so well 🤗",
  "You're allowed to be soft, silly and cozy today 🧸💕",
  "Little you dreamed of being loved like this. And you are 💌",
  "It's okay to ask for help. Even big girls need hugs 🤗",
  // encouragement
  "You don't have to be perfect. You are more than enough 💕",
  "You're doing better than you think. Really 💕",
  "Even slow days count. You're still growing 🌱",
  "Small steps every day, that's how flowers bloom 🌷",
  "You're allowed to rest. Rest is taking care of yourself too 😴",
  "You're not behind. You're exactly where you need to be 🌷",
  "You're stronger than you think, {n} 💪",
  "Keep going, {n}. I'm cheering for you 📣💕",
  "I believe in you, always 💫",
  "Being soft is a superpower 💖",
  "Today's goal: be kind to yourself, {n} 💕",
  "If you're tired, rest. If you're thirsty, drink. If you're sad, call me 📞💕",
  "Remember to breathe. You're safe and you're loved 🌸",
  "You deserve all the good things today 🍓",
  // faith
  "Every prayer you pray is light in your heart 🤍",
  "Allah sees your effort, even the little things 🤲",
  "Your heart is so pure. Never change 🤍",
  // love (from far away)
  "You're my favorite person in the whole world 🌍💕",
  "Distance is nothing when you're this loved 💌",
  "Somewhere far away, someone is smiling because of you 😊",
  "I can't hug you right now, so this note is a hug 🤗",
  "Counting the days until I see you 🥺💕",
  "Your smile is my favorite thing ✨",
  "You make the world softer just by being in it 🌸",
  // bee puns
  "You're the bee's knees, {n} 🐝",
  "Bee kind to yourself today 🐝💛",
  "Bee-lieve in yourself. I do 🐝",
  "Buzz buzz! Just a little bee saying I love you 🐝💕",
  "You're sweeter than honey 🍯",
  "Busy little bee, don't forget to rest 🐝😴",
  "My favorite bumble bee in the whole world 🐝💕",
  // more love from Omar
  "I'm so lucky it's you 🍀💕",
  "Every day with you in my life is my favorite day 🥰",
  "If I could, I'd fill your bottle myself 💧😤",
  "You're my peace, {n} 🤍",
  "Thinking about you. As usual 🙈",
  "Your laugh is my favorite sound in the world 🎶",
  "You're the best thing that ever happened to me 💖",
  "I'm proud of the woman you're becoming 🌷",
  "Even from far away, I'm always on your team 📣",
  "Close your eyes for a second. That was a hug from me 🤗",
  "I miss your voice. Call me later? 📞💕",
  "One day we'll drink our water together, same table, same city 🥹",
  "You make ordinary days feel special ✨",
  "You're so pretty today. And every day 😌💕",
  "Nobody does cute like you, {n} 🐰",
  "My heart does a little dance when I think of you 💃",
  "You're my favorite notification 🔔💕",
  "Being yours is my favorite thing 💍",
  "You're home to me, {n} 🏡💕",
  "Smile, {n}. Someone is crazy about you 😊",
  "I'd choose you again. Every single time 💞",
  "You + me = forever 🫶",
  // gentle care
  "Did you eat something yummy today? Tell me everything 😋",
  "A glass of water now is a kiss from me later 😘💧",
  "Take a little walk today, even 10 minutes. Fresh air looks good on you 🌤️",
  "Phone down, shoulders down, deep breath. Better? 🌸",
  "Don't skip lunch, {n}. I'll know 👀",
  "Treat yourself to something sweet today. You deserve it 🧁",
  "Your health is my favorite project 💪💕",
  "Hydrated Heba is happy Heba, and happy Heba is my world 💧🌍",
  "Remember: you can't pour from an empty cup. Fill yours first 🫖",
  "Go to sleep early tonight, little bee. I mean it 😤🌙",
  "Skin care, water, good food, prayers, and a nap. Perfect day recipe 📝",
  // encouragement
  "Whatever today brings, you can handle it 💪",
  "You've survived 100% of your hard days so far. That's a perfect record 🏆",
  "Mistakes are allowed. You're learning, not failing 🌱",
  "I'm cheering the loudest for you, always 📣💖",
  "Your best is enough. Even on the days your best looks different 🌷",
  "One step at a time, {n}. You're getting there 👣",
  "Be proud of how far you've come 🥹",
  "You are capable of so many beautiful things ✨",
  "Don't let a bad moment become a bad day. Breathe and start again 🌸",
  "You're doing so much better than you give yourself credit for 💕",
  // little Heba
  "Little Heba deserves a snack and a cuddle right now 🍪🤗",
  "Talk to yourself the way you'd talk to a little girl you love 🎀",
  "Your inner child is so proud you're taking care of her 🧸",
  "Play a song you love and dance a little. Little you would love that 💃",
  "Drink your water like the cute little bee you are 🐝💧",
  // faith
  "May Allah fill your heart with peace today 🤲",
  "Don't forget me in your duaa, and I won't forget you in mine 🤍",
  "Allah is always closer than you think 🤍",
  "Every small good deed counts. Allah sees them all 🌙",
  // funny
  "Warning: extremely cute girl detected 🚨😳",
  "Water reminder from your personal hydration manager 💼💧",
  "Breaking news: Heba is the cutest person alive. More at 9 📺",
  "If you don't drink water, the bee will be sad 🐝😢",
  "Studies show that 100% of Omars love Heba 📊",
  "Your bottle called. It said it misses your lips 🥤😏",
  "I'd fight a whole beehive for you 🐝⚔️",
  "Fun fact: you're my favorite person. Not so fun fact: you're far 🥲",
]);
const NOTES_MORNING = [
  "Good morning, {n} ☀️ Today is a new chance to be kind to yourself",
  "Rise and shine, little bee 🐝☀️ Start with some water",
  "Morning, {n}! I hope today is soft and sweet for you 🌸",
  "New day, new sips 💧 Go get it, {n}",
];
const NOTES_NIGHT = [
  "You made it through today. I'm proud of you 🌙",
  "Time to slow down, {n}. You did enough today 🌙💕",
  "Sleep well, little bee. Tomorrow is another sweet day 🐝🌙",
  "Before you sleep: you're loved, you did well, and I'm proud of you 💌",
];

function shuffled(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
function nextNote() {
  const w = window.BBWeather && BBWeather.now();
  const wl = w && NOTES_WEATHER[w.kind];
  if (wl && Math.random() < 0.3) return pick(wl).replace(/\{n\}/g, nick).replace(/\{p\}/g, w.place || (S && S.place) || "Belqas");
  const h = new Date().getHours();
  const timely = h >= 4 && h < 11 ? NOTES_MORNING : (h >= 21 || h < 4) ? NOTES_NIGHT : null;
  const seen = new Set(store.get("heba.omarSeen", []));
  const freshLeft = NEW_FROM_OMAR.some((t) => !seen.has(t));
  let text;
  if (timely && Math.random() < (freshLeft ? 0.2 : 0.35)) text = pick(timely);
  else {
    let st = store.get("heba.notes", null);
    if (!st || !Array.isArray(st.deck) || st.n !== NOTES.length || st.i >= st.deck.length) {
      const all = NOTES.map((_, i) => i);
      const omarOld = all.slice(0, NOTES_FROM_OMAR.length);
      const omarNew = all.slice(NOTES_FROM_OMAR.length, NOTES_FROM_OMAR.length + NEW_FROM_OMAR.length);
      const fresh = shuffled(omarNew.filter((i) => !seen.has(NOTES[i])));
      // the very first time, start with Omar's own notes
      const lead = st ? [] : shuffled(omarOld);
      const rest = shuffled(all.filter((i) => !fresh.includes(i) && !lead.includes(i)));
      // his unseen notes go first, every other card, so she meets them soon
      const deck = lead.slice();
      while (fresh.length) { deck.push(fresh.shift()); if (rest.length) deck.push(rest.shift()); }
      st = { deck: deck.concat(rest), i: 0, n: NOTES.length };
    }
    text = NOTES[st.deck[st.i]];
    st.i++;
    store.set("heba.notes", st);
  }
  if (NEW_FROM_OMAR.includes(text) && !seen.has(text)) { seen.add(text); store.set("heba.omarSeen", [...seen]); }
  return text.replace(/\{n\}/g, nick);
}

// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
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
function fmtMl(ml) {
  ml = Math.round(ml);
  if (ml < 1000) return `${ml} ml`;
  return `${(ml / 1000).toFixed(2).replace(/\.?0+$/, "")} L`;
}
function fmtBottleCount(n) { // 2.5 -> "2½"
  const q = Math.round(n * 4) / 4, whole = Math.floor(q);
  const frac = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" }[q - whole] || "";
  return `${whole || (frac ? "" : "0")}${frac}`;
}
function addDays(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function dayLabel(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

const deviceId = store.get("heba.device", null) || uuid();
store.set("heba.device", deviceId);
let S = store.get("heba.state", null); // last state from the server
let progress = store.get("heba.progress", null); // challenge numbers from the database
let progressAt = 0, progressBusy = false;
let coupons = store.get("heba.coupons", null); // Omar's love coupons (from the database)
let couponsAt = 0, couponsBusy = false, couponWait = false;
let sent = store.get("heba.sent", []); // what she sent Omar lately (to show "Omar saw it ✓")
let sentAt = 0, kissPending = 0, kissTimer = null;
if (S && (!S.log || typeof S.log.water_ml !== "number")) S = null; // ignore state saved by the older version
let nick = pick(NICKS);
let note = ""; // set once the notes are ready
let omarNoteShown = null; // id of Omar's note shown this session
const stickerShown = new Set(); // stickers already celebrated this session
const STK = window.BBStickers;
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
function hhmmFmt(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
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
      setTimeout(celebrateNewStickers, 700);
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
    toast("Reminders are blocked 🥺 Turn them on in iPhone Settings → Notifications → Bumble Bee 🐝", 6000);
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
// tell Bumble what just happened (he lives in bumble-react.js)
function beeEvent(type, detail = {}) { try { window.dispatchEvent(new CustomEvent("heba:" + type, { detail })); } catch { /* old browsers */ } }

async function log(what, extra = {}) {
  if (!S) return;
  const before = JSON.parse(JSON.stringify(S.log));
  const L = S.log;
  const goal = S.settings.waterGoalMl;
  const hadBefore = L.water_ml;
  if (what === "water") { L.water_ml += extra.ml; L.drinks.push({ at: new Date().toISOString(), ml: extra.ml }); play("water"); }
  if (what === "unwater") { const d = L.drinks.pop(); if (d) L.water_ml = Math.max(0, L.water_ml - d.ml); play("pop"); }
  if (what === "meal") {
    if (extra.type !== "Snack") L.meals = L.meals.filter((m) => m.type !== extra.type);
    L.meals.push({ at: new Date().toISOString(), type: extra.type, ...(extra.text ? { what: extra.text } : {}) });
    play("meal");
  }
  if (what === "unmeal") { L.meals.splice(extra.index, 1); play("pop"); }
  if (what === "mood") {
    L.mood = extra.mood ? { mood: extra.mood, at: new Date().toISOString() } : null;
    if (extra.mood) store.set("heba.moodReply", { day: S.today, mood: extra.mood, text: pick(MOOD_REPLIES[extra.mood]).replace(/\{n\}/g, nick) });
    play("pop");
  }
  if (what === "prayer") {
    if (extra.done === false) { delete L.prayers[extra.prayer]; play("pop"); }
    else { L.prayers[extra.prayer] = new Date().toISOString(); play("prayer"); }
  }
  if (what === "med") {
    if (extra.done === false) { delete L.meds[extra.name]; play("pop"); }
    else { L.meds[extra.name] = new Date().toISOString(); play("meal"); }
  }
  render({ splash: what === "water" });
  celebrate(what, extra, hadBefore, goal);
  beeEvent("log", { what, extra, hadBefore, goal });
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

function celebrate(what, extra, hadBefore, goal) {
  const L = S.log;
  if (what === "water") {
    if (hadBefore < goal && L.water_ml >= goal) {
      hearts(["💧", "💦", "💖", "🎉", "✨"], 22);
      toast(`${fmtMl(goal)} done, ${nick}! 🎉💧 So proud of you`, 3500);
    } else if (L.water_ml < goal) {
      toast(pick([`Good job, ${nick}! 💧`, "Sip sip hooray 🎉", `${fmtMl(goal - L.water_ml)} to go 💪`, `Yaaay ${nick} 💙`, "Hydrated queen 👑💧"]), 1800);
    } else toast(pick(["Extra hydrated 🐳", `Wow ${nick} 💧✨`]), 1600);
  }
  if (what === "meal") {
    const mains = S.settings.meals.map((_, i) => mealName(i)).filter((m) => m !== "Snack");
    if (extra.type !== "Snack" && mains.length && mains.every((m) => L.meals.some((x) => x.type === m))) {
      hearts(["🍓", "🥐", "🍝", "💖", "🎉"], 18);
      toast(`All your meals today, ${nick}! So proud 🥹🎉`, 3200);
    } else toast(pick([`Yummy! Good girl, ${nick} 😋`, "Bon appétit 🍓", `Eating well, ${nick} 🥰`, "Tummy happy, me happy 💕"]), 2000);
  }
  if (what === "mood" && extra.mood) {
    if (extra.mood === "sad" || extra.mood === "tired") hearts(["🤗", "💕", "🌸", "🧸"], 12);
    else hearts(["🥰", "✨", "💖"], 10);
  }
  if (what === "prayer" && extra.done !== false) {
    const done = PRAYERS.filter((p) => L.prayers[p]).length;
    if (done === 5) { hearts(["🤍", "🤲", "✨", "🌙", "💖"], 20); toast(`All 5 prayers done, mashallah ${nick} 🤍`, 3500); }
    else toast(pick([`May Allah accept it, ${nick} 🤍`, "Mashallah 🤲", `Taqabbal Allah, ${nick} 🌸`]), 2000);
  }
  if (what === "med" && extra.done !== false) toast(pick([`Healthy ${nick} 💪💊`, `Good girl, ${nick} 💊✨`, "Vitamins: done ✅"]), 2000);
}

// ---------- drawings ----------
function bottleSVG(frac, bottles) {
  const f = clamp(frac, 0, 1);
  const top = 30, h = 116; // inside of the bottle body
  const y = top + (1 - f) * h;
  let ticks = "";
  for (let k = 1; k < bottles && bottles <= 12; k++) {
    const ty = top + h * (1 - k / bottles);
    ticks += `<line x1="70" x2="80" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#a98bff" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`;
  }
  const body = "M14 46 Q14 30 30 30 H70 Q86 30 86 46 V132 Q86 148 70 148 H30 Q14 148 14 132 Z";
  return `
  <svg viewBox="0 0 100 152" aria-hidden="true">
    <defs>
      <clipPath id="bclip"><path d="${body}"/></clipPath>
      <linearGradient id="wgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#4f97f2"/></linearGradient>
    </defs>
    <rect x="33" y="3" width="34" height="18" rx="7" fill="#ff8fb4"/>
    <rect x="40" y="0" width="20" height="6" rx="3" fill="#ff8fb4"/>
    <rect x="27" y="19" width="46" height="13" rx="5" fill="#ffc3d7"/>
    <path d="${body}" fill="#f3f9ff"/>
    <g clip-path="url(#bclip)">
      <g class="level" style="transform: translateY(${y.toFixed(1)}px)">
        <g class="wave">
          <path d="M0 4 Q12.5 -2 25 4 T50 4 T75 4 T100 4 T125 4 T150 4 V160 H0 Z" fill="url(#wgrad)" opacity=".55"/>
          <path d="M0 6 Q12.5 12 25 6 T50 6 T75 6 T100 6 T125 6 T150 6 V160 H0 Z" fill="url(#wgrad)"/>
        </g>
      </g>
    </g>
    ${ticks}
    <path d="${body}" fill="none" stroke="#cfe6ff" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="40" cy="92" r="4" fill="#3a2e4f"/><circle cx="60" cy="92" r="4" fill="#3a2e4f"/>
    <circle cx="41.4" cy="90.6" r="1.4" fill="#fff"/><circle cx="61.4" cy="90.6" r="1.4" fill="#fff"/>
    <ellipse cx="32" cy="101" rx="5" ry="3" fill="#ff9ec0" opacity=".85"/><ellipse cx="68" cy="101" rx="5" ry="3" fill="#ff9ec0" opacity=".85"/>
    <path d="M45 100 Q50 ${f >= 1 ? 107 : 104} 55 100" fill="none" stroke="#3a2e4f" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22 46 V96" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
  </svg>`;
}

function btnBottle(frac) { return `<span class="e">${miniBottle(frac, "b" + Math.round(frac * 100) + Math.random().toString(36).slice(2, 6))}</span>`; }
function miniBottle(frac, i) {
  const f = clamp(frac, 0, 1);
  const y = 9 + (1 - f) * 22;
  return `<svg viewBox="0 0 20 32" aria-hidden="true">
    <clipPath id="mb${i}"><rect x="2" y="8" width="16" height="23" rx="5"/></clipPath>
    <rect x="6" y="1" width="8" height="5" rx="2" fill="${f > 0 ? "#ff8fb4" : "#e8e0f3"}"/>
    <rect x="2" y="8" width="16" height="23" rx="5" fill="#eef4fb"/>
    <rect x="0" y="${y.toFixed(1)}" width="20" height="32" fill="#5aa9f5" clip-path="url(#mb${i})"/>
    <rect x="2" y="8" width="16" height="23" rx="5" fill="none" stroke="#cfe0f5" stroke-width="1.5"/>
  </svg>`;
}

// ---------- views ----------
function greeting() {
  const h = new Date().getHours();
  if (h >= 4 && h < 12) return "Good morning ☀️";
  if (h >= 12 && h < 17) return "Good afternoon 🌼";
  if (h >= 17 && h < 21) return "Good evening 🌇";
  return "Hey night owl 🌙";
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

function waterPill() {
  const L = S.log, goal = S.settings.waterGoalMl;
  if (L.water_ml >= goal) return `<span class="pill done">Goal reached 🎉</span>`;
  const behind = (S.waterExpected || 0) - L.water_ml;
  if (behind <= 100) return `<span class="pill ok">On track ✨</span>`;
  return `<span class="pill behind">${fmtMl(Math.round(behind / 50) * 50)} behind 🥺</span>`;
}

function waterCard() {
  const L = S.log, set = S.settings, goal = set.waterGoalMl, bottle = set.bottleMl;
  const bottles = Math.max(1, Math.round(goal / bottle * 4) / 4);
  const nMini = Math.ceil(Math.max(goal, L.water_ml) / bottle);
  const minis = Array.from({ length: Math.min(nMini, 12) }, (_, i) => miniBottle((L.water_ml - i * bottle) / bottle, i)).join("");
  const last = L.drinks[L.drinks.length - 1];
  const half = Math.round(bottle / 2);
  return `
  <section class="card">
    <div class="card-head"><h2>💧 Water</h2>${waterPill()}</div>
    <div class="water-row">
      <div class="glass" id="glass">${bottleSVG(L.water_ml / goal, bottles)}</div>
      <div class="water-info">
        <div class="amount">${fmtMl(L.water_ml)}<small> / ${fmtMl(goal)}</small></div>
        <div class="count-label">${fmtBottleCount(L.water_ml / bottle)} of ${fmtBottleCount(goal / bottle)} bottles (${fmtMl(bottle)} each)</div>
        <div class="minis">${minis}</div>
      </div>
    </div>
    <div class="water-btns">
      <button class="wbtn" data-act="water" data-ml="${SIP_ML}"><span class="e">💧</span>A few sips<small>${fmtMl(SIP_ML)}</small></button>
      <button class="wbtn" data-act="water" data-ml="${half}">${btnBottle(0.5)}½ bottle<small>${fmtMl(half)}</small></button>
      <button class="wbtn main" data-act="water" data-ml="${bottle}">${btnBottle(1)}Full bottle<small>${fmtMl(bottle)}</small></button>
    </div>
    <div class="undo-row">
      <span class="muted tiny">${last ? `Last: ${fmtMl(last.ml)} at ${timeFmt(last.at)}` : "Tap what you just drank 💙"}</span>
      ${last ? `<button class="undo-link" data-act="unwater">Undo ↩︎</button>` : ""}
    </div>
    ${hotHint(L.water_ml, goal)}
  </section>`;
}

// ---------- weather (the real sky where she is) ----------
const WX_TIPS = { rain: "Bumble has his umbrella ready ☔", cold: "Bumble put on his scarf 🧣 You too!", hot: "Drink a little extra today 💧",
  windy: "Hold on to your hijab 💨", dusty: "Better stay in today if you can 🌪️", fog: "Take it slow outside 🌫️", sunny: "A perfect day for a little sunshine ☀️",
  clear: "The moon is out tonight 🌙", cloudy: "A soft, cloudy day ☁️" };
const wxNow = () => (window.BBWeather ? BBWeather.now() : null);
function wxChip() {
  const w = wxNow();
  return w ? ` <button class="wx-chip" data-act="wx">${w.icon} ${w.temp}° in ${esc(w.place || S.place || "")}</button>` : "";
}
function hotHint(ml, goal) {
  const w = wxNow();
  if (!w || !w.hotDay || w.night || ml >= goal + S.settings.bottleMl) return "";
  return `<p class="wx-hint">🥵 It's ${Math.max(w.max, w.temp)}° in ${esc(w.place || S.place || "")} today. Maybe one extra bottle? 💧</p>`;
}
function openWeatherSheet() {
  const w = wxNow();
  if (!w) return;
  const tf = (ms) => (ms ? new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: S.tz || "Africa/Cairo" }) : "");
  const where = w.place || S.place || "";
  openSheet({
    emoji: w.icon,
    title: `${cap(w.label)} in ${where}`,
    text: `Now ${w.temp}°${w.feels !== w.temp ? ` (feels like ${w.feels}°)` : ""} · today ${w.min}° to ${w.max}°`,
    buttons: [
      { html: `<div class="wx-sheet">${w.sunrise ? `<span>🌅 Sunrise ${tf(w.sunrise)}</span><span>🌇 Sunset ${tf(w.sunset)}</span>` : ""}
        <p>${esc(WX_TIPS[w.kind] || "")}</p></div>`, onClick: () => false },
      { label: "Close", cls: "link-btn" },
      { html: `<p class="muted tiny" style="text-align:center;margin:4px 0 0">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a></p>`, onClick: () => false },
    ],
  });
}
// a light, rare rain shower across the screen when it rains there (never in the way of a tap)
const wxFxOn = () => store.get("heba.wxfx", "on") !== "off";
let nextShower = 0;
function rainShower() {
  if (document.querySelector(".wx-rain") || document.hidden || $("#app").hidden) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "wx-rain";
  box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 34; i++) {
    const d = document.createElement("i");
    d.style.left = `${Math.random() * 100}%`;
    d.style.animationDelay = `${(Math.random() * 3.2).toFixed(2)}s`;
    d.style.animationDuration = `${(0.75 + Math.random() * 0.45).toFixed(2)}s`;
    d.style.opacity = (0.5 + Math.random() * 0.4).toFixed(2);
    box.appendChild(d);
  }
  document.body.appendChild(box);
  setTimeout(() => box.classList.add("out"), 4300);
  setTimeout(() => box.remove(), 5200);
}
setInterval(() => {
  const w = wxNow();
  if (!w || w.kind !== "rain" || !wxFxOn() || document.hidden) { nextShower = 0; return; }
  if (!nextShower) nextShower = Date.now() + 4000;
  if (Date.now() >= nextShower) { rainShower(); nextShower = Date.now() + (180 + Math.random() * 180) * 1000; }
}, 2000);
if (window.BBWeather) BBWeather.onChange(() => {
  const a = document.activeElement;
  if (S && tab === "today" && $("#sheet").hidden && !(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA"))) render();
});

function mealsCard() {
  const set = S.settings, L = S.log;
  const mains = set.meals.map((t, i) => ({ type: mealName(i), time: t })).filter((m) => m.type !== "Snack");
  const rows = mains.map((m) => {
    const e = L.meals.find((x) => x.type === m.type);
    return `<button class="meal ${e ? "done" : ""}" data-act="mealRow" data-type="${m.type}">
      <span class="p-emoji">${MEAL_EMOJI[m.type]}</span>
      <span class="meal-main"><span class="p-name">${m.type}</span><span class="meal-what">${e ? (e.what ? esc(e.what) : "Done 😋") : `around ${hhmmFmt(m.time)}`}</span></span>
      <span class="p-time">${e ? timeFmt(e.at) : ""}</span><span class="p-check">✓</span></button>`;
  }).join("");
  const others = L.meals.map((x, i) => ({ ...x, i })).filter((x) => !mains.some((m) => m.type === x.type));
  const chips = others.map((x) => `<button class="chip" data-act="mealEdit" data-i="${x.i}">${MEAL_EMOJI[x.type] || "🍪"} ${x.what ? esc(x.what) : x.type === "Meal" ? "Meal" : "Snack"} · ${timeFmt(x.at)}</button>`).join("");
  const left = mains.filter((m) => !L.meals.some((x) => x.type === m.type)).map((m) => m.type);
  return `
  <section class="card">
    <div class="card-head"><h2>🍽️ Meals</h2>${left.length ? `<span class="pill">${left.length} left</span>` : `<span class="pill done">All done 🎉</span>`}</div>
    ${rows}
    ${left.length && left.length < mains.length ? `<div class="muted tiny meals-left">Still to eat today: ${left.join(", ")} 🥺</div>` : ""}
    ${chips ? `<div class="snack-title">Snacks</div><div class="chips">${chips}</div>` : ""}
    <button class="set-btn snack-btn" data-act="snack">+ I had a snack 🍪</button>
  </section>`;
}

function moodCard() {
  const m = S.log.mood;
  if (!m) {
    return `<section class="card mood-card"><div class="card-head"><h2>How are you feeling, ${esc(nick)}?</h2></div>
      <div class="moods">${MOODS.map(([k, e, l]) => `<button class="mood-btn" data-act="mood" data-mood="${k}"><span>${e}</span>${l}</button>`).join("")}</div></section>`;
  }
  const [, e, l] = MOODS.find((x) => x[0] === m.mood) || MOODS[1];
  const saved = store.get("heba.moodReply", null);
  const reply = saved && saved.day === S.today && saved.mood === m.mood ? saved.text : pick(MOOD_REPLIES[m.mood] || MOOD_REPLIES.good).replace(/\{n\}/g, nick);
  if (!saved || saved.day !== S.today || saved.mood !== m.mood) store.set("heba.moodReply", { day: S.today, mood: m.mood, text: reply });
  return `<section class="card mood-card done">
    <div class="mood-done"><span class="mood-big">${e}</span>
      <div class="mood-text"><b>Feeling ${l.toLowerCase()} today</b><p>${esc(reply)}</p><div class="note-sign">— Omar 💌</div></div></div>
    <button class="soft-link" data-act="moodChange">Change how I feel</button></section>`;
}

function noteCard() {
  const ln = S && S.latestNote;
  if (ln && (!ln.read || omarNoteShown === ln.id)) {
    if (!ln.read && omarNoteShown !== ln.id) {
      omarNoteShown = ln.id;
      setTimeout(() => beeEvent("note", { id: ln.id }), 60);
      setTimeout(() => api({ action: "noteRead", id: ln.id }).catch(() => {}), 2500);
      setTimeout(() => hearts(["💌", "💕", "💖"], 10), 400);
    }
    return `<section class="note-card omar" data-act="note" aria-label="A note from Omar">
      <div class="note-top">💌 New note from Omar <span class="new-badge">NEW</span></div>
      <p class="note-msg" id="noteMsg">${esc(ln.text)}</p>
      <div class="note-sign">— Omar 💌 · ${timeFmt(ln.at)}</div>
      <button class="note-reply" data-act="sendNote">Reply 💌</button>
    </section>
    ${(S.omarNotes || []).length > 1 ? `<div style="text-align:center;margin:-6px 0 8px"><button class="note-more" data-act="omarNotes">💌 Read all ${S.omarNotes.length} notes Omar sent you</button></div>` : ""}`;
  }
  const many = (S && S.omarNotes || []).length;
  return `<section class="note-card" data-act="note" aria-label="A little note for you">
    <div class="note-top">💌 A little note for you</div>
    <p class="note-msg" id="noteMsg">${esc(note)}</p>
    <div class="note-sign">— Omar 💌</div>
  </section>
  ${many ? `<div style="text-align:center;margin:-6px 0 8px"><button class="note-more" data-act="omarNotes">💌 Read all ${many} note${many === 1 ? "" : "s"} Omar sent you</button></div>` : ""}`;
}

// ---------- Heba → Omar: kisses and notes ----------
async function loadSent(force) {
  if (!force && Date.now() - sentAt < 5000) return;
  sentAt = Date.now();
  try {
    const list = await rpcCall("heba_sent", { p_device: deviceId });
    if (Array.isArray(list)) {
      const changed = JSON.stringify(list) !== JSON.stringify(sent);
      sent = list; store.set("heba.sent", list);
      if (changed && tab === "today" && $("#sheet").hidden) { const el = $("#sendStatus"); if (el) el.innerHTML = sendStatus(); }
    }
  } catch { /* offline */ }
}
function sendStatus() {
  if (kissPending) return `😘 × ${kissPending}… sending`;
  const last = sent[0];
  if (!last) return "Kisses and notes land on Omar's page 💕";
  const what = last.kind === "sticker" ? "Your sticker 🌟" : last.kind === "kiss" ? `${last.count > 1 ? `${last.count} kisses` : "A kiss"} 😘` : "Your note ✍️";
  return `${what} · ${timeFmt(last.at)} · ${last.seen ? "<b>Omar saw it ✓</b>" : "on its way to Omar 💌"}`;
}
function sendCard() {
  return `<section class="card send-card"><div class="card-head"><h2>💌 Send Omar something</h2></div>
    <div class="send-row">
      <button class="send-btn kiss" data-act="kiss" aria-label="Send Omar a kiss"><span class="send-e">😘</span><span>Kiss</span><i class="kiss-count" id="kissCount" hidden></i></button>
      <button class="send-btn note" data-act="sendNote" aria-label="Write Omar a note"><span class="send-e">✍️</span><span>Note</span></button>
      <button class="send-btn stick" data-act="makeSticker" aria-label="Make Omar a sticker"><span class="send-e">🌟</span><span>Sticker</span></button>
    </div>
    <p class="muted tiny send-status" id="sendStatus">${sendStatus()}</p></section>`;
}
function kissFly(btn) {
  const r = btn.getBoundingClientRect(), fx = $("#fx");
  for (let i = 0; i < 3; i++) {
    const s = document.createElement("span");
    s.className = "kiss-fly"; s.textContent = ["💋", "😘", "💕"][i];
    s.style.left = `${r.left + r.width / 2 + (Math.random() - 0.5) * 40}px`;
    s.style.top = `${r.top + 10}px`;
    s.style.setProperty("--dx", `${(Math.random() - 0.5) * 90}px`);
    s.style.animationDelay = `${i * 0.06}s`;
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }
}
// taps in a row become one "× 5 kisses" send
function tapKiss(btn) {
  kissPending++;
  kissFly(btn);
  play("pop");
  const c = $("#kissCount");
  if (c) { c.hidden = false; c.textContent = `×${kissPending}`; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
  const st = $("#sendStatus"); if (st) st.innerHTML = sendStatus();
  clearTimeout(kissTimer);
  kissTimer = setTimeout(sendKisses, 1400);
}
async function sendKisses() {
  const n = Math.min(99, kissPending);
  if (!n) return;
  kissPending = 0;
  try {
    await rpcCall("heba_send", { p_device: deviceId, p_kind: "kiss", p_text: null, p_count: n });
    sent.unshift({ kind: "kiss", count: n, at: new Date().toISOString(), seen: null });
    toast(n > 1 ? `${n} kisses sent to Omar 😘💕` : "Kiss sent to Omar 😘💕", 2400);
    beeEvent("sent", { kind: "kiss", count: n });
    loadSent(true);
  } catch { kissPending += n; toast("Couldn't send, try again in a bit 🥺"); }
  const c = $("#kissCount"); if (c) c.hidden = true;
  const st = $("#sendStatus"); if (st) st.innerHTML = sendStatus();
}
// her own sticker maker (what she typed stays if she closes it or the send fails)
const MK_PAIRS = [["وحشتني", "يا حبيبي"], ["بحبك", "يا عمري"], ["صباح الخير", "يا قلبي"], ["تصبح على خير", "يا قمر"], ["فخورة بيك", "يا بطل"], ["شطور", "يا عمر"], ["كلمني", "وحشني صوتك"], ["شكراً", "يا حبيبي"]];
const mk = { shape: "heart", line1: "وحشتني", line2: "يا حبيبي" };
let mkBusy = false;
function openStickerMaker() {
  const draw = () => { const p = $("#mkPreview"); if (p) p.innerHTML = STK.svg(mk); };
  openSheet({
    emoji: "",
    title: "Make Omar a sticker 🌟",
    text: "",
    buttons: [
      { html: `<div class="mk"><div id="mkPreview">${STK.svg(mk)}</div>
        <div class="mk-shapes">${Object.keys(STK.SHAPES).map((k) => `<button data-mk-shape="${k}" class="${mk.shape === k ? "sel" : ""}" aria-label="${esc(STK.SHAPES[k].label)}">${STK.svg({ shape: k, line1: "", line2: "" })}</button>`).join("")}</div>
        <input class="sheet-input" id="mk1" dir="auto" maxlength="24" value="${esc(mk.line1)}" placeholder="الكلمة الكبيرة" aria-label="Big words">
        <input class="sheet-input" id="mk2" dir="auto" maxlength="24" value="${esc(mk.line2)}" placeholder="يا عمر" aria-label="Small words">
        <div class="mk-ideas">${MK_PAIRS.map((p, i) => `<button class="chip" data-mk-pair="${i}">${esc(p.join(" "))}</button>`).join("")}</div></div>`,
        onClick: (e) => {
          const sh = e.target.closest("[data-mk-shape]"), pr = e.target.closest("[data-mk-pair]");
          if (sh) {
            mk.shape = sh.dataset.mkShape;
            document.querySelectorAll("[data-mk-shape]").forEach((b) => b.classList.toggle("sel", b === sh));
            play("pop"); draw();
          } else if (pr) {
            [mk.line1, mk.line2] = MK_PAIRS[Number(pr.dataset.mkPair)];
            $("#mk1").value = mk.line1; $("#mk2").value = mk.line2; draw();
          }
          return false;
        } },
      { label: "Send to Omar 💌", onClick: () => {
        if (!mk.line1.trim()) { toast("Write a word on it first 🌟"); return false; }
        sendMySticker();
      } },
      { label: "Cancel", cls: "link-btn" },
    ],
  });
  for (const [id, key] of [["#mk1", "line1"], ["#mk2", "line2"]]) $(id).addEventListener("input", (e) => { mk[key] = e.target.value; draw(); });
}
async function sendMySticker() {
  if (mkBusy) return;
  mkBusy = true;
  const st = { ...mk };
  try {
    await rpcCall("heba_send_sticker", { p_device: deviceId, p_shape: st.shape, p_line1: st.line1, p_line2: st.line2 });
    sent.unshift({ kind: "sticker", text: st.line1, line2: st.line2, shape: st.shape, count: 1, at: new Date().toISOString(), seen: null });
    hearts(["🌟", "💌", "💕"], 12);
    toast("Sticker sent to Omar 🌟💌", 2400);
    beeEvent("sent", { kind: "sticker" });
    loadSent(true);
    const el = $("#sendStatus"); if (el) el.innerHTML = sendStatus();
  } catch { toast("Couldn't send it, your sticker is saved, try again 🥺", 3200); } finally { mkBusy = false; }
}
const NOTE_IDEAS = ["I miss you 🥺", "Call me? 📞", "I ate! 😋", "Thinking of you 💭", "Proud of you 💕", "Good night 🌙", "Good morning ☀️", "I love you 💖"];
function openSendNote() {
  openSheet({
    emoji: "✍️",
    title: "A note for Omar",
    text: "It lands on his page 💌",
    buttons: [
      { html: `<div class="send-note">
        <textarea id="sendNoteIn" maxlength="500" rows="4" dir="auto" placeholder="Write anything…"></textarea>
        <div class="send-ideas">${NOTE_IDEAS.map((t) => `<button class="chip" data-idea="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>`,
        onClick: (e) => {
          const c = e.target.closest("[data-idea]");
          if (c) { const ta = $("#sendNoteIn"); ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + c.dataset.idea; ta.focus(); }
          return false;
        } },
      { label: "Send to Omar 💌", onClick: () => {
        const ta = $("#sendNoteIn"), text = ta ? ta.value.trim() : "";
        if (!text) { toast("Write something first 💌"); return false; }
        sendNote(text);
      } },
      { label: "Cancel", cls: "link-btn" },
    ],
  });
  setTimeout(() => { const ta = $("#sendNoteIn"); if (ta) ta.focus(); }, 350);
}
async function sendNote(text) {
  try {
    await rpcCall("heba_send", { p_device: deviceId, p_kind: "note", p_text: text, p_count: 1 });
    sent.unshift({ kind: "note", text, count: 1, at: new Date().toISOString(), seen: null });
    hearts(["💌", "💕", "💖"], 12);
    toast("Note sent to Omar 💌", 2400);
    beeEvent("sent", { kind: "note" });
    loadSent(true);
    if (tab === "today" && $("#sheet").hidden) { const st = $("#sendStatus"); if (st) st.innerHTML = sendStatus(); }
  } catch { toast("Couldn't send it, try again in a bit 🥺", 3000); openSendNote(); const ta = $("#sendNoteIn"); if (ta) ta.value = text; }
}

function medsCard() {
  const set = S.settings;
  if (!set.medsOn || !set.meds.length) return "";
  const rows = set.meds.map((m) => {
    const done = !!S.log.meds[m.name];
    return `<button class="med ${done ? "done" : ""}" data-act="med" data-name="${esc(m.name)}" aria-pressed="${done}">
      <span class="p-emoji">💊</span><span class="p-name">${esc(m.name)}</span>
      <span class="p-time">${done ? `taken ${timeFmt(S.log.meds[m.name])}` : hhmmFmt(m.time)}</span><span class="p-check">✓</span></button>`;
  }).join("");
  return `<section class="card"><div class="card-head"><h2>💊 Take care</h2></div>${rows}</section>`;
}

function prayerCard() {
  const L = S.log, now = Date.now();
  const paused = S.prayersPaused;
  const np = nextPrayer();
  const prayed = PRAYERS.filter((p) => L.prayers[p]).length;
  const rows = PRAYERS.map((p) => {
    const t = Date.parse(S.prayerTimes[p]);
    const done = !!L.prayers[p];
    if (paused && !done) {
      return `<div class="prayer paused"><span class="p-emoji">${PRAYER_EMOJI[p]}</span><span class="p-name">${p}</span>
        <span class="p-time">${timeFmt(S.prayerTimes[p])}</span><span class="p-check"></span></div>`;
    }
    const cls = ["prayer", done && "done", !paused && !np.tomorrow && np.p === p && "next", t > now && !done && "future"].filter(Boolean).join(" ");
    return `<button class="${cls}" data-act="prayer" data-p="${p}" aria-pressed="${done}">
      <span class="p-emoji">${PRAYER_EMOJI[p]}</span><span class="p-name">${p}</span>
      <span class="p-time">${timeFmt(S.prayerTimes[p])}</span><span class="p-check">✓</span></button>`;
  }).join("");
  const pauseBox = paused
    ? `<div class="pause-box"><b>Taking a little break 🌸</b><span class="muted">Prayer reminders are paused until ${dayLabel(S.settings.prayerPauseUntil)}. They'll come back by themselves.</span>
        <button class="soft-link" data-act="resume">Turn them back on now</button></div>`
    : "";
  return `
  <section class="card">
    <div class="card-head"><h2>🤲 Prayers</h2>${paused ? `<span class="pill">Paused 🌸</span>` : `<span class="pill" id="nextPill">${np.p} ${untilText(np.t - now)}</span>`}</div>
    ${pauseBox}
    <div class="prayers">${rows}</div>
    ${!paused && prayed === 5 ? `<div class="all-done">All 5 done today, mashallah 🤍</div>` : ""}
    <div class="muted tiny" style="margin-top:10px;text-align:center">Times for ${esc(S.place)}${paused ? "" : " · tap a prayer to mark it"}</div>
    ${!paused && S.settings.prayersOn ? `<button class="soft-link" data-act="pauseSheet">Taking a break? Pause reminders 🌸</button>` : ""}
  </section>`;
}

function viewToday() {
  let banner = "";
  if (!S.subscribed || (pushSupported && Notification.permission !== "granted")) {
    if (isIOS && !isStandalone) {
      banner = `<div class="banner"><div class="b-emoji">🏠</div><div class="b-text"><b>Add me to your home screen</b>so I can send you reminders</div><button class="small-btn" data-act="showInstall">How?</button></div>`;
    } else if (pushSupported) {
      banner = `<div class="banner"><div class="b-emoji">🔔</div><div class="b-text"><b>Turn on my reminders</b>for water, food, prayers and vitamins</div><button class="small-btn" data-act="enable">Turn on</button></div>`;
    }
  }

  return `
  <header class="hello">
    <div class="when">${greeting()}</div>
    <h1><button class="nick" data-act="nick">${esc(cap(nick))}</button> 💕</h1>
    <div class="date">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${wxChip()}</div>
  </header>
  ${noteCard()}
  ${sendCard()}
  ${banner}
  ${moodCard()}
  ${waterCard()}
  ${mealsCard()}
  ${medsCard()}
  ${prayerCard()}
  <p class="love">made with 💗 just for Heba 🐝</p>`;
}

function viewHistory() {
  const goal = S.settings.waterGoalMl;
  const byDay = Object.fromEntries((S.history || []).map((h) => [h.day, h]));
  const days = [];
  const [y, m, d] = S.today.split("-").map(Number);
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    const key = dt.toISOString().slice(0, 10);
    const h = key === S.today
      ? { water_ml: S.log.water_ml, meals: S.log.meals.length, prayers: PRAYERS.filter((p) => S.log.prayers[p]).length, mood: S.log.mood && S.log.mood.mood }
      : byDay[key] || { water_ml: 0, meals: 0, prayers: 0 };
    const name = i === 0 ? "Today" : i === 1 ? "Yesterday" : dt.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    days.push({ key, name, ...h, water_ml: h.water_ml || 0 });
  }
  let streak = 0;
  for (const dd of days.slice(1)) { if (dd.water_ml >= goal) streak++; else break; }
  if (days[0].water_ml >= goal) streak++;
  const weekMl = days.reduce((a, dd) => a + dd.water_ml, 0);
  const rows = days.map((dd) => `
    <div class="day-row">
      <div class="day-name">${dd.name} ${dd.mood ? (MOODS.find((x) => x[0] === dd.mood) || [])[1] || "" : ""}</div>
      <div class="day-stats"><span>💧 ${fmtMl(dd.water_ml)}</span><span>🍽️ ${dd.meals}</span><span>🤲 ${dd.prayers ? `${dd.prayers}/5` : "–"}</span></div>
      <div class="bar"><i style="width:${Math.min(100, (dd.water_ml / goal) * 100).toFixed(0)}%"></i></div>
    </div>`).join("");
  return `
  <header class="hello"><div class="when">Your week</div><h1>Look at you, <span class="nick">${esc(nick)}</span> 🥰</h1></header>
  ${streak >= 2 ? `<div class="card streak">🔥 ${streak} days in a row of reaching ${fmtMl(goal)}!</div>` : ""}
  <div class="card streak">💧 ${fmtMl(weekMl)} this week · that's ${fmtBottleCount(weekMl / S.settings.bottleMl)} bottles!</div>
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
  const bottleOpts = [330, 350, 400, 500, 600, 700, 750, 1000, 1200].concat(s.bottleMl).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b)
    .map((v) => `<option value="${v}" ${v === s.bottleMl ? "selected" : ""}>${fmtMl(v)}</option>`).join("");
  const medRows = s.meds.map((m, i) => `
    <div class="med-row">
      <input type="text" value="${esc(m.name)}" maxlength="30" data-med="name" data-idx="${i}" aria-label="Name">
      <input type="time" value="${m.time}" data-med="time" data-idx="${i}" aria-label="Time">
      <button class="x-btn" data-act="medDel" data-idx="${i}" aria-label="Remove">✕</button>
    </div>`).join("");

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
    ${perm === "denied" ? `<p class="muted tiny">Reminders are blocked. Turn them on in iPhone Settings → Notifications → Bumble Bee.</p>` : ""}
  </section>

  <section class="card">
    <div class="card-head"><h2>💧 Water</h2></div>
    ${sw("waterOn", "Water reminders", "they stop once you reach your goal")}
    <div class="set-row"><label>Daily goal<span class="hint">${fmtBottleCount(s.waterGoalMl / s.bottleMl)} bottles</span></label>
      <div class="stepper"><button data-act="goal" data-d="-250">−</button><b class="wide">${fmtMl(s.waterGoalMl)}</b><button data-act="goal" data-d="250">+</button></div></div>
    <div class="set-row"><label>My bottle holds</label><select data-set="bottleMl">${bottleOpts}</select></div>
    <div class="set-row"><label>Remind me every</label><select data-set="waterEvery">${everyOpts}</select></div>
    ${timeRow("wake", "I wake up at ☀️", s.wake)}
    ${timeRow("sleep", "I go to sleep at 🌙", s.sleep)}
  </section>

  <section class="card">
    <div class="card-head"><h2>🍽️ Meals</h2></div>
    ${sw("mealsOn", "Meal reminders", "skipped if you already logged that meal")}
    ${s.meals.map((t, i) => timeRow("meals", mealNames[i] || "Meal", t, i)).join("")}
  </section>

  <section class="card">
    <div class="card-head"><h2>💊 Vitamins & medicine</h2></div>
    ${sw("medsOn", "Daily reminders", s.medsOn ? "plus one check-in an hour later if you forget" : "turn this on whenever you're ready 💊")}
    ${medRows}
    ${s.meds.length < 3 ? `<button class="set-btn" data-act="medAdd">+ Add another</button>` : ""}
  </section>

  <section class="card">
    <div class="card-head"><h2>🤲 Prayers</h2></div>
    ${sw("prayersOn", "Prayer time reminders")}
    ${sw("fajrOn", "Wake me up for Fajr 🌅")}
    ${sw("prayerNudge", "Check on me if I forget", "45 min later, only if you didn't mark it")}
    <div class="set-row"><label>Pause reminders<span class="hint">${S.prayersPaused ? `paused until ${dayLabel(s.prayerPauseUntil)}` : "for days you're taking a break 🌸"}</span></label>
      ${S.prayersPaused ? `<button class="small-btn" data-act="resume">Resume</button>` : `<button class="small-btn" data-act="pauseSheet">Pause</button>`}</div>
    <div class="set-row"><label>City</label><select data-act="city">${cityOpts}</select></div>
    <div class="set-row"><label>Calculation</label><select data-set="method">${methods}</select></div>
  </section>

  <section class="card">
    ${sw("nightOn", "Bedtime reminder 🌙", "at your sleep time: put the phone down + a little recap of your day")}
  </section>

  <section class="card">
    <div class="set-row"><label for="s-bumble">Bumble 🐝<span class="hint">your little bee who floats around and looks at you</span></label>
      <span class="switch"><input type="checkbox" id="s-bumble" data-bee-toggle ${window.BumbleBoot && !window.BumbleBoot.enabled() ? "" : "checked"}><span></span></span></div>
    <div class="set-row"><label for="s-bumble-snd">His little sounds 🔊<span class="hint">chirps and giggles (quiet when your phone is on silent)</span></label>
      <span class="switch"><input type="checkbox" id="s-bumble-snd" data-bee-sound ${window.BumbleSound && !window.BumbleSound.enabled() ? "" : "checked"}><span></span></span></div>
    <div class="set-row"><label for="s-wxfx">Weather effects 🌧️<span class="hint">rain drops on the screen now and then when it rains in ${esc(S.place || "your town")}</span></label>
      <span class="switch"><input type="checkbox" id="s-wxfx" data-wx-fx ${wxFxOn() ? "checked" : ""}><span></span></span></div>
    <p class="muted tiny" style="margin:8px 0 0">Bumble dresses for the real weather where you are · weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a></p>
  </section>

  <section class="card omar-sees">
    💌 <b>Omar can see your day</b> (water, meals, vitamins, mood and prayers) so he can cheer you on. He never sees your break days.
  </section>

  <p class="footer-note">Made with 💗 just for Heba<br>Reminders keep working even when the app is closed.</p>`;
}

function render(opts = {}) {
  if (S && window.BBWeather) BBWeather.setPlace(S.lat, S.lon, S.place);
  // Omar can change her water goal from his page: tell her once when it changes
  if (S && S.settings && typeof S.settings.waterGoalMl === "number") {
    const seen = store.get("heba.goalSeen", 2000);
    if (seen !== S.settings.waterGoalMl) {
      store.set("heba.goalSeen", S.settings.waterGoalMl);
      setTimeout(() => toast(`Omar set your water goal to ${fmtMl(S.settings.waterGoalMl)} 💧 You can change it in Settings`, 4500), 1500);
    }
  }
  if (S && !couponsAt) { couponsAt = 1; setTimeout(() => loadCoupons(true), 1500); }
  if (S && !sentAt) { sentAt = 1; setTimeout(() => loadSent(true), 1800); }
  if (!S) {
    $("#view").innerHTML = `<header class="hello"><div class="when">${greeting()}</div><h1><span class="nick">${esc(cap(nick))}</span> 💕</h1><div class="date">Getting your day ready… 🌸</div></header>`;
    return;
  }
  const v = $("#view");
  if (tab === "today") v.innerHTML = viewToday();
  else if (tab === "history") v.innerHTML = viewHistory();
  else if (tab === "stickers") { v.innerHTML = viewStickers(); loadProgress(); loadCoupons(); }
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
    const focused = document.activeElement;
    if (tab === "settings" && !(focused && focused.tagName === "INPUT" && focused.type === "text")) render();
    else if (tab === "today") render();
  };
  if (immediate) go(); else saveTimer = setTimeout(go, 700);
}
function patchSettings(p, immediate = false) {
  Object.assign(S.settings, p);
  const settings = { ...(pendingSettings.settings || {}), ...p };
  saveSettings({ settings }, immediate);
}

function openPauseSheet() {
  const choose = (n) => {
    const until = addDays(S.today, n - 1);
    S.prayersPaused = true;
    patchSettings({ prayerPauseUntil: until }, true);
    render();
    toast(`Okay ${nick}, take care of yourself 🌸 Back on ${dayLabel(addDays(until, 1))}`, 3500);
  };
  openSheet({
    emoji: "🌸",
    title: "Pause prayer reminders?",
    text: "No prayer reminders or check-ins during these days. They'll come back on their own.",
    buttons: [
      { html: `<div class="grid2"><button class="opt-btn" data-n="3">3 days</button><button class="opt-btn" data-n="5">5 days</button><button class="opt-btn" data-n="7">7 days</button><button class="opt-btn" data-n="10">10 days</button></div>`, onClick: (e) => { const b = e.target.closest("[data-n]"); if (!b) return false; choose(Number(b.dataset.n)); } },
      { label: "Never mind", cls: "link-btn" },
    ],
  });
}

document.addEventListener("change", (e) => {
  const el = e.target;
  if (!S) return;
  if (el.matches && el.matches("[data-wx-fx]")) { store.set("heba.wxfx", el.checked ? "on" : "off"); toast(el.checked ? "Rain drops on 🌧️" : "Rain drops off", 1400); return; }
  if (el.dataset.med) {
    const i = Number(el.dataset.idx);
    const meds = S.settings.meds.map((m) => ({ ...m }));
    if (!meds[i]) return;
    if (el.dataset.med === "name") meds[i].name = el.value.trim().slice(0, 30) || "Vitamins";
    if (el.dataset.med === "time" && /^\d{2}:\d{2}$/.test(el.value)) meds[i].time = el.value;
    patchSettings({ meds });
    return;
  }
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
  if (key === "waterEvery" || key === "bottleMl") { patchSettings({ [key]: Number(el.value) }); render(); return; }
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
    beeEvent("tab", { tab });
    return;
  }
  const act = t.dataset.act;
  if (act === "enable") { enableReminders(); return; }
  if (act === "showInstall") { $("#install").hidden = false; $("#app").hidden = true; $("#tabs").hidden = true; return; }
  if (!S) return;
  if (act === "water") log("water", { ml: Number(t.dataset.ml) });
  else if (act === "unwater") { if (S.log.drinks.length) log("unwater"); }
  else if (act === "mealRow") openMealSheet(t.dataset.type);
  else if (act === "snack") openMealSheet("Snack");
  else if (act === "mealEdit") openMealSheet(null, Number(t.dataset.i));
  else if (act === "mood") log("mood", { mood: t.dataset.mood });
  else if (act === "sticker") { const st = (S.stickers || []).find((x) => x.id === Number(t.dataset.id)); if (st) openStickerSheet(st, false); }
  else if (act === "ach") openAchSheet(t.dataset.kind);
  else if (act === "wx") openWeatherSheet();
  else if (act === "kiss") tapKiss(t);
  else if (act === "sendNote") openSendNote();
  else if (act === "makeSticker") openStickerMaker();
  else if (act === "coupon") { const c = (coupons || []).find((x) => x.id === Number(t.dataset.id)); if (c) openCouponSheet(c, false); }
  else if (act === "omarNotes") openOmarNotes();
  else if (act === "moodChange") log("mood", { mood: "" });
  else if (act === "prayer") {
    const p = t.dataset.p;
    const done = !S.log.prayers[p];
    if (done && Date.parse(S.prayerTimes[p]) > Date.now() + 10 * 60000) { toast(`It's not ${p} time yet, ${nick} 🙈`); return; }
    log("prayer", { prayer: p, done });
  } else if (act === "med") {
    const name = t.dataset.name;
    log("med", { name, done: !S.log.meds[name] });
  } else if (act === "note") {
    omarNoteShown = -1;
    note = nextNote();
    play("pop");
    render();
    const m = $("#noteMsg");
    if (m) { m.classList.remove("swap"); void m.offsetWidth; m.classList.add("swap"); }
  } else if (act === "nick") {
    nick = pick(NICKS.filter((n) => n !== nick));
    play("pop");
    render();
    beeEvent("nick");
    const n = document.querySelector(".hello .nick");
    if (n) n.classList.add("bounce");
  } else if (act === "goal") {
    const g = clamp(S.settings.waterGoalMl + Number(t.dataset.d), 500, 5000);
    store.set("heba.goalSeen", g); // her own change: no "Omar set…" message
    play("pop");
    patchSettings({ waterGoalMl: g });
    render();
  } else if (act === "pauseSheet") {
    openPauseSheet();
  } else if (act === "resume") {
    S.prayersPaused = false;
    patchSettings({ prayerPauseUntil: "" }, true);
    play("pop");
    render();
    toast(`Welcome back, ${nick} 🤍`, 2200);
  } else if (act === "medAdd") {
    const meds = S.settings.meds.map((m) => ({ ...m }));
    const names = ["Iron", "Omega 3", "Medicine"];
    meds.push({ name: names.find((n) => !meds.some((m) => m.name === n)) || "Medicine", time: "20:00" });
    patchSettings({ meds: meds.slice(0, 3) });
    render();
  } else if (act === "medDel") {
    const meds = S.settings.meds.filter((_, i) => i !== Number(t.dataset.idx));
    patchSettings({ meds });
    render();
  } else if (act === "test") {
    api({ action: "test" })
      .then((r) => toast(r.status >= 200 && r.status < 300 ? "Sent! Look at the top of your screen 💌" : "Hmm, that didn't arrive 🥺 Try turning reminders off and on", 4000))
      .catch(() => toast("Couldn't reach the server 🥺"));
  }
});

// ---------- stickers ----------
function stickerDate(st) {
  return new Date(st.created_at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}
function stickerKind(st) { const k = String(st.kind); return /^(prayers-)?ach-/.test(k) ? "ach" : k.split("-")[0]; }
const ACH = () => window.BBAchievements || { CATS: [], LIST: [], byKind: {} };

// ---------- challenge progress ----------
async function loadProgress(force) {
  if (progressBusy || (!force && Date.now() - progressAt < 3000)) return;
  progressBusy = true; progressAt = Date.now();
  try {
    const res = await fetch(RPC + "heba_progress", {
      method: "POST", headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_device: deviceId }),
    });
    const m = res.ok ? await res.json() : null;
    if (m && typeof m === "object" && !Array.isArray(m)) {
      const changed = JSON.stringify(m) !== JSON.stringify(progress);
      progress = m; store.set("heba.progress", m);
      if (changed && tab === "stickers" && $("#sheet").hidden) render();
    }
  } catch { /* offline: keep the last numbers */ } finally { progressBusy = false; }
}
function achValue(a) { return progress && typeof progress[a.metric] === "number" ? progress[a.metric] : null; }
const UNIT_WORDS = { days: ["day", "days"], "in a row": ["day in a row", "days in a row"], L: ["liter", "liters"], meals: ["meal", "meals"],
  times: ["time", "times"], prayers: ["prayer", "prayers"], bottles: ["bottle", "bottles"] };
const unitWord = (a, n) => (UNIT_WORDS[a.unit] || [a.unit, a.unit])[n === 1 ? 0 : 1];

function achTile(a, st) {
  if (st) return `<button class="ach-tile got" data-act="sticker" data-id="${st.id}">${STK.svg(st)}<span class="ach-name">${esc(a.title)}</span></button>`;
  const v = achValue(a);
  const pct = v === null ? 0 : Math.min(100, Math.round((v / a.target) * 100));
  return `<button class="ach-tile" data-act="ach" data-kind="${esc(a.kind)}"><span class="ach-art">${STK.svg({ shape: a.shape, line1: "", line2: "" })}<i class="ach-lock">🔒</i></span>
    <span class="ach-name">${esc(a.title)}</span><span class="ach-bar"><i style="width:${pct}%"></i></span>
    <span class="ach-num">${v === null ? "&nbsp;" : v >= a.target ? "ready ✨" : `${v}/${a.target}`}</span></button>`;
}

function openAchSheet(kind) {
  const a = ACH().byKind[kind];
  if (!a) return;
  const v = achValue(a);
  const pct = v === null ? 0 : Math.min(100, Math.round((v / a.target) * 100));
  const left = v === null ? null : a.target - v;
  const line = v === null ? "Keep going, it's counting 🐝"
    : left <= 0 ? "You did it! It unlocks the next time you log something 🐝"
    : `${Math.min(v, a.target)} of ${a.target} ${unitWord(a, a.target)} · ${left} more to go 💪`;
  openSheet({
    emoji: "",
    title: `🔒 ${a.title}`,
    text: a.desc,
    buttons: [
      { html: `<div class="ach-sheet"><span class="ach-art big">${STK.svg({ shape: a.shape, line1: "", line2: "" })}<i class="ach-lock">🔒</i></span>
        <span class="ach-bar big"><i style="width:${pct}%"></i></span><p class="ach-line">${esc(line)}</p>
        <p class="muted tiny">What it says is a surprise from Omar 💌</p></div>`, onClick: () => false },
      { label: "Close", cls: "link-btn" },
    ],
  });
}

// ---------- love coupons from Omar ----------
async function rpcCall(fn, args) {
  const res = await fetch(RPC + fn, { method: "POST", headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const d = await res.json().catch(() => null);
  if (!res.ok) throw new Error((d && d.message) || `HTTP ${res.status}`);
  return d;
}
async function loadCoupons(force) {
  if (couponsBusy || (!force && Date.now() - couponsAt < 3000)) return;
  couponsBusy = true; couponsAt = Date.now();
  try {
    const list = await rpcCall("heba_coupons", { p_device: deviceId });
    if (Array.isArray(list)) {
      const changed = JSON.stringify(list) !== JSON.stringify(coupons);
      coupons = list; store.set("heba.coupons", list);
      if (changed && tab === "stickers" && $("#sheet").hidden) render();
      celebrateNewCoupons();
    }
  } catch { /* offline: keep the last list */ } finally { couponsBusy = false; }
}
const cpState = (c) => (c.done ? "done" : c.requested ? "sent" : c.earned ? "ready" : "locked");
const cpDate = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
// a new coupon unlocked (a challenge, or a gift from Omar): show it once, after any sticker popups
function celebrateNewCoupons() {
  if (!coupons || couponWait) return;
  const seen = new Set(store.get("heba.couponsSeen", []));
  const fresh = coupons.find((c) => c.earned && !c.requested && !seen.has(c.id));
  if (!fresh) return;
  if (celebrating || !$("#sheet").hidden || $("#app").hidden) { couponWait = true; setTimeout(() => { couponWait = false; celebrateNewCoupons(); }, 2500); return; }
  seen.add(fresh.id); store.set("heba.couponsSeen", [...seen]);
  play("pop"); hearts();
  openCouponSheet(fresh, true);
  beeEvent("coupon", { what: "new" });
}
function couponTicket(c) {
  const st = cpState(c);
  let sub, right;
  if (st === "locked") {
    const a = c.unlock && ACH().byKind[c.unlock];
    const v = a ? achValue(a) : null;
    sub = a ? `🔒 ${esc(a.title)}` : "🎁 A gift from Omar, whenever he wants";
    right = a && v !== null ? `<span class="cp-side"><span class="ach-bar"><i style="width:${Math.min(100, Math.round((v / a.target) * 100))}%"></i></span>${Math.min(v, a.target)}/${a.target}</span>` : `<span class="cp-side">🔒</span>`;
  } else if (st === "ready") { sub = esc(c.details || "From Omar 💌"); right = `<span class="cp-side cp-go">Use 💌</span>`; }
  else if (st === "sent") { sub = "Sent to Omar, he's on it 💌"; right = `<span class="cp-side">⏳</span>`; }
  else { sub = `Used ${cpDate(c.done)} ✓`; right = `<span class="cp-side">✅</span>`; }
  return `<button class="cp ${st}" data-act="coupon" data-id="${c.id}"><span class="cp-emoji">${esc(c.emoji)}</span><span class="cp-txt"><b>${esc(c.title)}</b><small>${sub}</small></span>${right}</button>`;
}
function couponsCard() {
  if (!coupons || !coupons.length) return "";
  const order = { ready: 0, sent: 1, locked: 2, done: 3 };
  const list = coupons.slice().sort((a, b) => order[cpState(a)] - order[cpState(b)]);
  const got = coupons.filter((c) => c.earned).length;
  return `<section class="card cp-card"><div class="card-head"><h2>🎟️ Love coupons</h2><span class="ach-count">${got}/${coupons.length}</span></div>
    <p class="muted tiny" style="margin:-4px 0 10px">From Omar 💌 Finish challenges to unlock them, then use them whenever you want</p>
    <div class="cp-list">${list.map(couponTicket).join("")}</div></section>`;
}
async function useCoupon(c) {
  try {
    const list = await rpcCall("heba_use_coupon", { p_device: deviceId, p_id: c.id });
    if (Array.isArray(list)) { coupons = list; store.set("heba.coupons", list); }
    render(); hearts(); play("pop");
    toast("Sent to Omar! He'll make it happen 💌", 3200);
    beeEvent("coupon", { what: "used" });
  } catch { toast("Couldn't send it, try again in a bit 🥺"); }
}
function openCouponSheet(c, isNew) {
  const st = cpState(c);
  if (st === "ready") {
    openSheet({
      emoji: c.emoji,
      title: isNew ? "A love coupon from Omar! 🎟️" : c.title,
      text: isNew ? `${c.title}${c.details ? ": " + c.details : ""}` : c.details,
      buttons: [
        { label: "Use it now 💌", onClick: () => { useCoupon(c); } },
        { label: isNew ? "Save it for later" : "Not yet", cls: "link-btn" },
      ],
    });
  } else if (st === "locked") {
    const a = c.unlock && ACH().byKind[c.unlock];
    const v = a ? achValue(a) : null;
    const pct = a && v !== null ? Math.min(100, Math.round((v / a.target) * 100)) : 0;
    openSheet({
      emoji: c.emoji,
      title: `🔒 ${c.title}`,
      text: c.details,
      buttons: [
        { html: `<div class="ach-sheet">${a ? `<p class="ach-line">Unlocks with: ${esc(a.title)}</p><p class="muted tiny" style="margin:0">${esc(a.desc)}</p>
          <span class="ach-bar big"><i style="width:${pct}%"></i></span>${v !== null ? `<p class="muted tiny" style="margin:4px 0 0">${Math.min(v, a.target)} of ${a.target}</p>` : ""}`
          : `<p class="ach-line">Omar will give you this one himself 🎁</p>`}</div>`, onClick: () => false },
        { label: "Close", cls: "link-btn" },
      ],
    });
  } else {
    openSheet({
      emoji: c.emoji,
      title: c.title,
      text: st === "sent" ? "You used this one. Omar knows, and he's on it 💌" : `Used on ${cpDate(c.done)}. Hope it was the best 💕`,
      buttons: [{ label: "Close", cls: "link-btn" }],
    });
  }
}

function viewStickers() {
  const list = (S.stickers || []);
  const A = ACH();
  const showPrayers = !S.settings || S.settings.prayersOn !== false;
  const daily = list.filter((st) => stickerKind(st) !== "ach");
  const earned = {};
  for (const st of list) if (stickerKind(st) === "ach") earned[st.kind] = st;
  const all = A.LIST.filter((a) => showPrayers || a.cat !== "prayers");
  const got = all.filter((a) => earned[a.kind]).length;
  const counts = {};
  for (const st of daily) counts[stickerKind(st)] = (counts[stickerKind(st)] || 0) + 1;
  const collect = STK.KINDS.map((k) => `<div class="collect-item ${counts[k.type] ? "" : "locked"}">
      ${STK.svg({ shape: k.shape, line1: "", line2: "" })}${k.label}${counts[k.type] ? ` <b>×${counts[k.type]}</b>` : ""}</div>`).join("");
  const cats = A.CATS.filter((c) => showPrayers || c.id !== "prayers").map((c) => {
    const items = all.filter((a) => a.cat === c.id);
    const n = items.filter((a) => earned[a.kind]).length;
    return `<section class="card ach-cat"><div class="card-head"><h2>${c.label}</h2><span class="ach-count">${n}/${items.length}</span></div>
      <div class="ach-grid">${items.map((a) => achTile(a, earned[a.kind])).join("")}</div></section>`;
  }).join("");
  const album = list.map((st) => `<button data-act="sticker" data-id="${st.id}">${STK.svg(st)}
      <small class="${st.source === "omar" ? "from" : ""}">${st.source === "omar" ? "from Omar 💌" : stickerDate(st)}</small></button>`).join("");
  return `
  <header class="hello"><div class="when">My stickers</div><h1>${list.length ? `${list.length} sticker${list.length === 1 ? "" : "s"}, ${esc(nick)} ✨` : `Your album is waiting ✨`}</h1></header>
  ${couponsCard()}
  <section class="card ach-top"><div class="card-head"><h2>🏆 Challenges</h2><span class="ach-count">${got}/${all.length}</span></div>
    <span class="ach-bar big"><i style="width:${all.length ? Math.round((got / all.length) * 100) : 0}%"></i></span>
    <p class="muted tiny" style="text-align:center;margin:8px 0 0">Every challenge hides a sticker 🔒 Finish it to unlock it and see what it says 💌</p></section>
  ${cats}
  <section class="card"><div class="card-head"><h2>🌟 Every-day stickers</h2></div><div class="collect">${collect}</div>
    <p class="muted tiny" style="text-align:center;margin:10px 0 0">Earn these again and again by reaching your water goal, eating all your meals, praying all 5, and keeping your streaks going 🐝</p></section>
  <section class="card"><div class="card-head"><h2>📒 My album</h2></div>${album ? `<div class="album">${album}</div>` : `<p class="muted" style="text-align:center">Your first sticker is one glass of water away 💧</p>`}</section>`;
}

function openStickerSheet(st, isNew) {
  const fromOmar = st.source === "omar";
  const buttons = [{ html: STK.svg(st, "big-sticker"), onClick: () => false }];
  if (isNew) buttons.push({ label: "Add to my album ✨", onClick: () => { play("pop"); } });
  buttons.push({ label: "Save or share 📲", cls: isNew ? "set-btn" : "big-btn", onClick: () => {
    STK.share(st).then((r) => { if (r === "downloaded") toast("Saved 📲"); }).catch(() => toast("Couldn't save it 🥺"));
  } });
  if (!fromOmar && !st.sent) {
    buttons.push({ label: "Send it to Omar 💌", cls: "set-btn", onClick: () => {
      st.sent = true;
      api({ action: "stickerToOmar", id: st.id }).then(() => { hearts(["💌", "💕", "🐝"], 12); toast("Sent to Omar 💌 He's going to smile so much", 3200); })
        .catch(() => toast("Couldn't send it 🥺 Try again"));
    } });
  } else if (st.sent) buttons.push({ html: `<p class="muted tiny">💌 You sent this one to Omar</p>`, onClick: () => false });
  buttons.push({ label: isNew ? "Later" : "Close", cls: "link-btn" });
  openSheet({
    emoji: "",
    title: isNew ? (fromOmar ? "Omar sent you a sticker! 💌" : stickerKind(st) === "ach" ? "Challenge unlocked! 🏆" : "New sticker! 🎉")
      : (fromOmar ? `From Omar 💌 · ${stickerDate(st)}` : `You earned this on ${stickerDate(st)} ✨`),
    text: (isNew && !fromOmar) || stickerKind(st) === "ach" ? stickerReason(st) : "",
    buttons,
  });
}

function stickerReason(st) {
  const k = stickerKind(st);
  if (k === "ach") {
    const a = ACH().byKind[st.kind];
    return a ? `${a.title} ✅ ${a.desc}` : "You finished a challenge! 🏆";
  }
  return {
    water: `You reached your water goal, ${nick}! 💧`, meals: "You ate all your meals today 😋", prayers: "All 5 prayers today, mashallah 🤍",
    perfect: "A perfect day! Water, meals and everything 👑", streak: "Water goal 3 days in a row 🔥", week: "A whole week of water goals!! 🐝🏆",
    welcome: "Welcome to Bumble Bee 💕", hello: "Surprise! Stickers are here. Earn more by taking care of yourself 🐝",
  }[k] || "";
}

let celebrating = false;
function celebrateNewStickers() {
  if (!S || celebrating || !$("#sheet").hidden || $("#app").hidden) return;
  const st = (S.stickers || []).filter((x) => !x.seen && !stickerShown.has(x.id)).pop(); // oldest unseen first
  if (!st) return;
  celebrating = true;
  stickerShown.add(st.id);
  hearts(st.source === "omar" ? ["💌", "💕", "💖"] : ["🌟", "✨", "💖", "🐝"], 18);
  play("meal");
  openStickerSheet(st, true);
  api({ action: "stickersSeen", ids: [st.id] }).catch(() => {});
  const waitClose = setInterval(() => {
    if ($("#sheet").hidden) {
      clearInterval(waitClose); celebrating = false; beeEvent("sticker", { kind: st.kind, source: st.source }); setTimeout(celebrateNewStickers, 2200);
      if (stickerKind(st) === "ach") setTimeout(() => loadCoupons(true), 2600); // a challenge may have unlocked a coupon
    }
  }, 400);
}

function openOmarNotes() {
  const notes = (S.omarNotes || []);
  openSheet({
    emoji: "💌",
    title: "All your notes from Omar",
    buttons: [
      { html: `<div class="notes-list">${notes.map((n) => `<div>${esc(n.text)}<small>${new Date(n.at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></div>`).join("")}</div>`, onClick: () => false },
      { label: "Close", cls: "link-btn" },
    ],
  });
}

// ---------- bottom sheet ----------
function openSheet({ emoji, title, text, buttons }) {
  const sh = $("#sheet");
  $("#sheetEmoji").textContent = emoji;
  $("#sheetTitle").textContent = title;
  const tx = $("#sheetText");
  tx.hidden = !text;
  tx.textContent = text || "";
  const box = $("#sheetBtns");
  box.innerHTML = "";
  for (const b of buttons) {
    const wrap = document.createElement("div");
    if (b.html) wrap.innerHTML = b.html;
    else {
      const btn = document.createElement("button");
      btn.className = b.cls || "big-btn";
      btn.textContent = b.label;
      wrap.appendChild(btn);
    }
    wrap.addEventListener("click", (e) => {
      if (!e.target.closest("button")) return;
      const keepOpen = b.onClick ? b.onClick(e) === false : false;
      if (!keepOpen) sh.hidden = true;
    });
    box.appendChild(wrap);
  }
  sh.hidden = false;
}
$("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") e.currentTarget.hidden = true; });

function openMealSheet(type, index) {
  const L = S.log;
  let entryIndex = index;
  if (type && type !== "Snack") entryIndex = L.meals.findIndex((x) => x.type === type);
  const entry = entryIndex >= 0 && entryIndex !== undefined ? L.meals[entryIndex] : null;
  const t = type || (entry && entry.type) || "Snack";
  const label = t === "Meal" ? "meal" : t.toLowerCase();
  const foods = t === "Snack" ? SNACKS : FOODS;
  const input = `<input class="sheet-input" id="mealText" maxlength="80" placeholder="${t === "Snack" ? "e.g. a banana 🍌" : "e.g. koshari 😋"}" value="${entry && entry.what ? esc(entry.what) : ""}">
    <div class="food-chips">${foods.map((f) => `<button class="chip food" data-food="${esc(f)}">${esc(f)}</button>`).join("")}</div>`;
  const save = () => {
    const text = ($("#mealText").value || "").trim();
    if (entry && t !== "Snack" && t !== "Meal") log("meal", { type: t, text });
    else if (entry) { log("unmeal", { index: entryIndex }).then(() => log("meal", { type: t === "Meal" ? "Snack" : t, text })); }
    else log("meal", { type: t, text });
  };
  const buttons = [
    { html: input, onClick: (e) => { const c = e.target.closest("[data-food]"); if (c) { const i = $("#mealText"); i.value = i.value ? `${i.value}, ${c.dataset.food}` : c.dataset.food; } return false; } },
    { label: entry ? "Save ✏️" : `I ate ${t === "Snack" ? "a snack" : label}! 😋`, onClick: save },
  ];
  if (entry) buttons.push({ label: "Remove it ↩︎", cls: "link-btn", onClick: () => log("unmeal", { index: entryIndex }) });
  else buttons.push({ label: "Not yet 🙈", cls: "link-btn", onClick: t === "Snack" ? undefined : notYet });
  openSheet({
    emoji: MEAL_EMOJI[t] || "🍽️",
    title: entry ? `Your ${label}${entry.what ? "" : " 😋"}` : t === "Snack" ? `What did you snack on, ${nick}? 🍪` : `What did you have for ${label}, ${nick}?`,
    text: entry ? `Logged at ${timeFmt(entry.at)}. You can change what you ate.` : "Type it or tap below (you can also leave it empty)",
    buttons,
  });
}

const notYet = () => toast(pick(["Okay, but don't forget 😤💕", "I'll remind you again 👀", "Pleaaase do it soon 🥺"]), 2400);

// "did you…?" sheet, opened from a notification
function askFromNotification(kind, params) {
  if (!S) { setTimeout(() => askFromNotification(kind, params), 600); return; }
  if (kind === "water") {
    const b = S.settings.bottleMl;
    openSheet({
      emoji: "💧", title: `How much did you drink, ${nick}?`,
      buttons: [
        { html: `<div class="water-btns"><button class="wbtn" data-ml="${SIP_ML}"><span class="e">💧</span>Sips<small>${fmtMl(SIP_ML)}</small></button><button class="wbtn" data-ml="${Math.round(b / 2)}">${btnBottle(0.5)}½ bottle<small>${fmtMl(Math.round(b / 2))}</small></button><button class="wbtn main" data-ml="${b}">${btnBottle(1)}Full bottle<small>${fmtMl(b)}</small></button></div>`,
          onClick: (e) => { const btn = e.target.closest("[data-ml]"); if (!btn) return false; log("water", { ml: Number(btn.dataset.ml) }); } },
        { label: "Not yet 🙈", cls: "link-btn", onClick: notYet },
      ],
    });
  } else if (kind === "meal") {
    const m = params.get("m") || "Snack";
    if (m !== "Snack" && S.log.meals.some((x) => x.type === m)) return;
    openMealSheet(["Breakfast", "Lunch", "Dinner"].includes(m) ? m : "Snack");
  } else if (kind === "note") {
    tab = "today"; render(); window.scrollTo({ top: 0 });
  } else if (kind === "stickers") {
    tab = "stickers"; render(); window.scrollTo({ top: 0 });
  } else if (kind === "prayer") {
    const prayer = params.get("p");
    if (!PRAYERS.includes(prayer) || S.log.prayers[prayer] || S.prayersPaused) return;
    openSheet({ emoji: PRAYER_EMOJI[prayer], title: `Did you pray ${prayer}, ${nick}? 🤍`, buttons: [
      { label: "Yes, alhamdulillah 🤲", onClick: () => log("prayer", { prayer, done: true }) }, { label: "Not yet 🙈", cls: "link-btn", onClick: notYet }] });
  } else if (kind === "med") {
    const m = S.settings.meds[Number(params.get("i"))];
    if (!m || S.log.meds[m.name]) return;
    openSheet({ emoji: "💊", title: `Did you take your ${m.name.toLowerCase()}, ${nick}?`, buttons: [
      { label: "Yes, I took it! 💊", onClick: () => log("med", { name: m.name, done: true }) }, { label: "Not yet 🙈", cls: "link-btn", onClick: notYet }] });
  }
}

function handleDeepLink(url) {
  try {
    const u = new URL(url, location.href);
    const d = u.searchParams.get("do");
    if (d) askFromNotification(d, u.searchParams);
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
  note = nextNote();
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
    nick = pick(NICKS.filter((n) => n !== nick));
    note = nextNote();
    if (tab === "today") render();
    if (S && S.today && !pending) refresh();
  }
});
setInterval(() => {
  const pill = $("#nextPill");
  if (pill && S && tab === "today") { const np = nextPrayer(); pill.textContent = `${np.p} ${untilText(np.t - Date.now())}`; }
}, 30000);

document.addEventListener("visibilitychange", () => { if (!document.hidden && S) { loadCoupons(true); loadSent(true); } });
