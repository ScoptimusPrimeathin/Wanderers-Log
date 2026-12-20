// ===========================================================
// SYSTEM: ENERGY
// ===========================================================
// The attrition layer. Class resources are volatile — low cap,
// fast build, fast spend, reset each fight. HP threatens death.
// Energy threatens NARROWING OPTIONS across an expedition,
// which is the floor-by-floor pressure a crawler runs on.
//
// Per character. Spent only by POTENT skills. Does not
// regenerate in the field. Restored by sleeping.
// ===========================================================

state.energy = state.energy || {};       // { npcId: current }
state.energySpent = state.energySpent || {}; // { npcId: spent this expedition }

const EXHAUSTION_PENALTY = 0.30;

// FUNCTION: getMaxEnergy
// Willpower is what keeps you going, so it scales off that plus
// the character's level.
function getMaxEnergy(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || !npc.classId) return 0;
  const base = classes[npc.classId].baseStats.willpower;
  return Math.round(12 + base * 1.5 + getNpcLevel(state, npcId) * 2);
}

function getEnergy(state, npcId) {
  if (state.energy[npcId] === undefined) {
    state.energy[npcId] = getMaxEnergy(state, npcId);
  }
  return state.energy[npcId];
}

function setEnergy(state, npcId, value) {
  state.energy[npcId] = Math.max(0, Math.min(getMaxEnergy(state, npcId), value));
}

// FUNCTION: spendEnergy
// Returns false if they cannot afford it. Tracks the running
// total for the expedition, which is what the Link curve reads.
function spendEnergy(state, npcId, amount) {
  if (getEnergy(state, npcId) < amount) return false;
  setEnergy(state, npcId, getEnergy(state, npcId) - amount);
  state.energySpent[npcId] = (state.energySpent[npcId] || 0) + amount;
  return true;
}

function restoreEnergy(state, npcId, amount) {
  setEnergy(state, npcId, getEnergy(state, npcId) + amount);
}

function getEnergySpent(state, npcId) {
  return state.energySpent[npcId] || 0;
}

// ===========================================================
// EXHAUSTION
// ===========================================================
// At zero Energy: -30% to strength, defense, accuracy and
// willpower.
//
// NOT dexterity — flee chance scales off party speed, and the
// intended answer to running dry is to turn back. Penalising
// speed would close that exit and create a death spiral. The
// last thing tired people lose is the ability to leave.
//
// NOT health — a max-HP cut could drop max below current and
// kill somebody on the transition.
//
// A CLIFF, not a gradient. "You hit zero and it hurts" is
// readable; a creeping penalty would feel like cheating.
// ===========================================================

const EXHAUSTION_STATS = ["strength", "defense", "accuracy", "willpower"];

function isExhausted(state, npcId) {
  return getEnergy(state, npcId) <= 0;
}

// FUNCTION: applyExhaustion
// Multiplier for one stat. Returns 1 when not exhausted.
function getExhaustionMultiplier(state, npcId, statName) {
  if (!isExhausted(state, npcId)) return 1;
  if (EXHAUSTION_STATS.indexOf(statName) === -1) return 1;
  return 1 - EXHAUSTION_PENALTY;
}

function describeExhaustion(state, npcId) {
  if (!isExhausted(state, npcId)) return null;
  return "Exhausted — everything is harder except leaving.";
}

// ===========================================================
// RECOVERY
// ===========================================================
// One to two days of rest, reduced by housing. Expedition
// members already do no town work the day they return, so this
// mostly costs the following day.
// ===========================================================

registerNewDayHook((state) => {
  const housing = getBuildingLevel(state, "housing");
  // A better bed returns more of you.
  const share = 0.45 + housing * 0.15;

  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;
    // Anyone who was out yesterday recovers less — they slept
    // badly, wherever they slept.
    const wasOut = (state.tookOutToday || []).indexOf(npcId) !== -1;
    let rate = wasOut ? share * 0.5 : share;
    // Hungry people don't recover. Two short days halves it.
    if ((state.hungerDays || 0) >= 2) rate *= 0.5;
    restoreEnergy(state, npcId, Math.round(getMaxEnergy(state, npcId) * rate));
  });
});

// The spent-this-expedition tally resets when you set out again,
// not when you come back — it is a measure of how hard THIS trip
// has been.
function resetEnergySpent(state) {
  state.energySpent = {};
}
