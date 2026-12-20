// ===========================================================
// THE LINK MATRIX
// ===========================================================
// A Link is composed of two pieces:
//
//     CLASS supplies the EFFECT.   NPC supplies the SHAPE.
//
// N characters x M classes gives N x M distinct Links from
// N + M authored pieces, and a character who changes trade
// genuinely changes what they bring.
// ===========================================================

// ---------- WHAT HAPPENS (per class) ----------
const linkEffects = {
  // The smith's link is not a strike — it is him doing his
  // actual job at speed. It fires HIM up instantly and kits the
  // target out, which is what he is for.
  blacksmith:    { name: "Full Forge", target: "ally", kind: "buff",
                   stat: "defense", amount: 5, duration: 3,
                   alsoBuff: { stat: "strength", amount: 5 },
                   firesUpCaster: true },
  // Hers refills a pool rather than a body: the target's
  // resource goes to full and their ceiling rises for the fight.
  quartermaster: { name: "Full Issue", target: "ally", kind: "refill",
                   raisesMax: 3 },
  // Hers SPENDS EVERY POINT of insight and scales with how much
  // was spent — so hoarding watchfulness is itself a plan.
  // Clears what is on them, steadies them, and if it reaches
  // more than one person it improves how they regard each other.
  listener:      { name: "A Word to Everyone", target: "ally", kind: "clarity",
                   spendsAllInsight: true, mendsBonds: true },
  // He is the one character who WANTS to wait for a Link.
  // Participants survive at 1 HP while waiting, so he declares
  // early, fires late, and every hit taken in between makes it
  // bigger.
  miner:         { name: "Everything I Took", target: "enemy", kind: "damage",
                   element: "stone", scalesFrom: "strength", scaling: 0.8,
                   growsWithHitsTaken: 0.35 },
  // Hers BREAKS HER OWN RULE. For one action the one-plant
  // limit lifts: she plants her last seed on the Link's target
  // and it acts immediately. With Spread, every target at once.
  // `target` is replaced at resolution by the seed's `prefers`.
  botanist:      { name: "Full Bloom", target: "enemy", kind: "fullBloom" },
  farmer:        { name: "Second Wind", target: "ally", kind: "energy",
                   amount: 8 },
  chef:          { name: "Something Hot", target: "ally", kind: "heal",
                   scalesFrom: "willpower", scaling: 0.8, cleanses: true },
  hunter:        { name: "Placed Shot", target: "enemy", kind: "damage",
                   scalesFrom: "accuracy", scaling: 1.3 },
  doctor:        { name: "Triage", target: "ally", kind: "heal",
                   scalesFrom: "willpower", scaling: 1.0, cleanses: true,
                   applies: { stat: "defense", amount: 3, duration: 2 } },

  // ---------- ADVANCED ----------
  emberwright:   { name: "Whitening", target: "enemy", kind: "damage",
                   element: "ember", scalesFrom: "strength", scaling: 1.35,
                   condition: "burning" },
  augur:         { name: "Foreknowledge", target: "enemy", kind: "damage",
                   element: "gloom", scalesFrom: "willpower", scaling: 1.15,
                   applies: { stat: "dexterity", amount: -5, duration: 2 } },
  wayfarer:      { name: "Open Ground", target: "allAllies", kind: "buff",
                   stat: "dexterity", amount: 5, duration: 2 },
  hearthkeeper:  { name: "Banked Fire", target: "allAllies", kind: "heal",
                   scalesFrom: "willpower", scaling: 0.7 }
};

// ---------- HOW IT LANDS (per character) ----------
//
// THE COMPOSABILITY RULE: a modifier is defined against THE
// EFFECT'S OWN TARGET SET, never a hardcoded "enemies" or
// "allies". That is what lets any modifier combine with any
// class effect, including classes added later.
//
// It is NOT a ban on flipping sides — `turnabout` does exactly
// that. What a modifier may not do is ASSUME which side the
// class effect was aimed at.
const linkModifiers = {
  spread: {
    id: "spread", name: "Spread",
    blurb: "Applies to every valid target of the effect."
  },
  rebound: {
    id: "rebound", name: "Rebound",
    blurb: "Applies again to the most wounded valid target."
  },
  lateBloom: {
    id: "lateBloom", name: "Late Bloom",
    blurb: "Stronger the later in the turn order it fires."
  },
  opening: {
    id: "opening", name: "Opening",
    blurb: "Stronger when it leads the sequence."
  },
  echo: {
    id: "echo", name: "Echo",
    blurb: "Repeats at reduced strength next round."
  },
  exploit: {
    id: "exploit", name: "Exploit",
    blurb: "Doubled against a target already carrying a condition."
  },
  sustain: {
    id: "sustain", name: "Sustain",
    // Returns the actor's CLASS RESOURCE, never Energy — nothing
    // refills Energy except rest and the Link refill itself.
    blurb: "Returns a share of the magnitude to the actor as their own resource."
  },
  turnabout: {
    id: "turnabout", name: "Turnabout",
    blurb: "Applies a weakened version to the opposite side."
  }
};
