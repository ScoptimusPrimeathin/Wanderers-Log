// ===========================================================
// PLANTS — the botanist's seeds
// ===========================================================
// A plant is mechanically a buff or debuff with two parts:
//
//   tick    fires at the END OF THE HOST'S TURN, every turn
//   wither  fires once when it runs out (or is cut, or its host
//           goes down) — each plant's signature moment
//
// SIDE-AGNOSTIC, like Link modifiers. A plant can go on anyone.
// Group effects are defined relative to THE HOST'S OWN SIDE, not
// "enemies" or "allies" — a Water Lily on an enemy soaks all the
// enemies when it bursts; on an ally it soaks your own party,
// which is counterintuitive and occasionally exactly right.
// `prefers` is only a default for targeting and for Full Bloom.
//
// ALL PLANTS BURN. Fire on the host may destroy the plant
// outright, and a burned plant never withers — and the HOST
// BURNS WITH IT, taking damage scaled to how grown it was and
// catching alight. Torching a plant is a second way to cash one
// in, and a reason to think before planting on an ally who
// fights beside an ember user. A SOAKED host shields its plant:
// water douses.
//
// Effect kinds, read by systems/botany.js:
//   damage     { element, base, perWill, to }
//   condition  { id, to }          elementConditions id
//   heal       { fraction, to }    fraction of max health
//   cleanse    { to }              one debuff
//   buff       { stat, amount, duration, to }
//   debuff     { stat, amount, duration, to }
//   shield     { fraction, to }
//   drain      { base, perWill }   host -> most wounded on the other side
//   stagger    { to }              knocked out of step
//
// `to`: "host" (default) or "hostSide" (everyone on the host's side).
//
// ADDING A PLANT is data only: define it here, add a tree node
// with `grantsSkill: "plant_<id>"`, and the skill is generated.
// ===========================================================

const plants = {

  waterLilyBlade: {
    id: "waterLilyBlade", name: "Water Lily Blade", prefers: "enemy", duration: 3,
    blurb: "Cuts and soaks its host each turn. Bursts when it withers, soaking everyone on the host's side.",
    tick:   [{ kind: "damage", element: "tide", base: 1, perWill: 0.25 },
             { kind: "condition", id: "soaked" }],
    wither: [{ kind: "damage", element: "tide", base: 2, perWill: 0.3, to: "hostSide" },
             { kind: "condition", id: "soaked", to: "hostSide" }]
  },

  hurtMeNot: {
    id: "hurtMeNot", name: "Hurt-me-not", prefers: "ally", duration: 3,
    blurb: "Clears one affliction from its host each turn. Heals them as it withers.",
    tick:   [{ kind: "cleanse" }],
    wither: [{ kind: "heal", fraction: 0.2 }]
  },

  stranglevine: {
    id: "stranglevine", name: "Stranglevine", prefers: "enemy", duration: 3,
    blurb: "Tightens every turn, slowing its host further. Snaps shut when it withers.",
    tick:   [{ kind: "debuff", stat: "dexterity", amount: -2, duration: 4 },
             { kind: "condition", id: "rooted" }],
    wither: [{ kind: "stagger" },
             { kind: "debuff", stat: "defense", amount: -3, duration: 2 }]
  },

  ironbark: {
    id: "ironbark", name: "Ironbark", prefers: "ally", duration: 3,
    blurb: "Grows a crust of bark over its host. Hardens into a shield as it withers.",
    tick:   [{ kind: "buff", stat: "defense", amount: 2, duration: 2 }],
    wither: [{ kind: "shield", fraction: 0.2 }]
  },

  sunpetal: {
    id: "sunpetal", name: "Sunpetal", prefers: "ally", duration: 3,
    blurb: "Sharpens its host's eye each turn. Scatters light over the host's whole side as it withers.",
    tick:   [{ kind: "buff", stat: "accuracy", amount: 2, duration: 2 }],
    wither: [{ kind: "buff", stat: "accuracy", amount: 3, duration: 2, to: "hostSide" }]
  },

  rotcap: {
    id: "rotcap", name: "Rotcap", prefers: "enemy", duration: 4,
    blurb: "A slow fungus. Softens its host a little each turn, then releases spores over everyone beside it.",
    tick:   [{ kind: "damage", element: "verdant", base: 1, perWill: 0.15 },
             { kind: "debuff", stat: "defense", amount: -1, duration: 4 }],
    wither: [{ kind: "debuff", stat: "defense", amount: -3, duration: 3, to: "hostSide" }]
  },

  leechwort: {
    id: "leechwort", name: "Leechwort", prefers: "enemy", duration: 3,
    blurb: "Draws from its host each turn and gives it to whoever on the other side needs it most.",
    tick:   [{ kind: "drain", base: 1, perWill: 0.2 }],
    wither: [{ kind: "drain", base: 3, perWill: 0.4 }]
  }
};
