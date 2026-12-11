/* Bumble 🐝: character art (layered SVG).
   Pure drawing code; no animation here. bumble.js moves the named parts. */
(() => {
  const INK = "#2C221E";      // espresso: outlines, stripes, eyes
  const GOLD = "#F6B93B";     // honey gold body
  const CREAM = "#FFF8E7";    // neck ruff
  const WING = "#E0F7FA";     // wing glow

  // Geometry (viewBox units). The engine uses these for pivots and eye tracking.
  const G = {
    viewBox: [34, 2, 156, 180],
    head: { cx: 92, cy: 94, rx: 50, ry: 45 },
    neck: { x: 94, y: 134 },                    // head tilts around this
    eyes: [{ x: 72.5, y: 101.5 }, { x: 111, y: 101.5 }],
    eye: { rx: 13, ry: 15.8 },
    mouth: { x: 91.8, y: 121.5 },
    antennae: [
      { base: [79, 54], joint: [70, 33], tip: [58, 19], c1: [73, 45], c2: [63, 25] },
      { base: [104, 51], joint: [111, 31], tip: [124, 17], c1: [109, 42], c2: [118, 23] },
    ],
    wingPivot: [124, 96],
    abdomen: { x: 134, y: 139, rot: 22, rx: 40, ry: 31 },
    propAnchor: [93.5, 154],
    arms: [
      { shoulder: [86, 139], elbow: [77, 143], paw: [75.5, 151.5] },
      { shoulder: [101, 140], elbow: [110.5, 144.5], paw: [111.5, 153] },
    ],
  };

  const f = (n) => +n.toFixed(2);

  // A soft, slightly fuzzy (plush) closed outline around an ellipse.
  function fuzzyEllipse(cx, cy, rx, ry, n, amp, seed = 1) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const bump = (i % 2 ? 1 : -0.35) * amp + Math.sin(i * 2.7 + seed) * amp * 0.45;
      pts.push([cx + Math.cos(a) * (rx + bump), cy + Math.sin(a) * (ry + bump)]);
    }
    const mid = (p, q) => `${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
    let d = `M${mid(pts[n - 1], pts[0])}`;
    for (let i = 0; i < n; i++) d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${mid(pts[i], pts[(i + 1) % n])}`;
    return d + "Z";
  }

  function spiral(turns = 1.95, k = 1.06) {
    let d = "";
    const steps = 46;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * turns * Math.PI * 2;
      const r = 0.6 + k * t;
      d += `${i ? "L" : "M"}${f(Math.cos(t) * r)} ${f(Math.sin(t) * r)}`;
    }
    return d;
  }

  const heart = (s = 1) => `<path transform="scale(${s})" d="M0 5 C-7 0 -6 -6 -2.6 -6 C-1.2 -6 -0.3 -5 0 -3.8 C0.3 -5 1.2 -6 2.6 -6 C6 -6 7 0 0 5Z" fill="#FF6F9C" stroke="${INK}" stroke-width="1.1"/>`;
  const star = (s = 1) => `<path transform="scale(${s})" d="M0 -6 L1.7 -1.9 L6 -1.6 L2.7 1.2 L3.7 5.5 L0 3.2 L-3.7 5.5 L-2.7 1.2 L-6 -1.6 L-1.7 -1.9Z" fill="#FFD95A" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>`;

  function eye(i) {
    const { x, y } = G.eyes[i];
    const { rx, ry } = G.eye;
    const side = i === 0 ? -1 : 1;
    return `
    <g class="bb-eye" data-i="${i}" transform="translate(${x} ${y})">
      <g class="bb-eye-inner">
        <clipPath id="bbEyeClip${i}"><ellipse cx="0" cy="0" rx="${rx}" ry="${ry}"/></clipPath>
        <g class="bb-eyeball" clip-path="url(#bbEyeClip${i})">
          <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="url(#bbEyeGrad)"/>
          <g class="bb-pupil">
            <circle class="bb-iris" cx="0" cy="1.2" r="8.9" fill="url(#bbIrisGrad)"/>
            <circle class="bb-pupil-core" cx="0" cy="1.2" r="5.4" fill="#120B08"/>
          </g>
          <g class="bb-shine">
            <ellipse cx="-4.6" cy="-6.5" rx="5" ry="5.7" fill="#fff"/>
            <circle cx="5.1" cy="5.9" r="2.2" fill="#fff"/>
            <circle class="bb-shine-extra" cx="-6.1" cy="4.7" r="1.5" fill="#fff" opacity="0"/>
            <ellipse class="bb-shine-extra" cx="4.4" cy="-7.7" rx="2.1" ry="1.6" fill="#fff" opacity="0"/>
          </g>
          <path class="bb-tearline" d="M-9.5 12.6 Q0 16.8 9.5 12.6" fill="none" stroke="#BDEBFF" stroke-width="2" stroke-linecap="round" opacity="0"/>
        </g>
        <clipPath id="bbLidClip${i}"><ellipse cx="0" cy="0" rx="${rx + 1.6}" ry="${ry + 1.6}"/></clipPath>
        <g class="bb-lids" clip-path="url(#bbLidClip${i})">
          <g class="bb-lid-top" transform="translate(0 ${-ry - 8})">
            <path d="M-18 -44 H18 V0 Q0 6 -18 0Z" fill="url(#bbLidGrad${i})"/>
            <path d="M-13 0.6 Q0 6.2 13 0.6" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
          </g>
          <g class="bb-lid-bottom" transform="translate(0 ${ry + 8})">
            <path d="M-18 44 V5 Q0 -7 18 5 V44Z" fill="url(#bbLidGrad${i})"/>
            <path d="M-11 2.2 Q0 -4.6 11 2.2" fill="none" stroke="#C98420" stroke-width="1.8" stroke-linecap="round"/>
          </g>
        </g>
        <path class="bb-closed" d="M-11.5 0 Q0 8 11.5 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0"/>
        <path class="bb-arch" d="M-11 4.6 Q0 -12.2 11 4.6" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round" opacity="0"/>
        <g class="bb-spiral" opacity="0"><path d="${spiral()}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" transform="scale(${side} 1)"/></g>
      </g>
    </g>`;
  }

  function antenna(i) {
    const a = G.antennae[i];
    return `
    <g class="bb-ant" data-i="${i}">
      <path d="M${a.base} Q${a.c1} ${a.joint}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
      <g class="bb-ant-tip">
        <path d="M${a.joint} Q${a.c2} ${a.tip}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="${a.tip[0]}" cy="${a.tip[1]}" r="5.6" fill="${INK}"/>
        <circle cx="${a.tip[0] - 1.8}" cy="${a.tip[1] - 1.9}" r="1.6" fill="#fff" opacity=".85"/>
      </g>
    </g>`;
  }

  function ruff() {
    const pts = [];
    const n = 7;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (0.94 - (k / (n - 1)) * 0.88); // left → right along the bottom of the neck
      const big = k === 2 || k === 3 || k === 4;
      pts.push([G.neck.x + Math.cos(a) * 31, G.neck.y + 4 + Math.sin(a) * 9, big ? 11.2 : 9.6]);
    }
    const c = (p, extra, fill, dy = 0) => `<circle cx="${f(p[0])}" cy="${f(p[1] + dy)}" r="${f(p[2] + extra)}" fill="${fill}"/>`;
    return `
    <g class="bb-ruff">
      ${pts.map((p) => c(p, 2.6, INK)).join("")}
      ${pts.map((p) => c(p, 0, "#EBD9B4", 1.2)).join("")}
      ${pts.map((p) => c(p, -1.4, CREAM, -0.6)).join("")}
      <path d="M78 141 q3 -2.5 6 0 M101 144 q3 -2.5 6 0 M112 141 q2.5 -2 5 0" fill="none" stroke="#E3CFA6" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;
  }

  function build(opts = {}) {
    const vb = G.viewBox.join(" ");
    const H = G.head;
    const headD = fuzzyEllipse(H.cx, H.cy, H.rx, H.ry, 46, 1.35, 1);
    const A = G.abdomen;
    const [wx, wy] = G.wingPivot;
    return `
<svg class="bb-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="overflow:visible">
  <defs>
    <radialGradient id="bbHeadGrad" gradientUnits="userSpaceOnUse" cx="80" cy="74" r="74" fx="72" fy="62">
      <stop offset="0" stop-color="#FFDE94"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="#DE951F"/>
    </radialGradient>
    ${G.eyes.map((e, i) => `<radialGradient id="bbLidGrad${i}" gradientUnits="userSpaceOnUse" cx="${80 - e.x}" cy="${74 - e.y}" r="74" fx="${72 - e.x}" fy="${62 - e.y}">
      <stop offset="0" stop-color="#FFDE94"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="#DE951F"/></radialGradient>`).join("")}
    <radialGradient id="bbAbdGrad" gradientUnits="userSpaceOnUse" cx="-16" cy="-16" r="62">
      <stop offset="0" stop-color="#FFD98A"/><stop offset=".55" stop-color="${GOLD}"/><stop offset="1" stop-color="#D58A1A"/>
    </radialGradient>
    <radialGradient id="bbEyeGrad" cx=".5" cy=".72" r=".75">
      <stop offset="0" stop-color="#5A3B28"/><stop offset=".5" stop-color="#36261D"/><stop offset="1" stop-color="#1C1310"/>
    </radialGradient>
    <radialGradient id="bbIrisGrad" cx=".5" cy=".62" r=".55">
      <stop offset="0" stop-color="#8A5A36"/><stop offset=".7" stop-color="#4E3322"/><stop offset="1" stop-color="#2A1C15"/>
    </radialGradient>
    <linearGradient id="bbWingGrad" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/>
      <stop offset=".35" stop-color="${WING}" stop-opacity=".85"/>
      <stop offset=".7" stop-color="#E6E0FF" stop-opacity=".8"/>
      <stop offset="1" stop-color="#FFE4F1" stop-opacity=".85"/>
    </linearGradient>
    <radialGradient id="bbGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${WING}" stop-opacity=".95"/><stop offset=".55" stop-color="${WING}" stop-opacity=".35"/><stop offset="1" stop-color="${WING}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bbCheek" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FF8FAB" stop-opacity=".9"/><stop offset="1" stop-color="#FF8FAB" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="bbHeadClip"><path d="${headD}"/></clipPath>
    <clipPath id="bbAbdClip"><path d="${fuzzyEllipse(0, 0, A.rx, A.ry, 34, 1.3, 3)}"/></clipPath>
  </defs>

  <g class="bb-all">
    <!-- wings (behind everything) -->
    <g class="bb-wings">
      <ellipse class="bb-glow" cx="152" cy="62" rx="40" ry="34" fill="url(#bbGlow)"/>
      <g class="bb-wing bb-wing-back">
        <path d="M${wx - 2} ${wy - 2} C 114 66, 126 30, 146 26 C 166 22, 166 46, 150 64 C 140 76, 130 86, ${wx - 2} ${wy - 2}Z" fill="url(#bbWingGrad)" stroke="${INK}" stroke-opacity=".55" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M128 84 C 134 66, 140 50, 150 38" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      <g class="bb-wing bb-wing-front">
        <path d="M${wx} ${wy} C 128 72, 150 42, 172 40 C 190 38, 190 60, 172 74 C 158 86, 140 94, ${wx} ${wy}Z" fill="url(#bbWingGrad)" stroke="${INK}" stroke-opacity=".6" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M134 90 C 148 76, 160 62, 176 52 M152 84 C 160 78, 168 72, 178 66" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" stroke-linecap="round"/>
        <ellipse cx="165" cy="54" rx="6" ry="3" fill="#fff" opacity=".7" transform="rotate(-28 165 54)"/>
      </g>
    </g>

    <!-- body: abdomen with stripes + stinger -->
    <g class="bb-body">
      <g transform="translate(${A.x} ${A.y}) rotate(${A.rot})">
        <path d="M${A.rx - 4} -6.5 C ${A.rx + 6} -4, ${A.rx + 12} -1, ${A.rx + 13} 0.5 C ${A.rx + 12} 2.4, ${A.rx + 6} 5, ${A.rx - 4} 6.5Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="${fuzzyEllipse(0, 0, A.rx, A.ry, 34, 1.3, 3)}" fill="url(#bbAbdGrad)" stroke="${INK}" stroke-width="3.4"/>
        <g clip-path="url(#bbAbdClip)" fill="${INK}">
          <path d="M-4 -40 C 6 -16, 6 16, -4 40 L 8 40 C 18 16, 18 -16, 8 -40Z"/>
          <path d="M20 -38 C 29 -14, 29 14, 20 38 L 30 38 C 39 14, 39 -14, 30 -38Z"/>
        </g>
        <ellipse cx="-14" cy="-15" rx="11" ry="5.5" fill="#FFF3D0" opacity=".55" transform="rotate(-25 -14 -15)"/>
      </g>
      <!-- tiny stubby feet -->
      <g class="bb-feet" fill="${INK}">
        <path d="M100 160 q-1 6 -3 9" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
        <ellipse cx="96" cy="170.5" rx="5.2" ry="3.6" transform="rotate(-12 96 170.5)"/>
        <path d="M116 162 q1 6 1 9" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
        <ellipse cx="118" cy="172" rx="5.2" ry="3.6" transform="rotate(10 118 172)"/>
      </g>
    </g>

    ${ruff()}

    <!-- tiny paws + the prop anchor (umbrella, fork, envelope… in later phases) -->
    <g class="bb-paws">
      <g class="bb-prop" transform="translate(${G.propAnchor[0]} ${G.propAnchor[1]})"></g>
      ${G.arms.map((A, i) => `
      <g class="bb-arm" data-i="${i}">
        <path d="M${A.shoulder} Q${A.elbow} ${A.paw}" fill="none" stroke="${INK}" stroke-width="12.5" stroke-linecap="round"/>
        <path d="M${A.shoulder} Q${A.elbow} ${A.paw}" fill="none" stroke="${GOLD}" stroke-width="7.4" stroke-linecap="round"/>
        <ellipse cx="${A.paw[0]}" cy="${A.paw[1] + 1.2}" rx="6.3" ry="5.6" fill="${INK}" transform="rotate(${i ? 18 : -18} ${A.paw[0]} ${A.paw[1] + 1.2})"/>
        <ellipse cx="${A.paw[0] + (i ? -1.6 : -2)}" cy="${A.paw[1] - 0.4}" rx="1.9" ry="1.3" fill="#fff" opacity=".5"/>
      </g>`).join("")}
    </g>

    <!-- head -->
    <g class="bb-head">
      ${antenna(0)}${antenna(1)}
      <path class="bb-head-shape" d="${headD}" fill="url(#bbHeadGrad)" stroke="${INK}" stroke-width="3.6"/>
      <path d="M86 51 C 82 40, 90 34, 96 38 C 92 40, 92 45, 95.5 49" fill="${GOLD}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <ellipse cx="66" cy="66" rx="15" ry="7.5" fill="#FFF6DA" opacity=".55" transform="rotate(-32 66 66)"/>
      <path d="M50 108 q-2 -6 0 -12 M134 108 q2 -6 0 -12" fill="none" stroke="#FFE7A8" stroke-width="2" stroke-linecap="round" opacity=".7"/>

      <g clip-path="url(#bbHeadClip)"><g class="bb-face">
      <g class="bb-cheeks">
        <ellipse class="bb-cheek" cx="57" cy="119.5" rx="9.5" ry="6" fill="url(#bbCheek)"/>
        <ellipse class="bb-cheek" cx="126.5" cy="119.5" rx="9.5" ry="6" fill="url(#bbCheek)"/>
        <g class="bb-blushlines" opacity="0" stroke="#F0607F" stroke-width="1.6" stroke-linecap="round">
          <path d="M51.5 122 l3 -5 M56 122.5 l3 -5 M60.5 123 l3 -5"/>
          <path d="M121.5 123 l3 -5 M126 122.5 l3 -5 M130.5 122 l3 -5"/>
        </g>
      </g>

      <g class="bb-brows" opacity="0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none">
        <path d="M61 80 Q68 80 77 74.5"/>
        <path d="M106.5 74.5 Q115.5 80 122.5 80"/>
      </g>

      ${eye(0)}${eye(1)}

      <g class="bb-mouths" transform="translate(${G.mouth.x} ${G.mouth.y})" stroke-linecap="round" stroke-linejoin="round">
        <path class="bb-mouth" data-m="smile" d="M-6.5 -1 Q0 6 6.5 -1" fill="none" stroke="${INK}" stroke-width="2.8"/>
        <g class="bb-mouth" data-m="open" opacity="0">
          <path d="M-8 -2.5 Q0 13 8 -2.5Z" fill="#7A2E33" stroke="${INK}" stroke-width="2.6"/>
          <path d="M-4.2 4.6 Q0 1.4 4.2 4.6 Q2.4 7.6 0 7.8 Q-2.4 7.6 -4.2 4.6Z" fill="#FF8FA8"/>
        </g>
        <ellipse class="bb-mouth" data-m="o" cx="0" cy="1.5" rx="2.6" ry="3.2" fill="#7A2E33" stroke="${INK}" stroke-width="2.2" opacity="0"/>
        <path class="bb-mouth" data-m="sad" d="M-6 4 Q-3 -0.5 0 1.6 Q3 -0.5 6 4" fill="none" stroke="${INK}" stroke-width="2.6" opacity="0"/>
        <path class="bb-mouth" data-m="wavy" d="M-9 1 q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0" fill="none" stroke="${INK}" stroke-width="2.4" opacity="0"/>
        <g class="bb-mouth" data-m="grit" opacity="0"><rect x="-6.5" y="-2.5" width="13" height="6" rx="2.4" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M-2.2 -2 v5 M2.2 -2 v5" stroke="${INK}" stroke-width="1.2"/></g>
        <ellipse class="bb-mouth" data-m="sip" cx="0" cy="0.5" rx="2.2" ry="2" fill="#7A2E33" stroke="${INK}" stroke-width="2" opacity="0"/>
        <g class="bb-mouth" data-m="tongue" opacity="0"><path d="M-5.5 -0.5 Q0 4.5 5.5 -0.5" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M1.6 1.4 q1.6 4.6 4.6 2 q-0.4 -2.6 -1.8 -3.6Z" fill="#FF8FA8" stroke="${INK}" stroke-width="1.3"/></g>
        <g class="bb-mouth" data-m="kiss" opacity="0"><path d="M-1.5 -3.5 Q3.5 -3.5 1.2 -0.5 Q4.2 2.6 -1.5 3.6" fill="none" stroke="${INK}" stroke-width="2.4"/></g>
        <path class="bb-mouth" data-m="cat" d="M-6 0 Q-3 4 0 0.6 Q3 4 6 0" fill="none" stroke="${INK}" stroke-width="2.5" opacity="0"/>
      </g>
        <g class="bb-glasses" opacity="0" fill="none" stroke="${INK}" stroke-width="2.6">
          <circle cx="${G.eyes[0].x}" cy="${G.eyes[0].y}" r="17" fill="rgba(255,255,255,.18)"/><circle cx="${G.eyes[1].x}" cy="${G.eyes[1].y}" r="17" fill="rgba(255,255,255,.18)"/>
          <path d="M89 99 Q92 95.5 94.5 99"/><path d="M55.5 99 L46 95 M128 99 L137 95"/>
          <path d="M62 92 q4 -4 9 -4 M100 92 q4 -4 9 -4" stroke="#fff" stroke-width="2" opacity=".8"/>
        </g>
      </g></g>
      ${opts.bow ? `<g class="bb-bow" transform="translate(64 60) rotate(-18)">
        <path d="M0 0 C -10 -12, -22 -4, -16 6 C -12 12, -4 6, 0 0Z M0 0 C 10 -12, 22 -4, 16 6 C 12 12, 4 6, 0 0Z" fill="#FF8FB4" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <circle r="4.6" fill="#FF6F9C" stroke="${INK}" stroke-width="2.2"/></g>` : ""}
      <g class="bb-phones" opacity="0">
        <path d="M44 100 C 40 50, 144 50, 140 100" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
        <path d="M44 100 C 40 50, 144 50, 140 100" fill="none" stroke="#FF8FB4" stroke-width="4.6" stroke-linecap="round"/>
        <rect x="34" y="88" width="16" height="25" rx="7" fill="#FFB3CB" stroke="${INK}" stroke-width="2.6"/>
        <rect x="134" y="88" width="16" height="25" rx="7" fill="#FFB3CB" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="38.5" cy="95" rx="2" ry="4.5" fill="#fff" opacity=".7"/><ellipse cx="138.5" cy="95" rx="2" ry="4.5" fill="#fff" opacity=".7"/>
      </g>
      <g class="bb-sweat" opacity="0"><path d="M134 62 C 128 72, 126 76, 126 79 A 7 7 0 0 0 140 79 C 140 76, 138 72, 134 62Z" fill="#BDEBFF" stroke="${INK}" stroke-width="1.8"/><ellipse cx="131.5" cy="77" rx="1.6" ry="2.4" fill="#fff"/></g>
      <g class="bb-cap" opacity="0">
        <path d="M60 60 C 62 32, 92 16, 122 22 C 142 26, 156 44, 158 64 C 146 52, 132 46, 120 48 C 102 42, 78 46, 60 60Z" fill="#CBB8FF" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M84 30 C 96 26, 112 26, 124 32 M74 42 C 90 34, 112 34, 134 40" fill="none" stroke="#F1EAFF" stroke-width="3" stroke-linecap="round"/>
        <path d="M56 64 Q 92 40 128 56 L 126 65 Q 92 50 58 73Z" fill="${CREAM}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="158" cy="66" r="7" fill="${CREAM}" stroke="${INK}" stroke-width="2.6"/>
      </g>
    </g>

    <g class="bb-props-top"></g>

    <!-- floating extras (z's, hearts, dizzy stars) -->
    <g class="bb-fx">
      <g class="bb-zzz" opacity="0" fill="${INK}" font-family="ui-rounded, 'SF Pro Rounded', system-ui" font-weight="800">
        <text class="bb-z" x="0" y="0" font-size="13">z</text><text class="bb-z" x="0" y="0" font-size="10">z</text><text class="bb-z" x="0" y="0" font-size="8">z</text>
      </g>
      <g class="bb-hearts" opacity="0">
        <g class="bb-fxheart">${heart(1)}</g><g class="bb-fxheart">${heart(0.8)}</g><g class="bb-fxheart">${heart(0.65)}</g>
      </g>
      <g class="bb-bang" opacity="0" transform="translate(146 30)">
        <path d="M0 -15 L4 -5 L14 -6 L7 2 L11 12 L0 6 L-11 12 L-7 2 L-14 -6 L-4 -5Z" fill="#FFE08A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M0 -6 V2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="6.5" r="1.7" fill="${INK}"/>
      </g>
      <g class="bb-cloud" opacity="0">
        <path d="M66 24 q-11 0 -11 -9 q0 -9 11 -9 q2 -10 14 -10 q9 -7 18 1 q13 -2 15 9 q10 1 10 10 q0 8 -11 8Z" fill="#9A90A8" stroke="#5E5470" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M74 30 l-2 6 M88 30 l-2 6 M102 30 l-2 6" stroke="#7FB7E6" stroke-width="2.4" stroke-linecap="round"/>
        <g transform="translate(140 48)" stroke="#E5485F" stroke-width="2.6" stroke-linecap="round" fill="none">
          <path d="M-6 -2 q4 0 4 -4 M2 -6 q0 4 4 4 M6 2 q-4 0 -4 4 M-2 6 q0 -4 -4 -4"/>
        </g>
      </g>
      <g class="bb-stars" opacity="0">
        <g class="bb-star">${star(1)}</g><g class="bb-star">${star(0.85)}</g><g class="bb-star">${star(0.95)}</g>
      </g>
    </g>
  </g>
</svg>`;
  }

  /* Expression targets. Every number is eased by the engine, so switching faces is smooth.
     lidTop/lidBottom: 0 = open, 1 = fully covering the eye.
     antSpread: + droops outward/down, − perks up/in. antCurl: tip bend. */
  const EXPRESSIONS = {
    normal:       { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "smile", cheeks: 0.32, blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 0,   antCurl: 0,   hover: 1,   wing: 1,    z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    happy_squint: { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 1, eyeScale: 1,    pupil: 1,    mouth: "open",  cheeks: 0.5,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -10, antCurl: -8,  hover: 1.6, wing: 1.5,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    sleepy:       { lidTop: 0.5,  lidBottom: 0.14, lidTilt: 8,  squint: 0, eyeScale: 1,    pupil: 0.95, mouth: "o",     cheeks: 0.3,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 32,  antCurl: 28,  hover: 0.5, wing: 0.45, z: 1, hearts: 0, stars: 0, extraShine: 0, gaze: [0, 0.35] },
    sad_puppy:    { lidTop: 0.27, lidBottom: 0,    lidTilt: 15, squint: 0, eyeScale: 1.07, pupil: 1.3,  mouth: "sad",   cheeks: 0.32, blush: 0, brows: 1, tears: 1, spiral: 0, antSpread: 46,  antCurl: 32,  hover: 0.6, wing: 0.6,  z: 0, hearts: 0, stars: 0, extraShine: 1, gaze: null },
    dizzy:        { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "wavy",  cheeks: 0.32, blush: 0, brows: 0, tears: 0, spiral: 1, antSpread: 6,   antCurl: 0,   hover: 1.2, wing: 1.2,  z: 0, hearts: 0, stars: 1, extraShine: 0, gaze: null },
    blush:        { lidTop: 0.05, lidBottom: 0.4,  lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1.1,  mouth: "cat",   cheeks: 1,    blush: 1, brows: 0, tears: 0, spiral: 0, antSpread: -16, antCurl: -32, hover: 0.9, wing: 1.25, z: 0, hearts: 1, stars: 0, extraShine: 1, gaze: [-0.55, 0.6] },
    asleep:       { lidTop: 1,    lidBottom: 0,    lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "smile", cheeks: 0.3,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 30,  antCurl: 30,  hover: 0,   wing: 0,    z: 1, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    hug:          { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 1, eyeScale: 1,    pupil: 1,    mouth: "cat",   cheeks: 1,    blush: 1, brows: 0, tears: 0, spiral: 0, antSpread: -16, antCurl: -34, hover: 0.5, wing: 0.7,  z: 0, hearts: 1, stars: 0, extraShine: 0, gaze: null },
    sulk:         { lidTop: 0.4,  lidBottom: 0.12, lidTilt: -12, squint: 0, eyeScale: 1,   pupil: 0.95, mouth: "sad",   cheeks: 0.75, blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 36,  antCurl: 30,  hover: 0.4, wing: 0.35, z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    peek:         { lidTop: 0.05, lidBottom: 0,    lidTilt: 6,  squint: 0, eyeScale: 1.1,  pupil: 1.25, mouth: "o",     cheeks: 0.4,  blush: 0, brows: 1, tears: 0, spiral: 0, antSpread: 18,  antCurl: 10,  hover: 0.6, wing: 0.6,  z: 0, hearts: 0, stars: 0, extraShine: 1, gaze: [-0.6, 0.1] },
    focus:        { lidTop: 0.18, lidBottom: 0.08, lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "tongue", cheeks: 0.4, blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -4,  antCurl: -10, hover: 0.5, wing: 0.6,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [-0.45, 0.75] },
    effort:       { lidTop: 0.3,  lidBottom: 0.1,  lidTilt: -14, squint: 0, eyeScale: 1,   pupil: 0.95, mouth: "grit",   cheeks: 0.75, blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -8,  antCurl: -16, hover: 0.5, wing: 0.8,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [0, 0] },
    vibe:         { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 1, eyeScale: 1,    pupil: 1,    mouth: "smile",  cheeks: 0.5,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -6,  antCurl: -6,  hover: 0.7, wing: 0.9,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    sipping:      { lidTop: 0.1,  lidBottom: 0.3,  lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1.05, mouth: "sip",    cheeks: 0.7,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 4,   antCurl: 0,   hover: 0.6, wing: 0.7,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [0, 0.2] },
    tidy:         { lidTop: 0.12, lidBottom: 0.05, lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "smile",  cheeks: 0.4,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 0,   antCurl: 0,   hover: 0.6, wing: 0.7,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [-0.6, 0.7] },
    excited:      { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 0, eyeScale: 1.1,  pupil: 1.25, mouth: "open",   cheeks: 0.5,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -16, antCurl: -10, hover: 1.4, wing: 1.6,  z: 0, hearts: 0, stars: 0, extraShine: 1, gaze: null },
    reading:      { lidTop: 0.16, lidBottom: 0.06, lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "smile",  cheeks: 0.35, blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: 0,   antCurl: -4,  hover: 0.4, wing: 0.5,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: null },
    blow:         { lidTop: 0.1,  lidBottom: 0.2,  lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "o",      cheeks: 0.8,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -4,  antCurl: 0,   hover: 0.6, wing: 0.8,  z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [0.5, -0.3] },
    kiss:         { lidTop: 0,    lidBottom: 0,    lidTilt: 0,  squint: 1, eyeScale: 1,    pupil: 1,    mouth: "kiss",   cheeks: 1,    blush: 1, brows: 0, tears: 0, spiral: 0, antSpread: -14, antCurl: -28, hover: 0.8, wing: 1,    z: 0, hearts: 1, stars: 0, extraShine: 0, gaze: null },
    hopeful:      { lidTop: 0,    lidBottom: 0,    lidTilt: 6,  squint: 0, eyeScale: 1.08, pupil: 1.2,  mouth: "o",      cheeks: 0.4,  blush: 0, brows: 0, tears: 0, spiral: 0, antSpread: -8,  antCurl: -6,  hover: 0.7, wing: 0.8,  z: 0, hearts: 0, stars: 0, extraShine: 1, gaze: [-0.9, 0] },
    whisper:      { lidTop: 0.1,  lidBottom: 0.25, lidTilt: 0,  squint: 0, eyeScale: 1,    pupil: 1,    mouth: "o",      cheeks: 0.7,  blush: 0.3, brows: 0, tears: 0, spiral: 0, antSpread: -10, antCurl: -16, hover: 0.5, wing: 0.6, z: 0, hearts: 0, stars: 0, extraShine: 0, gaze: [-0.95, 0.15] },
  };
  const ALIASES = { happy: "happy_squint", sad: "sad_puppy", sleep: "sleepy" };

  window.BumbleArt = { build, G, EXPRESSIONS, ALIASES, INK, GOLD, CREAM, WING };
})();
