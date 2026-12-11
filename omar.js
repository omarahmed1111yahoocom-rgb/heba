/* Omar's private page: see Heba's day and send her love notes 💌 */
"use strict";

const API = "https://jnxwejzqcecwemmdihuw.supabase.co/functions/v1/heba";
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const MEAL_EMOJI = { Breakfast: "🥐", Lunch: "🍝", Dinner: "🍲", Snack: "🍪", Meal: "🍽️" };
const MOODS = { great: ["🥰", "great"], good: ["🙂", "good"], meh: ["😐", "meh"], sad: ["😢", "sad"], tired: ["😫", "tired"] };
const QUICK = ["Drink your water 😤💧", "I miss you 🥺", "Proud of you 💕", "Did you eat? 🍝", "Good morning my girl ☀️", "Sleep well, little bee 🌙"];

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mealName = (i) => ["Breakfast", "Lunch", "Dinner"][i] || "Snack";
function fmtMl(ml) { ml = Math.round(ml || 0); return ml < 1000 ? `${ml} ml` : `${(ml / 1000).toFixed(2).replace(/\.?0+$/, "")} L`; }

// the secret key lives in the link (#k=...), remembered on this phone
const key = (() => {
  const m = location.hash.match(/k=([\w-]+)/);
  try {
    if (m) { localStorage.setItem("omar.key", m[1]); return m[1]; }
    return localStorage.getItem("omar.key") || "";
  } catch { return m ? m[1] : ""; }
})();

let D = null; // last data from the server
let draft = "";
const STK = window.BBStickers;
const stk = { shape: "star", line1: "شطورة", line2: "يا هبة" };
const PAIRS = [["شطورة", "يا هبة"], ["وحشتيني", "يا بطبوطة"], ["بحبك", "يا كتكوتة"], ["مية مية", "يا فراولتي"], ["ملكة", "يا بنوتي"],
  ["نحلتي", "الشطورة"], ["قمر", "يا صغنونتي"], ["بطلة", "يا بنتي"], ["اشربي ميتك", "يا بطاطتي"], ["تصبحي على خير", "يا بطتي"]];

function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
function hearts() {
  const fx = $("#fx");
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("span");
    s.textContent = ["💌", "💕", "💖", "🐝"][i % 4];
    s.style.left = `${Math.random() * 100}%`;
    s.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
    s.style.setProperty("--rot", `${(Math.random() - 0.5) * 80}deg`);
    s.style.animationDelay = `${Math.random() * 0.4}s`;
    fx.appendChild(s); setTimeout(() => s.remove(), 2500);
  }
}

async function api(body) {
  const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, key }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  D = data;
  return data;
}

function tf(iso, tz) {
  try { return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date(iso)); }
  catch { return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
}
function ago(iso) {
  if (!iso) return "never";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}
function dayName(day, today, i) {
  if (i === 0) return "Today";
  if (i === 1) return "Yesterday";
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
}

function render() {
  const v = $("#view");
  if (!key) { v.innerHTML = `<header class="hello"><h1>This page needs your secret link 🔒</h1></header>`; return; }
  if (!D) return;
  const H = D.heba;
  if (!H) {
    v.innerHTML = `<header class="hello"><div class="when">Hi Omar 👋</div><h1>Heba hasn't opened Bumble Bee yet 🐝</h1>
      <div class="date">Send her the link and come back here after she sets it up 💌</div></header>`;
    return;
  }
  const tz = H.tz, L = H.log, s = H.settings;
  const goal = s.waterGoalMl;
  const behind = (H.waterExpected || 0) - L.water_ml;
  const pace = L.water_ml >= goal ? "Goal reached 🎉" : behind <= 100 ? "On track ✨" : `${fmtMl(Math.round(behind / 50) * 50)} behind 🥺`;

  const mood = L.mood && MOODS[L.mood.mood];
  const mains = s.meals.map((t, i) => ({ type: mealName(i), time: t })).filter((m) => m.type !== "Snack");
  const mealRows = mains.map((m) => {
    const e = L.meals.find((x) => x.type === m.type);
    return `<div class="o-row"><span class="e">${MEAL_EMOJI[m.type]}</span><span class="n">${m.type}<small>${e ? (e.what ? esc(e.what) : "ate it 😋") : "not yet"}</small></span>
      <span class="r">${e ? `<span class="ok">✓</span> ${tf(e.at, tz)}` : `<span class="no">○</span>`}</span></div>`;
  }).join("");
  const snacks = L.meals.filter((x) => !mains.some((m) => m.type === x.type));
  const snackRows = snacks.map((x) => `<div class="o-row"><span class="e">${MEAL_EMOJI[x.type] || "🍪"}</span><span class="n">${x.type === "Meal" ? "Meal" : "Snack"}<small>${x.what ? esc(x.what) : ""}</small></span><span class="r">${tf(x.at, tz)}</span></div>`).join("");
  const medRows = s.medsOn ? s.meds.map((m) => {
    const t = L.meds[m.name];
    return `<div class="o-row"><span class="e">💊</span><span class="n">${esc(m.name)}</span><span class="r">${t ? `<span class="ok">✓</span> ${tf(t, tz)}` : `<span class="no">○</span> not yet`}</span></div>`;
  }).join("") : "";
  const prayers = H.prayersHidden ? "" : `<section class="card"><div class="card-head"><h2>🤲 Prayers</h2><span class="pill">${PRAYERS.filter((p) => L.prayers[p]).length}/5</span></div>
    <div class="prayer-dots">${PRAYERS.map((p) => `<span class="${L.prayers[p] ? "y" : ""}">${L.prayers[p] ? "✓ " : ""}${p}</span>`).join("")}</div></section>`;

  const byDay = Object.fromEntries((H.history || []).map((h) => [h.day, h]));
  const [y, m, d] = H.today.split("-").map(Number);
  const week = Array.from({ length: 7 }, (_, i) => {
    const key2 = new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10);
    const h = byDay[key2] || { water_ml: 0, meals: 0, prayers: null, mood: null };
    return `<div class="day-row"><div class="day-name">${dayName(key2, H.today, i)} ${h.mood && MOODS[h.mood] ? MOODS[h.mood][0] : ""}</div>
      <div class="day-stats"><span>💧 ${fmtMl(h.water_ml)}</span><span>🍽️ ${h.meals}</span>${h.prayers === null || h.prayers === undefined ? "" : `<span>🤲 ${h.prayers}/5</span>`}</div>
      <div class="bar"><i style="width:${Math.min(100, ((h.water_ml || 0) / goal) * 100).toFixed(0)}%"></i></div></div>`;
  }).join("");

  const notes = (D.notes || []).map((n) => `<div class="sent"><p>${esc(n.text)}</p>
    <small>${new Date(n.at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })} · ${n.read_at ? "💕 Seen" : n.push_status >= 200 && n.push_status < 300 ? "📲 Delivered" : "📥 Waiting for her to open the app"}</small></div>`).join("");

  const stickers = H.stickers || [];
  const fromHeba = stickers.filter((x) => x.sent);
  const stickerCard = `<section class="card">
    <div class="card-head"><h2>🌟 Make her a sticker</h2></div>
    <div class="shapes">${Object.keys(STK.SHAPES).map((k) => `<button data-shape="${k}" class="${stk.shape === k ? "sel" : ""}" aria-label="${STK.SHAPES[k].label}">${STK.svg({ shape: k, line1: "", line2: "" })}</button>`).join("")}</div>
    <input class="stk-in" id="stk1" maxlength="24" value="${esc(stk.line1)}" placeholder="الكلمة الكبيرة">
    <input class="stk-in" id="stk2" maxlength="24" value="${esc(stk.line2)}" placeholder="يا هبة">
    <div class="pairs">${PAIRS.map((p, i) => `<button data-pair="${i}">${esc(p[0])} ${esc(p[1])}</button>`).join("")}</div>
    <div id="stkPreview">${STK.svg(stk)}</div>
    <button class="big-btn" id="stkSend">Send sticker 🌟</button>
  </section>`;
  const fromHebaCard = fromHeba.length ? `<section class="card"><div class="card-head"><h2>💌 Stickers she sent you</h2></div>
    <div class="album">${fromHeba.map((x) => `<div>${STK.svg(x)}</div>`).join("")}</div></section>` : "";
  const albumCard = stickers.length ? `<section class="card"><div class="card-head"><h2>🌟 Her sticker album</h2><span class="pill">${stickers.length}</span></div>
    <div class="album">${stickers.slice(0, 12).map((x) => `<div>${STK.svg(x)}<small style="display:block;text-align:center" class="muted">${x.source === "omar" ? "from you" : new Date(x.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}</small></div>`).join("")}</div></section>` : "";

  const devs = (D.devices || []).filter((x) => x.days_used > 0 || x.subscribed);
  const picker = devs.length > 1 ? `<section class="card"><div class="card-head"><h2>📱 Which phone is Heba's?</h2></div>
    <p class="muted tiny">More than one phone has used the app (maybe you tested it). Tap Heba's:</p>
    ${devs.map((x) => `<button class="dev ${x.selected ? "sel" : ""}" data-dev="${x.id}"><b>${x.selected ? "✓ " : ""}Phone first opened ${new Date(x.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}, ${new Date(x.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</b><br>
      active ${ago(x.last_seen)} · reminders ${x.subscribed ? "on" : "off"} · used ${x.days_used} day${x.days_used === 1 ? "" : "s"}</button>`).join("")}</section>` : "";

  v.innerHTML = `
  <header class="hello">
    <div class="when">Hi Omar 👋</div>
    <h1>Here's Heba's day 🐝</h1>
    <div class="date">Last opened ${ago(D.heba.lastSeen)} · reminders ${H.subscribed ? "on ✅" : "not on yet"} · times in her time zone</div>
  </header>

  <section class="card">
    <div class="card-head"><h2>💌 Send her a note</h2></div>
    <textarea class="note-in" id="noteIn" maxlength="300" placeholder="Write something sweet... it pops up on her phone">${esc(draft)}</textarea>
    <div class="quick">${QUICK.map((q) => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <button class="big-btn" id="sendBtn">Send 💌</button>
  </section>

  ${stickerCard}
  ${fromHebaCard}

  <section class="card">
    <div class="card-head"><h2>💭 Mood</h2></div>
    ${mood ? `<div class="o-row"><span class="e" style="font-size:34px;width:44px">${mood[0]}</span><span class="n">Feeling ${mood[1]}<small>checked in at ${tf(L.mood.at, tz)}</small></span></div>`
      : `<p class="muted">She hasn't checked in today yet.</p>`}
  </section>

  <section class="card">
    <div class="card-head"><h2>💧 Water</h2><span class="pill">${pace}</span></div>
    <div class="amount">${fmtMl(L.water_ml)}<small> / ${fmtMl(goal)}</small></div>
    <div class="bigbar"><i style="width:${Math.min(100, (L.water_ml / goal) * 100).toFixed(0)}%"></i></div>
    <div class="muted tiny">${(L.drinks || []).length ? `Last drink ${tf(L.drinks[L.drinks.length - 1].at, tz)}` : "No water logged yet today"}</div>
  </section>

  <section class="card">
    <div class="card-head"><h2>🍽️ Meals</h2></div>
    ${mealRows}${snackRows}
  </section>

  ${medRows ? `<section class="card"><div class="card-head"><h2>💊 Vitamins</h2></div>${medRows}</section>` : ""}
  ${prayers}

  <section class="card"><div class="card-head"><h2>📅 Her week</h2></div>${week}</section>

  ${albumCard}
  ${notes ? `<section class="card"><div class="card-head"><h2>💌 Notes you sent</h2></div>${notes}</section>` : ""}
  ${picker}
  <p class="footer-note">This page is just for you. Don't share the link 🔒<br>It refreshes by itself every minute.</p>`;
}

async function load() {
  try { await api({ action: "partner" }); render(); }
  catch (e) {
    $("#view").innerHTML = `<header class="hello"><h1>${e.message === "wrong link" ? "This link isn't right 🔒" : "Couldn't load 🥺"}</h1>
      <div class="date">${e.message === "wrong link" ? "Use the exact link you were given." : "Check your internet and pull to refresh."}</div></header>`;
  }
}

document.addEventListener("input", (e) => {
  if (e.target.id === "noteIn") draft = e.target.value;
  if (e.target.id === "stk1" || e.target.id === "stk2") {
    stk.line1 = $("#stk1").value; stk.line2 = $("#stk2").value;
    $("#stkPreview").innerHTML = STK.svg(stk);
  }
});
document.addEventListener("click", async (e) => {
  const q = e.target.closest("[data-q]");
  if (q) { const t = $("#noteIn"); t.value = t.value ? `${t.value} ${q.dataset.q}` : q.dataset.q; draft = t.value; return; }
  const sh = e.target.closest("[data-shape]");
  if (sh) { stk.shape = sh.dataset.shape; document.querySelectorAll("[data-shape]").forEach((b) => b.classList.toggle("sel", b === sh)); $("#stkPreview").innerHTML = STK.svg(stk); return; }
  const pr = e.target.closest("[data-pair]");
  if (pr) { [stk.line1, stk.line2] = PAIRS[Number(pr.dataset.pair)]; $("#stk1").value = stk.line1; $("#stk2").value = stk.line2; $("#stkPreview").innerHTML = STK.svg(stk); return; }
  if (e.target.id === "stkSend") {
    if (!stk.line1.trim()) { toast("Write a word on the sticker first 🌟"); return; }
    e.target.disabled = true; e.target.textContent = "Sending… 🌟";
    try { await api({ action: "partnerSticker", ...stk }); render(); hearts(); toast("Sticker sent! It just popped up on her phone 🌟💌", 3500); }
    catch (err) { toast(err.message === "Heba hasn't opened the app yet" ? "Heba hasn't opened the app yet 🥺" : "Couldn't send it, try again 🥺"); e.target.disabled = false; e.target.textContent = "Send sticker 🌟"; }
    return;
  }
  const dv = e.target.closest("[data-dev]");
  if (dv) { try { await api({ action: "partnerSelect", id: dv.dataset.dev }); render(); toast("Got it 💕"); } catch { toast("Couldn't save 🥺"); } return; }
  if (e.target.id === "sendBtn") {
    const text = ($("#noteIn").value || "").trim();
    if (!text) { toast("Write something sweet first 💕"); return; }
    e.target.disabled = true; e.target.textContent = "Sending… 💌";
    try {
      await api({ action: "partnerNote", text });
      draft = "";
      render(); hearts();
      const last = (D.notes || [])[0];
      toast(last && last.push_status >= 200 && last.push_status < 300 ? "Sent! It just popped up on her phone 💌" : "Saved! She'll see it next time she opens the app 💌", 3500);
    } catch (err) {
      toast(err.message === "Heba hasn't opened the app yet" ? "Heba hasn't opened the app yet 🥺" : "Couldn't send, try again 🥺");
      e.target.disabled = false; e.target.textContent = "Send 💌";
    }
  }
});

load();
setInterval(() => { const a = document.activeElement; if (document.visibilityState === "visible" && !(a && ["noteIn", "stk1", "stk2"].includes(a.id))) load(); }, 60000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });
