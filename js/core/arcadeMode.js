/* HYPERFOCUS ARCADE just-play mode helpers.
 * Inside the arcade (window.HFZArcade.isArcade === true) SUPERPOWER ARCADE is
 * played for fun only: no signal profile, no forks, no Lost Score, no sharing,
 * and nothing about the run is written to localStorage or sent anywhere. */
(function (root) {
  function isJustPlay(win) {
    return !!(win && win.HFZArcade && win.HFZArcade.isArcade === true);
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
  const api = { isJustPlay, memoryStorage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ArcadeMode = api;
})(typeof window !== 'undefined' ? window : null);
