// ===========================================================
// SYSTEM: HIRING
// ===========================================================
// Replaces "wait at the port and hope". Random arrivals meant a
// missed window left you waiting on RNG with nothing to act on,
// which is the worst kind of dead time — you can't plan around
// it and you can't hurry it.
//
// HOW IT WORKS NOW:
//   1. Each candidate has unlock conditions. Meeting them puts
//      the person on a KNOWN list — word of them reaches you.
//   2. You send word for them from the command tent, which costs
//      gold and takes days.
//   3. They sail in and join. No roll, no window to miss.
//
// The waiting is still there, but it's waiting you CHOSE and can
// see the end of, which is the difference between anticipation
// and frustration.
// ===========================================================

state.knownCandidates = state.knownCandidates || {};
state.pendingArrivals = state.pendingArrivals || {}; // { npcId: daysLeft }

// FUNCTION: meetsHiringConditions
function meetsHiringConditions(state, npcId) {
  const c = recruitCandidates[npcId] || npcs[npcId];
  if (!c) return false;

  if (c.unlockConditions) return c.unlockConditions(state);
  return meetsArrivalConditions(state, c);
}

// FUNCTION: getKnownCandidates
// Everyone you've heard of and could send for. A candidate stays
// on the list once known, even if conditions later lapse — word
// doesn't un-travel.
function getKnownCandidates(state) {
  Object.keys(recruitCandidates).forEach((id) => {
    if (!state.roster[id] && meetsHiringConditions(state, id)) {
      if (!state.knownCandidates[id]) {
        state.knownCandidates[id] = true;
        reportDayEvent(state, "good",
          `Word reaches you of ${recruitCandidates[id].name}, who might be persuaded to come out.`);
      }
    }
  });

  // Editor-authored people use the same path.
  Object.keys(npcs).forEach((id) => {
    if (npcs[id].arrivalChance === undefined) return;
    if (state.roster[id] || state.knownCandidates[id]) return;
    if (meetsArrivalConditions(state, npcs[id])) state.knownCandidates[id] = true;
  });

  return Object.keys(state.knownCandidates).filter((id) =>
    !state.roster[id] && state.pendingArrivals[id] === undefined);
}

// FUNCTION: getHiringCost
// Passage and persuasion. Scales with how developed the colony
// is — a going concern is an easier sell than a beach.
function getHiringCost(state, npcId) {
  const c = recruitCandidates[npcId] || npcs[npcId];
  const base = (c && c.hiringCost) || 40;
  const standing = getBuildingLevel(state, "townHall");
  return Math.max(10, Math.round(base * (1 - standing * 0.12)));
}

// FUNCTION: getHiringDays
// How long the crossing takes. Better port, faster passage.
function getHiringDays(state) {
  const port = getBuildingLevel(state, "port");
  return Math.max(2, 6 - port);
}

// FUNCTION: canSendFor
function canSendFor(state, npcId) {
  if (state.pendingArrivals[npcId] !== undefined) {
    return { ok: false, reason: "Already on their way." };
  }
  if (state.roster[npcId]) return { ok: false, reason: "Already here." };
  if (!state.knownCandidates[npcId]) return { ok: false, reason: "You haven't heard of them." };

  if (getBuildingLevel(state, "port") < 1) {
    return { ok: false, reason: "Nothing here a boat could tie up to." };
  }

  const cost = getHiringCost(state, npcId);
  if (!canAfford(state, "gold", cost)) {
    return { ok: false, reason: `Needs ${cost} gold for passage.` };
  }
  return { ok: true, cost: cost };
}

// FUNCTION: sendFor
// Commits the gold and starts the crossing.
function sendFor(state, npcId) {
  const check = canSendFor(state, npcId);
  if (!check.ok) return false;

  spendResource(state, "gold", check.cost);
  state.pendingArrivals[npcId] = getHiringDays(state);
  return true;
}

// FUNCTION: getPendingArrivals
function getPendingArrivals(state) {
  return Object.keys(state.pendingArrivals).map((id) => ({
    npcId: id,
    name: (recruitCandidates[id] || npcs[id]).name,
    daysLeft: state.pendingArrivals[id]
  }));
}

// Crossings advance each day; on arrival the person simply joins.
registerNewDayHook((state) => {
  getKnownCandidates(state); // refresh word-of-mouth

  Object.keys(state.pendingArrivals).forEach((npcId) => {
    state.pendingArrivals[npcId] -= 1;
    if (state.pendingArrivals[npcId] > 0) return;

    delete state.pendingArrivals[npcId];
    meetRecruit(state, npcId);
    reportDayEvent(state, "good",
      `${(npcs[npcId] || recruitCandidates[npcId]).name} came in on the morning boat.`);
  });
});
