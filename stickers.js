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
      out += `<text x="100" y="${sh.lines[i]}" text-anchor="middle" font-family='${FONT}' font-weight="700" font-size="${fs}" fill="${INK}">${escXml(t)}</text>`;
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
      ctx.fillText(t, 100, sh.lines[i]);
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
