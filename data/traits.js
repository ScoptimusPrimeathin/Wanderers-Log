// ===========================================================
// TRAITS
// ===========================================================
// Personality traits that change how an NPC responds to the
// world. Each trait does up to four things:
//
//   1. `affectionModifiers` — multiplies affection gains, keyed
//      by SOURCE. 1.0 is neutral; 2.0 doubles; 0.5 halves.
//   2. `lines` — situational text (see getTraitLine).
//   3. `permanence` — whether it can ever be lost (see below).
//   4. `counter` / `earnedAt` — makes it acquirable through play.
//   5. `aiStats` — how this trait shapes the hidden personality
//      stats the combat AI uses when this character acts WITHOUT
//      an order. See systems/ai.js for what each stat governs.
//
// PERMANENCE TIERS:
//   "unique"   — one per character, defining, never lost or
//                gained. Set via `uniqueTrait` in data/npcs.js.
//   "core"     — part of who they started as. Permanent.
//                Set via `startingTraits` in data/npcs.js.
//   "acquired" — earned through play. TEMPORARY by default:
//                fades after `decaysAfterDays` without being
//                reinforced. Reinforce it `permanentAt` times
//                and it hardens into a permanent part of them.
//
// The affection SOURCES a trait can modify:
//   "conversation" | "gift" | "commerce" | "combat" | "quest"
// ===========================================================

const traits = {

  // ---------- UNIQUE (one per character, always permanent) ----------

  forgemarked: {
    id: "forgemarked",
    aiStats: { aggression: 10, discipline: 5 },
    name: "Forgemarked",
    permanence: "unique",
    tone: "positive",
    description: "The forge is in his blood. Trade with him means something others wouldn't understand.",
    affectionModifiers: { commerce: 1.5 }
  },

  ledgerMinded: {
    id: "ledgerMinded",
    aiStats: { discipline: 15, allySense: 10 },
    name: "Ledger-Minded",
    permanence: "unique",
    tone: "positive",
    description: "Sees the town as a set of problems to be solved, and remembers who helped solve them.",
    affectionModifiers: { quest: 1.5 }
  },

  quietlyObservant: {
    id: "quietlyObservant",
    aiStats: { allySense: 20, volatility: -10 },
    name: "Quietly Observant",
    permanence: "unique",
    tone: "positive",
    description: "Notices what people are, not what they say they are.",
    affectionModifiers: { conversation: 1.25 }
  },

  // ---------- CORE (starting personality, permanent) ----------

  materialistic: {
    id: "materialistic",
    aiStats: { selfPreservation: 10 },
    name: "Materialistic",
    permanence: "core",
    tone: "negative",
    description: "Moved far more by what you give than by what you say.",
    affectionModifiers: { gift: 2.0, conversation: 0.5 }
  },

  warmhearted: {
    id: "warmhearted",
    aiStats: { allySense: 25, aggression: -5 },
    name: "Warmhearted",
    permanence: "core",
    tone: "positive",
    description: "Values time and attention over trinkets.",
    affectionModifiers: { conversation: 1.75, gift: 0.75 }
  },

  stoic: {
    id: "stoic",
    aiStats: { discipline: 20, volatility: -15 },
    name: "Stoic",
    permanence: "core",
    tone: "negative",
    description: "Slow to warm to anyone — but steady when it counts.",
    affectionModifiers: { conversation: 0.6, gift: 0.6, combat: 1.5 },
    lines: { combatStart: "says nothing, and simply sets their stance." }
  },

  brave: {
    id: "brave",
    aiStats: { aggression: 25, selfPreservation: -20 },
    name: "Brave",
    permanence: "core",
    tone: "positive",
    description: "Steps toward danger rather than away from it.",
    affectionModifiers: { combat: 1.5 },
    lines: { combatStart: "cracks their knuckles, grinning. \"Let's not keep it waiting.\"" }
  },

  // ---------- ACQUIRED (temporary unless reinforced) ----------
  // `counter`      — which tally in state.npcCounters this watches.
  // `earnedAt`     — the count at which they first gain it.
  // `permanentAt`  — how many times it must be REINFORCED (the
  //                  counter ticking again after they have it)
  //                  before it hardens permanently.
  // `decaysAfterDays` — days without reinforcement before it fades.

  shaken: {
    id: "shaken",
    aiStats: { selfPreservation: 30, volatility: 20, aggression: -15 },
    name: "Shaken",
    permanence: "acquired",
    tone: "negative",
    description: "Has been knocked down one too many times, and it shows.",
    // NOTE: deliberately only dampens COMBAT AFFECTION, not
    // combat effectiveness. If it lowered their attack, losing
    // would make them worse, which makes you lose more — a doom
    // loop. Keep acquired penalties social, not mechanical.
    affectionModifiers: { combat: 0.5 },
    lines: { combatStart: "hangs back a step, gripping their weapon a little too tightly." },
    counter: "knockouts",
    earnedAt: 2,
    permanentAt: 3,
    decaysAfterDays: 6
  },

  battleworn: {
    id: "battleworn",
    aiStats: { discipline: 15, volatility: -10, aggression: 5 },
    name: "Battle-Worn",
    permanence: "acquired",
    tone: "positive",
    description: "Has seen enough fights to stop flinching at them.",
    affectionModifiers: { combat: 1.25 },
    lines: { combatStart: "moves into position without being asked." },
    counter: "battlesWon",
    earnedAt: 3,
    permanentAt: 4,
    decaysAfterDays: 10
  },

  cherished: {
    id: "cherished",
    aiStats: { allySense: 10 },
    name: "Cherished",
    permanence: "acquired",
    tone: "positive",
    description: "Has been thought of often enough to start expecting it.",
    affectionModifiers: { gift: 1.25, conversation: 1.25 },
    counter: "giftsReceived",
    earnedAt: 3,
    permanentAt: 3,
    decaysAfterDays: 8
  }

  // HOW TO ADD A NEW TRAIT:
  // 1. Add a key with id / name / permanence / tone / description.
  // 2. Add `affectionModifiers` for the sources it should change.
  // 3. Optionally add `lines` for situational flavor.
  // 4. For an ACQUIRED trait, add counter / earnedAt /
  //    permanentAt / decaysAfterDays.
  // 5. For a UNIQUE trait, point an npc's `uniqueTrait` at it.

};
