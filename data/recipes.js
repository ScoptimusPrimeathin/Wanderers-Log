// Each recipe declares its `workshop` (which building's menu it
// appears in) and a `rarity` used for sorting and colour. A
// recipe is HIDDEN until every material it needs has been seen
// at least once — see systems/discovery.js. That way the forge
// list grows as you explore rather than presenting everything
// up front.
// ===========================================================
// CRAFTING RECIPES
// ===========================================================
// Monster-Hunter-shaped progression: you don't buy better gear,
// you kill something and wear it. Each recipe consumes materials
// from monster loot (and sometimes colony resources), and needs
// a forge of a given level — so combat progression and colony
// building pull on each other rather than running in parallel.
// ===========================================================

const recipes = {

  peltCloak: {
    id: "peltCloak",
    workshop: "tailor", rarity: "common",
    name: "Pelt Cloak",
    produces: "peltCloak",
    requiresForgeLevel: 1,
    materials: { wolfPelt: 2, sinew: 1 },
    resources: { gold: 10 }
  },

  fangedSpear: {
    id: "fangedSpear",
    workshop: "forge", rarity: "uncommon",
    name: "Fanged Spear",
    produces: "fangedSpear",
    requiresForgeLevel: 2,
    materials: { wolfFang: 2, crudeBlade: 1 },
    resources: { gold: 20, iron: 3 }
  },

  sinewBoots: {
    id: "sinewBoots",
    workshop: "forge", rarity: "common",
    name: "Sinew-Bound Boots",
    produces: "sinewBoots",
    requiresForgeLevel: 1,
    materials: { sinew: 3, wolfPelt: 1 },
    resources: { gold: 12 }
  },

  layeredCoat: {
    id: "layeredCoat",
    workshop: "tailor", rarity: "uncommon",
    name: "Layered Coat",
    produces: "layeredCoat",
    requiresForgeLevel: 0,
    // Some recipes belong to a different building than the forge.
    requiresBuilding: { tailor: 2 },
    materials: { spunCloth: 3, wolfPelt: 2 },
    resources: { gold: 18 }
  },

  travelersHood: {
    id: "travelersHood",
    workshop: "tailor", rarity: "common",
    name: "Traveler's Hood",
    produces: "travelersHood",
    requiresForgeLevel: 0,
    requiresBuilding: { tailor: 1 },
    materials: { spunCloth: 2, sinew: 1 },
    resources: { gold: 12 }
  },

  tonicOfNerve: {
    id: "tonicOfNerve",
    workshop: "alchemist", rarity: "common",
    name: "Tonic of Nerve",
    produces: "tonicOfNerve",
    requiresForgeLevel: 0,
    requiresBuilding: { alchemist: 1 },
    materials: { driedHerbs: 3 },
    resources: { gold: 8 }
  },

  longcoat: {
    id: "longcoat", workshop: "tailor", rarity: "rare", name: "Wolfhide Longcoat", produces: "longcoat",
    requiresForgeLevel: 0, requiresBuilding: { tailor: 2 },
    materials: { wolfPelt: 5, sinew: 3 }, resources: { gold: 40 }
  },
  wolfhideCap: {
    id: "wolfhideCap", workshop: "tailor", rarity: "common", name: "Wolfhide Cap", produces: "wolfhideCap",
    requiresForgeLevel: 0, requiresBuilding: { tailor: 1 },
    materials: { wolfPelt: 2 }, resources: { gold: 14 }
  },
  woolLeggings: {
    id: "woolLeggings", workshop: "tailor", rarity: "common", name: "Wool Leggings", produces: "woolLeggings",
    requiresForgeLevel: 0, requiresBuilding: { tailor: 1 },
    materials: { spunCloth: 2 }, resources: { gold: 9 }
  },

  leatherApron: {
    id: "leatherApron", workshop: "tailor", rarity: "common", name: "Leather Apron", produces: "leatherApron",
    requiresForgeLevel: 0, requiresBuilding: { tailor: 1 },
    materials: { wolfPelt: 2, sinew: 1 }, resources: { gold: 12 }
  },
  guildSleeves: {
    id: "guildSleeves", workshop: "tailor", rarity: "uncommon", name: "Guild Sleeves", produces: "guildSleeves",
    requiresForgeLevel: 0, requiresBuilding: { tailor: 2 },
    materials: { spunCloth: 3 }, resources: { gold: 18 }
  },
  quarryBoots: {
    id: "quarryBoots", workshop: "tailor", rarity: "uncommon", name: "Quarry Boots", produces: "quarryBoots",
    requiresForgeLevel: 1, requiresBuilding: { tailor: 1 },
    materials: { wolfPelt: 2, chitinPlate: 1 }, resources: { gold: 15 }
  },

  emberbrandBlade: {
    id: "emberbrandBlade", workshop: "forge", rarity: "rare", name: "Emberbrand Blade", produces: "emberbrandBlade",
    requiresForgeLevel: 2, materials: { crudeBlade: 2, boneDust: 2 },
    resources: { gold: 45, iron: 4 }
  },
  tidewornSpear: {
    id: "tidewornSpear", workshop: "forge", rarity: "rare", name: "Tideworn Spear", produces: "tidewornSpear",
    requiresForgeLevel: 2, materials: { wolfFang: 3, sinew: 2 },
    resources: { gold: 40, iron: 3 }
  },
  stormcallerRod: {
    id: "stormcallerRod", workshop: "forge", rarity: "rare", name: "Stormcaller Rod", produces: "stormcallerRod",
    requiresForgeLevel: 2, materials: { wraithsilver: 1, boneDust: 3 },
    resources: { gold: 50, iron: 2 }
  },
  quarryHammer: {
    id: "quarryHammer", workshop: "forge", rarity: "rare", name: "Quarry Hammer", produces: "quarryHammer",
    requiresForgeLevel: 2, materials: { chitinPlate: 3, crudeBlade: 1 },
    resources: { gold: 44, stone: 8 }
  },

  // HOW TO ADD A RECIPE:
  // 1. Add an entry naming what it `produces` (an item id).
  // 2. List `materials` (monster drops) and any `resources`
  //    (gold/stone/iron/food).
  // 3. Set requiresForgeLevel to gate it behind colony progress.

};
