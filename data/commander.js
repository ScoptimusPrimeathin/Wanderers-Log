// ===========================================================
// COMMANDER ABILITIES
// ===========================================================
// What YOU do, as opposed to what you order others to do. These
// cost COHESION and no command point.
//
// WHY NO COMMAND POINT: cohesion already gates how many command
// points you get (1 at low, 2 at 40, 3 at 75 — see
// getCommandPoints). So spending cohesion on an ability already
// costs you orders in LATER rounds. Charging a point as well
// would make these strictly worse than an order and nobody would
// ever use them.
//
// That's also the answer to hoarding: cohesion stops being a
// number you protect and becomes a resource with two competing
// uses — breadth of orders now, or one decisive intervention.
// ===========================================================

const commanderAbilities = {

  rally: {
    id: "rally",
    name: "Rally",
    description: "You raise your voice and the party finds its feet.",
    cost: 15,
    requiresNode: null, // available from the start
    effect: { kind: "healParty", scaling: 0.5 },
    log: "You call them back together."
  },

  holdTheLine: {
    id: "holdTheLine",
    name: "Hold the Line",
    description: "Everyone braces. The whole party's defense rises for two rounds.",
    cost: 20,
    requiresNode: "steadyCommand",
    effect: { kind: "partyBuff", stat: "defense", amount: 4, duration: 2 },
    log: "You give one order and the line holds."
  },

  pressAdvantage: {
    id: "pressAdvantage",
    name: "Press the Advantage",
    description: "You see the opening before they do. The party hits harder this round.",
    cost: 25,
    requiresNode: "sharpEye",
    effect: { kind: "partyBuff", stat: "strength", amount: 5, duration: 1 },
    log: "You spot the gap and point."
  },

  // The expensive one. Buys an entire extra round of orders,
  // which is exactly the "spend it all on a moment" play that
  // makes hoarding the wrong instinct.
  seizeTheMoment: {
    id: "seizeTheMoment",
    name: "Seize the Moment",
    description: "Everything at once. Grants three extra command points immediately.",
    cost: 45,
    requiresNode: "decisiveCommand",
    effect: { kind: "grantPoints", amount: 3 },
    log: "Everything you have been holding back, spent at once."
  },

  steadyHand: {
    id: "steadyHand",
    name: "Steady Hand",
    description: "A word to one person. Clears what's been put on them.",
    cost: 12,
    requiresNode: "steadyCommand",
    effect: { kind: "cleanse" },
    targets: "ally",
    log: "You speak to {target}, and whatever had hold of them lets go."
  }

  // HOW TO ADD ONE:
  // 1. Add an entry with a cohesion `cost` and an `effect`.
  // 2. Add its `kind` to applyCommanderEffect in systems/command.js.
  // 3. Gate it behind a player tree node with `requiresNode`, or
  //    null for always-available.

};
