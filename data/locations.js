// ===========================================================
// LOCATIONS
// ===========================================================
// The colony: a landing camp on an uninhabited island, put
// there by a handful of people who came to dig into its ruins
// and decided to stay.
//
// NOTE ON IDS: keys like "townHub" and "townHall" are INTERNAL
// names, referenced from schedules, exits and save files. Their
// display `name` and `description` have been rewritten for the
// island setting, but the ids stay as they are — renaming them
// would mean chasing every reference across several files, with
// nothing gained that the player can see.
//
// A `description` can be a plain string OR a function of state
// (like `text` in npcs.js). Using a function is what lets the
// camp visibly change as you build it up.
// ===========================================================

const locations = {

  townHub: {
    id: "townHub",
    // Camp locations: NPCs live and work here on their own
    // schedules, and expeditions disband on arrival.
    isCamp: true,
    name: "The Landing",
    theme: "town",

    // describeDistrict (systems/districts.js) averages this
    // district's building levels, picks the matching tier of
    // prose, and fills its {slots} with each building's current
    // state — so the camp describes itself as it actually is.
    description: (s) => describeDistrict(s, "landing"),

    // No static npc list — everyone is placed by their schedule
    // (systems/schedules.js). A hardcoded name here would put
    // someone in two places at once, which is exactly what was
    // keeping Tom in the square while he was meant to be forging.
    npcs: [],

    exits: [
      { label: "Go to the command tent", to: "townHall" },
      { label: "Go to the cookfire", to: "tavern" },
      { label: "Walk to the far shelters", to: "secretaryCottage" },
      { label: "Go to the Port", to: "port" },
      { label: "Go to the forge", to: "forge" },
      { label: "Walk out to the quarry", to: "quarry" },
      { label: "Walk out to the woodlot", to: "woodlot" },
      {
        label: "Visit the library",
        to: "library",
        // Hidden until it exists — an empty crate of bindings
        // isn't somewhere you'd walk to.
        condition: (s) => getBuildingLevel(s, "library") >= 1
      },
      {
        label: "Walk to the Residences",
        to: "residences",
        condition: (s) => isDistrictUnlocked(s, "residential")
      },
      {
        label: "Walk south to the Farmland",
        to: "farmland",
        condition: (s) => isDistrictUnlocked(s, "farmland")
      },
      {
        label: "Head east to Artisan Row",
        to: "artisanRow",
        // `condition` hides an exit until it returns true — the
        // same filtering idea as requiresTimeOfDay, but general
        // purpose. This is how future districts stay invisible
        // until founded.
        condition: (s) => isDistrictUnlocked(s, "artisanRow")
      },
      {
        label: "Rest",
        to: "townHub",
        // Read by describeTimeCost so the label tells you what
        // it costs before you tap it.
        sleepsUntilMorning: true,
        // Resting always carries you to the next morning rather
        // than nudging one period forward — sleeping is a whole
        // night, not a fraction of a day.
        effect: (s) => {
          const heal = getBuildingEffect(s, "waterSupply", "restHeal")
            + getPlayerBonus(s, "restBonus");
          healAllNpcs(s, heal);
          adjustCohesion(s, getPlayerBonus(s, "cohesionRecovery"));
          sleepUntilMorning(s);
        }
      }
    ]
  },

  townHall: {
    id: "townHall",
    // Camp locations: NPCs live and work here on their own
    // schedules, and expeditions disband on arrival.
    isCamp: true,
    name: "The Command Tent",
    theme: "town",
    description: "Canvas over a driftwood frame, with the expedition's charts weighted down against the wind. Whatever passes for government here happens at this table.",

    actions: [
      { label: "Review Colony Projects", mode: "townhall" },
      { label: "Town Governance", mode: "ordinances" },
      { label: "Production Report", mode: "production" }
    ],

    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  tavern: {
    id: "tavern",
    // Camp locations: NPCs live and work here on their own
    // schedules, and expeditions disband on arrival.
    isCamp: true,
    name: "The Cookfire",
    theme: "town",
    description: "A driftwood fire in a ring of stones, with a pot of something over it. Where everyone ends up once the light goes.",
    npcs: [],
    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  secretaryCottage: {
    id: "secretaryCottage",
    // Camp locations: NPCs live and work here on their own
    // schedules, and expeditions disband on arrival.
    isCamp: true,
    name: "The Far Shelters",
    theme: "town",
    description: "A cluster of canvas lean-tos at the camp's edge, where those who want a little quiet have set themselves up.",
    npcs: [],
    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  // --- Time-passing work sites ---
  // Deliberately modest. These exist so an early-game player
  // waiting for people to heal has SOMETHING to do besides
  // sleeping through the clock — not as an alternative to
  // dungeon diving. The yields are small, they cost a full time
  // period, and they don't scale, so they stop being worth the
  // hours almost immediately once expeditions are viable.
  quarry: {
    id: "quarry",
    name: "The Quarry",
    theme: "town",
    isCamp: true,
    description: (s) => getBuildingDescription(s, "quarrySite"),
    npcs: [],
    actions: [
      { label: "Spend a few hours cutting stone", mode: "gatherStone" }
    ],
    exits: [
      { label: "Back to the Landing", to: "townHub" }
    ]
  },

  woodlot: {
    id: "woodlot",
    name: "The Woodlot",
    theme: "town",
    isCamp: true,
    description: (s) => getBuildingDescription(s, "woodlotSite"),
    npcs: [],
    actions: [
      { label: "Spend a few hours felling timber", mode: "gatherWood" }
    ],
    exits: [
      { label: "Back to the Landing", to: "townHub" }
    ]
  },

  library: {
    id: "library",
    name: "The Library",
    theme: "town",
    isCamp: true,
    description: (s) => {
      const count = Object.keys(s.library).length;
      if (count === 0) return "A shelf of empty bindings someone hopefully brought from the mainland. Nobody has written anything yet.";
      if (count < 4) return "A few volumes on an otherwise empty shelf. It's a start — what this colony knows, written where it won't be lost.";
      return "Shelves filling steadily. Whatever happens to any one of you, this much of what you've learned stays.";
    },
    npcs: [],
    actions: [
      { label: "Read the shelves", mode: "library" },
      { label: "Reassign a trade", mode: "classchange" }
    ],
    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  forge: {
    id: "forge",
    name: "The Forge",
    theme: "town",
    isCamp: true,
    description: (s) => getBuildingDescription(s, "forge"),
    // Tom works here — his schedule points at this location now
    // rather than the town centre.
    npcs: [],
    actions: [
      { label: "Work at the forge", mode: "crafting", workshop: "forge" }
    ],
    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  port: {
    id: "port",
    name: "The Port",
    theme: "town",
    isCamp: true,
    description: (s) => {
      return getWaitingRecruit(s)
        ? "Boats creak against the dock, and among the crates and coiled rope there is a newcomer standing with their pack still shouldered — not yet committed, weighing the look of the place and the look of the people in it."
        : "Boats creak against the dock and the pilings groan with the swell, but there is nobody new on them. Word travels slowly back to the mainland, and more slowly still does anyone act on it.";
    },
    npcs: [],
    // A custom action rather than a normal npc — they're not
    // part of the world yet, so getNpcsAtLocation has nothing to
    // show; the "meet them" moment is a deliberate action here.
    actions: [
      { label: "Send for someone", mode: "hiring" },
      {
        label: "Approach the newcomer",
        mode: "meetRecruit",
        condition: (s) => getWaitingRecruit(s) !== null
      }
    ],
    exits: [
      { label: "Leave", to: "townHub" }
    ]
  },

  farmland: {
    id: "farmland",
    name: "The Farmland",
    theme: "town",
    isCamp: true,
    description: (s) => describeDistrict(s, "farmland"),
    npcs: [],
    exits: [
      { label: "Back to the Landing", to: "townHub" }
    ]
  },

  residences: {
    id: "residences",
    name: "The Residences",
    theme: "town",
    isCamp: true,
    description: (s) => describeDistrict(s, "residential"),
    npcs: [],
    exits: [
      { label: "Back to the Landing", to: "townHub" }
    ]
  },

  artisanRow: {
    id: "artisanRow",
    // Camp locations: NPCs live and work here on their own
    // schedules, and expeditions disband on arrival.
    isCamp: true,
    name: "Artisan Row",
    theme: "town",
    description: (s) => describeDistrict(s, "artisanRow"),
    npcs: [],
    exits: [
      { label: "Back to the Landing", to: "townHub" }
    ]
  },

  forestEntrance: {
    id: "forestEntrance",
    name: "The Treeline",
    // An expedition DESTINATION — offered when mustering, rather
    // than as a plain exit from camp. Adding a new dungeon later
    // means marking it here; the muster screen picks it up
    // automatically.
    destination: {
      name: "The Treeline",
      blurb: "Unmapped forest north of camp. Wolves, and whatever else.",
      danger: "Low"
    },
    theme: "forest",
    description: "Unfamiliar trees, packed close. Nobody has mapped past this point. Something moves out there, and it isn't afraid of you.",
    npcs: [],
    monsters: ["direWolf"],
    exits: [
      { label: "Push deeper inland", to: "forestDepths" },
      { label: "Return to the camp", to: "townHub" }
    ]
  },

  forestDepths: {
    id: "forestDepths",
    name: "The Overgrowth",
    theme: "forest",
    description: "A worked stone archway, half-swallowed by roots — cut by hands, and old beyond guessing. This is what the expedition came for. Nobody goes in once the light starts to fail.",
    npcs: [],
    exits: [
      {
        label: "Enter the ruins",
        to: "ruinEntry",
        requiresTimeOfDay: "morning"
      },
      { label: "Head back", to: "forestEntrance" }
    ]
  },

  ruinEntry: {
    id: "ruinEntry",
    name: "The First Hall",
    theme: "dungeon",
    description: "Dust, fallen columns, and carvings nobody in the camp can read. Something has been living down here, and it noticed you first.",
    npcs: [],
    monsters: ["goblin"],
    exits: [
      {
        label: "Climb back out to the surface",
        to: "forestDepths",
        setTimeOfDay: "night"
      }
    ]
  }

};

// HOW TO ADD A NEW LOCATION:
// 1. Copy a block above, give it a unique key and matching id.
// 2. Write its `description` (string, or a function of state if
//    it should change as the colony develops).
// 3. List any `npcs` / `monsters` ids that belong there.
// 4. Add an `exits` entry from somewhere else so it's reachable,
//    plus a way back out.
