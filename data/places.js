// ===========================================================
// PLACES — the tree the town is walked as
// ===========================================================
// Every camp location sits in a tree: root → district → building
// → room. The centre of the screen lists what is BELOW you (and
// what you can do where you stand); the nav row lists your
// SIBLINGS when you are inside a building; the red slot goes UP.
//
//   root      The Landing. Nav: Rest. Slot: disabled.
//   district  A part of the camp. Centre: its buildings. Slot: root.
//   building  Somewhere you go in. Centre: its rooms, its actions.
//             Slot: the district.
//   room      Inside a building. Centre: this room's actions.
//             Nav: Entrance + the other rooms. Slot: LEAVES the
//             building (to the district), not the room.
//   site      A work site outside camp (quarry, woodlot, the ruin
//             gate). Behaves like a building with no rooms.
//
// `condition(state)` hides a place entirely until it holds.
// `exits` in data/locations.js are no longer read for places in
// this tree; the Rest exit on the root is the one exception.
//
// Ids are the EXISTING location ids. Rooms are new locations
// declared at the bottom of this file so they carry descriptions
// and actions like any other location.
// ===========================================================

const PLACE_TREE = {
  townHub:          { kind: "root" },

  // --- around camp (the "landing" district, which IS the root) ---
  townHall:         { parent: "townHub", kind: "building" },
  tavern:           { parent: "townHub", kind: "building" },
  secretaryCottage: { parent: "townHub", kind: "building" },
  port:             { parent: "townHub", kind: "building" },
  forge:            { parent: "townHub", kind: "building" },
  quarry:           { parent: "townHub", kind: "site" },
  woodlot:          { parent: "townHub", kind: "site" },
  ruinGate:         { parent: "townHub", kind: "site" },

  // --- districts, as they are founded ---
  artisanRow:       { parent: "townHub", kind: "district", condition: (s) => isDistrictUnlocked(s, "artisanRow") },
  residences:       { parent: "townHub", kind: "district", condition: (s) => isDistrictUnlocked(s, "residential") },
  farmland:         { parent: "townHub", kind: "district", condition: (s) => isDistrictUnlocked(s, "farmland") },

  library:          { parent: "artisanRow", kind: "building", condition: (s) => getBuildingLevel(s, "library") >= 1 },

  // --- rooms ---
  tentMap:          { parent: "townHall", kind: "room" },
  tentLedger:       { parent: "townHall", kind: "room" },
  tentTally:        { parent: "townHall", kind: "room" },
  libShelves:       { parent: "library", kind: "room" },
  libDesk:          { parent: "library", kind: "room" }
};

function getPlaceNode(locationId) { return PLACE_TREE[locationId] || null; }
function getPlaceParent(locationId) { const n = PLACE_TREE[locationId]; return n && n.parent ? n.parent : null; }
function getPlaceKind(locationId) { const n = PLACE_TREE[locationId]; return n ? n.kind : null; }
function getPlaceChildren(state, locationId) {
  return Object.keys(PLACE_TREE).filter((id) => {
    const n = PLACE_TREE[id];
    return n.parent === locationId && (!n.condition || n.condition(state)) && locations[id];
  });
}
function getPlaceSiblings(state, locationId) {
  const p = getPlaceParent(locationId);
  return p ? getPlaceChildren(state, p).filter((id) => id !== locationId) : [];
}
// The building a room belongs to (or the place itself if it is
// not a room). Used by the header and the leave slot.
function getPlaceBuilding(locationId) {
  return getPlaceKind(locationId) === "room" ? getPlaceParent(locationId) : locationId;
}

// ===========================================================
// NEW LOCATIONS: rooms and the ruin gate
// ===========================================================
Object.assign(locations, {

  ruinGate: {
    id: "ruinGate",
    name: "The Ruin Entry",
    theme: "town",
    isCamp: true,
    description: "A worked stone archway at the edge of the trees, half-swallowed by roots. This is what everyone came for. Expeditions muster here and go in at first light.",
    npcs: [],
    exits: []
  },

  tentMap: {
    id: "tentMap",
    name: "The Map Table", short: "Map table",
    theme: "town", isCamp: true,
    description: "A salvaged hatch cover on two crates, with the camp drawn on it in charcoal and redrawn every time something goes up.",
    npcs: [],
    actions: [{ label: "Town improvements", mode: "townhall" }],
    exits: []
  },
  tentLedger: {
    id: "tentLedger",
    name: "The Ledger", short: "Ledger",
    theme: "town", isCamp: true,
    description: "The colony's rules, such as they are, written on the inside of a crate lid.",
    npcs: [],
    actions: [{ label: "Governance", mode: "ordinances" }],
    exits: []
  },
  tentTally: {
    id: "tentTally",
    name: "The Tally", short: "Tally",
    theme: "town", isCamp: true,
    description: "Notches and tick marks. What each place made this week, if anyone remembered to count.",
    npcs: [],
    actions: [{ label: "Production report", mode: "production" }],
    exits: []
  },

  libShelves: {
    id: "libShelves",
    name: "The Lore Shelves", short: "Shelves",
    theme: "town", isCamp: true,
    description: "Whatever has been found, copied, or remembered, in no order anyone has agreed on.",
    npcs: [],
    actions: [{ label: "Read the shelves", mode: "library" }],
    exits: []
  },
  libDesk: {
    id: "libDesk",
    name: "The Reading Desk", short: "Desk",
    theme: "town", isCamp: true,
    description: "One desk, one lamp. Where a person sits down to learn a trade they didn't arrive with.",
    npcs: [],
    actions: [{ label: "Classes and promotion", mode: "classchange" }],
    exits: []
  }
});

// The command tent and the library hand their actions to their
// rooms, so the entrance shows the rooms and nothing else.
locations.townHall.actions = [];
locations.library.actions = [];

