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
    description: "Takes noticeably less from a heavy blow.",
    effects: { flatDamageReduction: 1 }
  },
  shockAbsorbing: {
    id: "shockAbsorbing", maxLevel: 2, name: "Shock-Absorbing",
    description: "The first hit each fight lands soft.",
    effects: { firstHitReduction: 4 }
  },
  lastStand: {
    id: "lastStand", maxLevel: 3, name: "Last Stand",
    description: "Below a quarter health, defense climbs sharply.",
    effects: { desperateDefense: 4 }
  },

  // ---------- OFFENSIVE ----------
  ashbound: {
    id: "ashbound", maxLevel: 3, name: "Ashbound",
    description: "Hits harder the worse things get.",
    effects: { woundedStrength: 3 }
  },
  keenLined: {
    id: "keenLined", name: "Keen-Lined",
    description: "Damage lands closer to its top end.",
    effects: { accuracyBonus: 3 }, maxLevel: 3
  },

  // The stacking example: each piece carrying it adds another
  // 5%. Three pieces is +15%. `maxLevel` stops it running away.
  focusUp: {
    id: "focusUp", name: "Focus Up",
    description: "Every piece sharpens the eye a little further.",
    effects: { accuracyPercent: 0.05 }, maxLevel: 5
  },
  bloodedge: {
    id: "bloodedge", name: "Bloodedge",
    description: "Each piece bites a little deeper.",
    effects: { damagePercent: 0.04 }, maxLevel: 5
  },

  // ---------- FIELD / UTILITY ----------
  // These matter OUTSIDE combat, which is what stops armour
  // choice from being a pure damage calculation.
  deepPocketed: {
    id: "deepPocketed", maxLevel: 3, name: "Deep-Pocketed",
    description: "Room for one more thing in the pack.",
    effects: { packSlots: 1 }
  },
  warmLined: {
    id: "warmLined", maxLevel: 2, name: "Warm-Lined",
    description: "The lightless places bite less. Cohesion frays slower.",
    effects: { cohesionDrainResist: 1 }
  },
  quietSoled: {
    id: "quietSoled", maxLevel: 3, name: "Quiet-Soled",
    description: "Fewer things notice you moving.",
    effects: { ambushResist: 0.15 }
  },
  surefooted: {
    id: "surefooted", maxLevel: 2, name: "Surefooted",
    description: "Harder to knock out of the turn order.",
    effects: { sluggishResist: 2 }
  },
  wellFitted: {
    id: "wellFitted", maxLevel: 3, name: "Well-Fitted",
    description: "Nothing catches or chafes. Recovers better overnight.",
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
    description: "Broken in over long shifts. Colony projects come together faster.",
    effects: { projectSpeed: 1 }
  },
  steadyApron: {
    id: "steadyApron", maxLevel: 3, name: "Steady Apron",
    description: "Nothing catches, nothing slips. Crafting goes wrong less often.",
    effects: { warpResist: 0.04 }
  },
  measuredCut: {
    id: "measuredCut", maxLevel: 3, name: "Measured Cut",
    description: "Wastes less of what it's given. Some materials survive the work.",
    effects: { materialRecovery: 0.15 }
  },
  patientHands: {
    id: "patientHands", maxLevel: 2, name: "Patient Hands",
    description: "Commissioned work finishes ahead of the promised day.",
    effects: { commissionSpeed: 1 }
  },
  scholarsSleeves: {
    id: "scholarsSleeves", maxLevel: 2, name: "Scholar's Sleeves",
    description: "Ink doesn't smear and pages stay flat. Tomes are written sooner.",
    effects: { writingSpeed: 1 }
  },

  gatherersEye: {
    id: "gatherersEye", maxLevel: 3, name: "Gatherer's Eye",
    description: "Comes back from a work site with more.",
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
