/* Bumble 🐝: starts him in Heba's app once the app screen is showing.
   She can tuck him away from Settings (saved on her phone only). */
(() => {
  const KEY = "heba.bumble";
  const SIZE = 82;
  const waiters = [];
  const enabled = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };

  function whenAppVisible(fn) {
    const app = document.getElementById("app");
    if (!app || !app.hidden) return fn();
    const mo = new MutationObserver(() => { if (!app.hidden) { mo.disconnect(); fn(); } });
    mo.observe(app, { attributes: true, attributeFilter: ["hidden"] });
  }
  function mount() {
    if (!window.Bumble || window.Bumble.bee) return;
    try {
      window.Bumble.mount({ size: SIZE });
      waiters.splice(0).forEach((fn) => fn(window.Bumble));
    } catch (e) { console.warn("bumble", e); }
  }
  function start() {
    if (!enabled()) return;
    whenAppVisible(() => setTimeout(mount, 600));
  }
  function setEnabled(on) {
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private mode */ }
    if (!window.Bumble) return;
    if (on) { if (window.Bumble.bee) window.Bumble.show(); else mount(); }
    else window.Bumble.hide();
  }
  document.addEventListener("change", (e) => {
    if (!e.target.matches) return;
    if (e.target.matches("[data-bee-toggle]")) setEnabled(e.target.checked);
    if (e.target.matches("[data-bee-sound]") && window.BumbleSound) { window.BumbleSound.setEnabled(e.target.checked); if (e.target.checked) setTimeout(() => window.BumbleSound.giggle(2), 120); }
  });
  window.BumbleBoot = { enabled, setEnabled, onMount(fn) { if (window.Bumble && window.Bumble.bee) fn(window.Bumble); else waiters.push(fn); } };
  if (document.readyState === "complete") start(); else addEventListener("load", start);
})();
