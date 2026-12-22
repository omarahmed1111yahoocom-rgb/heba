/* Bumble 🐝 lives with her (Phase 4): he notices what she does in the app and reacts.
   The app tells him through window events (heba:log, heba:tab, heba:nick, heba:note, heba:sticker).
   Reactions run like his hobbies (same safety rules), but start right away and win over a game he's playing.
   He only ever reacts to the good stuff: nothing sad or guilty for missing water or meals. */
(() => {
  const H = window.BumbleHobbies;
  const ART = window.BumbleArt;
  if (!H || !ART) return;
  const INK = "#2C221E", PINK = "#FF8FB4";
  const NS = "http://www.w3.org/2000/svg";
  const add = (parent, html) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; parent.appendChild(g); return g; };
  const place = (g, x, y, rot = 0, sc = 1) => g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
  const ease = (cur, target, dt, speed) => cur + (target - cur) * (1 - Math.exp(-dt * speed));
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const paw = H.paw;
  const B = () => window.Bumble;
  const app = () => (typeof S !== "undefined" && S ? S : null);
  const SND = () => window.BumbleSound || new Proxy({}, { get: () => () => {} });
  const cairoHour = () => { const d = new Date(Date.now() + 2 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const dayKey = () => { const s = app(); return (s && s.today) || new Date(Date.now() - 3600e3).toISOString().slice(0, 10); };
  const done = (k) => { try { return localStorage.getItem("heba.bbDid." + k) === dayKey(); } catch { return false; } };
  const mark = (k) => { try { localStorage.setItem("heba.bbDid." + k, dayKey()); } catch { /* private mode */ } };

  // viewBox point → screen point (same math the hobbies use)
  const toScreen = (bee, x, y) => {
    const k = bee.P ? bee.P.sizeK : 1;
    const fx = bee.faceX >= 0 ? x - 34 : 34 + 156 - x;
    const cx = bee.x + bee.w / 2, oy = bee.y + bee.h * 0.7;
    return [cx + (fx * bee.s - bee.w / 2) * k, oy + ((y - 2) * bee.s - bee.h * 0.7) * k];
  };
  const mouth = (bee) => toScreen(bee, 92, 122);

  // ── looks ──
  const base = ART.EXPRESSIONS.normal;
  Object.assign(ART.EXPRESSIONS, {
    rx_peace: { ...base, lidTop: 1, mouth: "smile", cheeks: 0.55, antSpread: 10, antCurl: 8, hover: 0.3, wing: 0.3 },
    rx_chew: { ...base, squint: 1, mouth: "cat", cheeks: 0.9, antSpread: -8, antCurl: -10, hover: 0.8, wing: 1 },
    rx_oops: { ...base, squint: 1, mouth: "o", cheeks: 1, blush: 1, antSpread: 30, antCurl: 26, hover: 0.6, wing: 0.7 },
  });

  let css = false;
  function style() {
    if (css) return;
    css = true;
    const st = document.createElement("style");
    st.textContent = `
      .rx-bubble{position:absolute;transform:translate(-50%,-100%);background:#fff;border:1.6px solid #E3D6F3;border-radius:12px;padding:2px 9px 3px;
        font:800 12.5px ui-rounded,"SF Pro Rounded",system-ui,sans-serif;color:#6a4fd6;white-space:nowrap;pointer-events:none;
        box-shadow:0 3px 10px rgba(58,46,79,.12);animation:rx-pop .28s cubic-bezier(.3,1.6,.5,1);transition:opacity .3s}
      .rx-bubble:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-5px;border:5px solid transparent;border-top-color:#fff;border-bottom:0}
      .rx-bubble.out{opacity:0}
      @keyframes rx-pop{0%{transform:translate(-50%,-100%) scale(.3);opacity:0}100%{transform:translate(-50%,-100%) scale(1);opacity:1}}
      .rx-food{position:absolute;font-size:24px;line-height:1;margin:-12px 0 0 -12px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.15))}
      .rx-glow{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,244,200,.9) 0,rgba(255,236,170,.45) 40%,rgba(255,236,170,0) 70%);transition:opacity .8s}
      .rx-confetti{position:absolute;width:7px;height:11px;border-radius:2px;pointer-events:none;animation:rx-conf 1.5s cubic-bezier(.2,.6,.4,1) forwards}
      @keyframes rx-conf{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}
      @media (prefers-reduced-motion: reduce){.rx-confetti{display:none}}`;
    document.head.appendChild(st);
  }
  // a little speech bubble over his head
  function bubble(bee, text, ms = 1700) {
    style();
    bee.fxl.querySelectorAll(".rx-bubble").forEach((x) => x.remove()); // one at a time
    const d = document.createElement("div");
    d.className = "rx-bubble"; d.textContent = text;
    bee.fxl.appendChild(d);
    const t0 = performance.now();
    const step = () => {
      if (!d.isConnected) return;
      const [hx, hy] = toScreen(bee, 92, 26);
      d.style.left = Math.max(54, Math.min(innerWidth - 54, hx)).toFixed(1) + "px";
      d.style.top = Math.max(26, hy).toFixed(1) + "px";
      if (performance.now() - t0 < ms) requestAnimationFrame(step);
      else { d.classList.add("out"); setTimeout(() => d.remove(), 320); }
    };
    step();
    return d;
  }
  function confetti(bee, n = 18) {
    style();
    const [cx, cy] = bee.center();
    const cols = ["#FF8FB4", "#FFD95A", "#8FD8FF", "#B79CFF", "#7CC77F", "#FF6F9C"];
    for (let i = 0; i < n; i++) {
      const d = document.createElement("div");
      d.className = "rx-confetti";
      d.style.left = cx + rand(-10, 10) + "px"; d.style.top = cy - bee.h * 0.2 + "px";
      d.style.background = cols[i % cols.length];
      const a = rand(0, Math.PI * 2), r = rand(50, 120);
      d.style.setProperty("--dx", (Math.cos(a) * r).toFixed(0) + "px");
      d.style.setProperty("--dy", (Math.sin(a) * r * 0.7 + 60).toFixed(0) + "px");
      d.style.setProperty("--r", rand(-540, 540).toFixed(0) + "deg");
      d.style.animationDelay = rand(0, 0.15).toFixed(2) + "s";
      bee.fxl.appendChild(d);
      setTimeout(() => d.remove(), 1800);
    }
  }
  // a free spot for him next to something on the page (never over a button)
  function spotNear(ctl, r) {
    if (!r) return null;
    try { return ctl.findSpot({ prefer: [r.left + r.width / 2, r.top + r.height / 2], near: ctl.bee.center() }); } catch { return null; }
  }
  const visible = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 40 && r.top < innerHeight - 80 ? r : null; };

  // ── props ──
  const PROPS = {
    cup: `<path d="M-6.5 -9 H6.5 L5 6.5 H-5Z" fill="#E3F6FF" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M-5.6 -2.5 H5.6 L5 6.5 H-5Z" fill="#8FD8FF"/><path d="M-3.6 -6.5 v4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
    heart: `<path transform="scale(2.3)" d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#FF6F9C" stroke="${INK}" stroke-width=".8"/>
      <path transform="scale(2.3)" d="M-3.6 -3.4 q1 -1.4 2.2 -1.2" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`,
    letter: `<rect x="-13" y="-9" width="26" height="18" rx="2.5" fill="#FFFDF6" stroke="${INK}" stroke-width="2"/>
      <path d="M-13 -8 L0 2 L13 -8" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path transform="translate(0 3) scale(.75)" d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#FF6F9C" stroke="${INK}" stroke-width="1"/>`,
    crown: `<path d="M-20 6 L-22 -12 L-11 -3 L0 -18 L11 -3 L22 -12 L20 6Z" fill="#FFD95A" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-20 6 H20" stroke="${INK}" stroke-width="2.4"/><circle cx="0" cy="-2" r="3" fill="${PINK}" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="-12" cy="1" r="2" fill="#8FD8FF" stroke="${INK}" stroke-width="1.2"/><circle cx="12" cy="1" r="2" fill="#8FD8FF" stroke="${INK}" stroke-width="1.2"/>`,
    moon: `<path d="M6 -11 A12 12 0 1 0 6 11 A9.5 9.5 0 1 1 6 -11Z" fill="#FFE7A0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  };
  const prop = (h, name) => add(h.layer, PROPS[name]);

  // every reaction is a "special" hobby: never picked at random, only started by something she did
  const R = {};
  const def = (name, impl) => { H[name] = R[name] = Object.assign({ special: true, reaction: true, quietFinale: true, pri: 1 }, impl); };

  // 💧 every drink: cheers! (taps in a row keep the cheers going; four in a row = a happy spin)
  def("rx_cheers", {
    dur: 1.35, face: "happy_squint", finaleFace: "happy_squint",
    start(h) { h.cup = prop(h, "cup"); h.n = 1; h.clinkAt = 0.32; h.big = !!(h.opts && h.opts.big); h.sipAt = h.big ? 0.55 : 99; },
    again(h, opts) {
      h.n++; h.t = Math.min(h.t, 0.15); h.clinkAt = 0.32; h.dur = Math.max(h.dur, 1.35);
      if (opts && opts.big) { h.big = true; h.sipAt = 0.55; }
      if (h.n === 4) { h.bee.doSpin(); SND().giggle(3); bubble(h.bee, "so thirsty! 💦"); h.ctl.burst("drop", 3); }
    },
    arms: (h, t) => [Math.sin(t * 1.85) * 3, -66 + Math.sin(t * 9) * 5],
    update(h) {
      const bee = h.bee, s = h.t;
      const [px, py] = paw(bee, 1);
      place(h.cup, px + 2, py - 7, 14, 1.1);
      if (s > h.clinkAt) {
        h.clinkAt = 99;
        SND().ting(4); setTimeout(() => SND().ting(5), 70);
        const [sx, sy] = toScreen(bee, px + 2, py - 14);
        h.ctl.particle("spark", sx, sy, { dx: rand(-6, 6) });
        bee.squash.v -= 3;
      }
      if (s > h.sipAt) { h.sipAt = 99; bee.force("sipping"); SND().slurp(); setTimeout(() => { if (h.ctl.hobby === h) { bee.force("happy_squint"); bee.wiggle(1); h.ctl.burst("heart", 2); } }, 650); h.dur = Math.max(h.dur, 1.9); }
    },
    finale() { return 250; },
  });

  // 💧 her water goal: a loop around her bottle, then a victory dance on the cap
  def("rx_goal", {
    pri: 5, loud: true, moves: true, dur: 6.2, face: "excited", finaleFace: "happy_squint",
    start(h) {
      const bee = h.bee;
      h.r = visible(document.getElementById("glass"));
      h.stage = 0;
      SND().wee();
      if (!h.r) { h.stage = 3; h.danceAt = 0.2; return; }
      const r = h.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      h.c = [cx, cy]; h.rx = r.width / 2 + bee.w * 0.45; h.ry = r.height / 2 + bee.h * 0.25;
      const [bx, by] = bee.center();
      h.a0 = Math.atan2(by - cy, bx - cx);
      bee.follow = () => {
        const p = Math.min(1, h.t / 2);
        const a = h.a0 - smooth(p) * Math.PI * 2;
        const x = h.c[0] + Math.cos(a) * h.rx - bee.w / 2, y = h.c[1] + Math.sin(a) * h.ry - bee.h / 2;
        return { x: Math.max(2, Math.min(innerWidth - bee.w - 2, x)), y: Math.max(30, Math.min(innerHeight - bee.h - 70, y)), speed: 9 };
      };
      h.stage = 1;
    },
    arms: (h, t) => (h.stage >= 3 ? [70 + Math.sin(t * 12) * 18, -70 - Math.sin(t * 12 + 1) * 18] : [30, -30]),
    update(h) {
      const bee = h.bee, s = h.t;
      if (h.stage === 1 && s > 2.05) {
        h.stage = 2;
        bee.follow = null;
        const r = h.r, Sp = window.Bumble.debug.spots;
        let x = r.left + r.width / 2 - bee.w / 2, y = r.top - bee.h * 0.8;
        if (y < 40 || Sp.blocked(x, y, bee.w, bee.h, h.ctl.ignoreEls())) { const sp = spotNear(h.ctl, r); if (sp) { x = sp.x; y = sp.y; } }
        bee.flyTo(x, y, { kind: "hop", onLand: () => { if (h.ctl.hobby === h) { h.stage = 3; h.danceAt = h.t + 0.1; } } });
      }
      if (h.stage === 3 && s > h.danceAt) {
        h.stage = 4;
        SND().tada(); confetti(bee, 22); h.ctl.burst("heart", 3); bubble(bee, "goal done!! 🎉💧", 2200);
        h.dur = Math.max(h.dur, h.t + 2.6);
        setTimeout(() => { if (h.ctl.hobby === h) { bee.doSpin(); SND().whoosh(); } }, 900);
      }
    },
    finale(h) { SND().giggle(2); return 900; },
    end(h) { h.bee.follow = null; },
  });

  // 🐳 a whole extra bottle past her goal: he spouts water like a little whale
  def("rx_over", {
    pri: 2, dur: 2.4, face: "happy_squint",
    start(h) { bubble(h.bee, "extra hydrated 🐳"); SND().blowBubble(); h.sp = 0; },
    update(h, dt) {
      const bee = h.bee;
      h.sp -= dt;
      if (h.sp < 0 && h.t < 1.8) { h.sp = 0.12; const [x, y] = toScreen(bee, 94, 40); h.ctl.particle("drop", x + rand(-4, 4), y, { dx: rand(-40, 40) }); }
    },
    finale() { SND().giggle(1); return 300; },
  });

  // 🙈 undo
  def("rx_oops", {
    dur: 1.4, face: "rx_oops",
    start(h) { SND().eep(); bubble(h.bee, "oops 🙈", 1300); h.bee.wiggle(-1); },
    update() {},
    finale() { return 200; },
  });

  // 🍽️ a meal: the food flies into his mouth and he chews (all 3 meals = a happy full belly)
  def("rx_nom", {
    pri: 2, dur: 2.6, face: "excited", finaleFace: "happy_squint",
    start(h) {
      style();
      const o = h.opts || {};
      h.full = !!o.full;
      if (h.full) h.dur = 4.6;
      const d = (h.food = document.createElement("div"));
      d.className = "rx-food"; d.textContent = o.emoji || "🍽️";
      h.bee.fxl.appendChild(d);
      const r = o.from;
      h.f0 = r ? [r.left + Math.min(r.width - 20, 40), r.top + r.height / 2] : [innerWidth / 2, innerHeight * 0.6];
      h.k = 0;
      h.bee.gazeFn = () => [-0.3, 0.4];
    },
    arms: (h, t) => (h.full && h.t > 2.4 ? [-38 + Math.sin(t * 9) * 10, 38 - Math.sin(t * 9) * 10] : [0, 0]),
    update(h) {
      const bee = h.bee, s = h.t;
      if (h.food) {
        const p = Math.min(1, s / 0.65), [mx, my] = mouth(bee);
        const x = h.f0[0] + (mx - h.f0[0]) * smooth(p), y = h.f0[1] + (my - h.f0[1]) * smooth(p) - Math.sin(Math.PI * p) * 60;
        h.food.style.left = x.toFixed(1) + "px"; h.food.style.top = y.toFixed(1) + "px";
        h.food.style.transform = `scale(${(1.2 - 0.6 * p).toFixed(2)}) rotate(${(p * 200).toFixed(0)}deg)`;
        if (p > 0.45 && !h.open) { h.open = 1; bee.force("excited"); bee.gazeFn = null; }
        if (p >= 1) { h.food.remove(); h.food = null; bee.squash.v -= 5; SND().pop(); h.chewAt = s; }
      }
      if (h.chewAt != null && s - h.chewAt < 1.3) {
        const c = Math.floor((s - h.chewAt) / 0.2);
        if (c !== h.k) { h.k = c; bee.force(c % 2 ? "rx_chew" : "happy_squint"); if (c % 2) SND().chirp(0.8, 0, 0.05); }
      } else if (h.chewAt != null && !h.yum) {
        h.yum = 1; bee.force("happy_squint"); bubble(bee, h.full ? "all 3 meals!! 🥰" : "nom nom 😋", 1500); h.ctl.burst("heart", 1);
      }
      if (h.full && s > 2.4 && !h.pat) { h.pat = 1; bee.force("blush"); SND().ahh(); setTimeout(() => { if (h.ctl.hobby === h) bubble(bee, "so full 🥰", 1500); }, 900); }
    },
    finale(h) { if (h.full) h.ctl.burst("heart", 2); return 500; },
    end(h) { if (h.food) h.food.remove(); h.bee.gazeFn = null; },
  });

  // 🤲 a prayer: calm and quiet; he closes his eyes and bows a little (all 5 = a soft glow)
  def("rx_pray", {
    pri: 2, dur: 2.8, face: "rx_peace", finaleFace: "rx_peace",
    start(h) {
      h.all = !!(h.opts && h.opts.all);
      h.bee.calm = 1;
      if (h.all) {
        style(); h.dur = 4.2;
        h.glow = document.createElement("div"); h.glow.className = "rx-glow"; h.glow.style.opacity = "0";
        h.bee.layer.insertBefore(h.glow, h.bee.root); // behind him
        h.moon = prop(h, "moon"); h.moon.setAttribute("opacity", "0");
      }
      h.g = 0;
    },
    update(h, dt) {
      const bee = h.bee, s = h.t;
      bee.headBob = ease(bee.headBob, s < h.dur - 0.5 ? 7 : 0, dt, 4);
      if (s > 0.8 && !h.sp) { h.sp = 1; const [x, y] = toScreen(bee, 92, 40); h.ctl.particle("spark", x, y, { dx: 0 }); }
      if (h.all) {
        h.g = ease(h.g, s < h.dur - 0.6 ? 1 : 0, dt, 2.5);
        const [cx, cy] = bee.center(), R = bee.w * 1.2;
        Object.assign(h.glow.style, { left: cx - R + "px", top: cy - R + "px", width: 2 * R + "px", height: 2 * R + "px", opacity: h.g.toFixed(2) });
        place(h.moon, 36, 10 - h.g * 6, -14, 1.1);
        h.moon.setAttribute("opacity", h.g.toFixed(2));
        if (s > 1.6 && !h.sp2) { h.sp2 = 1; const [x, y] = toScreen(bee, 140, 30); h.ctl.particle("spark", x, y, { dx: 0 }); }
      }
    },
    finale(h) { if (h.all) h.ctl.burst("heart", 1); return 600; },
    end(h) { h.bee.headBob = 0; h.bee.calm = h.ctl.quiet ? 1 : 0; if (h.glow) h.glow.remove(); },
  });

  // 🥰 great mood: a happy spin
  def("rx_great", {
    pri: 2, loud: true, dur: 2.2, face: "happy_squint",
    start(h) { h.bee.doSpin(); SND().wee(); h.ctl.burst("heart", 3); setTimeout(() => { if (h.ctl.hobby === h) { bubble(h.bee, "yaaay 🥰"); SND().giggle(3); } }, 700); },
    arms: (h, t) => [60 + Math.sin(t * 10) * 12, -60 - Math.sin(t * 10) * 12],
    update() {},
    finale() { return 300; },
  });

  // 😢 sad: he comes close, holds out a big heart, and stays quiet with her for a while
  def("rx_comfort", {
    pri: 5, moves: true, dur: 8, face: "hug", finaleFace: "blush",
    start(h) {
      const bee = h.bee;
      bee.calm = 1;
      h.heart = prop(h, "heart"); h.heart.setAttribute("opacity", "0");
      const sp = spotNear(h.ctl, visible(document.querySelector(".mood-card")));
      if (sp && Math.hypot(sp.x - bee.x, sp.y - bee.y) > 20) bee.flyTo(sp.x, sp.y, { kind: "fly", onLand: () => { h.landed = h.t; } });
      else h.landed = 0.2;
      SND().chirp(0.9, 0, 0.06);
    },
    arms: (h) => (h.landed != null ? [-46, 46] : [0, 0]),
    update(h, dt) {
      const bee = h.bee;
      if (h.landed == null) return;
      const s = h.t - h.landed;
      h.hv = ease(h.hv || 0, 1, dt, 5);
      const [ax, ay] = paw(bee, 0), [bx, by] = paw(bee, 1);
      place(h.heart, (ax + bx) / 2, Math.min(ay, by) - 6 + Math.sin(h.t * 2.2) * 1.5, 0, 0.4 + 0.6 * h.hv);
      h.heart.setAttribute("opacity", h.hv.toFixed(2));
      if (s > 0.5 && !h.b) { h.b = 1; bubble(bee, "I'm here 🤍", 2600); SND().forgive(); }
      if (s > 4 && !h.b2) { h.b2 = 1; bubble(bee, "Omar loves you 💌", 2400); h.ctl.burst("heart", 1); }
    },
    finale(h) { return 900; },
    end(h) {
      h.bee.calm = h.ctl.quiet ? 1 : 0;
      setTimeout(() => { h.ctl.lastHobbyEnd = performance.now() + 20000; }, 0); // no games for a little while after
    },
  });

  // 😫 tired: nightcap, a big yawn with her
  def("rx_tired", {
    pri: 2, dur: 3.2, face: "sleepy", finaleFace: "normal",
    start(h) { h.bee.tgt.cap = 1; SND().yawn(); setTimeout(() => { if (h.ctl.hobby === h) bubble(h.bee, "me too… 😴", 1800); }, 700); },
    arms: (h, t) => (h.t < 1.4 ? [96, -96] : [0, 0]),
    update() {},
    finale() { return 400; },
    end(h) { h.bee.tgt.cap = 0; },
  });

  // 💊 vitamins: a little flex
  def("rx_flex", {
    dur: 1.9, face: "effort", finaleFace: "happy_squint",
    start(h) { SND().hup(); setTimeout(() => { if (h.ctl.hobby === h) { h.bee.force("happy_squint"); bubble(h.bee, "strong! 💪", 1300); SND().proud(); } }, 700); },
    arms: (h, t) => { const pump = Math.sin(t * 9) * 9; return [46 + pump, -46 - pump]; },
    update() {},
    finale() { return 200; },
  });

  // 💌 a new note from Omar: mailman Bumble flies the envelope to her note card
  def("rx_mail", {
    pri: 4, moves: true, dur: 5, face: "excited", finaleFace: "blush",
    start(h) {
      const bee = h.bee;
      h.env = prop(h, "letter");
      h.card = visible(document.querySelector(".note-card.omar")) || visible(document.querySelector(".note-card"));
      const sp = spotNear(h.ctl, h.card);
      SND().chirp(1.2, 0, 0.08);
      if (sp && Math.hypot(sp.x - bee.x, sp.y - bee.y) > 20) bee.flyTo(sp.x, sp.y, { kind: "fly", onLand: () => { h.landed = h.t; } });
      else h.landed = 0.3;
      h.give = 0;
    },
    arms: (h) => (h.landed != null && h.t - h.landed > 0.3 ? [-70, 70] : [-50, 50]),
    update(h, dt) {
      const bee = h.bee;
      const [ax, ay] = paw(bee, 0), [bx, by] = paw(bee, 1);
      const s = h.landed == null ? -1 : h.t - h.landed;
      h.give = ease(h.give, s > 0.6 ? 1 : 0, dt, 4);
      place(h.env, (ax + bx) / 2 - h.give * 26, Math.min(ay, by) - 4 - h.give * 10, -8 + h.give * -10, 1 + h.give * 0.15);
      h.env.setAttribute("opacity", (1 - Math.max(0, (s - 1.2) / 0.5)).toFixed(2));
      if (s > 0.7 && !h.say) { h.say = 1; bubble(bee, "for you 💌", 2000); SND().mwah(); }
      if (s > 1.4 && !h.hearts) {
        h.hearts = 1;
        const c = h.card;
        if (c) { h.ctl.particle("bigheart", c.left + c.width * 0.5, c.top + c.height * 0.4); h.ctl.particle("heart", c.left + c.width * 0.3, c.top + c.height * 0.5); h.ctl.particle("heart", c.left + c.width * 0.7, c.top + c.height * 0.45); }
        h.dur = Math.min(h.dur, h.t + 0.8);
      }
    },
    finale() { return 900; },
  });

  // 🌟 after she sees a new sticker: he claps
  def("rx_clap", {
    pri: 2, dur: 1.8, face: "excited", finaleFace: "happy_squint",
    start(h) { h.c = 0; bubble(h.bee, (h.opts && h.opts.text) || "yay! ✨", 1600); },
    arms: (h, t) => [-58 + Math.sin(t * 17) * 20, 58 - Math.sin(t * 17) * 20],
    update(h) { const c = Math.floor(h.t / 0.185); if (c !== h.c && h.t < 1.5) { h.c = c; if (c % 2) SND().pop(); } if (h.t > 0.6 && !h.sp) { h.sp = 1; h.ctl.burst("spark", 3); } },
    finale() { return 300; },
  });

  // 👑 a perfect day (water + all meals + prayers): crown, confetti, spin
  def("rx_party", {
    pri: 6, loud: true, dur: 4.8, face: "excited", finaleFace: "happy_squint",
    start(h) { h.crown = prop(h, "crown"); h.c = 0; SND().tada(); confetti(h.bee, 26); bubble(h.bee, "perfect day!! 👑", 2600); h.ctl.burst("heart", 3); },
    arms: (h, t) => [70 + Math.sin(t * 12) * 16, -70 - Math.sin(t * 12 + 1) * 16],
    update(h, dt) {
      h.c = ease(h.c, 1, dt, 5);
      place(h.crown, 94, 34 - (1 - h.c) * 30 + Math.sin(h.t * 6) * 1.5, -6, 1.1);
      h.crown.setAttribute("opacity", h.c.toFixed(2));
      if (h.t > 1.4 && !h.sp) { h.sp = 1; h.bee.doSpin(); SND().whoosh(); }
      if (h.t > 2.6 && !h.c2) { h.c2 = 1; confetti(h.bee, 16); SND().giggle(3); }
    },
    finale() { return 1000; },
  });

  // 📅 "My week": reading glasses on, he looks over her week (and is proud)
  def("rx_review", {
    dur: 3.4, face: "reading", finaleFace: "happy_squint",
    start(h) { h.bee.tgt.glasses = 1; SND().pageFlip(); },
    update(h) {
      if (h.t > 2.2 && !h.done) {
        h.done = 1;
        const s = app(), goal = s && s.settings ? s.settings.waterGoalMl : 2000;
        const good = s ? (s.history || []).filter((d) => d.water_ml >= goal).length : 0;
        h.bee.force("happy_squint");
        bubble(h.bee, good >= 3 ? "look at you go 🥹" : "every day counts 💕", 1600);
        SND().proud();
      }
    },
    finale() { return 300; },
  });

  // ☀️ first hello of the morning: a big stretch and a yawn
  def("rx_morning", {
    dur: 3, face: "sleepy", finaleFace: "happy_squint",
    start(h) { SND().yawn(); },
    arms: (h, t) => (h.t < 1.6 ? [96, -96] : [0, 0]),
    update(h) { if (h.t > 1.6 && !h.b) { h.b = 1; h.bee.force("happy_squint"); bubble(h.bee, "good morning ☀️", 1700); SND().chirp(1.2); } },
    finale(h) { h.ctl.burst("heart", 1); return 400; },
  });

  // 🌙 she opened the app very late: nightcap and a sleepy nudge
  def("rx_late", {
    dur: 3.6, face: "sleepy", finaleFace: "sleepy",
    start(h) { h.bee.tgt.cap = 1; SND().yawn(); setTimeout(() => { if (h.ctl.hobby === h) bubble(h.bee, "it's late… sleep soon? 🌙", 2400); }, 600); },
    update() {},
    finale() { return 400; },
    end(h) { h.bee.tgt.cap = 0; },
  });

  // ── deciding what to do ──
  const ready = (ctl) => ctl && ctl.bee && !ctl.paused && (ctl.mode === "idle" || ctl.mode === "hobby") && ctl.bee.layer.style.display !== "none";
  function run(name, opts) {
    const ctl = B();
    if (!ready(ctl)) return false;
    const impl = H[name];
    if (!impl) return false;
    // at prayer time he stays calm: a quiet smile instead of a party
    if (ctl.quiet && impl.loud) { ctl.bee.react("happy_squint", 1400); ctl.burst("heart", 1); return true; }
    const cur = ctl.hobby;
    if (cur && cur.impl.reaction && cur.phase === "doing") {
      if (cur.name === name && cur.impl.again) { cur.impl.again(cur, opts); return true; }
      if ((cur.impl.pri || 1) > (impl.pri || 1)) return false;
    }
    if (ctl.mode === "hobby") ctl.stopHobby();
    ctl.rxOpts = opts || {};
    const ok = ctl.startHobby(name, false);
    ctl.lastActive = performance.now();
    return ok;
  }
  // start() reads h.opts, so hand them over before start runs
  function patch() {
    const ctl = B();
    if (!ctl || ctl._rxPatched) return;
    ctl._rxPatched = true;
    const start = ctl.startHobby.bind(ctl);
    ctl.startHobby = function (name, caught) {
      const impl = H[name];
      if (impl && impl.reaction) {
        const s0 = impl.start;
        if (!impl._wrapped) { impl._wrapped = true; impl.start = function (h) { h.opts = h.ctl.rxOpts || {}; h.ctl.rxOpts = null; return s0.call(this, h); }; }
      }
      return start(name, caught);
    };
    // her taps near him shouldn't "catch" him in the middle of a reaction
    const notice = ctl.noticeHobby.bind(ctl);
    ctl.noticeHobby = function () { if (this.hobby && this.hobby.impl.reaction) return; return notice(); };
  }

  const MEAL_EMOJI = { Breakfast: "🥐", Lunch: "🍝", Dinner: "🍲", Snack: "🍪" };
  const FOODS = [
    [/pizza|بيتزا/i, "🍕"], [/burger|برجر|بيرجر/i, "🍔"], [/koshar|كشري|كُشري/i, "🍝"], [/pasta|macaron|مكرونة|معكرونة|باستا/i, "🍝"],
    [/chocolate|nutella|شوكولا|شيكولا|نوتيلا/i, "🍫"], [/cake|كيك|تورت/i, "🍰"], [/ice ?cream|gelato|آيس|ايس كريم|جيلاتي/i, "🍦"],
    [/coffee|latte|nescaf|قهوة|قهوه|نسكافيه|لاتيه/i, "☕"], [/\btea\b|شاي/i, "🍵"], [/\brice\b|رز|أرز/i, "🍚"], [/chicken|فراخ|دجاج|فرخة/i, "🍗"],
    [/\bfish\b|سمك/i, "🐟"], [/shawarma|شاورم/i, "🌯"], [/meat|kofta|steak|لحم|كفتة/i, "🥩"], [/\begg|بيض/i, "🍳"], [/cheese|جبن/i, "🧀"],
    [/fries|chips|بطاطس|بطاطا/i, "🍟"], [/\bfoul\b|\bfool\b|فول/i, "🫘"], [/falafel|ta'?ameya|طعمية|فلافل/i, "🧆"], [/molokh|ملوخي/i, "🥬"],
    [/salad|سلط/i, "🥗"], [/soup|شورب/i, "🍲"], [/sandwich|toast|bread|ساندو|سندو|توست|عيش|خبز/i, "🥪"], [/apple|تفاح/i, "🍎"],
    [/banana|موز/i, "🍌"], [/strawberr|فراول/i, "🍓"], [/orange|برتقال/i, "🍊"], [/mango|مانج/i, "🥭"], [/watermelon|بطيخ/i, "🍉"],
    [/grape|عنب/i, "🍇"], [/cookie|biscuit|بسكوت|كوكيز/i, "🍪"], [/donut|دونت|دونات/i, "🍩"], [/croissant|كرواسون/i, "🥐"],
    [/yog(h)?urt|زبادي/i, "🥛"], [/milk|لبن|حليب/i, "🥛"], [/juice|عصير/i, "🧃"], [/sushi|سوشي/i, "🍣"], [/popcorn|فشار/i, "🍿"],
    [/candy|sweets|حلويات|حلوى/i, "🍬"], [/pancake|feteer|فطير|بان ?كيك/i, "🥞"], [/noodle|indomie|اندومي/i, "🍜"], [/mahshi|محشي/i, "🫑"],
  ];
  function foodEmoji(meal) {
    const text = (meal && meal.what) || "";
    const em = text.match(/\p{Extended_Pictographic}/u);
    if (em) return em[0];
    for (const [re, e] of FOODS) if (re.test(text)) return e;
    return MEAL_EMOJI[meal && meal.type] || "🍽️";
  }
  function mains(s) {
    const meals = (s.settings && s.settings.meals) || [];
    return meals.map((_, i) => (typeof mealName === "function" ? mealName(i) : ["Breakfast", "Lunch", "Dinner"][i])).filter((m) => m && m !== "Snack");
  }
  function perfect(s) {
    if (!s || !s.log || !s.settings) return false;
    const L = s.log;
    const water = L.water_ml >= s.settings.waterGoalMl;
    const food = mains(s).every((m) => L.meals.some((x) => x.type === m));
    const prayers = s.prayersPaused || !s.settings.prayersOn || Object.keys(L.prayers || {}).length >= 5;
    return water && food && prayers;
  }
  // a perfect day reached by a prayer waits for a calmer moment
  function maybeParty() {
    const s = app();
    if (!perfect(s) || done("party")) return false;
    const ctl = B();
    if (ctl && ctl.quiet) return false;
    if (run("rx_party")) { mark("party"); return true; }
    return false;
  }

  addEventListener("heba:log", (e) => {
    const { what, extra = {}, hadBefore = 0, goal = 2000 } = e.detail || {};
    const s = app();
    if (!s) return;
    const L = s.log;
    if (what === "water") {
      if (maybeParty()) return;
      if (hadBefore < goal && L.water_ml >= goal && !done("goal")) { if (run("rx_goal")) mark("goal"); return; }
      const extraLine = goal + (s.settings.bottleMl || 500);
      if (hadBefore < extraLine && L.water_ml >= extraLine && !done("over")) { if (run("rx_over")) mark("over"); return; }
      run("rx_cheers", { big: (extra.ml || 0) >= (s.settings.bottleMl || 500) });
    } else if (what === "unwater" || what === "unmeal") {
      run("rx_oops");
    } else if (what === "meal") {
      if (maybeParty()) return;
      const meal = [...L.meals].reverse().find((m) => m.type === extra.type) || { type: extra.type, what: extra.text };
      const el = extra.type === "Snack" ? document.querySelector('[data-act="snack"]') : document.querySelector(`[data-act="mealRow"][data-type="${extra.type}"]`);
      const all = extra.type !== "Snack" && mains(s).length > 0 && mains(s).every((m) => L.meals.some((x) => x.type === m)) && !done("full");
      if (run("rx_nom", { emoji: foodEmoji(meal), from: el ? el.getBoundingClientRect() : null, full: all }) && all) mark("full");
    } else if (what === "prayer" && extra.done !== false) {
      run("rx_pray", { all: Object.keys(L.prayers || {}).length >= 5 });
    } else if (what === "med" && extra.done !== false) {
      if (!maybeParty()) run("rx_flex");
    } else if (what === "mood" && extra.mood) {
      const m = extra.mood;
      if (m === "great") run("rx_great");
      else if (m === "good") { const ctl = B(); if (ready(ctl) && ctl.mode === "idle") { ctl.wave(); ctl.bee.react("happy_squint", 1500); ctl.burst("heart", 1); setTimeout(() => bubble(ctl.bee, "love that 💕", 1500), 300); } }
      else if (m === "meh") run("gentle");
      else if (m === "sad") run("rx_comfort");
      else if (m === "tired") run("rx_tired");
    }
  });

  let lastTab = {};
  addEventListener("heba:tab", (e) => {
    const t = e.detail && e.detail.tab, ctl = B();
    if (!ready(ctl)) return;
    const now = Date.now();
    if (now - (lastTab[t] || 0) < 90000) return;
    lastTab[t] = now;
    setTimeout(() => {
      if (!ready(ctl) || ctl.mode !== "idle") return;
      if (t === "history") run("rx_review");
      else if (t === "stickers") { ctl.bee.react("excited", 1600); ctl.burst("spark", 2); SND().sparkle(); }
      else if (t === "settings") { ctl.bee.react("peek", 1300); SND().peek(); }
      else if (t === "today") maybeParty();
    }, 900);
  });

  addEventListener("heba:nick", () => {
    const ctl = B();
    if (!ready(ctl)) return;
    ctl.bee.react("blush", 1500); ctl.burst("heart", 1); SND().giggle(2);
    if (Math.random() < 0.5) bubble(ctl.bee, "hehe 🙈", 1200);
  });

  addEventListener("heba:sticker", () => { setTimeout(() => run("rx_clap"), 250); });
  // she sent Omar a kiss or a note
  addEventListener("heba:sent", (e) => {
    const d = e.detail || {}, ctl = B();
    if (!ready(ctl)) return;
    if (d.kind === "kiss") {
      ctl.bee.react("blush", 1600); SND().mwah(); ctl.burst("heart", 2);
      bubble(ctl.bee, d.count > 1 ? `${d.count} kisses on the way! 💋` : "mwah! on its way 💋", 1700);
    } else setTimeout(() => run("rx_clap", { text: "delivered to Omar 💌" }), 300);
  });
  // love coupons: a happy clap when one unlocks, and when she sends one to Omar
  addEventListener("heba:coupon", (e) => {
    const what = e.detail && e.detail.what;
    setTimeout(() => run("rx_clap", { text: what === "used" ? "sending it to Omar 💌" : "a love coupon! 🎟️" }), 300);
  });

  // things that wait for him to settle (he may still be flying in to say hi): Omar's note first, then hello moments
  const queue = [];
  let qTimer = null;
  function enqueue(item) {
    if (!queue.includes(item)) queue.push(item);
    queue.sort((x, y) => (x === "mail" ? -1 : 0) - (y === "mail" ? -1 : 0));
    if (!qTimer) qTimer = setInterval(drain, 450);
  }
  let qSince = performance.now();
  function drain() {
    const ctl = B();
    if (!queue.length) { clearInterval(qTimer); qTimer = null; return; }
    if (performance.now() - qSince > 60000) { queue.length = 0; return; }
    if (!ctl || !ready(ctl) || ctl.bee.flight || !ctl.bee.resting || ctl.mode !== "idle") return;
    const item = queue.shift();
    qSince = performance.now();
    if (item === "mail") { run("rx_mail"); return; }
    if (item === "open") {
      if (maybeParty()) return;
      const hr = cairoHour();
      if (hr >= 0.5 && hr < 4 && !done("late")) { if (run("rx_late")) mark("late"); return; }
      if (hr >= 4 && hr < 11 && !done("morning")) { if (run("rx_morning")) mark("morning"); }
    }
  }
  addEventListener("heba:note", () => { qSince = performance.now(); enqueue("mail"); });

  // she's typing (a meal, a note): he leans in to read along
  addEventListener("input", (e) => {
    const ctl = B();
    if (!ready(ctl) || !e.target || !e.target.matches || !e.target.matches("input[type=text], textarea, input:not([type])")) return;
    const r = e.target.getBoundingClientRect();
    ctl.bee.lookAtPoint(r.left + Math.min(r.width - 10, 14 + (e.target.value || "").length * 8), r.top + r.height / 2);
    if (Math.random() < 0.2) ctl.bee.squash.v -= 2;
  }, true);

  // opening the app: good morning / it's late / a party she earned while it was prayer time
  function onOpen() { qSince = performance.now(); setTimeout(() => enqueue("open"), 1500); }
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 60000) onOpen();
  });

  window.BumbleBoot && window.BumbleBoot.onMount(() => { patch(); onOpen(); });
  window.BumbleReact = { run, foodEmoji, perfect, names: Object.keys(R), queue };
})();
