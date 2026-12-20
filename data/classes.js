// ===========================================================
// JOB CLASSES
// ===========================================================
// What an NPC actually DOES in a fight. Each class has its own
// resource ("gimmick") that it builds and spends, which is what
// separates classes mechanically rather than just numerically.
//
// The player is NOT a combatant. You are the conductor: you
// spend command points on orders, and your allies fight. Defeat
// means the party retreats, not that you die.
// ===========================================================

const classes = {

  // ---------- TIER 0 (v119) ----------
  // Where everyone starts. Plain, no gimmick resource, so a new
  // player learns orders before learning heat or supply. Every
  // trade is promoted into from levels in these (data/promotions.js).
  // Their skills are deliberately simple; the trades are where
  // the interesting resources live.

  warrior: {
    id: "warrior",
    name: "Warrior",
    role: "Front line",
    blurb: "Stands in front and hits what's there. Everyone who works with their hands starts here.",
    baseStats: { health: 16, strength: 6, defense: 5, dexterity: 3, accuracy: 4, willpower: 4 },
    skills: ["heavyBlow", "standFirm"]
  },

  explorer: {
    id: "explorer",
    name: "Explorer",
    role: "Scout / precision",
    blurb: "Watches first and moves quickly. Everyone who reads ground or people starts here.",
    baseStats: { health: 13, strength: 4, defense: 4, dexterity: 6, accuracy: 6, willpower: 5 },
    skills: ["sizeUp", "aimedThrow"]
  },

  medic: {
    id: "medic",
    name: "Medic",
    role: "Support / healing",
    blurb: "Keeps people standing. Everyone who looks after others starts here.",
    baseStats: { health: 13, strength: 3, defense: 4, dexterity: 5, accuracy: 5, willpower: 7 },
    skills: ["patchUp", "steadyBreathing"]
  },


  blacksmith: {
    id: "blacksmith",
    name: "Blacksmith",
    role: "Buffer / striker, depending on temperature",
    // GIMMICK — HEAT BANDS.
    //
    //   COLD        skills work, nothing special
    //   FIRED UP    buffs gain a bonus effect, strikes add fire
    //   OVERHEATED  support WEAKENS, all damage becomes fire,
    //               and it ends only when the bar is empty
    //
    // Overheating is a MODE CHANGE rather than a punishment: the
    // support half collapses and the damage half takes over, so
    // the way out is to go aggressive. Heat also decays every
    // round, so the sweet spot is maintained, not parked in.
    //
    // What builds heat is itself a choice — a free swing builds
    // a little, Bellows a lot for a turn, Fan the Flames most
    // but for Energy. Greed is how you overheat by accident.
    resource: { id: "heat", name: "Heat", max: 12, startsAt: 0 },
    bands: { firedUp: 0.40, overheat: 0.85 },
    baseStats: { health: 16, strength: 6, defense: 5, dexterity: 3, accuracy: 5, willpower: 5 },
    skills: ["hammerStrike", "workTheBellows", "armourUp", "sharpenBlade"]
  },

  quartermaster: {
    id: "quartermaster",
    name: "Quartermaster",
    role: "Sustain / Command",
    // GIMMICK — Supply. A finite stock spent on keeping people
    // standing. Doesn't regenerate as fast as Heat, so it's
    // about deciding WHEN, not how often.
    // STARTS FULL AND DOES NOT REGENERATE. What she packed is
    // what she has. The only refill is taking it off somebody
    // else, so a refill costs the party rather than being income.
    resource: { id: "supply", name: "Supply", max: 10, startsAt: 10, noRegen: true },
    baseStats: { health: 13, strength: 4, defense: 5, dexterity: 5, accuracy: 5, willpower: 8 },
    skills: ["measuredStrike", "fieldDressing", "rationing"]
  },

  listener: {
    id: "listener",
    name: "Listener",
    role: "Control / Insight",
    // GIMMICK — Insight. Built by observing rather than acting,
    // spent on steadying allies and reading enemies. The class
    // that makes the party's MINDS the battlefield, which fits
    // what she does out of combat too.
    // Insight is WATCHFULNESS. It is spent to stay alert —
    // Observation charges upkeep every round — rather than
    // spent to cast. She starts low and must earn her footing.
    resource: { id: "insight", name: "Insight", max: 14, startsAt: 3 },
    baseStats: { health: 12, strength: 3, defense: 4, dexterity: 6, accuracy: 8, willpower: 7 },
    skills: ["observe", "headsUp", "steadyNerves"]
  },

  // ---------- UNLOCKED BY BUILDING ----------
  // These aren't available at the start. A work site reaching a
  // certain level unlocks the trade (see `unlocksClass` in
  // data/buildings.js), and having someone in that trade is what
  // lets the site go further still. Build -> role -> better site.

  miner: {
    id: "miner",
    name: "Miner",
    role: "Extraction / Endurance",
    // GIMMICK — Grit. Builds by taking hits rather than dealing
    // them, spent on heavy strikes and shrugging off punishment.
    // The class that gets stronger the longer a fight drags.
    // GRIT is accumulated punishment — built mostly by BEING HIT.
    // It also raises his defense, so spending it makes him softer.
    // Armour he builds and ammunition he spends, from one pool.
    resource: { id: "grit", name: "Grit", max: 12, startsAt: 0, fromDamage: true },
    baseStats: { health: 18, strength: 6, defense: 6, dexterity: 2, accuracy: 4, willpower: 4 },
    skills: ["pickSwing", "bracedStance", "ringTheRock"]
  },

  // Replaced the Forester, which was the Hunter under another
  // name — both marked a target and spent marks on a precise
  // strike, down to sharing a resource id.
  botanist: {
    id: "botanist",
    name: "Botanist",
    role: "Control / support, by patience",
    // GIMMICK — THE GARDEN. No resource bar at all. She tends one
    // plant at a time (more with Second Plot), on anyone, friend
    // or enemy. It acts at the end of its host's turn, every turn,
    // then withers with its signature effect. Fire can burn it
    // away before it ever withers. Her decisions are where to
    // plant, when to cut, and what to plant next.
    baseStats: { health: 13, strength: 3, defense: 4, dexterity: 6, accuracy: 5, willpower: 9 },
    skills: ["plant_waterLilyBlade", "plant_hurtMeNot", "waterPlant", "takeACutting"]
  },

  farmer: {
    id: "farmer",
    name: "Farmer",
    role: "Sustain / Provision",
    // GIMMICK — Yield. Accumulates slowly and is spent keeping
    // people standing. The least combat-focused class, and the
    // one that most improves what the colony eats.
    resource: { id: "fodder", name: "Fodder", max: 8, startsAt: 2 },
    baseStats: { health: 16, strength: 5, defense: 5, dexterity: 4, accuracy: 4, willpower: 6 },
    skills: ["scytheSweep", "sharedRations", "hardyStock"]
  },

  // STATS: health, attack, defense, dexterity, accuracy, willpower.
  // Accuracy nudges damage rolls upward (a precise hit lands
  // closer to its top end); willpower shortens how long negative
  // statuses (like Sluggish) linger on that character. Neither
  // is a hard gate — they're a lean toward consistency, not a
  // miss/hit system, so a low-accuracy character still always
  // connects, just with rougher damage variance.
  //
  // HOW TO ADD A NEW CLASS:
  // 1. Add an entry with id / name / role.
  // 2. Give it a `resource` — its own gimmick, not a copy of
  //    another class's. The resource should imply a rhythm.
  // 3. Set baseStats and list its `skills` (ids from
  //    data/skills.js).
  // 4. Point an npc at it with `classId` in data/npcs.js.,

  chef: {
    id: "chef",
    name: "Cook",
    blurb: "Keeps everyone fed, which in a place like this is most of morale.",
    // Builds by feeding people rather than by fighting — the
    // Cook arrives with whatever they brought and spends it
    // keeping the party upright.
    resource: { id: "larder", name: "Larder", max: 12 },
    baseStats: { health: 16, strength: 4, defense: 5, dexterity: 3, accuracy: 4, willpower: 8 },
    skills: ["tendTheFire", "hotMeal", "sharpenAppetite"],
    growth: { health: 1.1, strength: 0.8, defense: 1.0, dexterity: 0.9, accuracy: 1.0, willpower: 1.2 }
  },

  hunter: {
    id: "hunter",
    name: "Hunter",
    blurb: "Reads the ground, finds the thing, and is usually somewhere you are not.",
    // Marks build by observing rather than by striking — she
    // spends a round learning a creature and then everything
    // afterward is cheaper. A rhythm of patience then payoff.
    resource: { id: "marks", name: "Marks", max: 10 },
    baseStats: { health: 12, strength: 5, defense: 3, dexterity: 7, accuracy: 9, willpower: 4 },
    skills: ["readTheGround", "loose"],
    growth: { health: 0.95, strength: 1.0, defense: 0.9, dexterity: 1.25, accuracy: 1.25, willpower: 1.0 }
  },

  // ===========================================================
  // ADVANCED TRADES
  // ===========================================================
  // DESIGN NOTES, since these differ from ordinary trades in
  // ways that matter:
  //
  // 1. Each needs TWO OR THREE ordinary trades, and the
  //    combination has to mean something. There is deliberately
  //    no advanced trade for every pairing — only for the ones
  //    that say something about the person who got there.
  //
  // 2. `combatOnly: true`. They have short, strong trees and no
  //    town effects or milestones. Ordinary trades remain the
  //    colony's economic layer, so there is always a reason to
  //    keep somebody in one — and no reason to rush past them.
  //
  // 3. They CARRY their prerequisites: an advanced trade grants
  //    the skills and resource pools of every prerequisite the
  //    person actually mastered. Two Emberwrights who arrived
  //    differently play differently.
  //
  // ADVANCED TRADES
  // ===========================================================
  // Not simply better versions of ordinary trades — they are
  // what happens when somebody who knows a craft properly gets
  // close to whatever is buried under this island. Each needs
  // real depth in one or two ordinary trades, and each is
  // thematically downstream of the ruins rather than of the
  // mainland.
  //
  // `requires` is measured per-person in nodes unlocked
  // (including banked), so mastery survives changing trade.
  // `requiresFlag` gates on a discovery — currently bypassed by
  // ADVANCED_TESTING in systems/classchange.js.
  // ===========================================================

  emberwright: {
    id: "emberwright",
    name: "Emberwright",
    advanced: true,
    // Smith who can also read stone. Knowing metal is not enough
    // — ruin-metal behaves like the rock it came out of.
    requires: { blacksmith: 5, miner: 4 },
    requiresFlag: "foundRuinMetal",
    blurb: "A smith who can read the stone as well as the metal, and worked out that the ruin-iron keeps its heat.",
    combatOnly: true,
    // Heat no longer cools between fights — it BANKS, which
    // changes the whole rhythm of the class.
    resource: { id: "heat", name: "Banked Heat", max: 20 },
    baseStats: { health: 18, strength: 8, defense: 6, dexterity: 3, accuracy: 6, willpower: 5 },
    skills: ["hammerStrike", "emberBrand", "kindleWithin"],
    growth: { health: 1.15, strength: 1.25, defense: 1.1, dexterity: 0.9, accuracy: 1.0, willpower: 1.0 }
  },

  augur: {
    id: "augur",
    name: "Augur",
    advanced: true,
    // Listening plus the discipline to write it down. Without
    // the record it is just a feeling; with it, it is a method.
    requires: { listener: 5, quartermaster: 4 },
    requiresFlag: "sawStandingStone",
    blurb: "Listened long enough, in the right place, and kept records careful enough to notice the pattern.",
    combatOnly: true,
    resource: { id: "insight", name: "Insight", max: 14 },
    baseStats: { health: 13, strength: 3, defense: 4, dexterity: 6, accuracy: 8, willpower: 12 },
    skills: ["listenClose", "readTheField", "borrowedCertainty", "gloomTether"],
    growth: { health: 0.95, strength: 0.8, defense: 0.95, dexterity: 1.05, accuracy: 1.15, willpower: 1.4 }
  },

  wayfarer: {
    id: "wayfarer",
    name: "Wayfarer",
    advanced: true,
    // A hybrid: needs real depth in BOTH, which means having
    // actually changed trade once and kept the old progress.
    // Three trades: reads the ground, knows what to carry, and
    // can live off what grows. The deepest requirement, and the
    // one that most rewards a long detour.
    requires: { hunter: 4, quartermaster: 3, botanist: 3 },
    requiresFlag: "foundRuinMetal",
    blurb: "Reads the ground, knows what to carry across it, and can live off what grows on the way.",
    combatOnly: true,
    resource: { id: "marks", name: "Marks", max: 14 },
    baseStats: { health: 15, strength: 6, defense: 4, dexterity: 9, accuracy: 9, willpower: 3 },
    skills: ["readTheGround", "loose", "trailBlaze"],
    growth: { health: 1.0, strength: 1.0, defense: 1.0, dexterity: 1.3, accuracy: 1.25, willpower: 1.05 }
  },

  hearthkeeper: {
    id: "hearthkeeper",
    name: "Hearthkeeper",
    advanced: true,
    // Feeding people and growing what feeds them. The only
    // advanced trade that is still fundamentally about care.
    requires: { chef: 5, farmer: 4 },
    requiresFlag: "foundRuinMetal",
    blurb: "Keeps a fire that does more than cook, and knows exactly what went into it. Nobody has asked too closely how.",
    combatOnly: true,
    resource: { id: "larder", name: "Hearth", max: 18 },
    baseStats: { health: 20, strength: 4, defense: 7, dexterity: 3, accuracy: 4, willpower: 8 },
    skills: ["tendTheFire", "hotMeal", "sharpenAppetite", "bankedFire"],
    growth: { health: 1.3, strength: 0.9, defense: 1.2, dexterity: 0.85, accuracy: 1.0, willpower: 1.3 }
  },

  doctor: {
    id: "doctor",
    name: "Physician",
    blurb: "Keeps people working, which on an island this size is the same as keeping them alive.",
    // Builds by tending rather than striking. Spent on keeping
    // somebody upright who has no business still being upright.
    resource: { id: "supply", name: "Kit", max: 12 },
    baseStats: { health: 12, strength: 3, defense: 4, dexterity: 6, accuracy: 7, willpower: 8 },
    skills: ["takeStock", "fieldDressing", "holdTheWound"],
    growth: { health: 1.0, strength: 0.85, defense: 1.0, dexterity: 1.1, accuracy: 1.1, willpower: 1.25 }
  }
};
