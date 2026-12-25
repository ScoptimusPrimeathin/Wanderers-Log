// ===========================================================
// THE DESCENT
// ===========================================================
// The main dungeon: a cave that goes down rather than across.
// Structured as FLOORS, each its own room graph, linked by a
// stair you have to find.
//
// The shape of the progression is deliberate. The first floors
// are plain earth and common creatures — legible, so the player
// learns the systems on familiar ground. Deeper floors stop
// being a cave at all: flooded halls, a shaft of floating
// stone, a cavern that refracts. The strangeness is the reward
// for going down, and it arrives only once the fundamentals
// are second nature.
//
// A floor declares its own theme, encounter table and budget
// cap, so difficulty and tone move together.
// ===========================================================

const descentFloors = [

  // ---------- 1-3: EARTH ----------
  {
    id: "f1", depth: 1, name: "The Upper Workings", theme: "dungeon",
    blurb: "Hand-cut passages just below the arch. Somebody worked here once.",
    encounterTable: {
      baseChance: 0.11, perStepIncrease: 0.09,
      budgetCap: 30, maxEnemies: 4,
      roster: ["scrubHound", "goblin"], rare: []
    },
    entrance: "stairhead",
    rooms: {
      stairhead: { id: "stairhead", name: "The Stairhead", x: 1, y: 2, dangerMultiplier: 0.7,
        description: "The steps end on a floor of packed earth, and the daylight ends with them. Someone widened this passage by hand a long time ago; the tool marks are still there under the damp.",
        exits: { north: "crossPassage" } },
      crossPassage: { id: "crossPassage", name: "Cross Passage", x: 1, y: 1, dangerMultiplier: 1,
        description: "Two passages meet at an awkward angle, as though the second was cut by people who didn't know about the first.",
        exits: { south: "stairhead", east: "spoilHeap", west: "seepWall" } },
      spoilHeap: { id: "spoilHeap", name: "The Spoil Heap", x: 2, y: 1, dangerMultiplier: 1.1,
        description: "Broken rock piled waist-high against the wall, sorted once and then abandoned mid-sort.",
        exits: { west: "crossPassage" },
        point: { id: "spoil", type: "gather", name: "Pick through the spoil",
          resource: "stone", amount: [5, 9], uses: 2,
          flavor: "Whoever sorted this left the good stone behind, which suggests they left in a hurry." } },
      seepWall: { id: "seepWall", name: "The Seep Wall", x: 0, y: 1, dangerMultiplier: 1,
        description: "Water comes through the rock here in a slow sheet, running down into a channel someone cut to catch it.",
        exits: { east: "crossPassage" },
        point: { id: "seepIron", type: "gather", name: "Break out the ore",
          resource: "iron", amount: [3, 6], uses: 2,
          flavor: "Iron has stained the wall red-brown where the water runs." } },
      firstStair: { id: "firstStair", name: "The First Stair", x: 1, y: 0, dangerMultiplier: 1.2,
        description: "A stair cut into the floor, spiralling down out of the reach of any light you brought.",
        exits: { south: "crossPassage" },
        descends: true }
    },
    zones: [{ id: "upper", rooms: ["crossPassage", "spoilHeap", "seepWall"],
      ambient: "The air is close and smells of turned earth." }]
  },

  {
    id: "f2", depth: 2, name: "The Long Gallery", theme: "dungeon",
    blurb: "The workings open into something older and better made.",
    encounterTable: {
      baseChance: 0.13, perStepIncrease: 0.1,
      budgetCap: 44, maxEnemies: 5,
      roster: ["goblin", "direWolf", "ruinCrawler"], rare: ["hoardWraith"]
    },
    entrance: "galleryFoot",
    rooms: {
      galleryFoot: { id: "galleryFoot", name: "Foot of the Stair", x: 1, y: 2, dangerMultiplier: 0.8,
        description: "The rough cutting stops here and something else begins. The walls are dressed stone, fitted without mortar, and they run on past where you can see.",
        exits: { north: "gallery" } },
      gallery: { id: "gallery", name: "The Long Gallery", x: 1, y: 1, dangerMultiplier: 1.1,
        description: "A hall long enough that sound arrives back changed. Columns march away into the dark at regular intervals, and every one of them is carved.",
        exits: { south: "galleryFoot", east: "brokenArch", west: "sealedDoor", north: "secondStair" },
        chest: { id: "galleryChest", name: "Open the strongbox", item: "medalBronze",
          flavor: "A strongbox wedged behind a column, its lock long since rusted through. Inside, wrapped in oilcloth, is a medal." } },
      brokenArch: { id: "brokenArch", name: "The Broken Arch", x: 2, y: 1, dangerMultiplier: 1.2,
        description: "An arch has come down across this side passage, and something has since made a home in the gap beneath it.",
        exits: { west: "gallery" },
        trigger: { id: "archDen", once: true,
          text: "Bones, picked clean and stacked with something close to care. Not all of them are animal." } },
      sealedDoor: { id: "sealedDoor", name: "The Sealed Door", x: 0, y: 1, dangerMultiplier: 1,
        description: "A door of the same pale stone as the walls, without handle or hinge, fitted so closely you can't work a blade into the seam.",
        exits: { east: "gallery" },
        point: { id: "doorStudy", type: "examine", name: "Study the door",
          flavor: "The seam runs unbroken all the way round. Whatever opens this was not meant to be carried by hand.",
          setsFlag: "sawSealedDoor" } },
      secondStair: { id: "secondStair", name: "The Second Stair", x: 1, y: 0, dangerMultiplier: 1.3,
        description: "The stair down continues, and the air coming up it is wet.",
        exits: { south: "gallery" }, descends: true }
    },
    zones: [{ id: "gallery", rooms: ["gallery", "brokenArch", "sealedDoor"],
      ambient: "Your footsteps come back to you a half-second late." }]
  },

  {
    id: "f3", depth: 3, name: "The Drowned Floor", theme: "dungeon",
    blurb: "Water has got in and never left.",
    encounterTable: {
      baseChance: 0.14, perStepIncrease: 0.1,
      budgetCap: 56, maxEnemies: 5,
      roster: ["ruinCrawler", "boneSentry", "direWolf"], rare: ["hoardWraith"]
    },
    gimmick: {
      id: "waterlogged", name: "Waterlogged",
      description: "Everything down here is already wet. Storm attacks find their mark.",
      soaksEveryone: true
    },
    entrance: "shallows",
    rooms: {
      shallows: { id: "shallows", name: "The Shallows", x: 1, y: 2, dangerMultiplier: 0.9,
        description: "Ankle-deep water across the whole floor, black and perfectly still until you step into it.",
        exits: { north: "floodedHall" } },
      floodedHall: { id: "floodedHall", name: "The Flooded Hall", x: 1, y: 1, dangerMultiplier: 1.2,
        description: "The water comes to the knee here and the cold of it climbs. Things are visible below the surface that are better left unexamined.",
        exits: { south: "shallows", east: "cistern", north: "thirdStair" },
        chest: { id: "floodedChest", name: "Raise the sunken box", item: "medalBronze",
          flavor: "A sealed box under the water, heavier than it looks. Inside it is a medal, still dry." } },
      cistern: { id: "cistern", name: "The Deep Cistern", x: 2, y: 1, dangerMultiplier: 1.3,
        description: "A shaft going down into water of no determinable depth, ringed by a walkway worn slick.",
        exits: { west: "floodedHall" },
        point: { id: "cisternDive", type: "gather", name: "Bring something up",
          resource: "iron", amount: [6, 11], uses: 1,
          flavor: "Worked metal, tarnished black but sound, from a depth nobody wants to think about." } },
      thirdStair: { id: "thirdStair", name: "The Third Stair", x: 1, y: 0, dangerMultiplier: 1.4,
        description: "The water pours away down this stair in a thin constant sheet, and the sound of it falling suggests a long way to go.",
        exits: { south: "floodedHall" }, descends: true }
    }
  },

  // ---------- 4+: IT STOPS BEING A CAVE ----------
  {
    id: "f4", depth: 4, name: "The Hanging Stones", theme: "dungeon",
    blurb: "There is no floor. There is a great deal of sky, which there should not be.",
    encounterTable: {
      baseChance: 0.15, perStepIncrease: 0.11,
      budgetCap: 70, maxEnemies: 6,
      roster: ["boneSentry", "ruinCrawler", "goblin"], rare: ["gildedStag", "hoardWraith"]
    },
    gimmick: {
      id: "openAir", name: "Open Air",
      description: "Nothing to put your back against. Everything is faster here, including you.",
      encounterBudgetMultiplier: 1.1
    },
    entrance: "ledge",
    rooms: {
      ledge: { id: "ledge", name: "The Last Ledge", x: 1, y: 2, dangerMultiplier: 0.9,
        description: "The stair ends at a lip of rock and then there is nothing — a shaft so wide the far wall is a suggestion, and in it, islands of stone hanging in the air with grass on their tops.",
        exits: { north: "firstIsland" } },
      firstIsland: { id: "firstIsland", name: "The First Island", x: 1, y: 1, dangerMultiplier: 1.2,
        description: "A slab of rock the size of a barn, turning very slowly, with a light on it that has no source and casts no shadow.",
        exits: { south: "ledge", east: "chainBridge", west: "orchardRock" } },
      orchardRock: { id: "orchardRock", name: "The Orchard Stone", x: 0, y: 1, dangerMultiplier: 1.1,
        description: "Something has been growing here for a very long time without anyone tending it, and the fruit is not a colour that fruit comes in.",
        exits: { east: "firstIsland" },
        point: { id: "strangeFruit", type: "gather", name: "Take what's ripe",
          resource: "food", amount: [10, 18], uses: 2,
          flavor: "It tastes like nothing you can name and nobody gets sick, which settles the argument." } },
      chainBridge: { id: "chainBridge", name: "The Chain", x: 2, y: 1, dangerMultiplier: 1.5,
        description: "A chain of iron links, each the length of a man, strung between two islands by somebody who could fly or didn't need to.",
        exits: { west: "firstIsland", north: "fourthStair" },
        chest: { id: "chainChest", name: "Cut down the hanging case", item: "medalBronze",
          flavor: "A case hangs from one of the links on a short chain. Inside it is a medal." } },
      fourthStair: { id: "fourthStair", name: "The Descending Spiral", x: 2, y: 0, dangerMultiplier: 1.6,
        description: "Steps cut into the outside of a hanging pillar, spiralling down around it into the dark below the islands.",
        exits: { south: "chainBridge" }, descends: true }
    }
  },

  {
    id: "f5", depth: 5, name: "The Prismatic Cavern", theme: "dungeon",
    blurb: "The rock here refracts. So does everything else.",
    encounterTable: {
      baseChance: 0.16, perStepIncrease: 0.12,
      budgetCap: 85, maxEnemies: 6,
      roster: ["boneSentry", "ruinCrawler"], rare: ["hoardWraith", "gildedStag"]
    },
    gimmick: {
      id: "refracted", name: "Refracted",
      description: "Light splits here, and so does intent. Enemy plans are harder to read.",
      obscuresIntent: true
    },
    entrance: "facetHall",
    rooms: {
      facetHall: { id: "facetHall", name: "The Faceted Hall", x: 1, y: 1, dangerMultiplier: 1.2,
        description: "Every surface is cut into flats that throw your own light back at you from angles you did not send it. There appear to be more of you than there are.",
        exits: { east: "spectrum", west: "stillPool" } },
      spectrum: { id: "spectrum", name: "The Spectrum", x: 2, y: 1, dangerMultiplier: 1.4,
        description: "A band of colour lies across the floor and up the far wall, unmoving, with no window anywhere to have made it.",
        exits: { west: "facetHall" },
        point: { id: "prism", type: "examine", name: "Stand in the light",
          flavor: "Whatever the colour is doing, it is doing it deliberately, and it stops when you look directly at it.",
          setsFlag: "sawSpectrum" },
        chest: { id: "spectrumChest", name: "Lift the silver casket", item: "medalSilver",
          flavor: "A small casket sits where the colour is brightest. Inside is a silver medal." } },
      stillPool: { id: "stillPool", name: "The Still Pool", x: 0, y: 1, dangerMultiplier: 1.3,
        description: "A pool that reflects a ceiling other than the one above it.",
        exits: { east: "facetHall" },
        point: { id: "prismShard", type: "gather", name: "Break off a shard",
          resource: "iron", amount: [8, 14], uses: 1,
          flavor: "The shard keeps refracting after it leaves the wall, which nobody can explain." } }
    }
  }
];

// The dungeon entry itself. Floors live in `floors`; everything
// else matches the normal dungeon shape so the briefing screen
// and destination list need no special cases.
const descentDungeon = {
  id: "descent",
  name: "The Descent",
  blurb: "Below the worked arch. It goes down further than anyone has followed it.",
  description: "Past the arch the ground opens into cut passages, and past those into something nobody built for people. Each stair down is a decision you can't easily take back.",
  gimmick: { id: "deepening", name: "Deepening",
    description: "Every floor is worse than the one above, and the way back is as long as the way you came." },
  floors: descentFloors,
  // Locked until the Greenwood's arch has actually been found.
  requiresFlag: "foundRuinMetal"
};


// ===========================================================
// THE SOUNDING FLOOR
// ===========================================================
// The arena. Deliberately NOT a floor of the Descent — as one it
// sat in the floor array, which meant `descend()` could walk
// into it and `getDeepestReached` counted it as progress. It's
// its own place, reached from camp once you've put something
// down, and it holds nothing but bosses you've already beaten.
//
// Why it exists: a boss is the most designed encounter in the
// game, and it would be a waste for each to be a single evening.
// But respawning them in place would undo the progression they
// gate. A separate room gives you the fight forever without
// giving back the story beat.
// ===========================================================

const soundingFloor = {
  id: "sounding",
  name: "The Sounding Floor",
  blurb: "A round chamber under the headland. It answers when you speak into it.",
  description: "A perfectly round chamber with a floor worn smooth in a ring, as though something very large had paced it for a very long time. Speak a name here and the room gives it back to you, and then gives back rather more than that.",
  gimmick: { id: "echo", name: "Echo",
    description: "Nothing lives here. Only what you bring back with you." },
  arenaOnly: true,
  // Only appears once something has actually been beaten.
  requiresBeatenBoss: true,
  encounterTable: {
    baseChance: 0, perStepIncrease: 0,
    budgetCap: 999, maxEnemies: 6, roster: [], rare: []
  },
  entrance: "ring",
  rooms: {
    ring: {
      id: "ring", dangerMultiplier: 1, name: "The Ring", x: 0, y: 0,
      description: "The worn ring in the floor is about the width of a large animal's stride, and it goes round without a break.",
      exits: {},
      isArena: true
    }
  }
};
