/* Bumble 🐝: his honeycomb bed. It lives in the empty top-right corner of each page header,
   so it scrolls with the page and never sits on top of anything she needs. */
(() => {
  const INK = "#2C221E", GOLD = "#F6B93B", CREAM = "#FFF8E7";
  const hexes = (() => {
    let d = "";
    const hx = (cx, cy, r) => {
      let p = "";
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; p += `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; }
      return p + "Z";
    };
    for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) d += hx(6 + col * 9 + (row % 2) * 4.5, 30 + row * 7.8, 4.4);
    return d;
  })();
  const bowl = `
    <clipPath id="bbBowlClip"><path d="M4 25 C 4 41, 16 48, 32 48 C 48 48, 60 41, 60 25 C 50 32, 14 32, 4 25Z"/></clipPath>
    <path d="M4 25 C 4 41, 16 48, 32 48 C 48 48, 60 41, 60 25 C 50 32, 14 32, 4 25Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="${hexes}" clip-path="url(#bbBowlClip)" fill="none" stroke="#D99223" stroke-width="1.2"/>
    <path d="M10 33 q6 6 14 7" fill="none" stroke="#FFE3A3" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
  const BACK = `
  <svg viewBox="0 0 64 50" width="100%" height="100%" aria-hidden="true" style="overflow:visible">
    <path class="bbb-moon" d="M56 2 a6.5 6.5 0 1 0 6 9 a5 5 0 1 1 -6 -9z" fill="#FFE08A" stroke="${INK}" stroke-width="1.4"/>
    <ellipse cx="32" cy="25" rx="28" ry="8.5" fill="#E5A12A" stroke="${INK}" stroke-width="2.2"/>
    <ellipse cx="32" cy="26.5" rx="23.5" ry="5.6" fill="#B9781A"/>
    <ellipse cx="16" cy="21.5" rx="9.5" ry="5.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.8"/>
    <path d="M12 20.5 q4 -2 8 0" fill="none" stroke="#E8D7B5" stroke-width="1.3" stroke-linecap="round"/>
    <g class="bbb-blanket">
      <path d="M29 23 q12 -6 25 0 q1 5 -6 6.5 q-10 1.5 -19 -2.5z" fill="#FFB3CB" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="37" cy="24" r="1" fill="#fff"/><circle cx="45" cy="23" r="1" fill="#fff"/><circle cx="41" cy="27" r="1" fill="#fff"/>
    </g>
    ${bowl}
  </svg>`;
  // drawn above him while he sleeps: his blanket + the front of the bowl
  const FRONT = `
  <svg viewBox="0 0 64 50" width="100%" height="100%" aria-hidden="true" style="overflow:visible">
    <path d="M9 27 C 12 17, 50 15, 58 24 C 56 31, 18 34, 9 27Z" fill="#FFB3CB" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M14 24 q20 -6 40 0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    <circle cx="24" cy="25" r="1.2" fill="#fff"/><circle cx="34" cy="22.5" r="1.2" fill="#fff"/><circle cx="44" cy="24" r="1.2" fill="#fff"/><circle cx="30" cy="28" r="1.2" fill="#fff"/><circle cx="48" cy="27.5" r="1.2" fill="#fff"/>
    ${bowl}
  </svg>`;

  const Bed = {
    el: null,
    onTap: null,
    ensure() {
      if (!document.body.classList.contains("bb-on")) return null;
      const header = document.querySelector("#view header.hello");
      if (!header) { this.el = null; return null; }
      let b = header.querySelector(".bb-bed");
      if (!b) {
        b = document.createElement("button");
        b.className = "bb-bed";
        b.type = "button";
        b.setAttribute("aria-label", "Bumble's bed");
        b.innerHTML = BACK;
        b.addEventListener("click", (e) => { e.stopPropagation(); this.onTap && this.onTap(); });
        header.appendChild(b);
        if (this.occupied) b.classList.add("occupied");
      }
      this.el = b;
      return b;
    },
    rect() {
      const b = this.el && this.el.isConnected ? this.el : this.ensure();
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return r.width ? r : null;
    },
    occupied: false,
    setOccupied(on) { this.occupied = on; const b = this.ensure(); if (b) b.classList.toggle("occupied", on); },
    FRONT,
  };
  window.BumbleBed = Bed;
})();
