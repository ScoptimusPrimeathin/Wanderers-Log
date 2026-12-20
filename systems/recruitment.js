// ===========================================================
// SYSTEM: RECRUITMENT
// ===========================================================
// Turning a candidate into a real NPC. Once someone arrives
// they're copied into the live `npcs` object, and from that
// point on they're indistinguishable from Tom or Mira to every
// other system.
//
// ARRIVALS ARE NO LONGER RANDOM. A candidate becomes KNOWN when
// their conditions are met and is then sent for deliberately —
// see systems/hiring.js. Random appearances meant a missed
// window left you waiting on a dice roll with nothing to act
// on. `meetsArrivalConditions` below is still the condition
// check; only the trigger changed.
// ===========================================================

state.waitingRecruit = state.waitingRecruit || null; // one candidate id, or null
state.arrivedRecruits = state.arrivedRecruits || {};  // { candidateId: true } — never offered twice

// FUNCTION: meetsArrivalConditions
// Checks the prerequisites an editor-authored recruit declares.
// All stated conditions must hold; blank ones are ignored.
function meetsArrivalConditions(state, npc) {
  if (npc.requiresDay && state.day < npc.requiresDay) return false;
  if (npc.requiresDistrict && !isDistrictUnlocked(state, npc.requiresDistrict)) return false;
  if (npc.requiresBuildingId
      && getBuildingLevel(state, npc.requiresBuildingId) < (npc.requiresBuildingLevel || 1)) return false;
  if (npc.requiresFlag && state.flags[npc.requiresFlag] !== true) return false;
  return true;
}

function getWaitingRecruit(state) {
  return state.waitingRecruit;
}

// FUNCTION: meetRecruit
// Folds a waiting candidate into the real npc pool and clears
// the port's waiting slot. From here on, every other system
// (schedules, traits, jobs, party) treats them exactly like an
// original companion — they were never a special case, just
// data that hadn't been copied over yet.
function meetRecruit(state, candidateId) {
  // Either a hand-written candidate or an authored npc.
  const candidate = recruitCandidates[candidateId] || npcs[candidateId];
  if (!candidate) return false;

  npcs[candidateId] = candidate; // merge into the live pool
  state.arrivedRecruits[candidateId] = true;
  if (state.waitingRecruit === candidateId) state.waitingRecruit = null;

  // Seed their traits the same way the startup pass does for
  // everyone else, since they missed it.
  if (!state.traits[candidateId]) {
    state.traits[candidateId] = [];
    state.traitMeta[candidateId] = {};
    if (candidate.uniqueTrait) {
      state.traits[candidateId].push(candidate.uniqueTrait);
      state.traitMeta[candidateId][candidate.uniqueTrait] = { permanent: true, reinforcement: 0, lastReinforcedDay: state.day };
    }
    (candidate.startingTraits || []).forEach((traitId) => {
      state.traits[candidateId].push(traitId);
      state.traitMeta[candidateId][traitId] = { permanent: true, reinforcement: 0, lastReinforcedDay: state.day };
    });
  }
  return true;
}

// --- No daily roll ---
// Random arrivals were removed in favour of deliberate hiring
// (systems/hiring.js). This hook only clears the legacy
// `waitingRecruit` field so older saves don't show a phantom
// visitor at a port that no longer works that way.
registerNewDayHook((state) => {
  state.waitingRecruit = null;
});
