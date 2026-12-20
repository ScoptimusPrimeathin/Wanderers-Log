// ===========================================================
// SYSTEM: HEAT BANDS  (Blacksmith)
// ===========================================================
// Heat is not a simple build-and-dump resource. It has a
// SWEET SPOT and an OVER-cap, and the class plays completely
// differently in each band.
//
//   COLD       0 to 39%    Everything works, nothing is special
//   FIRED UP   40 to 84%   Buffs gain a bonus effect, damage
//                          skills add fire
//   OVERHEATED 85%+        Support WEAKENS, all damage converts
//                          to fire. Ends only when heat is
//                          fully spent.
//
// Overheating is a MODE CHANGE, not a punishment. Support
// collapses and damage takes over, so the way out is to go
// aggressive — which is why Obliterate drains heat rather than
// merely costing Energy.
//
// Heat also DECAYS each round, so holding the sweet spot takes
// maintenance rather than being a state you park in.
// ===========================================================

const HEAT_FIRED_UP = 0.40;
const HEAT_OVERHEAT = 0.85;
const HEAT_DECAY_PER_ROUND = 1;

// FUNCTION: getHeatBand
function getHeatBand(combatant) {
  if (!combatant || combatant.resourceId !== "heat") return "none";
  const max = combatant.resourceMax || 1;
  const pct = (combatant.resources.heat || 0) / max;

  // Overheat persists until the bar is EMPTY, not until it drops
  // back below the threshold — otherwise it would be a one-round
  // inconvenience instead of a state you have to work out of.
  if (combatant.overheated) {
    if ((combatant.resources.heat || 0) <= 0) {
      combatant.overheated = false;
      return "cold";
    }
    return "overheated";
  }

  if (pct >= HEAT_OVERHEAT) {
    combatant.overheated = true;
    return "overheated";
  }
  if (pct >= HEAT_FIRED_UP) return "firedUp";
  return "cold";
}

function isFiredUp(combatant) { return getHeatBand(combatant) === "firedUp"; }
function isOverheated(combatant) { return getHeatBand(combatant) === "overheated"; }

// FUNCTION: describeHeatBand
function describeHeatBand(band) {
  return {
    cold: "Cold — skills work, nothing more.",
    firedUp: "Fired Up — buffs carry a bonus and strikes add fire.",
    overheated: "Overheated — support is weakened and everything burns. Spend it all to cool down."
  }[band] || null;
}

// FUNCTION: heatDamageBonus
// Damage scales with how hot they are, in every band.
function heatDamageBonus(combatant) {
  const max = combatant.resourceMax || 1;
  const pct = (combatant.resources.heat || 0) / max;
  return 1 + pct * 0.5;
}

// FUNCTION: heatBuffScale
// Buffs strengthen with heat — but OVERHEATED weakens them,
// which is the trade that makes the top band a real cost.
function heatBuffScale(combatant) {
  const band = getHeatBand(combatant);
  if (band === "overheated") return 0.5;
  const max = combatant.resourceMax || 1;
  const pct = (combatant.resources.heat || 0) / max;
  return 1 + pct * 0.6;
}

// FUNCTION: tickHeatDecay
// Heat bleeds away each round, so the sweet spot has to be
// MAINTAINED rather than parked in.
function tickHeatDecay(state) {
  if (!state.combat) return [];
  const log = [];
  state.combat.allies.forEach((a) => {
    if (a.resourceId !== "heat" || a.hp <= 0) return;
    const before = getHeatBand(a);
    const h0 = a.resources.heat || 0;
    a.resources.heat = Math.max(0, h0 - HEAT_DECAY_PER_ROUND);
    if (a.resources.heat !== h0) log.push(`  ${a.name}: heat ${h0} -> ${a.resources.heat} (cooling)`);
    const after = getHeatBand(a);
    if (before === "firedUp" && after === "cold") {
      log.push(`${a.name} cools off.`);
    }
    if (before === "overheated" && after === "cold") {
      log.push(`${a.name} has burned it all off, and can think again.`);
    }
  });
  return log;
}
