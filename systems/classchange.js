// ===========================================================
// SYSTEM: CLASS CHANGE
// ===========================================================
// Someone can take up a different trade. This is only coherent
// because of the library: any colony knowledge they contributed
// is already written down, so changing class costs the COLONY
// nothing — it costs the PERSON their accumulated class skills.
//
// Progress in an abandoned class is BANKED, not destroyed. Come
// back to blacksmithing later and you resume where you left off,
// which makes trying something else a reasonable risk rather
// than a permanent sacrifice.
// ===========================================================

// { npcId: { classId: { nodes: [...], points: n } } }
state.bankedClasses = state.bankedClasses || {};

// FUNCTION: canChangeClass
// Trades available from the start. Everything else has to be
// unlocked by building the site that teaches it.
const STARTING_CLASSES = ["blacksmith", "quartermaster", "listener"];

state.unlockedClasses = state.unlockedClasses || {};

// FUNCTION: isClassUnlocked
function isClassUnlocked(state, classId) {
  if (STARTING_CLASSES.indexOf(classId) !== -1) return true;
  return state.unlockedClasses[classId] === true;
}

// FUNCTION: unlockClass
// Returns true if this is the FIRST time, so the caller can
// announce it — a new trade appearing silently would be missed.
function unlockClass(state, classId) {
  if (state.unlockedClasses[classId]) return false;
  state.unlockedClasses[classId] = true;
  return true;
}

// FUNCTION: countClassPractitioners
// How many people currently work this trade — what a work site's
// `requiresClass` gate checks against.
function countClassPractitioners(state, classId) {
  return Object.keys(npcs).filter((id) => npcs[id].classId === classId).length;
}

function canChangeClass(state, npcId, newClassId) {
  if (!classes[newClassId]) return { ok: false, reason: "No such trade." };

  // ADVANCED trades have their own gate — per-person mastery
  // rather than a colony-wide unlock. Routing them through
  // isClassUnlocked meant they could never be taken at all.
  if (classes[newClassId].advanced) {
    const adv = canLearnAdvanced(state, npcId, newClassId);
    if (!adv.ok) return adv;
  } else if (!isClassUnlocked(state, newClassId)) {
    return { ok: false, reason: "Nobody here knows this trade yet." };
  }
  if (npcs[npcId].classId === newClassId) return { ok: false, reason: "Already their trade." };

  const unavailable = getUnavailability(state, npcId);
  if (unavailable && unavailable.blocksWork) {
    return { ok: false, reason: unavailable.reason };
  }
  if (isInParty(state, npcId)) {
    return { ok: false, reason: "Not while they're in the field with you." };
  }

  // Changing trade is a decision, not a toggle — it costs the
  // colony real money to re-equip and re-train someone.
  if (!canAfford(state, "gold", getClassChangeCost(state, npcId))) {
    return { ok: false, reason: `Needs ${getClassChangeCost(state, npcId)} gold.` };
  }
  return { ok: true };
}

// FUNCTION: getClassChangeCost
// Rises with how much they've invested in their current trade —
// abandoning a master smith wastes more than abandoning a novice.
function getClassChangeCost(state, npcId) {
  const invested = getUnlockedNodes(state, npcId).length;
  return 40 + invested * 15;
}

// FUNCTION: changeClass
// Banks the current class's progress, restores any previously
// banked progress in the new class, and swaps the trade.
function changeClass(state, npcId, newClassId) {
  if (!canChangeClass(state, npcId, newClassId).ok) return false;

  spendResource(state, "gold", getClassChangeCost(state, npcId));

  const oldClassId = npcs[npcId].classId;
  if (!state.bankedClasses[npcId]) state.bankedClasses[npcId] = {};

  // Bank what they're leaving behind.
  state.bankedClasses[npcId][oldClassId] = {
    nodes: (state.skillNodes[npcId] || []).slice(),
    points: getSkillPoints(state, npcId)
  };

  // Restore whatever they'd previously built in the new trade.
  const banked = state.bankedClasses[npcId][newClassId];
  state.skillNodes[npcId] = banked ? banked.nodes.slice() : [];
  state.skillPoints[npcId] = banked ? banked.points : 0;

  npcs[npcId].classId = newClassId;

  // Their live class is part of the save, since npcs[] is rebuilt
  // from data on load and would otherwise revert.
  state.npcClassOverride = state.npcClassOverride || {};
  state.npcClassOverride[npcId] = newClassId;

  return true;
}

// FUNCTION: getBankedSummary
// What's waiting in each trade they've previously worked, for
// the class change screen.
function getBankedSummary(state, npcId, classId) {
  const banked = state.bankedClasses[npcId] && state.bankedClasses[npcId][classId];
  if (!banked) return null;
  return { nodes: banked.nodes.length, points: banked.points };
}

// Reapply saved class overrides at load — npcs[] comes from the
// data files fresh each session, so a changed trade has to be
// restored from state or it silently reverts.
Object.keys(state.npcClassOverride || {}).forEach((npcId) => {
  if (npcs[npcId]) npcs[npcId].classId = state.npcClassOverride[npcId];
});

// ===========================================================
// MASTERY AND ADVANCED TRADES
// ===========================================================
// Previously there was no reason to change class or to learn a
// second one — you picked a trade and stayed in it. Advanced
// trades give the banked-class system a purpose: depth in one
// or two ordinary trades is the KEY to something that isn't
// ordinary.
//
// Mastery is measured in nodes actually unlocked, counting
// banked progress, so a character who spent forty days as a
// blacksmith keeps that credit after moving on.
// ===========================================================

// FUNCTION: getMastery
// How deep THIS person has gone in a given trade, live or
// banked. Counts unlocked nodes plus ranks invested, so going
// deep in one line counts as much as spreading wide.
function getMastery(state, npcId, classId) {
  let nodes = [];

  if (npcs[npcId] && npcs[npcId].classId === classId) {
    nodes = state.skillNodes[npcId] || [];
  } else {
    const banked = state.bankedClasses[npcId] && state.bankedClasses[npcId][classId];
    nodes = banked ? banked.nodes : [];
  }

  let total = 0;
  nodes.forEach((nodeId) => {
    total += 1;
    // Ranks count too — depth is mastery as much as breadth.
    const ranks = state.nodeRanks && state.nodeRanks[npcId];
    if (ranks && ranks[nodeId]) total += (ranks[nodeId] - 1);
  });
  return total;
}

// FUNCTION: getAdvancedRequirement
// What a trade needs, as a readable list with progress.
function getAdvancedRequirement(state, npcId, classId) {
  const info = classes[classId];
  if (!info || !info.requires) return [];

  return Object.keys(info.requires).map((reqClass) => ({
    classId: reqClass,
    name: classes[reqClass] ? classes[reqClass].name : reqClass,
    need: info.requires[reqClass],
    have: getMastery(state, npcId, reqClass),
    met: getMastery(state, npcId, reqClass) >= info.requires[reqClass]
  }));
}

// FUNCTION: canLearnAdvanced
// Whether this person could take up this trade now.
function canLearnAdvanced(state, npcId, classId) {
  const info = classes[classId];
  if (!info || !info.advanced) return { ok: false, reason: "Not an advanced trade." };

  // TESTING: every advanced trade is available immediately while
  // ADVANCED_TESTING is true. In the finished game these should
  // gate on depth AND on something found underground — see
  // `requiresFlag` below, which is already honoured.
  if (ADVANCED_TESTING) return { ok: true, testing: true };

  if (info.requiresFlag && state.flags[info.requiresFlag] !== true) {
    return { ok: false, reason: "Nobody here knows this is possible yet." };
  }

  const reqs = getAdvancedRequirement(state, npcId, classId);
  const short = reqs.find((r) => !r.met);
  if (short) {
    return { ok: false,
      reason: `Needs ${short.need} in ${short.name} — they have ${short.have}.` };
  }
  return { ok: true };
}

// Flip to false for the finished game.
const ADVANCED_TESTING = true;

// FUNCTION: getAdvancedTrades
// Every advanced trade, with whether this person can take it.
function getAdvancedTrades(state, npcId) {
  return Object.keys(classes)
    .filter((id) => classes[id].advanced)
    .map((id) => ({
      classId: id,
      info: classes[id],
      check: canLearnAdvanced(state, npcId, id),
      requirements: getAdvancedRequirement(state, npcId, id)
    }));
}


// ===========================================================
// WHAT AN ADVANCED TRADE CARRIES FORWARD
// ===========================================================
// An advanced trade does not replace what somebody knew — it is
// built ON it. Taking one grants the SKILLS and the RESOURCES of
// every prerequisite trade the person actually mastered.
//
// This is what makes the 2-3 class requirement a build decision
// rather than a checklist: an Emberwright who came through
// blacksmith and miner holds heat AND grit, and can draw on both
// trees. Someone else's Emberwright, arrived at differently,
// plays differently.
// ===========================================================

// FUNCTION: getCarriedClasses
// Every trade whose skills and resources this person can still
// draw on: their current class, plus the prerequisites of it if
// it is advanced.
function getCarriedClasses(state, npcId) {
  const current = npcs[npcId] && npcs[npcId].classId;
  if (!current) return [];

  const carried = [current];
  const info = classes[current];

  if (info && info.advanced && info.requires) {
    Object.keys(info.requires).forEach((reqClass) => {
      // Only what they genuinely mastered, not merely listed.
      if (getMastery(state, npcId, reqClass) > 0 && carried.indexOf(reqClass) === -1) {
        carried.push(reqClass);
      }
    });
  }
  return carried;
}

// FUNCTION: getCarriedResources
// Every resource pool this person maintains. Ordinary trades
// have one; an advanced trade holds its own plus each mastered
// prerequisite's.
function getCarriedResources(state, npcId) {
  const out = {};
  getCarriedClasses(state, npcId).forEach((classId) => {
    const r = classes[classId] && classes[classId].resource;
    if (r && !out[r.id]) out[r.id] = { id: r.id, name: r.name, max: r.max };
  });
  return out;
}

// FUNCTION: getCarriedSkills
// Every skill available to them, across carried trades plus
// anything their trees or gear granted.
function getCarriedSkills(state, npcId) {
  let found = [];
  getCarriedClasses(state, npcId).forEach((classId) => {
    (classes[classId].skills || []).forEach((s) => {
      if (found.indexOf(s) === -1) found.push(s);
    });

    // Tree-granted skills from a banked trade come too — they
    // learned those, and learning does not un-happen.
    const tree = skillTrees[classId] || {};
    const nodes = npcs[npcId].classId === classId
      ? (state.skillNodes[npcId] || [])
      : ((state.bankedClasses[npcId] && state.bankedClasses[npcId][classId])
          ? state.bankedClasses[npcId][classId].nodes : []);
    nodes.forEach((nodeId) => {
      const node = tree[nodeId];
      if (node && node.grantsSkill && found.indexOf(node.grantsSkill) === -1) {
        found.push(node.grantsSkill);
      }
    });
  });

  getWornItems(state, npcId).forEach((itemId) => {
    const g = items[itemId].grantsSkill;
    if (g && found.indexOf(g) === -1) found.push(g);
  });

  return found.filter((s) => skills[s]);
}
