/* Bumble Bee 🐝 stickers: hand-drawn doodle stickers with Arabic words, drawn as SVG (to show) or PNG (to save/share). */
(function () {
  "use strict";
  const INK = "#2b2b2b";
  const FONT_NAME = "Baloo Bhaijaan 2";
  const FONT = `"${FONT_NAME}", "Geeza Pro", "Noto Naskh Arabic", system-ui, sans-serif`;
  const f = (n) => Math.round(n * 10) / 10;

  // ---- little doodles (all plain SVG path strings, so canvas Path2D can draw them too) ----
  const heart = (x, y, s = 1) =>
    `M${f(x)} ${f(y + 7 * s)} C${f(x - 9 * s)} ${f(y + 1 * s)} ${f(x - 10 * s)} ${f(y - 6 * s)} ${f(x - 5 * s)} ${f(y - 8 * s)} ` +
    `C${f(x - 2 * s)} ${f(y - 9 * s)} ${f(x)} ${f(y - 7 * s)} ${f(x)} ${f(y - 5 * s)} C${f(x)} ${f(y - 7 * s)} ${f(x + 2 * s)} ${f(y - 9 * s)} ${f(x + 5 * s)} ${f(y - 8 * s)} ` +
    `C${f(x + 10 * s)} ${f(y - 6 * s)} ${f(x + 9 * s)} ${f(y + 1 * s)} ${f(x)} ${f(y + 7 * s)} Z`;
  const sparkle = (x, y, r = 5) => `M${x} ${y - r} L${x} ${y + r} M${x - r} ${y} L${x + r} ${y}`;
  const swirl = (x, y) => `M${x} ${y} c3 -4 8 0 4 4 c-4 4 -9 -1 -5 -5`;
  const circle = (cx, cy, r) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const ellipse = (cx, cy, rx, ry) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;
  const rrect = (x, y, w, h, r) =>
    `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} ` +
    `H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  function starPath(cx, cy, R, r) {
    let d = "";
    for (let i = 0; i < 10; i++) {
      const a = ((-90 + i * 36) * Math.PI) / 180, rad = i % 2 ? r : R;
      d += `${i ? "L" : "M"}${f(cx + rad * Math.cos(a))} ${f(cy + rad * Math.sin(a))} `;
    }
    return d + "Z";
  }
  const hexagon = "M100 10 L180 55 L180 145 L100 190 L20 145 L20 55 Z";
  function spikes(cx, cy, R, r, n) {
    let d = "";
    for (let i = 0; i < n * 2; i++) {
      const a = ((-90 + (i * 180) / n) * Math.PI) / 180, rad = i % 2 ? r : R;
      d += `${i ? "L" : "M"}${f(cx + rad * Math.cos(a))} ${f(cy + rad * Math.sin(a))} `;
    }
    return d + "Z";
  }
  const petals = (cx, cy, dist, r, n, rot = 30) => Array.from({ length: n }, (_, i) => {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    return circle(f(cx + dist * Math.cos(a)), f(cy + dist * Math.sin(a)), r);
  });
  const lineDoodle = (d, color, w) => ({ d, stroke: color, w });

  // element = { d, fill?, stroke?, w? }; "body" paths also get the white sticker border
  const doodle = (d, color = INK, w = 2) => ({ d, stroke: color, w });
  const dot = (cx, cy, r, color = INK) => ({ d: circle(cx, cy, r), fill: color });

  const SHAPES = {
    star: {
      label: "Gold star", body: [starPath(100, 106, 92, 49)], fill: "#f2c94c", lines: [104, 132], maxW: 104,
      doodles: [{ d: heart(44, 94, 0.9), fill: "#ef6f6f", stroke: INK, w: 1.5 }, doodle(swirl(148, 90), "#7b5cd6", 2.2), doodle(sparkle(100, 52, 6), INK, 2)],
    },
    heart: {
      label: "Heart", body: ["M100 182 C38 140 14 88 52 60 C76 44 94 54 100 72 C106 54 124 44 148 60 C186 88 162 140 100 182 Z"], fill: "#ff9ec0",
      lines: [108, 134], maxW: 118,
      doodles: [doodle(sparkle(56, 80, 6)), doodle(swirl(138, 72), "#7b5cd6", 2.2), doodle("M84 158 q8 -6 16 0 q8 6 16 0", INK, 2)],
    },
    drop: {
      label: "Water drop", body: ["M100 10 C120 48 166 78 166 124 C166 164 136 192 100 192 C64 192 34 164 34 124 C34 78 80 48 100 10 Z"], fill: "#8fd0ff",
      lines: [128, 154], maxW: 112,
      doodles: [doodle("M66 92 q-8 14 -3 28", "#ffffff", 5), { d: heart(140, 96, 0.85), fill: "#ff9ec0", stroke: INK, w: 1.5 }, doodle("M88 175 q12 8 24 0", INK, 2.2)],
    },
    badge: {
      label: "Moon badge", body: [circle(100, 100, 86)], fill: "#cbb8ff", lines: [110, 136], maxW: 132,
      doodles: [{ d: "M58 30 a19 19 0 1 0 19 25 a15 15 0 1 1 -19 -25 Z", fill: "#f2c94c", stroke: INK, w: 1.5 },
        doodle(sparkle(142, 50, 6)), doodle(sparkle(52, 154, 4)), { d: heart(146, 156, 0.85), fill: "#ef6f6f", stroke: INK, w: 1.5 }],
    },
    crown: {
      label: "Crown", body: [rrect(14, 62, 172, 120, 30), "M60 72 L52 28 L80 50 L100 18 L120 50 L148 28 L140 72 Z"], fill: "#ffc7a6",
      fills: ["#ffc7a6", "#f2c94c"], lines: [122, 150], maxW: 140,
      doodles: [dot(100, 44, 5, "#ef6f6f"), dot(70, 56, 3.5, "#8fd0ff"), dot(130, 56, 3.5, "#8fd0ff"), doodle(sparkle(34, 90, 5)),
        { d: heart(166, 160, 0.8), fill: "#ff9ec0", stroke: INK, w: 1.5 }, doodle(swirl(28, 160), "#7b5cd6", 2)],
    },
    bee: {
      label: "Honey bee", body: [hexagon], fill: "#ffd84d", lines: [116, 142], maxW: 136,
      doodles: [{ d: ellipse(90, 36, 9, 13), fill: "#ffffff", stroke: INK, w: 1.5 }, { d: ellipse(110, 36, 9, 13), fill: "#ffffff", stroke: INK, w: 1.5 },
        { d: ellipse(100, 56, 18, 13), fill: "#ffc21f", stroke: INK, w: 1.8 }, doodle("M96 44 v24 M106 45 v22", INK, 3),
        dot(86, 54, 2), doodle("M70 52 l-12 -3 M70 60 l-12 2", INK, 1.8), { d: heart(48, 152, 0.85), fill: "#ef6f6f", stroke: INK, w: 1.5 }, doodle(sparkle(152, 152, 5))],
    },
    // ── new shapes (challenge stickers) ──
    flower: {
      label: "Flower", body: [...petals(100, 100, 58, 40, 6), circle(100, 100, 58)],
      fills: ["#ff9ec0", "#ffb3cb", "#ff9ec0", "#ffb3cb", "#ff9ec0", "#ffb3cb", "#ffe08a"], lines: [96, 124], maxW: 100,
      doodles: [doodle(sparkle(30, 30, 6)), { d: heart(172, 176, 0.8), fill: "#ef6f6f", stroke: INK, w: 1.5 }],
    },
    moon: {
      label: "Moon", body: ["M110.3 14.6 A90 90 0 1 0 189.7 111.6 A66 66 0 0 1 110.3 14.6 Z"], fill: "#f2c94c", lines: [112, 138], maxW: 98, tx: 82,
      doodles: [doodle(sparkle(160, 40, 7), "#7b5cd6", 2.2), doodle(sparkle(186, 72, 4), "#7b5cd6", 2), dot(150, 168, 3, "#cbb8ff"), dot(40, 46, 2.5, "#cbb8ff")],
    },
    sun: {
      label: "Sun", body: [spikes(100, 100, 98, 76, 12), circle(100, 100, 72)], fills: ["#ffb347", "#ffe08a"], lines: [114, 140], maxW: 112,
      doodles: [dot(82, 76, 4.5), dot(118, 76, 4.5), { d: ellipse(70, 90, 8, 4.5), fill: "#ff9ec0" }, { d: ellipse(130, 90, 8, 4.5), fill: "#ff9ec0" }],
    },
    cloud: {
      label: "Cloud", body: ["M46 168 C16 168 8 128 34 116 C26 80 62 60 88 78 C98 42 150 42 158 82 C188 82 198 118 178 136 C194 160 172 172 156 168 Z"],
      fill: "#eaf6ff", lines: [124, 150], maxW: 124,
      doodles: [{ d: "M158 186 C152 194 152 198 158 199 C164 198 164 194 158 186 Z", fill: "#8fd0ff", stroke: INK, w: 1.3 }, { d: heart(46, 72, 0.7), fill: "#ff9ec0", stroke: INK, w: 1.4 }],
    },
    bottle: {
      label: "Water bottle", body: [rrect(46, 58, 108, 134, 30), rrect(74, 36, 52, 30, 10), rrect(66, 10, 68, 30, 12)],
      fills: ["#cdeeff", "#e8f6ff", "#ff9ec0"], lines: [138, 164], maxW: 94,
      doodles: [lineDoodle("M52 104 q12 -8 24 0 t24 0 t24 0 t24 0", "#5bb6ea", 2.6), dot(66, 120, 3.5, "#ffffff"), dot(140, 176, 3, "#ffffff"), lineDoodle("M60 74 v18", "#ffffff", 5)],
    },
    cupcake: {
      label: "Cupcake", body: ["M40 110 L160 110 L146 190 L54 190 Z", "M30 118 C12 106 22 78 46 82 C44 52 78 40 96 56 C110 28 154 40 150 70 C178 70 188 102 168 118 C148 130 52 130 30 118 Z", circle(112, 34, 12)],
      fills: ["#ff9ec0", "#fff1d6", "#ef4f6a"], lines: [150, 176], maxW: 92,
      doodles: [lineDoodle("M72 128 L76 188 M100 128 V188 M128 128 L124 188", "#ffd3e1", 2.2), lineDoodle("M60 92 l6 -4 M84 74 l7 2 M124 88 l5 5 M146 98 l7 -2 M104 98 l-6 4", "#7b5cd6", 3), lineDoodle("M112 22 q4 -10 12 -12", INK, 2)],
    },
    butterfly: {
      label: "Butterfly", body: ["M100 100 C70 36 12 30 16 78 C18 112 60 118 100 106 Z", "M100 100 C130 36 188 30 184 78 C182 112 140 118 100 106 Z",
        "M100 106 C64 110 30 134 44 164 C58 194 96 162 100 114 Z", "M100 106 C136 110 170 134 156 164 C142 194 104 162 100 114 Z", rrect(28, 86, 144, 58, 26)],
      fills: ["#cbb8ff", "#cbb8ff", "#ffb3cb", "#ffb3cb", "#fff6dc"], lines: [110, 134], maxW: 128,
      doodles: [lineDoodle("M96 62 q-6 -20 -16 -26 M104 62 q6 -20 16 -26", INK, 2), dot(80, 36, 3.5), dot(120, 36, 3.5), dot(40, 70, 6, "#fff"), dot(160, 70, 6, "#fff"), dot(64, 158, 5, "#fff"), dot(136, 158, 5, "#fff")],
    },
    medal: {
      label: "Medal", body: ["M74 134 L54 196 L78 186 L92 199 L104 148 Z", "M126 134 L146 196 L122 186 L108 199 L96 148 Z", spikes(100, 88, 84, 72, 20), circle(100, 88, 60)],
      fills: ["#8fd0ff", "#ff9ec0", "#f2c94c", "#fff6dc"], lines: [86, 112], maxW: 104,
      doodles: [doodle(sparkle(100, 46, 5)), { d: heart(100, 132, 0.7), fill: "#ef6f6f", stroke: INK, w: 1.3 }],
    },
    trophy: {
      label: "Trophy", body: ["M42 20 H158 V62 C158 114 128 136 100 136 C72 136 42 114 42 62 Z", rrect(88, 132, 24, 28, 4), rrect(56, 156, 88, 36, 10)],
      fills: ["#f6c745", "#e5a12a", "#b9781a"], lines: [62, 90], maxW: 104,
      doodles: [lineDoodle("M44 34 C10 34 12 90 52 94", INK, 11), lineDoodle("M44 34 C10 34 12 90 52 94", "#f6c745", 6), lineDoodle("M156 34 C190 34 188 90 148 94", INK, 11),
        lineDoodle("M156 34 C190 34 188 90 148 94", "#f6c745", 6), lineDoodle("M56 32 v30", "#fff3c4", 5), doodle(sparkle(100, 176, 5), "#fff3c4", 2.4)],
    },
    gem: {
      label: "Gem", body: ["M48 28 H152 L192 78 L100 192 L8 78 Z"], fill: "#9fe4ff", lines: [64, 112], maxW: 116,
      doodles: [lineDoodle("M8 78 H192", "#ffffff", 2.4), lineDoodle("M70 82 L100 186 L130 82", "#d7f4ff", 2.4), lineDoodle("M60 40 l-8 12", "#ffffff", 4), doodle(sparkle(176, 30, 6))],
    },
    rainbow: {
      label: "Rainbow", body: [rrect(10, 30, 180, 156, 46)], fill: "#f4fbff", lines: [146, 172], maxW: 146,
      doodles: [lineDoodle("M40 118 A60 60 0 0 1 160 118", "#ff8a8a", 9), lineDoodle("M51 118 A49 49 0 0 1 149 118", "#ffc06b", 9), lineDoodle("M62 118 A38 38 0 0 1 138 118", "#ffe066", 9),
        lineDoodle("M73 118 A27 27 0 0 1 127 118", "#8ad29a", 9), { d: ellipse(42, 120, 18, 10), fill: "#ffffff", stroke: INK, w: 1.6 }, { d: ellipse(158, 120, 18, 10), fill: "#ffffff", stroke: INK, w: 1.6 }],
    },
    lantern: {
      label: "Lantern", body: ["M68 34 H132 L120 14 H80 Z", "M56 40 H144 L166 98 L144 162 H56 L34 98 Z", "M64 162 H136 L124 188 H76 Z"],
      fills: ["#e9967a", "#ffd27a", "#e9967a"], lines: [96, 124], maxW: 112,
      doodles: [lineDoodle("M100 14 V4", INK, 2.4), { d: circle(100, 3, 4), fill: "none", stroke: INK, w: 2 }, lineDoodle("M56 40 L34 98 L56 162 M144 40 L166 98 L144 162", "#fff1c4", 2), doodle(sparkle(150, 186, 5), "#7b5cd6", 2)],
    },
    letter: {
      label: "Love letter", body: [rrect(10, 30, 180, 150, 18)], fill: "#fff3f7", lines: [138, 164], maxW: 142,
      doodles: [lineDoodle("M16 40 L100 100 L184 40", INK, 2.2), { d: heart(100, 102, 1.5), fill: "#ef6f6f", stroke: INK, w: 1.6 }],
    },
    strawberry: {
      label: "Strawberry", body: ["M100 194 C36 158 20 102 44 72 C60 50 88 54 100 64 C112 54 140 50 156 72 C180 102 164 158 100 194 Z", spikes(100, 54, 40, 15, 6)],
      fills: ["#ff7b8a", "#7cc77f"], lines: [116, 142], maxW: 118,
      doodles: [lineDoodle("M100 22 q2 -10 10 -14", INK, 2.4), ...[[56, 96], [148, 100], [66, 156], [134, 160], [100, 176], [46, 124], [156, 128]].map(([x, y]) => ({ d: ellipse(x, y, 2.6, 4), fill: "#ffe08a" }))],
    },
    honeypot: {
      label: "Honey pot", body: ["M44 78 C18 104 26 176 100 186 C174 176 182 104 156 78 Z", rrect(38, 60, 124, 26, 13), "M50 64 C58 30 142 30 150 64 Z"],
      fills: ["#f6b93b", "#e5a12a", "#ffb3cb"], lines: [128, 154], maxW: 116,
      doodles: [lineDoodle("M52 62 Q100 74 148 62", INK, 2), { d: "M62 86 C62 104 74 104 74 92 C76 112 90 112 90 96 V86 Z", fill: "#e5a12a", stroke: INK, w: 1.4 }, dot(80, 44, 2.6, "#fff"), dot(118, 40, 2.6, "#fff"), { d: heart(156, 172, 0.8), fill: "#ef6f6f", stroke: INK, w: 1.4 }],
    },
    bunny: {
      label: "Bunny", body: ["M62 86 C46 42 56 6 74 8 C94 10 94 52 88 86 Z", "M138 86 C154 42 144 6 126 8 C106 10 106 52 112 86 Z", circle(100, 124, 74)],
      fills: ["#fff7f2", "#fff7f2", "#fff7f2"], lines: [138, 164], maxW: 112,
      doodles: [{ d: "M68 74 C62 46 66 24 74 22 C82 24 82 50 80 74 Z", fill: "#ffc3d6" }, { d: "M132 74 C138 46 134 24 126 22 C118 24 118 50 120 74 Z", fill: "#ffc3d6" },
        dot(80, 94, 4.5), dot(120, 94, 4.5), { d: "M95 104 H105 L100 110 Z", fill: "#ff8fa8", stroke: INK, w: 1.2 }, lineDoodle("M100 110 v4 M100 114 q-6 5 -10 0 M100 114 q6 5 10 0", INK, 1.8),
        { d: ellipse(70, 108, 8, 4.5), fill: "#ffc3d6" }, { d: ellipse(130, 108, 8, 4.5), fill: "#ffc3d6" }],
    },
    potato: {
      label: "Potato", body: ["M40 92 C30 54 74 30 108 38 C150 44 178 72 170 112 C164 156 130 188 88 182 C48 176 44 142 40 122 C38 110 42 100 40 92 Z"],
      fill: "#e8c08a", lines: [126, 152], maxW: 112,
      doodles: [dot(84, 78, 4.5), dot(118, 78, 4.5), lineDoodle("M93 90 q8 7 16 0", INK, 2.2), { d: ellipse(70, 92, 8, 4.5), fill: "#ff9ec0" }, { d: ellipse(132, 92, 8, 4.5), fill: "#ff9ec0" },
        ...[[58, 62, 4], [150, 74, 3.4], [154, 150, 4], [62, 164, 3.2], [104, 172, 2.8]].map(([x, y, r]) => ({ d: ellipse(x, y, r, r * 0.7), fill: "#c9955b" }))],
    },
    duck: {
      label: "Duckling", body: [ellipse(110, 130, 76, 52), circle(70, 72, 38), "M34 70 C18 68 14 84 32 88 C40 89 42 76 34 70 Z"],
      fills: ["#ffd84d", "#ffd84d", "#ffa94d"], lines: [132, 156], maxW: 112, tx: 116,
      doodles: [dot(64, 62, 4.6), dot(65.5, 60.5, 1.4, "#fff"), { d: ellipse(80, 82, 7, 4), fill: "#ff9ec0" }, lineDoodle("M156 104 q14 -12 24 -2", INK, 2),
        lineDoodle("M18 190 q15 -10 30 0 t30 0 t30 0 t30 0 t30 0 t30 0", "#5bb6ea", 3)],
    },
    chick: {
      label: "Chick", body: [circle(100, 112, 84)], fill: "#ffe066", lines: [128, 154], maxW: 122,
      doodles: [lineDoodle("M94 30 q4 -16 8 -2 q6 -14 10 2", INK, 2.2), dot(80, 70, 5), dot(120, 70, 5), dot(81.5, 68.5, 1.5, "#fff"), dot(121.5, 68.5, 1.5, "#fff"),
        { d: "M92 82 L108 82 L100 94 Z", fill: "#ffa94d", stroke: INK, w: 1.5 }, { d: ellipse(64, 86, 9, 5), fill: "#ff9ec0" }, { d: ellipse(136, 86, 9, 5), fill: "#ff9ec0" },
        lineDoodle("M20 110 q-10 18 8 30 M180 110 q10 18 -8 30", INK, 2.2), lineDoodle("M80 196 l-7 6 M80 196 v8 M80 196 l7 6 M120 196 l-7 6 M120 196 v8 M120 196 l7 6", "#ffa94d", 3)],
    },

  };

  function fontSize(text, base, maxW) {
    const est = Math.max(1, [...text].length) * 0.5; // ~0.5em per Arabic letter in this font
    return Math.round(Math.max(13, Math.min(base, maxW / est)));
  }
  const escXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /** SVG markup for a sticker { shape, line1, line2 } */
  function svg(st, cls = "") {
    const sh = SHAPES[st.shape] || SHAPES.star;
    const fills = sh.fills || sh.body.map(() => sh.fill);
    let out = `<svg class="${cls}" viewBox="-8 -8 216 216" role="img" aria-label="${escXml(`${st.line1} ${st.line2}`)}"><g stroke-linejoin="round" stroke-linecap="round">`;
    for (const d of sh.body) out += `<path d="${d}" fill="#fff" stroke="#e7def2" stroke-width="20"/>`;
    for (const d of sh.body) out += `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="14"/>`;
    sh.body.forEach((d, i) => { out += `<path d="${d}" fill="${fills[i]}" stroke="${INK}" stroke-width="2.2"/>`; });
    for (const e of sh.doodles) out += `<path d="${e.d}" fill="${e.fill || "none"}" stroke="${e.stroke || "none"}" stroke-width="${e.w || 0}"/>`;
    out += `</g>`;
    [st.line1, st.line2].forEach((t, i) => {
      if (!t) return;
      const fs = fontSize(t, i ? 22 : 28, sh.maxW);
      out += `<text x="${sh.tx || 100}" y="${sh.lines[i]}" text-anchor="middle" font-family='${FONT}' font-weight="700" font-size="${fs}" fill="${INK}">${escXml(t)}</text>`;
    });
    return out + `</svg>`;
  }

  /** PNG (512×512, transparent) for saving / sharing */
  async function png(st, size = 512) {
    try { await document.fonts.load(`700 28px "${FONT_NAME}"`, "شطورة يا هبة"); } catch { /* use fallback font */ }
    const sh = SHAPES[st.shape] || SHAPES.star;
    const fills = sh.fills || sh.body.map(() => sh.fill);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    const k = size / 216;
    ctx.scale(k, k);
    ctx.translate(8, 8);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const stroke = (p, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(p); };
    for (const d of sh.body) { const p = new Path2D(d); ctx.fillStyle = "#fff"; ctx.fill(p); stroke(p, "#e7def2", 20); }
    for (const d of sh.body) stroke(new Path2D(d), "#fff", 14);
    sh.body.forEach((d, i) => { const p = new Path2D(d); ctx.fillStyle = fills[i]; ctx.fill(p); stroke(p, INK, 2.2); });
    for (const e of sh.doodles) {
      const p = new Path2D(e.d);
      if (e.fill) { ctx.fillStyle = e.fill; ctx.fill(p); }
      if (e.stroke && e.w) stroke(p, e.stroke, e.w);
    }
    ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.direction = "rtl";
    [st.line1, st.line2].forEach((t, i) => {
      if (!t) return;
      ctx.font = `700 ${fontSize(t, i ? 22 : 28, sh.maxW)}px ${FONT}`;
      ctx.fillText(t, sh.tx || 100, sh.lines[i]);
    });
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }

  /** Opens the share sheet (Save Image / WhatsApp...) or downloads the PNG */
  async function share(st) {
    const blob = await png(st);
    const file = new File([blob], "bumble-bee-sticker.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return "downloaded";
  }

  // what each earned sticker is for (kinds are "<type>-<date>")
  const KINDS = [
    { type: "water", shape: "drop", label: "Water goal" },
    { type: "meals", shape: "heart", label: "All meals" },
    { type: "prayers", shape: "badge", label: "All 5 prayers" },
    { type: "perfect", shape: "crown", label: "Perfect day" },
    { type: "streak", shape: "star", label: "3-day streak" },
    { type: "week", shape: "bee", label: "7-day streak" },
  ];

  window.BBStickers = { svg, png, share, SHAPES, KINDS };
})();
