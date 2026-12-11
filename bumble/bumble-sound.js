/* Bumble 🐝: his voice. Everything is synthesized with Web Audio (no audio files).
   iPhone note: web audio follows the ring/silent switch, so on silent he is quiet. That's on purpose. */
(() => {
  const KEY = "heba.bumbleSound";
  let ctx = null, master = null, noiseBuf = null, purr = null;
  const enabled = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  // iOS only lets audio start inside a real tap
  const unlock = () => {
    if (!enabled()) return;
    const c = ensure();
    if (c && c.state !== "running") c.resume().catch(() => {});
  };
  ["pointerdown", "touchend", "click"].forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));

  let quiet = false;   // prayer time: no sounds at all
  const ready = () => enabled() && !quiet && ctx && ctx.state === "running";
  const T = () => ctx.currentTime + 0.005;

  function env(g, t, vol, attack, hold, release) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    return t + attack + hold + release;
  }

  function tone({ type = "sine", f0, f1 = f0, dur = 0.1, vol = 0.15, at = 0, attack = 0.008, release = 0.08, vib = 0, rate = 0, lp = 0 }) {
    if (!ready()) return;
    const t = T() + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    let node = o;
    if (lp) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; node.connect(f); node = f; }
    node.connect(g).connect(master);
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = rate; lg.gain.value = vib;
      l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + release + 0.05);
    }
    const end = env(g, t, vol, attack, Math.max(0, dur - attack), release);
    o.start(t); o.stop(end + 0.02);
  }

  function noise({ dur = 0.2, vol = 0.06, f0 = 1500, f1 = f0, q = 0.8, at = 0, attack = 0.02, release = 0.12, am = 0, type = "bandpass" }) {
    if (!ready()) return;
    const t = T() + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    s.connect(f).connect(g);
    if (am) {
      const ag = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      ag.gain.value = 0.55; l.frequency.value = am; lg.gain.value = 0.45;
      l.connect(lg).connect(ag.gain); g.connect(ag).connect(master);
      l.start(t); l.stop(t + dur + release + 0.05);
    } else g.connect(master);
    const end = env(g, t, vol, attack, Math.max(0, dur - attack), release);
    s.start(t); s.stop(end + 0.02);
  }

  const S = {
    enabled,
    setEnabled(on) {
      try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ }
      if (!on) { S.purrStop(); S.humStop(); }
      else unlock();
    },
    // tiny "bip" — p scales the pitch
    chirp(p = 1, at = 0, vol = 0.13) { tone({ type: "triangle", f0: 880 * p, f1: 1480 * p, dur: 0.075, vol, at, vib: 40, rate: 32, release: 0.05 }); },
    giggle(n = 1) {
      const p = 1 + Math.min(n - 1, 3) * 0.06;
      [1, 1.13, 1.27].forEach((k, i) => S.chirp(p * k, i * 0.085, 0.13 - i * 0.02));
    },
    heart() { tone({ f0: 1250, f1: 1900, dur: 0.06, vol: 0.08 }); tone({ f0: 2600, f1: 2500, dur: 0.05, vol: 0.05, at: 0.05 }); },
    sparkle() { for (let i = 0; i < 4; i++) tone({ f0: 2000 + Math.random() * 1400, f1: 2400 + Math.random() * 1400, dur: 0.04, vol: 0.045, at: i * 0.055, release: 0.1 }); },
    flutter(dur = 0.3, vol = 0.05) { noise({ dur, vol, f0: 1900, f1: 1500, q: 0.9, am: 26 }); },
    hop() { tone({ f0: 330, f1: 640, dur: 0.11, vol: 0.09 }); S.flutter(0.22, 0.04); },
    wee() { tone({ f0: 620, f1: 1420, dur: 0.34, vol: 0.1, vib: 28, rate: 12 }); },
    boing() { tone({ f0: 180, f1: 420, dur: 0.12, vol: 0.12 }); tone({ f0: 420, f1: 210, dur: 0.16, vol: 0.08, at: 0.12 }); },
    whoosh() { noise({ dur: 0.45, vol: 0.05, f0: 600, f1: 2600, q: 1.2 }); tone({ f0: 500, f1: 1300, dur: 0.4, vol: 0.06 }); },
    dizzy() { tone({ f0: 1100, f1: 260, dur: 0.8, vol: 0.12, vib: 26, rate: 9 }); tone({ f0: 880, f1: 210, dur: 0.8, vol: 0.06, vib: 22, rate: 8, at: 0.02 }); },
    hmph() { tone({ type: "triangle", f0: 340, f1: 230, dur: 0.15, vol: 0.13 }); noise({ dur: 0.12, vol: 0.05, f0: 900, f1: 600, at: 0.13 }); },
    peek() { tone({ f0: 420, f1: 720, dur: 0.2, vol: 0.11, vib: 10, rate: 6 }); },
    forgive() { S.chirp(1.05, 0); S.chirp(1.3, 0.1); tone({ f0: 1300, f1: 2000, dur: 0.08, vol: 0.07, at: 0.22 }); },
    hi() { tone({ type: "triangle", f0: 760, f1: 1150, dur: 0.08, vol: 0.12 }); tone({ type: "triangle", f0: 980, f1: 1600, dur: 0.1, vol: 0.12, at: 0.11 }); },
    trill() { [1200, 1500, 1250, 1600].forEach((f, i) => tone({ type: "triangle", f0: f, f1: f * 1.05, dur: 0.045, vol: 0.07, at: i * 0.06 })); },
    sigh() { noise({ dur: 0.9, vol: 0.06, f0: 1300, f1: 450, q: 0.6, attack: 0.25, release: 0.4 }); tone({ f0: 300, f1: 190, dur: 0.7, vol: 0.035, attack: 0.2, release: 0.3 }); },
    snore(at = 0) { noise({ dur: 0.75, vol: 0.045, f0: 380, f1: 300, q: 0.7, type: "lowpass", attack: 0.35, release: 0.25, at }); tone({ f0: 950, f1: 1250, dur: 0.35, vol: 0.018, at: at + 1.0, release: 0.2 }); },
    yawn() { tone({ f0: 540, f1: 290, dur: 0.85, vol: 0.09, vib: 7, rate: 5, attack: 0.08 }); noise({ dur: 0.7, vol: 0.035, f0: 900, f1: 500, attack: 0.2 }); },
    scribble() { noise({ dur: 0.07 + Math.random() * 0.06, vol: 0.022, f0: 3200, f1: 2600, q: 1.4, attack: 0.01, release: 0.04 }); },
    tada() { [1, 1.26, 1.5].forEach((p, i) => S.chirp(p, i * 0.11, 0.12)); tone({ f0: 1800, f1: 2400, dur: 0.12, vol: 0.06, at: 0.36 }); },
    hup() { tone({ type: "triangle", f0: 300, f1: 430, dur: 0.09, vol: 0.09 }); },
    thud() { tone({ f0: 140, f1: 70, dur: 0.12, vol: 0.14 }); noise({ dur: 0.08, vol: 0.04, f0: 500, f1: 300 }); },
    proud() { tone({ type: "triangle", f0: 520, f1: 780, dur: 0.12, vol: 0.11 }); tone({ type: "triangle", f0: 780, f1: 1180, dur: 0.16, vol: 0.11, at: 0.14 }); },
    slurp() { noise({ dur: 0.35, vol: 0.04, f0: 900, f1: 2400, q: 3, attack: 0.04 }); tone({ f0: 500, f1: 900, dur: 0.25, vol: 0.03, at: 0.05 }); },
    ahh() { tone({ f0: 700, f1: 520, dur: 0.45, vol: 0.09, vib: 6, rate: 5, attack: 0.05 }); },
    whisper() { for (let i = 0; i < 3; i++) noise({ dur: 0.08, vol: 0.02, f0: 4200, f1: 3800, q: 2, attack: 0.01, release: 0.05, at: i * 0.12 }); },
    bottleGiggle() { [1.7, 1.9, 2.1].forEach((p, i) => tone({ f0: 900 * p, f1: 1300 * p, dur: 0.05, vol: 0.06, at: i * 0.07 })); },
    mwah() { tone({ f0: 320, f1: 900, dur: 0.07, vol: 0.12 }); noise({ dur: 0.05, vol: 0.05, f0: 2500, at: 0.06 }); },
    pageFlip() { noise({ dur: 0.14, vol: 0.035, f0: 1800, f1: 3200, q: 0.8, attack: 0.02, release: 0.06 }); },
    blowBubble() { noise({ dur: 0.4, vol: 0.03, f0: 700, f1: 500, q: 0.5, type: "lowpass", attack: 0.08 }); },
    pop() { tone({ f0: 1400, f1: 300, dur: 0.05, vol: 0.12 }); noise({ dur: 0.04, vol: 0.05, f0: 3000 }); },
    bonk() { tone({ type: "triangle", f0: 700, f1: 520, dur: 0.07, vol: 0.13 }); tone({ f0: 1200, f1: 1150, dur: 0.18, vol: 0.05, at: 0.05, vib: 30, rate: 18 }); },
    ting(n = 1) { tone({ f0: 1800 + n * 220, f1: 1900 + n * 220, dur: 0.08, vol: 0.06, release: 0.25 }); },
    poof() { noise({ dur: 0.35, vol: 0.06, f0: 900, f1: 300, q: 0.6, attack: 0.01 }); S.sparkle(); },
    hic() { tone({ type: "triangle", f0: 820, f1: 1350, dur: 0.05, vol: 0.11 }); noise({ dur: 0.04, vol: 0.03, f0: 2000 }); },
    eep() { tone({ f0: 1300, f1: 1700, dur: 0.07, vol: 0.08 }); },
    // soft hummed tune (voice-like, no instruments) + light rain, only when she asks for it
    humStart() {
      if (!ready() || S.hum) return;
      const melody = [[659, 1], [784, 1], [880, 1], [784, 1], [659, 2], [587, 1], [523, 1], [587, 1], [659, 1], [784, 2], [659, 2],
        [880, 1], [784, 1], [659, 1], [587, 1], [523, 2], [440, 1], [523, 1], [587, 3], [0, 1]];
      const beat = 60 / 84;
      const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(master);
      out.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1050; lp.Q.value = 0.7; lp.connect(out);
      // rain bed
      const rs = ctx.createBufferSource(), rf = ctx.createBiquadFilter(), rg = ctx.createGain();
      rs.buffer = noiseBuf; rs.loop = true; rf.type = "bandpass"; rf.frequency.value = 2600; rf.Q.value = 0.5; rg.gain.value = 0.012;
      rs.connect(rf).connect(rg).connect(out); rs.start();
      const H = (S.hum = { out, rs, i: 0, next: ctx.currentTime + 0.15, timer: 0 });
      const note = (f, t, d) => {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
        o.type = "sine"; o.frequency.value = f; o2.type = "triangle"; o2.frequency.value = f / 2;
        l.frequency.value = 5; lg.gain.value = f * 0.008; l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
        const g2 = ctx.createGain(); g2.gain.value = 0.35;
        o.connect(g); o2.connect(g2).connect(g); g.connect(lp);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075, t + 0.07);
        g.gain.setValueAtTime(0.07, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.98);
        [o, o2, l].forEach((x) => { x.start(t); x.stop(t + d); });
      };
      const pump = () => {
        if (S.hum !== H) return;
        while (H.next < ctx.currentTime + 0.6) {
          const [f, b] = melody[H.i % melody.length];
          if (f) note(f, H.next, b * beat);
          H.next += b * beat; H.i++;
        }
        H.timer = setTimeout(pump, 200);
      };
      pump();
    },
    humStop() {
      const H = S.hum;
      if (!H) return;
      S.hum = null;
      clearTimeout(H.timer);
      const t = ctx.currentTime;
      H.out.gain.cancelScheduledValues(t); H.out.gain.setValueAtTime(H.out.gain.value, t); H.out.gain.linearRampToValueAtTime(0.0001, t + 0.4);
      H.rs.stop(t + 0.45);
      setTimeout(() => H.out.disconnect(), 700);
    },
    hum: null,
    // warm low buzz while she holds her finger on him
    purrStart() {
      if (!ready() || purr) return;
      const t = T();
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), trem = ctx.createGain();
      const l = ctx.createOscillator(), lg = ctx.createGain();
      o1.type = "sawtooth"; o1.frequency.value = 96; o2.type = "triangle"; o2.frequency.value = 193;
      f.type = "lowpass"; f.frequency.value = 480; f.Q.value = 1.2;
      trem.gain.value = 0.6; l.frequency.value = 9; lg.gain.value = 0.4;
      l.connect(lg).connect(trem.gain);
      o1.connect(f); o2.connect(f); f.connect(trem).connect(g).connect(master);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.35);
      [o1, o2, l].forEach((o) => o.start(t));
      purr = { g, nodes: [o1, o2, l] };
    },
    purrStop() {
      if (!purr || !ctx) return;
      const t = ctx.currentTime, p = purr;
      purr = null;
      p.g.gain.cancelScheduledValues(t);
      p.g.gain.setValueAtTime(p.g.gain.value, t);
      p.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      p.nodes.forEach((o) => o.stop(t + 0.35));
    },
    setQuiet(q) { quiet = !!q; if (q) { S.purrStop(); S.humStop(); } },
    get quiet() { return quiet; },
    get context() { return ctx; },
    get master() { return master; },
    ready,
  };
  window.BumbleSound = S;
})();
