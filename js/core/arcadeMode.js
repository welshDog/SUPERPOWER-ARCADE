/* HYPERFOCUS ARCADE just-play mode helpers.
 * Inside the arcade (window.HFZArcade.isArcade === true) SUPERPOWER ARCADE is
 * played for fun only: no signal profile, no forks, no Lost Score, no sharing,
 * and nothing about the run is written to localStorage or sent anywhere. */
(function (root) {
  // The arcade build also sets SPA_ARCADE_BUILD (in its js/config.js), so just-play
  // holds even if /arcade-bridge.js failed to load on a flaky connection.
  function isJustPlay(win) {
    if (!win) return false;
    return win.SPA_ARCADE_BUILD === true || !!(win.HFZArcade && win.HFZArcade.isArcade === true);
  }
  /** Storage-shaped object that lives only in memory for this page. */
  function memoryStorage() {
    const m = new Map();
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => { m.set(k, String(v)); },
      removeItem: (k) => { m.delete(k); }
    };
  }
  /** localStorage if usable, else memory (blocked storage throws or is null in some in-app browsers). */
  function safeStorage(win) {
    try {
      const ls = win && win.localStorage;
      if (ls) { ls.getItem('spa_probe'); return ls; }
    } catch (e) { /* blocked */ }
    return memoryStorage();
  }
  /** The lobby's Calm motion setting wins; otherwise the OS setting. */
  function prefersReducedMotion(win) {
    try {
      if (win && win.HFZArcade && typeof win.HFZArcade.prefersReducedMotion === 'function') return !!win.HFZArcade.prefersReducedMotion();
      return !!(win && win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }
  function arcadeSoundOff(win) {
    try { return !!(win && win.HFZArcade && win.HFZArcade.getSettings().sound === false); } catch (e) { return false; }
  }
  const api = { isJustPlay, memoryStorage, safeStorage, prefersReducedMotion, arcadeSoundOff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ArcadeMode = api;
})(typeof window !== 'undefined' ? window : null);
