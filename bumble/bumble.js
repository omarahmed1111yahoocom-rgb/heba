/* Bumble 🐝: the living bee.
   Needs bumble-art.js. Public API: window.Bumble (mount, setExpression, flyTo, …).
   Golden rule: he lives in a fixed overlay that never takes taps, except his own little
   hit-box while he is resting, and he only rests where there are no buttons or inputs. */
(() => {
  const ART = window.BumbleArt;
  const G = ART.G;
  const VB = { x: G.viewBox[0], y: G.viewBox[1], w: G.viewBox[2], h: G.viewBox[3] };

  // ───────────────────────── small helpers ─────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (cur, target, dt, speed) => cur + (target - cur) * (1 - Math.exp(-dt * speed));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const reducedMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a damped spring for one number (antennae, squash, pops)
  function spring(k, d) { return { v: 0, x: 0, k, d }; }
  function stepSpring(s, target, dt, force = 0) {
    const a = s.k * (target - s.x) - s.d * s.v + force;
    s.v += a * dt;
    s.x += s.v * dt;
    return s.x;
  }

  // ───────────────────────── where may he sit? ─────────────────────────
  const INTERACTIVE = 'button, a[href], input, textarea, select, label, summary, [role="button"], [data-act], [data-tab], [contenteditable=""], [contenteditable="true"], .chip, .switch';
  const AVOID = "#tabs, .tabs, #toast, .bb-dev, [data-bee-avoid]";
  const MEDIA = new Set(["IMG", "SVG", "CANVAS", "VIDEO", "PICTURE", "svg"]);

  const Spots = {
    cell: 14,
    textRects: new WeakMap(),
    boxes: new WeakMap(),

    // 0 = empty, 1 = text/pictures (ok but not nice), 3 = buttons/inputs/tab bar (never)
    classify(el, x, y) {
      if (!el || el === document.documentElement || el === document.body) return 0;
      if (el.closest(AVOID) || el.closest(INTERACTIVE)) return 3;
      if (MEDIA.has(el.tagName) || el.ownerSVGElement) return 1;
      let box = this.boxes.get(el);
      if (box === undefined) {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const painted = (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") || cs.backgroundImage !== "none";
        box = painted && r.width * r.height < 14000 ? 1 : 0;
        this.boxes.set(el, box);
      }
      if (box) return 1;
      let rects = this.textRects.get(el);
      if (!rects) {
        rects = [];
        for (const n of el.childNodes) {
          if (n.nodeType === 3 && n.textContent.trim()) {
            const r = document.createRange();
            r.selectNodeContents(n);
            for (const cr of r.getClientRects()) rects.push(cr);
          }
        }
        this.textRects.set(el, rects);
      }
      for (const r of rects) if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) return 1;
      return 0;
    },

    // sample the whole screen once into a grid
    scan(ignore) {
      const t0 = performance.now();
      const c = this.cell;
      const vw = innerWidth, vh = innerHeight;
      const cols = Math.ceil(vw / c), rows = Math.ceil(vh / c);
      const grid = new Uint8Array(cols * rows);
      this.textRects = new WeakMap();
      this.boxes = new WeakMap();
      const restore = ignore.map((el) => { const v = el.style.pointerEvents; el.style.pointerEvents = "none"; return [el, v]; });
      for (let r = 0; r < rows; r++) {
        for (let q = 0; q < cols; q++) {
          const x = Math.min(vw - 1, q * c + c / 2), y = Math.min(vh - 1, r * c + c / 2);
          grid[r * cols + q] = this.classify(document.elementFromPoint(x, y), x, y);
        }
      }
      restore.forEach(([el, v]) => (el.style.pointerEvents = v));
      // summed-area tables → any rectangle's counts in O(1)
      const W = cols + 1;
      const F = new Int32Array(W * (rows + 1)), C = new Int32Array(W * (rows + 1));
      for (let r = 0; r < rows; r++) {
        for (let q = 0; q < cols; q++) {
          const g = grid[r * cols + q];
          const i = (r + 1) * W + (q + 1);
          F[i] = (g === 3) + F[i - 1] + F[i - W] - F[i - W - 1];
          C[i] = (g === 1) + C[i - 1] + C[i - W] - C[i - W - 1];
        }
      }
      this.last = { grid, cols, rows, F, C, W, ms: performance.now() - t0, at: Date.now() };
      return this.last;
    },

    // counts inside a cell rectangle; cells off-screen count as empty
    count(S, T, q0, r0, w, h) {
      const q1 = clamp(q0 + w, 0, S.cols), r1 = clamp(r0 + h, 0, S.rows);
      q0 = clamp(q0, 0, S.cols); r0 = clamp(r0, 0, S.rows);
      if (q1 <= q0 || r1 <= r0) return 0;
      const W = S.W;
      return T[r1 * W + q1] - T[r0 * W + q1] - T[r1 * W + q0] + T[r0 * W + q0];
    },

    // best place for a box of size (bw, bh) given preferences
    find(S, bw, bh, { prefer, avoid, avoidR = 0, near, safeTop = 0, allowPeek = true }) {
      const c = this.cell;
      const vw = innerWidth, vh = innerHeight;
      const fw = Math.ceil((bw * 0.86) / c), fh = Math.ceil((bh * 0.9) / c);
      const ox = (bw - fw * c) / 2, oy = (bh - fh * c) / 2;
      let best = null;
      const qMin = allowPeek ? -Math.floor(fw * 0.45) : 0;
      const qMax = allowPeek ? S.cols - Math.ceil(fw * 0.55) : S.cols - fw;
      const rMin = Math.ceil(safeTop / c), rMax = S.rows - fh;
      for (let r = rMin; r <= rMax; r++) {
        for (let q = qMin; q <= qMax; q++) {
          if (this.count(S, S.F, q, r, fw, fh) > 0) continue;
          const x = q * c - ox, y = r * c - oy;
          const cx = x + bw / 2, cy = y + bh / 2;
          let score = this.count(S, S.C, q, r, fw, fh) * 10;
          const off = (q < 0 ? -q : 0) + (q + fw > S.cols ? q + fw - S.cols : 0);
          if (off) score += 30 + off * 6;                       // peeking from the edge is a last resort
          if (prefer) score += Math.hypot(cx - prefer[0], cy - prefer[1]) / 22;
          if (near) score += Math.hypot(cx - near[0], cy - near[1]) / 40;
          if (avoid) {
            const d = Math.hypot(cx - avoid[0], cy - avoid[1]);
            if (d < avoidR) score += 40 + (avoidR - d);
          }
          if (cy > vh - 60) score += 8;
          if (!best || score < best.score) best = { x, y, score, contentCells: this.count(S, S.C, q, r, fw, fh) };
        }
      }
      return best;
    },

    // how much text/pictures sit under a box (from a scan)
    coverage(S, x, y, bw, bh) {
      const c = this.cell;
      const fw = Math.ceil((bw * 0.86) / c), fh = Math.ceil((bh * 0.9) / c);
      const q = Math.round((x + (bw - fw * c) / 2) / c), r = Math.round((y + (bh - fh * c) / 2) / c);
      return { content: this.count(S, S.C, q, r, fw, fh), forbidden: this.count(S, S.F, q, r, fw, fh) };
    },

    // is a box currently over anything forbidden?
    blocked(x, y, bw, bh, ignore) {
      const restore = ignore.map((el) => { const v = el.style.pointerEvents; el.style.pointerEvents = "none"; return [el, v]; });
      let bad = false;
      const insetX = bw * 0.07, insetY = bh * 0.05;
      const step = 12;
      outer: for (let yy = y + insetY; yy <= y + bh - insetY; yy += step) {
        for (let xx = x + insetX; xx <= x + bw - insetX; xx += step) {
          if (xx < 0 || yy < 0 || xx >= innerWidth || yy >= innerHeight) continue;
          if (this.classify(document.elementFromPoint(xx, yy), xx, yy) === 3) { bad = true; break outer; }
        }
      }
      restore.forEach(([el, v]) => (el.style.pointerEvents = v));
      return bad;
    },
  };


  // ───────────────────────── the bee (drawing + physics) ─────────────────────────
  const ARM_POSES = {
    rest: () => [0, 0],
    cross: () => [-80, 84],
    wave: (t) => [6, -100 + Math.sin(t * 13) * 24],
    up: (t) => [70 + Math.sin(t * 9) * 10, -70 + Math.sin(t * 9 + 1) * 10],
    stretch: () => [96, -96],
    open: (t) => [52 + Math.sin(t * 3) * 4, -52 - Math.sin(t * 3) * 4],
  };

  class Bee {
    constructor(opts = {}) {
      this.size = opts.size || 82;                         // CSS px width
      this.artOpts = opts.art || {};
      this.w = this.size;
      this.h = (this.size * VB.h) / VB.w;
      this.s = this.size / VB.w;                           // px per viewBox unit
      this.x = opts.x ?? innerWidth - this.w - 16;
      this.y = opts.y ?? 90;
      this.timeScale = 1;
      this.t = 0;
      this.manual = false;
      this.expr = "normal";                                // his mood
      this.temp = null;                                    // short reaction {name, until}
      this.forced = null;                                  // held while a gesture lasts
      this.E = { ...ART.EXPRESSIONS.normal };
      this.mouthW = {};
      this.ant = [0, 1].map(() => ({ base: spring(160, 10), tip: spring(110, 7.5) }));
      this.squash = spring(260, 14);
      this.pop = spring(240, 12);
      this.wob = spring(140, 9);                           // wiggle (degrees)
      this.dangle = spring(55, 5.5);                       // swinging while carried
      this.look = { x: 0, y: 0 };
      this.lookTarget = { x: 0, y: 0 };
      this.pointer = null;
      this.glance = { until: 0, next: rand(2, 4), x: 0, y: 0 };
      this.blink = { v: 0, next: rand(1.5, 3.5), phase: -1, double: false };
      this.flight = null;
      this.facing = 1; this.faceX = 1;
      this.vel = { x: 0, y: 0 }; this.acc = { x: 0, y: 0 };
      this.prevPos = { x: this.x, y: this.y };
      this.resting = false;
      // pose targets and their eased values
      this.tgt = { turn: 0, cloud: 0, cap: 0, sizeK: 1, arms: "rest", tilt: 0, phones: 0, sweat: 0, bang: 0, glasses: 0 };
      this.P = { turn: 0, cloud: 0, cap: 0, sizeK: 1, armL: 0, armR: 0, tilt: 0, leanA: 0, leanX: 0, leanY: 0, phones: 0, sweat: 0, bang: 0, glasses: 0 };
      this.follow = null;                                  // () => {x, y, speed} to chase something
      this.gazeFn = null;                                  // hobbies can steer his eyes
      this.calm = 0;                                       // 1 = calm (prayer time)
      this.armFn = null;                                   // hobbies drive his arms
      this.armAngles = [0, 0];
      this.headBob = 0; this.bodyBob = 0;
      this.lean = null;                                    // finger point he leans into
      this.carried = null;                                 // {x, y} where his top should go
      this.tossed = null;                                  // {vx, vy}
      this.spin = null;                                    // {t, dur}
      this.tumble = 0;
      this.anchor = null;                                  // () => {x, y} when he sits somewhere fixed (bed)
      this.listeners = {};
      this.build();
    }

    on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
    emit(ev, d) { (this.listeners[ev] || []).forEach((fn) => fn(d)); }

    build() {
      const layer = document.createElement("div");
      layer.className = "bb-layer";
      layer.innerHTML = `<div class="bb-shadow"></div><div class="bb-root"><div class="bb-flip">${ART.build(this.artOpts)}</div><div class="bb-hit" aria-label="Bumble the bee"></div></div><div class="bb-bedfront" hidden></div><div class="bb-fxl"></div><button class="bb-music" type="button" hidden aria-label="Play Bumble's tune">♪</button>`;
      document.body.appendChild(layer);
      this.layer = layer;
      this.root = layer.querySelector(".bb-root");
      this.flip = layer.querySelector(".bb-flip");
      this.shadow = layer.querySelector(".bb-shadow");
      this.hit = layer.querySelector(".bb-hit");
      this.bedFront = layer.querySelector(".bb-bedfront");
      this.fxl = layer.querySelector(".bb-fxl");
      this.music = layer.querySelector(".bb-music");
      this.root.style.width = this.w + "px";
      this.root.style.height = this.h + "px";
      const q = (s) => this.root.querySelector(s);
      const qa = (s) => [...this.root.querySelectorAll(s)];
      this.el = {
        all: q(".bb-all"), head: q(".bb-head"), face: q(".bb-face"), wingF: q(".bb-wing-front"), wingB: q(".bb-wing-back"), glow: q(".bb-glow"),
        eyes: qa(".bb-eye").map((g) => ({
          inner: g.querySelector(".bb-eye-inner"), ball: g.querySelector(".bb-eyeball"), pupil: g.querySelector(".bb-pupil"),
          shine: g.querySelector(".bb-shine"), extra: [...g.querySelectorAll(".bb-shine-extra")], lidT: g.querySelector(".bb-lid-top"),
          lidB: g.querySelector(".bb-lid-bottom"), closed: g.querySelector(".bb-closed"), arch: g.querySelector(".bb-arch"),
          spiral: g.querySelector(".bb-spiral"), tear: g.querySelector(".bb-tearline"),
        })),
        ants: qa(".bb-ant").map((g) => ({ g, tip: g.querySelector(".bb-ant-tip") })),
        cheeks: qa(".bb-cheek"), blushLines: q(".bb-blushlines"), brows: q(".bb-brows"),
        mouths: qa(".bb-mouth"), zzz: q(".bb-zzz"), zs: qa(".bb-z"), hearts: q(".bb-hearts"), hs: qa(".bb-fxheart"),
        stars: q(".bb-stars"), ss: qa(".bb-star"), prop: q(".bb-prop"), arms: qa(".bb-arm"), cap: q(".bb-cap"), cloud: q(".bb-cloud"),
        phones: q(".bb-phones"), sweat: q(".bb-sweat"), bang: q(".bb-bang"), propsTop: q(".bb-props-top"), glasses: q(".bb-glasses"),
      };
      this.el.mouths.forEach((m) => (this.mouthW[m.dataset.m] = m.dataset.m === "smile" ? 1 : 0));
    }

    current() {
      if (this.forced) return this.forced;
      if (this.temp && this.t < this.temp.until) return this.temp.name;
      return this.expr;
    }
    setExpression(name) {
      name = ART.ALIASES[name] || name;
      if (!ART.EXPRESSIONS[name]) return;
      this.expr = name;
      this.ant.forEach((a) => (a.base.v += rand(-60, 60)));
      this.emit("expression", name);
    }
    react(name, ms) { name = ART.ALIASES[name] || name; if (ART.EXPRESSIONS[name]) this.temp = { name, until: this.t + ms / 1000 }; }
    force(name) { this.forced = name ? ART.ALIASES[name] || name : null; }

    eyeScreen() {
      const ex = (G.eyes[0].x + G.eyes[1].x) / 2, ey = G.eyes[0].y;
      const lx = this.faceX >= 0 ? ex - VB.x : VB.x + VB.w - ex;
      return [this.x + lx * this.s, this.y + (ey - VB.y) * this.s];
    }
    center() { return [this.x + this.w / 2, this.y + this.h / 2]; }
    lookAtPoint(x, y) { this.pointer = { x, y, at: this.t }; }

    startle() {
      this.pop.v += 9;
      this.ant.forEach((a, i) => { a.base.v += (i ? 1 : -1) * 260; a.tip.v += (i ? 1 : -1) * 340; });
      this.blink.next = this.t + 0.05;
    }
    wiggle(dir = 1) { this.wob.v += dir * 300; this.squash.v -= 5; this.ant.forEach((a, i) => (a.tip.v += (i ? 1 : -1) * 220)); }
    doSpin() { this.spin = { t: 0, dur: 0.8 }; }

    flyTo(x, y, { kind = "fly", onLand } = {}) {
      const dx = x - this.x, dy = y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) { this.flight = null; this.resting = true; onLand && onLand(); this.emit("land", { x, y }); return; }
      const rm = reducedMotion();
      const dur = kind === "hop" ? 0.34 + dist / 1100 : clamp(0.5 + dist / 760, 0.55, 1.25);
      const lift = kind === "hop" ? 18 + dist * 0.18 : 26 + Math.min(90, dist * 0.3);
      this.flight = {
        x0: this.x, y0: this.y, x1: x, y1: y, t: 0, dur: rm ? dur * 0.6 : dur,
        cx: (this.x + x) / 2 + rand(-20, 20), cy: Math.min(this.y, y) - (rm ? lift * 0.3 : lift), onLand, kind,
      };
      if (Math.abs(dx) > 30) this.facing = dx > 0 ? -1 : 1;
      this.resting = false;
      this.hit.style.pointerEvents = "none";
      if (!rm) this.squash.v -= kind === "hop" ? 4 : 6;
      this.emit("takeoff", { kind });
    }

    tick(dt) {
      dt = Math.min(dt, 1 / 20) * this.timeScale;
      this.t += dt;
      const t = this.t;
      const rm = reducedMotion();
      const name = this.current();
      const T = ART.EXPRESSIONS[name];
      const E = this.E, P = this.P, TG = this.tgt;
      const wall = this.t;

      for (const k in T) if (typeof T[k] === "number") E[k] = ease(E[k], T[k], dt, k === "lidTop" || k === "squint" ? 9 : 6);
      for (const k in this.mouthW) this.mouthW[k] = ease(this.mouthW[k], k === T.mouth ? 1 : 0, dt, 12);
      P.turn = ease(P.turn, TG.turn, dt, 7);
      P.cloud = ease(P.cloud, TG.cloud, dt, 6);
      P.cap = ease(P.cap, TG.cap, dt, 6);
      P.sizeK = ease(P.sizeK, TG.sizeK, dt, 5);
      P.tilt = ease(P.tilt, TG.tilt, dt, 5);
      P.phones = ease(P.phones, TG.phones, dt, 7); P.sweat = ease(P.sweat, TG.sweat, dt, 5); P.bang = ease(P.bang, TG.bang, dt, 14); P.glasses = ease(P.glasses, TG.glasses, dt, 8);
      const [aL, aR] = this.armFn ? this.armFn(t) : (ARM_POSES[TG.arms] || ARM_POSES.rest)(t);
      P.armL = ease(P.armL, aL, dt, 10); P.armR = ease(P.armR, aR, dt, 10);

      // ── where is he? (bed, her finger, a toss, a flight) ──
      let flying = 0;
      if (this.anchor) {
        const a = this.anchor();
        if (a) { this.x = ease(this.x, a.x, dt, 18); this.y = ease(this.y, a.y, dt, 18); }
      } else if (this.carried) {
        this.x = ease(this.x, this.carried.x, dt, 20);
        this.y = ease(this.y, this.carried.y, dt, 20);
      } else if (this.follow) {
        const f = this.follow();
        if (f) {
          this.x = ease(this.x, f.x, dt, f.speed || 4);
          this.y = ease(this.y, f.y, dt, f.speed || 4);
          if (Math.abs(this.vel.x) > 60) this.facing = this.vel.x > 0 ? -1 : 1;
        }
        flying = 1;
      } else if (this.tossed) {
        const S = this.tossed;
        this.x += S.vx * dt; this.y += S.vy * dt;
        const f = Math.exp(-2.4 * dt); S.vx *= f; S.vy *= f;
        const maxX = innerWidth - this.w, maxY = innerHeight - this.h;
        if (this.x < 0 || this.x > maxX) { this.x = clamp(this.x, 0, maxX); S.vx *= -0.55; this.emit("bounce"); }
        if (this.y < 0 || this.y > maxY) { this.y = clamp(this.y, 0, maxY); S.vy *= -0.55; this.emit("bounce"); }
        this.tumble += S.vx * dt * 1.3;
        flying = 1;
        if (Math.hypot(S.vx, S.vy) < 70) { this.tossed = null; this.emit("tossEnd"); }
      } else if (this.flight) {
        const F = this.flight;
        F.t += dt / F.dur;
        const p = easeInOut(Math.min(1, F.t));
        const u = 1 - p;
        this.x = u * u * F.x0 + 2 * u * p * F.cx + p * p * F.x1;
        this.y = u * u * F.y0 + 2 * u * p * F.cy + p * p * F.y1;
        flying = Math.sin(Math.PI * Math.min(1, F.t));
        if (F.t >= 1) {
          this.flight = null;
          this.x = F.x1; this.y = F.y1;
          if (!rm) this.squash.v += F.kind === "hop" ? 5 : 7;
          this.resting = true;
          F.onLand && F.onLand();
          this.emit("land", { x: this.x, y: this.y });
        }
      }
      if (!this.tossed) this.tumble = ease(this.tumble, Math.round(this.tumble / 360) * 360, dt, 6);
      this.flyAmt = ease(this.flyAmt || 0, flying > 0 || this.carried ? 1 : 0, dt, 8);

      const vx = (this.x - this.prevPos.x) / Math.max(dt, 1e-3), vy = (this.y - this.prevPos.y) / Math.max(dt, 1e-3);
      this.acc.x = ease(this.acc.x, (vx - this.vel.x) / Math.max(dt, 1e-3), dt, 20);
      this.acc.y = ease(this.acc.y, (vy - this.vel.y) / Math.max(dt, 1e-3), dt, 20);
      this.vel.x = vx; this.vel.y = vy;
      this.prevPos.x = this.x; this.prevPos.y = this.y;

      // ── body: hover, lean, wiggle, spin, dangle, size ──
      const hov = (rm ? 0.25 : E.hover) * (this.carried || this.anchor ? 0.3 : 1) * (1 - 0.5 * this.calm);
      const hx = Math.sin(t * 0.93) * 1.8 * hov;
      let hy = Math.sin(t * 1.85) * 3.4 * hov + (name === "happy_squint" && !this.carried ? -Math.abs(Math.sin(t * 4.2)) * 2.5 : 0) + this.bodyBob;
      let spinA = 0;
      if (this.spin) {
        this.spin.t += dt / this.spin.dur;
        const p = easeInOut(Math.min(1, this.spin.t));
        spinA = p * 360 * (this.facing > 0 ? -1 : 1);
        hy -= Math.sin(Math.PI * p) * 34;
        if (this.spin.t >= 1) { this.spin = null; this.squash.v += 6; }
      }
      // lean into her finger during a hug
      let lA = 0, lX = 0, lY = 0;
      if (this.lean) {
        const [cx, cy] = this.center();
        const dx = this.lean.x - cx, dy = this.lean.y - cy;
        lA = clamp(dx * 0.35, -14, 14); lX = clamp(dx * 0.18, -7, 7); lY = clamp(dy * 0.12, -5, 5);
      }
      P.leanA = ease(P.leanA, lA, dt, 6); P.leanX = ease(P.leanX, lX, dt, 6); P.leanY = ease(P.leanY, lY, dt, 6);
      const lean = clamp(this.vel.x * 0.018, -14, 14) * this.flyAmt * (this.carried ? 0 : 1);
      const wob = stepSpring(this.wob, 0, dt);
      const dang = this.carried ? stepSpring(this.dangle, clamp(-this.vel.x * 0.045, -38, 38), dt, -this.acc.x * 0.02) : stepSpring(this.dangle, 0, dt);
      const sq = stepSpring(this.squash, 0, dt) * 0.018;
      const breathe = Math.sin(t * (name === "asleep" ? 0.9 : 1.45)) * (name === "asleep" ? 0.03 : 0.014);
      const k = P.sizeK;
      const sx = (1 - sq * 0.8) * k, sy = (1 + sq) * k;
      const rot = lean + wob + spinA + P.leanA + P.tilt + this.tumble;
      const pivot = -0.55 * this.h;  // dangles from the top of his head
      this.root.style.transform =
        `translate3d(${(this.x + hx + P.leanX).toFixed(2)}px, ${(this.y + hy + P.leanY).toFixed(2)}px, 0) ` +
        `translate(0px, ${pivot.toFixed(1)}px) rotate(${dang.toFixed(2)}deg) translate(0px, ${(-pivot).toFixed(1)}px) ` +
        `rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      this.el.all.setAttribute("transform", `translate(100 170) scale(${(1 - breathe * 0.4).toFixed(4)} ${(1 + breathe).toFixed(4)}) translate(-100 -170)`);

      this.faceX = ease(this.faceX, this.facing, dt, 14);
      this.flip.style.transform = `scaleX(${this.faceX.toFixed(3)})`;

      const groundY = this.flight ? this.flight.y1 : this.y;
      this.shadow.style.transform = `translate3d(${(this.x + this.w * 0.5 - 26).toFixed(1)}px, ${(groundY + this.h * (0.7 + 0.3 * k) - 6).toFixed(1)}px, 0) scale(${((1 - hy * 0.02 - this.flyAmt * 0.3) * k).toFixed(3)})`;
      this.shadow.style.opacity = this.anchor ? "0" : (0.55 - this.flyAmt * 0.35).toFixed(2);

      // ── wings ──
      const wingK = this.anchor ? 0 : 1;
      const freq = (1.5 + 4.5 * E.wing + this.flyAmt * 7) * (rm ? 0.5 : 1) * (1 - 0.35 * this.calm);
      this.wingPhase = (this.wingPhase || 0) + dt * freq * Math.PI * 2;
      const amp = (2 + 14 * E.wing + this.flyAmt * 16) * (rm ? 0.4 : 1) * (0.25 + 0.75 * wingK);
      const fold = (1 - wingK) * 22;
      const [px, py] = G.wingPivot;
      this.el.wingF.setAttribute("transform", `rotate(${(Math.sin(this.wingPhase) * amp - 4 + fold).toFixed(2)} ${px} ${py})`);
      this.el.wingB.setAttribute("transform", `rotate(${(Math.sin(this.wingPhase - 0.9) * amp * 0.85 - 8 + fold).toFixed(2)} ${px - 2} ${py - 2})`);
      this.el.glow.setAttribute("opacity", ((0.5 + 0.2 * Math.sin(t * 2.1) + this.flyAmt * 0.25) * (0.4 + 0.6 * wingK)).toFixed(2));

      // ── where is he looking? ──
      const Pp = this.pointer;
      const [ex, ey] = this.eyeScreen();
      if (Pp && wall - Pp.at < 2.6) {
        const dx = Pp.x - ex, dy = Pp.y - ey;
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, d / 150);
        this.lookTarget.x = (dx / d) * m * this.faceX;
        this.lookTarget.y = (dy / d) * m;
      } else if (this.gazeFn) {
        const g = this.gazeFn(t);
        this.lookTarget.x = g[0] * this.faceX; this.lookTarget.y = g[1];
      } else if (T.gaze) {
        this.lookTarget.x = T.gaze[0]; this.lookTarget.y = T.gaze[1];
      } else {
        const g = this.glance;
        if (wall > g.next) {
          const a = rand(0, Math.PI * 2), r = rand(0.45, 0.95);
          g.x = Math.cos(a) * r; g.y = Math.sin(a) * r * 0.7;
          g.until = wall + rand(0.5, 1.4); g.next = wall + rand(2.2, 5.5);
        }
        const glancing = wall < g.until;
        this.lookTarget.x = glancing ? g.x : 0;
        this.lookTarget.y = glancing ? g.y : 0;
      }
      if (this.flight && !this.carried && !this.gazeFn) { this.lookTarget.x = -this.facing * 0.7; this.lookTarget.y = 0.1; }
      if (this.carried) { this.lookTarget.x = 0; this.lookTarget.y = -0.6; }
      this.look.x = ease(this.look.x, this.lookTarget.x, dt, 11);
      this.look.y = ease(this.look.y, this.lookTarget.y, dt, 11);
      const lx = this.look.x, ly = this.look.y;

      // ── head + face turning ──
      const hwob = E.spiral * Math.sin(t * 5.5) * 7;
      const tilt = lx * 7 + hwob - (name === "sad_puppy" ? 5 : 0) + (name === "blush" ? -4 : 0) + (name === "asleep" ? 9 : 0) + (name === "hug" ? -6 : 0) + this.headBob;
      this.el.head.setAttribute("transform", `translate(${(lx * 1.6).toFixed(2)} ${(ly * 1.3).toFixed(2)}) rotate(${tilt.toFixed(2)} ${G.neck.x} ${G.neck.y})`);
      const tn = P.turn;
      this.el.face.setAttribute("transform", `translate(${(tn * 60).toFixed(2)} 0) translate(92 108) scale(${(1 - 0.32 * Math.abs(tn)).toFixed(3)} 1) translate(-92 -108)`);
      this.el.cap.setAttribute("opacity", P.cap.toFixed(2));
      this.el.phones.setAttribute("opacity", P.phones.toFixed(2));
      this.el.glasses.setAttribute("opacity", P.glasses.toFixed(2));
      this.el.sweat.setAttribute("opacity", (P.sweat * (0.75 + 0.25 * Math.sin(t * 4))).toFixed(2));
      if (P.sweat > 0.02) this.el.sweat.setAttribute("transform", `translate(0 ${(Math.sin(t * 3) * 1.5).toFixed(2)})`);
      this.el.bang.setAttribute("opacity", P.bang.toFixed(2));
      this.el.bang.setAttribute("transform", `translate(146 30) scale(${(0.6 + 0.4 * P.bang).toFixed(3)})`);
      this.el.cloud.setAttribute("opacity", P.cloud.toFixed(2));
      if (P.cloud > 0.02) this.el.cloud.setAttribute("transform", `translate(${(Math.sin(t * 1.3) * 3).toFixed(1)} ${(Math.sin(t * 2.1) * 1.5).toFixed(1)})`);

      // ── blinking ──
      const B = this.blink;
      if (B.phase < 0 && wall > B.next && E.spiral < 0.5 && E.squint < 0.5 && name !== "asleep") { B.phase = 0; }
      if (B.phase >= 0) {
        B.phase += dt / 0.2;
        B.v = B.phase < 0.4 ? B.phase / 0.4 : Math.max(0, 1 - (B.phase - 0.4) / 0.6);
        if (B.phase >= 1) {
          B.phase = -1; B.v = 0;
          if (!B.double && Math.random() < 0.18) { B.double = true; B.next = wall + 0.12; }
          else { B.double = false; B.next = wall + (name === "sleepy" ? rand(1.2, 2.6) : rand(2.4, 5.8)); }
        }
      }
      const pop = 1 + stepSpring(this.pop, 0, dt) * 0.02;

      // ── eyes ──
      const { rx, ry } = G.eye;
      const lidTop = Math.max(E.lidTop, B.v);
      const topY = lerp(-ry - 8, ry + 10, lidTop);
      const botY = lerp(ry + 8, -ry - 2, E.lidBottom);
      this.el.eyes.forEach((e, i) => {
        const side = i === 0 ? -1 : 1;
        const sc = E.eyeScale * pop;
        e.inner.setAttribute("transform", `translate(${(lx * 2.2).toFixed(2)} ${(ly * 1.6).toFixed(2)}) scale(${sc.toFixed(3)} ${(sc * (1 - 0.75 * E.squint)).toFixed(3)})`);
        e.ball.setAttribute("opacity", (1 - E.squint) * (1 - E.spiral));
        e.pupil.setAttribute("transform", `translate(${(lx * 4.2).toFixed(2)} ${(ly * 4.6).toFixed(2)}) scale(${E.pupil.toFixed(3)})`);
        e.shine.setAttribute("transform", `translate(${(lx * 1.1).toFixed(2)} ${(ly * 1.1).toFixed(2)})`);
        e.extra.forEach((x) => x.setAttribute("opacity", E.extraShine.toFixed(2)));
        e.lidT.setAttribute("transform", `translate(0 ${topY.toFixed(2)}) rotate(${(side * E.lidTilt).toFixed(2)})`);
        e.lidB.setAttribute("transform", `translate(0 ${botY.toFixed(2)})`);
        e.closed.setAttribute("opacity", (clamp((lidTop - 0.86) / 0.12, 0, 1) * (1 - E.squint) * (1 - E.spiral)).toFixed(2));
        e.arch.setAttribute("opacity", clamp(E.squint * 1.4 - 0.4, 0, 1).toFixed(2));
        e.arch.setAttribute("transform", `scale(1 ${(1 / Math.max(0.25, 1 - 0.75 * E.squint)).toFixed(3)})`);
        e.spiral.setAttribute("opacity", E.spiral.toFixed(2));
        e.spiral.setAttribute("transform", `rotate(${((t * 300 * (i ? 1 : -1)) % 360).toFixed(1)})`);
        e.tear.setAttribute("opacity", (E.tears * (0.6 + 0.4 * Math.sin(t * 3))).toFixed(2));
      });

      // ── face details ──
      this.el.cheeks.forEach((c) => { c.setAttribute("opacity", E.cheeks.toFixed(2)); c.setAttribute("rx", (9.5 + E.blush * 2.8).toFixed(2)); });
      this.el.blushLines.setAttribute("opacity", E.blush.toFixed(2));
      this.el.brows.setAttribute("opacity", E.brows.toFixed(2));
      this.el.mouths.forEach((m) => m.setAttribute("opacity", this.mouthW[m.dataset.m].toFixed(2)));

      // ── arms: pose + gentle sway ──
      this.el.arms.forEach((a, i) => {
        const [sx0, sy0] = G.arms[i].shoulder;
        const sway = Math.sin(t * 1.85 + (i ? 0.6 : 0)) * 3 * hov + Math.sin(this.wingPhase * 0.5) * 6 * this.flyAmt * (this.carried ? 0 : 1);
        const ang = (i ? P.armR : P.armL) + (this.armFn ? 0 : (i ? -1 : 1) * sway);
        this.armAngles[i] = ang;
        a.setAttribute("transform", `rotate(${ang.toFixed(2)} ${sx0} ${sy0})`);
      });

      // ── antennae ──
      const inertia = -this.acc.x * 0.05 - this.vel.x * 0.04 * this.faceX;
      G.antennae.forEach((A, i) => {
        const side = i === 0 ? -1 : 1;
        const a = this.ant[i];
        let target = side * E.antSpread * 0.7;
        let tipT = side * E.antCurl;
        if (E.spiral > 0.3) { target += Math.sin(t * 7 + i * 2) * 16 * E.spiral; tipT += Math.sin(t * 9 + i) * 22 * E.spiral; }
        if (name === "happy_squint") target += Math.sin(t * 8.4 + i * 0.8) * 5;
        const b = stepSpring(a.base, target, dt, inertia * this.faceX * 20);
        const tipF = -a.base.v * 2.2 + inertia * this.faceX * 26;
        const tp = stepSpring(a.tip, tipT, dt, tipF);
        this.el.ants[i].g.setAttribute("transform", `rotate(${clamp(b, -70, 70).toFixed(2)} ${A.base[0]} ${A.base[1]})`);
        this.el.ants[i].tip.setAttribute("transform", `rotate(${clamp(tp, -80, 80).toFixed(2)} ${A.joint[0]} ${A.joint[1]})`);
      });

      // ── floating extras ──
      this.el.zzz.setAttribute("opacity", E.z.toFixed(2));
      if (E.z > 0.02) this.el.zs.forEach((z, k2) => {
        const p = (t * 0.42 + k2 / 3) % 1;
        z.setAttribute("x", (128 + p * 22 + Math.sin(p * 6 + k2) * 3).toFixed(1));
        z.setAttribute("y", (52 - p * 40).toFixed(1));
        z.setAttribute("opacity", Math.sin(Math.PI * p).toFixed(2));
      });
      this.el.hearts.setAttribute("opacity", E.hearts.toFixed(2));
      if (E.hearts > 0.02) this.el.hs.forEach((h, k2) => {
        const p = (t * 0.38 + k2 / 3) % 1;
        const x = 40 + k2 * 9 + Math.sin(p * 7 + k2 * 2) * 5, y = 74 - p * 58;
        h.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.6 + Math.sin(Math.PI * p) * 0.5).toFixed(2)})`);
        h.setAttribute("opacity", Math.sin(Math.PI * p).toFixed(2));
      });
      this.el.stars.setAttribute("opacity", E.stars.toFixed(2));
      if (E.stars > 0.02) this.el.ss.forEach((st, k2) => {
        const a = t * 3.2 + (k2 * Math.PI * 2) / 3;
        const x = 92 + Math.cos(a) * 40, y = 40 + Math.sin(a) * 9;
        st.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.75 + Math.sin(a) * 0.25).toFixed(2)}) rotate(${(t * 120).toFixed(0)})`);
      });
      this.emit("tick", dt);
    }
  }

  // ───────────────────────── controller: gestures, bed, safety, life ─────────────────────────
  const SND = () => window.BumbleSound || new Proxy({}, { get: () => () => {} });
  const BED = () => window.BumbleBed;
  const ASLEEP_KEY = "heba.bumbleAsleep", HOME_KEY = "heba.bumbleHome";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  const Bumble = {
    bee: null,
    running: false,
    debugMap: false,
    mode: "idle",            // idle | hug | pet | carry | toss | sulk | tucking | asleep | waking
    timers: [],

    mount(opts = {}) {
      if (this.bee) return this;
      const bee = (this.bee = new Bee(opts));
      this.opts = opts;
      document.body.classList.add("bb-on");
      try { const h = JSON.parse(store.get(HOME_KEY) || "null"); if (Array.isArray(h)) this.userHome = h; } catch { /* ignore */ }
      this.home = () => (this.userHome ? [this.userHome[0] * innerWidth, this.userHome[1] * innerHeight] : [innerWidth - bee.w * 0.5 - 18, 110]);
      const bed = BED();
      if (bed) { bed.onTap = () => this.bedTap(); bed.ensure(); }
      this.bindInput();
      this.bindGestures();
      this.watchPage();
      bee.on("tick", (dt) => this.onTick(dt));
      this.lastActive = performance.now();
      this.idleWait = rand(30000, 55000);
      bee.music.addEventListener("click", (e) => { e.stopPropagation(); this.toggleMusic(); });
      bee.on("bounce", () => SND().boing());
      bee.on("tossEnd", () => this.afterToss());
      requestAnimationFrame(() => this.arrive());
      this.start();
      return this;
    },

    start() {
      if (this.running) return;
      this.running = true;
      let last = performance.now();
      const frame = (ms) => {
        if (!this.running) return;
        if (!this.bee.manual && !this.paused) this.bee.tick((ms - last) / 1000);
        last = ms;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },

    // little timelines run on his own clock (pause in the background, slow down in slow-mo)
    later(ms, fn) { const item = { at: this.bee.t + ms / 1000, fn }; this.timers.push(item); return item; },
    clearLater() { this.timers = []; },
    runTimers() {
      if (!this.timers.length) return;
      const t = this.bee.t;
      const due = this.timers.filter((x) => x.at <= t);
      if (!due.length) return;
      this.timers = this.timers.filter((x) => x.at > t);
      due.forEach((x) => x.fn());
    },

    // ── arriving when she opens the app ──
    arrive() {
      const bee = this.bee;
      if (store.get(ASLEEP_KEY) === "1" && BED() && BED().rect()) { this.sleepNow(true); return; }
      if (window.BumbleLife && window.BumbleLife.arrive(this)) return;
      const spot = this.findSpot({ prefer: this.home() });
      if (!spot) return;
      if (window.BumbleHobbies && Math.random() < 0.45) {
        bee.x = spot.x; bee.y = spot.y; bee.resting = true; bee.hit.style.pointerEvents = "auto";
        this.startHobby(this.pickHobby(true), true);
        return;
      }
      bee.x = innerWidth + 20; bee.y = spot.y - 60;
      SND().flutter(0.5, 0.04);
      bee.flyTo(spot.x, spot.y, { kind: "fly", onLand: () => this.later(250, () => this.wave()) });
    },
    wave() {
      if (this.mode !== "idle") return;
      const bee = this.bee;
      bee.tgt.arms = "wave";
      bee.react("happy_squint", 1100);
      SND().hi();
      this.later(1300, () => { if (bee.tgt.arms === "wave") bee.tgt.arms = "rest"; });
    },

    ignoreEls() { return [this.bee.hit, this.bee.music]; },
    safeTop() {
      if (this._safeTop == null) {
        const p = document.createElement("div");
        p.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none";
        document.body.appendChild(p);
        this._safeTop = p.getBoundingClientRect().height;
        p.remove();
      }
      return this._safeTop + 4;
    },

    findSpot({ prefer, avoid, avoidR, near } = {}) {
      const S = Spots.scan(this.ignoreEls());
      this.lastScan = S;
      if (this.debugMap) this.drawMap(S);
      return Spots.find(S, this.bee.w, this.bee.h, { prefer, avoid, avoidR, near, safeTop: this.safeTop() });
    },

    dodge(px, py) {
      const bee = this.bee;
      const [cx, cy] = bee.center();
      let dx = cx - px, dy = cy - py;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d; dy /= d;
      const spot = this.findSpot({ prefer: [cx + dx * 110, cy + dy * 90], avoid: [px, py], avoidR: Math.max(bee.w, bee.h) * 1.15, near: [cx, cy] });
      bee.startle();
      if (spot) { bee.flyTo(spot.x, spot.y, { kind: Math.hypot(spot.x - bee.x, spot.y - bee.y) < 140 ? "hop" : "fly" }); SND().hop(); }
      bee.emit("dodge", { from: [px, py], to: spot });
    },

    validate(reason) {
      const bee = this.bee;
      if (bee.flight || this.paused || (this.mode !== "idle" && this.mode !== "hobby")) return;
      if (this.mode === "hobby" && this.hobby && (this.hobby.impl.moves || bee.follow)) return;   // short trips (bottle, butterfly…) are allowed over the page
      const [cx, cy] = bee.center();
      const blocked = Spots.blocked(bee.x, bee.y, bee.w, bee.h, this.ignoreEls());
      const off = bee.x > innerWidth - bee.w * 0.45 || bee.y > innerHeight - bee.h * 0.6 || bee.y < -bee.h * 0.3 || bee.x < -bee.w * 0.55;
      let move = blocked || off || reason === "tab";
      let spot = null;
      if (move) {
        spot = this.findSpot({ prefer: reason === "tab" ? this.home() : [cx, cy], near: [cx, cy] });
      } else if ((reason === "scroll" || reason === "change") && this.mode === "idle") {
        const S = Spots.scan(this.ignoreEls());
        this.lastScan = S;
        const here = Spots.coverage(S, bee.x, bee.y, bee.w, bee.h);
        if (here.content >= 4) {
          spot = Spots.find(S, bee.w, bee.h, { prefer: [cx, cy], near: [cx, cy], safeTop: this.safeTop() });
          move = spot && spot.contentCells <= here.content - 3;
        }
      }
      if (move && spot) {
        if (this.mode === "hobby") this.stopHobby();
        bee.flyTo(spot.x, spot.y, { kind: reason === "tab" || Math.hypot(spot.x - bee.x, spot.y - bee.y) > 160 ? "fly" : "hop" });
        if (reason !== "tab") SND().flutter(0.25, 0.03);
        bee.emit("relocate", { reason, blocked, spot });
      }
    },

    // ── particles: hearts + sparkles that float up from him ──
    particle(kind, x, y, opts = {}) {
      const d = document.createElement("div");
      d.className = "bb-p bb-p-" + kind;
      const dx = opts.dx ?? rand(-22, 22);
      d.style.left = x + "px"; d.style.top = y + "px";
      d.style.setProperty("--dx", dx.toFixed(0) + "px");
      if (opts.dy != null) d.style.setProperty("--dy", opts.dy.toFixed(0) + "px");
      if (kind === "bubble") { const sz = rand(9, 17); d.style.width = d.style.height = sz + "px"; d.innerHTML = `<i></i>`; this.bee.fxl.appendChild(d); d.addEventListener("animationend", () => d.remove()); setTimeout(() => d.remove(), 3000); return; }
      if (kind === "drop") d.style.setProperty("--dy", rand(-6, 22).toFixed(0) + "px");
      if (kind === "dust") d.style.setProperty("--dx", (-24 - rand(0, 20)).toFixed(0) + "px");
      d.innerHTML = kind === "note"
        ? `<svg viewBox="0 0 16 18" width="16" height="18"><path d="M6 2 L14 0 V11.5 A3 2.6 0 1 1 12 9.2 V4.2 L8 5.2 V13.5 A3 2.6 0 1 1 6 11.2Z" fill="${rand(0, 1) < 0.5 ? "#B79CFF" : "#FF8FB4"}" stroke="#2C221E" stroke-width="1"/></svg>`
        : kind === "drop"
        ? `<svg viewBox="-4 -5 8 10" width="8" height="10"><path d="M0 -4 C -3 0, -3 3.5, 0 4 C 3 3.5, 3 0, 0 -4Z" fill="#BDEBFF" stroke="#7FB7E6" stroke-width=".8"/></svg>`
        : kind === "puff"
        ? `<svg viewBox="-10 -10 20 20" width="22" height="22"><circle r="8" fill="#F1EAFF" stroke="#CBB8FF" stroke-width="1.2"/></svg>`
        : kind === "bigheart"
        ? `<svg viewBox="-8 -8 16 15" width="26" height="24"><path d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#FF6F9C" stroke="#2C221E" stroke-width=".8"/></svg>`
        : kind === "dust"
        ? `<svg viewBox="-6 -6 12 12" width="12" height="12"><circle r="4.5" fill="#FFE7A8" stroke="#E0B25A" stroke-width="1"/></svg>`
        : kind === "heart"
        ? `<svg viewBox="-8 -8 16 15" width="18" height="17"><path d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#FF6F9C" stroke="#2C221E" stroke-width="1"/></svg>`
        : `<svg viewBox="-10 -10 20 20" width="16" height="16"><path d="M0 -9 Q1.6 -1.6 9 0 Q1.6 1.6 0 9 Q-1.6 1.6 -9 0 Q-1.6 -1.6 0 -9Z" fill="${["#FFD95A", "#8FD8FF", "#FFB3CB"][Math.floor(rand(0, 3))]}"/></svg>`;
      this.bee.fxl.appendChild(d);
      d.addEventListener("animationend", () => d.remove());
      setTimeout(() => d.remove(), 1600);
    },
    burst(kind, n = 1) {
      const [cx, cy] = this.bee.center();
      for (let i = 0; i < n; i++) this.particle(kind, cx + rand(-24, 24), cy - this.bee.h * 0.25 + rand(-10, 10));
    },

    // ── gestures on him ──
    bindGestures() {
      const bee = this.bee, hit = bee.hit;
      let G = null, holdT = null;
      const inside = (x, y, pad = 0) => x > bee.x - pad && x < bee.x + bee.w + pad && y > bee.y - pad && y < bee.y + bee.h + pad;
      const end = () => { clearTimeout(holdT); G = null; };

      hit.addEventListener("pointerdown", (e) => {
        if (this.paused) return;
        e.preventDefault();
        try { hit.setPointerCapture(e.pointerId); } catch { /* old browsers */ }
        bee.lookAtPoint(e.clientX, e.clientY);
        if (["toss", "tucking", "waking"].includes(this.mode)) { G = null; return; }
        G = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), lx: e.clientX, dir: 0, turnX: e.clientX, rev: 0, moved: 0, kind: "pending", samples: [[performance.now(), e.clientX, e.clientY]], lastFx: 0 };
        if (this.mode === "asleep") { G.kind = "wake"; return; }
        if (this.mode === "sulk") { G.kind = "sulkTap"; return; }
        holdT = setTimeout(() => { if (G && G.kind === "pending" && G.moved < 12) { G.kind = "hug"; this.startHug(G.lx, G.y0); } }, 380);
      });

      hit.addEventListener("pointermove", (e) => {
        if (!G || e.pointerId !== G.id) return;
        const x = e.clientX, y = e.clientY, now = performance.now();
        G.moved = Math.max(G.moved, Math.hypot(x - G.x0, y - G.y0));
        G.samples.push([now, x, y]);
        while (G.samples.length > 2 && now - G.samples[0][0] > 120) G.samples.shift();
        bee.lookAtPoint(x, y);
        const dx = x - G.lx;
        if (Math.abs(dx) > 2) {
          const d = Math.sign(dx);
          if (G.dir && d !== G.dir && Math.abs(x - G.turnX) > 6) { G.rev++; G.turnX = x; }
          if (d !== G.dir) G.turnX = G.dir ? G.turnX : x;
          G.dir = d;
        }
        G.lx = x;
        if (G.kind === "pending") {
          if (G.rev >= 2 && inside(x, y, 10)) { clearTimeout(holdT); G.kind = "pet"; this.startPet(); }
          else if (G.moved > 24 && !inside(x, y, 4)) { clearTimeout(holdT); G.kind = "carry"; this.startCarry(x, y); }
        } else if (G.kind === "hug") {
          if (G.moved > 16) { G.kind = "carry"; this.endHug(true); this.startCarry(x, y); }
          else bee.lean = { x, y };
        } else if (G.kind === "pet") {
          if (now - G.lastFx > 110) { G.lastFx = now; this.particle("spark", x + rand(-10, 10), y - 10); }
          this.petAt = now;
          if (!inside(x, y, 34)) { G.kind = "done"; this.endPet(); }
        } else if (G.kind === "carry") {
          bee.carried = { x: x - bee.w * 0.5, y: y - bee.h * 0.16 };
        }
      });

      const up = (e, cancelled) => {
        if (!G || e.pointerId !== G.id) return;
        const g = G;
        end();
        const dur = performance.now() - g.t0;
        if (g.kind === "wake") { if (!cancelled) this.wake(); return; }
        if (g.kind === "sulkTap") { if (!cancelled) { SND().hmph(); bee.wiggle(rand(-1, 1) > 0 ? 1 : -1); } return; }
        if (g.kind === "pending") { if (!cancelled && g.moved < 14 && dur < 450) this.tap(); return; }
        if (g.kind === "hug") { this.endHug(); return; }
        if (g.kind === "pet") { this.endPet(); return; }
        if (g.kind === "carry") {
          const s = g.samples, a = s[0], b = s[s.length - 1];
          const dt = Math.max(16, b[0] - a[0]) / 1000;
          this.drop(e.clientX, e.clientY, (b[1] - a[1]) / dt, (b[2] - a[2]) / dt);
        }
      };
      hit.addEventListener("pointerup", (e) => up(e, false));
      hit.addEventListener("pointercancel", (e) => up(e, true));
      hit.addEventListener("contextmenu", (e) => e.preventDefault());
    },

    tap() {
      const bee = this.bee;
      if (this.mode === "hobby") { this.noticeHobby(); return; }
      const now = performance.now();
      this.taps = now - (this.lastTap || 0) < 520 ? (this.taps || 0) + 1 : 1;
      this.lastTap = now;
      if (window.BumbleLife) window.BumbleLife.count("taps");
      if (this.taps >= 5) { this.sulk(); return; }
      bee.wiggle(this.taps % 2 ? 1 : -1);
      SND().giggle(this.taps);
      if (this.taps === 3) { bee.doSpin(); SND().whoosh(); this.burst("spark", 4); bee.react("happy_squint", 1300); return; }
      if (this.taps === 4) { bee.react("dizzy", 520); this.burst("spark", 1); return; }
      bee.react("happy_squint", 750);
      if (Math.random() < 0.6) { this.burst("heart", 1); SND().heart(); } else { this.burst("spark", 2); SND().sparkle(); }
    },

    sulk() {
      const bee = this.bee;
      this.mode = "sulk";
      this.taps = 0;
      bee.force("dizzy");
      SND().dizzy();
      this.later(1100, () => { bee.force("sulk"); bee.tgt.turn = 1; bee.tgt.arms = "cross"; bee.tgt.cloud = 1; SND().hmph(); });
      this.later(2600, () => { SND().hmph(); bee.wiggle(-1); });
      this.later(4100, () => { bee.force("peek"); bee.tgt.turn = 0.62; bee.tgt.cloud = 0.5; SND().peek(); });
      this.later(5000, () => {
        bee.tgt.turn = 0; bee.tgt.cloud = 0; bee.tgt.arms = "rest";
        bee.force(null); bee.react("happy_squint", 1400);
        SND().forgive(); this.burst("heart", 2);
        this.mode = "idle";
      });
    },

    startHug(x, y) {
      const bee = this.bee;
      if (this.mode === "hobby") this.stopHobby();
      this.mode = "hug";
      if (window.BumbleLife) window.BumbleLife.count("hugs");
      if (this.askedHugAt && performance.now() - this.askedHugAt < 9000) { this.askedHugAt = 0; this.burst("heart", 3); SND().forgive(); }
      bee.force("hug");
      bee.lean = { x, y };
      SND().purrStart();
      this.burst("heart", 1);
      this.hugTimer = setInterval(() => this.burst("heart", 1), 900);
    },
    endHug(toCarry) {
      const bee = this.bee;
      clearInterval(this.hugTimer);
      SND().purrStop();
      bee.lean = null;
      if (toCarry) return;
      bee.force(null);
      bee.react("blush", 1300);
      SND().chirp(1.25);
      this.mode = "idle";
    },

    startPet() {
      const bee = this.bee;
      if (this.mode === "hobby") this.stopHobby();
      this.mode = "pet";
      if (window.BumbleLife) window.BumbleLife.count("pets");
      bee.force("happy_squint");
      SND().trill();
      this.petAt = performance.now();
      this.petTimer = setInterval(() => {
        if (performance.now() - this.petAt < 500) { SND().trill(); this.burst("spark", 1); }
      }, 950);
    },
    endPet() {
      const bee = this.bee;
      clearInterval(this.petTimer);
      if (this.mode !== "pet") return;
      bee.force(null);
      bee.react("happy_squint", 900);
      this.mode = "idle";
    },

    startCarry(x, y) {
      const bee = this.bee;
      if (this.mode === "hobby") this.stopHobby();
      this.mode = "carry";
      bee.flight = null;
      bee.force("happy_squint");
      bee.tgt.arms = "up";
      bee.carried = { x: x - bee.w * 0.5, y: y - bee.h * 0.16 };
      SND().wee();
    },
    overBed(x, y) {
      const r = BED() && BED().rect();
      return r && x > r.left - 14 && x < r.right + 14 && y > r.top - 18 && y < r.bottom + 14;
    },
    drop(x, y, vx, vy) {
      const bee = this.bee;
      bee.carried = null;
      bee.tgt.arms = "rest";
      bee.force(null);
      const speed = Math.hypot(vx, vy);
      if (this.overBed(x, y)) { this.mode = "idle"; this.tuckIn(); return; }
      if (speed > 1100) {
        this.mode = "toss";
        const k = Math.min(1, 2200 / speed);
        bee.tossed = { vx: vx * k, vy: vy * k };
        bee.force("dizzy");
        SND().whoosh();
        return;
      }
      this.mode = "idle";
      bee.squash.v += 6;
      bee.react("happy_squint", 700);
      SND().hop();
      this.settle(true);
    },
    afterToss() {
      const bee = this.bee;
      bee.force("dizzy");
      this.later(1300, () => {
        bee.force(null);
        bee.wiggle(1); bee.react("normal", 400);
        this.mode = "idle";
        this.settle(false);
      });
    },
    // after being put down: stay where she put him, unless that covers a button
    settle(remember) {
      const bee = this.bee;
      const blocked = Spots.blocked(bee.x, bee.y, bee.w, bee.h, this.ignoreEls());
      const off = bee.x < -bee.w * 0.3 || bee.x > innerWidth - bee.w * 0.7 || bee.y < 0 || bee.y > innerHeight - bee.h * 0.7;
      if (blocked || off) {
        const [cx, cy] = bee.center();
        const spot = this.findSpot({ prefer: [cx, cy], near: [cx, cy] });
        if (spot) this.later(350, () => { SND().peek(); bee.flyTo(spot.x, spot.y, { kind: "hop" }); });
      } else {
        bee.resting = true;
        bee.hit.style.pointerEvents = "auto";
        if (remember) {
          const [cx, cy] = bee.center();
          this.userHome = [cx / innerWidth, cy / innerHeight];
          store.set(HOME_KEY, JSON.stringify(this.userHome.map((v) => +v.toFixed(3))));
        }
      }
    },

    // ── his bed ──
    bedTap() {
      if (this.paused) return;
      if (this.mode === "asleep") this.wake();
      else if (this.mode === "hobby") { this.stopHobby(); this.tuckIn(); }
      else if (this.mode === "idle") this.tuckIn();
    },
    bedSpot() {
      const r = BED() && BED().rect();
      if (!r) return null;
      const bee = this.bee;
      return { x: r.left + r.width / 2 - bee.w / 2 + 2, y: r.top + r.height * 0.3 - bee.h * 0.7 };
    },
    tuckIn() {
      const bee = this.bee;
      const s = this.bedSpot();
      if (!s) return;
      this.mode = "tucking";
      bee.tgt.sizeK = 0.85;
      bee.flyTo(s.x, s.y, { kind: "fly", onLand: () => this.sleepNow(false) });
    },
    sleepNow(instant) {
      const bee = this.bee;
      this.clearLater();
      this.mode = "asleep";
      bee.flight = null;
      bee.anchor = () => this.bedSpot();
      bee.force("asleep");
      bee.tgt.cap = 1; bee.tgt.sizeK = 0.62; bee.tgt.tilt = -8; bee.tgt.arms = "rest";
      bee.facing = 1;
      if (instant) { bee.P.cap = 1; bee.P.sizeK = 0.62; bee.P.tilt = -8; const s = this.bedSpot(); if (s) { bee.x = s.x; bee.y = s.y; } }
      BED().setOccupied(true);
      bee.hit.style.pointerEvents = "auto";
      store.set(ASLEEP_KEY, "1");
      if (!instant) {
        SND().sigh();
        [2400, 5600, 8800].forEach((ms) => this.later(ms, () => { if (this.mode === "asleep") SND().snore(); }));
      }
    },
    wake() {
      const bee = this.bee;
      if (this.mode !== "asleep") return;
      this.clearLater();
      this.mode = "waking";
      store.set(ASLEEP_KEY, null);
      bee.force("sleepy");
      bee.tgt.arms = "stretch";
      SND().yawn();
      this.later(1000, () => {
        bee.tgt.cap = 0; bee.tgt.sizeK = 1; bee.tgt.tilt = 0; bee.tgt.arms = "rest";
        bee.anchor = null;
        BED().setOccupied(false);
        bee.force(null);
        bee.react("happy_squint", 900);
        const [cx, cy] = bee.center();
        const spot = this.findSpot({ prefer: [cx - 40, cy + 120], near: [cx, cy] });
        this.mode = "idle";
        if (spot) bee.flyTo(spot.x, spot.y, { kind: "fly", onLand: () => this.later(150, () => this.wave()) });
        SND().flutter(0.4, 0.04);
      });
    },

    // ── hobbies ──
    pickHobby(caught) {
      const H = window.BumbleHobbies || {};
      const ok = Object.keys(H).filter((n) => {
        const h = H[n];
        if (typeof h !== "object" || h.special || n === this.lastHobby || !((h.weight ?? 1) > 0)) return false;
        if (caught && h.caughtOk === false) return false;
        if (this.quiet && h.loud) return false;
        try { return !h.canStart || h.canStart(this); } catch { return false; }
      });
      let total = ok.reduce((a, n) => a + (H[n].weight ?? 1), 0), r = rand(0, total);
      for (const n of ok) { r -= H[n].weight ?? 1; if (r <= 0) return n; }
      return ok[0];
    },
    startHobby(name, caught) {
      const H = window.BumbleHobbies, impl = H && H[name];
      if (!impl || this.mode !== "idle" || this.paused) return false;
      const bee = this.bee;
      this.mode = "hobby";
      this.lastHobby = name;
      const h = (this.hobby = { name, impl, bee, ctl: this, snd: SND(), layer: bee.el.propsTop, t: 0, phase: "doing", caught: !!caught,
        dur: impl.dur ? (typeof impl.dur === "function" ? impl.dur(caught) : impl.dur) : caught ? 8 : rand(14, 22) });
      bee.el.propsTop.innerHTML = "";
      if (impl.face) bee.force(impl.face);
      bee.armFn = impl.arms ? (t) => impl.arms(h, t) : null;
      impl.start(h);
      bee.emit("hobby", name);
      return true;
    },
    hobbyTick(dt) {
      const h = this.hobby;
      h.t += dt;
      h.impl.update(h, dt);
      if (h.phase === "doing" && h.t > h.dur) { if (h.caught) this.noticeHobby(); else this.finishHobby(false); }
    },
    noticeHobby() {
      const h = this.hobby, bee = this.bee;
      if (!h || h.phase !== "doing") return;
      h.phase = "noticed";
      bee.tgt.bang = 1;
      bee.startle();
      SND().peek();
      this.later(480, () => { if (this.hobby === h) this.finishHobby(true); });
      this.later(900, () => { bee.tgt.bang = 0; });
    },
    finishHobby(wave) {
      const h = this.hobby, bee = this.bee;
      if (!h || h.phase === "finale") return;
      h.phase = "finale";
      bee.force(h.impl.finaleFace || "happy_squint");
      const ms = h.impl.finale(h) || 1500;
      if (!h.impl.quietFinale) this.burst("spark", 3);
      this.later(ms, () => { if (this.hobby === h) this.endHobby(wave); });
    },
    endHobby(wave) {
      const moved = this.hobby && this.hobby.impl.moves;
      this.stopHobby();
      if (moved) this.goHome(wave);
      this.mode = "idle";
      this.lastHobbyEnd = performance.now();
      this.lastActive = performance.now();
      this.idleWait = rand(35000, 70000);
      if (wave && !moved) this.wave();
    },
    // after a hobby that took him somewhere (bottle, butterfly…): back to a safe spot
    goHome(wave) {
      const bee = this.bee;
      bee.follow = null;
      const [cx, cy] = bee.center();
      const spot = this.findSpot({ prefer: this.home(), near: [cx, cy] });
      if (spot) bee.flyTo(spot.x, spot.y, { kind: "fly", onLand: () => { if (wave) this.later(150, () => this.wave()); } });
    },
    // stop right away (she grabbed him, tucked him in, or the page changed under him)
    stopHobby() {
      const h = this.hobby, bee = this.bee;
      if (!h) return;
      this.hobby = null;
      h.impl.end && h.impl.end(h);
      bee.el.propsTop.innerHTML = "";
      bee.armFn = null; bee.headBob = 0; bee.bodyBob = 0; bee.gazeFn = null; bee.lean = null;
      bee.tgt.phones = 0; bee.tgt.sweat = 0; bee.tgt.bang = 0; bee.tgt.glasses = 0; bee.tgt.arms = "rest";
      if (bee.tgt.tilt && bee.tgt.tilt !== -8) { bee.tgt.tilt = 0; }
      if (h.impl.moves) { bee.follow = null; }
      bee.force(null);
      this.showMusic(false);
      if (this.mode === "hobby") this.mode = "idle";
    },
    showMusic(on) {
      const m = this.bee.music;
      m.hidden = !on;
      if (!on) SND().humStop();
      this.musicLabel();
    },
    toggleMusic() {
      const S = SND();
      if (S.hum) S.humStop(); else S.humStart();
      this.musicLabel();
    },
    musicLabel() {
      const m = this.bee.music, S = window.BumbleSound;
      const on = !!(S && S.hum);
      m.classList.toggle("on", on);
      m.textContent = S && !S.enabled() ? "🔇" : on ? "♪" : "♪";
      m.setAttribute("aria-label", on ? "Stop Bumble's tune" : "Play Bumble's tune");
    },

    // every frame: bed blanket, dimming under popups
    onTick(dt) {
      const bee = this.bee;
      this.runTimers();
      if (this.hobby) this.hobbyTick(dt);
      if (!bee.music.hidden) { bee.music.style.left = (bee.x + bee.w * 0.02).toFixed(1) + "px"; bee.music.style.top = (bee.y + bee.h * 0.06).toFixed(1) + "px"; }
      const now = performance.now();
      if (this.mode === "idle" && !bee.flight && bee.resting && !this.paused && window.BumbleHobbies &&
          now - this.lastActive > this.idleWait && now - (this.lastHobbyEnd ?? -1e9) > 45000 && !this.quiet) this.startHobby(this.pickHobby(), false);
      if (window.BumbleLife) window.BumbleLife.tick(this, dt);
      const asleep = this.mode === "asleep" && bee.anchor;
      const r = asleep ? BED() && BED().rect() : null;
      if (r) {
        bee.bedFront.hidden = false;
        bee.bedFront.style.transform = `translate3d(${r.left.toFixed(1)}px, ${r.top.toFixed(1)}px, 0)`;
        bee.bedFront.style.width = r.width + "px";
        bee.bedFront.style.height = r.height + "px";
        if (!bee.bedFront.firstChild) bee.bedFront.innerHTML = BED().FRONT;
      } else if (!bee.bedFront.hidden) bee.bedFront.hidden = true;
      bee.root.style.opacity = asleep && !r ? "0" : "";
      bee.layer.style.opacity = this.sheetOpen && this.mode === "asleep" ? "0.35" : "";
    },

    bindInput() {
      const bee = this.bee;
      const near = (x, y) => {
        const pad = 38;
        return x > bee.x - pad && x < bee.x + bee.w + pad && y > bee.y - pad && y < bee.y + bee.h + pad;
      };
      addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") bee.lookAtPoint(e.clientX, e.clientY); }, { passive: true });
      addEventListener("pointerdown", (e) => {
        if (this.paused) return;
        const tab = e.target.closest && e.target.closest("[data-tab]");
        if (tab) this.pendingTab = true;
        this.lastActive = performance.now();
        if (e.target === bee.hit || e.target === bee.music || (e.target.closest && e.target.closest(".bb-bed"))) return;
        if (this.mode === "asleep") return;
        if (this.mode === "hobby") {
          if (this.hobby && this.hobby.phase === "doing" && (this.hobby.caught || near(e.clientX, e.clientY))) this.noticeHobby();
          return;
        }
        bee.lookAtPoint(e.clientX, e.clientY);
        if (bee.flight || this.mode !== "idle") return;
        if (near(e.clientX, e.clientY)) this.dodge(e.clientX, e.clientY);
      }, { passive: true, capture: true });
      addEventListener("touchmove", (e) => { this.lastActive = performance.now(); const t = e.touches[0]; if (t && this.mode !== "asleep") bee.lookAtPoint(t.clientX, t.clientY); }, { passive: true });
      bee.on("land", () => { if (!this.scrolling) bee.hit.style.pointerEvents = "auto"; });
    },

    watchPage() {
      const bee = this.bee;
      let scrollT, mutT;
      addEventListener("scroll", () => {
        this.scrolling = true;
        this.lastActive = performance.now();
        if (this.mode !== "asleep") bee.hit.style.pointerEvents = "none";
        clearTimeout(scrollT);
        scrollT = setTimeout(() => { this.scrolling = false; if (bee.resting || this.mode === "asleep") bee.hit.style.pointerEvents = "auto"; this.validate("scroll"); }, 160);
      }, { passive: true });
      const mo = new MutationObserver((list) => {
        const ours = (n) => n.nodeType !== 1 || (n.classList && (n.classList.contains("bb-layer") || n.classList.contains("bb-map")));
        if (list.every((m) => (m.target.closest && m.target.closest(".bb-layer, .bb-dev, .bb-map, .bb-bed")) ||
          (m.type === "childList" && [...m.addedNodes, ...m.removedNodes].every(ours)))) return;
        if (BED()) BED().ensure();
        const sh = document.getElementById("sheet");
        this.sheetOpen = !!(sh && !sh.hidden);
        clearTimeout(mutT);
        mutT = setTimeout(() => { const r = this.pendingTab ? "tab" : "change"; this.pendingTab = false; this.validate(r); }, 180);
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
      const onResize = () => { if (this.mode === "idle") { bee.x = clamp(bee.x, 0, innerWidth - bee.w); bee.y = clamp(bee.y, 0, innerHeight - bee.h); } this.validate("resize"); };
      addEventListener("resize", onResize);
      if (window.visualViewport) visualViewport.addEventListener("resize", onResize);
      addEventListener("focusin", (e) => { if (e.target.closest && e.target.closest(".bb-layer")) return; setTimeout(() => this.validate("focus"), 250); });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) { this.hiddenAt = Date.now(); SND().purrStop(); SND().humStop(); this.musicLabel(); return; }
        this.validate("back");
        if (window.BumbleLife && this.mode === "idle" && window.BumbleLife.onReturn(this)) return;
        if (this.mode === "idle" && this.hiddenAt && Date.now() - this.hiddenAt > 30000) {
          if (window.BumbleHobbies && Math.random() < 0.5 && !this.quiet) this.startHobby(this.pickHobby(true), true);
          else this.later(500, () => this.wave());
        }
      });
    },

    drawMap(S = this.lastScan) {
      let c = document.querySelector(".bb-map");
      if (!this.debugMap) { c && c.remove(); return; }
      if (!S) return;
      if (!c) { c = document.createElement("canvas"); c.className = "bb-map"; document.body.appendChild(c); }
      c.width = innerWidth; c.height = innerHeight;
      const g = c.getContext("2d");
      g.clearRect(0, 0, c.width, c.height);
      const cell = Spots.cell;
      for (let r = 0; r < S.rows; r++) for (let q = 0; q < S.cols; q++) {
        const v = S.grid[r * S.cols + q];
        if (!v) continue;
        g.fillStyle = v === 3 ? "rgba(255,60,90,.28)" : "rgba(255,190,40,.18)";
        g.fillRect(q * cell + 1, r * cell + 1, cell - 2, cell - 2);
      }
    },

    // tuck him away / bring him back (Settings switch)
    hide() {
      if (!this.bee) return;
      this.paused = true;
      SND().purrStop();
      this.stopHobby();
      this.bee.layer.style.display = "none";
      document.body.classList.remove("bb-on");
    },
    show() {
      if (!this.bee) return;
      this.paused = false;
      this.bee.layer.style.display = "";
      document.body.classList.add("bb-on");
      if (BED()) BED().ensure();
      if (this.mode === "asleep") return;
      const bee = this.bee;
      const spot = this.findSpot({ prefer: this.home() });
      if (spot) { bee.flight = null; bee.x = innerWidth + 20; bee.y = spot.y - 60; bee.flyTo(spot.x, spot.y, { kind: "fly", onLand: () => this.wave() }); }
    },

    setExpression(n) { this.bee.setExpression(n); },
    get expression() { return this.bee.expr; },
    startHobbyNow(name, caught) { if (this.mode === "hobby") this.stopHobby(); return this.startHobby(name, caught); },
    flyHome() { const s = this.findSpot({ prefer: this.home() }); if (s) this.bee.flyTo(s.x, s.y); },
    setTimeScale(v) { this.bee.timeScale = v; },
    attachProp(svg) { this.bee.el.prop.innerHTML = svg || ""; },
    on(ev, fn) { this.bee.on(ev, fn); },
    debug: {
      manual(on) { Bumble.bee.manual = on; },
      step(ms) { Bumble.bee.tick(ms / 1000); },
      spots: Spots,
    },
  };

  Bumble._Bee = Bee;
  window.Bumble = Bumble;
})();
