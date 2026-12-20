// ===========================================================
// GAME ENGINE (game.js)
// ===========================================================
// This is the "glue" file. It doesn't contain any story
// content itself — instead it reads the data files
// (locations, npcs, monsters, items — all loaded before this
// file in index.html) and combat.js, and turns them into
// what's actually on screen.
// ===========================================================


// -----------------------------------------------------------
// 1. GAME STATE
// -----------------------------------------------------------
// One big object holding EVERYTHING about where the player is
// right now. This is also exactly what gets saved to
// localStorage — the whole game's "memory" lives in this one
// variable.
let state = {
  // `mode` is like a signpost telling render() which screen to
  // draw: "explore" (walking around), "dialogue" (talking),
  // "combat" (fighting), or "dead" (game over).
  mode: "explore",
  location: "townHub", // must match a key in data/locations.js
  // No player HP: you are not a combatant. The run ends when
  // the party goes down, not when you do.
  // Note: there's no `gold: 5` here anymore — resources are now
  // owned entirely by systems/economy.js, which sets
  // `state.resources = { gold: 5 }` as its own default, the
  // same way systems/time.js owns `state.day` and
  // systems/relationships.js owns `state.relationships`.
  flags: {},       // a scratchpad object for one-off story flags, e.g. flags.metTom = true
  inventory: [],   // array of item id strings, e.g. ["ironSword"]
  dialogue: null,  // filled in with { npcId, node } while talking to someone
  combat: null,    // filled in with { monsterId, monsterHp } while fighting

  // Tracks the current LEVEL of each building, keyed by the
  // same ids used in data/buildings.js. Starts empty — we treat
  // "not in this object yet" the same as level 0 (see the
  // `|| 0` pattern used throughout renderTownHall below).
  buildings: {},

  // Which npc the therapist screen is currently discussing.
  // null means she is still asking who you want to talk about.
  therapySubject: null,

  // Which npc the skill tree screen is showing.
  skillTreeSubject: null,

  // Transient UI state for the multi-stage screens.
  musterStage: null,       // null | "destination"
  selectedNode: null,       // skill tree node being inspected
  projectPreview: null,     // building project awaiting confirmation
  expeditionActive: false,  // true between departing camp and returning

  // Extra transient UI state for this batch of screens.
  characterSubject: null,   // npc shown in the character sheet
  equipSlotOpen: null,       // which equipment slot picker is open
  editorType: null,          // content type being edited
  editorEntry: null,         // entry id, or "__new__"
  editorDraft: null,         // working copy being edited
  editorSearch: "",          // list filter text
  editorPicker: null,        // active reference picker
  editorReturn: null,        // where to go back to after a nested create
  expeditionCohesionCeiling: undefined, // recovery cap, set at departure
  destinationPreview: null,  // dungeon being briefed before departure
  run: null                  // active dungeon run (systems/dungeon.js)
};


// -----------------------------------------------------------
// 1b. HOOKS (the backbone for adding NEW systems later)
// -----------------------------------------------------------
// A "hook" is just an array of functions that other files can
// add to, and that THIS file calls at a specific moment —
// without needing to know what those functions actually do.
// This is what lets you build a time system, a weather system,
// a relationship-that-reacts-to-travel system, etc. as their
// OWN files (see systems/time.js) instead of editing this core
// engine file every time you want to add a new idea.
//
// Right now there's only one hook: "the player moved to a new
// location." You can add more of these later the same way —
// e.g. `onCombatWinHooks`, `onNewDayHooks` — following this
// exact pattern.
const onLocationChangeHooks = [];

// A second hook list, same pattern — this one fires when the
// calendar day rolls over (night -> morning). systems/time.js
// calls it from advanceTime(); systems/commissions.js registers to it
// so NPC work progresses one day at a time.
const onNewDayHooks = [];

// FUNCTION: registerLocationChangeHook
// Other files call this to add themselves to the list. `fn`
// will be called with the current `state` every time the
// player arrives at a genuinely different location.
function registerLocationChangeHook(fn) {
  onLocationChangeHooks.push(fn);
}

// FUNCTION: registerNewDayHook
// Same idea, for "a new day started."
function registerNewDayHook(fn) {
  onNewDayHooks.push(fn);
}


// -----------------------------------------------------------
// 2. RENDERING
// -----------------------------------------------------------
// "Rendering" means: look at the current `state`, and update
// the actual HTML on the page to match it.

// FUNCTION: render
// This is the "traffic director" — it never draws anything
// itself, it just checks state.mode and calls the ONE function
// responsible for that screen.
function render() {
  // A new morning interrupts whatever you were doing to report
  // the night. Checked here so it can't be missed regardless of
  // how time passed.
  if (state.showMorningReport && state.mode !== "morningReport"
      && state.mode !== "combat" && state.mode !== "playback") {
    state.mode = "morningReport";
  }

  // Pick the current location's `theme` (falls back to "town"
  // if a location forgot to set one) and apply it as a CSS
  // class on the whole game container. style.css defines what
  // colors each theme name actually means — this line just
  // decides WHICH theme is active, never the colors themselves.
  const currentTheme = locations[state.location].theme || "town";
  // The combat class shifts the scene panel from narration
  // styling to board-state styling.
  // The menu gets its own visual identity — a "paused" slate
  // look, distinct from whatever zone you're actually standing
  // in — so opening it reads as stepping outside the world
  // rather than just another screen of it.
  const inMenu = typeof MENU_MODES !== "undefined" && MENU_MODES.indexOf(state.mode) !== -1;
  // NOTE: className assignment must not wipe data-section — the
  // per-tab colour lives on the attribute, not the class list.
  document.getElementById("game").className = (inMenu ? "theme-menu" : "theme-" + currentTheme)
    + (state.mode === "combat" ? " in-combat" : "");

  // Entering combat plays a brief flash-and-settle so the screen
  // change registers as an event rather than a silent swap.
  if (state.mode === "combat" && state.lastRenderMode !== "combat") {
    const scene = document.getElementById("scene");
    if (scene && scene.classList) {
      scene.classList.remove("combat-enter");
      void scene.offsetWidth; // force reflow so the animation restarts
      scene.classList.add("combat-enter");
    }
  }
  state.lastRenderMode = state.mode;

  // A brief settle after a round resolves, so the numbers
  // changing reads as something happening rather than the screen
  // quietly being different.
  if (state.justResolved) {
    const scene = document.getElementById("scene-text");
    if (scene && scene.classList) {
      scene.classList.remove("round-settle");
      void scene.offsetWidth;
      scene.classList.add("round-settle");
    }
    state.justResolved = false;
  }

  renderHead();
  const shell = document.getElementById("game");
  if (shell && shell.classList && typeof artSeasonClass === "function") {
    ["season-thaw", "season-highsun", "season-turning", "season-longdark"].forEach((k) => shell.classList.remove(k));
    shell.classList.add(artSeasonClass(state));
  }

  if (state.flags.gameOver) { renderGameOver(); return; }

  // `if / else if` runs ONLY the first matching branch — so
  // exactly one of these five render functions runs each time.
  if (state.mode === "explore") renderExplore();
  else if (state.mode === "dialogue") renderDialogue();
  else if (state.mode === "encounter") renderEncounter();
  else if (state.mode === "playback") renderPlayback();
  else if (state.mode === "combat") renderCombat();
  else if (state.mode === "combatlog") renderCombatLog();
  else if (state.mode === "colony") renderColonyHub();
  else if (state.mode === "townhall") renderTownHall();
  else if (state.mode === "hiring") renderHiring();
  else if (state.mode === "party") renderPartyManager();
  else if (state.mode === "therapy") renderTherapy();
  else if (state.mode === "skilltree") renderSkillTree();
  else if (state.mode === "menu") renderMenu();
  else if (state.mode === "settings") renderSettings();
  else if (state.mode === "npcevent") renderNpcEvent();
  else if (state.mode === "partyscreen") renderPartyScreen();
  else if (state.mode === "inventory") renderInventory();
  else if (state.mode === "muster") renderMuster();
  else if (state.mode === "savemenu") renderSaveMenu();
  else if (state.mode === "fieldtalk") renderFieldTalk();
  else if (state.mode === "people") renderPeopleHere();
  else if (state.mode === "character") renderCharacterSheet();
  else if (state.mode === "armour") renderArmourMenu();
  else if (state.mode === "peek") renderPeek();
  else if (state.mode === "wellbeing") renderWellbeing();
  else if (state.mode === "bondchart") renderBondChart();
  else if (state.mode === "debug") renderDebug();
  else if (state.mode === "resources") renderResources();
  else if (state.mode === "meetRecruit") renderMeetRecruit();
  else if (state.mode === "ordinances") renderOrdinances();
  else if (state.mode === "dungeon") renderDungeon();
  else if (state.mode === "crafting") renderCrafting();
  else if (state.mode === "production") renderProduction();
  else if (state.mode === "infopopup") renderInfoPopup();
  else if (state.mode === "sleep") renderSleep();
  else if (state.mode === "morningReport") renderMorningReport();
  else if (state.mode === "packing") renderPacking();
  else if (state.mode === "minigame") renderMinigame();
  else if (state.mode === "editor") renderEditor();
  else if (state.mode === "gatherStone") renderGather("stone");
  else if (state.mode === "gatherWood") renderGather("wood");
  else if (state.mode === "library") renderLibrary();
  else if (state.mode === "classchange") renderClassChange();
  else if (state.mode === "combatresult") renderCombatResult();
  else if (state.mode === "combatresult") renderCombatResult();

}

// Which glyph to show per theme. Plain text characters, not
// images — keeps this fully offline-safe and file-size-tiny.
// Add an entry here whenever you add a new theme name in style.css.
const THEME_ORNAMENTS = {
  town: "❈",
  forest: "❦",
  dungeon: "✦"
};

// ===========================================================
// SCREEN TITLES
// ===========================================================
// Every screen gets a big display header, rendered centrally in
// render() rather than by each screen. Adding a mode here is the
// only step — a screen physically cannot forget its header, which
// is what keeps the game visually consistent as it grows.
// ===========================================================

const SCREEN_TITLES = {
  explore: null,            // the world uses the location panel instead
  menu: "MENU",
  settings: "SETTINGS",
  partyscreen: "PARTY",
  character: "PROFILE",
  armour: "GEAR",
  peek: "LOADOUT",
  inventory: "ITEMS",
  resources: "STORES",
  inventory: "ITEMS",
  skilltree: "GROWTH",
  wellbeing: "CONSTITUTION",
  bondchart: "BONDS",
  colony: "COLONY",
  townhall: "PROJECTS",
  hiring: "PASSAGE",
  ordinances: "GOVERNANCE",
  production: "OUTPUT",
  library: "LIBRARY",
  classchange: "CLASSES",
  crafting: "CRAFTING",
  editor: "EDITOR",
  savemenu: "DATA",
  debug: "DEBUG",
  muster: "EXPEDITION",
  dungeon: null,            // the map panel is the header
  combat: null,             // the queue is the header
  encounter: null,          // its own banner
  playback: null,           // deliberately bare
  combatlog: "BATTLE LOG",
  combatresult: null,
  sleep: "NIGHT",
  morningReport: "MORNING",
  packing: "SUPPLIES",
  dialogue: null,
  fieldtalk: null,
  people: null,
  meetRecruit: "ARRIVAL",
  infopopup: null,
  minigame: null,          // its own framing
  gatherStone: "QUARRY",
  gatherWood: "WOODLOT"
};

// FUNCTION: screenTitleHtml
// The big slanted display header. `sub` is the small line beside
// it — usually where you are or what you're carrying.
function screenTitleHtml(title, sub) {
  if (!title) return "";
  return `<div class="screen-title">
    <span class="screen-title-text">${esc(title)}</span>
    ${sub ? `<span class="screen-title-sub">${esc(sub)}</span>` : ""}
  </div>`;
}

// FUNCTION: currentScreenSub
// Context for the header — the day in camp, the round in a fight.
function currentScreenSub() {
  if (state.mode === "combat" || state.mode === "combatlog") {
    return "Round " + state.combat.round;
  }
  if (state.run) {
    const d = dungeons[state.run.dungeonId];
    return d.floors ? `Depth ${state.run.floor + 1}` : d.name;
  }
  if (state.editorType && contentSchemas[state.editorType]) {
    return contentSchemas[state.editorType].label;
  }
  // "Thaw 1" read as meaningless — say what it is.
  return "Day " + state.day + " · " + getSeason(state);
}

// FUNCTION: setScene
// A little helper so the four render___ functions below don't
// have to repeat the same DOM code. Takes the paragraph text
// to show, plus an ARRAY of already-built <button> elements.
// ===========================================================
// THE SHELL
// ===========================================================
// Persistent status above, fixed actions and nav below, one
// scrolling content area between. Previously every screen was a
// full replacement, so you lost sight of your health, the time,
// and where you were in the hierarchy the moment you tapped
// anything.
// ===========================================================

// Which nav destination each mode belongs under, so the bar can
// show where you are rather than just where you could go.
const NAV_GROUP = {
  explore: "explore", dungeon: "explore", muster: "explore",
  gatherStone: "explore", gatherWood: "explore", minigame: "explore",
  combat: "explore", encounter: "explore", playback: "explore",
  combatresult: "explore", combatlog: "explore", dialogue: "explore", people: "explore",

  partyscreen: "partyscreen", character: "partyscreen", armour: "partyscreen",
  skilltree: "partyscreen", wellbeing: "partyscreen", bondchart: "partyscreen",
  peek: "partyscreen", classchange: "partyscreen",

  colony: "colony", townhall: "colony", hiring: "colony", ordinances: "colony",
  production: "colony", library: "colony", crafting: "colony",

  inventory: "inventory", packing: "inventory", resources: "inventory",

  menu: "menu", settings: "menu", savemenu: "menu", debug: "menu", editor: "menu"
};

// Screens where the nav would be wrong to offer — you cannot
// wander off to the inventory in the middle of a fight.
const NAV_LOCKED = ["combat", "encounter", "playback", "combatresult",
  "minigame", "morningReport", "sleep", "meetRecruit", "milestone", "npcevent"];

// Where each mode returns to when you back out of it. A mode
// absent from this map is a nav root and shows no back bar.
const BACK_TO = {
  character: "partyscreen", armour: "character", peek: "muster",
  skilltree: "partyscreen", wellbeing: "partyscreen", bondchart: "partyscreen",
  classchange: "partyscreen",
  hiring: "explore", ordinances: "explore", production: "explore",
  library: "explore", townhall: "explore", crafting: "explore",
  packing: "muster", resources: "inventory",
  savemenu: "menu", debug: "settings", editor: "settings", settings: "menu",
  partyscreen: "menu", colony: "menu", inventory: "menu",
  combatlog: "combat", muster: "explore", dungeon: "explore",
  gatherStone: "explore", gatherWood: "explore", people: "explore"
};

// FUNCTION: getOpenInnerView
// Returns a function that closes the detail view open inside the
// current screen, or null when the screen is at its top level.
function getOpenInnerView() {
  const m = state.mode;
  if (m === "crafting" && state.craftDetail) return () => { state.craftDetail = null; };
  if (m === "armour" && state.equipSlotOpen) return () => { state.equipSlotOpen = null; };
  if (m === "townhall" && state.projectPreview && !(state.returnTo && state.returnTo.townhall)) return () => { state.projectPreview = null; };
  if (m === "muster" && state.destinationPreview) return () => { state.destinationPreview = null; };
  if (m === "muster" && state.musterStage) return () => { state.musterStage = null; };
  if (m === "classchange" && state.classChangeSubject) return () => { state.classChangeSubject = null; };
  if (m === "skilltree" && state.skillTreeSubject && state.subjectViaPicker === "skilltree") {
    return () => { state.skillTreeSubject = null; state.selectedNode = null; state.subjectViaPicker = null; };
  }
  return null;
}

// FUNCTION: updateLeaveSlot
// The fixed slot at the right of the nav row. It is always the
// same button in the same place: "leave this container." What it
// does comes from, in order: a leave-type button the screen
// itself supplied (captured by paintButtons), the BACK_TO map,
// or — inside the menu — closing the menu. Nothing else is red.
function updateLeaveSlot(screenLeave) {
  const btn = document.getElementById("leave-btn");
  if (!btn) return;
  const locked = NAV_LOCKED.indexOf(state.mode) !== -1;
  const inMenu = typeof MENU_MODES !== "undefined" && MENU_MODES.indexOf(state.mode) !== -1;

  // Four words only, with their icons: Back (a screen), Exit (a
  // place in the world), Escape (the dungeon, free), Flare (the
  // dungeon, costs one). The destination is in the aria-label
  // for screen readers, not on the button — it is too small.
  let dest = null, action = null;
  if (screenLeave) {
    dest = (screenLeave.dataset && screenLeave.dataset.label) || screenLeave.textContent || "";
    action = () => screenLeave.click();
  } else if (((state.returnTo || {})[state.mode] || BACK_TO[state.mode]) && !locked) {
    const to = (state.returnTo || {})[state.mode] || BACK_TO[state.mode];
    dest = SCREEN_TITLES[to] || to;
    // A detail open INSIDE this screen (a recipe, a slot, a
    // project, a chosen person) closes first, so Back goes one
    // step, not two (v116).
    const inner = getOpenInnerView();
    if (inner) { dest = "previous"; action = () => { inner(); render(); }; }
    else action = () => {
      state.equipSlotOpen = null; state.craftDetail = null;
      state.projectPreview = null; state.destinationPreview = null;
      if (state.returnTo) delete state.returnTo[state.mode];
      state.mode = to;
      render();
    };
  } else if (inMenu && !locked) {
    dest = "menu";
    action = closeMenu;
  }
  let word = "Back", glyph = "arrowLeft";
  if (state.mode === "explore") { word = "Exit"; glyph = "door"; }
  else if (state.mode === "dungeon") {
    const costs = typeof getEscapeCost === "function" && getEscapeCost(state);
    if (costs) { word = "Flare"; glyph = "flare"; } else { word = "Escape"; glyph = "escape"; }
  }
  const label = word;
  btn.setAttribute("aria-label", dest ? `${word}: ${String(dest).replace(/\u23F1/g, "").trim()}` : word);
  btn.innerHTML = icon(glyph) + `<small>${label}</small>`;
  btn.onclick = action;
  btn.disabled = !action;
}

// FUNCTION: updateNav
// Section colour on the shell, and the gear's locked state.
function updateNav() {
  const locked = NAV_LOCKED.indexOf(state.mode) !== -1;
  const active = NAV_GROUP[state.mode];
  const shell = document.getElementById("game");
  if (shell && shell.setAttribute) shell.setAttribute("data-section", active || "explore");
  const gear = document.getElementById("gear");
  if (gear) {
    gear.disabled = locked;
    const inMenu = typeof MENU_MODES !== "undefined" && MENU_MODES.indexOf(state.mode) !== -1;
    if (gear.classList) { if (inMenu) gear.classList.add("on"); else gear.classList.remove("on"); }
  }
}

// FUNCTION: setSceneHtml
// For screens built from ui.js components rather than prose.
// The `structured` class strips the parchment framing, since
// each panel brings its own.
function setSceneHtml(html, choiceEls, handlers, holdHandlers) {
  // The screen header is prepended HERE, once, so no individual
  // screen can be inconsistent by forgetting it.
  const inMenu = typeof MENU_MODES !== "undefined" && MENU_MODES.indexOf(state.mode) !== -1;
  const screenTitle = inMenu ? null : SCREEN_TITLES[state.mode];
  if (screenTitle) html = screenTitleHtml(screenTitle, currentScreenSub()) + html;

  updateNav();
  // Exposed for the test harness so interactions can be driven
  // without a real DOM.
  state.__lastHandlers = handlers;

  const el = document.getElementById("scene-text");

  // ENTRY ANIMATION ONLY ON ARRIVAL.
  // Every render rebuilds innerHTML, so animating `#scene > *`
  // unconditionally meant every panel re-ran its drift-in on
  // every tap. That reads as the whole screen flashing, and it
  // was worst in combat where a tap changes one small thing.
  //
  // The animation now runs only when the MODE changed — arriving
  // somewhere new — not when redrawing the screen you are on.
  const arriving = state.lastAnimatedMode !== state.mode;
  state.lastAnimatedMode = state.mode;
  el.className = "structured" + (arriving ? " arriving" : "");

  // PRESERVE SCROLL within a screen. Rebuilding innerHTML resets
  // it to the top, which on a long screen means losing your place
  // every time you tap anything.
  const scroller = document.getElementById("scene");
  const keptScroll = (!arriving && scroller) ? scroller.scrollTop : 0;

  el.innerHTML = html;

  if (scroller && keptScroll) scroller.scrollTop = keptScroll;

  // Make elements INSIDE the panel tappable. Any element with a
  // data-action attribute gets wired to the matching function in
  // `handlers`. This is what lets a building's description box
  // or a skill tree node be tapped directly, rather than every
  // interaction having to be a button in the list below.
  if (handlers) {
    const tappable = el.querySelectorAll ? el.querySelectorAll("[data-action]") : [];
    Array.prototype.forEach.call(tappable, (node) => {
      const key = node.getAttribute("data-action");
      if (handlers[key]) node.onclick = () => handlers[key](node.getAttribute("data-arg"));
    });
  }

  // LONG PRESS. Any element with data-hold gets a press-and-hold
  // handler that opens an explanation, without interfering with
  // its normal tap. Touch and mouse both, and a drag cancels it
  // so scrolling never fires a popup.
  const holdable = el.querySelectorAll ? el.querySelectorAll("[data-hold]") : [];
  Array.prototype.forEach.call(holdable, (node) => {
    let timer = null;
    let fired = false;

    const start = () => {
      fired = false;
      timer = setTimeout(() => {
        fired = true;
        const key = node.getAttribute("data-hold");
        if (holdHandlers && holdHandlers[key]) holdHandlers[key]();
      }, 420);
    };
    const cancel = () => { if (timer) clearTimeout(timer); timer = null; };

    node.addEventListener("touchstart", start, { passive: true });
    node.addEventListener("touchend", cancel);
    node.addEventListener("touchmove", cancel, { passive: true });
    node.addEventListener("mousedown", start);
    node.addEventListener("mouseup", cancel);
    node.addEventListener("mouseleave", cancel);

    // If the element has no OTHER purpose, a plain click opens
    // the explanation too. Long press alone is undiscoverable
    // with a mouse and was proving unreliable across browsers —
    // a chip that exists only to be explained should just be
    // clickable.
    const alsoTappable = !node.getAttribute("data-action");

    node.addEventListener("click", (e) => {
      if (fired) {
        // Swallow the click that follows a completed long press,
        // so holding something doesn't ALSO activate it.
        e.stopPropagation(); e.preventDefault(); fired = false;
        return;
      }
      if (alsoTappable) {
        const key = node.getAttribute("data-hold");
        if (holdHandlers && holdHandlers[key]) {
          e.stopPropagation();
          holdHandlers[key]();
        }
      }
    }, true);
  });

  // LIVE-BOUND INPUTS. An element with data-bind is a real
  // <input>/<textarea> whose typing writes straight into a target
  // object WITHOUT re-rendering — re-rendering mid-keystroke was
  // what wiped the field and forced the old prompt() workaround.
  // The screen only re-renders when something else demands it.
  const bound = el.querySelectorAll ? el.querySelectorAll("[data-bind]") : [];
  Array.prototype.forEach.call(bound, (node) => {
    const path = node.getAttribute("data-bind");
    const numeric = node.getAttribute("data-bind-number") === "1";
    node.oninput = () => {
      const raw = node.value;
      setBoundValue(path, numeric ? (raw === "" ? 0 : Number(raw)) : raw);
    };
  });
  paintButtons(choiceEls);
}

// FUNCTION: explain
// The standard long-press response: a short panel saying what
// something means, then back where you were. Used for anything
// the player might reasonably not understand.
function explain(title, text, returnMode) {
  state.infoPopup = { title: title, text: text, returnMode: returnMode || state.mode };
  state.mode = "infopopup";
  render();
}

// FUNCTION: setBoundValue
// Writes a value into state by dotted/bracketed path, e.g.
// "editorDraft.name" or "editorDraft.lootTable.0.chance".
// Used only by live-bound inputs; nothing else should reach into
// state this way.
function setBoundValue(path, value) {
  const parts = path.split(".");
  let target = state;
  for (let i = 0; i < parts.length - 1; i++) {
    if (target[parts[i]] === undefined) return;
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
}

// FUNCTION: setScene
// Plain-text screens. Kept because narrative beats read better
// as unbroken prose than as a stack of panels.
function setScene(text, choiceEls) {
  updateNav();
  const el = document.getElementById("scene-text");
  const arriving = state.lastAnimatedMode !== state.mode;
  state.lastAnimatedMode = state.mode;
  el.className = arriving ? "arriving" : "";
  el.textContent = text;
  paintButtons(choiceEls);
}

function paintButtons(choiceEls) {

  // Every screen gets the same leave-last / sleep-above-it order.
  choiceEls = orderButtons(choiceEls);

  // Choices go into the FIXED action bar, not the scrolling
  // content — the thing you act on should never scroll away.
  const choicesEl = document.getElementById("action-bar")
    || document.getElementById("choices");
  // Clear out whatever buttons were there from the LAST screen,
  // so they don't stack up forever.
  choicesEl.innerHTML = "";

  // `.forEach(...)` runs the given function once for every item
  // in an array — here, once per button — and appends
  // (`.appendChild`) each one into the page.
  // The first leave-type button (Back / Leave / Step away / ...)
  // is not painted in the row: it becomes the fixed leave slot.
  const isLeave = (btn) => /^(Back|Leave|Close|Return|Done|Step away|Someone else|Turn back|Head back|Climb back|Never mind|Not just now|That's all|Nothing|Let (him|her|them) )/i
    .test((btn.dataset && btn.dataset.label) || btn.textContent || "");
  let screenLeave = null;
  const painted = [];
  choiceEls.forEach((c) => {
    if (!screenLeave && isLeave(c)) { screenLeave = c; return; }
    choicesEl.appendChild(c); painted.push(c);
  });
  // A few short buttons sit in a ROW (sibling rooms, Continue);
  // a long or wordy list stacks. The heuristic is deliberate:
  // screens don't declare it, so nothing can forget.
  const labelOf = (b) => ((b.dataset && b.dataset.label) || b.textContent || "").replace(/\u23F1/g, "").trim();
  // v116: the budget per label shrinks as the row fills (a phone
  // row holds about 34 characters beside the leave slot), so labels
  // are never cut to "Attac...". Talking to someone always stacks,
  // so every person's menu looks the same.
  const perLabel = Math.floor(34 / Math.max(1, painted.length));
  const asRow = state.mode !== "dialogue" && painted.length > 0 && painted.length <= 4
    && painted.every((b) => labelOf(b).length <= perLabel && !b.querySelector(".btn-meta"));
  if (choicesEl.classList) choicesEl.classList.toggle("row", asRow);
  updateLeaveSlot(screenLeave);
}

// FUNCTION: makeChoiceButton
// Builds ONE clickable button. `onClick` is a function passed
// in from wherever this is called — this is the same
// "hand over a function to run later" pattern you saw with
// `effect` in the data files.
// FUNCTION: makeChoiceButton
// A label ending in a time cost (from describeTimeCost) is given
// the `costs-time` class, so anything that advances the clock
// looks the same everywhere without each screen remembering to
// mark it.
function makeChoiceButton(label, onClick, variant) {
  const btn = document.createElement("button");

  // Buttons are color-coded by what they DO, so options are
  // readable at a glance rather than only after reading. The
  // variant is auto-detected from common labels, which means
  // existing call sites get it for free, but can be passed
  // explicitly when the guess would be wrong.
  const labelText = typeof label === "object" ? label.title : label;
  if (!variant) {
    if (/^(Back|Leave|Someone else|Cancel|Never mind)/i.test(labelText)) variant = "subtle";
    else if (/^(Pull back|Retreat|Reset|Abandon)/i.test(labelText)) variant = "danger";
    else if (/^(Engage|Resolve|Order |Found |Build |Upgrade |Commission|Set out|Bring )/i.test(labelText)) variant = "primary";
    else if (/^(Rest|Ask|Give|Talk|Sit|Check on)/i.test(labelText)) variant = "positive";
  }
  // TIME COST is shown by an icon on the far right, universally.
  // The label never says "takes a while" — a phrase embedded in
  // an action's description can't be scanned, and every screen
  // worded it differently.
  // `label` may be a string or an object with .text/.meta.
  const rawText = typeof label === "string" ? label : (label.text || "");
  const costsTime = rawText.indexOf("\u23F1") !== -1
    || / [—·-] (takes|until)\b/i.test(rawText);
  const cleanLabel = rawText
    .replace(/\u23F1/g, "")
    .replace(/ [—·-] (takes[^—·]*|until[^—·]*)$/i, "")
    .trim();

  btn.className = "choice-btn" + (variant ? " " + variant : "")
    + (costsTime ? " costs-time" : "");
  if (costsTime) btn.setAttribute("data-time", "1");

  // A button can carry a secondary line (`meta`) and a corner
  // badge (`badge`) — cost, effect, whatever the option needs
  // to say without cramming it into the title.
  if (typeof label === "object") {
    const title = document.createElement("span");
    title.className = "btn-title";
    title.textContent = label.title;
    btn.appendChild(title);

    if (label.meta) {
      const meta = document.createElement("span");
      meta.className = "btn-meta";
      meta.textContent = label.meta;
      btn.appendChild(meta);
    }
    if (label.badge) {
      const badge = document.createElement("span");
      badge.className = "btn-badge";
      badge.textContent = label.badge;
      btn.appendChild(badge);
    }
  } else {
    btn.innerHTML = `<span class="btn-label">${esc(cleanLabel)}</span>`
      + (costsTime ? `<span class="btn-time">${icon("clock")}</span>` : "");
    // orderButtons ranks by label, and textContent is empty once
    // the label is wrapped in spans — keep a plain copy.
    btn.dataset.label = cleanLabel;
  }

  // `.onclick = someFunction` means "run someFunction when this
  // button is clicked." We're not calling the function now —
  // just registering it to fire later, on click.
  btn.onclick = onClick;

  return btn; // hand the finished button back to whoever called this
}

// FUNCTION: orderButtons
// House rule for every menu: leaving is always last, sleeping
// always just above it. Keeps the exit in the same place on
// every screen so it's muscle memory rather than a hunt.
function orderButtons(buttons) {
  const rank = (btn) => {
    const t = (btn.dataset && btn.dataset.label) || btn.textContent || "";
    if (/^(Back|Leave|Close|Return|Done|Someone else)/i.test(t)) return 2;
    if (/^(Rest|Sleep)/i.test(t)) return 1;
    return 0;
  };
  // Stable sort: equal ranks keep the order they were added in.
  return buttons
    .map((btn, i) => ({ btn: btn, i: i, r: rank(btn) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((entry) => entry.btn);
}

// FUNCTION: exitRank
// Sort key used to keep menu ordering consistent: ordinary
// options first, sleeping second to last, leaving last.
function exitRank(exit) {
  if (exit.sleepsUntilMorning) return 8;
  if (/^(Leave|Back|Return|Head back|Climb back)/i.test(exit.label)) return 9;
  return 1;
}

// FUNCTION: describeTimeCost
// Every action that consumes time says so, in the label, before
// you commit to it. Guessing how long something takes is not an
// interesting decision.
// FUNCTION: describeTimeCost
// Returns a MARKER, not prose. Every action that advances the
// clock is flagged with a clock icon on the right of its button,
// universally — the label never says "takes a while", because a
// phrase buried in an action's description can't be scanned and
// every screen worded it differently.
const TIME_MARK = " \u23F1";

function describeTimeCost(thing) {
  if (thing.setTimeOfDay || thing.sleepsUntilMorning || thing.advancesTime) return TIME_MARK;
  return "";
}

// FUNCTION: describeTimeCostText
// The words, for the rare place that genuinely needs them (a
// confirmation screen explaining what you're about to spend).
function describeTimeCostText(thing) {
  if (thing.setTimeOfDay) return `Until ${thing.setTimeOfDay}`;
  if (thing.sleepsUntilMorning) return "Until morning";
  if (thing.advancesTime) {
    const n = typeof thing.advancesTime === "number" ? thing.advancesTime : 1;
    return n === 1 ? "Part of the day" : `${n} parts of the day`;
  }
  return "";
}

// FUNCTION: infoIcon
// The house pattern for explanatory text: a small "?" that opens
// a popup, rather than a paragraph permanently occupying the
// screen. Every menu that used to carry inline instructions now
// uses this.
function infoIcon(actionKey) {
  return `<div class="tutorial-hint" data-action="${actionKey}">${icon("eye")}</div>`;
}

// FUNCTION: renderGameOver
// The island is no longer yours. Crude on purpose; the point is
// that the clock can run out.
function renderGameOver() {
  const why = state.flags.gameOver;
  const text = why === "collectors"
    ? `Day ${state.day}. The collectors took the island as payment. ${state.debt.paid} gold was paid over ${state.day} days; ${state.debt.total} was still owed.`
    : `Day ${state.day}. It's over.`;
  const html = panel("The Ledger Closes", prose(text), "coin", "danger")
    + panel("", prose("What the colony built stays built, for whoever comes next. Start again with what you learned."), "home");
  const buttons = [makeChoiceButton("Start over", () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    location.reload();
  }, "danger")];
  updateNav();
  const scene = document.getElementById("scene-text");
  scene.className = "structured";
  scene.innerHTML = html;
  paintButtons(buttons);
  const gear = document.getElementById("gear"); if (gear) gear.disabled = true;
}

// FUNCTION: renderHead
// The two-line header, and the party line under it in the field.
// Line 1: date left, gold and warnings right. Line 2: where you
// are, danger when it applies. Nothing else goes up here; the
// header is the one part of the shell that never changes shape.
function renderHead() {
  const whenEl = document.getElementById("head-when");
  const resEl = document.getElementById("head-res");
  const whereEl = document.getElementById("head-where");
  const dangerEl = document.getElementById("head-danger");
  if (!whenEl) return;

  whenEl.textContent = `Day ${state.day} · ${formatTimeOfDay(state.timeOfDay)} · ${getSeason(state)}`;

  // Gold only. Everything else is shown where it can be spent.
  // Warnings appear beside it when something needs you.
  const warns = [];
  if (typeof getDebtWarning === "function") { const w = getDebtWarning(state); if (w) warns.push(w); }
  if (typeof getFoodDays === "function" && getFoodDays(state) <= 3) warns.push("food " + getFoodDays(state) + "d");
  resEl.innerHTML = `${icon("coin")}${state.resources.gold}` + warns.map((w) => `<span class="head-warn">${icon("warning")}${esc(w)}</span>`).join("");

  const inMenu = typeof MENU_MODES !== "undefined" && MENU_MODES.indexOf(state.mode) !== -1;
  let where = "";
  if (inMenu) { const t = SCREEN_TITLES[state.mode] || "Menu"; where = t.charAt(0) + t.slice(1).toLowerCase(); }
  else if (state.run && dungeons[state.run.dungeonId]) {
    const d = dungeons[state.run.dungeonId];
    const room = typeof getCurrentRoom === "function" ? getCurrentRoom(state) : null;
    where = d.name + (room && room.name ? " · " + room.name : "");
  } else if (locations[state.location]) {
    where = locations[state.location].name;
    if (typeof getPlaceKind === "function" && getPlaceKind(state.location) === "room") {
      where = locations[getPlaceParent(state.location)].name + " · " + where;
    }
  }
  whereEl.textContent = where;

  let danger = "";
  if (state.run && state.mode === "dungeon" && typeof getEncounterPercent === "function") {
    const pct = getEncounterPercent(state);
    danger = pct <= 5 ? "safe" : `${icon("warning")}${pct}%`;
  } else if (state.mode === "combat" && state.combat) {
    danger = "Cycle " + state.combat.round;
  }
  dangerEl.innerHTML = danger;

  renderPartyBar();
}

// FUNCTION: renderPartyBar
// The party line under the header: name, health over Energy, for
// everyone with you. Hidden in camp, so town screens stay clean.
function renderPartyBar() {
  const bar = document.getElementById("party-line");
  if (!bar) return;
  bar.innerHTML = "";
  const inCamp = locations[state.location] && locations[state.location].isCamp && !state.run;
  if (state.party.length === 0 || inCamp) { bar.className = ""; return; }
  bar.className = "active";

  state.party.forEach((npcId) => {
    const hp = getNpcHp(state, npcId), maxHp = getMaxHp(state, npcId);
    const pct = Math.max(0, (hp / maxHp) * 100);
    const en = typeof getEnergy === "function" ? getEnergy(state, npcId) : null;
    const enMax = typeof getMaxEnergy === "function" ? getMaxEnergy(state, npcId) : null;
    const enPct = en !== null && enMax ? Math.max(0, (en / enMax) * 100) : null;
    const chip = document.createElement("div");
    chip.className = "pm";
    chip.style.setProperty("--own", npcs[npcId].colour || "var(--accent)");
    chip.innerHTML = `${state.combat && typeof floatsFor === "function" ? floatsFor("ally:" + npcId) : ""}<div class="pm-name">${esc(shortName(npcs[npcId].name))}</div>
      <div class="pm-bar hp"><i class="${pct <= 25 ? "critical" : pct <= 60 ? "hurt" : ""}" style="width:${pct}%"></i></div>
      ${enPct !== null ? `<div class="pm-bar en"><i style="width:${enPct}%"></i></div>` : ""}`;
    bar.appendChild(chip);
  });
}

// ---------- THE ALWAYS-AVAILABLE MENU ----------

// FUNCTION: renderFieldTalk
// Talking to someone OUT IN THE FIELD is not the same as
// visiting them at work. You can't shop or commission out here —
// you check on them, and what they say comes from their
// condition, personality and standing with you.
function renderFieldTalk() {
  const npcId = state.fieldTalkSubject;
  const npc = npcs[npcId];
  const hp = getNpcHp(state, npcId);
  const maxHp = getMaxHp(state, npcId);
  const stats = getAiStats(state, npcId);

  let reply = "";

  // Condition leads — a badly hurt person says so first.
  if (hp <= maxHp * 0.3) {
    reply = stats.selfPreservation > 55
      ? "\"I'm not good. I want to say that plainly before you ask me to do something about it.\""
      : "\"I've had worse. Don't slow down on my account.\"";
  } else if (hp <= maxHp * 0.7) {
    reply = "\"Bit knocked about. Nothing that won't keep.\"";
  } else {
    // Otherwise personality leads.
    if (stats.aggression >= 65) reply = "\"Ready. More than ready, if I'm honest.\"";
    else if (stats.allySense >= 65) reply = "\"I'm fine. Keep an eye on the others — that's what I'd watch.\"";
    else if (stats.selfPreservation >= 60) reply = "\"I'd rather we didn't push much further today.\"";
    else reply = "\"Holding up.\"";
  }

  // Relationship colors how much they volunteer.
  const regard = getRelationship(state, npcId);
  if (regard >= 12) {
    reply += "\n\n\"...and thank you for asking. Not everyone does.\"";
  } else if (regard <= 0) {
    reply += "\n\n(They don't offer anything else.)";
  }

  // A hook for personal quests later: a temporary trait is a
  // visible sign something is unresolved with them.
  const unsettled = getTraits(state, npcId).filter((t) => !isTraitPermanent(state, npcId, t));
  if (unsettled.length > 0 && regard >= 5) {
    reply += `\n\nSomething is sitting badly with them — ${traits[unsettled[0]].name.toLowerCase()}, and not yet settled.`;
  }

  setScene(`${npc.name}\n\n${reply}`, [
  ]);
}

// FUNCTION: describeActivity
// What someone is doing right now, for their card in People here.
// Facts first (ill, building, a job, with you), then the place.
// Characters can override by place with npc.activities[locId],
// a string or a function of state.
function describeActivity(state, npcId, locId) {
  const npc = npcs[npcId];
  const loc = locations[locId] || {};
  if (typeof isSick === "function" && isSick(state, npcId)) return "Ill and resting.";
  if (!loc.isCamp && isInParty(state, npcId)) return "With you on the expedition.";
  const own = npc.activities && npc.activities[locId];
  if (own) return typeof own === "function" ? own(state) : own;
  const work = typeof getAllWork === "function" ? getAllWork(state).find((w) => w.worker === npcId) : null;
  if (work) {
    const left = work.daysLeft === 1 ? "1 day left" : work.daysLeft + " days left";
    return work.kind === "town"
      ? `Working on ${work.label} (${work.site}), ${left}.`
      : `Making the ${work.label.toLowerCase()} for you, ${left}.`;
  }
  // Part of the exchange overheard here this period?
  const xKey = locId + "|" + state.day + "|" + state.timeOfDay;
  const exId = state.exchangeShown && state.exchangeShown[xKey];
  const exchange = exId && typeof exchanges !== "undefined" ? exchanges.find((e) => e.id === exId) : null;
  if (exchange && Array.isArray(exchange.lines)) {
    const speakers = exchange.lines.map((l) => l[0]);
    const other = speakers.find((id) => id !== npcId && npcs[id]);
    if (other && speakers.indexOf(npcId) !== -1) return `Talking with ${npcs[other].firstName || npcs[other].name}.`;
  }
  if (state.timeOfDay === "night") return "Winding down for the night.";
  const workplace = npc.schedule ? npc.schedule[state.timeOfDay] : null;
  if (workplace === locId && classes[npc.classId]) return `At work as ${/^[aeiou]/i.test(classes[npc.classId].name) ? "an" : "a"} ${classes[npc.classId].name.toLowerCase()}.`;
  if (locId === "tavern") return "Sitting by the fire.";
  return "Passing the time.";
}

// FUNCTION: renderPeopleHere
// Everyone at the current place, each card saying what they are
// doing rather than an opening line (that comes when you talk).
function renderPeopleHere() {
  const loc = locations[state.location];
  const handlers = {};
  const present = getNpcsAtLocation(loc.id, state);
  const cards = present.map((npcId) => {
    const inFieldCompanion = !loc.isCamp && isInParty(state, npcId);
    handlers["npc:" + npcId] = () => {
      if (state.returnTo) delete state.returnTo.people;
      if (inFieldCompanion) {
        state.fieldTalkSubject = npcId;
        state.mode = "fieldtalk";
      } else {
        state.mode = "dialogue";
        state.dialogue = { npcId: npcId, node: "start" };
      }
      render();
    };
    const cls = classes[npcs[npcId].classId];
    return `<div class="card" data-action="npc:${npcId}">
      <div class="card-head">
        <span class="card-title">${icon("person")}${esc(npcs[npcId].name)}</span>
        <span class="card-meta">${cls ? esc(cls.name) : ""}</span>
      </div>
      <div class="card-body">${esc(describeActivity(state, npcId, loc.id))}</div>
      <div class="card-foot">${inFieldCompanion ? tag("Check on them", "positive", "eye") : tag("Talk", "accent", "arrowRight")}</div>
    </div>`;
  }).join("");
  setSceneHtml(panel("People here", cards || prose("Nobody is here right now."), "people"), [], handlers);
}

// FUNCTION: renderExplore
// Draws the "walking around a location" screen, driven by the
// place tree (data/places.js):
//   centre = what is here (people, things to do) and what is
//            BELOW you (districts, buildings, rooms)
//   nav    = your sibling rooms, when you are inside a building
//   slot   = up one container (a room leaves the whole building)
// A location not in the tree (the legacy forest chain) falls
// back to its own `exits`.
function renderExplore() {
  if (!locations[state.location]) state.location = "townHub";

  const loc = locations[state.location];
  const node = getPlaceNode(loc.id);
  const handlers = {};
  const buttons = [];

  const description = typeof loc.description === "function" ? loc.description(state) : loc.description;
  // The picture first, when the place has one. Buildings and
  // ground only — people are the words' job.
  const art = typeof getLocationArt === "function" ? getLocationArt(state, loc.id) : null;
  let html = art ? `<pre class="art">${art}</pre>` : "";
  html += panel(loc.name, prose(description), "eye", "accent");

  // --- PEOPLE HERE ---
  // One compact card naming who is here; tap it for the list
  // (v116, Scott: a long list of people is hard on a phone).
  const present = getNpcsAtLocation(loc.id, state);
  if (present.length > 0) {
    handlers["people"] = () => {
      state.returnTo = state.returnTo || {}; state.returnTo.people = state.mode;
      state.mode = "people"; render();
    };
    const names = present.map((id) => npcs[id].firstName || npcs[id].name.split(" ")[0]);
    html += `<div class="card available people-card" data-action="people">
      <div class="card-head">
        <span class="card-title">${icon("people")}People here (${present.length})</span>
        <span class="card-meta">${icon("arrowRight")}</span>
      </div>
      <div class="card-body">${esc(names.join(", "))}</div>
    </div>`;
  }

  // --- OVERHEARD: an exchange between two people here, and
  // anything said around camp today. ---
  if (typeof pickExchange === "function" && present.length >= 2) {
    state.exchangeShown = state.exchangeShown || {};
    const xKey = loc.id + "|" + state.day + "|" + state.timeOfDay;
    if (!(xKey in state.exchangeShown)) {
      const ex = pickExchange(state, loc.id === "tavern" ? "tavern" : "camp", present);
      state.exchangeShown = { [xKey]: ex ? ex.id : null };
    }
    const exId = state.exchangeShown[xKey];
    const ex = exId ? exchanges.find((e) => e.id === exId) : null;
    if (ex) html += panel("Overheard", `<div class="exchange">${exchangeHtml(ex)}</div>`, "people", "accent");
  }
  // Only in the main camp area (the root of the places tree), not
  // in every building and site. A job board can show it later.
  if (loc.isCamp && PLACE_TREE[loc.id] && PLACE_TREE[loc.id].kind === "root" && typeof getHeardToday === "function") {
    const heard = getHeardToday(state).filter((h) => present.indexOf(h.npcId) === -1).slice(-3);
    if (heard.length) html += panel("Around camp today", heard.map((h) =>
      `<div class="exchange-line"><span class="exchange-who" style="--own:${npcs[h.npcId].colour || "inherit"}">${esc(npcs[h.npcId].firstName || npcs[h.npcId].name)}</span> ${esc(h.text)}</div>`).join(""), "people");
  }

  // --- THINGS TO DO HERE (green) ---
  let actionCards = "";

  if (loc.id === "ruinGate" && Object.keys(state.roster).some((id) => state.roster[id])) {
    handlers["action:muster"] = () => { state.mode = "muster"; render(); };
    actionCards += `<div class="card available" data-action="action:muster">
      <div class="card-head"><span class="card-title">${icon("arrowRight")}${
        state.party.length > 0
          ? `Expedition (${state.party.length}/${getPartyLimit(state)} assembled)`
          : "Assemble an expedition"
      }</span></div>
    </div>`;
  }

  if (loc.monsters && loc.monsters.length > 0 && !state.flags["cleared_" + loc.id]) {
    if (state.party.length === 0) {
      handlers["action:engageAlone"] = () => {
        setSceneHtml(panel("Alone", prose("You have no one with you. Whatever is out there, you are not fighting it alone — you direct a party, you don't swing a blade."), "warning", "danger"),
          [makeChoiceButton("Back", () => render())]);
      };
      actionCards += `<div class="card hostile" data-action="action:engageAlone"><div class="card-head"><span class="card-title">${icon("warning")}Engage — nobody with you</span></div></div>`;
    } else {
      handlers["action:engage"] = () => {
        startCombat(loc.monsters, state);
        state.flags["cleared_" + loc.id] = true;
        saveToLocalStorage(); render();
      };
      actionCards += `<div class="card hostile" data-action="action:engage"><div class="card-head"><span class="card-title">${icon("warning")}Engage (${loc.monsters.length} hostile${loc.monsters.length === 1 ? "" : "s"})</span></div></div>`;
    }
  }

  // A building under work that blocks use shows the work instead
  // of its actions. (Additive work — the farm — does not block.)
  const siteProject = buildings[loc.id] ? getProject(state, loc.id) : null;
  if (siteProject && siteProject.blocksUse) {
    const left = siteProject.daysRequired - siteProject.daysWorked;
    const who = siteProject.workers.map((id) => npcs[id].firstName || npcs[id].name).join(", ");
    html += panel("Work in progress", prose(`${who} has this place torn up for ${left} more day${left === 1 ? "" : "s"}. Nothing can be done here until it's finished.`), "hammer", "danger");
  }
  const actionTiles = [];
  (siteProject && siteProject.blocksUse ? [] : (loc.actions || [])).filter((a) => !a.condition || a.condition(state)).forEach((action, i) => {
    handlers["action:custom" + i] = () => {
      if (action.workshop) state.craftWorkshop = action.workshop;
      state.returnTo = state.returnTo || {};
      state.returnTo[action.mode] = "explore";   // leave goes back to where you stood
      state.mode = action.mode;
      render();
    };
    actionTiles.push({ label: action.label, icon: "hammer", action: "action:custom" + i, hot: true });
  });
  // Upgrades are ordered only from the Command Tent ("Town
  // improvements"), not from an "Improve" tile at every building
  // (removed in v116 at Scott's request).
  if (actionTiles.length > 0) html += panel("Here you can", actionGrid(actionTiles), "star");
  if (actionCards) html += panel("", actionCards, "warning", "danger");

  if (node) {
    // --- BELOW YOU: grouped by what kind of place it is ---
    const kids = getPlaceChildren(state, loc.id);
    const groups = [
      ["district", "Districts", "home"],
      ["building", "Places", "arrowRight"],
      ["site", "Outskirts", "arrowRight"],
      ["room", "Inside", "arrowRight"]
    ];
    groups.forEach(([kind, title, ic]) => {
      const tiles = kids.filter((id) => getPlaceKind(id) === kind).map((id, i) => {
        handlers["go:" + id] = () => { takeExit({ to: id }); };
        return { label: locations[id].name, icon: ic, action: "go:" + id };
      });
      if (tiles.length > 0) html += panel(title, actionGrid(tiles), ic);
    });

    // --- NAV: Rest at the root; siblings inside a building ---
    if (node.kind === "root") {
      const rest = (loc.exits || []).find((e) => e.sleepsUntilMorning);
      if (rest) buttons.push(makeChoiceButton(rest.label + describeTimeCost(rest), () => takeExit(rest)));
    } else if (node.kind === "room") {
      const building = getPlaceParent(loc.id);
      const shortName = (id) => locations[id].short || locations[id].name.replace(/^The /, "");
      buttons.push(makeChoiceButton("Entrance", () => takeExit({ to: building })));
      getPlaceSiblings(state, loc.id).forEach((id) => {
        buttons.push(makeChoiceButton(shortName(id), () => takeExit({ to: id })));
      });
      // The slot leaves the BUILDING, not the room.
      const district = getPlaceParent(building);
      const bName = locations[building].short || locations[building].name.replace(/^The /, "").split(" ").pop();
      buttons.push(makeChoiceButton("Leave " + bName.toLowerCase(), () => takeExit({ to: district }), "subtle"));
    } else if (node.parent) {
      buttons.push(makeChoiceButton("Leave", () => takeExit({ to: node.parent }), "subtle"));
    }
  } else {
    // Legacy: a location outside the tree keeps its exits.
    const orderedExits = loc.exits.slice().sort((a, b) => exitRank(a) - exitRank(b));
    const visibleExits = orderedExits
      .filter((exit) => !exit.requiresTimeOfDay || exit.requiresTimeOfDay === state.timeOfDay)
      .filter((exit) => !exit.condition || exit.condition(state));
    const placeTiles = visibleExits.map((exit, i) => {
      handlers["exit:" + i] = () => { takeExit(exit); };
      const cost = describeTimeCost(exit);
      return { label: exit.label, icon: "arrowRight", action: "exit:" + i, meta: cost ? cost.replace(" · ", "") : null };
    });
    if (placeTiles.length > 0) html += panel("Places", actionGrid(placeTiles), "arrowRight");
  }

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: takeExit
// All the actual travel logic, pulled out of the render function
// so it can be called from a tapped Places card rather than a
// bottom-of-screen button.
function takeExit(exit) {
  // Sleeping gets its own screen — it's the one action where a
  // lot happens at once and the player should see what.
  if (exit.opensSleepScreen) {
    state.mode = "sleep";
    render();
    return;
  }

  if (exit.effect) exit.effect(state);

  const previousLocation = state.location;
  state.location = exit.to;

  const justReturnedToCamp = locations[exit.to].isCamp && !locations[previousLocation].isCamp;
  if (justReturnedToCamp) {
    // An expedition is a whole day: out at first light, back
    // after dark, regardless of how much you actually did.
    setTimeOfDay(state, "night");
    state.expeditionActive = false;
    disbandExpedition(state);
  }

  if (exit.to !== previousLocation) {
    onLocationChangeHooks.forEach((hook) => hook(state));
  }

  if (justReturnedToCamp) {
    // nothing further — the day is already spent
  } else if (exit.setTimeOfDay) {
    setTimeOfDay(state, exit.setTimeOfDay);
  } else if (exit.advancesTime) {
    advanceTime(state, typeof exit.advancesTime === "number" ? exit.advancesTime : 1);
  }

  saveToLocalStorage();
  render();
}


// FUNCTION: pickTalkLine
// Picks one random line from whichever relationship-tier pool
// currently applies. Falls back down through lower tiers if the
// exact tier has no pool defined, so an npc doesn't need every
// tier filled in — only the ones worth writing.
function pickTalkLine(state, npcId) {
  const npc = npcs[npcId];
  if (!npc.talkPools) return "\"...\"";

  const tierOrder = ["Devoted", "Close", "Friendly", "Acquainted", "Wary"];
  const currentTier = describeRelationship(state, npcId);
  const startAt = tierOrder.indexOf(currentTier);

  for (let i = startAt; i < tierOrder.length; i++) {
    const pool = npc.talkPools[tierOrder[i]];
    if (pool && pool.length > 0) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }
  return "\"...\"";
}

// FUNCTION: renderDialogue
// Draws whatever conversation node the player is currently on.
function renderDialogue() {
  const npc = npcs[state.dialogue.npcId];

  // FIRST MEETING: recruitable npcs are added to the roster the
  // moment you talk to them at all — there's no separate "ask
  // them to join" step anymore. This is that one-time
  // introduction, shown instead of their normal start text.
  if (npc.recruitable && !isInRoster(state, npc.id) && state.dialogue.node === "start") {
    recruitToRoster(state, npc.id);
    setScene(
      `${npc.name}: "Good to properly meet you."\n\n${npc.name} is now available to bring on expeditions — assemble one from camp when you're ready.`,
      [makeChoiceButton("Continue", () => {
        render(); // redraw normally now that they're on the roster
      })]
    );
    return;
  }

  // ===========================================================
  // THE UNIFORM START MENU
  // ===========================================================
  // Every NPC gets the SAME set of options, assembled here from
  // what they actually offer. Hand-authoring `choices` per
  // character is what produced dead buttons, duplicated Gift
  // entries and options that dumped you back to the world map —
  // each one written slightly differently and none of them
  // tested.
  //
  // An NPC now only needs `lines`. Anything extra (a shop, a
  // commission board) is detected, not declared twice.
  if (state.dialogue.node === "start" && !state.dialogue.customStart) {
    const line = pickContextualLine(state, npc.id, "idle");
    let opener = line ? line.text
      : (npc.talkPools ? pickTalkLine(state, npc.id) : "\"Mm.\"");
    // Say plainly when someone is ill and what it means, until
    // they have their own lines for it (context selfSick).
    if (typeof isSick === "function" && isSick(state, npc.id)) {
      const left = state.npcStatus[npc.id].until - state.day;
      const subj = { "he/him": "He", "she/her": "She" }[npc.pronouns] || "They";
      opener += `\n\n${npc.firstName || npc.name} is ill and resting, ${describeRecoveryTime(state, left)}. ${subj} can't work or go on expeditions until then, and any work ${subj.toLowerCase()} ${subj === "They" ? "were" : "was"} doing is paused.`;
    }

    const buttons = [];

    // TALK — always present, always first.
    buttons.push(makeChoiceButton("Talk", () => {
      state.dialogue.node = "__topics"; render();
    }, "speaks"));

    // SERVICES — only if the character's own dialogue defines
    // that node, so a cook with a pot gets one and a hunter
    // doesn't get an empty shop.
    const services = [
      { node: "shop", label: npc.shopLabel || "See what they have" }
    ];
    services.forEach((s) => {
      if (npc.dialogue && npc.dialogue[s.node]) {
        buttons.push(makeChoiceButton(s.label, () => {
          state.dialogue.node = s.node; render();
        }, "opens"));
      }
    });

    // WORK — only at their bench, in working hours, and only if
    // their trade has jobs. A job is started in person.
    const ctx = typeof buildConversationContext === "function" ? buildConversationContext(state, npc.id) : {};
    const onJob = state.commissions[npc.id] || getProjectFor(state, npc.id);
    if ((ctx.atWorkplace || onJob) && typeof getJobsFor === "function" && (getJobsFor(state, npc.id).length > 0 || onJob)) {
      buttons.push(makeChoiceButton("Ask", () => {
        state.dialogue.node = "__jobs"; render();
      }, "opens"));
    }

    // GIFT — engine-side for everyone. Exactly once.
    buttons.push(makeChoiceButton("Give a gift", () => {
      state.dialogue.node = "gift"; render();
    }, "opens"));

    buttons.push(makeChoiceButton("Step away", () => {
      state.dialogue = null;
      state.mode = state.run ? "dungeon" : "explore";
      render();
    }, "subtle"));

    setScene(`${npc.name}: ${opener}`, buttons);
    return;
  }

  // --- TOPIC MENU ---
  // Rather than one "Talk" button producing a random line, you
  // pick a SUBJECT. What they'll say about it depends on how
  // well they know you, which turns the regard ladder into
  // something you do rather than something that happens.
  if (state.dialogue.node === "__topics") {
    const topics = getAvailableTopics(state, npc.id);
    const buttons = topics.map((t) =>
      makeChoiceButton(t.label + (t.advancesTime ? " \u23F1" : ""), () => {
        const line = pickContextualLine(state, npc.id, t.id);
        state.dialogue.node = "__answer";
        state.dialogue.answer = line ? line.text : "\"Mm.\"";
        if (t.advancesTime) {
          advanceTime(state, 1);
          adjustRelationship(state, npc.id, 1, "conversation");
        }
        render();
      }, "speaks"));

    // Say what ISN'T available, so a short list reads as "not
    // yet" rather than as the game being empty.
    const locked = Object.keys(conversationTopics)
      .filter((id) => !topics.some((t) => t.id === id))
      .filter((id) => getRelationship(state, npc.id) < conversationTopics[id].minRegard);

    buttons.push(makeChoiceButton("Back", () => {
      state.dialogue.node = "start"; render();
    }, "subtle"));

    setSceneHtml(
      panel(npc.firstName || npc.name, prose("What do you want to talk about?")
        + (locked.length > 0
          ? `<div class="card-body">${icon("lock")}There are things they won't discuss with you yet.</div>`
          : ""), "people", "accent"),
      buttons, {});
    return;
  }

  // --- AN ANSWER ---
  if (state.dialogue.node === "__answer") {
    setSceneHtml(
      panel(npc.firstName || npc.name,
        prose(state.dialogue.answer), "people"),
      [
        makeChoiceButton("Ask something else", () => {
          state.dialogue.node = "__topics"; render();
        }, "speaks"),
        makeChoiceButton("That's all", () => {
          state.dialogue = null; state.mode = "explore"; render();
        }, "subtle")
      ], {});
    return;
  }

  // A special node name handled by the engine rather than
  // written in data/npcs.js — every npc gets the gift menu for
  // free, the same way `recruitable` gives them a join option.
  if (state.dialogue.node === "gift") {
    renderGiftMenu();
    return;
  }
  if (state.dialogue.node === "__jobs") { renderJobList(); return; }
  if (state.dialogue.node === "__jobConfirm") { renderJobConfirm(); return; }

  // A missing node used to throw and leave the screen half-built
  // with dead buttons. Fall back to "start", then to a generated
  // node, so a content error degrades instead of breaking.
  let node = npc.dialogue && npc.dialogue[state.dialogue.node];
  if (!node || typeof node !== "object") {
    // Unknown node: back to the uniform start menu, never to a
    // hand-authored start node (which is what produced the
    // doubled Give a gift).
    state.dialogue.node = "start";
    state.dialogue.customStart = false;
    renderDialogue();
    return;
  }
  if (!node || typeof node !== "object") {
    node = {
      text: npc.name + " has nothing more to say just now.",
      choices: []
    };
  }

  // `node.text` is USUALLY just a string. But we also allow it
  // to be a FUNCTION that takes `state` and returns a string —
  // this is what makes relationship-aware dialogue possible
  // (see tomBlacksmith's "start" node in data/npcs.js, which
  // checks getRelationship() to decide what to say).
  // `typeof x === "function"` asks JS "is this a function, or
  // just a plain value?" — lets us support both without
  // breaking every OTHER npc that still just uses plain text.
  const text = typeof node.text === "function" ? node.text(state) : node.text;

  // `node.choices` can ALSO be a function now, same idea as
  // `text` — useful when the AVAILABLE choices (or their
  // labels/prices) need to depend on state, like Tom's shop
  // offering a discount once relationship is high enough (see
  // data/npcs.js). Most nodes still just use a plain array.
  const choiceList = typeof node.choices === "function" ? node.choices(state) : node.choices;

  // `.map(...)` is like `.forEach`, but instead of just running
  // code per item, it BUILDS A NEW ARRAY out of what each call
  // returns. Here: turn each choice object into a real button,
  // collecting them all into the `buttons` array in one step.
  // COLOURING RULE: a choice that OPENS somewhere — a shop, the
  // gift menu, another screen — is filled. A choice that merely
  // says something or acts in place is outlined. These were
  // coloured at random before, which made the fill meaningless.
  // The target key is `next` in most content and `node` in some.
  // A choice that leads to a LIST of things — a shop, the gift
  // menu, a commission board — is filled; one that just says
  // something is outlined.
  const MENU_NODES = ["gift", "shop", "wares", "trade", "craft",
    "commission", "commissions", "teach", "services"];

  const opensSomething = (choice) => {
    if (choice.mode) return true;
    const target = choice.next || choice.node;
    return MENU_NODES.indexOf(target) !== -1;
  };

  const buttons = choiceList.map((choice) =>
    // Time cost goes ON the label, same as exits — which
    // conversations cost you hours should never be a surprise.
    makeChoiceButton(choice.label + describeTimeCost(choice), () => {
      if (choice.effect) choice.effect(state);

      // `mode` on a choice switches to a whole different screen
      // (like the therapist's readout), rather than moving to
      // another dialogue node. Same idea as `actions` on a
      // location. Checked before `next`, and returns early
      // because the conversation is over at that point.
      if (choice.mode) {
        state.mode = choice.mode;
        state.dialogue = null;
        saveToLocalStorage();
        render();
        return;
      }

      // Same setTimeOfDay/advancesTime pattern as exits above —
      // lets a CONVERSATION choice move the clock too, e.g.
      // "Chat for a while" ticking forward one period.
      if (choice.setTimeOfDay) {
        setTimeOfDay(state, choice.setTimeOfDay);
      } else if (choice.advancesTime) {
        advanceTime(state, typeof choice.advancesTime === "number" ? choice.advancesTime : 1);
      }

      // `choice.next` is USUALLY just a string, same as `text`
      // above — but it can also be a FUNCTION of state, and
      // crucially, it's evaluated AFTER `effect` has already
      // run. That's what lets a choice's destination depend on
      // whether the effect actually succeeded (e.g. whether a
      // purchase went through) — see the "Buy Iron Sword"
      // choice in data/npcs.js for a real example.
      const nextNode = typeof choice.next === "function" ? choice.next(state) : choice.next;

      // `=== null` checks for an exact match against `null`
      // (not just "empty" or "false" — genuinely the value null).
      if (nextNode === null || nextNode === "__leave") {
        state.dialogue = null;
        state.mode = state.run ? "dungeon" : "explore"; // conversation over
      } else {
        state.dialogue.node = nextNode; // jump to the next dialogue node
      }
      saveToLocalStorage();
      render();
    }, opensSomething(choice) ? "opens" : "speaks")
  );

  // NOTE: there is deliberately no join/expedition button here.
  // Joining happens automatically the first time you meet someone
  // (see the top of this function), and mustering happens at the
  // town centre — a dead status line in every conversation was
  // just noise.

  setScene(`${npc.name}: ${text}`, buttons);
}

// FUNCTION: renderJobList
// What this person could make, and what they are on now.
function renderJobList() {
  const npc = npcs[state.dialogue.npcId];
  const buttons = [];
  let text = "";

  const active = state.commissions[npc.id];
  const proj = getProjectFor(state, npc.id);
  if (active) {
    const prog = getCommissionProgress(state, npc.id);
    text = `"The ${prog.job.name.toLowerCase()}? ${prog.daysRemaining} more day${prog.daysRemaining === 1 ? "" : "s"}. Don't lean on anything."`;
    buttons.push(makeChoiceButton({ title: "Stop the work", meta: "nothing spent comes back" }, () => {
      cancelJob(state, npc.id);
      state.dialogue.node = "start"; saveToLocalStorage(); render();
    }, "danger"));
  } else if (proj) {
    const left = proj.project.daysRequired - proj.project.daysWorked;
    text = `"I'm on the ${buildings[proj.buildingId].name.toLowerCase()} for the colony. ${left} more day${left === 1 ? "" : "s"}. Anything for you waits until then."`;
  } else {
    text = `"What do you need?"`;
    getJobsFor(state, npc.id).forEach((jobId) => {
      const job = commissions[jobId];
      const check = canStartJob(state, npc.id, jobId);
      buttons.push(makeChoiceButton({ title: job.name, meta: `${job.cost}g · ${getCommissionDays(state, jobId)} days${check.ok ? "" : " · " + check.reason}` }, () => {
        state.dialogue.job = jobId;
        state.dialogue.node = "__jobConfirm"; render();
      }, check.ok ? "opens" : "subtle"));
    });
  }
  buttons.push(makeChoiceButton("Back", () => { state.dialogue.node = "start"; render(); }, "subtle"));
  setScene(`${npc.name}: ${text}`, buttons);
}

// FUNCTION: renderJobConfirm
// Everything the job will take, before anything is spent: days,
// gold, materials, who it occupies and until when, and that
// cancelling returns nothing. Nothing starts without this screen.
function renderJobConfirm() {
  const npc = npcs[state.dialogue.npcId];
  const job = commissions[state.dialogue.job];
  const days = getCommissionDays(state, state.dialogue.job);
  const check = canStartJob(state, npc.id, state.dialogue.job);
  const req = job.requirements || {};

  let body = prose(job.blurb || "");
  body += statRow("coin", "Cost", job.cost + " gold", canAfford(state, "gold", job.cost) ? "positive" : "danger");
  Object.keys(req.items || {}).forEach((itemId) => {
    const have = countItem(state, itemId);
    body += statRow("pack", items[itemId] ? items[itemId].name : itemId, `${have}/${req.items[itemId]} · used up`, have >= req.items[itemId] ? "positive" : "danger");
  });
  body += statRow("clock", "Time", `${days} day${days === 1 ? "" : "s"} of work`);
  body += statRow("person", "Occupies", `${npc.name} until Day ${state.day + days}`);
  body += statRow("warning", "If cancelled", "nothing comes back");
  body += statRow("check", "When done", `${items[job.rewardItem] ? items[job.rewardItem].name : job.rewardItem} goes to the stores`);
  if (!check.ok) body += `<div class="card-body">${icon("warning", "danger")}${esc(check.reason)}</div>`;

  const buttons = [];
  if (check.ok) {
    buttons.push(makeChoiceButton(`Begin (${job.cost}g, ${days} days)`, () => {
      startJob(state, npc.id, state.dialogue.job);
      state.dialogue.job = null;
      state.dialogue.node = "start";
      saveToLocalStorage(); render();
    }, "primary"));
  }
  buttons.push(makeChoiceButton("Back", () => { state.dialogue.node = "__jobs"; render(); }, "subtle"));
  setSceneHtml(panel(job.name, body, "hammer", check.ok ? "accent" : "danger"), buttons, {});
}

// FUNCTION: renderGiftMenu
// Lists every giftable item in the player's inventory. Built
// generically, so ANY npc can be given ANY gift item without
// per-character dialogue being written for it.
function renderGiftMenu() {
  const npc = npcs[state.dialogue.npcId];

  // Only items whose definition says `type: "gift"` show up.
  const giftable = state.inventory.filter((itemId) => items[itemId] && items[itemId].type === "gift");

  const buttons = giftable.map((itemId) => {
    const item = items[itemId];
    return makeChoiceButton(`Give ${item.name} (worth ${item.value})`, () => {
      // Base affection scales with the item's value, so an
      // expensive gift is inherently worth more than a cheap
      // one even before traits get involved. Traits then
      // multiply THAT — which is why a materialistic npc reacts
      // dramatically to a pricey gift and barely notices a
      // cheap one.
      // Base scales with the item's value, plus whatever the
      // colony's weavers add — better craft makes better gifts.
      // Their actual taste matters now, and giving a gift is how
      // you find out what it is — see systems/profile.js.
      const reaction = recordGiftReaction(state, npc.id, itemId);
      const base = Math.max(1, Math.round(
        (item.value / 5) * reaction.multiplier
      )) + getBuildingEffect(state, "weaversHut", "giftBonus");

      // adjustRelationship returns the amount ACTUALLY applied
      // after trait multipliers, so we can show the real number.
      const result = adjustRelationship(state, npc.id, base, "gift");

      // Remove one copy of the item from the inventory.
      // indexOf finds the first match; splice removes it.
      const index = state.inventory.indexOf(itemId);
      if (index !== -1) state.inventory.splice(index, 1);

      // Track it, and see if that pushed them into a new trait.
      const changes = bumpCounter(state, npc.id, "giftsReceived");

      let message = `You hand over the ${item.name}.\n\n${reaction.reaction}`;
      if (typeof pickBark === "function") {
        const bark = pickBark(state, npc.id, item.value >= 12 ? "giftedValuable" : "gifted") || (item.value >= 12 ? pickBark(state, npc.id, "gifted") : null);
        if (bark) message += `\n\n${npc.firstName || npc.name}: ${bark}`;
      }
      if (reaction.learned) message += "\n\n(You've learned something about their taste.)";
      if (result.message) message += `\n\n${result.message}`;
      changes.earned.forEach((traitId) => {
        message += `\n\n${npc.name} is becoming ${traits[traitId].name}.`;
      });
      changes.madePermanent.forEach((traitId) => {
        message += `\n\n${traits[traitId].name} has settled permanently into ${npc.name}.`;
      });

      setScene(message, [makeChoiceButton("Continue", () => {
        state.dialogue.node = "start";
        render();
      })]);
      saveToLocalStorage();
    });
  });

  buttons.push(makeChoiceButton("Back", () => {
    state.dialogue.node = "start";
    render();
  }, "subtle"));

  setScene(
    giftable.length > 0
      ? `What would you like to give ${npc.name}?`
      : `You don't have anything suitable to give ${npc.name} right now.`,
    buttons
  );
}

// FUNCTION: shortName
// First name only, for tight spaces like the turn order strip.
// Skips leading articles so "The Secretary" doesn't render as
// just "The".
function shortName(name) {
  const parts = name.split(" ").filter((p) => !/^(the|a|an)$/i.test(p));
  return parts[0] || name;
}

// FUNCTION: renderPartyManager
// The Secretary's party-roster screen at the Town Hall. Only
// lists NPCs who have agreed to travel with you at least once
// in person — `state.hasEverJoined` (systems/party.js) is what
// gates that. Recruiting someone the first time still has to
// happen face to face.
function renderPartyManager() {
  const buttons = [];

  // Object.keys on hasEverJoined gives the npc ids that have
  // ever agreed. `.filter` drops any that somehow no longer
  // exist in data/npcs.js (e.g. if you rename one later).
  const knownIds = Object.keys(state.roster).filter((id) => state.roster[id] && npcs[id]);

  if (knownIds.length === 0) {
    setScene(
      "The Secretary flips through an empty roster. \"Nobody's agreed to travel with you yet. Ask them yourself first — then I can arrange things from here.\"",
      []
    );
    return;
  }

  knownIds.forEach((npcId) => {
    const inParty = isInParty(state, npcId);
    const label = inParty
      ? `Stand down ${npcs[npcId].name}`
      : `Call up ${npcs[npcId].name}`;

    buttons.push(makeChoiceButton(label, () => {
      if (inParty) removeFromExpedition(state, npcId);
      else addToExpedition(state, npcId);
      saveToLocalStorage();
      render();
    }));
  });

  buttons.push();

  const roster = state.party.length > 0
    ? describeParty(state)
    : "Nobody is currently traveling with you.";

  // The Secretary's dossier: for each known companion, their
  // affection tier and current traits. This is where earned
  // traits become visible to the player — without a readout
  // like this, a trait quietly changing the math would just
  // feel like inconsistent behavior.
  const dossier = knownIds.map((npcId) => {
    const traitText = describeTraits(state, npcId) || "no notable traits";
    return `${npcs[npcId].name} — ${describeRelationship(state, npcId)} · ${traitText}`;
  }).join("\n");

  setScene(
    `The Secretary runs a finger down the roster.\n\n${roster}\n\n${dossier}\n\n(Up to ${getPartyLimit(state)} companions at a time.)`,
    buttons
  );
}

// FUNCTION: renderTherapy
// Wren's readout. Two screens in one: a list of who to ask
// about (when state.therapySubject is unset), then the detailed
// milestone breakdown for whoever was picked.
//
// This screen exists to make the trait system LEGIBLE. Every
// number it shows already drives the game silently — the point
// is that the player can finally see them.
function renderTherapy() {
  // --- Screen 1: pick a subject ---
  if (!state.therapySubject) {
    const subjects = Object.keys(npcs).filter((id) => id !== "wrenTheListener");
    const buttons = subjects.map((npcId) =>
      makeChoiceButton(`Ask about ${npcs[npcId].name}`, () => {
        state.therapySubject = npcId;
        render();
      })
    );
    buttons.push(makeChoiceButton("Leave", () => {
      state.mode = "explore";
      render();
    }));
    setScene("Wren folds her hands. \"Who's on your mind?\"", buttons);
    return;
  }

  // --- Screen 2: the breakdown for one person ---
  const npcId = state.therapySubject;
  const traitIds = getTraits(state, npcId);

  const lines = traitIds.map((traitId) => {
    // getTraitStatus (systems/traits.js) bundles up everything
    // about how this trait is held.
    const status = getTraitStatus(state, npcId, traitId);
    if (!status) return null;

    let line = `${status.trait.name} — ${status.trait.description}`;

    if (status.tier === "unique") {
      line += "\n   This is simply who they are. It will never change.";
    } else if (status.permanent) {
      line += "\n   Settled permanently into their character.";
    } else {
      // Temporary: show BOTH milestones — how to keep it, and
      // how it goes away.
      const toHarden = status.permanentAt - status.reinforcement;
      line += `\n   Still unsettled. ${toHarden} more reinforcement${toHarden === 1 ? "" : "s"} would make it permanent.`;
      if (status.daysUntilFade !== null) {
        line += ` Left alone, it fades in ${status.daysUntilFade} day${status.daysUntilFade === 1 ? "" : "s"}.`;
      }
    }
    return line;
  }).filter((line) => line !== null);

  const body = lines.length > 0
    ? lines.join("\n\n")
    : "\"Nothing much has taken root in them yet. Give it time.\"";

  const buttons = [
    makeChoiceButton("Ask about someone else", () => {
      state.therapySubject = null;
      render();
    }),
    makeChoiceButton("Leave", () => {
      state.therapySubject = null;
      state.mode = "explore";
      render();
    })
  ];

  setScene(`Wren considers ${npcs[npcId].name}.\n\n${body}`, buttons);
}

// -----------------------------------------------------------
// 3. SAVE / LOAD
// -----------------------------------------------------------
// `localStorage` is a small key-value storage box the browser
// gives every website. It only stores STRINGS, which is why we
// convert our state object to/from JSON text.
const SAVE_KEY = "wanderers-log-save"; // the "key" our save is filed under

function saveToLocalStorage() {
  // JSON.stringify turns a JS object into a text string, e.g.
  // { hp: 20 } becomes the literal text '{"hp":20}'.
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function loadFromLocalStorage() {
  const raw = localStorage.getItem(SAVE_KEY); // returns null if nothing saved yet
  if (raw) {
    // `Object.assign({}, a, b)` creates a NEW object, copies
    // everything from `a` into it, then copies everything from
    // `b` on top (b wins on any matching key). We use it here
    // instead of a plain replace so that if a system gets added
    // LATER (like the `day` field from systems/time.js), an
    // OLDER save made before that system existed still ends up
    // with a sensible default instead of `undefined` — the
    // default from `state` fills the gap, and only the fields
    // the save actually has get overwritten.
    state = Object.assign({}, state, JSON.parse(raw));
  }
}

// --- Manual export/import (a real downloadable .json file) ---

// This line finds the "Export Save" button (from index.html)
// and registers what happens when it's clicked.
function exportSave() {
  // A "Blob" is raw file data living in memory. We're building
  // one out of our state, formatted as pretty-printed JSON text
  // (the `null, 2` just adds indentation for readability).
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });

  // Turns that in-memory blob into a temporary URL the browser
  // can treat like a real file link.
  const url = URL.createObjectURL(blob);

  // Build an invisible <a> (link) element, point it at that
  // URL, and immediately click it ourselves via code — this is
  // the standard JS trick for triggering a file download.
  const a = document.createElement("a");
  a.href = url;
  a.download = "wanderers-log-save.json"; // suggested filename
  a.click();

  URL.revokeObjectURL(url);
}

// Every screen reachable FROM the menu — tapping Menu while in
// any of these acts like an "unpause," dropping straight back to
// the world, rather than only working from the top menu page.
const MENU_MODES = [
  "menu", "settings", "partyscreen", "inventory", "skilltree", "character",
  "armour", "wellbeing", "bondchart", "classchange", "savemenu", "debug",
  "editor", "resources", "colony"
];

document.getElementById("gear").onclick = () => {
  if (NAV_LOCKED.indexOf(state.mode) !== -1) return;
  if (MENU_MODES.indexOf(state.mode) !== -1) {
    closeMenu(); // "unpause" — back to wherever you were before
    return;
  }
  state.menuReturn = state.mode;
  state.mode = "menu";
  render();
};

// This runs when the user actually picks a file in that
// native file picker (the "change" event on a file input).
document.getElementById("file-input").onchange = (event) => {
  const file = event.target.files[0]; // the file they picked (files is an array, [0] = first one)
  if (!file) return; // `return` here just exits the function early if nothing was picked

  const reader = new FileReader(); // browser tool for reading file contents
  reader.onload = () => {
    // `reader.result` holds the text once reading finishes.
    state = JSON.parse(reader.result);
    setupClassLevels(state);
    saveToLocalStorage();
    render();
  };
  reader.readAsText(file); // kicks off the (asynchronous) read; onload fires when it's done
};


// NOTE: this file does NOT call loadFromLocalStorage() or
// render() itself anymore — that now happens in main.js,
// which loads LAST (see index.html). That gives every system
// file (systems/time.js, systems/relationships.js, and
// whatever you add later) a chance to set up its default state
// fields and register its hooks BEFORE the very first screen
// gets drawn.
