// ===========================================================
// SERVICE WORKER (sw.js)
// ===========================================================
// A service worker is a special script that runs SEPARATELY
// from your page — think of it as a tiny background program
// the browser keeps running even when your game isn't open.
// Its whole job here is offline support: it intercepts every
// file request the game makes and serves a saved copy instead
// of going out to the internet.
//
// You don't call any of these functions yourself — the browser
// calls them automatically at specific moments ("install",
// "activate", "fetch"), which is why this file is built almost
// entirely out of addEventListener calls.
// ===========================================================

// Bump this string (v1 -> v2 -> v3...) any time you change
// game.js/index.html/style.css/data files, so the service
// worker knows the old cached copies are outdated.
const CACHE_NAME = "wanderers-log-v119";

// Every file the game needs to run completely offline.
// If you add a new file to the project, add its path here too,
// or the offline version of the game won't be able to find it.
const FILES_TO_CACHE = [
  "./",
  "index.html",
  "style.css",
  "game.js",
  "ui.js",
  "combat.js",
  "manifest.json",
  "data/locations.js",
  "data/places.js",
  "data/art.js",
  "data/exchanges.js",
  "data/npcs-marie.js",
  "data/npcs-tom.js",
  "data/npcs-mira.js",
  "data/npcs-wren.js",
  "data/npcs-bram.js",
  "data/npcs.js",
  "data/monsters.js",
  "data/items.js",
  "data/buildings.js",
  "data/places-buildings.js",
  "data/commissions.js",
  "data/traits.js",
  "data/districts.js",
  "data/classes.js",
  "data/promotions.js",
  "data/skills.js",
  "data/plants.js",
  "data/skilltrees.js",
  "data/playertree.js",
  "data/commander.js",
  "data/elements.js",
  "data/behaviours.js",
  "data/voices.js",
  "data/conversation.js",
  "data/bondtypes.js",
  "data/linkeffects.js",
  "data/recruits.js",
  "data/ordinances.js",
  "data/descent.js",
  "data/dungeons.js",
  "data/recipes.js",
  "data/armorskills.js",
  "data/milestones.js",
  "data/schemas.js",
  "systems/time.js",
  "systems/relationships.js",
  "systems/economy.js",
  "systems/schedules.js",
  "systems/traits.js",
  "systems/buildings.js",
  "systems/districts.js",
  "systems/bonds.js",
  "systems/npcxp.js",
  "systems/equipment.js",
  "systems/elements.js",
  "systems/recruitment.js",
  "systems/ordinances.js",
  "systems/tutorials.js",
  "systems/encounters.js",
  "systems/dungeon.js",
  "systems/discovery.js",
  "systems/minigames.js",
  "systems/crafting.js",
  "systems/production.js",
  "systems/content.js",
  "systems/dayreport.js",
  "systems/availability.js",
  "systems/library.js",
  "systems/classchange.js",
  "systems/milestones.js",
  "systems/profile.js",
  "systems/projects.js",
  "systems/skilltree.js",
  "systems/command.js",
  "systems/ai.js",
  "systems/party.js",
  "systems/backpack.js",
  "systems/commissions.js",
  "systems/heat.js",
  "systems/quartermaster.js",
  "systems/listener.js",
  "systems/botany.js",
  "systems/energy.js",
  "systems/bondtypes.js",
  "systems/links.js",
  "systems/bonusactions.js",
  "systems/behaviour.js",
  "systems/voice.js",
  "systems/conversation.js",
  "systems/barks.js",
  "systems/exchanges.js",
  "systems/npcevents.js",
  "systems/hiring.js",
  "systems/debt.js",
  "systems/dayend.js",
  "ui/screens-colony.js",
  "ui/screens-party.js",
  "ui/screens-combat.js",
  "ui/screens-dungeon.js",
  "ui/screens-menu.js",
  "ui/screens-editor.js",
  "main.js",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

// Fires once, the first time this service worker is registered
// (or whenever CACHE_NAME changes). Downloads and stores every
// file listed above.
self.addEventListener("install", (event) => {
  // `event.waitUntil(...)` tells the browser "don't consider
  // installation finished until this promise resolves" — it
  // makes sure caching actually completes before we move on.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE))
  );
  self.skipWaiting(); // activate this new version immediately instead of waiting for old tabs to close
});

// Fires after install. Deletes any OLD cache versions left over
// from a previous CACHE_NAME, so storage doesn't pile up forever.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      // `.filter(...)` keeps only the cache names that DON'T
      // match our current version, then `.map` deletes each one.
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fires every single time the page tries to load ANY file —
// HTML, JS, images, everything. This is the actual offline
// magic: check the cache first, and only reach out to the
// network if we don't have a cached copy.
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      // `cached || fetch(...)` means: use the cached version if
      // we found one, otherwise fall back to a real network request.
      return cached || fetch(event.request);
    })
  );
});
