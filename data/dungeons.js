// ===========================================================
// DUNGEONS
// ===========================================================
// Each dungeon is a PREMADE layout of connected rooms, not a
// generated one — the shape is authored, so it can be designed
// around its gimmick rather than being a random maze.
//
// STRUCTURE:
//   rooms          — keyed by id. Each has a `name`, a
//                    `description`, `exits` (direction -> room
//                    id), and optionally `point` (something to
//                    interact with) or `trigger` (something that
//                    fires on arrival).
//   entrance       — which room you start in.
//   gimmick        — the rule that makes this place feel unlike
//                    the others. Read by systems/dungeon.js.
//   encounterTable — which monsters can show up here, how
//                    dangerous the place is per step, and the
//                    CEILING on encounter difficulty. `budgetCap`
//                    is what stops a late-game party from being
//                    thrown a scaled-up fight in a starting zone;
//                    `maxEnemies` caps how many bodies appear.
//
// MAP COORDINATES: each room has `x`/`y` used only to draw the
// auto-filling map. They're a grid, not pixels — the renderer
// scales them.
// ===========================================================

const dungeons = {

  greenwood: {
    id: "greenwood",
    name: "The Greenwood",
    blurb: "Unmapped forest north of the camp. Wolves, and whatever else keeps them fed.",
    description: "Close-packed trees over soft ground. It isn't deep, but it's dense enough that people have walked in circles for hours. Good foraging, if you know where to look.",

    // GIMMICK: open canopy and clear sightlines. You spot things
    // coming, which makes the forest the forgiving dungeon —
    // encounters here are built with a smaller budget than the
    // party's strength would otherwise justify.
    gimmick: {
      id: "openGround",
      name: "Open Ground",
      description: "Clear sightlines. You see trouble coming, and it comes smaller.",
      encounterBudgetMultiplier: 0.8
    },

    encounterTable: {
      // Chance per move that a fight starts, before the escalating
      // pressure that builds with each safe step.
      baseChance: 0.10,
      perStepIncrease: 0.09,
      // Which monsters can appear here. The encounter BUILDER
      // (systems/encounters.js) spends a points budget from this
      // roster — it doesn't just pick one at random — so the same
      // forest throws a lone wolf at a weak party and a pack at a
      // strong one.
      // HARD CEILING on the threat budget, regardless of how
      // strong the party is. A late-game party revisiting the
      // starting forest gets an easy fight, not a scaled-up one —
      // early areas should stay early areas.
      budgetCap: 26,
      // Max enemies on screen at once, per dungeon. Open forest
      // fits fewer things than a ruin's halls.
      maxEnemies: 4,
      roster: ["direWolf", "scrubHound"],
      rare: ["gildedStag"]
    },

    entrance: "treeline",
    rooms: {
      treeline: {
        id: "treeline", dangerMultiplier: 0.7, name: "The Treeline", x: 2, y: 3,
        description: "Where the cleared ground gives out and the trees begin in earnest. You can still see the camp behind you through the trunks, small and stubborn against the water, which is either a comfort or an accusation depending on the hour.",
        exits: { north: "hollow", east: "berryThicket" }
      },
      berryThicket: {
        id: "berryThicket", dangerMultiplier: 0.8, name: "Bramble Thicket", x: 3, y: 3,
        description: "Dense brambles grown into each other over years, heavy with dark fruit, a good half of it hanging maddeningly out of reach behind a wall of thorns.",
        exits: { west: "treeline", east: "scree" },
        point: {
          id: "berries", type: "gather",
          name: "Forage the brambles",
          resource: "food", amount: [4, 8],
          uses: 2,
          flavor: "You strip what's ripe and leave the rest to come back."
        }
      },
      hollow: {
        id: "hollow", dangerMultiplier: 1.0, name: "The Hollow", x: 2, y: 2,
        description: "A dip in the ground where the canopy knits shut overhead and the light goes green and thin. It is colder here by several degrees, and quieter than a living wood has any business being.",
        exits: { south: "treeline", north: "deadfall", west: "oldStand" }
      },
      oldStand: {
        id: "oldStand", dangerMultiplier: 0.9, name: "The Old Stand", x: 1, y: 2,
        description: "Ancient trees standing well apart from one another, trunks too thick for two people to reach around, untouched by whatever storm flattened the younger wood to the south.",
        exits: { east: "hollow", south: "fernHollow", north: "standingStone" },
        point: {
          id: "deadwood", type: "gather",
          name: "Cut deadwood",
          resource: "wood", amount: [4, 8],
          uses: 2,
          flavor: "Dry fall from the old trees, easy to break down and carry."
        }
      },
      // --- West arm: the quiet side ---
      fernHollow: {
        id: "fernHollow", dangerMultiplier: 0.9, name: "The Fern Hollow", x: 0, y: 3,
        description: "Waist-high ferns growing thick in a dip that holds the damp, with a path through them worn by something that uses it regularly.",
        exits: { east: "treeline", north: "oldStand" },
        point: { id: "ferns", type: "gather", name: "Cut ferns",
          resource: "food", amount: [3, 6], uses: 2,
          flavor: "The young shoots are edible if you boil them long enough, which is a sentence doing a lot of work." }
      },

      // The forest had no stone at all, which meant a colony
      // that hadn't founded the quarry district could not build
      // anything. This is the early supply.
      scree: {
        id: "scree", dangerMultiplier: 1, name: "The Scree Slope", x: 3, y: 2,
        description: "A slope of loose rock where the hillside has come away, everything from fist-sized down to grit. Easy pickings if you don't mind the footing.",
        exits: { west: "berryThicket" },
        point: { id: "loose", type: "gather", name: "Gather loose stone",
          resource: "stone", amount: [5, 9], uses: 3,
          flavor: "No cutting needed — the hill has done the work and left it lying." }
      },

      standingStone: {
        id: "standingStone", dangerMultiplier: 1.1, name: "The Standing Stone", x: 0, y: 0,
        description: "A single stone set upright in a clearing, taller than a man and dressed on all four sides. The carving on it is the same hand as the arch.",
        exits: { south: "oldStand", east: "archway" },
        point: { id: "stoneStudy", type: "examine", name: "Read the stone",
          flavor: "The same marks as the archway, but arranged differently — a name, or a warning, or a count of something.",
          setsFlag: "sawStandingStone" }
      },

      deadfall: {
        id: "deadfall", dangerMultiplier: 1.2, name: "The Deadfall", x: 2, y: 1,
        description: "A tangle of fallen trunks piled by some old collapse, the gaps between them worn smooth. Something has been denning in here, and not long ago.",
        exits: { south: "hollow", north: "archway" },
        trigger: {
          id: "wolfDen", once: true,
          text: "You find the remains of a kill, still fresh. Whatever made it knows you're here now."
        }
      },
      archway: {
        id: "archway", dangerMultiplier: 1.35, name: "The Worked Arch", x: 2, y: 0,
        description: "A stone archway standing where no stone should be, cut square by hands and half-swallowed now by roots that have had centuries to work at it. This, though nobody said so aloud on the boats, is what the expedition came for.",
        // `hiddenUntil` keeps an exit — and the room beyond it —
        // completely invisible on the map until a story flag is
        // set. Not greyed out: absent.
        exits: { south: "deadfall", west: "standingStone",
          down: { to: "sunkenStair", hiddenUntil: "foundRuinMetal" } },
        // The boss stands here. `guardedBy` fires once, the first
        // time you arrive, and the arch can't be examined until
        // it's beaten — which is what makes the Descent earned
        // rather than stumbled into.
        guardedBy: "thornwarden",
        point: {
          id: "arch", type: "examine",
          name: "Examine the archway",
          flavor: "The carvings don't match anything anyone in camp recognizes. Whoever built this was not from the mainland.",
          setsFlag: "foundRuinMetal",
          requiresFlag: "thornwardenFelled"
        }
      },

      sunkenStair: {
        id: "sunkenStair", dangerMultiplier: 1.5, name: "The Sunken Stair", x: 3, y: 0,
        description: "Steps cut into the rock, leading down past where your light reaches. This wasn't here before you knew to look for it.",
        exits: { up: "archway" }
      }
    },

    // ZONES let you apply properties to SEVERAL rooms at once
    // rather than repeating them on each. They stack and overlap —
    // a room in two zones gets both, later zones winning on
    // conflict. Applied by applyZones() in systems/dungeon.js.
    zones: [
      {
        id: "outerWood",
        rooms: ["treeline", "berryThicket"],
        // Everything in the outer wood is safer.
        dangerMultiplier: 0.7,
        ambient: "Light comes through the canopy here. You can see what's coming."
      },
      {
        id: "deepWood",
        rooms: ["hollow", "oldStand", "deadfall", "archway", "sunkenStair"],
        dangerMultiplier: 1.2,
        ambient: "The canopy closes overhead. Sound doesn't carry the way it should."
      }
    ]
  },

  firstHall: {
    id: "firstHall",
    name: "The First Hall",
    blurb: "Behind the arch. Worked stone, older than anyone can account for.",
    description: "Dust and fallen columns, and carvings nobody in the camp can read. Something has been living down here, and it noticed you first.",

    // GIMMICK: no daylight. The party's cohesion erodes the
    // longer they stay down here, so depth is a real cost.
    gimmick: {
      id: "lightless",
      name: "Lightless",
      description: "No daylight reaches here. Cohesion frays as you go deeper, and things find you before you find them.",
      cohesionDrainPerStep: 1,
      encounterBudgetMultiplier: 1.15
    },

    encounterTable: {
      baseChance: 0.14,
      perStepIncrease: 0.11,
      budgetCap: 48,
      maxEnemies: 6,
      roster: ["goblin", "direWolf", "ruinCrawler", "boneSentry"],
      rare: ["hoardWraith"]
    },

    entrance: "vestibule",
    rooms: {
      vestibule: {
        id: "vestibule", dangerMultiplier: 0.9, name: "The Vestibule", x: 1, y: 2,
        description: "Where the stair bottoms out. Your light doesn't reach the far wall.",
        exits: { north: "pillarHall" }
      },
      pillarHall: {
        id: "pillarHall", dangerMultiplier: 1.1, name: "Hall of Pillars", x: 1, y: 1,
        description: "Rows of columns, most still standing. Sound carries strangely.",
        exits: { south: "vestibule", east: "collapsedWing", west: "cistern" }
      },
      cistern: {
        id: "cistern", dangerMultiplier: 1.1, name: "The Cistern", x: 0, y: 1,
        description: "Standing water, black and still. Something is submerged near the middle.",
        exits: { east: "pillarHall" },
        point: {
          id: "cisternSalvage", type: "gather",
          name: "Salvage from the water",
          resource: "iron", amount: [3, 7],
          uses: 1,
          flavor: "Worked metal, tarnished but sound. Better than anything the colony can make."
        }
      },
      collapsedWing: {
        id: "collapsedWing", dangerMultiplier: 1.3, name: "The Collapsed Wing", x: 2, y: 1,
        description: "The ceiling came down here, long ago. A gap leads deeper.",
        exits: { west: "pillarHall", north: "innerChamber" }
      },
      innerChamber: {
        id: "innerChamber", dangerMultiplier: 1.6, name: "The Inner Chamber", x: 2, y: 0,
        description: "A room that was sealed, until whatever lives here stopped caring.",
        exits: { south: "collapsedWing" },
        trigger: {
          id: "chamberDread", once: true,
          text: "Whatever this room was for, it was not meant to be opened. The party goes very quiet.",
          cohesionChange: -8
        }
      }
    }
  }

  // The Descent is defined separately in data/descent.js because
  // it's layered rather than flat and long enough to deserve its
  // own file. It's merged in at load.

  // HOW TO ADD A DUNGEON:
  // 1. Add an entry with name/blurb/description.
  // 2. Write its `gimmick` — read by systems/dungeon.js. A new
  //    KIND of gimmick needs a branch there; reusing an existing
  //    field (restockGatherPoints, cohesionDrainPerStep) needs none.
  // 3. Lay out `rooms` with x/y grid coords and `exits`.
  // 4. Set `entrance` and fill in the `encounterTable`.

};


// Merge the layered dungeon in. Kept out of the literal above so
// data/descent.js stays independently readable.
dungeons.descent = descentDungeon;
dungeons.sounding = soundingFloor;
