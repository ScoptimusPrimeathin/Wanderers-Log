// ===========================================================
// ARMOUR SKILLS
// ===========================================================
// A SEPARATE pool from the skill trees. These are passive
// properties of the gear itself, not things a person learns —
// take the coat off and they're gone. They stack across every
// worn piece, so a full outfit is a build.
//
// Deliberately kept apart from data/skills.js: tree skills are
// ACTIONS a character chooses, armour skills are CONDITIONS that
// are simply true while worn. Mixing them would mean a piece of
// armour could grant a combat action, which muddies whose
// ability it is.
//
// HOW THEY APPLY: each declares named `effects`. Systems ask
// getArmourEffect(state, npcId, "<name>") and get the summed
// total across everything that person is wearing.
// ===========================================================

const armourSkills = {

  // ---------- DEFENSIVE ----------
  ironbacked: {
    id: "ironbacked", maxLevel: 3, name: "Ironbacked",
    description: "Takes 1 less damage from every hit, per piece worn (up to 3 pieces).",
    effects: { flatDamageReduction: 1 }
  },
  shockAbsorbing: {
    id: "shockAbsorbing", maxLevel: 2, name: "Shock-Absorbing",
    description: "The first hit this person takes in each fight does 4 less damage, per piece worn (up to 2 pieces).",
    effects: { firstHitReduction: 4 }
  },
  lastStand: {
    id: "lastStand", maxLevel: 3, name: "Last Stand",
    description: "Below a quarter of their health, takes 4 less damage from every hit, per piece worn (up to 3 pieces).",
    effects: { desperateDefense: 4 }
  },

  // ---------- OFFENSIVE ----------
  ashbound: {
    id: "ashbound", maxLevel: 3, name: "Ashbound",
    description: "Below half their health, +3 Strength on attacks, per piece worn (up to 3 pieces).",
    effects: { woundedStrength: 3 }
  },
  keenLined: {
    id: "keenLined", name: "Keen-Lined",
    description: "+3 Accuracy, per piece worn (up to 3 pieces).",
    effects: { accuracyBonus: 3 }, maxLevel: 3
  },

  // The stacking example: each piece carrying it adds another
  // 5%. Three pieces is +15%. `maxLevel` stops it running away.
  focusUp: {
    id: "focusUp", name: "Focus Up",
    description: "+5% Accuracy, per piece worn (up to 5 pieces).",
    effects: { accuracyPercent: 0.05 }, maxLevel: 5
  },
  bloodedge: {
    id: "bloodedge", name: "Bloodedge",
    description: "+4% Strength on attacks, per piece worn (up to 5 pieces).",
    effects: { damagePercent: 0.04 }, maxLevel: 5
  },

  // ---------- FIELD / UTILITY ----------
  // These matter OUTSIDE combat, which is what stops armour
  // choice from being a pure damage calculation.
  deepPocketed: {
    id: "deepPocketed", maxLevel: 3, name: "Deep-Pocketed",
    description: "+1 slot in the expedition pack, per piece worn (up to 3 pieces).",
    effects: { packSlots: 1 }
  },
  warmLined: {
    id: "warmLined", maxLevel: 2, name: "Warm-Lined",
    description: "In dark places that drain Cohesion each step, drains 1 less per step, per piece (up to 2). The best-equipped person in the party counts.",
    effects: { cohesionDrainResist: 1 }
  },
  quietSoled: {
    id: "quietSoled", maxLevel: 3, name: "Quiet-Soled",
    description: "Ambush chance in the dungeon is 15% lower, per piece worn (up to 3 pieces). The best-equipped person in the party counts.",
    effects: { ambushResist: 0.15 }
  },
  surefooted: {
    id: "surefooted", maxLevel: 2, name: "Surefooted",
    description: "25% chance to shrug off being knocked out of the turn order, per piece worn (up to 2 pieces).",
    effects: { sluggishResist: 0.25 }
  },
  wellFitted: {
    id: "wellFitted", maxLevel: 3, name: "Well-Fitted",
    description: "+2 to the party's overnight rest, per piece worn (up to 3 pieces). The best-equipped person in the colony counts.",
    effects: { restBonus: 2 }
  },
  // ---------- WORK ----------
  // These matter on the days someone STAYS BEHIND. An NPC is
  // either on an expedition or working in town, never both
  // (projects and commissions skip anyone taken out that day),
  // so there is no wardrobe to swap — gearing someone for their
  // trade IS the decision, and it competes with taking them
  // exploring at all.
  //
  // Deliberately not flat output bonuses: a percentage on a
  // number you rarely look at is the dull version. These change
  // how work BEHAVES.

  wellWorn: {
    id: "wellWorn", maxLevel: 3, name: "Well-Worn",
    description: "Colony projects this person works on gain 1 extra day of progress each day, per piece worn (up to 3 pieces).",
    effects: { projectSpeed: 1 }
  },
  steadyApron: {
    id: "steadyApron", maxLevel: 3, name: "Steady Apron",
    description: "Crafting is 4% less likely to come out warped, per piece worn (up to 3 pieces).",
    effects: { warpResist: 0.04 }
  },
  measuredCut: {
    id: "measuredCut", maxLevel: 3, name: "Measured Cut",
    description: "15% chance per material to get it back after crafting, per piece worn (up to 3 pieces).",
    effects: { materialRecovery: 0.15 }
  },
  patientHands: {
    id: "patientHands", maxLevel: 2, name: "Patient Hands",
    description: "Commissions this person takes on gain 1 extra day of progress each day, per piece worn (up to 2 pieces).",
    effects: { commissionSpeed: 1 }
  },
  scholarsSleeves: {
    id: "scholarsSleeves", maxLevel: 2, name: "Scholar's Sleeves",
    description: "Tomes this person writes gain 1 extra day of progress each day, per piece worn (up to 2 pieces).",
    effects: { writingSpeed: 1 }
  },

  gatherersEye: {
    id: "gatherersEye", maxLevel: 3, name: "Gatherer's Eye",
    description: "+2 resources from every work-site gather, per piece worn (up to 3 pieces). The best-equipped person in the colony counts.",
    effects: { gatherBonus: 2 }
  }

  // HOW TO ADD ONE:
  // 1. Add an entry with an `effects` object.
  // 2. Have whatever system cares read it via
  //    getArmourEffect(state, npcId, "<effectName>").
  // Nothing else is needed — the equipment system sums it.

};

// ===========================================================
// WARPS
// ===========================================================
// When a craft goes wrong the piece isn't ruined — it comes out
// WARPED. Stats shift rather than vanish, so a warped piece is
// usually worse at what it was for and better at something else.
// That makes a bad roll into a niche item rather than a loss,
// and gives a reason to keep crafting the same piece.
// ===========================================================

const armourWarps = {
  overworked: {
    id: "overworked", prefix: "Overworked",
    description: "Beaten thinner than intended. Lighter, but it gives.",
    shift: { defense: -2, dexterity: +3 }
  },
  heavyset: {
    id: "heavyset", prefix: "Heavyset",
    description: "Too much material went in. It stops more and slows you.",
    shift: { defense: +3, dexterity: -2 }
  },
  illFitting: {
    id: "illFitting", prefix: "Ill-Fitting",
    description: "It never sat right. Awkward, but oddly hard to hurt through.",
    shift: { health: +4, accuracy: -2 }
  },
  scorched: {
    id: "scorched", prefix: "Scorched",
    description: "Held too long in the heat. Brittle, and strangely fierce.",
    shift: { strength: +3, defense: -1 }
  },
  doubleStitched: {
    id: "doubleStitched", prefix: "Double-Stitched",
    description: "Someone lost their place and sewed it twice. It shows, and it holds.",
    shift: { defense: +2, willpower: +1, dexterity: -1 }
  },
  looseWoven: {
    id: "looseWoven", prefix: "Loose-Woven",
    description: "Slack in every seam. Breathes well, protects poorly.",
    shift: { dexterity: +4, defense: -3 }
  },

  // A rare GOOD warp — the mistake that turns out better than
  // the plan. Keeps the gamble genuinely two-sided.
  inspired: {
    id: "inspired", prefix: "Inspired", rare: true,
    description: "Something went wrong and came out better than the pattern called for.",
    shift: { defense: +2, dexterity: +2, willpower: +2 }
  }
};
