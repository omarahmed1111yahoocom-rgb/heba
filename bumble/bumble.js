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

  // ───────────────────────── the bee ─────────────────────────
  class Bee {
    constructor(opts = {}) {
      this.size = opts.size || 82;                         // CSS px width
      this.w = this.size;
      this.h = (this.size * VB.h) / VB.w;
      this.s = this.size / VB.w;                           // px per viewBox unit
      this.x = opts.x ?? innerWidth - this.w - 16;
      this.y = opts.y ?? 90;
      this.timeScale = 1;
      this.t = 0;
      this.manual = false;
      this.expr = "normal";
      this.E = { ...ART.EXPRESSIONS.normal };               // eased numeric values
      this.mouthW = {};
      this.ant = [0, 1].map(() => ({ base: spring(160, 10), tip: spring(110, 7.5) }));
      this.squash = spring(260, 14);
      this.pop = spring(240, 12);                           // eye "startle" pop
      this.look = { x: 0, y: 0 };
      this.lookTarget = { x: 0, y: 0 };
      this.pointer = null;                                  // {x, y, at}
      this.glance = { until: 0, next: rand(2, 4), x: 0, y: 0 };
      this.blink = { v: 0, next: rand(1.5, 3.5), phase: -1, double: false };
      this.flight = null;
      this.facing = 1; this.faceX = 1;
      this.vel = { x: 0, y: 0 }; this.acc = { x: 0, y: 0 };
      this.prevPos = { x: this.x, y: this.y };
      this.resting = false;
      this.scrolling = false;
      this.listeners = {};
      this.build();
    }

    on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
    emit(ev, d) { (this.listeners[ev] || []).forEach((fn) => fn(d)); }

    build() {
      const layer = document.createElement("div");
      layer.className = "bb-layer";
      layer.innerHTML = `<div class="bb-shadow"></div><div class="bb-root"><div class="bb-flip">${ART.build()}</div><div class="bb-hit" aria-label="Bumble the bee"></div></div>`;
      document.body.appendChild(layer);
      this.layer = layer;
      this.root = layer.querySelector(".bb-root");
      this.flip = layer.querySelector(".bb-flip");
      this.shadow = layer.querySelector(".bb-shadow");
      this.hit = layer.querySelector(".bb-hit");
      this.root.style.width = this.w + "px";
      this.root.style.height = this.h + "px";
      const q = (s) => this.root.querySelector(s);
      const qa = (s) => [...this.root.querySelectorAll(s)];
      this.el = {
        all: q(".bb-all"), head: q(".bb-head"), wingF: q(".bb-wing-front"), wingB: q(".bb-wing-back"), glow: q(".bb-glow"),
        eyes: qa(".bb-eye").map((g) => ({
          inner: g.querySelector(".bb-eye-inner"), ball: g.querySelector(".bb-eyeball"), pupil: g.querySelector(".bb-pupil"),
          shine: g.querySelector(".bb-shine"), extra: [...g.querySelectorAll(".bb-shine-extra")], lidT: g.querySelector(".bb-lid-top"),
          lidB: g.querySelector(".bb-lid-bottom"), closed: g.querySelector(".bb-closed"), arch: g.querySelector(".bb-arch"),
          spiral: g.querySelector(".bb-spiral"), tear: g.querySelector(".bb-tearline"),
        })),
        ants: qa(".bb-ant").map((g) => ({ g, tip: g.querySelector(".bb-ant-tip") })),
        cheeks: qa(".bb-cheek"), blushLines: q(".bb-blushlines"), brows: q(".bb-brows"),
        mouths: qa(".bb-mouth"), zzz: q(".bb-zzz"), zs: qa(".bb-z"), hearts: q(".bb-hearts"), hs: qa(".bb-fxheart"),
        stars: q(".bb-stars"), ss: qa(".bb-star"), prop: q(".bb-prop"), arms: qa(".bb-arm"),
      };
      this.el.mouths.forEach((m) => (this.mouthW[m.dataset.m] = m.dataset.m === "smile" ? 1 : 0));
    }

    setExpression(name) {
      name = ART.ALIASES[name] || name;
      if (!ART.EXPRESSIONS[name]) return;
      this.expr = name;
      // a little spring kick so the change reads as a reaction
      this.ant.forEach((a) => (a.base.v += rand(-60, 60)));
      this.emit("expression", name);
    }

    // eye-screen position (for tracking)
    eyeScreen() {
      const ex = (G.eyes[0].x + G.eyes[1].x) / 2, ey = G.eyes[0].y;
      const lx = this.faceX >= 0 ? ex - VB.x : VB.x + VB.w - ex;
      return [this.x + lx * this.s, this.y + (ey - VB.y) * this.s];
    }

    lookAtPoint(x, y) { this.pointer = { x, y, at: this.t }; }

    startle() {
      this.pop.v += 9;
      this.ant.forEach((a, i) => { a.base.v += (i ? 1 : -1) * 260; a.tip.v += (i ? 1 : -1) * 340; });
      this.blink.next = this.t + 0.05;
    }

    flyTo(x, y, { kind = "fly", onLand } = {}) {
      const dx = x - this.x, dy = y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) { onLand && onLand(); return; }
      const rm = reducedMotion();
      const dur = kind === "hop" ? 0.34 + dist / 1100 : clamp(0.5 + dist / 760, 0.55, 1.25);
      const lift = kind === "hop" ? 18 + dist * 0.18 : 26 + Math.min(90, dist * 0.3);
      this.flight = {
        x0: this.x, y0: this.y, x1: x, y1: y, t: 0, dur: rm ? dur * 0.6 : dur,
        cx: (this.x + x) / 2 + rand(-20, 20), cy: Math.min(this.y, y) - (rm ? lift * 0.3 : lift), onLand, kind,
      };
      if (Math.abs(dx) > 30) this.facing = dx > 0 ? -1 : 1;   // abdomen trails behind
      this.resting = false;
      this.hit.style.pointerEvents = "none";
      if (!rm) this.squash.v -= kind === "hop" ? 4 : 6;      // crouch before take-off
    }

    tick(dt) {
      dt = Math.min(dt, 1 / 20) * this.timeScale;
      this.t += dt;
      const t = this.t;
      const rm = reducedMotion();
      const T = ART.EXPRESSIONS[this.expr];
      const E = this.E;
      const wall = this.t;   // bee clock (slows down in slow-mo, steps in recordings)

      // ease every expression number toward its target
      for (const k in T) if (typeof T[k] === "number") E[k] = ease(E[k], T[k], dt, k === "lidTop" || k === "squint" ? 9 : 6);
      for (const k in this.mouthW) this.mouthW[k] = ease(this.mouthW[k], k === T.mouth ? 1 : 0, dt, 12);

      // ── flight along a soft arc ──
      let flying = 0;
      if (this.flight) {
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
          if (!rm) this.squash.v += F.kind === "hop" ? 5 : 7;  // landing squish
          this.resting = true;
          F.onLand && F.onLand();
          this.emit("land", { x: this.x, y: this.y });
        }
      }
      this.flyAmt = ease(this.flyAmt || 0, flying > 0 ? 1 : 0, dt, 8);

      // velocity / acceleration for antenna inertia + body lean
      const vx = (this.x - this.prevPos.x) / Math.max(dt, 1e-3), vy = (this.y - this.prevPos.y) / Math.max(dt, 1e-3);
      this.acc.x = ease(this.acc.x, (vx - this.vel.x) / Math.max(dt, 1e-3), dt, 20);
      this.acc.y = ease(this.acc.y, (vy - this.vel.y) / Math.max(dt, 1e-3), dt, 20);
      this.vel.x = vx; this.vel.y = vy;
      this.prevPos.x = this.x; this.prevPos.y = this.y;

      // ── hover, breathing, lean, squash ──
      const hov = rm ? 0.25 : E.hover;
      const hx = Math.sin(t * 0.93) * 1.8 * hov;
      const hy = Math.sin(t * 1.85) * 3.4 * hov + (this.expr === "happy_squint" ? -Math.abs(Math.sin(t * 4.2)) * 2.5 : 0);
      const lean = clamp(this.vel.x * 0.018, -14, 14) * this.flyAmt;
      const sq = stepSpring(this.squash, 0, dt) * 0.018;
      const breathe = Math.sin(t * 1.45) * 0.014;
      const sx = 1 - sq * 0.8, sy = 1 + sq;
      this.root.style.transform = `translate3d(${(this.x + hx).toFixed(2)}px, ${(this.y + hy).toFixed(2)}px, 0) rotate(${lean.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      this.el.all.setAttribute("transform", `translate(100 170) scale(${(1 - breathe * 0.4).toFixed(4)} ${(1 + breathe).toFixed(4)}) translate(-100 -170)`);

      // turn around smoothly when changing direction
      this.faceX = ease(this.faceX, this.facing, dt, 14);
      this.flip.style.transform = `scaleX(${this.faceX.toFixed(3)})`;

      // shadow below him
      const lift = this.flight ? (Math.min(this.y, this.flight.y1) - this.y) : 0;
      this.shadow.style.transform = `translate3d(${(this.x + this.w * 0.5 - 26).toFixed(1)}px, ${(this.flight ? this.flight.y1 : this.y) + this.h - 6}px, 0) scale(${(1 - hy * 0.02 - this.flyAmt * 0.3).toFixed(3)})`;
      this.shadow.style.opacity = (0.55 - this.flyAmt * 0.35 + lift * 0).toFixed(2);

      // ── wings: gentle flutter, fast while flying ──
      const freq = (5.2 * E.wing + this.flyAmt * 7) * (rm ? 0.5 : 1);
      this.wingPhase = (this.wingPhase || 0) + dt * freq * Math.PI * 2;
      const amp = (9 + 7 * E.wing + this.flyAmt * 16) * (rm ? 0.4 : 1);
      const [px, py] = G.wingPivot;
      this.el.wingF.setAttribute("transform", `rotate(${(Math.sin(this.wingPhase) * amp - 4).toFixed(2)} ${px} ${py})`);
      this.el.wingB.setAttribute("transform", `rotate(${(Math.sin(this.wingPhase - 0.9) * amp * 0.85 - 8).toFixed(2)} ${px - 2} ${py - 2})`);
      this.el.glow.setAttribute("opacity", (0.5 + 0.2 * Math.sin(t * 2.1) + this.flyAmt * 0.25).toFixed(2));

      // ── where is he looking? ──
      const P = this.pointer;
      const [ex, ey] = this.eyeScreen();
      if (P && wall - P.at < 2.6) {
        const dx = P.x - ex, dy = P.y - ey;
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, d / 150);
        this.lookTarget.x = (dx / d) * m * this.faceX;
        this.lookTarget.y = (dy / d) * m;
      } else if (T.gaze) {
        this.lookTarget.x = T.gaze[0]; this.lookTarget.y = T.gaze[1];
      } else {
        // idle: mostly looks at her (the camera), with little glances around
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
      if (this.flight) { this.lookTarget.x = -this.facing * 0.7; this.lookTarget.y = 0.1; } // looks where he's going
      this.look.x = ease(this.look.x, this.lookTarget.x, dt, 11);
      this.look.y = ease(this.look.y, this.lookTarget.y, dt, 11);
      const lx = this.look.x, ly = this.look.y;

      // ── head: tilt toward what he looks at (+ dizzy wobble) ──
      const wob = E.spiral * Math.sin(t * 5.5) * 7;
      const tilt = lx * 7 + wob - (this.expr === "sad_puppy" ? 5 : 0) + (this.expr === "blush" ? -4 : 0);
      this.el.head.setAttribute("transform", `translate(${(lx * 1.6).toFixed(2)} ${(ly * 1.3).toFixed(2)}) rotate(${tilt.toFixed(2)} ${G.neck.x} ${G.neck.y})`);

      // ── blinking ──
      const B = this.blink;
      if (B.phase < 0 && wall > B.next && E.spiral < 0.5 && E.squint < 0.5) { B.phase = 0; }
      if (B.phase >= 0) {
        B.phase += dt / 0.2;
        B.v = B.phase < 0.4 ? B.phase / 0.4 : Math.max(0, 1 - (B.phase - 0.4) / 0.6);
        if (B.phase >= 1) {
          B.phase = -1; B.v = 0;
          if (!B.double && Math.random() < 0.18) { B.double = true; B.next = wall + 0.12; }
          else { B.double = false; B.next = wall + (this.expr === "sleepy" ? rand(1.2, 2.6) : rand(2.4, 5.8)); }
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

      // little arms sway with his float (and flap a bit while flying)
      this.el.arms.forEach((a, i) => {
        const [sx0, sy0] = G.arms[i].shoulder;
        const sway = Math.sin(t * 1.85 + (i ? 0.6 : 0)) * 3 * hov + Math.sin(this.wingPhase * 0.5) * 9 * this.flyAmt;
        a.setAttribute("transform", `rotate(${((i ? -1 : 1) * sway).toFixed(2)} ${sx0} ${sy0})`);
      });
      this.el.blushLines.setAttribute("opacity", E.blush.toFixed(2));
      this.el.brows.setAttribute("opacity", E.brows.toFixed(2));
      this.el.mouths.forEach((m) => m.setAttribute("opacity", this.mouthW[m.dataset.m].toFixed(2)));

      // ── antennae: springy, droop with mood, lag behind motion ──
      const inertia = -this.acc.x * 0.05 - this.vel.x * 0.04 * this.faceX;
      G.antennae.forEach((A, i) => {
        const side = i === 0 ? -1 : 1;
        const a = this.ant[i];
        let target = side * E.antSpread * 0.7;
        let tipT = side * E.antCurl;
        if (E.spiral > 0.3) { target += Math.sin(t * 7 + i * 2) * 16 * E.spiral; tipT += Math.sin(t * 9 + i) * 22 * E.spiral; }
        if (this.expr === "happy_squint") target += Math.sin(t * 8.4 + i * 0.8) * 5;
        const b = stepSpring(a.base, target, dt, inertia * this.faceX * 20);
        const tipF = -a.base.v * 2.2 + inertia * this.faceX * 26;
        const tp = stepSpring(a.tip, tipT, dt, tipF);
        this.el.ants[i].g.setAttribute("transform", `rotate(${clamp(b, -70, 70).toFixed(2)} ${A.base[0]} ${A.base[1]})`);
        this.el.ants[i].tip.setAttribute("transform", `rotate(${clamp(tp, -80, 80).toFixed(2)} ${A.joint[0]} ${A.joint[1]})`);
      });

      // ── little floating extras ──
      this.el.zzz.setAttribute("opacity", E.z.toFixed(2));
      if (E.z > 0.02) this.el.zs.forEach((z, k) => {
        const p = (t * 0.42 + k / 3) % 1;
        z.setAttribute("x", (128 + p * 22 + Math.sin(p * 6 + k) * 3).toFixed(1));
        z.setAttribute("y", (52 - p * 40).toFixed(1));
        z.setAttribute("opacity", Math.sin(Math.PI * p).toFixed(2));
      });
      this.el.hearts.setAttribute("opacity", E.hearts.toFixed(2));
      if (E.hearts > 0.02) this.el.hs.forEach((h, k) => {
        const p = (t * 0.38 + k / 3) % 1;
        const x = 40 + k * 9 + Math.sin(p * 7 + k * 2) * 5, y = 74 - p * 58;
        h.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.6 + Math.sin(Math.PI * p) * 0.5).toFixed(2)})`);
        h.setAttribute("opacity", Math.sin(Math.PI * p).toFixed(2));
      });
      this.el.stars.setAttribute("opacity", E.stars.toFixed(2));
      if (E.stars > 0.02) this.el.ss.forEach((st, k) => {
        const a = t * 3.2 + (k * Math.PI * 2) / 3;
        const x = 92 + Math.cos(a) * 40, y = 40 + Math.sin(a) * 9;
        st.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.75 + Math.sin(a) * 0.25).toFixed(2)}) rotate(${(t * 120).toFixed(0)})`);
      });
    }
  }

  // ───────────────────────── controller: input, safety, life ─────────────────────────
  const Bumble = {
    bee: null,
    running: false,
    debugMap: false,

    mount(opts = {}) {
      if (this.bee) return this;
      const bee = (this.bee = new Bee(opts));
      this.opts = opts;
      document.body.classList.add("bb-on");
      this.home = () => [innerWidth - bee.w * 0.5 - 18, 96];
      this.bindInput();
      this.watchPage();
      // first landing spot
      requestAnimationFrame(() => {
        const spot = this.findSpot({ prefer: this.home() });
        if (spot) { bee.x = innerWidth + 20; bee.y = spot.y - 60; bee.flyTo(spot.x, spot.y, { kind: "fly" }); }
      });
      this.start();
      return this;
    },

    start() {
      if (this.running) return;
      this.running = true;
      let last = performance.now();
      const frame = (ms) => {
        if (!this.running) return;
        if (!this.bee.manual && !this.paused) { this.bee.tick((ms - last) / 1000); }
        last = ms;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },

    ignoreEls() { return [this.bee.hit]; },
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

    // hop away from a tap
    dodge(px, py) {
      const bee = this.bee;
      const cx = bee.x + bee.w / 2, cy = bee.y + bee.h / 2;
      let dx = cx - px, dy = cy - py;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d; dy /= d;
      const prefer = [cx + dx * 110, cy + dy * 90];
      const spot = this.findSpot({ prefer, avoid: [px, py], avoidR: Math.max(bee.w, bee.h) * 1.15, near: [cx, cy] });
      bee.startle();
      if (spot) bee.flyTo(spot.x, spot.y, { kind: Math.hypot(spot.x - bee.x, spot.y - bee.y) < 140 ? "hop" : "fly" });
      bee.emit("dodge", { from: [px, py], to: spot });
    },

    // re-check where he sits (after scroll, popups, tab changes)
    validate(reason) {
      const bee = this.bee;
      if (bee.flight || this.paused) return;
      const cx = bee.x + bee.w / 2, cy = bee.y + bee.h / 2;
      const blocked = Spots.blocked(bee.x, bee.y, bee.w, bee.h, this.ignoreEls());
      const off = bee.x > innerWidth - bee.w * 0.45 || bee.y > innerHeight - bee.h * 0.6 || bee.y < -bee.h * 0.3;
      let move = blocked || off || reason === "tab";
      let spot = null;
      if (move) {
        spot = this.findSpot({ prefer: reason === "tab" ? this.home() : [cx, cy], near: [cx, cy] });
      } else if (reason === "scroll" || reason === "change") {
        // not blocking anything, but sitting on text? hop to a clearly better spot nearby
        const S = Spots.scan(this.ignoreEls());
        this.lastScan = S;
        const here = Spots.coverage(S, bee.x, bee.y, bee.w, bee.h);
        if (here.content >= 4) {
          spot = Spots.find(S, bee.w, bee.h, { prefer: [cx, cy], near: [cx, cy], safeTop: this.safeTop() });
          move = spot && spot.contentCells <= here.content - 3;
        }
      }
      if (move && spot) {
        bee.flyTo(spot.x, spot.y, { kind: reason === "tab" || Math.hypot(spot.x - bee.x, spot.y - bee.y) > 160 ? "fly" : "hop" });
        bee.emit("relocate", { reason, blocked, spot });
      }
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
        bee.lookAtPoint(e.clientX, e.clientY);
        if (bee.flight) return;
        if (e.target === bee.hit) { this.dodge(e.clientX, e.clientY); return; }
        if (near(e.clientX, e.clientY)) this.dodge(e.clientX, e.clientY);
        const tab = e.target.closest && e.target.closest("[data-tab]");
        if (tab) this.pendingTab = true;
      }, { passive: true, capture: true });
      addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) bee.lookAtPoint(t.clientX, t.clientY); }, { passive: true });
      bee.on("land", () => { if (!this.scrolling) bee.hit.style.pointerEvents = "auto"; });
    },

    watchPage() {
      const bee = this.bee;
      let scrollT, mutT;
      addEventListener("scroll", () => {
        this.scrolling = true;
        bee.hit.style.pointerEvents = "none";
        clearTimeout(scrollT);
        scrollT = setTimeout(() => { this.scrolling = false; if (bee.resting) bee.hit.style.pointerEvents = "auto"; this.validate("scroll"); }, 160);
      }, { passive: true });
      const mo = new MutationObserver((list) => {
        if (list.every((m) => m.target.closest && m.target.closest(".bb-layer, .bb-dev, .bb-map"))) return;
        clearTimeout(mutT);
        mutT = setTimeout(() => { const r = this.pendingTab ? "tab" : "change"; this.pendingTab = false; this.validate(r); }, 180);
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
      const onResize = () => { bee.x = clamp(bee.x, 0, innerWidth - bee.w); bee.y = clamp(bee.y, 0, innerHeight - bee.h); this.validate("resize"); };
      addEventListener("resize", onResize);
      if (window.visualViewport) visualViewport.addEventListener("resize", onResize);
      addEventListener("focusin", () => setTimeout(() => this.validate("focus"), 250));
      document.addEventListener("visibilitychange", () => { if (!document.hidden) this.validate("back"); });
    },

    // debug: paint the safe-spot grid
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
      this.bee.layer.style.display = "none";
      document.body.classList.remove("bb-on");
    },
    show() {
      if (!this.bee) return;
      const bee = this.bee;
      this.paused = false;
      bee.layer.style.display = "";
      document.body.classList.add("bb-on");
      const spot = this.findSpot({ prefer: this.home() });
      if (spot) { bee.flight = null; bee.x = innerWidth + 20; bee.y = spot.y - 60; bee.flyTo(spot.x, spot.y, { kind: "fly" }); }
    },

    // public helpers
    setExpression(n) { this.bee.setExpression(n); },
    get expression() { return this.bee.expr; },
    flyHome() { const s = this.findSpot({ prefer: this.home() }); if (s) this.bee.flyTo(s.x, s.y); },
    setTimeScale(v) { this.bee.timeScale = v; },
    attachProp(svg) { this.bee.el.prop.innerHTML = svg || ""; },
    on(ev, fn) { this.bee.on(ev, fn); },
    // for recording previews frame by frame
    debug: {
      manual(on) { Bumble.bee.manual = on; },
      step(ms) { Bumble.bee.tick(ms / 1000); },
      spots: Spots,
    },
  };

  Bumble._Bee = Bee;
  window.Bumble = Bumble;
})();
