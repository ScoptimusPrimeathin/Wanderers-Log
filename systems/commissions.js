// ===========================================================
// SYSTEM: JOBS
// ===========================================================
// Tracks multi-day work an NPC is doing for you, and — the
// whole point of this file — makes that work PAUSE on any day
// the NPC spent traveling with you instead of at their bench.
//
// Because of that pause, we can't just store a "finished on day
// N" date: taking someone adventuring would silently make that
// date wrong. Instead we count `daysWorked` upward and compare
// it against the job's `daysRequired`, so a skipped day simply
// never gets counted and everything shifts naturally.
// ===========================================================

// { npcId: { jobId, daysWorked } } — one active job per NPC.
state.commissions = state.commissions || {};

// FUNCTION: getJobsFor
// Every job this person's trade can do, whether or not it can be
// started right now — knowing what someone COULD make is the
// reason to go and get the materials.
function getJobsFor(state, npcId) {
  const trade = npcs[npcId] && npcs[npcId].classId;
  return Object.keys(commissions).filter((id) => commissions[id].trade === trade
    || commissions[id].npcId === npcId);
}

// FUNCTION: canStartJob
// { ok } or { ok:false, reason }. Every requirement is checked
// here so the confirm screen can say exactly what is missing.
function canStartJob(state, npcId, jobId) {
  const job = commissions[jobId];
  if (!job) return { ok: false, reason: "No such work." };
  if (state.commissions[npcId]) return { ok: false, reason: `${npcs[npcId].firstName || npcs[npcId].name} is already on a job.` };
  const proj = getProjectFor(state, npcId);
  if (proj) return { ok: false, reason: `${npcs[npcId].firstName || npcs[npcId].name} is on ${buildings[proj.buildingId].name} until Day ${state.day + proj.project.daysRequired - proj.project.daysWorked}.` };
  if (typeof isAvailableForWork === "function" && !isAvailableForWork(state, npcId)) return { ok: false, reason: "They can't work right now." };
  const req = job.requirements || {};
  if (job.cost > 0 && !canAfford(state, "gold", job.cost)) return { ok: false, reason: `Needs ${job.cost} gold.` };
  const items_ = req.items || {};
  for (const itemId of Object.keys(items_)) {
    if (countItem(state, itemId) < items_[itemId]) return { ok: false, reason: `Needs ${items_[itemId]} × ${items[itemId] ? items[itemId].name : itemId}.` };
  }
  const bl = req.buildingLevel || {};
  for (const bid of Object.keys(bl)) {
    if (getBuildingLevel(state, bid) < bl[bid]) return { ok: false, reason: `Needs ${buildings[bid] ? buildings[bid].name : bid} at level ${bl[bid]}.` };
  }
  if (req.season && getSeason(state) !== req.season) return { ok: false, reason: `Only in ${req.season}.` };
  if (req.minRegard && getRelationship(state, npcId) < req.minRegard) return { ok: false, reason: "They don't know you well enough to take this on." };
  return { ok: true };
}

// FUNCTION: startJob
// Charges gold and items NOW. Returns true/false.
function startJob(state, npcId, jobId) {
  if (!canStartJob(state, npcId, jobId).ok) return false;
  const job = commissions[jobId];
  if (job.cost > 0 && !spendResource(state, "gold", job.cost)) return false;
  const items_ = (job.requirements || {}).items || {};
  Object.keys(items_).forEach((itemId) => {
    for (let i = 0; i < items_[itemId]; i++) {
      const idx = state.inventory.indexOf(itemId);
      if (idx !== -1) state.inventory.splice(idx, 1);
    }
  });
  state.commissions[npcId] = { jobId: jobId, daysWorked: 0, startedDay: state.day };
  return true;
}

// FUNCTION: cancelJob
// Nothing is returned. The person is free at once.
function cancelJob(state, npcId) {
  const active = state.commissions[npcId];
  if (!active) return false;
  delete state.commissions[npcId];
  reportDayEvent(state, "bad", `${npcs[npcId].name} stopped work on the ${commissions[active.jobId].name}. What was spent is gone.`);
  return true;
}

// Older name, kept for any caller that still uses it.
function startCommission(state, jobId) {
  const job = commissions[jobId];
  const npcId = job.npcId || Object.keys(npcs).find((id) => npcs[id].classId === job.trade && !state.commissions[id]);
  return npcId ? startJob(state, npcId, jobId) : false;
}

// FUNCTION: getCommissionProgress
// Returns null if this npc has no active job, otherwise an
// object describing where the work stands — used to build the
// status text in Tom's dialogue.
function getCommissionProgress(state, npcId) {
  const active = state.commissions[npcId];
  if (!active) return null;

  const job = commissions[active.jobId];
  const required = getCommissionDays(state, active.jobId);
  return {
    job: job,
    daysWorked: active.daysWorked,
    daysRequired: required,
    daysRemaining: required - active.daysWorked,
    isComplete: active.daysWorked >= required
  };
}

// FUNCTION: getCommissionDays
// A better forge means faster work. The job's base
// `daysRequired` is reduced by the forge's jobSpeedBonus, but
// never below 1 — no building makes work instant.
function getCommissionDays(state, jobId) {
  const base = commissions[jobId].daysRequired;
  const bonus = getBuildingEffect(state, "forge", "jobSpeedBonus")
    + getMilestoneEffect(state, "commissionDaysReduction", 0);
  return Math.max(1, base - bonus);
}

// FUNCTION: collectCommission
// Hands over the finished item and clears the job. Returns
// false if it isn't actually done yet.
function collectCommission(state, npcId) {
  const progress = getCommissionProgress(state, npcId);
  if (!progress || !progress.isComplete) return false;

  state.inventory.push(progress.job.rewardItem);
  delete state.commissions[npcId];
  return true;
}

// --- The new-day hook: this is where the pause actually happens ---
//
// Registered against the hook list in game.js, and fired by
// advanceTime() in systems/time.js whenever the clock wraps
// from night into a new morning.
registerNewDayHook((state) => {
  // Object.keys turns { tomBlacksmith: {...} } into
  // ["tomBlacksmith"] so we can loop over the active jobs.
  Object.keys(state.commissions).forEach((npcId) => {
    // THE KEY LINE: if this NPC was out with the player at any
    // point during the day that just ended, they get no credit
    // for it — daysWorked simply doesn't increase, so the
    // finish date slides one day later automatically.
    if (state.tookOutToday.includes(npcId)) return;
    if (isSick(state, npcId)) return; // ill: the work waits (v116)

    const active = state.commissions[npcId];
    active.daysWorked += 1 + getArmourEffect(state, npcId, "commissionSpeed");
    if (active.daysWorked < getCommissionDays(state, active.jobId)) return;

    // Done. Output goes STRAIGHT TO STORAGE; there is no collect
    // step. The morning report says so.
    const job = commissions[active.jobId];
    if (job.rewardItem) state.inventory.push(job.rewardItem);
    delete state.commissions[npcId];
    awardNpcXp(state, npcId, 4);
    state.lastWorkDone = state.lastWorkDone || {};
    state.lastWorkDone[npcId] = state.day;
    state.flags["finishedWork:" + npcId] = true;
    if (typeof townBark === "function") townBark(state, npcId, "workDone");
    reportDayEvent(state, "good", `${npcs[npcId].name} finished the ${job.name}. It's in the stores.`);
  });

  // NOTE: `tookOutToday` is deliberately NOT cleared here. It
  // used to be, which meant the PROJECTS hook (registered later)
  // always saw an empty list. Clearing now lives in a dedicated
  // hook registered last — see systems/dayend.js.
});
