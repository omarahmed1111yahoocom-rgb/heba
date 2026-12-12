/* Bumble 🐝 and the weather where Heba is (from BBWeather).
   What he wears: an umbrella in the rain, a scarf when it's chilly, antennae blown about on windy days.
   Little weather moments (they run like his hobbies, so all his safety rules still apply):
   shaking off rain, a raindrop on the head, fanning himself with a leaf, sipping water, cocoa, shivering,
   getting pushed by a gust, goggles in dust or fog, heart sunglasses in the sun, and the moon at night. */
(() => {
  const H = window.BumbleHobbies;
  const ART = window.BumbleArt;
  if (!H || !ART) return;
  const INK = "#2C221E", CREAM = "#FFF8E7", PINK = "#FF8FB4";
  const NS = "http://www.w3.org/2000/svg";
  const add = (parent, html, before) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; parent.insertBefore(g, before || null); return g; };
  const ease = (cur, target, dt, speed) => cur + (target - cur) * (1 - Math.exp(-dt * speed));
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const place = (g, x, y, rot = 0, sc = 1) => g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
  const paw = H.paw;
  const W = () => (window.BBWeather && window.BBWeather.now()) || null;
  const kindIs = (...k) => { const w = W(); return !!w && k.includes(w.kind); };

  // ── a few new faces ──
  const base = ART.EXPRESSIONS.normal;
  Object.assign(ART.EXPRESSIONS, {
    wx_hot: { ...base, lidTop: 0.36, lidBottom: 0.08, lidTilt: 8, mouth: "open", cheeks: 1, antSpread: 34, antCurl: 26, hover: 0.45, wing: 0.5, gaze: [0, 0.3] },
    wx_cold: { ...base, lidTop: 0.14, lidBottom: 0.16, mouth: "grit", cheeks: 0.95, antSpread: -10, antCurl: -18, hover: 0.35, wing: 0.4 },
    wx_cozy: { ...base, squint: 1, mouth: "cat", cheeks: 1, antSpread: -6, antCurl: -12, hover: 0.5, wing: 0.6 },
    wx_cool: { ...base, mouth: "smile", cheeks: 0.6, antSpread: -8, antCurl: -10, hover: 0.6, wing: 0.7 },
    wx_wet: { ...base, eyeScale: 1.08, pupil: 1.2, mouth: "o", brows: 1, antSpread: 26, antCurl: 30, extraShine: 1, gaze: [0, -0.9] },
    wx_dreamy: { ...base, lidTop: 0.22, lidBottom: 0.1, mouth: "cat", cheeks: 0.8, antSpread: -4, antCurl: -8, hover: 0.5, wing: 0.55, extraShine: 1, gaze: [-0.45, -0.85] },
  });

  // ── what he wears ──
  const L = 128; // umbrella shaft length (viewBox units)
  const drop = `<path d="M0 -4 C -3 0, -3 3.5, 0 4 C 3 3.5, 3 0, 0 -4Z" fill="#BDEBFF" stroke="#7FB7E6" stroke-width="1"/>`;
  const UMBRELLA = `
    <path d="M0 4 V${-L}" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M0 4 V${-L}" stroke="#C9A27A" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M0 4 v4 a5 5 0 0 1 -10 0" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M0 4 v4 a5 5 0 0 1 -10 0" fill="none" stroke="${PINK}" stroke-width="2.1" stroke-linecap="round"/>
    <g class="bbw-canopy">
      <path d="M-54 0 C -52 -30, -26 -40, 0 -40 C 26 -40, 52 -30, 54 0 q -9 -7 -18 0 q -9 -7 -18 0 q -9 -7 -18 0 q -9 -7 -18 0 q -9 -7 -18 0 q -9 -7 -18 0Z" fill="${PINK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-18 0 C -16 -22, -10 -36, 0 -40 C 10 -36, 16 -22, 18 0 q -9 -7 -18 0 q -9 -7 -18 0Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-44 -10 C -40 -24, -30 -32, -18 -35" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <circle cy="-42" r="3.4" fill="${INK}"/>
    </g>
    <g class="bbw-drops">${[0, 1, 2].map(() => `<g opacity="0">${drop}</g>`).join("")}</g>`;
  const SCARF = `
    <path d="M113 146 C 117 157, 119 167, 116 179 L 129 177 C 131 165, 127 152, 123 144Z" fill="${PINK}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M116 159 L 127 157 M117 169 L 129 167" stroke="${CREAM}" stroke-width="3.4"/>
    <path d="M118 179 v5 M122.5 178.5 v5 M127 178 v5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M57 133 C 74 150, 112 152, 131 133 L 133 146 C 114 164, 72 162, 55 146Z" fill="${PINK}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M71 144 L71 154.5 M87 148.5 L87 158.5 M103 148.5 L103 158.5 M119 143 L119 153.5" stroke="${CREAM}" stroke-width="5"/>
    <ellipse cx="119" cy="148" rx="7.5" ry="7" fill="${PINK}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M115 145.5 q4 -2 8 0" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>`;
  const heartLens = (x, y) => `<path transform="translate(${x} ${y + 1})" d="M0 12 C-17 1 -15 -13 -6.5 -13 C-3 -13 -0.8 -10.5 0 -8 C0.8 -10.5 3 -13 6.5 -13 C15 -13 17 1 0 12Z" fill="url(#bbwShadeGrad)" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path transform="translate(${x} ${y + 1})" d="M-11 -6 q2 -4 6 -4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
  const E0 = ART.G.eyes[0], E1 = ART.G.eyes[1];
  const SHADES = `
    <defs><linearGradient id="bbwShadeGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2D4F"/><stop offset="1" stop-color="#C2477A"/></linearGradient></defs>
    <path d="M55 99 L44 93.5 M129 99 L140 93.5" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M88 97 Q91.8 93 95.5 97" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    ${heartLens(E0.x, E0.y)}${heartLens(E1.x, E1.y)}`;
  const lens = (x, y) => `<circle cx="${x}" cy="${y}" r="17.5" fill="#CFF3FF" fill-opacity=".5"/>
    <circle cx="${x}" cy="${y}" r="17.5" fill="none" stroke="#7EDBC9" stroke-width="5"/>
    <circle cx="${x}" cy="${y}" r="20.2" fill="none" stroke="${INK}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="14.8" fill="none" stroke="${INK}" stroke-width="1.5"/>
    <path d="M${x - 9} ${y - 7} q3 -5 9 -6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>`;
  const GOGGLES = `
    <path d="M38 99 H146" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/><path d="M38 99 H146" stroke="#9C86E8" stroke-width="5" stroke-linecap="round"/>
    ${lens(E0.x, E0.y)}${lens(E1.x, E1.y)}
    <path d="M90 99 h4" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;

  const wear = { umb: 0, scarf: 0, shades: 0, goggles: 0, shadesT: 0, gogglesT: 0 };
  let el = null;
  const umbArms = (t) => [Math.sin(t * 1.85) * 3, -56 + Math.sin(t * 1.3) * 3];

  function dress(ctl) {
    const bee = ctl.bee;
    const svg = bee.root.querySelector("svg");
    const paws = svg.querySelector(".bb-paws"), ruff = svg.querySelector(".bb-ruff"), face = svg.querySelector(".bb-face");
    el = {
      umb: add(paws, UMBRELLA, paws.firstChild),
      scarf: add(ruff.parentNode, SCARF, ruff.nextSibling),
      shades: add(face, SHADES),
      goggles: add(face, GOGGLES),
    };
    el.canopy = el.umb.querySelector(".bbw-canopy");
    el.drops = [...el.umb.querySelectorAll(".bbw-drops > g")];
    for (const k of ["umb", "scarf", "shades", "goggles"]) el[k].setAttribute("opacity", "0");
    el.dropT = [0.1, 0.45, 0.8];
    const st = { sweatNext: 0, sweatOff: 0, roofAt: 0, roofOk: false, landedAt: 0, moveAt: 0 };
    window.BumbleWeather.st = st;

    bee.on("land", () => { st.roofAt = 0; st.landedAt = bee.t; });
    bee.on("tick", (dt) => {
      const w = W(), k = w ? w.kind : null;
      const t = bee.t;
      const free = ctl.mode === "idle" && !ctl.hobby && !bee.anchor && !bee.carried && !bee.tossed && !ctl.paused;
      // ☔ umbrella: held up while he's just hanging around in the rain
      // (only when the space above his head is clear: the open umbrella must never sit over a button)
      if (k === "rain" && free && !bee.flight && t > st.roofAt) {
        st.roofAt = t + 0.6;
        const S = window.Bumble && window.Bumble.debug && window.Bumble.debug.spots;
        // (his own little bed doesn't count: the umbrella may shelter it)
        st.roofOk = !S || !S.blocked(bee.x - 2, bee.y - 26, bee.w + 4, 30, ctl.ignoreEls().concat([...document.querySelectorAll(".bb-bed")]));
      }
      const wantUmb = k === "rain" && free && bee.tgt.arms === "rest" && st.roofOk;
      // no room above him for the umbrella? after a moment he moves to a spot that has room (not too often)
      if (k === "rain" && free && !bee.flight && !st.roofOk && st.roofAt && t - (st.landedAt || 0) > 4 && t > (st.moveAt || 0)) {
        st.moveAt = t + 12;
        try {
          const Sp = window.Bumble.debug.spots, scan = Sp.scan(ctl.ignoreEls());
          const spot = Sp.find(scan, bee.w + 12, bee.h + 44, { prefer: ctl.home(), near: bee.center(), safeTop: ctl.safeTop() });
          st.lastMove = spot ? "spot" : "nospot";
          if (spot) {
            const x = spot.x + 6, y = spot.y + 44;
            if (Math.hypot(x - bee.x, y - bee.y) > 12) bee.flyTo(x, y, { kind: Math.hypot(x - bee.x, y - bee.y) < 140 ? "hop" : "fly" });
          }
        } catch { /* stay put */ }
      }
      if (wantUmb && (!bee.armFn || bee.armFn === umbArms)) bee.armFn = umbArms;
      else if (!wantUmb && bee.armFn === umbArms) bee.armFn = null;
      wear.umb = ease(wear.umb, wantUmb && bee.armFn === umbArms ? 1 : 0, dt, wantUmb ? 4 : 10);
      if (wear.umb < 0.01) el.umb.setAttribute("opacity", "0");
      else {
        const [px, py] = paw(bee, 1);
        place(el.umb, px, py, -7 + Math.sin(t * 1.3) * 2.5, 1);
        el.umb.setAttribute("opacity", Math.min(1, wear.umb * 3).toFixed(2));
        el.canopy.setAttribute("transform", `translate(0 ${-L}) scale(${(1.32 * (0.18 + 0.82 * smooth(wear.umb))).toFixed(3)} ${(1.3 * (0.7 + 0.3 * smooth(wear.umb))).toFixed(3)})`);
        el.drops.forEach((d, i) => {
          el.dropT[i] = (el.dropT[i] + dt * (0.9 + i * 0.13)) % 1;
          const p = el.dropT[i], x = [-40, 8, 42][i];
          const top = -L - 52 * (1 - (x / 70) ** 2) - 4;
          const y = top - 70 + p * 70;
          d.setAttribute("transform", `translate(${x} ${y.toFixed(1)}) scale(${p > 0.92 ? 1.6 : 1} ${p > 0.92 ? 0.5 : 1})`);
          d.setAttribute("opacity", (wear.umb > 0.9 ? (p < 0.15 ? p / 0.15 : p > 0.92 ? (1 - p) / 0.08 : 1) : 0).toFixed(2));
        });
      }
      // 🧣 scarf when it's chilly (he keeps it on, even in bed)
      wear.scarf = ease(wear.scarf, k === "cold" ? 1 : 0, dt, 3);
      el.scarf.setAttribute("opacity", wear.scarf.toFixed(2));
      // 😎 / 🥽 only during their moments
      wear.shades = ease(wear.shades, wear.shadesT, dt, 9);
      wear.goggles = ease(wear.goggles, wear.gogglesT, dt, 9);
      el.shades.setAttribute("opacity", wear.shades.toFixed(2));
      el.shades.setAttribute("transform", `translate(0 ${((1 - wear.shades) * -14).toFixed(1)})`);
      el.goggles.setAttribute("opacity", wear.goggles.toFixed(2));
      el.goggles.setAttribute("transform", `translate(0 ${((1 - wear.goggles) * -14).toFixed(1)})`);
      // 💨 wind pushes his antennae about
      if (k === "windy" && !bee.anchor) {
        const gust = 1.1 + Math.sin(t * 0.8) * 0.6 + Math.sin(t * 2.3) * 0.35;
        const dir = -Math.sign(bee.faceX || 1);
        bee.ant.forEach((a, i) => { a.base.v += dt * 2600 * gust * dir; a.tip.v += dt * 3000 * gust * dir * (i ? 1.1 : 0.9); });
      }
      // 🥵 now and then a sweat drop on hot days
      if (k === "hot" && free) {
        if (!st.sweatNext) st.sweatNext = t + rand(6, 14);
        if (t > st.sweatNext) { bee.tgt.sweat = 1; st.sweatOff = t + 3.5; st.sweatNext = t + rand(25, 45); }
      }
      if (st.sweatOff && t > st.sweatOff) { if (!ctl.hobby) bee.tgt.sweat = 0; st.sweatOff = 0; }
    });
  }

  // ── weather moments ──
  const NSX = (html) => html; // (readability)
  const PROPS = {
    leaf: NSX(`<path d="M0 2 L-3 10" stroke="#5E8C3A" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M0 2 C -4 -12, 2 -30, 18 -40 C 24 -26, 20 -8, 0 2Z" fill="#8BD17C" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M1 0 C 6 -14, 12 -26, 17 -36 M5 -12 l7 -2 M8 -21 l6 -3 M4 -6 l-3 -5" fill="none" stroke="#5E8C3A" stroke-width="1.5" stroke-linecap="round"/>`),
    bottle: NSX(`<rect x="-6.5" y="-19" width="13" height="22" rx="4.5" fill="#E3F6FF" stroke="${INK}" stroke-width="1.9"/>
      <rect x="-5" y="-9" width="10" height="11" rx="3" fill="#8FD8FF"/>
      <rect x="-4" y="-24.5" width="8" height="6" rx="2" fill="${PINK}" stroke="${INK}" stroke-width="1.7"/>
      <path d="M-3 -15 v7" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`),
    mug: NSX(`<path d="M10 -6 q8 0 8 5.5 q0 5.5 -8 5.5" fill="none" stroke="${INK}" stroke-width="2.6"/>
      <path d="M-10 -11 H10 V3 Q10 9 4 9 H-4 Q-10 9 -10 3Z" fill="#FFB3CB" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <ellipse cy="-11" rx="10" ry="2.8" fill="#8A5A36" stroke="${INK}" stroke-width="1.7"/>
      <path transform="translate(0 0) scale(.55)" d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#fff"/>
      <g class="bbw-steam" fill="none" stroke="#C8B8E6" stroke-width="2" stroke-linecap="round">
        <path d="M-4 -16 q-3 -4 0 -8 t0 -8"/><path d="M4 -16 q3 -4 0 -8 t0 -8"/></g>`),
    moon: NSX(`<path d="M8 -15 A16 16 0 1 0 8 15 A12.5 12.5 0 1 1 8 -15Z" fill="#FFE7A0" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="-6" cy="-4" r="2" fill="#F2CF6B"/><circle cx="-3" cy="6" r="1.4" fill="#F2CF6B"/>`),
    star: NSX(`<path d="M0 -6 L1.7 -1.9 L6 -1.6 L2.7 1.2 L3.7 5.5 L0 3.2 L-3.7 5.5 L-2.7 1.2 L-6 -1.6 L-1.7 -1.9Z" fill="#FFD95A" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>`),
    streak: NSX(`<path d="M0 0 q 10 -5 20 0 t 20 0" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M0 0 q 10 -5 20 0 t 20 0" fill="none" stroke="#BFD9F2" stroke-width="1.4" stroke-linecap="round"/>`),
    droplet: drop,
  };
  // a soft little breath that drifts down into his paws (never over his eyes)
  let css = false;
  function breath(bee, x, y) {
    if (!css) {
      css = true;
      const st = document.createElement("style");
      st.textContent = `.bbw-breath{position:absolute;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;pointer-events:none;
        background:radial-gradient(circle,#fff 0,#fff 35%,rgba(255,255,255,0) 72%);animation:bbw-breath .8s ease-out forwards}
        @keyframes bbw-breath{0%{transform:scale(.4);opacity:.95}100%{transform:translate(var(--dx),16px) scale(1.25);opacity:0}}`;
      document.head.appendChild(st);
    }
    const d = document.createElement("div");
    d.className = "bbw-breath";
    d.style.left = x + "px"; d.style.top = y + "px";
    d.style.setProperty("--dx", rand(-6, 6).toFixed(0) + "px");
    bee.fxl.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
  const prop = (h, name) => { const g = add(h.layer, PROPS[name]); g.setAttribute("opacity", "0"); return g; };
  const sc = (h) => h.ctl;

  // ☔ a raindrop lands on his head → he shakes himself dry
  H.wx_shake = {
    weight: 2.4, dur: 4.6, face: "wx_wet", finaleFace: "happy_squint",
    canStart: () => kindIs("rain"),
    start(h) { h.drop = prop(h, "droplet"); h.done = {}; },
    arms(h, t) {
      if (h.t > 1.3 && h.t < 3) return [30 + Math.sin(t * 30) * 14, -30 - Math.sin(t * 30) * 14];
      return [0, 0];
    },
    update(h, dt) {
      const bee = h.bee, s = h.t;
      if (s < 0.75) { const p = smooth(s / 0.75); place(h.drop, 94, -30 + p * 74, 0, 1.6); h.drop.setAttribute("opacity", "1"); }
      else if (!h.done.hit) { h.done.hit = 1; h.drop.setAttribute("opacity", "0"); bee.startle(); h.snd.eep(); bee.squash.v -= 4; }
      if (s > 1.3 && s < 3) {
        bee.force("effort");
        bee.wob.x = Math.sin(s * 34) * 9;
        h.spray = (h.spray || 0) - dt;
        if (h.spray < 0) {
          h.spray = 0.09;
          const [cx, cy] = bee.center();
          sc(h).particle("drop", cx + rand(-30, 30), cy - bee.h * 0.2 + rand(-16, 16), { dx: rand(-50, 50) });
        }
        if (!h.done.sh) { h.done.sh = 1; h.snd.flutter(1.2, 0.05); }
      } else if (s >= 3 && !h.done.dry) { h.done.dry = 1; bee.force("wx_cozy"); h.snd.giggle(2); }
    },
    finale(h) { h.snd.proud(); return 1300; },
    end(h) { h.bee.wob.x = 0; },
  };

  // ☔ raindrops land on his antennae (boing!) and he giggles
  H.wx_feel = {
    weight: 1.6, dur: 5, face: "wx_wet", finaleFace: "blush",
    canStart: () => kindIs("rain"),
    start(h) { h.drops = [0, 1, 2].map(() => prop(h, "droplet")); h.hits = 0; h.next = [0.5, 1.6, 2.7]; },
    update(h, dt) {
      const bee = h.bee, s = h.t, A = ART.G.antennae;
      bee.gazeFn = s < 3.6 ? () => [0, -0.95] : null;
      h.drops.forEach((d, i) => {
        const at = h.next[i], tip = A[i % 2].tip;
        const p = (s - (at - 0.6)) / 0.6;
        if (p < 0 || p > 1) { d.setAttribute("opacity", "0"); return; }
        place(d, tip[0], tip[1] - 70 + p * 64, 0, 1.4);
        d.setAttribute("opacity", "1");
      });
      while (h.hits < 3 && s > h.next[h.hits]) {
        const i = h.hits % 2;
        bee.ant[i].tip.v += (i ? 1 : -1) * 520; bee.ant[i].base.v += (i ? 1 : -1) * 260;
        h.snd.ting(h.hits + 1);
        h.hits++;
        if (h.hits === 2) bee.force("wx_cozy");
        if (h.hits === 3) { bee.force("happy_squint"); h.snd.giggle(2); }
      }
    },
    finale(h) { h.bee.gazeFn = null; h.snd.heart(); sc(h).burst("heart", 1); return 1200; },
    end(h) { h.bee.gazeFn = null; },
  };

  // 🥵 fanning himself with a big leaf
  H.wx_fan = {
    weight: 2.4, dur: 6.5, face: "wx_hot", finaleFace: "happy_squint",
    canStart: () => kindIs("hot"),
    start(h) { h.leaf = prop(h, "leaf"); h.bee.tgt.sweat = 1; h.puffs = 0; },
    arms: (h, t) => [Math.sin(t * 1.85) * 3, -52 + Math.sin(t * 13) * 16],
    update(h, dt) {
      const bee = h.bee;
      const [px, py] = paw(bee, 1);
      h.leaf.setAttribute("opacity", "1");
      place(h.leaf, px + 4, py - 2, 8 + (bee.armAngles[1] + 52) * 1.4, 1.2);
      h.puffs -= dt;
      if (h.puffs < 0 && h.t < h.dur) { h.puffs = 0.9; h.snd.flutter(0.18, 0.03); }
    },
    finale(h) { h.snd.ahh(); h.bee.tgt.sweat = 0; return 1400; },
  };

  // 🥵 a big sip of water, then he holds the bottle out to her ("you too!")
  H.wx_sip = {
    weight: 2, dur: 5.4, face: "sipping", finaleFace: "hopeful",
    canStart: () => kindIs("hot"),
    start(h) { h.b = prop(h, "bottle"); h.k = 0; },
    arms: (h, t) => (h.t < 3.2 ? [-118, 118] : [-60, 60]),
    update(h) {
      const bee = h.bee, s = h.t;
      const [ax, ay] = paw(bee, 0), [bx, by] = paw(bee, 1);
      h.b.setAttribute("opacity", "1");
      if (s < 3.2) { place(h.b, (ax + bx) / 2, Math.min(ay, by) - 8, 180 - 30, 1.2); if (!h.k && s > 0.6) { h.k = 1; h.snd.slurp(); } if (h.k === 1 && s > 1.9) { h.k = 2; h.snd.slurp(); } }
      else { place(h.b, (ax + bx) / 2, (ay + by) / 2 - 4, 0, 1.3); if (h.k < 3) { h.k = 3; h.snd.ahh(); bee.force("hopeful"); } }
    },
    finale(h) { const [cx, cy] = h.bee.center(); sc(h).particle("drop", cx, cy - 10, { dx: 0 }); h.snd.ting(2); return 1500; },
  };

  // 🧣 warm cocoa in both paws
  H.wx_cocoa = {
    weight: 2.4, dur: 6.5, face: "wx_cozy", finaleFace: "happy_squint",
    canStart: () => kindIs("cold"),
    start(h) { h.mug = prop(h, "mug"); h.steam = h.mug.querySelectorAll(".bbw-steam path"); h.k = 0; },
    arms: (h) => { const sip = (h.t % 3) > 2.1 && h.t < 6; return sip ? [-118, 118] : [-50, 50]; },
    update(h) {
      const bee = h.bee, s = h.t;
      const [ax, ay] = paw(bee, 0), [bx, by] = paw(bee, 1);
      const sip = (s % 3) > 2.1 && s < 6;
      h.mug.setAttribute("opacity", "1");
      place(h.mug, (ax + bx) / 2, (ay + by) / 2 - (sip ? 10 : 5), sip ? -14 : 0, 1.05);
      h.steam.forEach((p, i) => { const q = (s * 0.7 + i * 0.5) % 1; p.setAttribute("opacity", (Math.sin(Math.PI * q) * (sip ? 0.2 : 0.9)).toFixed(2)); p.setAttribute("transform", `translate(0 ${(-q * 6).toFixed(1)})`); });
      bee.force(sip ? "sipping" : "wx_cozy");
      if (sip && !h["s" + Math.floor(s / 3)]) { h["s" + Math.floor(s / 3)] = 1; h.snd.slurp(); }
    },
    finale(h) { h.snd.ahh(); sc(h).burst("heart", 1); return 1400; },
  };

  // 🥶 brrr: shivering, then blowing warm air into his paws
  H.wx_shiver = {
    weight: 1.8, dur: 5.2, face: "wx_cold", finaleFace: "wx_cozy",
    canStart: () => kindIs("cold"),
    start(h) { h.k = 0; },
    arms: (h, t) => (h.t < 2.8 ? [-58 + Math.sin(t * 40) * 4, 58 + Math.sin(t * 43) * 4] : [-112, 112]),
    update(h, dt) {
      const bee = h.bee, s = h.t;
      if (s < 2.8) { bee.wob.x = Math.sin(s * 48) * 2.6; if (!h.k) { h.k = 1; h.snd.hmph(); } }
      else {
        bee.wob.x = 0; bee.force("blow");
        if (h.k === 1) { h.k = 2; h.snd.sigh(); }
        h.pf = (h.pf || 0) - dt;
        if (h.pf < 0 && s < 4.4) { h.pf = 0.3; const [ex, ey] = bee.eyeScreen(); breath(bee, ex + rand(-3, 3), ey + bee.h * 0.16); }
      }
    },
    finale(h) { h.snd.giggle(1); return 1200; },
    end(h) { h.bee.wob.x = 0; },
  };

  // 💨 a gust pushes him sideways; he holds on and flaps back
  H.wx_gust = {
    weight: 2.4, dur: 4.4, moves: true, face: "wx_wet", finaleFace: "happy_squint",
    canStart(ctl) {
      if (!kindIs("windy")) return false;
      const b = ctl.bee, S = window.Bumble.debug.spots;
      return [-1, 1].some((d) => { const x = b.x + d * 46; return x > 4 && x + b.w < innerWidth - 4 && !S.blocked(x, b.y, b.w, b.h, ctl.ignoreEls()); });
    },
    start(h) {
      const bee = h.bee, S = window.Bumble.debug.spots;
      h.x0 = bee.x; h.y0 = bee.y;
      h.dir = [-1, 1].find((d) => { const x = bee.x + d * 46; return x > 4 && x + bee.w < innerWidth - 4 && !S.blocked(x, bee.y, bee.w, bee.h, h.ctl.ignoreEls()); }) || -1;
      h.streaks = [0, 1, 2].map(() => prop(h, "streak"));
      h.k = 0;
    },
    arms: (h, t) => (h.t > 0.5 && h.t < 2.6 ? [70 + Math.sin(t * 20) * 6, -70 - Math.sin(t * 20) * 6] : [0, 0]),
    update(h, dt) {
      const bee = h.bee, s = h.t;
      if (s > 0.4 && !h.k) { h.k = 1; h.snd.whoosh(); bee.startle(); }
      if (s > 0.4 && s < 2.6 && !bee.flight) {
        const p = smooth((s - 0.4) / 0.7);
        bee.x = h.x0 + h.dir * 46 * p + Math.sin(s * 22) * 1.5 * p;
        bee.tgt.tilt = h.dir * 16 * p;
        bee.ant.forEach((a) => { a.base.v += dt * 5200 * h.dir; a.tip.v += dt * 6000 * h.dir; });
        if (s > 1.1) bee.force("effort");
      }
      if (s >= 2.6 && h.k === 1) { h.k = 2; bee.tgt.tilt = 0; bee.force("wx_wet"); bee.flyTo(h.x0, h.y0, { kind: "hop" }); h.snd.flutter(0.4, 0.05); }
      h.streaks.forEach((g, i) => {
        const q = ((s * 1.6 + i * 0.37) % 1);
        const on = s > 0.3 && s < 2.4;
        const x = h.dir > 0 ? -10 + q * 200 : 190 - q * 200;
        place(g, x, [-12, 12, 182][i], 0, h.dir > 0 ? 1 : -1);
        g.setAttribute("opacity", on ? Math.sin(Math.PI * q).toFixed(2) : "0");
      });
    },
    finale(h) { h.snd.proud(); return 1100; },
    end(h) { h.bee.tgt.tilt = 0; },
  };

  // 🥽 dusty or foggy: goggles on, a careful look around, wipe the lenses
  H.wx_goggles = {
    weight: 2.4, dur: 6, face: "focus", finaleFace: "happy_squint",
    canStart: () => kindIs("dusty", "fog"),
    start(h) { wear.gogglesT = 1; h.snd.pop(); h.k = 0; },
    arms: (h, t) => (h.t > 3.2 && h.t < 4.8 ? [-96 + Math.sin(t * 12) * 16, 0] : [0, 0]),
    update(h, dt) {
      const bee = h.bee, s = h.t;
      bee.gazeFn = s < 3.2 ? (t) => [Math.sin(t * 1.6) * 0.9, 0.1] : null;
      if (s > 3.2 && !h.k) { h.k = 1; bee.force("tidy"); h.snd.scribble(); }
      if (s > 4.8 && h.k === 1) { h.k = 2; bee.force("wx_cool"); }
      if (kindIs("dusty")) { h.dp = (h.dp || 0) - dt; if (h.dp < 0 && s < 4.8) { h.dp = 0.45; const [cx, cy] = bee.center(); sc(h).particle("dust", cx + bee.w * 0.6, cy + rand(-20, 10)); } }
    },
    finale(h) { h.snd.proud(); return 1300; },
    end(h) { wear.gogglesT = 0; h.bee.gazeFn = null; },
  };

  // 😎 sunny: heart sunglasses, leaning back in the sun
  H.wx_shades = {
    weight: 2.4, dur: 6.5, face: "wx_cool", finaleFace: "happy_squint",
    canStart: () => kindIs("sunny"),
    start(h) { h.k = 0; },
    arms: (h, t) => (h.t > 1 ? [40 + Math.sin(t * 1.4) * 3, -40 - Math.sin(t * 1.4) * 3] : [0, -95]),
    update(h, dt) {
      const bee = h.bee, s = h.t;
      if (s > 0.5 && !h.k) { h.k = 1; wear.shadesT = 1; h.snd.pop(); }
      if (s > 1 && h.k === 1) { h.k = 2; bee.tgt.tilt = -10; h.snd.ahh(); }
      if (s > 1.5 && s < 5.6) { h.sp = (h.sp || 0) - dt; if (h.sp < 0) { h.sp = 1.1; const [ex, ey] = bee.eyeScreen(); sc(h).particle("spark", ex + rand(-12, 12), ey - 4, { dx: rand(-8, 8) }); } }
    },
    finale(h) { h.bee.tgt.tilt = 0; h.snd.giggle(2); return 1500; },
    end(h) { wear.shadesT = 0; h.bee.tgt.tilt = 0; },
  };

  // 🌙 a clear night: a little moon and stars come out, he gazes up and yawns
  H.wx_moon = {
    weight: 2.2, dur: 7, face: "wx_dreamy", finaleFace: "sleepy", quietFinale: true,
    canStart: () => kindIs("clear"),
    start(h) { h.moon = prop(h, "moon"); h.stars = [0, 1, 2].map(() => prop(h, "star")); h.k = 0; h.f = 0; },
    update(h, dt) {
      const s = h.t;
      h.f = ease(h.f, h.phase === "doing" ? 1 : 0, dt, 2.5);
      place(h.moon, 30, -4 + (1 - h.f) * 10, -12, 1.55);
      h.moon.setAttribute("opacity", h.f.toFixed(2));
      [[66, -30, 0.8], [4, 30, 0.6], [156, -18, 0.7]].forEach(([x, y, k2], i) => {
        place(h.stars[i], x, y, s * 40, 1.5 * k2 * (0.8 + 0.25 * Math.sin(s * 3 + i * 2)));
        h.stars[i].setAttribute("opacity", (h.f * (0.6 + 0.4 * Math.sin(s * 2.4 + i * 1.7))).toFixed(2));
      });
      if (s > 1 && !h.k) { h.k = 1; h.snd.ting(1); }
      if (s > 2.6 && h.k === 1) { h.k = 2; h.snd.ting(3); }
    },
    finale(h) { h.snd.yawn(); return 1800; },
  };

  // keep weather moments to their weather (the hobby picker asks canStart)
  const names = ["wx_shake", "wx_feel", "wx_fan", "wx_sip", "wx_cocoa", "wx_shiver", "wx_gust", "wx_goggles", "wx_shades", "wx_moon"];
  names.forEach((n) => { H[n].weather = true; });

  // when the weather changes while he's out, a moment soon (not straight away)
  let lastKind = null;
  if (window.BBWeather) window.BBWeather.onChange((w) => {
    const k = w ? w.kind : null;
    if (k === lastKind) return;
    lastKind = k;
    const B = window.Bumble;
    if (B && B.bee && B.mode === "idle" && !B.quiet) B.lastHobbyEnd = Math.min(B.lastHobbyEnd ?? 0, performance.now() - 30000);
  });

  window.BumbleBoot && window.BumbleBoot.onMount((ctl) => { try { dress(ctl); } catch (e) { console.warn("bumble weather", e); } });
  window.BumbleWeather = { wear, names };
})();
