// ===========================================================
// SYSTEM: BONDS (NPC to NPC)
// ===========================================================
// How well your companions get on with EACH OTHER, separate
// from how they feel about you. Bonds grow by surviving fights
// together and fray when one of them goes down.
//
// Their main job is setting the party's STARTING COHESION: a
// group who have fought together for weeks begins an expedition
// already in step, while strangers start ragged and have to
// earn their command capacity during the fight.
//
// SCALING: bonds are stored under a single sorted key per pair,
// so adding a tenth companion costs nothing structurally — the
// store only ever holds pairs that have actually met.
// ===========================================================

state.bonds = state.bonds || {}; // { "npcA|npcB": number }

// FUNCTION: bondKey
// Sorting the two ids means A|B and B|A are the same entry —
// which is what keeps bonds symmetrical without storing them twice.
function bondKey(a, b) {
  return [a, b].sort().join("|");
}

function getBond(state, a, b) {
  if (a === b) return 0;
  return state.bonds[bondKey(a, b)] || 0;
}

function adjustBond(state, a, b, amount) {
  if (a === b) return;
  const key = bondKey(a, b);
  state.bonds[key] = (state.bonds[key] || 0) + amount;
}

// FUNCTION: adjustPartyBonds
// Applies a change across every pair currently in the party.
function adjustPartyBonds(state, amount) {
  for (let i = 0; i < state.party.length; i++) {
    for (let j = i + 1; j < state.party.length; j++) {
      adjustBond(state, state.party[i], state.party[j], amount);
    }
  }
}

// FUNCTION: describeBond
function describeBond(state, a, b) {
  const v = getBond(state, a, b);
  if (v >= 20) return "inseparable";
  if (v >= 10) return "close";
  if (v >= 4) return "easy together";
  if (v <= -6) return "friction";
  return "unfamiliar";
}

// FUNCTION: computeStartingCohesion
// Cohesion RESETS at the start of every expedition rather than
// carrying over — each outing is its own performance. Where it
// starts is earned: half from how the party feels about you,
// half from how they feel about each other.
//
// A genuinely well-drilled group starts around 70; strangers
// start near 40. Clamped so neither extreme runs away.
function computeStartingCohesion(state) {
  const BASE = 50;
  if (state.party.length === 0) return BASE;

  // --- How much they trust YOU ---
  let regardTotal = 0;
  state.party.forEach((npcId) => { regardTotal += getRelationship(state, npcId); });
  const avgRegard = regardTotal / state.party.length;
  // Every 4 points of average regard is worth 1 cohesion, capped at +12.
  const regardBonus = Math.min(12, Math.round(avgRegard / 4));

  // --- How well they know EACH OTHER ---
  let bondTotal = 0, pairs = 0;
  for (let i = 0; i < state.party.length; i++) {
    for (let j = i + 1; j < state.party.length; j++) {
      bondTotal += getBond(state, state.party[i], state.party[j]);
      pairs += 1;
    }
  }
  // A solo expedition has no pairs — nobody to be out of step with.
  const avgBond = pairs > 0 ? bondTotal / pairs : 0;
  const bondBonus = Math.max(-12, Math.min(12, Math.round(avgBond / 2)));

  return Math.max(20, Math.min(85, BASE + regardBonus + bondBonus));
}

// FUNCTION: describeStartingCohesion
// Plain-language reason for the number, shown at muster so the
// player understands what they're being rewarded or punished for.
function describeStartingCohesion(state) {
  const value = computeStartingCohesion(state);
  if (value >= 70) return "This group moves like they've done it a hundred times.";
  if (value >= 58) return "They know each other well enough to not get in the way.";
  if (value >= 45) return "They'll manage, but there's no rhythm to them yet.";
  return "Half of them barely know each other. Expect to be repeating yourself.";
}
