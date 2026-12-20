// ===========================================================
// COLONY MILESTONES
// ===========================================================
// Colony capabilities are NOT skill tree nodes. They unlock
// automatically once enough total investment has accumulated in
// a trade — across everyone who has ever practised it.
//
// WHY NOT NODES: a colony capability is only ever needed ONCE.
// As a tree node it sat there redundantly for every additional
// person of that class, and offered nothing to someone switching
// into the trade after it was already learned. As a milestone it
// fires once, permanently, and further investment in that trade
// goes toward the NEXT milestone instead of a dead option.
//
// `atPoints` counts skill points spent in that class by ALL npcs,
// including progress banked from a previous class change — the
// expertise existed, so it counts.
//
// Thresholds are deliberately high — ranks mean a companion can
// absorb far more points than before, and a milestone should
// represent a trade genuinely mastered rather than dabbled in.
//
// Reaching the threshold only makes a tome AVAILABLE TO WRITE.
// Someone then has to sit down and spend `writingDays` doing it,
// uninterrupted, using `materials`. Later tomes take longer and
// need rarer stock. A library building is required before any of
// it is possible.
// ===========================================================

const milestones = {

  // ---------- BLACKSMITH ----------
  fasterCommissions: {
    id: "fasterCommissions",
    classId: "blacksmith",
    atPoints: 6,
    writingDays: 1,
    materials: { spunCloth: 1 },
    name: "On Efficient Smithing",
    announce: "The forge has learned to waste less. Commissioned work will finish sooner from now on."
  },
  advancedCommissions: {
    id: "advancedCommissions",
    classId: "blacksmith",
    atPoints: 16,
    writingDays: 2,
    materials: { spunCloth: 2, boneDust: 1 },
    name: "Beyond the Blade",
    announce: "Work beyond simple weapons is within the colony's reach now."
  },
  ruinsteelCommissions: {
    id: "ruinsteelCommissions",
    classId: "blacksmith",
    atPoints: 28,
    writingDays: 3,
    materials: { spunCloth: 3, wraithsilver: 1 },
    requiresEvent: "foundRuinMetal",
    name: "Notes on Ruinsteel",
    announce: "Whatever the old builders used, someone here has finally worked out how to work it."
  },

  // ---------- QUARTERMASTER ----------
  cheaperProjects: {
    id: "cheaperProjects",
    classId: "quartermaster",
    atPoints: 6,
    writingDays: 1,
    materials: { spunCloth: 1 },
    name: "The Colony Ledger",
    announce: "Somebody is finally keeping the books. Building projects will cost less."
  },
  viewStatGrowth: {
    id: "viewStatGrowth",
    classId: "quartermaster",
    atPoints: 12,
    writingDays: 2,
    materials: { spunCloth: 2, driedHerbs: 2 },
    name: "A Practical Anatomy",
    announce: "Enough has been learned about how people grow to write it down properly."
  },
  colonyRecords: {
    id: "colonyRecords",
    classId: "quartermaster",
    atPoints: 20,
    writingDays: 2,
    materials: { spunCloth: 3 },
    name: "The Standing Accounts",
    announce: "Exact figures at last — what this colony eats, makes, and spends, written down."
  },
  cheaperDistricts: {
    id: "cheaperDistricts",
    classId: "quartermaster",
    atPoints: 30,
    writingDays: 3,
    materials: { spunCloth: 4, gildedAntler: 1 },
    name: "On Laying Ground",
    announce: "Surveying has become a practice rather than guesswork. New districts cost less to found."
  },

  // ---------- MINER ----------
  deeperSeams: {
    id: "deeperSeams", classId: "miner", atPoints: 8,
    writingDays: 2, materials: { spunCloth: 2, chitinPlate: 1 },
    name: "On Reading Stone",
    announce: "Where the seams run, and how to follow them. Quarry output improves."
  },
  oreRefining: {
    id: "oreRefining", classId: "miner", atPoints: 18,
    writingDays: 3, materials: { spunCloth: 3, boneDust: 2 },
    name: "The Refining of Ore",
    announce: "Raw stone can be worked into usable metal now, rather than traded away."
  },

  // ---------- BOTANIST ----------
  // (Ids kept from the Forester so any saved library entries
  // still resolve.)
  sustainableCutting: {
    id: "sustainableCutting", classId: "botanist", atPoints: 8,
    writingDays: 2, materials: { spunCloth: 2, driedHerbs: 2 },
    name: "A Field Guide to the Island",
    announce: "What grows here, what it does, and what it does not want done to it."
  },
  trailcraft: {
    id: "trailcraft", classId: "botanist", atPoints: 18,
    writingDays: 2, materials: { spunCloth: 3, heartwood: 2 },
    name: "Remedies of the Hedgerow",
    announce: "Salves and poultices from things that grow within a morning's walk."
  },

  // ---------- FARMER ----------
  seedSelection: {
    id: "seedSelection", classId: "farmer", atPoints: 8,
    writingDays: 2, materials: { spunCloth: 2, driedHerbs: 2 },
    name: "On Seed and Season",
    announce: "Which seed for which ground. The fields give up more each season."
  },
  preserving: {
    id: "preserving", classId: "farmer", atPoints: 18,
    writingDays: 3, materials: { spunCloth: 3, driedHerbs: 4 },
    name: "The Keeping of Food",
    announce: "Salting, drying, and cellaring. Far less of the harvest is lost."
  },

  // ---------- LISTENER ----------
  revealTraits: {
    id: "revealTraits",
    classId: "listener",
    atPoints: 6,
    writingDays: 1,
    materials: { spunCloth: 1 },
    name: "On Reading People",
    announce: "The signs by which character can be read are written down. You can see what people are now."
  },
  bondChart: {
    id: "bondChart",
    classId: "listener",
    atPoints: 14,
    writingDays: 2,
    materials: { spunCloth: 2, driedHerbs: 1 },
    name: "The Social Map",
    announce: "Someone has mapped how this colony's people actually regard one another."
  },
  removeTraits: {
    id: "removeTraits",
    classId: "listener",
    atPoints: 22,
    writingDays: 2,
    materials: { spunCloth: 3, driedHerbs: 3 },
    name: "On Unsettled Minds",
    announce: "There is a method now for talking someone out of a habit before it hardens."
  },
  raisedAffectionCap: {
    id: "raisedAffectionCap",
    classId: "listener",
    atPoints: 32,
    writingDays: 3,
    materials: { spunCloth: 4, gildedAntler: 1 },
    name: "Deeper Understanding",
    announce: "How far trust can be built, with patience. The ceiling has moved."
  }

  // HOW TO ADD A MILESTONE:
  // 1. Add an entry with classId and atPoints.
  // 2. Optionally gate on requiresEvent (a world flag).
  // 3. Check for it anywhere with libraryHas(state, "<id>") —
  //    milestones codify into the library exactly like before,
  //    so every existing consumer keeps working unchanged.

};
