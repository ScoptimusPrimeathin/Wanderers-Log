// ===========================================================
// PROMOTIONS (v119) — which class comes from which
// ===========================================================
// The decided rules are in docs/CLASSES-SPEC.md. In short:
//   - Tier 0 (Warrior, Explorer, Medic) is where everyone starts.
//   - A class at Tier 1 or above is promoted into. It needs the
//     levels below, a medal of its tier's rarity (used up), and,
//     where a building teaches it, that building.
//   - A class's `requiresFlag` in data/classes.js still applies.
//
// ALL NUMBERS HERE ARE PLACEHOLDERS for Scott to tune, and the
// tier split itself is a proposal (CLASSES-SPEC.md, "Proposed
// tier split"). Changing a tier or a requirement is a one-line
// edit in this table; nothing else needs to change.
// ===========================================================

const PROMOTIONS = {
  // Tier 0
  warrior:      { tier: 0 },
  explorer:     { tier: 0 },
  medic:        { tier: 0 },

  // Tier 1 — hands-on trades, learned by doing
  blacksmith:   { tier: 1, levels: { warrior: 3, explorer: 2 } },
  quartermaster:{ tier: 1, levels: { medic: 2, explorer: 3 } },
  listener:     { tier: 1, levels: { explorer: 3, medic: 2 } },
  miner:        { tier: 1, levels: { warrior: 4, explorer: 1 } },
  farmer:       { tier: 1, levels: { warrior: 2, medic: 3 } },
  hunter:       { tier: 1, levels: { explorer: 3, warrior: 2 } },
  chef:         { tier: 1, levels: { medic: 3, warrior: 2 } },

  // Tier 2 — a trade you have, plus study or a special place
  botanist:     { tier: 2, levels: { farmer: 4, medic: 3 } },
  doctor:       { tier: 2, levels: { medic: 6, quartermaster: 3 } },
  emberwright:  { tier: 2, levels: { blacksmith: 5, miner: 4 } },
  augur:        { tier: 2, levels: { listener: 5, quartermaster: 4 } },
  hearthkeeper: { tier: 2, levels: { chef: 5, farmer: 4 } },

  // Tier 3 — needs a Tier 2 trade
  wayfarer:     { tier: 3, levels: { hunter: 4, quartermaster: 3, botanist: 3 } }
};

// The medal each tier's promotion uses up.
const MEDAL_FOR_TIER = { 1: "medalBronze", 2: "medalSilver", 3: "medalGold" };

// Who is on the island when the game begins. They start at Tier 0
// with levels already banked toward their story trade (Scott,
// 20 Dec: "bank em"), so their first medal promotes them into it.
// Everyone who arrives later comes with their trade already.
const STARTING_CREW = ["tomBlacksmith", "secretary", "wrenTheListener", "marie"];

Object.keys(PROMOTIONS).forEach((id) => {
  if (classes[id]) classes[id].tier = PROMOTIONS[id].tier;
});
