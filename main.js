// ===========================================================
// MAIN (main.js) — the game's actual "on" switch
// ===========================================================
// Everything before this file just DEFINES things: data,
// engine functions, systems. Nothing actually happens on
// screen until this file runs — it's loaded LAST in
// index.html specifically so every system has already had a
// chance to set its defaults and register its hooks first.
// ===========================================================

loadFromLocalStorage();

// Class levels and live classes (systems/classchange.js). Needs the
// loaded save, so it runs here rather than when the file loads.
setupClassLevels(state);

// Overlay anything authored in the in-game editor onto the base
// data. Must run AFTER the save loads (that's where it lives)
// and BEFORE the first render.
applyCustomContent(state); // pull in any existing save (does nothing if there isn't one)
render();                // draw the very first screen

// Register the service worker (sw.js) so the game can run with
// no internet connection once it's been opened at least once.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js");
  });
}
