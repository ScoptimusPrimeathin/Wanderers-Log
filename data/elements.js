// ===========================================================
// ELEMENTS
// ===========================================================
// Pokémon-shaped: each element is strong against some and weak
// to others. Kept to six so the whole chart is learnable rather
// than something you'd need a reference table for.
//
// THE CYCLE (each beats the next, loops back):
//   Ember -> Verdant -> Stone -> Storm -> Tide -> Ember
// Plus one off-cycle pair:
//   Gloom <-> everything neutral, except it beats itself poorly
//   and is strong against Verdant and Tide (living things).
// ===========================================================

const elements = {
  ember:   { id: "ember",   name: "Ember",   icon: "ember",   colour: "#d9645b" },
  tide:    { id: "tide",    name: "Tide",    icon: "tide",    colour: "#5b9dd9" },
  verdant: { id: "verdant", name: "Verdant", icon: "verdant", colour: "#5bd98f" },
  stone:   { id: "stone",   name: "Stone",   icon: "stone",   colour: "#b08d57" },
  storm:   { id: "storm",   name: "Storm",   icon: "storm",   colour: "#d9c95b" },
  gloom:   { id: "gloom",   name: "Gloom",   icon: "gloom",   colour: "#9b7fd9" },
  none:    { id: "none",    name: "Plain",   icon: null,      colour: null }
};

// What each element is STRONG against. Anything not listed is
// neutral; being strong against X implies X is weak into you.
const ELEMENT_STRENGTHS = {
  ember:   ["verdant", "stone"],
  verdant: ["stone", "tide"],
  stone:   ["storm", "ember"],
  storm:   ["tide", "verdant"],
  tide:    ["ember", "stone"],
  gloom:   ["verdant", "tide"],
  none:    []
};

const EFFECTIVE_MULTIPLIER = 1.5;
const RESISTED_MULTIPLIER = 0.6;

// ===========================================================
// ELEMENTAL CONDITIONS
// ===========================================================
// An elemental hit can leave a CONDITION on the target. The
// interesting part isn't the condition itself — it's that
// another element landing on a conditioned target sets off a
// reaction (see ELEMENT_REACTIONS), which is what makes turn
// order and target choice into a puzzle rather than arithmetic.
// ===========================================================

const elementConditions = {
  soaked:    { id: "soaked", name: "Soaked", from: "tide", duration: 3,
               description: "Drenched. Conducts, and douses easily." },
  burning:   { id: "burning", name: "Burning", from: "ember", duration: 2,
               description: "Alight. Takes damage each round." },
  rooted:    { id: "rooted", name: "Rooted", from: "verdant", duration: 2,
               description: "Held fast by growth. Slower to act." },
  charged:   { id: "charged", name: "Charged", from: "storm", duration: 2,
               description: "Crackling. Will discharge if struck again." },
  brittle:   { id: "brittle", name: "Brittle", from: "stone", duration: 3,
               description: "Encrusted and cracking. Takes more from heavy blows." },
  shrouded:  { id: "shrouded", name: "Shrouded", from: "gloom", duration: 2,
               description: "Wrapped in something that doesn't want to let go." }
};

// ===========================================================
// REACTIONS
// ===========================================================
// `when` element strikes a target holding `on` condition.
// `chain: true` means it also catches every OTHER combatant
// carrying that same condition — which is the Storm-into-Soaked
// case, and the reason to think about spreading a condition
// before setting it off.
// ===========================================================

const ELEMENT_REACTIONS = [
  {
    id: "conduction",
    when: "storm", on: "soaked",
    name: "Conduction",
    text: "The water carries it.",
    chain: true,
    damageScaling: 0.9,
    consumes: true
  },
  {
    id: "steam",
    when: "ember", on: "soaked",
    name: "Scald",
    text: "Water flashes to steam.",
    chain: false,
    damageScaling: 1.1,
    appliesCondition: null,
    consumes: true
  },
  {
    id: "douse",
    when: "tide", on: "burning",
    name: "Douse",
    text: "The fire goes out with a hiss.",
    chain: false,
    damageScaling: 0.4,
    consumes: true
  },
  {
    id: "wildfire",
    when: "ember", on: "rooted",
    name: "Wildfire",
    text: "The growth catches all at once.",
    chain: true,
    damageScaling: 1.2,
    appliesCondition: "burning",
    consumes: true
  },
  {
    id: "shatter",
    when: "stone", on: "brittle",
    name: "Shatter",
    text: "The crust gives way.",
    chain: false,
    damageScaling: 1.6,
    consumes: true
  },
  {
    id: "overload",
    when: "storm", on: "charged",
    name: "Overload",
    text: "It discharges everything at once.",
    chain: true,
    damageScaling: 1.3,
    consumes: true
  },
  {
    id: "smother",
    when: "gloom", on: "burning",
    name: "Smother",
    text: "The dark closes over the flame.",
    chain: false,
    damageScaling: 0.8,
    appliesCondition: "shrouded",
    consumes: true
  },
  {
    id: "bloom",
    when: "verdant", on: "soaked",
    name: "Bloom",
    text: "Something takes root in the wet.",
    chain: false,
    damageScaling: 0.9,
    appliesCondition: "rooted",
    consumes: true
  }
];
