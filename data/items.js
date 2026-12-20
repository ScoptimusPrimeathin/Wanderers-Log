// ===========================================================
// ITEMS
// ===========================================================
// Like monsters.js, this is just data — no functions. Items
// live in `state.inventory` as plain strings (their key names,
// like "ironSword"). This file is the lookup table other code
// uses to turn that string into actual stats.
// ===========================================================

const items = {

  // ---------- PROMOTION MEDALS (v119) ----------
  // Used up when someone is promoted into a new class. Bronze for
  // Tier 1, Silver for Tier 2, Gold for Tier 3 (data/promotions.js).
  // They come from chests and from the first kill of a boss.
  medalBronze: {
    id: "medalBronze", name: "Bronze Promotion Medal", type: "medal", value: 0,
    description: "Lets someone be promoted into a Tier 1 trade. It is used up when they are."
  },
  medalSilver: {
    id: "medalSilver", name: "Silver Promotion Medal", type: "medal", value: 0,
    description: "Lets someone be promoted into a Tier 2 trade. It is used up when they are."
  },
  medalGold: {
    id: "medalGold", name: "Gold Promotion Medal", type: "medal", value: 0,
    description: "Lets someone be promoted into a Tier 3 trade. It is used up when they are."
  },


  ironSword: {
    id: "ironSword",
    name: "Iron Sword",
    // `value` is what this item is worth as a GIFT. Gift
    // affection scales with it (see the gift dialogue in
    // data/npcs.js), which is what makes a "materialistic"
    // trait meaningfully different from a flat bonus.
    value: 15,
    slots: ["weapon"], // equipment slot — see systems/equipment.js
    // Every weapon carries an element, and every plain swing with
    // it lands as that element. Plain iron is exactly that: plain.
    element: "none",

    // `type` is just a label WE invented to describe what kind
    // of item this is. Nothing in JS itself understands
    // "weapon" — it only matters because combat.js later checks
    // for it (see: playerAttackPower in combat.js).
    type: "weapon",
    strengthBonus: 3
  },

  healingHerb: {
    id: "healingHerb",
    name: "Healing Herb",
    type: "consumable",
    value: 3,
    heal: 6

    // Note: nothing currently "uses" a consumable item like
    // this one yet — that's a good next feature to build:
    // an inventory screen with a "Use" button that applies
    // `heal` to `state.hp` and removes the item from
    // `state.inventory`.
  },

  wildflowers: {
    id: "wildflowers",
    name: "Bunch of Wildflowers",
    type: "gift",
    value: 5
  },

  silverLocket: {
    id: "silverLocket",
    name: "Silver Locket",
    type: "gift",
    slots: ["accessory"],
    accessoryBonus: 0, // pure sentiment — no combat effect
    value: 30
  },

  leatherVest: {
    id: "leatherVest",
    name: "Leather Vest",
    type: "clothing",
    slots: ["upperOuter"],
    defenseBonus: 2,
    value: 12
  },

  quickeningCharm: {
    id: "quickeningCharm",
    name: "Quickening Charm",
    type: "accessory",
    slots: ["accessory"],
    dexterityBonus: 1,
    value: 18
  },

  workerCap: {
    id: "workerCap",
    name: "Worker's Cap",
    type: "clothing",
    slots: ["head"],
    willpowerBonus: 1,
    value: 6,
    armourSkills: ["wellWorn"]
  },

  // WORK CLOTHING: poor in a fight, genuinely good at a trade.
  // The tradeoff isn't which outfit to wear today — an NPC is
  // either working or exploring, never both — it's whether this
  // person is worth taking out at all.
  leatherApron: {
    id: "leatherApron", name: "Leather Apron", type: "clothing",
    slots: ["upperOuter"], defenseBonus: 1, value: 16,
    armourSkills: ["steadyApron", "measuredCut"]
  },
  guildSleeves: {
    id: "guildSleeves", name: "Guild Sleeves", type: "clothing",
    slots: ["upperInner"], willpowerBonus: 2, value: 20,
    armourSkills: ["scholarsSleeves", "patientHands"]
  },
  quarryBoots: {
    id: "quarryBoots", name: "Quarry Boots", type: "clothing",
    slots: ["feet"], defenseBonus: 2, dexterityBonus: -1, value: 14,
    armourSkills: ["wellWorn", "gatherersEye"]
  },

  woolShirt: {
    id: "woolShirt",
    name: "Wool Shirt",
    type: "clothing",
    slots: ["upperInner"],
    value: 5
  },

  woolLeggings: {
    id: "woolLeggings", name: "Wool Leggings", type: "clothing",
    slots: ["lowerInner"], defenseBonus: 1, willpowerBonus: 1, value: 8
  },

  canvasTrousers: {
    id: "canvasTrousers",
    name: "Canvas Trousers",
    type: "clothing",
    slots: ["lowerOuter"],
    defenseBonus: 1,
    value: 7
  },

  // ---------- MONSTER MATERIALS ----------
  // Dropped by monsters, consumed by recipes. No direct use —
  // their whole purpose is being crafted into something.

  wolfPelt: {
    id: "wolfPelt", name: "Wolf Pelt", type: "material", value: 4
  },
  wolfFang: {
    id: "wolfFang", name: "Wolf Fang", type: "material", value: 6
  },
  sinew: {
    id: "sinew", name: "Sinew", type: "material", value: 3
  },
  goblinScrap: {
    id: "goblinScrap", name: "Goblin Scrap", type: "material", value: 3
  },
  crudeBlade: {
    id: "crudeBlade", name: "Crude Blade", type: "material", value: 8
  },

  chitinPlate: {
    id: "chitinPlate", name: "Chitin Plate", type: "material", value: 9
  },
  boneDust: {
    id: "boneDust", name: "Bone Dust", type: "material", value: 7
  },

  heartwood: {
    id: "heartwood", name: "Heartwood", type: "material", value: 35
  },

  // ---- STONE — the quarry's rare finds ----
  // Nothing stone-type existed before, so quarrying could only
  // ever yield bulk stone. These are what a good run turns up.
  flint: {
    id: "flint", name: "Flint", type: "material", value: 8,
    description: "Takes an edge and strikes a spark. Common, if you look."
  },
  ironSeam: {
    id: "ironSeam", name: "Seam Iron", type: "material", value: 22,
    description: "Iron still in the rock. Better than anything that came off the boat."
  },
  geode: {
    id: "geode", name: "Geode", type: "material", value: 50,
    description: "Rough outside. Nobody knows what's in it until somebody cracks it."
  },

  // Rare quarry drops — the payoff for catching something that
  // was trying to leave. Used by the best recipes and by a few
  // building upgrades.
  gildedAntler: {
    id: "gildedAntler", name: "Gilded Antler", type: "material", value: 45
  },
  wraithsilver: {
    id: "wraithsilver", name: "Wraithsilver", type: "material", value: 60
  },

  // Produced passively by colony buildings (systems/production.js)
  // rather than dropped by monsters.
  spunCloth: {
    id: "spunCloth", name: "Spun Cloth", type: "material", value: 5
  },
  driedHerbs: {
    id: "driedHerbs", name: "Dried Herbs", type: "material", value: 4
  },

  // ---------- ELEMENTAL WEAPONS ----------
  // The element on a weapon is the main way a character carries
  // one into a fight, so these are the real "build" choice.

  emberbrandBlade: {
    id: "emberbrandBlade", name: "Emberbrand Blade", type: "weapon",
    slots: ["weapon"], strengthBonus: 4, value: 42,
    element: "ember",
    armourSkills: ["keenLined"]
  },
  tidewornSpear: {
    id: "tidewornSpear", name: "Tideworn Spear", type: "weapon",
    slots: ["weapon"], strengthBonus: 3, accuracyBonus: 2, value: 40,
    element: "tide"
  },
  stormcallerRod: {
    id: "stormcallerRod", name: "Stormcaller Rod", type: "weapon",
    slots: ["weapon"], strengthBonus: 2, accuracyBonus: 3, willpowerBonus: 2, value: 46,
    element: "storm"
  },
  quarryHammer: {
    id: "quarryHammer", name: "Quarry Hammer", type: "weapon",
    slots: ["weapon"], strengthBonus: 6, dexterityBonus: -1, value: 44,
    element: "stone",
    armourSkills: ["ironbacked"]
  },

  // ---------- CRAFTED GEAR ----------

  peltCloak: {
    id: "peltCloak", name: "Pelt Cloak", type: "clothing",
    slots: ["upperOuter"], defenseBonus: 3, willpowerBonus: 1, value: 22,
    setId: "wolfhide",
    resistances: { verdant: 2, ember: -1 },
    armourSkills: ["warmLined"]
  },

  // MULTI-SLOT: an oversized coat covering both outer layers.
  // Strong on its own, but it costs you the lower-outer slot
  // entirely — coverage traded against flexibility.
  longcoat: {
    id: "longcoat", name: "Wolfhide Longcoat", type: "clothing",
    slots: ["upperOuter", "lowerOuter"],
    defenseBonus: 6, willpowerBonus: 2, dexterityBonus: -1, value: 48,
    setId: "wolfhide",
    resistances: { verdant: 3, tide: 2, ember: -2 },
    armourSkills: ["warmLined", "ironbacked"]
  },

  wolfhideCap: {
    id: "wolfhideCap", name: "Wolfhide Cap", type: "clothing",
    slots: ["head"], defenseBonus: 2, accuracyBonus: 1, value: 18,
    setId: "wolfhide",
    resistances: { verdant: 1 },
    armourSkills: ["quietSoled", "focusUp"]
  },
  fangedSpear: {
    id: "fangedSpear", name: "Fanged Spear", type: "weapon",
    slots: ["weapon"], strengthBonus: 5, accuracyBonus: 1, value: 30,
    element: "verdant", // wolf fang — it carries the forest with it
    armourSkills: ["bloodedge"]
  },
  sinewBoots: {
    id: "sinewBoots", name: "Sinew-Bound Boots", type: "clothing",
    slots: ["feet"], dexterityBonus: 2, value: 20,
    setId: "wolfhide",
    resistances: { verdant: 1, storm: -1 },
    armourSkills: ["surefooted", "focusUp"]
  },

  // Tailor and alchemist output — the artisan wing's payoff.
  layeredCoat: {
    id: "layeredCoat", name: "Layered Coat", type: "clothing",
    slots: ["upperOuter"], defenseBonus: 4, willpowerBonus: 2, value: 34,
    armourSkills: ["deepPocketed", "wellFitted", "focusUp"]
  },
  travelersHood: {
    id: "travelersHood", name: "Traveler's Hood", type: "clothing",
    slots: ["head"], willpowerBonus: 2, accuracyBonus: 1, value: 26,
    armourSkills: ["gatherersEye"]
  },
  tonicOfNerve: {
    id: "tonicOfNerve", name: "Tonic of Nerve", type: "consumable",
    heal: 12, value: 18
  },

  workBoots: {
    id: "workBoots",
    name: "Work Boots",
    type: "clothing",
    slots: ["feet"],
    dexterityBonus: 1,
    value: 9
  }

};
