/* Bumble Lab: temporary preview strip (faces, hop test, safe-spot map, slow-mo). Not for Heba's app. */
(() => {
  const css = `
  .bb-dev{position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:2147483600;
    font:700 13px ui-rounded,"SF Pro Rounded",system-ui,sans-serif;color:#fff;pointer-events:auto}
  .bb-dev .bb-dev-panel{background:rgba(44,34,30,.86);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:18px;
    padding:8px 8px 9px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
  .bb-dev .bb-dev-row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
  .bb-dev .bb-dev-row::-webkit-scrollbar{display:none}
  .bb-dev .bb-dev-row+.bb-dev-row{margin-top:6px}
  .bb-dev button{flex:none;border:0;border-radius:12px;padding:7px 10px;font:inherit;color:#2C221E;background:#FFF8E7}
  .bb-dev button.on{background:#F6B93B}
  .bb-dev .bb-dev-ttl{flex:none;align-self:center;padding:0 4px 0 2px;color:#F6B93B}
  .bb-dev .bb-dev-info{opacity:.75;font-weight:600;font-size:11px;padding:4px 4px 0}
  .bb-dev .bb-dev-pill{display:none;border:0;border-radius:50%;width:30px;height:30px;font-size:15px;padding:0;background:rgba(44,34,30,.55);box-shadow:0 6px 16px rgba(0,0,0,.2)}
  .bb-dev.min .bb-dev-panel{display:none}
  .bb-dev.min{right:auto;left:2px;top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 92px)}
  .bb-dev.min .bb-dev-pill{display:block}`;
  const faces = [["normal", "🙂 normal"], ["happy", "😆 happy"], ["sad", "🥺 sad"], ["sleepy", "😴 sleepy"], ["dizzy", "😵‍💫 dizzy"], ["blush", "☺️ blush"]];

  function init() {
    const B = window.Bumble;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const d = document.createElement("div");
    d.className = "bb-dev" + (sessionStorage.getItem("bbDevOpen") === "1" ? "" : " min");
    d.innerHTML = `
      <button class="bb-dev-pill" data-d="open" aria-label="Open Bumble Lab">🐝</button>
      <div class="bb-dev-panel">
        <div class="bb-dev-row"><span class="bb-dev-ttl">🐝 Lab</span>${faces.map(([k, l]) => `<button data-face="${k}">${l}</button>`).join("")}</div>
        <div class="bb-dev-row">
          <button data-d="hop">👆 Tap near him</button>
          <button data-d="home">🏠 Fly home</button>
          <button data-d="map">🗺️ Safe spots</button>
          <button data-d="slow">🐢 Slow-mo</button>
          <button data-d="min">▴ Hide</button>
        </div>
        <div class="bb-dev-row">
          <button data-d="tap">👆 Tap him</button>
          <button data-d="sulk">😤 5 taps</button>
          <button data-d="hug">🤗 Hug 2s</button>
          <button data-d="pet">✋ Pet</button>
          <button data-d="bed">💤 Bed</button>
          <button data-d="toss">🌀 Toss</button>
        </div>
        <div class="bb-dev-row">
          <button data-hobby="drawing">🎨 Draw</button>
          <button data-hobby="training">🏋️ Train</button>
          <button data-hobby="vibing">🎧 Vibe</button>
          <button data-hobby="snacking">🧃 Snack</button>
          <button data-hobby="tidying">🧹 Tidy</button>
          <button data-d="catch">👀 Catch him</button>
        </div>
        <div class="bb-dev-row">
          <button data-hobby="bottle">💧 Bottle</button>
          <button data-hobby="butterfly">🦋 Butterfly</button>
          <button data-hobby="reading">📖 Book</button>
          <button data-hobby="bubbles">🫧 Bubbles</button>
          <button data-hobby="juggling">🟡 Juggle</button>
          <button data-hobby="watering">🌱 Flower</button>
          <button data-hobby="magic">🎩 Magic</button>
        </div>
        <div class="bb-dev-row">
          <button data-hobby="cousin">🐝 Cousin</button>
          <button data-hobby="stuck">🙃 Stuck</button>
          <button data-hobby="hiccups">😮 Hiccups</button>
          <button data-hobby="kiss">😘 Kiss</button>
          <button data-hobby="heartdraw">💗 Heart</button>
          <button data-hobby="askhug">🤗 Ask hug</button>
          <button data-hobby="welcomeBack">🚪 Welcome back</button>
          <button data-hobby="gentle">🌷 Gentle</button>
          <button data-hobby="milestone">🎉 7 days</button>
        </div>
        <div class="bb-dev-row"><span class="bb-dev-ttl">Sky</span>
          <button data-wx="real">📍 Real</button><button data-wx="rain">🌧️ Rain</button><button data-wx="cold">🥶 Cold</button><button data-wx="hot">🥵 Hot</button>
          <button data-wx="windy">💨 Wind</button><button data-wx="dusty">🌪️ Dust</button><button data-wx="fog">🌫️ Fog</button><button data-wx="sunny">☀️ Sun</button>
          <button data-wx="clear">🌙 Night</button><button data-wx="cloudy">☁️ Cloudy</button>
        </div>
        <div class="bb-dev-row"><span class="bb-dev-ttl">Weather</span>
          <button data-hobby="wx_shake">☔ Shake</button><button data-hobby="wx_feel">🌧️ Feel</button><button data-hobby="wx_fan">🍃 Fan</button>
          <button data-hobby="wx_sip">💧 Sip</button><button data-hobby="wx_cocoa">☕ Cocoa</button><button data-hobby="wx_shiver">🥶 Brrr</button>
          <button data-hobby="wx_gust">💨 Gust</button><button data-hobby="wx_goggles">🥽 Goggles</button><button data-hobby="wx_shades">😎 Shades</button>
          <button data-hobby="wx_moon">🌙 Moon</button>
        </div>
        <div class="bb-dev-row"><span class="bb-dev-ttl">Reacts</span>
          <button data-hobby="rx_cheers">🥂 Cheers</button><button data-hobby="rx_goal">🎉 Goal</button><button data-hobby="rx_over">🐳 Extra</button>
          <button data-hobby="rx_oops">🙈 Oops</button><button data-hobby="rx_nom">😋 Nom</button><button data-hobby="rx_pray">🤲 Pray</button>
          <button data-hobby="rx_great">🥰 Great</button><button data-hobby="rx_comfort">🤍 Sad</button><button data-hobby="rx_tired">😴 Tired</button>
          <button data-hobby="rx_flex">💪 Vitamins</button><button data-hobby="rx_mail">💌 Mail</button><button data-hobby="rx_clap">👏 Sticker</button>
          <button data-hobby="rx_party">👑 Perfect</button><button data-hobby="rx_review">📅 Week</button><button data-hobby="rx_morning">☀️ Morning</button>
          <button data-hobby="rx_late">🌙 Late</button>
        </div>
        <div class="bb-dev-info" id="bbInfo">Fake data · touch anywhere and he looks at your finger</div>
      </div>`;
    document.body.appendChild(d);
    const info = d.querySelector("#bbInfo");
    const mark = () => d.querySelectorAll("[data-face]").forEach((b) => b.classList.toggle("on", (window.BumbleArt.ALIASES[b.dataset.face] || b.dataset.face) === B.expression));
    mark();
    d.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.face) { B.setExpression(b.dataset.face); mark(); return; }
      if (b.dataset.hobby) { B.startHobbyNow(b.dataset.hobby, false); return; }
      if (b.dataset.wx && window.BBWeather) {
        window.BBWeather.force(b.dataset.wx === "real" ? null : b.dataset.wx);
        d.querySelectorAll("[data-wx]").forEach((x) => x.classList.toggle("on", x === b));
        const w = window.BBWeather.now();
        info.textContent = w ? `Sky: ${w.icon} ${w.label}, ${w.temp}° (feels ${w.feels}°)` : "No weather yet";
        return;
      }
      const a = b.dataset.d;
      if (a === "min") { d.classList.add("min"); sessionStorage.setItem("bbDevOpen", "0"); }
      if (a === "open") { d.classList.remove("min"); sessionStorage.setItem("bbDevOpen", "1"); }
      if (a === "home") B.flyHome();
      if (a === "map") { B.debugMap = !B.debugMap; b.classList.toggle("on", B.debugMap); B.findSpot({}); B.drawMap(); }
      if (a === "slow") { const on = !b.classList.contains("on"); b.classList.toggle("on", on); B.setTimeScale(on ? 0.25 : 1); }
      if (a === "catch") B.noticeHobby();
      if (a === "tap") B.tap();
      if (a === "sulk") B.sulk();
      if (a === "hug") { const [x, y] = B.bee.center(); B.startHug(x, y); setTimeout(() => B.endHug(), 2000); }
      if (a === "pet") { B.startPet(); setTimeout(() => B.endPet(), 1800); }
      if (a === "bed") B.bedTap();
      if (a === "toss") { B.mode = "toss"; B.bee.flight = null; B.bee.tossed = { vx: 1500, vy: -700 }; B.bee.force("dizzy"); }
      if (a === "hop") {
        const bee = B.bee;
        const x = bee.x + bee.w * (Math.random() < 0.5 ? -0.1 : 1.1), y = bee.y + bee.h * 0.5;
        const dot = document.createElement("div");
        dot.style.cssText = `position:fixed;left:${x - 14}px;top:${y - 14}px;width:28px;height:28px;border-radius:50%;background:rgba(255,111,156,.35);border:2px solid #ff6f9c;z-index:2147483500;pointer-events:none;transition:opacity .6s,transform .6s`;
        document.body.appendChild(dot);
        requestAnimationFrame(() => { dot.style.opacity = 0; dot.style.transform = "scale(1.8)"; });
        setTimeout(() => dot.remove(), 700);
        B.bee.lookAtPoint(x, y);
        B.dodge(x, y);
      }
    });
    B.on("dodge", (e) => { info.textContent = e.to ? `Hopped away ✓ (screen check took ${Math.round(B.lastScan.ms)} ms)` : "Nowhere safe to go — stayed put"; });
    B.on("relocate", (e) => { info.textContent = `Moved because: ${e.reason}${e.blocked ? " (was over a button)" : ""}`; });
  }
  window.BumbleDev = { init };
})();
