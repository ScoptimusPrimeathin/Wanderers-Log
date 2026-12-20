// Loaded AFTER data/buildings.js (it reads building level names).
// ===========================================================
// BUILDINGS AS PLACES
// ===========================================================
// Every building with a district becomes somewhere you can stand
// once it exists. The location takes its name and description
// from the building's current level, so it changes as it grows,
// and it sits in the tree under its district. Buildings that
// already have a hand-written location (forge, library, port,
// townHall) are left alone.
// ===========================================================

const BUILDING_PLACES = {
  //            parent         kind        actions when standing there
  tradingPost: { parent: "townHub",    kind: "building" },
  waterSupply: { parent: "townHub",    kind: "site" },
  housing:     { parent: "residences", kind: "building" },
  tailor:      { parent: "artisanRow", kind: "building", actions: [{ label: "Work at the tailor's", mode: "crafting", workshop: "tailor" }] },
  weaversHut:  { parent: "artisanRow", kind: "building" },
  kiln:        { parent: "artisanRow", kind: "building" },
  alchemist:   { parent: "artisanRow", kind: "building" },
  farm:        { parent: "farmland",   kind: "site" }
};

Object.keys(BUILDING_PLACES).forEach((bid) => {
  if (locations[bid]) return;             // hand-written one wins
  const spec = BUILDING_PLACES[bid];
  const b = buildings[bid];
  if (!b) return;
  locations[bid] = {
    id: bid,
    theme: "town", isCamp: true,
    get name() { const lvl = getBuildingLevel(state, bid); return (b.levelNames && b.levelNames[lvl]) || b.name; },
    description: (s) => {
      const lvl = getBuildingLevel(s, bid);
      return (b.descriptions && b.descriptions[lvl]) || b.description || `The ${b.name.toLowerCase()}.`;
    },
    npcs: [],
    actions: spec.actions || [],
    exits: []
  };
  PLACE_TREE[bid] = {
    parent: spec.parent, kind: spec.kind,
    // Visible once built; the trading post's crates are there from day one.
    condition: (s) => getBuildingLevel(s, bid) >= (bid === "tradingPost" ? 0 : 1)
  };
});
