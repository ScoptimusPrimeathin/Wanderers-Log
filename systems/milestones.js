// ===========================================================
// SYSTEM: COLONY MILESTONES
// ===========================================================
// Counts total investment in each trade and fires colony
// capabilities when thresholds are crossed. Milestones codify
// straight into the library, so everything already asking
// `libraryHas(...)` keeps working with no changes.
// ===========================================================

// FUNCTION: getClassInvestment
// Total skill points spent in a class by EVERYONE, including
// progress banked from a previous class change. Two Quartermasters
// both contribute; someone who left the trade still counts, because
// the expertise was still developed here.
function getClassInvestment(state, classId) {
  let total = 0;

  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;

    // Their CURRENT class's unlocked nodes.
    if (npcs[npcId].classId === classId) {
      const tree = skillTrees[classId] || {};
      (state.skillNodes[npcId] || []).forEach((nodeId) => {
        if (tree[nodeId]) total += tree[nodeId].cost;
      });
    }

    // Plus anything banked in this class from a previous life.
    const banked = state.bankedClasses[npcId] && state.bankedClasses[npcId][classId];
    if (banked) {
      const tree = skillTrees[classId] || {};
      banked.nodes.forEach((nodeId) => {
        if (tree[nodeId]) total += tree[nodeId].cost;
      });
    }
  });

  return total;
}

// FUNCTION: getNextMilestone
// What this trade is working toward, for the UI. Returns null
// once every milestone in the class is written.
function getNextMilestone(state, classId) {
  const pending = Object.keys(milestones)
    .map((id) => milestones[id])
    .filter((m) => m.classId === classId && !libraryHas(state, m.id))
    .sort((a, b) => a.atPoints - b.atPoints);
  return pending.length > 0 ? pending[0] : null;
}

// A tome being WRITABLE is not the same as it being written.
// Crossing the point threshold only means someone now knows
// enough; they still have to sit down and do it.
state.writingTome = state.writingTome || null; // { milestoneId, npcId, daysWorked, daysRequired }

// FUNCTION: isMilestoneAvailable
// Threshold met, event satisfied, not already written.
function isMilestoneAvailable(state, id) {
  const milestone = milestones[id];
  if (!milestone) return false;
  if (libraryHas(state, id)) return false;
  if (milestone.requiresEvent && state.flags[milestone.requiresEvent] !== true) return false;
  return getClassInvestment(state, milestone.classId) >= milestone.atPoints;
}

// FUNCTION: getAvailableMilestones
// Everything that could be written right now, given the effort.
function getAvailableMilestones(state) {
  return Object.keys(milestones).filter((id) => isMilestoneAvailable(state, id)).map((id) => milestones[id]);
}

// FUNCTION: checkMilestones
// Called after any skill point is spent. Returns milestones that
// have just become AVAILABLE — nothing is written automatically.
function checkMilestones(state) {
  state.announcedAvailable = state.announcedAvailable || {};
  const newlyAvailable = [];

  Object.keys(milestones).forEach((id) => {
    if (!isMilestoneAvailable(state, id)) return;
    if (state.announcedAvailable[id]) return;
    state.announcedAvailable[id] = true;
    newlyAvailable.push(milestones[id]);
  });

  return newlyAvailable;
}

// FUNCTION: canWriteTome
// Everything that has to be true before someone can start.
function canWriteTome(state, milestoneId, npcId) {
  const milestone = milestones[milestoneId];
  if (!milestone) return { ok: false, reason: "No such work." };
  if (libraryHas(state, milestoneId)) return { ok: false, reason: "Already written." };
  if (!isMilestoneAvailable(state, milestoneId)) return { ok: false, reason: "Nobody knows enough yet." };
  if (state.writingTome) return { ok: false, reason: "Someone is already writing." };

  // No library, no writing — there's nowhere to put a book and
  // nothing to bind it with.
  if (getBuildingLevel(state, "library") < 1) {
    return { ok: false, reason: "The colony has nowhere to keep a book." };
  }

  if (npcs[npcId].classId !== milestone.classId) {
    return { ok: false, reason: `Only a ${classes[milestone.classId].name} can write this.` };
  }

  const unavailable = getUnavailability(state, npcId);
  if (unavailable && unavailable.blocksWork) return { ok: false, reason: unavailable.reason };

  const missing = Object.keys(milestone.materials || {}).find(
    (m) => countItem(state, m) < milestone.materials[m]
  );
  if (missing) {
    return { ok: false, reason: `Needs ${milestone.materials[missing]} ${items[missing].name}.` };
  }
  return { ok: true };
}

// FUNCTION: startWritingTome
// Consumes the materials and takes the writer off the board for
// the duration — writing is uninterruptible, which is the cost.
function startWritingTome(state, milestoneId, npcId) {
  if (!canWriteTome(state, milestoneId, npcId).ok) return false;
  const milestone = milestones[milestoneId];

  Object.keys(milestone.materials || {}).forEach((matId) => {
    for (let i = 0; i < milestone.materials[matId]; i++) {
      state.inventory.splice(state.inventory.indexOf(matId), 1);
    }
  });

  state.writingTome = {
    milestoneId: milestoneId,
    npcId: npcId,
    daysWorked: 0,
    daysRequired: milestone.writingDays || 1
  };

  // Uninterruptible: no expeditions, no other work, until done.
  setNpcStatus(state, npcId, "writing", milestone.writingDays || 1,
    `Writing "${milestone.name}"`);
  return true;
}

// --- Daily: advance any tome in progress ---
registerNewDayHook((state) => {
  if (!state.writingTome) return;
  const work = state.writingTome;
  work.daysWorked += 1 + getArmourEffect(state, work.npcId, "writingSpeed");
  if (work.daysWorked < work.daysRequired) return;

  codify(state, work.milestoneId, work.npcId);
  awardNpcXp(state, work.npcId, 5);
  reportDayEvent(state, "good",
    `"${milestones[work.milestoneId].name}" has been written and shelved.`);
  state.finishedTome = milestones[work.milestoneId];
  state.writingTome = null;
});

// FUNCTION: describeTradeProgress
// "Blacksmithing: 5 of 8 toward Beyond the Blade" — shown on the
// skill tree so investment feels directed rather than incidental.
function describeTradeProgress(state, classId) {
  const next = getNextMilestone(state, classId);
  const invested = getClassInvestment(state, classId);
  if (!next) return { invested: invested, next: null, text: "Every practice of this trade has been written down." };
  return {
    invested: invested,
    next: next,
    text: `${invested} of ${next.atPoints} toward "${next.name}"`
  };
}


// ===========================================================
// MILESTONE MECHANICAL EFFECTS
// ===========================================================
// EVERY milestone's mechanical consequence is defined here, in
// one place, rather than scattered across the systems that
// happen to consume it. If you want to change what a milestone
// DOES, this is the file — and this is the section.
//
// Two kinds:
//   Numeric modifiers  — getMilestoneModifier(state, name)
//                        returns a number other systems apply.
//   Capability flags   — libraryHas(state, name) checked
//                        directly for on/off features (UI
//                        reveals like revealTraits, bondChart,
//                        viewStatGrowth, colonyRecords).
// ===========================================================

const MILESTONE_EFFECTS = {
  // Building projects cost less gold.
  cheaperProjects:      { projectCostMultiplier: 0.85 },
  // Founding a district costs less.
  cheaperDistricts:     { districtCostMultiplier: 0.75 },
  // Commissioned work finishes sooner.
  fasterCommissions:    { commissionDaysReduction: 1 },
  // Unlocks recipes flagged `needsAdvanced`.
  advancedCommissions:  { advancedRecipes: 1 },
  // Unlocks recipes flagged `needsRuinsteel`.
  ruinsteelCommissions: { ruinsteelRecipes: 1 },
  // Raises the ceiling on affection multipliers.
  raisedAffectionCap:   { affectionCapBonus: 0.5 },
  // Lets the Listener clear an unsettled trait in town.
  removeTraits:         { canCounsel: 1 }
};

// FUNCTION: getMilestoneEffect
// Returns the named effect's value if its milestone is written,
// otherwise the supplied default (or 0). This is what other
// systems call.
function getMilestoneEffect(state, effectName, fallback) {
  const base = fallback === undefined ? 0 : fallback;
  let value = base;
  Object.keys(MILESTONE_EFFECTS).forEach((milestoneId) => {
    if (!libraryHas(state, milestoneId)) return;
    const effects = MILESTONE_EFFECTS[milestoneId];
    if (effects[effectName] !== undefined) value = effects[effectName];
  });
  return value;
}
