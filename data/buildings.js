// ===========================================================
// BUILDINGS (colony infrastructure)
// ===========================================================
// You landed on an uninhabited island with a handful of people
// and whatever fit in the boats. Every structure starts at
// level 0 — meaning "not built, making do" — and each upgrade
// changes BOTH what it looks like and what it actually does.
//
// STRUCTURE:
//   levelNames[level]   — WHAT THE PLAYER SEES IT CALLED. Levels
//                         themselves are hidden: a building just
//                         becomes a different thing as it grows,
//                         which reads as a place rather than a
//                         number going up.
//   subUpgrades         — optional extras bought separately from
//                         the main progression, each gated behind
//                         a minimum level.
//   descriptions[level] — the longer prose. Index 0 is the
//                         make-do state before anything is built.
//   costs[n]            — gold to go from level n to level n+1.
//   buildDays[n]        — DAYS OF WORK that upgrade takes. Work
//                         only progresses on days the assigned
//                         crew is actually in the colony — take
//                         them on an expedition and the project
//                         stalls, exactly like a commission.
//   requiredJobs        — which CLASS has to be assigned before
//                         work can start at all.
//                         So costs.length is the max level.
//   effects[level]      — the MECHANICAL benefit at that level.
//                         Must have one more entry than costs,
//                         matching descriptions.
//
// Other systems read effects via getBuildingEffect()
// (systems/buildings.js) — they never look at levels directly,
// so rebalancing happens entirely in this file.
// ===========================================================

const buildings = {

  // THE COMMAND TENT. Everything else in the colony gates on
  // this, so it has to exist as a real building — it didn't,
  // which meant every `requiresBuildings: { townHall: n }` check
  // measured against level 0 and hid seven buildings forever.
  townHall: {
    id: "townHall",
    name: "Command Tent",
    district: "landing",
    buildDays: [3, 6, 11],
    requiredJobs: ["quartermaster", "blacksmith"],
    levelNames: [
      "A table under canvas",
      "The Command Tent",
      "The Meeting House",
      "The Town Hall"
    ],
    shorts: [
      "a table under a canvas fly",
      "a command tent",
      "a meeting house",
      "a proper town hall"
    ],
    descriptions: [
      "A trestle table under a canvas fly, weighted at the corners with stones. Anyone who needs a decision made comes and stands at it until you look up.",
      "Canvas walls and a floor of split planks, with the table at the centre and lamps that stay lit after dark. Plans can be left out overnight now without blowing into the sea.",
      "A timber meeting house with a door that shuts. Arguments happen inside it and stay inside it, which is worth more than the lumber cost.",
      "A hall with a raised floor and proper shutters, built to outlast the people who raised it. The colony has begun to think of itself as permanent."
    ],
    costs: [0, 30, 90],
    resourceCosts: [{ wood: 10, stone: 4 }, { wood: 28, stone: 18 }, { wood: 50, stone: 40, iron: 10 }],
    // Raising it widens what the colony can attempt at all.
    effects: [
      { planningReach: 0 },
      { planningReach: 1 },
      { planningReach: 2 },
      { planningReach: 3 }
    ]
  },

  // THE PORT. Starts as nothing — a stretch of shingle where a
  // boat can be dragged up if the sea is kind. Until it's built
  // nobody can be sent for, which is what makes the first
  // upgrade feel like opening the world rather than a stat bump.
  port: {
    id: "port",
    name: "The Landing Beach",
    district: "landing",
    requiresBuildings: { townHall: 1 },
    buildDays: [4, 7, 12],
    requiredJobs: ["quartermaster"],
    levelNames: [
      "Open shingle",
      "The Rough Jetty",
      "The Stone Quay",
      "The Harbour"
    ],
    shorts: ["open shingle", "a rough jetty", "a stone quay", "a working harbour"],
    descriptions: [
      "A stretch of grey shingle where the boat was dragged up and left. At low tide you can walk out to where it grounded. Nothing could tie up here in weather.",
      "Posts driven into the shingle and planks laid across them, going out just far enough to reach water at half tide. It moves underfoot and everyone pretends not to notice.",
      "Cut stone laid to a proper edge, deep enough that a boat can come alongside without waiting on the tide. Word travels faster from a quay than a beach.",
      "A harbour arm curving out against the weather, with bollards and a crane. Ships come because there is somewhere for them to be."
    ],
    costs: [0, 40, 110],
    resourceCosts: [{ wood: 14, stone: 8 }, { wood: 30, stone: 26 }, { stone: 60, iron: 14 }],
    effects: [
      { passageSpeed: 0 },
      { passageSpeed: 1 },
      { passageSpeed: 2 },
      { passageSpeed: 3 }
    ]
  },

  waterSupply: {
    id: "waterSupply",
    buildDays: [2, 4, 7],
    requiredJobs: ["quartermaster"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "The Stream",
      "The Seep Pit",
      "The Well",
      "The Deep Well"
    ],
    name: "Water Supply",
    // Which district this belongs to. systems/districts.js
    // groups buildings by this, so a district's contents are
    // defined HERE rather than duplicated in two files.
    district: "landing",
    // Short noun phrases for embedding INSIDE a district's
    // description sentence, e.g. "water comes from {waterSupply}".
    // One per level, same indexing as descriptions/effects.
    shorts: [
      "a brackish inland stream",
      "a stone-lined seep pit",
      "a timbered well",
      "a deep stone well with a winch"
    ],
    descriptions: [
      "A slow stream runs inland, brown under the overhang and tasting of salt where it has no business tasting of anything. The colony drinks it because there is nothing else to drink, and there is always someone laid up.",
      "A shallow pit dug where the stream runs clearest, lined with flat stones hauled up from the shingle. The water settles overnight and comes out cold and almost sweet.",
      "A proper well, timber-lined and covered against the rain.",
      "A deep stone well with a winch and bucket. Clean water, year round, without thinking about it."
    ],
    costs: [0, 18, 55],
    resourceCosts: [{ stone: 6 }, { stone: 16, wood: 8 }, { stone: 32, iron: 6 }],
    // `restHeal` — how much HP resting at camp restores.
    // SUB-UPGRADES: bought separately from the main progression.
    // Each needs the building at `requiresLevel` first, and adds
    // its own effect on top of the level's effects.
    subUpgrades: {
      cistern: {
        id: "cistern", name: "Rain Cistern",
        description: "Catches the wet season. Resting restores more.",
        cost: 35, requiresLevel: 2, days: 4, effect: { restHeal: 4 }
      }
    },
    effects: [
      { restHeal: 2 },
      { restHeal: 5 },
      { restHeal: 9 },
      { restHeal: 14 }
    ]
  },

  palisade: {
    id: "palisade",
    buildDays: [3, 5, 9],
    requiredJobs: ["blacksmith"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "Open Ground",
      "The Brush Line",
      "The Palisade",
      "The Stone Wall"
    ],
    name: "Camp Defenses",
    district: "landing",
    shorts: [
      "open sand and no barrier at all",
      "a ring of brush and stakes",
      "a log palisade and gate",
      "mortared stone walls and a watch platform"
    ],
    descriptions: [
      "Open sand runs from the last tent to the treeline with nothing standing between. At night the wind comes off the water and the canvas cracks like something breaking, and people lie awake listening to it.",
      "A ring of dragged brush and sharpened stakes. Mostly symbolic, but it helps people sleep.",
      "A log palisade with a proper gate. The night noises stay outside now.",
      "Mortared stone walls and a watch platform. The camp finally feels like it intends to stay."
    ],
    // Early work is paid in effort and raw material rather than
    // coin — there is barely an economy yet, and gold from a
    // shipwreck buys nothing an island doesn't already have.
    costs: [0, 20, 60],
    resourceCosts: [{ wood: 8, stone: 4 }, { wood: 20, stone: 14 }, { wood: 40, stone: 30 }],
    // Optional MATERIALS on top of gold, indexed like costs —
    // null means that level needs no monster parts. Only some
    // upgrades want them; a palisade wants hide to weatherproof
    // it, a well doesn't.
    materials: [null, { wolfPelt: 3 }, { wolfPelt: 5, sinew: 3 }],
    // `overnightHeal` — HP recovered automatically each new day.
    // A safe camp means real rest.
    subUpgrades: {
      watchtower: {
        id: "watchtower", name: "Watchtower",
        description: "Someone always awake. The party sleeps easier.",
        cost: 45, requiresLevel: 2, days: 4,
        materials: { wolfPelt: 2, gildedAntler: 1 },
        effect: { overnightHeal: 3 }
      }
    },
    effects: [
      { overnightHeal: 0 },
      { overnightHeal: 2 },
      { overnightHeal: 4 },
      { overnightHeal: 7 }
    ]
  },

  tradingPost: {
    id: "tradingPost",
    buildDays: [2, 4, 8],
    requiredJobs: ["quartermaster"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "The Supply Crates",
      "The Driftwood Stall",
      "The Trading Post",
      "The Market Hall"
    ],
    name: "Trading Post",
    district: "landing",
    shorts: [
      "crates under a tarp",
      "a driftwood stall",
      "a timber trading post",
      "a covered market hall"
    ],
    descriptions: [
      "The crates came off the boat and never went anywhere after that, sitting under a tarp that pools water at one corner. Whatever you need is reliably at the bottom of the stack.",
      "A lean-to of driftwood and salvaged canvas, leaning companionably against the rocks. It isn't much, but things have a place now, and a place is the beginning of an inventory.",
      "A timber trading post with shelves and a counter.",
      "A covered market hall. Ships have started stopping here on purpose."
    ],
    costs: [0, 15, 50],
    resourceCosts: [{ wood: 6 }, { wood: 18, stone: 8 }, { wood: 35, stone: 20 }],
    // `priceDiscount` — gold knocked off purchases.
    subUpgrades: {
      kegStorage: {
        id: "kegStorage", name: "Keg Storage",
        description: "Somewhere to put the surplus. Raises how much food the colony can keep on hand.",
        cost: 30, requiresLevel: 1, days: 3, effect: { foodStorageCap: 40 }
      },
      scales: {
        id: "scales", name: "Certified Scales",
        description: "Nobody gets shorted. Better prices on everything.",
        cost: 50, requiresLevel: 2, days: 4, effect: { priceDiscount: 3 }
      }
    },
    effects: [
      { priceDiscount: 0 },
      { priceDiscount: 1 },
      { priceDiscount: 3 },
      { priceDiscount: 6 }
    ]
  },

  forge: {
    id: "forge",
    buildDays: [3, 6, 10],
    requiredJobs: ["blacksmith"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "The Fire Pit",
      "The Stump Anvil",
      "The Forge",
      "The Smithy"
    ],
    name: "Forge",
    district: "landing",
    shorts: [
      "a fire pit ringed with stones",
      "a stump anvil and crude bellows",
      "a roofed forge",
      "a full smithy running dawn to dusk"
    ],
    descriptions: [
      "Beach stones ringed around a pit, banked high enough to hold a working heat. Tom labours over it on his knees, and the swearing carries clear across the camp, though nobody remarks on it any more.",
      "A crude bellows and a stump anvil hauled off the ship.",
      "A roofed forge with a real anvil and a quenching trough.",
      "A full smithy, hot from dawn to dusk, with room for an apprentice."
    ],
    costs: [0, 25, 70],
    resourceCosts: [{ stone: 10, wood: 6 }, { stone: 24, iron: 4 }, { stone: 45, iron: 12 }],
    materials: [null, { goblinScrap: 4 }, { crudeBlade: 2, wraithsilver: 1 }],
    // `jobSpeedBonus` — days shaved off commissioned work
    // (see getEffectiveDaysRequired in systems/jobs.js).
    subUpgrades: {
      quenchingTrough: {
        id: "quenchingTrough", name: "Quenching Trough",
        description: "Proper tempering. Commissioned work finishes sooner.",
        cost: 40, requiresLevel: 2, days: 4, effect: { jobSpeedBonus: 1 }
      }
    },
    // A working forge refines scrap into usable iron.
    effects: [
      { jobSpeedBonus: 0, passiveIron: 0 },
      { jobSpeedBonus: 1, passiveIron: 1 },
      { jobSpeedBonus: 2, passiveIron: 2 },
      { jobSpeedBonus: 3, passiveIron: 4 }
    ]
  },

  housing: {
    id: "housing",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 2 },
    name: "Housing",
    // Demanding: the crew is off the board entirely while this
    // runs — no expeditions. Flagged up front in the preview.
    demanding: true,
    district: "residential",
    buildDays: [4, 8, 12],
    requiredJobs: ["blacksmith", "quartermaster"],
    levelNames: [
      "A cleared building site",
      "A handful of houses",
      "A proper street of houses",
      "Housing for the whole colony"
    ],
    shorts: [
      "an empty building site",
      "a handful of new houses",
      "a full street of houses",
      "housing enough for everyone"
    ],
    descriptions: [
      "Twine and stakes mark out rooms in the sand, room by room, in a hand that clearly enjoyed the planning. The lumber has not been cut and the hands have not been spared.",
      "A few real houses standing. Not everyone has one yet.",
      "A full street of houses. Most people have somewhere private to sleep now.",
      "Housing enough for the whole colony — nobody sleeps in the barracks who doesn't choose to."
    ],
    costs: [10, 60, 120],
    resourceCosts: [{ wood: 14, stone: 10 }, { wood: 32, stone: 24 }, { wood: 55, iron: 14 }],
    // `homeCapacity` — roughly how much of the colony has a real
    // home. Read by getHomeLocation (systems/schedules.js) —
    // once this building exists at all (level >= 1), companions'
    // night location shifts from the barracks to the Residences.
    effects: [
      { homeCapacity: 0 },
      { homeCapacity: 1 },
      { homeCapacity: 2 },
      { homeCapacity: 3 }
    ]
  },

  // ---------- ARTISAN ROW ----------
  // These belong to a district that doesn't exist at the start
  // of the game. They simply never appear until that district
  // is founded — systems/districts.js filters by unlocked
  // districts, so no extra gating logic is needed here.

  weaversHut: {
    id: "weaversHut",
    buildDays: [2, 5, 8],
    requiredJobs: ["quartermaster"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "The Bare Frames",
      "The Loom",
      "The Weaver's Hut",
      "The Weaving Hall"
    ],
    name: "Weaver's Hut",
    district: "artisanRow",
    shorts: [
      "bare frames with nothing on them",
      "a single working loom",
      "a weaver's hut turning out real cloth",
      "a weaving hall supplying the whole colony"
    ],
    descriptions: [
      "Loom frames lashed together from ship timber, still unstrung.",
      "One working loom, and someone patient enough to use it.",
      "A weaver's hut producing cloth good enough to trade.",
      "A weaving hall. What comes out of here is worth carrying home."
    ],
    costs: [0, 22, 60],
    resourceCosts: [{ wood: 8, stone: 4 }, { wood: 18, stone: 12 }, { wood: 34, iron: 6 }],
    // `giftBonus` — added to the base affection of any gift,
    // before trait multipliers. Better craft means better gifts.
    effects: [
      { giftBonus: 0 },
      { giftBonus: 1 },
      { giftBonus: 2 },
      { giftBonus: 4 }
    ]
  },

  kiln: {
    id: "kiln",
    buildDays: [3, 5, 9],
    requiredJobs: ["blacksmith"],
    // Per-level NAMES. The player never sees a level number —
    // the building simply becomes a different thing as it grows.
    levelNames: [
      "The Clay Pit",
      "The Turf Kiln",
      "The Kiln",
      "The Kiln Yard"
    ],
    name: "Kiln",
    district: "artisanRow",
    shorts: [
      "a cold clay pit",
      "a turf kiln",
      "a brick kiln in steady use",
      "a pair of kilns firing continuously"
    ],
    descriptions: [
      "A clay pit someone started digging and abandoned.",
      "A turf kiln that mostly works, when the wind cooperates.",
      "A brick kiln in steady use. Pots, tiles, whatever's needed.",
      "Two kilns firing continuously, with goods stacked for trade."
    ],
    costs: [0, 26, 70],
    resourceCosts: [{ wood: 10 }, { wood: 22, stone: 10 }, { wood: 40, iron: 8 }],
    // `tradeIncome` — gold arriving each new day from goods sold.
    subUpgrades: {
      dryingSheds: {
        id: "dryingSheds", name: "Drying Sheds",
        description: "Nothing cracks before firing. More goes to market.",
        cost: 40, requiresLevel: 2, days: 4, effect: { tradeIncome: 3 }
      }
    },
    // A kiln makes bricks — it should produce stone, not only
    // trade income.
    effects: [
      { tradeIncome: 0, passiveStone: 0 },
      { tradeIncome: 1, passiveStone: 2 },
      { tradeIncome: 3, passiveStone: 4 },
      { tradeIncome: 6, passiveStone: 7 }
    ]
  },

  // ---------- WORK SITES ----------
  // The class ladder: building the site to level 2 UNLOCKS the
  // trade (`unlocksClass`), and level 3 REQUIRES someone actually
  // practising it (`requiresClass`). Build gives you the role;
  // the role lets you build further. That order matters — if the
  // trade were required first, there'd be no way to get the
  // first one.
  quarrySite: {
    id: "quarrySite",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 1 },
    name: "Quarry",
    district: "landing",
    buildDays: [2, 5, 9],
    requiredJobs: ["blacksmith", "quartermaster"],
    unlocksClass: { atLevel: 2, classId: "miner" },
    requiresClass: { atLevel: 3, classId: "miner" },
    levelNames: ["A promising rockface", "The Cutting", "The Quarry", "The Deep Mine"],
    shorts: ["an untouched rockface", "a shallow cutting", "a working quarry", "a deep mine"],
    descriptions: [
      "The weather has stripped the turf back along the hillside so the stone shows through pale and close to the surface, near enough to work without much digging. Nobody has the hours to spare for it.",
      "A shallow cutting. Anyone with a few hours can bring something back.",
      "A working quarry with a cut face and proper spoil heaps. Somebody could make a trade of this.",
      "A deep mine following the seam down. It gives up things the surface never would."
    ],
    costs: [0, 20, 60],
    resourceCosts: [{ wood: 6, stone: 6 }, { stone: 20, wood: 10 }, { stone: 40, iron: 8 }],
    materials: [null, null, { chitinPlate: 3 }],
    // `gatherYield` scales what a few hours of hand-work returns;
    // `passiveStone` is what the site produces on its own once
    // there's a trade behind it.
    effects: [
      { gatherYield: 0, passiveStone: 0 },
      { gatherYield: 2, passiveStone: 0 },
      { gatherYield: 5, passiveStone: 2 },
      { gatherYield: 8, passiveStone: 6, passiveIron: 2 }
    ]
  },

  woodlotSite: {
    id: "woodlotSite",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 1 },
    name: "Woodlot",
    district: "landing",
    buildDays: [2, 4, 8],
    requiredJobs: ["blacksmith", "quartermaster"],
    // The woods are where she finds her seeds.
    unlocksClass: { atLevel: 2, classId: "botanist" },
    requiresClass: { atLevel: 3, classId: "botanist" },
    levelNames: ["Standing timber", "The Clearing", "The Woodlot", "The Managed Forest"],
    shorts: ["unworked standing timber", "a rough clearing", "a managed woodlot", "a properly managed forest"],
    descriptions: [
      "Standing timber close enough to camp that a felling crew could work without posting a watch. Nobody has been spared for it, and the trees go on growing indifferent to the shortage.",
      "A rough clearing. Enough to keep the fires going.",
      "A managed woodlot, cut on rotation so it doesn't run out.",
      "A forest managed properly — felled, replanted, and yielding more each season than the last."
    ],
    costs: [0, 15, 50],
    resourceCosts: [{ wood: 6 }, { wood: 18, stone: 8 }, { wood: 35, stone: 20 }],
    materials: [null, null, { wolfPelt: 4 }],
    effects: [
      { gatherYield: 0, passiveWood: 0 },
      { gatherYield: 2, passiveWood: 0 },
      { gatherYield: 5, passiveWood: 3 },
      { gatherYield: 8, passiveWood: 7 }
    ]
  },

  library: {
    id: "library",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 1 },
    name: "Library",
    district: "landing",
    buildDays: [3, 6, 10],
    requiredJobs: ["quartermaster", "listener"],
    levelNames: [
      "A crate of blank bindings",
      "The Shelf",
      "The Library",
      "The Archive"
    ],
    shorts: [
      "a crate of blank bindings",
      "a single shelf of books",
      "a proper library",
      "an archive worth the name"
    ],
    descriptions: [
      "Someone packed blank bindings on the mainland, hopeful about what might be worth recording. They are still crated and going soft at the corners, and whatever anyone here works out is carried in their head and nowhere else.",
      "One shelf, under a canvas roof. It's enough to keep a book dry, which is enough to start.",
      "A proper library. What this colony knows now outlives the people who learned it.",
      "An archive. Ships have started asking what's in it."
    ],
    costs: [8, 50, 100],
    resourceCosts: [{ wood: 12, stone: 8 }, { wood: 28, stone: 18 }, { wood: 48, iron: 10 }],
    materials: [null, { spunCloth: 3 }, { spunCloth: 6, wraithsilver: 1 }],
    // `tomeCapacity` gates how elaborate a tome can be written;
    // level 0 means no writing at all.
    effects: [
      { tomeCapacity: 0 },
      { tomeCapacity: 1 },
      { tomeCapacity: 2 },
      { tomeCapacity: 3 }
    ]
  },

  tailor: {
    id: "tailor",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 1 },
    name: "Tailor",
    district: "artisanRow",
    buildDays: [3, 6, 10],
    requiredJobs: ["quartermaster"],
    levelNames: [
      "A pile of hides",
      "A mending bench",
      "The Tailor's Shop",
      "The Clothworks"
    ],
    shorts: [
      "a pile of untreated hides",
      "a mending bench",
      "a working tailor's shop",
      "a clothworks turning out finished garments"
    ],
    descriptions: [
      "Hides stacked under a weighted tarp, stiffening as they wait for someone who knows how to turn a dead animal into something a person can wear.",
      "A bench, needles, and enough skill to keep clothes from falling apart.",
      "A proper tailor's shop. Garments made to fit, not just to cover.",
      "A clothworks. What comes out of here is better than anything that arrived on the boats."
    ],
    costs: [0, 30, 75],
    resourceCosts: [{ wood: 8 }, { wood: 18, stone: 6 }, { wood: 30, stone: 16 }],
    materials: [null, { wolfPelt: 3 }, { wolfPelt: 6, sinew: 4 }],
    // `clothingQuality` unlocks better clothing recipes;
    // `passiveCloth` is a slow trickle of usable material.
    effects: [
      { clothingQuality: 0 },
      { clothingQuality: 1, passiveCloth: 1 },
      { clothingQuality: 2, passiveCloth: 2 },
      { clothingQuality: 3, passiveCloth: 4 }
    ]
  },

  alchemist: {
    id: "alchemist",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 2 },
    name: "Alchemist",
    district: "artisanRow",
    buildDays: [4, 7, 11],
    requiredJobs: ["listener", "quartermaster"],
    levelNames: [
      "A drying rack",
      "A herbalist's corner",
      "The Alchemist's Bench",
      "The Apothecary"
    ],
    shorts: [
      "a bare drying rack",
      "a herbalist's corner",
      "an alchemist's bench",
      "a full apothecary"
    ],
    descriptions: [
      "Herbs hung in bunches from a line of twine, drying slowly, and nobody in the colony entirely certain which of them matter and which were picked out of hope.",
      "Someone has started sorting the useful from the merely bitter.",
      "A working bench of tinctures and salves. People come here before expeditions now.",
      "An apothecary. Whatever the ruins throw at you, there's likely something here for it."
    ],
    costs: [0, 35, 80],
    resourceCosts: [{ wood: 8, stone: 4 }, { wood: 20, stone: 10 }, { wood: 34, iron: 6 }],
    materials: [null, { sinew: 2 }, { gildedAntler: 1, wolfFang: 3 }],
    // `remedyQuality` gates healing recipes; `passiveHerbs` is
    // the slow gather that accumulates without an expedition.
    effects: [
      { remedyQuality: 0 },
      { remedyQuality: 1, passiveHerbs: 1 },
      { remedyQuality: 2, passiveHerbs: 2 },
      { remedyQuality: 3, passiveHerbs: 3 }
    ]
  },

  farm: {
    id: "farm",
    // Gated behind the town hall — nothing organised gets built
    // before there's somewhere to organise it from.
    requiresBuildings: { townHall: 1 },
    name: "Farm",
    district: "farmland",
    // Adding land does not stop growing on the land you have.
    blocksUse: false,
    buildDays: [3, 6, 10],
    requiredJobs: ["quartermaster"],
    levelNames: [
      "Broken ground",
      "The Kitchen Plots",
      "The Farm",
      "The Terraces"
    ],
    shorts: [
      "broken ground, not yet planted",
      "a few kitchen plots",
      "a working farm",
      "terraced fields running down to the water"
    ],
    descriptions: [
      "Turned earth lying in empty rows, waiting on seed that hasn't been sorted. The soil came up black and crumbling under the spade, which is better than anyone dared hope for.",
      "Kitchen plots — enough to supplement what's foraged, not to live on.",
      "A working farm. The colony no longer eats only what it can carry back.",
      "Terraced fields. There is surplus now, and surplus is the beginning of everything else."
    ],
    costs: [0, 40, 90],
    resourceCosts: [{ wood: 10, stone: 6 }, { wood: 24, stone: 16 }, { wood: 42, iron: 8 }],
    unlocksClass: { atLevel: 2, classId: "farmer" },
    requiresClass: { atLevel: 3, classId: "farmer" },
    // `passiveFood` is the whole point — food arriving every day
    // without anyone making an expedition for it.
    effects: [
      { passiveFood: 0 },
      { passiveFood: 3 },
      { passiveFood: 7 },
      { passiveFood: 13 }
    ]
  },

  // HOW TO ADD A NEW BUILDING:
  // 1. Add a key with id / name.
  // 2. `descriptions` needs ONE MORE entry than `costs` —
  //    index 0 is always the "not built yet" state.
  // 3. `effects` must have the same length as `descriptions`.
  // 4. Pick an effect NAME, then read it wherever it matters via
  //    getBuildingEffect(state, "<id>", "<effectName>").
  // 5. Set `district` to an id from data/districts.js, and give
  //    it `shorts` (one phrase per level) so it can be woven
  //    into that district's description.

};
