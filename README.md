# Wanderer's Log

An offline text RPG (colony management and dungeon crawl), built as a PWA in vanilla JS.

**Play:** https://scoptimusprimeathin.github.io/Wanderers-Log/

On iPhone, open that link in Safari, tap Share, then "Add to Home Screen". After the first load it works offline.

## Layout

- The game sits at the repo root (`index.html`, `sw.js`, `data/`, `systems/`, `ui/`), so GitHub Pages serves it as is.
- `DESIGN.md` (engine build log) and `CLASS-LOG.md` stay at the root, as they ship in the build.
- `docs/` holds the design and writing docs: STATE-OF-THE-GAME, NPC-GUIDE, NPC-REWORK, PROJECTS-SPEC, COMBAT-REDESIGN, writing rounds, and `plans/`.
- NPC writing lives in `data/npcs-*.js` (Marie, Tom, Mira, Wren, Bram).

## Updating

Bump `CACHE_NAME` in `sw.js` on every build, or players keep the old cached copy.
