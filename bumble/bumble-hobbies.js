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

  window.BumbleHobbies = H;
  window.BumbleHobbies.paw = paw;
})();
