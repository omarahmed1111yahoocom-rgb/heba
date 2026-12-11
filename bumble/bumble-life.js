/* Bumble 🐝: he remembers her and loves her.
   Memory (saved on her phone only), quiet at prayer times, how he greets her,
   little love signals, and rare surprises (his cousin, getting stuck upside down, hiccups). */
(() => {
  const KEY = "heba.bumbleMem";
  const INK = "#2C221E";
  const NS = "http://www.w3.org/2000/svg";
  const H = window.BumbleHobbies;
  const add = (parent, html) => { const g = document.createElementNS(NS, "g"); g.innerHTML = html; parent.appendChild(g); return g; };
  const place = (g, x, y, rot = 0, sc = 1) => g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
  const app = () => (typeof S !== "undefined" && S ? S : null); // the app's own state (water, moods, prayer times)
  const localDay = () => { const d = new Date(Date.now() + 2 * 3600e3 - 3 * 3600e3); return d.toISOString().slice(0, 10); }; // Cairo app-day
  const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

  function load() {
    let m = {};
    try { m = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { m = {}; }
    return Object.assign({ firstMet: null, lastSeen: 0, lastHelloDay: null, celebrated: [], hugs: 0, pets: 0, taps: 0, flowerDays: 0, flowerLast: null, flowerGrew: false }, m);
  }
  let mem = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode */ } };

  // quiet for 25 minutes after each prayer time
  function prayerQuiet() {
    const s = app();
    if (!s || !s.prayerTimes) return false;
    const now = Date.now();
    return Object.values(s.prayerTimes).some((iso) => { const t = Date.parse(iso); return now >= t && now < t + 25 * 60e3; });
  }

  // his flower grows one stage for every day she drinks water
  function countFlowerDay() {
    const s = app();
    if (!s || !s.log || !s.today) return;
    if (s.log.water_ml > 0 && mem.flowerLast !== s.today) {
      mem.flowerDays++; mem.flowerLast = s.today; mem.flowerGrew = true; save();
    }
  }

  const Life = {
    get mem() { return mem; },
    count(k) { mem[k] = (mem[k] || 0) + 1; save(); },
    flower() { countFlowerDay(); return { stage: Math.max(0, mem.flowerDays - 1), grew: mem.flowerGrew }; },
    flowerCelebrated() { mem.flowerGrew = false; save(); },
    daysTogether() { return mem.firstMet ? daysBetween(mem.firstMet, localDay()) : 0; },
    prayerQuiet,

    // decides how he says hello when she opens the app; true = handled here
    arrive(ctl) {
      const bee = ctl.bee, now = Date.now(), today = localDay();
      if (!mem.firstMet) mem.firstMet = today;
      const away = mem.lastSeen ? now - mem.lastSeen : 0;
      const firstToday = mem.lastHelloDay !== today;
      mem.lastSeen = now; mem.lastHelloDay = today; save();
      countFlowerDay();
      ctl.quiet = prayerQuiet();
      window.BumbleSound && window.BumbleSound.setQuiet(ctl.quiet);
      bee.calm = ctl.quiet ? 1 : 0;
      const spot = ctl.findSpot({ prefer: ctl.home() });
      if (!spot) return false;
      const flyIn = (then) => { bee.x = innerWidth + 20; bee.y = spot.y - 60; bee.flyTo(spot.x, spot.y, { kind: "fly", onLand: then }); };

      if (ctl.quiet) { flyIn(() => ctl.later(300, () => ctl.wave())); return true; }      // calm hello at prayer time
      const days = daysBetween(mem.firstMet, today);
      const marks = [7, 30, 50, 100, 200, 365];
      if (firstToday && marks.includes(days) && !mem.celebrated.includes(days)) {
        mem.celebrated.push(days); save();
        flyIn(() => { ctl.milestoneDays = days; ctl.startHobby("milestone", false); });
        return true;
      }
      if (away >= 20 * 3600e3) { ctl.startHobby("welcomeBack", false); return true; }
      if (firstToday) {
        const s = app(), y = s && s.today ? new Date(Date.parse(s.today + "T12:00:00Z") - 864e5).toISOString().slice(0, 10) : null;
        const yd = s && s.history ? s.history.find((h) => h.day === y) : null;
        if (yd && ["sad", "tired", "meh"].includes(yd.mood)) { flyIn(() => ctl.startHobby("gentle", false)); return true; }
        // first hello of the day: a big one
        flyIn(() => ctl.later(200, () => { ctl.wave(); ctl.burst("heart", 3); window.BumbleSound && window.BumbleSound.giggle(2); }));
        return true;
      }
      return false;
    },

    // she comes back to the app without it reloading
    onReturn(ctl) {
      const now = Date.now(), today = localDay();
      const away = mem.lastSeen ? now - mem.lastSeen : 0;
      const firstToday = mem.lastHelloDay !== today;
      mem.lastSeen = now; mem.lastHelloDay = today; save();
      countFlowerDay();
      ctl.quiet = prayerQuiet(); window.BumbleSound && window.BumbleSound.setQuiet(ctl.quiet); ctl.bee.calm = ctl.quiet ? 1 : 0;
      if (ctl.quiet) return false;
      if (away >= 20 * 3600e3) { ctl.startHobby("welcomeBack", false); return true; }
      if (firstToday) { ctl.later(400, () => { ctl.wave(); ctl.burst("heart", 3); window.BumbleSound && window.BumbleSound.giggle(2); }); return true; }
      return false;
    },

    tick(ctl, dt) {
      this._t = (this._t || 0) + dt;
      if (this._t > 10) {
        this._t = 0;
        const q = prayerQuiet();
        if (q !== ctl.quiet) { ctl.quiet = q; window.BumbleSound && window.BumbleSound.setQuiet(q); }
        ctl.bee.calm = q ? 1 : 0;
        if (!document.hidden) { mem.lastSeen = Date.now(); save(); }
        countFlowerDay();
      }
    },
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { mem.lastSeen = Date.now(); save(); } });
  window.BumbleLife = Life;
  if (!H) return;

  // ───────────── greetings (special: only used by arrive) ─────────────

  // she's been away a day+: he's waiting by the edge of the screen… then sees her!
  H.welcomeBack = {
    special: true, moves: true, dur: 6.2, face: "hopeful", quietFinale: true,
    start(h) {
      const bee = h.bee;
      bee.flight = null;
      bee.hit.style.pointerEvents = "none";
      bee.x = -bee.w * 0.18; bee.y = innerHeight * 0.3; bee.facing = 1;
      bee.gazeFn = () => [-0.95, 0.05];
    },
    update(h, dt) {
      const bee = h.bee, s = h.t;
      if (s > 1.7 && !h.saw) { h.saw = true; bee.gazeFn = null; bee.tgt.bang = 1; bee.startle(); h.snd.peek(); setTimeout(() => (bee.tgt.bang = 0), 700); }
      if (s > 2.2 && !h.dance) { h.dance = true; bee.force("excited"); bee.doSpin(); h.snd.whoosh(); h.ctl.burst("heart", 4); setTimeout(() => h.snd.giggle(3), 400); }
      if (s > 3.3 && !h.hug) {
        h.hug = true; bee.force("hug"); bee.tgt.arms = "open"; bee.tgt.sizeK = 1.35; h.snd.forgive();
        bee.follow = () => ({ x: innerWidth / 2 - bee.w / 2, y: innerHeight * 0.3, speed: 3.2 });
      }
      if (h.hug && h.phase === "doing") { h.hb = (h.hb || 0) - dt; if (h.hb < 0) { h.hb = 0.45; h.ctl.burst("heart", 1); } }
    },
    finale(h) { const bee = h.bee; bee.tgt.sizeK = 1; bee.tgt.arms = "rest"; bee.follow = null; return 600; },
    end(h) { h.bee.tgt.sizeK = 1; h.bee.tgt.arms = "rest"; },
  };

  // 7 / 30 / 100 days together: he holds up a little sign
  H.milestone = {
    special: true, dur: 4.6, face: "excited", finaleFace: "happy_squint",
    start(h) {
      const n = h.ctl.milestoneDays || 7;
      h.sign = add(h.layer, `<rect x="-17" y="-15" width="34" height="24" rx="5" fill="#FFF8E7" stroke="${INK}" stroke-width="2"/>
        <text x="-3" y="3" text-anchor="middle" font-family="ui-rounded, system-ui" font-weight="800" font-size="${n >= 100 ? 11 : 13}" fill="#FF6F9C">${n}</text>
        <path d="M11 2 C 6 -1, 6.5 -5, 9 -4.6 C 10 -4.4, 10.6 -3.6, 11 -3 C 11.4 -3.6, 12 -4.4, 13 -4.6 C 15.5 -5, 16 -1, 11 2Z" fill="#FF6F9C"/>`);
      h.snd.tada(); setTimeout(() => h.snd.tada(), 700);
      h.ctl.burst("spark", 5); h.ctl.burst("heart", 3);
    },
    arms() { return [-48, 48]; },
    update(h, dt) {
      const bee = h.bee, P = window.BumbleHobbies.paw;
      const [lx, ly] = P(bee, 0), [rx, ry] = P(bee, 1);
      place(h.sign, (lx + rx) / 2, (ly + ry) / 2 - 4 + Math.sin(h.t * 5) * 1.5, Math.sin(h.t * 3) * 4);
      h.cf = (h.cf || 0) - dt; if (h.cf < 0 && h.phase === "doing") { h.cf = 0.5; h.ctl.burst(Math.random() < 0.5 ? "heart" : "spark", 1); }
      if (h.phase !== "doing") { h.fade = Math.min(1, (h.fade || 0) + dt * 1.5); h.sign.setAttribute("opacity", (1 - h.fade).toFixed(2)); }
    },
    finale(h) { h.snd.giggle(2); return 1200; },
  };

  // yesterday was a hard day: soft hello with a flower, no jokes
  H.gentle = {
    special: true, dur: 5, face: "blush", quietFinale: true,
    start(h) {
      h.flower = add(h.layer, `<path d="M0 0 V-15" stroke="#5FAE6B" stroke-width="2.2"/><path d="M0 -6 q-6 -2 -7 -6 q5 0 7 4" fill="#7CC77F" stroke="${INK}" stroke-width=".8"/>
        <path d="M-5 -16 Q-6 -25 0 -23 Q6 -25 5 -16 Q0 -13 -5 -16Z" fill="#FF8FB4" stroke="${INK}" stroke-width="1.1"/><path d="M0 -23 V-17" stroke="#E5486F" stroke-width="1"/>`);
      h.bee.calm = 1;
      setTimeout(() => window.BumbleSound && window.BumbleSound.chirp(1.1, 0, 0.06), 600);
      h.ctl.burst("heart", 1);
    },
    arms(h, t) { return [42 + Math.sin(t * 2) * 3, -6]; },
    update(h, dt) {
      const bee = h.bee, [lx, ly] = window.BumbleHobbies.paw(bee, 0);
      place(h.flower, lx - 2, ly - 2, -14 + Math.sin(h.t * 2) * 3);
      if (h.phase !== "doing") { h.fade = Math.min(1, (h.fade || 0) + dt); h.flower.setAttribute("opacity", (1 - h.fade).toFixed(2)); }
    },
    finale(h) { h.ctl.burst("heart", 1); return 1200; },
    end(h) { h.bee.calm = h.ctl.quiet ? 1 : 0; },
  };

  // ───────────── little love signals (idle) ─────────────

  // blows her a kiss
  H.kiss = {
    weight: 0.5, caughtOk: false, dur: 2.8, face: "kiss", quietFinale: true,
    start(h) { h.bee.gazeFn = () => [0, 0]; },
    arms(h, t) { return h.t < 1.2 ? [-6, -74] : [-6, -122]; },
    update(h) {
      if (h.t > 1.2 && !h.thrown) {
        h.thrown = true; h.snd.mwah();
        const [cx, cy] = h.bee.center();
        h.ctl.particle("bigheart", cx + 10, cy - 10, { dx: innerWidth / 2 - cx, dy: innerHeight * 0.45 - cy });
      }
    },
    finale(h) { h.bee.gazeFn = null; return 700; },
  };

  // draws a heart in the air with sparkles
  H.heartdraw = {
    weight: 0.4, caughtOk: false, moves: true, dur: 4.4, face: "happy_squint",
    canStart(ctl) { const b = ctl.bee; return b.x > 70 && b.x < innerWidth - b.w - 70 && b.y > 110 && b.y < innerHeight - b.h - 200; },
    start(h) {
      const bee = h.bee;
      bee.hit.style.pointerEvents = "none";
      h.c = [bee.x, bee.y + 10];
      bee.follow = () => {
        const u = Math.min(1, h.t / 3.4) * Math.PI * 2, R = 3.6;
        const x = 16 * Math.pow(Math.sin(u), 3), y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u));
        return { x: h.c[0] + x * R, y: h.c[1] + y * R - 20, speed: 9 };
      };
      h.snd.whoosh();
    },
    update(h, dt) {
      h.sp = (h.sp || 0) - dt;
      if (h.sp < 0 && h.t < 3.4) { h.sp = 0.06; const [cx, cy] = h.bee.center(); h.ctl.particle("spark", cx, cy + 10); }
      if (h.t > 3.4 && !h.done) { h.done = true; h.bee.follow = null; h.ctl.burst("heart", 3); h.snd.tada(); }
    },
    finale(h) { h.bee.follow = null; return 700; },
  };

  // asks for a hug (only once he knows she likes hugging him)
  H.askhug = {
    get weight() { return mem.hugs >= 3 ? 0.8 : 0; },
    caughtOk: false, dur: 5, face: "blush", quietFinale: true,
    start(h) { h.bee.tgt.arms = "open"; h.ctl.askedHugAt = performance.now(); setTimeout(() => h.snd.peek(), 400); h.ctl.burst("heart", 1); },
    update(h, dt) { h.hb = (h.hb || 0) - dt; if (h.hb < 0 && h.phase === "doing") { h.hb = 1.2; h.ctl.burst("heart", 1); } },
    finale(h) { h.bee.tgt.arms = "rest"; return 600; },
    end(h) { h.bee.tgt.arms = "rest"; },
  };

  // ───────────── rare surprises ─────────────

  // hiccups (tapping him scares them away)
  H.hiccups = {
    weight: 0.35, dur: 9, face: "normal", finaleFace: "happy_squint", quietFinale: true,
    start(h) { h.next = 0.4; h.jump = 0; },
    update(h, dt) {
      const bee = h.bee;
      if (h.phase === "doing" && h.t > h.next) {
        h.next = h.t + 1.1 + Math.random() * 0.9;
        h.jump = 1; bee.squash.v -= 7; bee.pop.v += 7; h.snd.hic(); bee.react("peek", 350);
      }
      h.jump = Math.max(0, h.jump - dt * 5);
      bee.bodyBob = -Math.sin(h.jump * Math.PI) * 7;
    },
    finale(h) { h.bee.bodyBob = 0; h.snd.forgive(); h.ctl.burst("heart", 1); return 1100; },
  };

  // stuck upside down: wiggles until she taps him free
  H.stuck = {
    weight: 0.3, dur: 12, face: "sad_puppy", quietFinale: true,
    start(h) { h.bee.tgt.tilt = 180; h.e = 0.8; },
    arms(h, t) { return h.phase === "doing" ? [40 + Math.sin(t * 14) * 30, -40 - Math.sin(t * 14 + 1) * 30] : [0, 0]; },
    update(h, dt) {
      const bee = h.bee;
      if (h.phase === "doing") {
        h.e -= dt;
        if (h.e < 0) { h.e = 0.7 + Math.random() * 0.5; bee.wiggle(Math.random() < 0.5 ? 1 : -1); if (Math.random() < 0.45) h.snd.eep(); }
      } else if (bee.P.tilt > 350) { bee.P.tilt = 0; bee.tgt.tilt = 0; }
    },
    finale(h) {
      const bee = h.bee;
      bee.tgt.tilt = 360;
      h.snd.boing();
      if (h.t < h.dur) { setTimeout(() => { h.snd.forgive(); h.ctl.burst("heart", 2); }, 500); }   // she freed him
      else { bee.tgt.sweat = 1; setTimeout(() => { bee.tgt.sweat = 0; h.snd.proud(); }, 900); }   // he did it himself
      return 1500;
    },
    end(h) { const P = h.bee.P; P.tilt = ((P.tilt % 360) + 360) % 360; if (P.tilt > 270) P.tilt -= 360; h.bee.tgt.tilt = 0; },
  };

  // his little cousin (a tiny bee with a bow) visits
  H.cousin = {
    weight: 0.3, caughtOk: false, dur: 7.6, face: "excited", quietFinale: true,
    canStart(ctl) { return !!window.Bumble._Bee; },
    start(h) {
      const bee = h.bee, Bee = window.Bumble._Bee;
      const c = (h.c = new Bee({ size: Math.round(bee.w * 0.58), art: { bow: true } }));
      c.layer.style.zIndex = "2147483001";
      const leftRoom = bee.x, rightRoom = innerWidth - bee.x - bee.w;
      h.side = leftRoom > rightRoom ? -1 : 1;                      // which side of him she lands on
      c.x = h.side < 0 ? -c.w - 10 : innerWidth + 10; c.y = bee.y - 40;
      const tx = h.side < 0 ? Math.max(4, bee.x - c.w + 6) : Math.min(innerWidth - c.w - 4, bee.x + bee.w - 6);
      c.flyTo(tx, bee.y + bee.h * 0.25, { kind: "fly" });
      c.force("excited");
      bee.gazeFn = () => [h.side * 0.9, 0.1];
      bee.facing = h.side < 0 ? 1 : -1;
      setTimeout(() => h.snd.chirp(1.6), 500);
    },
    update(h, dt) {
      const bee = h.bee, c = h.c, s = h.t;
      c.tick(dt);
      if (s > 1.4 && !h.w1) { h.w1 = true; bee.tgt.arms = "wave"; c.tgt.arms = "wave"; h.snd.hi(); setTimeout(() => window.BumbleSound && window.BumbleSound.chirp(1.9, 0, 0.1), 220); c.force("happy_squint"); }
      if (s > 2.8 && !h.bump) {
        h.bump = true; bee.tgt.arms = "rest"; c.tgt.arms = "rest";
        const [bx, by] = bee.center(), [cx, cy] = c.center();
        bee.lean = { x: cx, y: cy }; c.lean = { x: bx, y: by };
        bee.force("hug"); c.force("hug"); h.snd.mwah();
        h.ctl.particle("heart", (bx + cx) / 2, Math.min(by, cy) - 10);
      }
      if (s > 4.1 && !h.toHer) { h.toHer = true; bee.lean = null; c.lean = null; bee.force("happy_squint"); c.force("happy_squint"); c.tgt.arms = "wave"; c.gazeFn = () => [0, 0]; bee.gazeFn = null; window.BumbleSound && window.BumbleSound.chirp(2, 0, 0.1); }
      if (s > 5.3 && !h.bye) { h.bye = true; c.tgt.arms = "rest"; c.flyTo(h.side < 0 ? -c.w - 30 : innerWidth + 30, c.y - 80, { kind: "fly" }); bee.tgt.arms = "wave"; }
      if (s > 6.6) bee.tgt.arms = "rest";
    },
    finale(h) { h.bee.tgt.arms = "rest"; h.bee.gazeFn = null; return 500; },
    end(h) { if (h.c) { h.c.layer.remove(); h.c = null; } const b = h.bee; b.lean = null; b.tgt.arms = "rest"; },
  };
})();
