/* Bumble 🐝: his little hobbies. Each one draws its props in front of him (bb-props-top),
   moves his arms, and ends with a proud "look!" moment. Times are in his own clock (seconds). */
(() => {
  const INK = "#2C221E";
  const NS = "http://www.w3.org/2000/svg";
  const add = (parent, html) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; parent.appendChild(g); return g; };
  const ease = (cur, target, dt, speed) => cur + (target - cur) * (1 - Math.exp(-dt * speed));
  const smooth = (x) => x * x * (3 - 2 * x);

  // where a paw is (viewBox units) for the arm angles he is drawn with right now
  function paw(bee, i) {
    const A = window.BumbleArt.G.arms[i];
    const a = ((bee.armAngles ? bee.armAngles[i] : 0) * Math.PI) / 180;
    const dx = A.paw[0] - A.shoulder[0], dy = A.paw[1] - A.shoulder[1];
    return [A.shoulder[0] + dx * Math.cos(a) - dy * Math.sin(a), A.shoulder[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  }
  const place = (g, x, y, rot = 0, sc = 1) => g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);

  const H = {};

  // ── 🎨 drawing a crooked heart on his tiny notepad ──
  H.drawing = {
    face: "focus",
    start(h) {
      h.pad = add(h.layer, `
        <g class="hb-padin">
          <rect x="-16" y="-13" width="32" height="28" rx="3.5" fill="#FFFDF6" stroke="${INK}" stroke-width="2"/>
          <path d="M-16 -9 H16" stroke="#F3D9E6" stroke-width="1.2"/>
          <g fill="#fff" stroke="${INK}" stroke-width="1.3">${[-10, -4, 2, 8].map((x) => `<circle cx="${x}" cy="-13" r="2"/>`).join("")}</g>
          <path class="hb-art" d="M0 9 C -10 2, -8 -6, -2.5 -4.2 C -0.6 -3.5, -0.2 -1.5, 0.3 -0.6 C 1.4 -3.8, 4.8 -6.4, 8.4 -3.2 C 11 -0.6, 6.6 5, 0 9" fill="none" stroke="#FF6F9C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="hb-dots" opacity="0" fill="#FFC94D"><circle cx="-11" cy="-4" r="1.3"/><circle cx="11" cy="8" r="1.1"/><circle cx="-9" cy="9" r="1"/></g>
        </g>`);
      h.crayon = add(h.layer, `<g><rect x="-1" y="-2.2" width="13" height="4.4" rx="1.4" fill="#FF8FB4" stroke="${INK}" stroke-width="1.4"/><path d="M12 -2.2 L17 0 L12 2.2Z" fill="#FF6F9C" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M3 -2.2 v4.4" stroke="#fff" stroke-width="1"/></g>`);
      h.art = h.pad.querySelector(".hb-art");
      h.dots = h.pad.querySelector(".hb-dots");
      h.len = h.art.getTotalLength ? h.art.getTotalLength() : 60;
      h.art.setAttribute("stroke-dasharray", h.len.toFixed(1));
      h.art.setAttribute("stroke-dashoffset", h.len.toFixed(1));
      h.progress = 0; h.show = 0; h.scratch = 0;
    },
    arms(h, t) {
      if (h.phase === "finale") return [64 + Math.sin(t * 6) * 3, -12];
      return [-24, 78 + Math.sin(t * 15) * 6 + Math.sin(t * 4.3) * 5];
    },
    update(h, dt) {
      const bee = h.bee;
      if (h.phase !== "finale") {
        h.progress = Math.min(1, h.progress + dt / 6.5);
        h.scratch -= dt;
        if (h.scratch < 0) { h.scratch = 0.28 + Math.random() * 0.25; if (h.progress < 1) h.snd.scribble(); }
      }
      h.show = ease(h.show, h.phase === "finale" ? 1 : 0, dt, 7);
      h.art.setAttribute("stroke-dashoffset", (h.len * (1 - smooth(h.progress))).toFixed(2));
      h.dots.setAttribute("opacity", Math.max(0, h.progress * 3 - 2).toFixed(2));
      const [lx, ly] = paw(bee, 0), [rx, ry] = paw(bee, 1);
      const s = h.show;
      place(h.pad, lx + 3 - s * 17, ly + 6 - s * 20, -10 + s * 10, 1 + s * 0.4);
      place(h.crayon, rx, ry, 128);
      h.crayon.setAttribute("opacity", (1 - s).toFixed(2));
    },
    finale(h) { h.progress = 1; h.snd.tada(); return 2300; },
  };

  // ── 🏋️ pollen dumbbell curls, a sweat drop, then a flex ──
  H.training = {
    face: "effort",
    start(h) {
      h.bell = add(h.layer, `
        <path d="M-12 0 H12" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><path d="M-12 0 H12" stroke="#C9A27A" stroke-width="2.2" stroke-linecap="round"/>
        ${[-13, 13].map((x) => `<circle cx="${x}" cy="0" r="6.4" fill="#FFD84D" stroke="${INK}" stroke-width="1.9"/><circle cx="${x - 2}" cy="-2" r="1.2" fill="#E8A21B"/><circle cx="${x + 2}" cy="1.5" r="1" fill="#E8A21B"/><circle cx="${x - 1}" cy="2.6" r=".8" fill="#E8A21B"/>`).join("")}`);
      h.reps = 0; h.wasUp = false; h.drop = 0;
    },
    arms(h, t) {
      if (h.phase === "finale") { const pump = Math.sin(t * 9) * 9; return [46 + pump, -46 - pump]; }
      return [20, -40 + 50 * Math.cos(t * 3.9)];
    },
    update(h, dt) {
      const bee = h.bee;
      const up = bee.armAngles && bee.armAngles[1] < -78;
      if (up && !h.wasUp && h.phase !== "finale") { h.reps++; h.snd.hup(); if (h.reps === 3) bee.tgt.sweat = 1; }
      h.wasUp = up;
      if (h.phase === "finale") h.drop = Math.min(1, h.drop + dt * 2.2);
      const [rx, ry] = paw(bee, 1);
      place(h.bell, rx + 1, ry + 1 + h.drop * h.drop * 30, -8);
      h.bell.setAttribute("opacity", (1 - h.drop).toFixed(2));
    },
    finale(h) { h.bee.tgt.sweat = 0; h.snd.thud(); setTimeout(() => h.snd.proud(), 260); return 2200; },
    end(h) { h.bee.tgt.sweat = 0; },
  };

  // ── 🎧 vibing with headphones (tap ♪ to hear him hum) ──
  H.vibing = {
    face: "vibe",
    start(h) { h.bee.tgt.phones = 1; h.noteT = 0.4; h.ctl.showMusic(true); },
    arms(h, t) { const b = Math.sin(t * Math.PI * 2 * 1.35); return [-8 + b * 12, 8 - b * 12]; },
    update(h, dt) {
      const bee = h.bee, t = bee.t;
      const beat = Math.sin(t * Math.PI * 2 * 1.35);
      bee.headBob = beat * 8;
      bee.bodyBob = -Math.abs(Math.sin(t * Math.PI * 1.35)) * 3;
      h.noteT -= dt;
      if (h.noteT < 0 && h.phase !== "finale") { h.noteT = 0.7 + Math.random() * 0.4; h.ctl.burst("note", 1); }
    },
    finale(h) { h.bee.tgt.phones = 0; h.ctl.showMusic(false); h.snd.humStop(); return 700; },
    end(h) { const b = h.bee; b.tgt.phones = 0; b.headBob = 0; b.bodyBob = 0; h.ctl.showMusic(false); h.snd.humStop(); },
  };

  // ── 🧃 nectar through a crazy straw ──
  H.snacking = {
    face: "sipping",
    start(h) {
      h.cup = add(h.layer, `
        <clipPath id="hbCupClip"><path d="M-9 -10 L9 -10 L7 11 Q0 14 -7 11Z"/></clipPath>
        <path class="hb-straw" d="M3 -9 C 14 -18, 13 -26, 6 -26 C -1 -26, -1 -19, 6 -20 C 12 -21, 7 -32, -1 -35" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M3 -9 C 14 -18, 13 -26, 6 -26 C -1 -26, -1 -19, 6 -20 C 12 -21, 7 -32, -1 -35" fill="none" stroke="#9FE0F5" stroke-width="2.2" stroke-linecap="round"/>
        <path class="hb-flow" d="M3 -9 C 14 -18, 13 -26, 6 -26 C -1 -26, -1 -19, 6 -20 C 12 -21, 7 -32, -1 -35" fill="none" stroke="#F6B93B" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3 7" opacity="0"/>
        <path d="M-9 -10 L9 -10 L7 11 Q0 14 -7 11Z" fill="#FFF8E7" stroke="${INK}" stroke-width="2"/>
        <rect class="hb-nectar" x="-10" y="-4" width="20" height="18" fill="#F6B93B" opacity=".9" clip-path="url(#hbCupClip)"/>
        <path d="M-8.4 -3 H8.4" stroke="#FF8FB4" stroke-width="2.6"/>
        <path d="M-9 -10 L9 -10 L7 11 Q0 14 -7 11Z" fill="none" stroke="${INK}" stroke-width="2"/>
        <ellipse cx="-4.6" cy="2" rx="1.4" ry="4" fill="#fff" opacity=".6"/>`);
      h.flow = h.cup.querySelector(".hb-flow");
      h.nectar = h.cup.querySelector(".hb-nectar");
      h.level = 1; h.cycle = 0;
    },
    arms(h) { return [-56, 56]; },
    update(h, dt) {
      const bee = h.bee;
      if (h.phase !== "finale") {
        h.cycle += dt;
        if (h.cycle > 2.3) { h.cycle = 0; }
        const sipping = h.cycle < 1.25;
        if (sipping && h.cycle - dt <= 0) h.snd.slurp();
        if (sipping) h.level = Math.max(0.12, h.level - dt * 0.075);
        bee.force(sipping ? "sipping" : "happy_squint");
        h.flow.setAttribute("opacity", sipping ? "1" : "0");
        h.flow.setAttribute("stroke-dashoffset", ((bee.t * 30) % 10).toFixed(1));
      } else h.flow.setAttribute("opacity", "0");
      h.nectar.setAttribute("y", (-4 + (1 - h.level) * 15).toFixed(2));
      const [lx, ly] = paw(bee, 0), [rx, ry] = paw(bee, 1);
      place(h.cup, (lx + rx) / 2, (ly + ry) / 2 + 3);
      if (h.phase === "finale") { h.fade = Math.min(1, (h.fade || 0) + dt * 1.6); h.cup.setAttribute("opacity", (1 - h.fade).toFixed(2)); }
    },
    finale(h) { h.snd.ahh(); h.ctl.burst("heart", 1); return 1600; },
  };

  // ── 🧹 sweeping up stray sparkles ──
  H.tidying = {
    face: "tidy",
    start(h) {
      h.broom = add(h.layer, `
        <path d="M0 0 L-40 34" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M0 0 L-40 34" stroke="#C98A55" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M-37 29 L-50 40 Q-48 50 -40 52 Q-30 50 -29 38Z" fill="#FFD27A" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M-44 40 L-40 50 M-39 37 L-34 47" stroke="#D99223" stroke-width="1.2"/>
        <path d="M-38 30 L-31 38" stroke="#FF8FB4" stroke-width="2.4" stroke-linecap="round"/>`);
      h.dustT = 0.3;
    },
    arms(h, t) { const s = Math.sin(t * 6.2); return [-18 + s * 8, 40 + s * 8]; },
    update(h, dt) {
      const bee = h.bee, t = bee.t;
      const s = Math.sin(t * 6.2);
      const [rx, ry] = paw(bee, 1);
      place(h.broom, rx + 1, ry - 1, s * 9 + 10, 0.8);
      if (h.phase !== "finale") {
        h.dustT -= dt;
        if (h.dustT < 0) { h.dustT = 0.45 + Math.random() * 0.3; h.ctl.burst("dust", 1); if (Math.random() < 0.3) h.snd.chirp(1.4, 0, 0.05); }
      } else { h.fade = Math.min(1, (h.fade || 0) + dt * 1.5); h.broom.setAttribute("opacity", (1 - h.fade).toFixed(2)); }
    },
    finale(h) { h.ctl.burst("spark", 4); h.snd.tada(); return 1800; },
  };


  // ───────────── more of his little life ─────────────
  const G = () => window.BumbleArt.G;
  const toScreen = (bee, x, y) => {             // viewBox point → screen point (ignores tiny bobbing)
    const k = bee.P ? bee.P.sizeK : 1;
    const fx = bee.faceX >= 0 ? x - 34 : 34 + 156 - x;
    const cx = bee.x + bee.w / 2, oy = bee.y + bee.h * 0.7;
    return [cx + (fx * bee.s - bee.w / 2) * k, oy + ((y - 2) * bee.s - bee.h * 0.7) * k];
  };
  const div = (bee, cls, html) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; bee.fxl.appendChild(d); return d; };

  // ── 💧 whispering to her water bottle (they're friends) ──
  function bottleRect() {
    const g = document.getElementById("glass");
    const tab = document.querySelector('#tabs [data-tab="today"]');
    if (!g || (tab && !tab.classList.contains("active"))) return null;
    const r = g.getBoundingClientRect();
    return r.width ? r : null;
  }
  function bottleSpot(bee, r) { return { x: r.right - bee.w * 0.2, y: r.top + r.height * 0.58 - bee.h * 0.66 }; }
  H.bottle = {
    moves: true, weight: 1.3, dur: 5.6, finaleFace: "blush",
    canStart(ctl) {
      const r = bottleRect();
      if (!r || r.top < 60 || r.bottom > innerHeight - 110) return false;
      const t = bottleSpot(ctl.bee, r);
      return t.x + ctl.bee.w < innerWidth && !window.Bumble.debug.spots.blocked(t.x, t.y, ctl.bee.w, ctl.bee.h, ctl.ignoreEls());
    },
    start(h) {
      const bee = h.bee, r = bottleRect();
      bee.hit.style.pointerEvents = "none";
      h.blush = div(bee, "bb-bottleblush", `<svg viewBox="0 0 100 152" width="100%" height="100%">
        <ellipse cx="32" cy="101" rx="9" ry="5.2" fill="#FF6F9C"/><ellipse cx="68" cy="101" rx="9" ry="5.2" fill="#FF6F9C"/>
        <path d="M27 104 l3 -6 M32 104 l3 -6 M63 104 l3 -6 M68 104 l3 -6" stroke="#E5486F" stroke-width="1.6" stroke-linecap="round"/>
        <path class="bbh" d="M50 70 C 43 64, 44 57, 48.5 58 C 49.4 58.2, 49.9 59, 50 59.8 C 50.1 59, 50.6 58.2, 51.5 58 C 56 57, 57 64, 50 70Z" fill="#FF6F9C" stroke="#3a2e4f" stroke-width="1.2" opacity="0"/></svg>`);
      h.dots = div(bee, "bb-whisper", "···");
      h.bl = 0; h.dotsOn = 0;
      if (r) { const t = bottleSpot(bee, r); bee.flyTo(t.x, t.y, { kind: "fly", onLand: () => { h.arrived = h.t; bee.hit.style.pointerEvents = "none"; } }); }
      bee.facing = 1;
    },
    update(h, dt) {
      const bee = h.bee, r = bottleRect();
      if (!r) { h.ctl.stopHobby(); h.ctl.goHome(false); return; }
      h.blush.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      const s = h.arrived == null ? -1 : h.t - h.arrived;
      const face = [r.left + r.width * 0.55, r.top + r.height * 0.62];
      let blushT = 0, dotsT = 0;
      if (s >= 0 && h.phase === "doing") {
        bee.facing = 1;
        if (s < 2) { bee.force("whisper"); bee.lean = { x: face[0] - 30, y: face[1] }; dotsT = 1; if (!h.p1 && s > 0.2) { h.p1 = 1; h.snd.whisper(); } if (!h.p2 && s > 1.1) { h.p2 = 1; h.snd.whisper(); } }
        else if (s < 3.1) { bee.force("happy_squint"); bee.lean = null; blushT = 0.75; if (!h.p3) { h.p3 = 1; h.snd.bottleGiggle(); } }
        else { bee.force("kiss"); bee.lean = { x: face[0] - 60, y: face[1] }; blushT = 1; if (!h.p4 && s > 3.3) { h.p4 = 1; h.snd.mwah(); h.ctl.particle("heart", face[0] - 10, face[1] - 10); h.ctl.particle("heart", face[0] + 8, face[1] - 22); } }
      }
      if (h.phase !== "doing") { blushT = h.t - (h.finT || (h.finT = h.t)) < 0.8 ? 1 : 0; bee.lean = null; }
      h.bl = ease(h.bl, blushT, dt, 6); h.dotsOn = ease(h.dotsOn, dotsT, dt, 10);
      h.blush.style.opacity = h.bl.toFixed(2);
      h.blush.querySelector(".bbh").setAttribute("opacity", Math.max(0, h.bl * 2 - 1).toFixed(2));
      const [mx, my] = toScreen(bee, 70, 118);
      h.dots.style.cssText = `left:${(mx - 26).toFixed(1)}px;top:${(my - 22).toFixed(1)}px;opacity:${h.dotsOn.toFixed(2)}`;
    },
    finale(h) { h.snd.peek(); return 1300; },
    end(h) { h.blush && h.blush.remove(); h.dots && h.dots.remove(); h.bee.lean = null; },
  };

  // ── 🦋 chasing a butterfly across the whole screen (and failing) ──
  H.butterfly = {
    moves: true, caughtOk: false, weight: 1.1, dur: 7.2, face: "excited", finaleFace: "peek",
    start(h) {
      const bee = h.bee, W = innerWidth, Hh = innerHeight;
      bee.flight = null;
      bee.hit.style.pointerEvents = "none";
      h.el = div(bee, "bb-bfly", `<svg viewBox="-14 -12 28 24" width="30" height="26"><g class="w"><path d="M0 0 C -6 -14, -16 -10, -12 -2 C -16 4, -8 10, 0 2Z" fill="#C9B6FF" stroke="${INK}" stroke-width="1.3"/><path d="M0 0 C 6 -14, 16 -10, 12 -2 C 16 4, 8 10, 0 2Z" fill="#FFB3CB" stroke="${INK}" stroke-width="1.3"/></g><path d="M0 -6 V7" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M0 -6 q-2 -4 -4 -5 M0 -6 q2 -4 4 -5" stroke="${INK}" stroke-width="1" fill="none"/></svg>`);
      const [cx, cy] = bee.center();
      const pts = [[cx - 40, cy - 60]];
      for (let i = 0; i < 4; i++) pts.push([30 + Math.random() * (W - 60), 110 + Math.random() * (Hh - 260)]);
      const exitLeft = pts[pts.length - 1][0] < W / 2;
      pts.push([exitLeft ? -60 : W + 60, 80 + Math.random() * (Hh * 0.5)]);
      h.pts = pts; h.T = 6.2; h.bx = pts[0][0]; h.by = pts[0][1];
      bee.gazeFn = () => { const [ex, ey] = bee.eyeScreen(); const dx = h.bx - ex, dy = h.by - ey, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
      bee.follow = () => ({ x: Math.max(-bee.w * 0.2, Math.min(innerWidth - bee.w * 0.8, h.bx + (h.bx > bee.x ? -bee.w * 0.85 : bee.w * 0.05))), y: Math.max(10, Math.min(innerHeight - bee.h - 90, h.by - bee.h * 0.35 + (h.evade || 0))), speed: h.lunge ? 10 : 2.4 });
      h.snd.chirp(1.5); h.flap = 0;
    },
    update(h, dt) {
      const bee = h.bee;
      // butterfly along a smooth path (Catmull-Rom)
      const u = Math.min(0.9999, h.t / h.T), n = h.pts.length - 1, f = u * n, i = Math.floor(f), k = f - i;
      const P = (j) => h.pts[Math.max(0, Math.min(n, j))];
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (-a + 3 * b - 3 * c + d) * k * k * k);
      h.bx = cr(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0]) + Math.sin(h.t * 7) * 8;
      h.by = cr(P(i - 1)[1], P(i)[1], P(i + 1)[1], P(i + 2)[1]) + Math.sin(h.t * 9.5) * 10 - (h.hop || 0);
      h.el.style.transform = `translate(${(h.bx - 15).toFixed(1)}px, ${(h.by - 13).toFixed(1)}px)`;
      // the big lunge… and the miss
      if (!h.lunged && h.t > 3.1) { h.lunged = true; h.lunge = true; h.snd.wee(); bee.squash.v -= 6; }
      if (h.lunge && h.t > 3.45) { h.lunge = false; h.hop = 0; h.missT = h.t; h.snd.boing(); bee.react("dizzy", 450); bee.wiggle(1); }
      if (h.lunge) h.hop = (h.hop || 0) + dt * 260;
      if (h.missT && !h.lunge) h.hop = Math.max(0, (h.hop || 0) - dt * 60);
      h.flap -= dt; if (h.flap < 0 && h.phase === "doing") { h.flap = 0.8; h.snd.flutter(0.25, 0.03); }
      if (h.phase !== "doing") { bee.follow = null; bee.gazeFn = () => [h.bx < bee.x ? -0.9 : 0.9, -0.2]; }
    },
    finale(h) { h.bee.follow = null; h.bee.tgt.sweat = 1; h.snd.sigh(); return 1500; },
    end(h) { h.el && h.el.remove(); h.bee.tgt.sweat = 0; h.bee.follow = null; },
    quietFinale: true,
  };

  // ── 📖 reading a tiny book with glasses… then dozing off on it ──
  H.reading = {
    weight: 1, face: "reading", dur: (caught) => (caught ? 19 : 24),
    start(h) {
      const bee = h.bee;
      bee.tgt.glasses = 1;
      h.book = add(h.layer, `
        <path d="M-17 -9 Q-8 -12 0 -8 Q8 -12 17 -9 V9 Q8 6 0 10 Q-8 6 -17 9Z" fill="#FF8FB4" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-15 -9 Q-7 -11 0 -7 V8 Q-7 4 -15 7Z" fill="#FFFDF6" stroke="${INK}" stroke-width="1.5"/>
        <path d="M15 -9 Q7 -11 0 -7 V8 Q7 4 15 7Z" fill="#FFFDF6" stroke="${INK}" stroke-width="1.5"/>
        <path d="M-12 -4 Q-7 -6 -3 -3 M-12 0 Q-7 -2 -3 1 M-12 4 Q-8 2 -4 4 M3 -3 Q7 -6 12 -4 M3 1 Q7 -2 12 0 M4 4 Q8 2 12 4" stroke="#C7B8D9" stroke-width="1.1" fill="none"/>
        <g class="hb-page"><path d="M15 -9 Q7 -11 0 -7 V8 Q7 4 15 7Z" fill="#FFF7E6" stroke="${INK}" stroke-width="1.4"/></g>`);
      h.page = h.book.querySelector(".hb-page");
      h.flipT = 2.2; h.flip = 1;
      bee.gazeFn = (t) => [Math.sin(t * 2.4) * 0.45 - 0.05, 0.7];
      if (h.caught) h.t = 9.6; // she finds him already asleep on his book
    },
    arms(h, t) { return h.sleep ? [-44, 44] : [-50 + Math.sin(t * 1.3) * 2, 50 - Math.sin(t * 1.3) * 2]; },
    update(h, dt) {
      const bee = h.bee, t = h.t;
      if (h.phase === "doing") {
        if (t < 7) {
          h.flipT -= dt;
          if (h.flipT < 0) { h.flipT = 2.3; h.flip = 0; h.snd.pageFlip(); }
        } else if (t < 9.4) { bee.force("sleepy"); bee.gazeFn = () => [0, 0.8]; bee.headBob = Math.sin(t * 2.2) * 5 - 6; if (!h.yawned) { h.yawned = true; h.snd.yawn(); } }
        else { if (!h.sleep) { h.sleep = true; h.snd.snore(0.3); } bee.force("asleep"); bee.gazeFn = null; bee.headBob = 10; }
      }
      h.flip = Math.min(1, h.flip + dt * 1.8);
      h.page.setAttribute("transform", `scale(${(1 - 2 * smooth(h.flip < 1 ? h.flip : 1) * (h.flip < 1 ? 1 : 0)).toFixed(3)} 1)`);
      const [lx, ly] = paw(bee, 0), [rx, ry] = paw(bee, 1);
      place(h.book, (lx + rx) / 2, (ly + ry) / 2 + (h.sleep ? -4 : 1), h.sleep ? -14 : 0);
      if (h.phase === "finale") { h.fade = Math.min(1, (h.fade || 0) + dt * 1.3); h.book.setAttribute("opacity", (1 - h.fade).toFixed(2)); }
    },
    finale(h) {
      const bee = h.bee;
      bee.headBob = 0; bee.gazeFn = null;
      if (h.sleep) { bee.force("blush"); h.snd.peek(); } else h.snd.chirp(1.2);
      setTimeout(() => { if (bee.tgt) bee.tgt.glasses = 0; }, 1100);
      return 1700;
    },
    quietFinale: true,
  };

  // ── 🫧 blowing bubbles (one pops on his face) ──
  H.bubbles = {
    weight: 1, face: "normal", dur: (c) => (c ? 7.4 : 9.4),
    start(h) {
      h.wand = add(h.layer, `<path d="M0 0 L9 -12" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M0 0 L9 -12" stroke="#9FE0F5" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="-17" r="5.6" fill="rgba(223,246,255,.55)" stroke="${INK}" stroke-width="2"/>`);
      h.big = add(h.layer, `<circle r="10" fill="rgba(222,245,255,.45)" stroke="#8FD8FF" stroke-width="1.4"/><ellipse cx="-3.5" cy="-4" rx="3" ry="2" fill="#fff" opacity=".85"/><path d="M4 4 q2 -2 2 -5" stroke="#FFC3E1" stroke-width="1.2" fill="none"/>`);
      h.big.setAttribute("opacity", "0");
      h.blowT = 0.6;
    },
    arms(h, t) { return [-12, -62 + Math.sin(t * 2) * 4]; },
    update(h, dt) {
      const bee = h.bee, t = h.t;
      const [rx, ry] = paw(bee, 1);
      place(h.wand, rx, ry, 0);
      const ring = toScreen(bee, rx + 12, ry - 17);
      if (h.phase === "doing") {
        h.blowT -= dt;
        if (h.blowT < 0 && t < h.dur - 3.2) {
          h.blowT = 1.5; bee.react("blow", 600); h.snd.blowBubble();
          for (let i = 0; i < 3; i++) h.ctl.particle("bubble", ring[0] + i * 5, ring[1] - i * 4, { dx: 18 + Math.random() * 30 });
        }
        // the big one grows in front of his face… and pops
        const gs = t - (h.dur - 3.0);
        if (gs > 0 && gs < 1.3) { bee.force("blow"); h.big.setAttribute("opacity", "1"); place(h.big, 92, 118 - gs * 4, 0, 0.2 + gs * 1.35); }
        if (gs >= 1.3 && !h.popped) {
          h.popped = true; h.big.setAttribute("opacity", "0"); h.snd.pop();
          const [fx, fy] = toScreen(bee, 92, 112);
          for (let i = 0; i < 5; i++) h.ctl.particle("drop", fx + (Math.random() - 0.5) * 34, fy + (Math.random() - 0.5) * 20);
          bee.force("happy_squint"); bee.startle(); bee.wiggle(-1);
          setTimeout(() => h.snd.giggle(2), 350);
        }
      } else { h.fade = Math.min(1, (h.fade || 0) + dt * 1.5); h.wand.setAttribute("opacity", (1 - h.fade).toFixed(2)); h.big.setAttribute("opacity", "0"); }
    },
    finale(h) { if (!h.popped) h.snd.giggle(1); return 1300; },
  };

  // ── 🟡 juggling pollen balls (one bonks his head) ──
  H.juggling = {
    weight: 1, face: "excited", dur: (c) => (c ? 6.6 : 8.6),
    start(h) {
      h.balls = [0, 1, 2].map(() => add(h.layer, `<circle r="5.4" fill="#FFD84D" stroke="${INK}" stroke-width="1.8"/><circle cx="-1.6" cy="-1.6" r="1" fill="#E8A21B"/><circle cx="1.8" cy="1.4" r=".9" fill="#E8A21B"/>`));
      h.bonkAt = h.dur - 2.6;
      h.bee.gazeFn = () => [0, -0.6];
    },
    arms(h, t) { const w = Math.sin(t * 8.4); return h.bonked ? [-20, 20] : [-28 + w * 14, 28 + w * 14]; },
    update(h, dt) {
      const bee = h.bee, t = h.t;
      const L = paw(bee, 0), R = paw(bee, 1);
      h.balls.forEach((b, k) => {
        let x, y, o = 1;
        if (k === 0 && t > h.bonkAt) {
          const s = Math.min(1, (t - h.bonkAt) / 1.05);          // one goes WAY up… and lands on his head
          x = R[0] + (92 - R[0]) * s; y = R[1] - Math.sin(Math.PI * s) * 150 + (52 - R[1]) * s;
          if (s >= 1 && !h.bonked) {
            h.bonked = true; h.snd.bonk(); bee.force("dizzy"); bee.wiggle(1); bee.squash.v -= 8;
            setTimeout(() => { if (h.bee.forced === "dizzy") h.bee.force("happy_squint"); }, 1200);
          }
          if (h.bonked) { const d = Math.min(1, (t - h.bonkAt - 1.05) / 0.9); x = 92 + d * 30; y = 52 + d * d * 140; o = 1 - d; }
        } else if (h.bonked && k > 0) {
          const d = Math.min(1, (t - h.bonkAt - 1.05) / 0.8);
          x = (k === 1 ? L[0] : R[0]); y = (k === 1 ? L[1] : R[1]) + d * d * 70; o = 1 - d;
        } else {
          const s = (t * 1.25 + k / 1.5) % 2, from = s < 1 ? L : R, to = s < 1 ? R : L, p = s % 1;
          x = from[0] + (to[0] - from[0]) * p; y = from[1] + (to[1] - from[1]) * p - 4 * 58 * p * (1 - p);
        }
        place(b, x, y, 0); b.setAttribute("opacity", Math.max(0, o).toFixed(2));
        if (k === 0) bee.gazeFn = () => [(x - 92) / 60, Math.max(-1, Math.min(1, (y - 100) / 60))];
      });
      if (h.phase !== "doing") h.balls.forEach((b) => b.setAttribute("opacity", "0"));
    },
    finale(h) { h.snd.giggle(1); return 1300; },
  };

  // ── 🌱 watering his little flower (it grows a stage each day she drinks water) ──
  function plant(stage) {
    const st = Math.min(6, stage);
    const hgt = [5, 9, 13, 17, 20, 22, 23][st];
    let p = `<path d="M0 0 Q-1.5 ${-hgt / 2} 0 ${-hgt}" stroke="#5FAE6B" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    const leaf = (y, dir, s = 1) => `<path d="M0 ${y} q${dir * 6 * s} ${-4 * s} ${dir * 8 * s} ${-1 * s} q${-dir * 3 * s} ${4 * s} ${-dir * 8 * s} ${1 * s}Z" fill="#7CC77F" stroke="${INK}" stroke-width=".9"/>`;
    p += leaf(-2, -1, 0.8) + leaf(-3, 1, 0.8);
    if (st >= 2) p += leaf(-8, -1) + leaf(-10, 1);
    if (st === 3) p += `<ellipse cx="0" cy="${-hgt - 2}" rx="2.6" ry="3.6" fill="#FF8FB4" stroke="${INK}" stroke-width="1"/>`;
    const flower = (cx, cy, r) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${(cx + Math.cos((a * Math.PI) / 180) * r).toFixed(1)}" cy="${(cy + Math.sin((a * Math.PI) / 180) * r).toFixed(1)}" rx="${(r * 0.75).toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" transform="rotate(${a} ${(cx + Math.cos((a * Math.PI) / 180) * r).toFixed(1)} ${(cy + Math.sin((a * Math.PI) / 180) * r).toFixed(1)})" fill="#FF9EC0" stroke="${INK}" stroke-width=".9"/>`).join("") + `<circle cx="${cx}" cy="${cy}" r="${(r * 0.6).toFixed(1)}" fill="#FFD84D" stroke="${INK}" stroke-width=".9"/>`;
    if (st >= 4) p += flower(0, -hgt - 3, st >= 5 ? 4.2 : 3.2);
    if (st >= 6) p += `<path d="M0 -12 Q5 -16 7 -20" stroke="#5FAE6B" stroke-width="1.8" fill="none"/>` + flower(7, -22, 2.8);
    return `<g class="hb-plant">${p}</g>`;
  }
  H.watering = {
    weight: 1.2, face: "tidy", dur: (c) => (c ? 7 : 8),
    start(h) {
      const L = window.BumbleLife;
      h.info = L ? L.flower() : { stage: 1, grew: false };
      h.stage = h.info.grew ? Math.max(0, h.info.stage - 1) : h.info.stage;
      h.pot = add(h.layer, `<g class="hb-plantwrap">${plant(h.stage)}</g><path d="M-9 0 H9 L7 13 Q0 15 -7 13Z" fill="#E9967A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><rect x="-10.5" y="-2" width="21" height="4.5" rx="2" fill="#F4AE92" stroke="${INK}" stroke-width="1.6"/>`);
      h.can = add(h.layer, `<path d="M-7 -6 H7 V6 Q0 9 -7 6Z" fill="#9FD8F2" stroke="${INK}" stroke-width="1.8"/><path d="M-7 -2 L-17 -9" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/><path d="M-7 -2 L-17 -9" stroke="#9FD8F2" stroke-width="1.8" stroke-linecap="round"/><path d="M4 -6 q5 -6 6 2" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
      h.drops = [0, 1, 2].map(() => add(h.layer, `<path d="M0 -2.4 C -1.8 0, -1.8 2.2, 0 2.4 C 1.8 2.2, 1.8 0, 0 -2.4Z" fill="#8FD0FF"/>`));
      h.plantWrap = h.pot.querySelector(".hb-plantwrap");
      h.bee.gazeFn = () => [-0.8, 0.6];
    },
    arms(h, t) { return [18 + Math.sin(t * 2) * 4, -8]; },
    update(h, dt) {
      const bee = h.bee, t = h.t;
      const [lx, ly] = paw(bee, 0);
      const pouring = h.phase === "doing" && t > 0.6;
      place(h.can, lx - 2, ly - 2, pouring ? -28 : -8);
      place(h.pot, 47, 166, 0);
      h.drops.forEach((d, k) => {
        const p = ((t * 1.6 + k / 3) % 1);
        place(d, lx - 18 - p * 6, ly - 6 + p * 22, 0);
        d.setAttribute("opacity", pouring ? (1 - p).toFixed(2) : "0");
      });
      h.plantWrap.setAttribute("transform", `rotate(${(Math.sin(t * 5) * (pouring ? 6 : 2)).toFixed(1)}) scale(${(h.pop || 1).toFixed(3)})`);
      if (h.info.grew && !h.grown && t > 3.6) {
        h.grown = true; h.stage = h.info.stage; h.plantWrap.innerHTML = plant(h.stage); h.pop = 0.4;
        h.snd.tada(); const [px, py] = toScreen(bee, 47, 150); for (let i = 0; i < 4; i++) h.ctl.particle("spark", px + (Math.random() - 0.5) * 24, py);
        if (window.BumbleLife) window.BumbleLife.flowerCelebrated();
      }
      if (h.pop && h.pop < 1) h.pop = Math.min(1, h.pop + dt * 1.6);
      if (h.phase !== "doing") { h.fade = Math.min(1, (h.fade || 0) + dt * 1.2); [h.pot, h.can].forEach((g) => g.setAttribute("opacity", (1 - h.fade).toFixed(2))); }
    },
    finale(h) { h.bee.gazeFn = null; h.ctl.burst("heart", 1); h.snd.proud(); return 1800; },
  };

  // ── 🎩 magic trick: a flower out of a tiny hat, just for her ──
  H.magic = {
    weight: 0.9, caughtOk: false, face: "normal", dur: 6.2, finaleFace: "blush",
    start(h) {
      h.hat = add(h.layer, `<ellipse cx="0" cy="0" rx="15" ry="4" fill="#3A2E4F" stroke="${INK}" stroke-width="1.6"/><path d="M-10 0 V-17 Q0 -20 10 -17 V0Z" fill="#3A2E4F" stroke="${INK}" stroke-width="1.6"/><path d="M-10 -5 Q0 -2 10 -5 V-9 Q0 -6 -10 -9Z" fill="#FF8FB4"/><ellipse cx="0" cy="-17.5" rx="10" ry="3" fill="#251C33"/>`);
      h.wand = add(h.layer, `<path d="M0 0 L-14 10" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M-11 8 L-14 10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`);
      h.flower = add(h.layer, `<path d="M0 0 V-14" stroke="#5FAE6B" stroke-width="2.2"/><path d="M0 -6 q-6 -2 -7 -6 q5 0 7 4" fill="#7CC77F" stroke="${INK}" stroke-width=".8"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${(Math.cos((a * Math.PI) / 180) * 4.5).toFixed(1)}" cy="${(-17 + Math.sin((a * Math.PI) / 180) * 4.5).toFixed(1)}" rx="3.6" ry="2.6" transform="rotate(${a} ${(Math.cos((a * Math.PI) / 180) * 4.5).toFixed(1)} ${(-17 + Math.sin((a * Math.PI) / 180) * 4.5).toFixed(1)})" fill="#FF8FB4" stroke="${INK}" stroke-width=".9"/>`).join("")}<circle cx="0" cy="-17" r="2.8" fill="#FFD84D" stroke="${INK}" stroke-width=".9"/>`);
      h.flower.setAttribute("opacity", "0");
      h.taps = 0;
    },
    arms(h, t) {
      const s = h.t;
      if (s > 2.9) return [44 + Math.sin(t * 3) * 3, -10];
      if (s > 0.8 && s < 2.4) return [-10, 40 + Math.abs(Math.sin((s - 0.8) * Math.PI * 1.9)) * -30];
      return [-10, 10];
    },
    update(h, dt) {
      const bee = h.bee, s = h.t;
      place(h.hat, 93, 170, 0);
      const [rx, ry] = paw(bee, 1), [lx, ly] = paw(bee, 0);
      place(h.wand, rx, ry, 0);
      const tapIdx = s > 0.8 ? Math.floor((s - 0.8) * 1.9 + 0.5) : 0;
      if (tapIdx > h.taps && tapIdx <= 3 && s < 2.5) { h.taps = tapIdx; h.snd.ting(tapIdx); const [hx, hy] = toScreen(bee, 93, 152); h.ctl.particle("spark", hx, hy); }
      if (s > 2.5 && !h.poofed) {
        h.poofed = true; h.snd.poof(); const [hx, hy] = toScreen(bee, 93, 152);
        for (let i = 0; i < 5; i++) h.ctl.particle("puff", hx + (Math.random() - 0.5) * 30, hy + (Math.random() - 0.5) * 14);
        h.flower.setAttribute("opacity", "1"); h.fp = 0;
      }
      if (h.poofed) {
        h.fp = Math.min(1, h.fp + dt * 1.3);
        const k = smooth(h.fp);
        const x = 93 + (lx - 4 - 93) * Math.max(0, k * 1.6 - 0.6), y = (152 - 10 * Math.sin(Math.PI * Math.min(1, h.fp * 2))) + (ly - 6 - 152) * Math.max(0, k * 1.6 - 0.6);
        place(h.flower, x, y, -10 * k, 0.6 + 0.6 * Math.min(1, h.fp * 2));
        if (h.fp > 0.6 && !h.offered) { h.offered = true; bee.force("blush"); h.snd.ahh(); h.ctl.burst("heart", 2); }
      }
      if (h.phase !== "doing") { h.fade = Math.min(1, (h.fade || 0) + dt * 0.9); [h.hat, h.wand, h.flower].forEach((g) => g.setAttribute("opacity", (1 - h.fade).toFixed(2))); }
    },
    finale(h) { return 1500; },
    quietFinale: true,
  };

  window.BumbleHobbies = H;
  window.BumbleHobbies.paw = paw;
})();
