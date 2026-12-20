// ===========================================================
// SYSTEM: ECONOMY
// ===========================================================
// This is the ONE place that knows how to check, spend, and
// earn any resource. Before this file existed, "can I afford
// this?" was written out by hand in three different places
// (data/npcs.js, game.js's town hall, combat.js's gold drops) —
// which meant three places to remember to update if the rule
// ever changed, and three places that could quietly drift out
// of sync with each other.
//
// `state.resources` is a plain object, NOT a single `gold`
// number — that's what makes adding a second resource later
// (wood, reputation, whatever) just a matter of adding one more
// key here, rather than duplicating this whole file.
// ===========================================================

// Same "own my slice of state" pattern as systems/time.js and
// systems/relationships.js. `state.resources || {...}` means:
// keep whatever's already there (e.g. loaded from a save), or
// start fresh with these defaults if there's nothing yet.
state.resources = state.resources || {
  gold: 5,
  wood: 0,
  stone: 0,
  iron: 0,
  food: 10
};

// Storage caps — gold stays uncapped (it's abstract wealth, not
// a physical pile), but raw materials and food sit in real
// storage that can overflow. Buildings raise these via
// `storageCap` effects (see getResourceCap below), the same
// pattern as every other building effect in the game.
const BASE_STORAGE_CAP = { wood: 80, stone: 60, iron: 40, food: 50 };

// FUNCTION: getResourceCap
// Returns null for anything with no cap (gold) — callers treat
// null as "unlimited."
function getResourceCap(state, resource) {
  if (!(resource in BASE_STORAGE_CAP)) return null;
  let cap = BASE_STORAGE_CAP[resource];
  // Any building can contribute a "<resource>StorageCap" effect,
  // e.g. tradingPost's kegStorage sub-upgrade adds to foodStorageCap.
  Object.keys(buildings).forEach((buildingId) => {
    cap += getBuildingEffect(state, buildingId, resource + "StorageCap");
  });
  return cap;
}

// FUNCTION: canAfford
// Just answers a yes/no question — doesn't change anything.
// `state.resources[resource] || 0` handles a resource that
// doesn't exist yet at all (treats it as 0), same trick used
// throughout the other data files.
function canAfford(state, resource, amount) {
  return (state.resources[resource] || 0) >= amount;
}

// FUNCTION: spendResource
// Every purchase in the game should call THIS instead of
// touching `state.resources.gold` directly. It does the
// affordability check itself, and tells the caller whether it
// actually worked (via the `true`/`false` it returns), so the
// caller knows whether to also hand over the item/building/etc.
function spendResource(state, resource, amount) {
  if (!canAfford(state, resource, amount)) {
    return false; // too poor — caller should do nothing further
  }
  state.resources[resource] -= amount;
  return true; // purchase succeeded — caller can proceed
}

// FUNCTION: addResource
// The earning side — combat gold drops, quest rewards, etc.
// all funnel through here instead of writing `state.resources.gold += x`
// by hand in multiple files.
function addResource(state, resource, amount) {
  const cap = getResourceCap(state, resource);
  const next = (state.resources[resource] || 0) + amount;
  state.resources[resource] = cap !== null ? Math.min(next, cap) : next;
}

// NOTE ON OLD SAVES: if you already have a save from before this
// file existed, it will have a flat `gold` field instead of
// `resources.gold`, and won't be automatically migrated — since
// this is still early in development, the simplest move is to
// hit "Reset Game" once after adding this file, rather than
// writing one-time migration code for a save format that only
// you have ever used.

// WHERE TO TAKE THIS NEXT: once you add a second resource, any
// UI that shows resources (see the status bar code in game.js)
// will need a line added for it too — that part doesn't
// automatically generalize, since each resource might want a
// different icon/label/position on screen.
