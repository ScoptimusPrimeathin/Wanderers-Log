// ===========================================================
// PLAYER SKILL TREE
// ===========================================================
// Your own development as a commander. Everything you can do —
// including abilities that used to arrive automatically on
// level-up — is a node you choose to invest in here.
//
// Player points come from commander levels (see awardCommandXp
// in systems/command.js), so growth still comes from giving
// orders that land — but WHERE that growth goes is your call.
//
// Node fields mirror the class trees: cost, requires, and then
// `grants` — a named capability the rest of the game checks for
// via hasPlayerUnlock(), or `bonuses` for numeric effects.
// ===========================================================

const playerTree = {

  // ---------- COMMAND PRESENCE (order strength) ----------

  clearOrders: {
    id: "clearOrders",
    name: "Clear Orders",
    description: "You say what you mean. Commanded actions hit harder.",
    cost: 1,
    requires: [],
    bonuses: { orderPotency: 0.10 }
  },

  standingAuthority: {
    id: "standingAuthority",
    name: "Standing Authority",
    description: "Your orders carry past the moment. Overriding someone's instinct costs less cohesion.",
    cost: 2,
    requires: ["clearOrders"],
    bonuses: { overrideDiscount: 3 }
  },

  battlefieldVoice: {
    id: "battlefieldVoice",
    name: "Battlefield Voice",
    description: "You can direct one more person each round.",
    cost: 3,
    requires: ["standingAuthority"],
    bonuses: { commandPoints: 1 }
  },

  // ---------- READING THE FIELD (telegraphing) ----------
  // These used to be granted automatically by commander level.
  // Now you choose whether to invest in seeing what's coming.

  watchfulEye: {
    id: "watchfulEye",
    name: "Watchful Eye",
    description: "You can tell WHAT an enemy is about to do, if not to whom.",
    cost: 1,
    requires: [],
    bonuses: { readIntent: 1 }
  },

  tacticalRead: {
    id: "tacticalRead",
    name: "Tactical Read",
    description: "You see exactly what's coming and who it's aimed at.",
    cost: 3,
    requires: ["watchfulEye"],
    bonuses: { readIntent: 1 }
  },

  // ---------- WARBAND (party size) ----------
  // Party starts capped at 2. Each node here adds one, to a
  // maximum of 4 as written. To push toward 6, add two more
  // nodes following this exact pattern — no engine change.

  secondPair: {
    id: "secondPair",
    name: "Another Pair of Hands",
    description: "You can take one more person into the field.",
    cost: 2,
    requires: [],
    bonuses: { partySize: 1 }
  },

  warband: {
    id: "warband",
    name: "Warband",
    description: "A fourth. Any more and you'd be shouting over each other.",
    cost: 4,
    requires: ["secondPair", "clearOrders"],
    bonuses: { partySize: 1 }
  },

  // ---------- MORALE ----------

  steadyHand: {
    id: "steadyHand",
    name: "Steady Hand",
    description: "The party holds together better. Cohesion recovers between fights.",
    cost: 2,
    requires: [],
    bonuses: { cohesionRecovery: 10 }
  },

  hardMarch: {
    id: "hardMarch",
    name: "Hard March",
    description: "Your people recover more when the party rests at camp.",
    cost: 2,
    requires: ["steadyHand"],
    bonuses: { restBonus: 4 }
  }

  // HOW TO ADD A NODE:
  // 1. Add a key with cost / requires / description.
  // 2. Give it `bonuses` (numeric, summed by getPlayerBonus) or
  //    `grants` (a named flag, checked by hasPlayerUnlock).
  // 3. If it's a new KIND of bonus, read it wherever it matters
  //    with getPlayerBonus(state, "<bonusName>").

};
