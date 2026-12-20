// ===========================================================
// MONSTERS
// ===========================================================
// The simplest data file — just numbers describing each
// monster. No functions here at all. All the actual FIGHTING
// logic lives in combat.js and reads these numbers; this file
// never needs to know how combat works.
// ===========================================================

const monsters = {

  direWolf: {
    id: "direWolf",
    element: "verdant",
    name: "Dire Wolf",
    // Full stat line, matching what allies use. Accuracy narrows
    // its damage spread; willpower shortens debuffs the party lands
    // on it. A wolf is fast and accurate but fragile and easily
    // rattled — that's its whole identity in numbers.
    health: 14,
    strength: 4,
    defense: 1,
    dexterity: 7,
    accuracy: 6,
    willpower: 3,
    // Which skills it picks from each round. Its choice is
    // TELEGRAPHED before you give orders.
    skills: ["bite", "circleAndHarry", "hamstring"],
    phases: [
      { belowHealth: 0.3, skills: ["savageLunge", "bite"],
        announce: "The wolf stops circling. Whatever caution it had is gone." }
    ],

    // Gold is RARE from monsters — they carry materials, not
    // purses. `goldChance` is the odds of any gold at all;
    // `goldDrop` is the range if it does drop.
    // THREAT is what the encounter builder spends its budget on
    // (systems/encounters.js). A tougher monster costs more, so a
    // budget buys either several weak things or one dangerous one.
    threat: 10,

    goldDrop: [1, 3],
    goldChance: 0.2,

    // The real reward. Each entry rolls independently, so a kill
    // can yield several materials or none.
    lootTable: [
      { item: "wolfPelt", chance: 0.75, amount: [1, 2] },
      { item: "wolfFang", chance: 0.4, amount: [1, 1] },
      { item: "sinew", chance: 0.3, amount: [1, 2] }
    ]
  },

  goblin: {
    id: "goblin",
    element: "gloom",
    name: "Goblin",
    // Slower and weaker alone, but cheap enough to appear in
    // numbers — goblins are a threat through arithmetic.
    health: 11,
    strength: 3,
    defense: 1,
    dexterity: 4,
    accuracy: 4,
    willpower: 5,
    skills: ["bite", "savageLunge"],
    threat: 7,
    goldDrop: [0, 4],
    goldChance: 0.3,
    lootTable: [
      { item: "goblinScrap", chance: 0.8, amount: [1, 3] },
      { item: "crudeBlade", chance: 0.25, amount: [1, 1] },
      { item: "wolfFang", chance: 0.15, amount: [1, 1] }
    ]
  },

  scrubHound: {
    id: "scrubHound",
    element: "verdant",
    name: "Scrub Hound",
    // The cheap filler of the forest — weak individually, shows
    // up in numbers once the party can handle it.
    health: 8,
    strength: 2,
    defense: 0,
    dexterity: 6,
    accuracy: 5,
    willpower: 2,
    skills: ["bite", "harryingNip"],
    threat: 5,
    goldDrop: [0, 2],
    goldChance: 0.15,
    lootTable: [
      { item: "wolfPelt", chance: 0.5, amount: [1, 1] },
      { item: "sinew", chance: 0.35, amount: [1, 1] }
    ]
  },

  ruinCrawler: {
    id: "ruinCrawler",
    element: "stone",
    name: "Ruin Crawler",
    // Tanky and slow. Punishes a party that can't focus damage,
    // and its armor-shredding bite makes drawn-out fights worse.
    health: 24,
    strength: 5,
    defense: 5,
    dexterity: 2,
    accuracy: 7,
    willpower: 7,
    skills: ["shellBite", "circleAndHarry"],
    // PHASES: behaviour changes as it's worn down. The first
    // matching phase wins, so order them most-wounded first.
    phases: [
      { belowHealth: 0.35, skills: ["shellBite", "shellBite", "savageLunge"],
        announce: "The crawler's shell splits along one side. It stops being careful." }
    ],
    threat: 16,
    goldDrop: [0, 5],
    goldChance: 0.25,
    lootTable: [
      { item: "chitinPlate", chance: 0.7, amount: [1, 2] },
      { item: "goblinScrap", chance: 0.3, amount: [1, 2] }
    ]
  },

  boneSentry: {
    id: "boneSentry",
    element: "gloom",
    name: "Bone Sentry",
    // The control enemy. Low damage, but it staggers the party's
    // order and is stubborn enough to keep doing it.
    health: 18,
    strength: 3,
    defense: 3,
    dexterity: 8,
    accuracy: 8,
    willpower: 12,
    behaviour: [
      {
        id: "lastStand", when: "alliesRemaining", value: 0,
        skills: ["hamstring", "wardingStrike"], targeting: "strongest",
        say: "The sentry sets itself squarely between you and the passage."
      }
    ],
    skills: ["hamstring", "wardingStrike"],
    phases: [
      { belowHealth: 0.5, skills: ["hamstring", "hamstring", "wardingStrike"],
        announce: "The sentry changes its footing and starts working to slow you down." }
    ],
    threat: 13,
    goldDrop: [0, 6],
    goldChance: 0.3,
    lootTable: [
      { item: "boneDust", chance: 0.65, amount: [1, 3] },
      { item: "wraithsilver", chance: 0.08, amount: [1, 1] }
    ]
  },

  // ---------- BOSS ----------
  // The Greenwood's gatekeeper. Sits between the tutorial forest
  // and the Descent, so the player has to demonstrate they've
  // understood orders, elements and interception before the real
  // dungeon opens. Phases hard — it fights differently at each
  // third of its health, which is the lesson it exists to teach.
  thornwarden: {
    id: "thornwarden",
    name: "The Thornwarden",
    element: "verdant",
    health: 60,
    strength: 6,
    defense: 4,
    dexterity: 5,
    accuracy: 7,
    willpower: 9,
    skills: ["bite", "hamstring"],
    phases: [
      { belowHealth: 0.66, skills: ["shellBite", "hamstring", "circleAndHarry"],
        announce: "The Thornwarden pulls the undergrowth in around itself. It has stopped testing you." },
      { belowHealth: 0.3, skills: ["savageLunge", "savageLunge", "shellBite"],
        announce: "Something gives inside it and the whole clearing seems to lean inward. No more caution." }
    ],
    threat: 40,
    isBoss: true,
    // The first promotion medal (CLASSES-SPEC.md). Only on its
    // first defeat; arena rematches don't repeat it.
    firstKillDrops: ["medalBronze"],
    // Rules beat phases: see data/behaviours.js for the full
    // condition list and systems/behaviour.js for evaluation.
    behaviour: [
      {
        id: "punishGuard", when: "targetIsGuarded",
        skills: ["shellBite"], targeting: "guard",
        say: "The Thornwarden shifts its weight toward whoever stepped forward."
      },
      {
        id: "finishWounded", when: "anyPartyBelowHealth", value: 0.25,
        skills: ["savageLunge"], targeting: "weakest",
        say: "It has noticed someone failing."
      },
      {
        id: "desperate", when: "selfBelowHealth", value: 0.3,
        skills: ["savageLunge", "savageLunge", "shellBite"], targeting: "random",
        say: "Something gives inside it and the whole clearing seems to lean inward."
      }
    ],
    goldDrop: [30, 50],
    goldChance: 1.0,
    lootTable: [
      { item: "heartwood", chance: 1.0, amount: [2, 3] },
      { item: "wolfPelt", chance: 0.8, amount: [2, 4] },
      { item: "sinew", chance: 0.6, amount: [2, 3] }
    ]
  },

  // ---------- RARE QUARRY ----------
  // Persona/Dragon Quest style: seldom seen, richly rewarding,
  // and they LEAVE. Each round there's a chance it bolts, so the
  // fight is a race — commit everything immediately or lose it.
  // `fleeChancePerRound` is read by combat.js.

  gildedStag: {
    id: "gildedStag",
    element: "verdant",
    name: "Gilded Stag",
    health: 26,
    strength: 2,      // barely fights back — the challenge is dexterity, not danger
    defense: 6,     // but it's hard to hurt
    dexterity: 12,      // and it acts first
    accuracy: 3,
    willpower: 9,     // very hard to slow down, which is the point
    skills: ["bite"],
    threat: 0,      // never counted against a normal budget; it's rolled separately
    isRare: true,
    fleeChancePerRound: 0.28,
    fleeText: "The stag wheels and is gone through the trees before anyone can close.",
    goldDrop: [40, 80],
    goldChance: 1.0,
    lootTable: [
      { item: "gildedAntler", chance: 1.0, amount: [1, 2] },
      { item: "wolfPelt", chance: 0.5, amount: [2, 3] }
    ]
  },

  hoardWraith: {
    id: "hoardWraith",
    element: "gloom",
    name: "Hoard-Wraith",
    health: 34,
    strength: 4,
    defense: 7,
    dexterity: 11,
    accuracy: 5,
    willpower: 10,
    skills: ["circleAndHarry"],
    threat: 0,
    isRare: true,
    fleeChancePerRound: 0.25,
    fleeText: "The wraith folds into the dark between the pillars, taking whatever it was carrying with it.",
    goldDrop: [60, 120],
    goldChance: 1.0,
    lootTable: [
      { item: "wraithsilver", chance: 1.0, amount: [1, 2] },
      { item: "crudeBlade", chance: 0.6, amount: [1, 2] }
    ]
  },

  // Optional on any monster: `turnSeconds` switches on the
  // (currently dormant) turn timer for that encounter. Intended
  // for a boss. See getTurnSeconds in systems/command.js.

  // HOW TO ADD A NEW MONSTER:
  // 1. Add a new key, e.g. `skeleton: { ... }`.
  // 2. Fill in id, name, hp, attack, goldDrop.
  // 3. Add its key to a location's `monsters` array
  //    (data/locations.js) so it actually shows up somewhere.
  // That's it — combat.js handles everything else automatically.

};
