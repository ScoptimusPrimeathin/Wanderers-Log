// ===========================================================
// SKILL TREES
// ===========================================================
// One tree per class. Every node has:
//   cost      — skill points to unlock
//   requires  — node ids that must come first (branching)
// and at least one of:
//   grantsSkill  — a combat action from data/skills.js
//   bonuses      — passive stats (health, attack, defense,
//                  dexterity, or a resource cap like heatMax)
//   personalEffects — how good THIS person is at their own work
//                  (craft quality, healing strength, project
//                  thrift). Personal, not colony-wide.
//
// NOTE: colony-wide capabilities are NOT nodes. They live in
// data/milestones.js and unlock automatically once enough total
// points have been invested in that trade, by anyone. A colony
// capability only ever needs learning once, so as a node it
// would sit redundant for every additional person of that class
// and offer nothing to someone switching into the trade later.
// ===========================================================

const skillTrees = {

  // ---------- TIER 0 (v119): small on purpose ----------
  // Stats come from class level-ups (CLASS_GROWTH), so these
  // trees are mostly skills, with two ranked passives each. A
  // class's first skill is known from level 1; the rest are nodes. They
  // are placeholders: smaller than the level cap, so for now they
  // CAN be finished. The real Tier 0 trees should have more nodes
  // than 19 points can buy (CLASSES-SPEC.md).
  warrior: {
    standFirm: {
      id: "standFirm", name: "Stand Firm",
      description: "Plants their feet. Much harder to hurt for two rounds.",
      cost: 1, requires: [], grantsSkill: "standFirm"
    },
    hardened: {
      id: "hardened", maxRank: 3, name: "Hardened",
      description: "Used to taking a hit. A little more health per rank.",
      cost: 1, requires: [], bonuses: { health: 3 }
    },
    cleave: {
      id: "cleave", name: "Cleave",
      description: "A wide, heavy swing that lowers the target's guard.",
      cost: 2, requires: ["hardened"], grantsSkill: "cleave"
    },
    drillwork: {
      id: "drillwork", maxRank: 3, name: "Drillwork",
      description: "The same swing, practised until it's automatic. A little more strength per rank.",
      cost: 2, requires: ["hardened"], bonuses: { strength: 1 }
    }
  },

  explorer: {
    aimedThrow: {
      id: "aimedThrow", name: "Aimed Throw",
      description: "A stone or a knife, thrown where it will hurt most.",
      cost: 1, requires: [], grantsSkill: "aimedThrow"
    },
    lightFooted: {
      id: "lightFooted", maxRank: 3, name: "Light-Footed",
      description: "Moves before others do. A little more dexterity per rank.",
      cost: 1, requires: [], bonuses: { dexterity: 1 }
    },
    quickFeet: {
      id: "quickFeet", name: "Quick Feet",
      description: "Keeps moving. Higher dexterity for two rounds.",
      cost: 1, requires: ["lightFooted"], grantsSkill: "quickFeet"
    },
    keenEye: {
      id: "keenEye", maxRank: 3, name: "Keen Eye",
      description: "Notices the gap in the armour. A little more accuracy per rank.",
      cost: 2, requires: ["lightFooted"], bonuses: { accuracy: 1 }
    }
  },

  medic: {
    steadyBreathing: {
      id: "steadyBreathing", name: "Steady Breathing",
      description: "Talks an ally through it. Steadier nerves for two rounds.",
      cost: 1, requires: [], grantsSkill: "steadyBreathing"
    },
    calmHands: {
      id: "calmHands", maxRank: 3, name: "Calm Hands",
      description: "Doesn't shake when it matters. A little more willpower per rank.",
      cost: 1, requires: [], bonuses: { willpower: 1 }
    },
    triage: {
      id: "triage", name: "Triage",
      description: "A little healing for everyone, rather than a lot for one.",
      cost: 3, requires: ["calmHands"], grantsSkill: "triage"
    },
    bedside: {
      id: "bedside", maxRank: 3, name: "Bedside Manner",
      description: "Looks after themselves as well as everyone else. A little more health per rank.",
      cost: 2, requires: ["calmHands"], bonuses: { health: 2 }
    }
  },


  // ---------- BLACKSMITH: heat, weapon buffs, forge output ----------
  blacksmith: {
    // ---- OPENERS ----
    steadyHands: {
      name: "Steady Hands", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 accuracy per rank.",
      effects: [{ kind: "stat", stat: "accuracy", amount: 2 }]
    },
    thickWrists: {
      name: "Thick Wrists", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 health per rank. The shield scales off this.",
      effects: [{ kind: "stat", stat: "health", amount: 2 }]
    },

    // ---- THE SUPPORT LINE ----
    beatThePlate: {
      name: "Beat the Plate", tier: 1, cost: 1, requires: ["steadyHands"],
      blurb: "Learn to armour an ally mid-fight.",
      effects: [{ kind: "skill", skillId: "armourUp" }]
    },
    takeAnEdgeOff: {
      name: "Take an Edge Off", tier: 2, cost: 2, requires: ["beatThePlate"],
      blurb: "Learn to sharpen an ally's weapon.",
      effects: [{ kind: "skill", skillId: "sharpenBlade" }]
    },
    lastingWork: {
      name: "Lasting Work", tier: 2, cost: 2, maxRank: 2, requires: ["beatThePlate"],
      blurb: "His buffs last a round longer per rank.",
      effects: [{ kind: "buffDuration", amount: 1 }]
    },
    twoAtOnce: {
      name: "Two at Once", tier: 3, cost: 3, requires: ["takeAnEdgeOff", "lastingWork"],
      blurb: "Beat the Plate and Take an Edge Off in a single action, at reduced strength.",
      effects: [{ kind: "skill", skillId: "fullService" }]
    },

    // ---- THE HEAT LINE ----
    deepBellows: {
      name: "Deep Bellows", tier: 1, cost: 1, requires: ["thickWrists"],
      blurb: "Learn to spend a turn building heat properly.",
      effects: [{ kind: "skill", skillId: "workTheBellows" }]
    },
    bankedCoals: {
      name: "Banked Coals", tier: 2, cost: 2, maxRank: 3, requires: ["deepBellows"],
      blurb: "+2 maximum heat per rank. A wider bar is a wider sweet spot.",
      effects: [{ kind: "resourceMax", resource: "heat", amount: 2 }]
    },
    slowToCool: {
      name: "Slow to Cool", tier: 2, cost: 2, requires: ["deepBellows"],
      blurb: "Heat decays half as fast, so Fired Up holds longer.",
      effects: [{ kind: "heatDecay", amount: -0.5 }]
    },
    fanTheFlames: {
      name: "Fan the Flames", tier: 3, cost: 3, requires: ["bankedCoals"],
      blurb: "Build heat hard and raise the ceiling for the rest of the fight.",
      effects: [{ kind: "skill", skillId: "fanTheFlames" }]
    },

    // ---- THE STRIKING LINE ----
    ringingBlow: {
      name: "Ringing Blow", tier: 2, cost: 2, requires: ["steadyHands"],
      blurb: "A heavy swing that can knock a target back in the order.",
      effects: [{ kind: "skill", skillId: "bluntBop" }]
    },
    somethingToHideBehind: {
      name: "Something to Hide Behind", tier: 3, cost: 3, requires: ["thickWrists", "ringingBlow"],
      blurb: "Party-wide cover scaling off his own constitution.",
      effects: [{ kind: "skill", skillId: "impromptuShield" }]
    },

    // ---- OVERHEAT: the mode nobody chooses on purpose, at first ----
    ironStomach: {
      name: "Iron Stomach", tier: 3, cost: 3, requires: ["slowToCool"],
      blurb: "Overheating no longer weakens his support quite so badly.",
      effects: [{ kind: "overheatPenalty", amount: 0.25 }]
    },
    letItAllOut: {
      name: "Let It All Out", tier: 4, cost: 4, requires: ["ironStomach", "fanTheFlames"],
      blurb: "While Overheated: enormous ember damage that dumps the whole bar.",
      effects: [{ kind: "skill", skillId: "overheatedObliterate" }]
    },
    ruinsteelWorking: {
      name: "Ruinsteel Working", tier: 4, cost: 4, requires: ["twoAtOnce"],
      blurb: "Crafted armour and weapons come out better.",
      effects: [{ kind: "craftQuality", amount: 1 }]
    }
  },

  // ---------- QUARTERMASTER: supply, sustain, colony logistics ----------
  quartermaster: {
    // ---- OPENERS ----
    hardened: {
      name: "Hardened", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 health per rank.",
      effects: [{ kind: "stat", stat: "health", amount: 2 }]
    },
    quickHands: {
      name: "Quick Hands", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 dexterity per rank.",
      effects: [{ kind: "stat", stat: "dexterity", amount: 2 }]
    },

    // ---- THE PACK LINE — what makes her HER ----
    wellStocked: {
      name: "Well Stocked", tier: 1, cost: 2, maxRank: 3,
      blurb: "Issues supplies on departure. Anything issued goes back to the stores on return.",
      effects: [{ kind: "issueSupplies" }]
    },
    rationing: {
      name: "Rationing", tier: 2, cost: 2, requires: ["wellStocked"],
      blurb: "One item, split between everybody, weaker each.",
      effects: [{ kind: "skill", skillId: "rationing" }]
    },
    evenShares: {
      name: "Even Shares", tier: 3, cost: 3, maxRank: 2, requires: ["rationing"],
      blurb: "Rationing loses less in the splitting.",
      effects: [{ kind: "rationPotency", amount: 0.08 }]
    },
    // ---- THE ITEM LINE — the reason she exists ----
    // Using an item COSTS A TURN, which is why items sit unused
    // and preparation never pays off. This line is the answer.
    secondPairOfHands: {
      name: "Second Pair of Hands", tier: 2, cost: 2, maxRank: 2, requires: ["wellStocked"],
      blurb: "She uses an item WITHOUT spending her turn. A second use per rank.",
      effects: [{ kind: "freeItemUse", amount: 1 }]
    },
    knowsTheKit: {
      name: "Knows the Kit", tier: 2, cost: 2, maxRank: 3, requires: ["secondPairOfHands"],
      blurb: "Items are 25% stronger per rank in her hands.",
      effects: [{ kind: "itemPotency", amount: 0.25 }]
    },
    makeItLast: {
      name: "Make It Last", tier: 3, cost: 3, maxRank: 2, requires: ["knowsTheKit"],
      blurb: "20% chance per rank the item isn't used up at all.",
      effects: [{ kind: "itemPreserve", amount: 0.2 }]
    },
    fieldKit: {
      name: "Field Kit", tier: 4, cost: 4, requires: ["makeItLast"],
      blurb: "EVERYONE gets one free item use per fight. Changes how the whole party plays.",
      effects: [{ kind: "partyFreeItem" }]
    },
    loadedForBear: {
      name: "Loaded for Bear", tier: 3, cost: 3, requires: ["deeperPockets"],
      blurb: "A full, varied pack gives the party defense and accuracy for the whole fight.",
      effects: [{ kind: "preparedness" }]
    },
    requisition: {
      name: "Requisition", tier: 3, cost: 3, requires: ["secondPairOfHands", "deeperPockets"],
      blurb: "Send for something from the colony stores mid-expedition, for supply.",
      effects: [{ kind: "skill", skillId: "requisitionItem" }]
    },

    haveARummage: {
      name: "Have a Rummage", tier: 2, cost: 2, requires: ["wellStocked"],
      blurb: "Dig for one of a known handful of effects.",
      effects: [{ kind: "skill", skillId: "backpackRummage" }]
    },
    deeperPockets: {
      name: "Deeper Pockets", tier: 2, cost: 2, maxRank: 3, requires: ["wellStocked"],
      blurb: "+1 backpack slot per rank. The whole party carries more.",
      effects: [{ kind: "backpackSlots", amount: 1 }]
    },

    // ---- THE FIELD LINE ----
    fieldDressing: {
      name: "Field Dressing", tier: 1, cost: 1, requires: ["hardened"],
      blurb: "Patch an ally up mid-fight.",
      effects: [{ kind: "skill", skillId: "fieldDressing" }]
    },
    fieldMedicine: {
      name: "Field Medicine", tier: 2, cost: 2, maxRank: 2, requires: ["fieldDressing"],
      blurb: "Her healing is stronger per rank.",
      effects: [{ kind: "healPower", amount: 0.2 }]
    },
    rally: {
      name: "Rally", tier: 2, cost: 2, requires: ["fieldDressing"],
      blurb: "Steady the whole party at once.",
      effects: [{ kind: "skill", skillId: "rally" }]
    },

    // ---- THE LOGISTICS LINE — she alone touches other pools ----
    reallocation: {
      name: "Reallocation", tier: 3, cost: 3, requires: ["quickHands", "deeperPockets"],
      blurb: "Move a third of one ally's resource pool into another's, whatever kind each is.",
      effects: [{ kind: "skill", skillId: "resourceSiphon" }]
    },
    runningTally: {
      name: "Running Tally", tier: 3, cost: 3, maxRank: 2, requires: ["reallocation"],
      blurb: "+2 maximum supply per rank. She packed more.",
      effects: [{ kind: "resourceMax", resource: "supply", amount: 2 }]
    },
    anythingNotNailedDown: {
      name: "Anything Not Nailed Down", tier: 3, cost: 3, requires: ["quickHands"],
      blurb: "Three weak hits that may leave something nasty behind.",
      effects: [{ kind: "skill", skillId: "throwEverything" }]
    },
    unflagging: {
      name: "Unflagging", tier: 4, cost: 4, requires: ["fieldMedicine", "runningTally"],
      blurb: "Her supply costs drop by one, to a minimum of one.",
      effects: [{ kind: "supplyDiscount", amount: 1 }]
    }
  },

  // ---------- LISTENER: insight, control, understanding people ----------
  listener: {
    // ---- OPENERS ----
    attentive: {
      name: "Attentive", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 accuracy per rank.",
      effects: [{ kind: "stat", stat: "accuracy", amount: 2 }]
    },
    sharpEar: {
      name: "Sharp Ear", tier: 1, cost: 1, maxRank: 3,
      blurb: "+2 maximum insight per rank.",
      effects: [{ kind: "resourceMax", resource: "insight", amount: 2 }]
    },

    // ---- THE WATCHING LINE — what makes her HER ----
    observation: {
      name: "Observation", tier: 1, cost: 2, requires: ["sharpEar"],
      blurb: "A standing watch showing every enemy's intent. Costs insight each round, toggled without spending a turn.",
      effects: [{ kind: "skill", skillId: "observationMode" }]
    },
    quietUpkeep: {
      name: "Quiet Upkeep", tier: 2, cost: 2, maxRank: 2, requires: ["observation"],
      blurb: "Observation costs one less insight per round.",
      effects: [{ kind: "upkeepDiscount", amount: 1 }]
    },
    focusedStudy: {
      name: "Focused Study", tier: 2, cost: 2, requires: ["observation"],
      blurb: "Fix on one enemy for a great deal of insight, at the cost of her next turn.",
      effects: [{ kind: "skill", skillId: "focusedStudy" }]
    },
    readTheField: {
      name: "Read the Field", tier: 3, cost: 3, requires: ["focusedStudy"],
      blurb: "Call out what everything is about to do, all at once.",
      effects: [{ kind: "skill", skillId: "readTheField" }]
    },

    // ---- THE REACTION LINE — she acts on OTHER people's turns ----
    waitingForIt: {
      name: "Waiting For It", tier: 2, cost: 2, requires: ["attentive"],
      blurb: "Watch an ally. When something attacks them, answer with a free strike that cannot miss.",
      effects: [{ kind: "skill", skillId: "doubleTap" }]
    },
    sawItComing: {
      name: "Saw It Coming", tier: 3, cost: 3, maxRank: 2, requires: ["waitingForIt"],
      blurb: "Her reactions hit harder per rank.",
      effects: [{ kind: "reactionPower", amount: 0.3 }]
    },
    twoEyesOpen: {
      name: "Two Eyes Open", tier: 4, cost: 4, requires: ["sawItComing", "quietUpkeep"],
      blurb: "She can hold TWO standing reactions at once.",
      effects: [{ kind: "reactionSlots", amount: 1 }]
    },

    // ---- THE PEOPLE LINE — the only class that touches bonds ----
    headsUp: {
      name: "Heads Up", tier: 1, cost: 1, requires: ["attentive"],
      blurb: "A word of warning makes an ally much harder to hit.",
      effects: [{ kind: "skill", skillId: "headsUp" }]
    },
    steadyNerves: {
      name: "Steady Nerves", tier: 2, cost: 2, requires: ["headsUp"],
      blurb: "Clear what's on an ally and steady their resolve.",
      effects: [{ kind: "skill", skillId: "steadyNerves" }]
    },
    makeAmends: {
      name: "Make Amends", tier: 3, cost: 3, requires: ["steadyNerves"],
      blurb: "Improve how two allies regard each other, mid-fight. Nobody else can do this.",
      effects: [{ kind: "skill", skillId: "makeAmends" }]
    },
    readsARoom: {
      name: "Reads a Room", tier: 3, cost: 3, maxRank: 3, requires: ["steadyNerves"],
      blurb: "See more of what lies between other people, out of combat.",
      effects: [{ kind: "bondSight", amount: 1 }]
    },
    quietAuthority: {
      name: "Quiet Authority", tier: 4, cost: 4, requires: ["makeAmends", "readsARoom"],
      blurb: "Her presence generates cohesion every round she is standing.",
      effects: [{ kind: "cohesionRegen", amount: 2 }]
    }
  },

  miner: {
    // ---- OPENERS ----
    stoneShoulders: {
      name: "Stone Shoulders", tier: 1, cost: 1, maxRank: 3,
      blurb: "+3 health per rank.",
      effects: [{ kind: "stat", stat: "health", amount: 3 }]
    },
    thickHide: {
      name: "Thick Hide", tier: 1, cost: 1, maxRank: 3,
      blurb: "+1 defense per rank.",
      effects: [{ kind: "stat", stat: "defense", amount: 1 }]
    },

    // ---- THE WALL — being the thing everything hits ----
    ringTheRock: {
      name: "Ring the Rock", tier: 1, cost: 2, requires: ["thickHide"],
      blurb: "Strike the stone itself. Every enemy turns toward the noise for two rounds.",
      effects: [{ kind: "skill", skillId: "ringTheRock" }]
    },
    loadBearing: {
      name: "Load-Bearing", tier: 2, cost: 2, maxRank: 3, requires: ["ringTheRock"],
      blurb: "Every 3 grit he holds is +1 defense. Spending it makes him softer.",
      effects: [{ kind: "gritDefense", amount: 1 }]
    },
    stubborn: {
      name: "Stubborn", tier: 3, cost: 3, requires: ["loadBearing"],
      blurb: "Once per fight, survives a killing blow at 1 health.",
      effects: [{ kind: "surviveOnce" }]
    },
    shoreItUp: {
      name: "Shore It Up", tier: 3, cost: 3, requires: ["loadBearing"],
      blurb: "Spend grit to protect the whole party this round.",
      effects: [{ kind: "skill", skillId: "shoreItUp" }]
    },

    // ---- THE PICK — spending what he took ----
    strikeTheEarth: {
      name: "Strike the Earth", tier: 2, cost: 2, requires: ["stoneShoulders"],
      blurb: "Several blows on one target, each harder than the last.",
      effects: [{ kind: "skill", skillId: "strikeTheEarth" }]
    },
    weakenTheEarth: {
      name: "Weaken the Earth", tier: 2, cost: 2, requires: ["strikeTheEarth"],
      blurb: "Stone damage that leaves the target softer for everyone after.",
      effects: [{ kind: "skill", skillId: "weakenTheEarth" }]
    },
    deepLungs: {
      name: "Deep Lungs", tier: 2, cost: 2, maxRank: 3, requires: ["stoneShoulders"],
      blurb: "+2 maximum grit per rank.",
      effects: [{ kind: "resourceMax", resource: "grit", amount: 2 }]
    },
    bringItDown: {
      name: "Bring It Down", tier: 4, cost: 4, requires: ["weakenTheEarth", "stubborn"],
      blurb: "Above 60% grit only: the ceiling comes down on everything opposite.",
      effects: [{ kind: "skill", skillId: "caveIn" }]
    },

    // ---- THE FACE — out of combat ----
    minersEye: {
      name: "Miner's Eye", tier: 1, cost: 2, maxRank: 3,
      blurb: "Quarrying turns up rarer materials. Applies to the whole colony's work.",
      effects: [{ kind: "rareFindBonus", amount: 0.4 }]
    },
    seamSense: {
      name: "Seam Sense", tier: 2, cost: 2, requires: ["minersEye"],
      blurb: "Every quarrying run yields a little more stone.",
      effects: [{ kind: "gatherBonus", resource: "stone", amount: 0.25 }]
    }
  },

  // Written in the ENGINE schema (description / bonuses /
  // grantsSkill / personalEffects). Seeds are nodes: discovering
  // a plant IS learning it.
  botanist: {
    // ---- OPENERS ----
    patientHands: {
      id: "patientHands", maxRank: 3, name: "Patient Hands",
      description: "+2 willpower per rank. Her plants draw on it.",
      cost: 1, requires: [], bonuses: { willpower: 2 }
    },
    fieldNotes: {
      id: "fieldNotes", maxRank: 3, name: "Field Notes",
      description: "+2 health per rank.",
      cost: 1, requires: [], bonuses: { health: 2 }
    },

    // ---- SEEDS — each one discovered is one learned ----
    stranglevine: {
      id: "stranglevine", name: "Stranglevine",
      description: "A vine that tightens every turn and snaps shut as it withers.",
      cost: 2, requires: ["patientHands"], grantsSkill: "plant_stranglevine"
    },
    ironbark: {
      id: "ironbark", name: "Ironbark",
      description: "Bark that thickens over its host and hardens into a shield.",
      cost: 2, requires: ["fieldNotes"], grantsSkill: "plant_ironbark"
    },
    sunpetal: {
      id: "sunpetal", name: "Sunpetal",
      description: "Sharpens its host's eye, then scatters light over their whole side.",
      cost: 2, requires: ["ironbark"], grantsSkill: "plant_sunpetal"
    },
    rotcap: {
      id: "rotcap", name: "Rotcap",
      description: "A slow fungus that softens its host and spores everyone beside it.",
      cost: 3, requires: ["stranglevine"], grantsSkill: "plant_rotcap"
    },
    leechwort: {
      id: "leechwort", name: "Leechwort",
      description: "Draws from its host and gives it to whoever on the other side needs it most.",
      cost: 3, requires: ["rotcap"], grantsSkill: "plant_leechwort"
    },

    // ---- TENDING ----
    fertilize: {
      id: "fertilize", name: "Fertilize",
      description: "Feed a plant so it withers harder.",
      cost: 2, requires: ["patientHands"], grantsSkill: "fertilizePlant"
    },
    germinate: {
      id: "germinate", name: "Germinate",
      description: "Ready the next seed while the current one grows.",
      cost: 2, requires: ["fieldNotes"], grantsSkill: "germinate"
    },
    transplant: {
      id: "transplant", name: "Transplant",
      description: "Move a plant from one host to another without losing anything.",
      cost: 3, requires: ["fertilize"], grantsSkill: "transplantPlant"
    },
    weeding: {
      id: "weeding", name: "Weeding",
      description: "Pull a helpful effect off an enemy.",
      cost: 2, requires: ["germinate"], grantsSkill: "weeding"
    },

    // ---- THE GARDEN ITSELF ----
    deepRoots: {
      id: "deepRoots", maxRank: 2, name: "Deep Roots",
      description: "Every plant lasts one turn longer per rank.",
      cost: 2, requires: ["germinate"]
    },
    greenThumb: {
      id: "greenThumb", maxRank: 3, name: "Green Thumb",
      description: "Every plant is 15% stronger per rank.",
      cost: 2, requires: ["fertilize"]
    },
    fireHardy: {
      id: "fireHardy", maxRank: 2, name: "Fire-Hardy Stock",
      description: "Plants are 20% less likely to burn per rank. Two ranks and they never do.",
      cost: 3, requires: ["deepRoots"]
    },
    secondPlot: {
      id: "secondPlot", name: "Second Plot",
      description: "She can tend two plants at once.",
      cost: 4, requires: ["transplant", "deepRoots"]
    },

    // ---- OUT OF COMBAT ----
    knowsTheHedgerow: {
      id: "knowsTheHedgerow", maxRank: 3, name: "Knows the Hedgerow",
      description: "Foraging turns up rarer finds. Applies to the whole colony's foraging.",
      cost: 2, requires: [], personalEffects: { forageEye: 1 }
    }
  },

  farmer: {
    steadyHands: {
      id: "steadyHands", maxRank: 3, name: "Weathered",
      description: "A life outdoors. Tougher than they look.",
      cost: 1, requires: [], bonuses: { health: 4, willpower: 2 }
    },
    hardyStock: {
      id: "hardyStock", name: "Hardy Stock",
      description: "Steadies an ally against what's coming.",
      cost: 1, requires: ["steadyHands"], grantsSkill: "hardyStock"
    },
    sharedRations: {
      id: "sharedRations", name: "Shared Rations",
      description: "Something kept back for exactly this. Heals the whole party.",
      cost: 3, requires: ["hardyStock"], grantsSkill: "sharedRations"
    },
    deepStores: {
      id: "deepStores", maxRank: 3, name: "Deep Stores",
      description: "Always has more put by than anyone expected.",
      cost: 2, requires: ["hardyStock"], bonuses: { fodderMax: 4 }
    },
    goodGround: {
      id: "goodGround", maxRank: 3, name: "Good Ground",
      description: "Reads soil the way others read weather. Better returns from any site they work.",
      cost: 2, requires: ["steadyHands"], personalEffects: { gatherBonus: 3 }
    }
  },

  // GATING OPTIONS on any node:
  //   requires        — other node ids in the same tree
  //   requiresCounter — { battlesWon: 3 } etc, from state.npcCounters
  //   requiresEvent   — a flag name; the node stays HIDDEN until
  //                     state.flags[name] is true
  //
  // HOW TO ADD A NODE:
  // 1. Add a key under the right class.
  // 2. Set cost and `requires` (empty array for a root node).
  // 3. Give it grantsSkill, bonuses, personalEffects — or several.
  // 4. For a COLONY-wide capability, don't add a node at all —
  //    add a milestone in data/milestones.js instead.

};
