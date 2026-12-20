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

// ===========================================================
// v119 — CLASS LEVELS AND PROMOTION (docs/CLASSES-SPEC.md)
// ===========================================================
// Two ways into a class:
//   SWITCH  — a class they've already learned (level 1+). Free.
//   PROMOTE — a new class at Tier 1+. Needs the levels in
//             data/promotions.js, a medal of the tier's rarity
//             (used up), the building that teaches it if there is
//             one, and the class's requiresFlag if it has one.
// Both bank the tree they're leaving and restore the one they
// return to, and neither can happen mid-expedition.

// The building that teaches a class, if any (data/buildings.js
// `unlocksClass`). Classes no building teaches need none.
function getTeachingBuilding(classId) {
  return Object.keys(buildings).find((bid) =>
    buildings[bid].unlocksClass && buildings[bid].unlocksClass.classId === classId) || null;
}

function hasLearnedClass(state, npcId, classId) {
  return getClassLevel(state, npcId, classId) > 0;
}

function countItem(state, itemId) {
  return state.inventory.filter((id) => id === itemId).length;
}

// FUNCTION: getPromotionRows
// Every requirement for promoting this person into this class, as
// rows the Classes screen can draw: { label, have, need, met }.
function getPromotionRows(state, npcId, classId) {
  const promo = PROMOTIONS[classId];
  if (!promo || !promo.tier) return [];
  const rows = [];
  Object.keys(promo.levels || {}).forEach((req) => {
    const have = getClassLevel(state, npcId, req);
    rows.push({ label: classes[req].name, have: have, need: promo.levels[req], met: have >= promo.levels[req] });
  });
  const medal = MEDAL_FOR_TIER[promo.tier];
  if (medal) {
    const have = countItem(state, medal);
    rows.push({ label: items[medal].name, have: Math.min(have, 1), need: 1, met: have >= 1, kind: "medal" });
  }
  const teacher = getTeachingBuilding(classId);
  if (teacher && !isClassUnlocked(state, classId)) {
    rows.push({ label: buildings[teacher].name + " built", have: 0, need: 1, met: false, kind: "building" });
  }
  if (classes[classId].requiresFlag && state.flags[classes[classId].requiresFlag] !== true) {
    rows.push({ label: "Something not yet found on the island", have: 0, need: 1, met: false, kind: "flag" });
  }
  return rows;
}

function canChangeClass(state, npcId, newClassId) {
  if (!classes[newClassId]) return { ok: false, reason: "No such trade." };
  if (npcs[npcId].classId === newClassId) return { ok: false, reason: "Already their class." };

  const unavailable = getUnavailability(state, npcId);
  if (unavailable && unavailable.blocksWork) return { ok: false, reason: unavailable.reason };
  if (isInParty(state, npcId)) return { ok: false, reason: "Not while they're in the field with you." };

  if (hasLearnedClass(state, npcId, newClassId)) return { ok: true, kind: "switch" };

  const tier = classes[newClassId].tier || 0;
  // Tier 0 classes are open to anyone, from level 1.
  if (tier === 0) return { ok: true, kind: "switch" };

  const short = getPromotionRows(state, npcId, newClassId).find((r) => !r.met);
  if (short) {
    const reason = short.kind === "medal" ? `Needs a ${short.label}.`
      : short.kind === "building" ? `Needs the ${short.label.replace(/ built$/, "")}.`
      : short.kind === "flag" ? "Nobody here knows this is possible yet."
      : `Needs ${short.label} ${short.need}. They have ${short.have}.`;
    return { ok: false, reason: reason, kind: "promote" };
  }
  return { ok: true, kind: "promote" };
}

// Kept for anything that still asks; switching and promotion cost
// no gold since v119.
function getClassChangeCost(state, npcId) {
  return 0;
}

// FUNCTION: changeClass
// Switch or promote. Banks the current class's tree, restores the
// new one's, and records the live class in the save.
function changeClass(state, npcId, newClassId) {
  const check = canChangeClass(state, npcId, newClassId);
  if (!check.ok) return false;

  if (check.kind === "promote") {
    const medal = MEDAL_FOR_TIER[classes[newClassId].tier];
    state.inventory.splice(state.inventory.indexOf(medal), 1);
  }

  const oldClassId = npcs[npcId].classId;
  if (!state.bankedClasses[npcId]) state.bankedClasses[npcId] = {};
  state.bankedClasses[npcId][oldClassId] = {
    nodes: (state.skillNodes[npcId] || []).slice(),
    points: getSkillPoints(state, npcId)
  };
  const banked = state.bankedClasses[npcId][newClassId];
  state.skillNodes[npcId] = banked ? banked.nodes.slice() : [];
  state.skillPoints[npcId] = banked ? banked.points : 0;

  if (!state.classLevels[npcId]) state.classLevels[npcId] = {};
  if (!state.classLevels[npcId][newClassId]) state.classLevels[npcId][newClassId] = 1;

  npcs[npcId].classId = newClassId;
  state.npcClassOverride = state.npcClassOverride || {};
  state.npcClassOverride[npcId] = newClassId;

  const name = npcs[npcId].firstName || npcs[npcId].name;
  if (check.kind === "promote") {
    reportDayEvent(state, "good", `${name} was promoted to ${classes[newClassId].name}.`);
  }
  return true;
}

// FUNCTION: noticePromotions
// Called after a level-up. Says once, in the day report, when
// someone first has the levels for a promotion, so it isn't missed.
function noticePromotions(state, npcId) {
  if (!state.roster[npcId]) return; // only people who have joined you
  state.promotionNoticed = state.promotionNoticed || {};
  Object.keys(PROMOTIONS).forEach((classId) => {
    const promo = PROMOTIONS[classId];
    if (!promo.tier || hasLearnedClass(state, npcId, classId)) return;
    const key = npcId + ":" + classId;
    if (state.promotionNoticed[key]) return;
    const levelsMet = Object.keys(promo.levels || {}).every((req) =>
      getClassLevel(state, npcId, req) >= promo.levels[req]);
    if (!levelsMet) return;
    state.promotionNoticed[key] = true;
    const name = npcs[npcId].firstName || npcs[npcId].name;
    reportDayEvent(state, "good",
      `${name} has the experience to become a ${classes[classId].name}. It takes a ${items[MEDAL_FOR_TIER[promo.tier]].name}.`);
  });
}

// FUNCTION: bankPrerequisites
// Fills `map` with every level needed to qualify for `classId`,
// all the way down to Tier 0, keeping the higher number.
function bankPrerequisites(map, classId) {
  const promo = PROMOTIONS[classId];
  if (!promo || !promo.levels) return map;
  Object.keys(promo.levels).forEach((req) => {
    map[req] = Math.max(map[req] || 0, promo.levels[req]);
    bankPrerequisites(map, req);
  });
  return map;
}

// FUNCTION: setupClassLevels
// Runs once per save, after it loads (main.js). A NEW game puts
// the starting crew at Tier 0 with their story trade's levels
// banked; everyone else keeps their trade with its prerequisites
// banked behind it. An OLD save keeps every trade as it was: the
// person's single level becomes their current class's level.
function setupClassLevels(state) {
  // Reapply class overrides first; npcs[] is fresh from data.
  // (Before v119 this ran before the save loaded, so a changed
  // trade reverted on every reload.)
  Object.keys(state.npcClassOverride || {}).forEach((npcId) => {
    if (npcs[npcId]) npcs[npcId].classId = state.npcClassOverride[npcId];
  });
  if (state.classLevelsReady) return;

  const oldSave = Object.keys(state.npcLevel || {}).length > 0 || state.day > 1;
  state.classLevels = state.classLevels || {};
  state.classXp = state.classXp || {};
  state.calling = state.calling || {};
  state.npcClassOverride = state.npcClassOverride || {};

  Object.keys(npcs).forEach((npcId) => {
    const trade = npcs[npcId].classId;
    if (!trade || !classes[trade] || state.classLevels[npcId]) return;
    state.calling[npcId] = trade;
    const map = bankPrerequisites({}, trade);

    if (!oldSave && STARTING_CREW.indexOf(npcId) !== -1 && (classes[trade].tier || 0) > 0) {
      // Tier 0 active: whichever Tier 0 class they've done most of.
      const tier0 = ["warrior", "explorer", "medic"];
      let active = tier0.reduce((best, c) => ((map[c] || 0) > (map[best] || 0) ? c : best), "warrior");
      if (!map[active]) map[active] = 1;
      state.classLevels[npcId] = map;
      npcs[npcId].classId = active;
      state.npcClassOverride[npcId] = active;
    } else {
      map[trade] = Math.max(1, state.npcLevel ? (state.npcLevel[npcId] || 1) : 1);
      state.classLevels[npcId] = map;
      if (oldSave && state.npcXp && state.npcXp[npcId]) {
        state.classXp[npcId] = { [trade]: state.npcXp[npcId] };
      }
    }

    // One tree point per level beyond 1 in each banked class, waiting
    // in that class's tree. The active class's points stay as they are
    // on an old save (they were earned the old way).
    const active = npcs[npcId].classId;
    if (!state.bankedClasses[npcId]) state.bankedClasses[npcId] = {};
    Object.keys(state.classLevels[npcId]).forEach((c) => {
      const pts = state.classLevels[npcId][c] - 1;
      if (c === active) {
        if (!oldSave && pts > 0) state.skillPoints[npcId] = (state.skillPoints[npcId] || 0) + pts;
      } else if (!state.bankedClasses[npcId][c]) {
        state.bankedClasses[npcId][c] = { nodes: [], points: pts };
      }
    });
  });
  state.classLevelsReady = true;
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
// (Moved into setupClassLevels, which runs after the save loads.)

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
