// ===========================================================
// SYSTEM: PROJECTS (construction)
// ===========================================================
// Building is no longer instant. A project needs GOLD up front,
// a CREW of the right job assigned to it, and DAYS of their
// actual presence in the colony.
//
// Same pause rule as commissions: a day the crew spent on an
// expedition is a day the project didn't advance. That makes
// every muster a real cost — pulling your blacksmith into the
// ruins is time the palisade isn't getting built.
// ===========================================================

// { buildingId: { kind, subId, daysWorked, daysRequired, workers } }
state.projects = state.projects || {};

// FUNCTION: getProject
function getProject(state, buildingId) {
  return state.projects[buildingId] || null;
}

// FUNCTION: getProjectFor
// Which project, if any, a given NPC is currently assigned to.
// Used by the muster screen to mark people as unavailable-ish.
function getProjectFor(state, npcId) {
  const found = Object.keys(state.projects).find((bid) =>
    state.projects[bid].workers.indexOf(npcId) !== -1
  );
  return found ? { buildingId: found, project: state.projects[found] } : null;
}

// FUNCTION: getEligibleWorkers
// Everyone on your roster whose CLASS matches what this building
// needs, and who isn't already committed to another project.
// FUNCTION: getEligibleWorkers
// Anyone LIVING IN THE COLONY with the right class. Being on
// your travel roster is irrelevant here — that's about who
// comes exploring with you, not who works the forge. The only
// reasons someone can't be assigned: they're already busy on a
// project or commission, or they're down (0 HP).
function getEligibleWorkers(state, buildingId) {
  const needed = buildings[buildingId].requiredJobs || [];
  return Object.keys(npcs).filter((npcId) => {
    if (!npcs[npcId].classId) return false;
    if (needed.indexOf(npcs[npcId].classId) === -1) return false;
    // ONE availability check for everything — see
    // systems/availability.js. Sickness, outings, and existing
    // commitments all resolve through the same function.
    // Somebody who was on an expedition today is spent. They can
    // start work tomorrow, not the moment they walk back in.
    if (state.tookOutToday.indexOf(npcId) !== -1) return false;
    return isAvailableForWork(state, npcId);
  });
}

// FUNCTION: canStartProject
// Returns { ok } or { ok:false, reason } so the UI can explain
// exactly what's missing rather than greying a button out.
function canStartProject(state, buildingId, kind, subId) {
  const info = buildings[buildingId];
  if (getProject(state, buildingId)) return { ok: false, reason: "Already under construction." };

  if (kind === "level") {
    const level = getBuildingLevel(state, buildingId);
    if (level >= info.costs.length) return { ok: false, reason: "Fully developed." };
    if (!canAfford(state, "gold", info.costs[level])) {
      return { ok: false, reason: `Needs ${info.costs[level]} gold.` };
    }
  } else {
    const sub = info.subUpgrades[subId];
    if (hasSubUpgrade(state, buildingId, subId)) return { ok: false, reason: "Already built." };
    if (getBuildingLevel(state, buildingId) < sub.requiresLevel) {
      return { ok: false, reason: `Requires ${info.levelNames[sub.requiresLevel]} first.` };
    }
    if (!canAfford(state, "gold", sub.cost)) return { ok: false, reason: `Needs ${sub.cost} gold.` };
  }

  // Monster materials, if this upgrade calls for any. Checked
  // before crew, since it's the more surprising failure.
  const needed = getProjectMaterials(state, buildingId, kind, subId);
  // Raw materials — wood and stone, which early projects lean on
  // instead of gold. There's barely an economy yet; coin from a
  // shipwreck buys nothing an island doesn't already have.
  const resCosts = getProjectResourceCosts(state, buildingId, kind, subId);
  const shortRes = Object.keys(resCosts).find((r) => (state.resources[r] || 0) < resCosts[r]);
  if (shortRes) {
    return { ok: false,
      reason: `Needs ${resCosts[shortRes]} ${shortRes} (have ${state.resources[shortRes] || 0}).` };
  }

  const missing = Object.keys(needed).find((m) => countItem(state, m) < needed[m]);
  if (missing) {
    return { ok: false, reason: `Needs ${needed[missing]} ${items[missing].name} (have ${countItem(state, missing)}).` };
  }

  // Some buildings need others standing first. Hidden entirely
  // from the projects list until then (see getVisibleBuildings),
  // so an early colony isn't shown a wall of locked options.
  if (info.requiresBuildings) {
    const missing = Object.keys(info.requiresBuildings).find(
      (otherId) => getBuildingLevel(state, otherId) < info.requiresBuildings[otherId]);
    if (missing) {
      return { ok: false,
        reason: `Needs ${buildings[missing].levelNames[info.requiresBuildings[missing]]} first.` };
    }
  }

  // A work site past a certain point needs someone actually
  // practising the trade it taught — see the class ladder in
  // data/buildings.js.
  if (kind === "level" && info.requiresClass) {
    const nextLevel = getBuildingLevel(state, buildingId) + 1;
    if (nextLevel >= info.requiresClass.atLevel
        && countClassPractitioners(state, info.requiresClass.classId) === 0) {
      return { ok: false, reason: `Needs a ${classes[info.requiresClass.classId].name} in the colony.` };
    }
  }

  if (getEligibleWorkers(state, buildingId).length === 0) {
    const jobNames = (info.requiredJobs || []).map((j) => classes[j] ? classes[j].name : j);
    return { ok: false, reason: `Needs a ${jobNames.join(" or ")} free to work on it.` };
  }
  return { ok: true };
}

// FUNCTION: getProjectResourceCosts
// Wood/stone/iron a project consumes, indexed like `costs`.
function getProjectResourceCosts(state, buildingId, kind, subId) {
  const info = buildings[buildingId];
  if (kind === "level") {
    if (!info.resourceCosts) return {};
    return info.resourceCosts[getBuildingLevel(state, buildingId)] || {};
  }
  return (info.subUpgrades[subId] && info.subUpgrades[subId].resourceCosts) || {};
}

// FUNCTION: getProjectMaterials
// Which monster parts an upgrade needs, or {} for none. Level
// upgrades index `materials` by current level the same way
// `costs` is indexed; sub-upgrades carry theirs directly.
function getProjectMaterials(state, buildingId, kind, subId) {
  const info = buildings[buildingId];
  if (kind === "level") {
    if (!info.materials) return {};
    return info.materials[getBuildingLevel(state, buildingId)] || {};
  }
  return info.subUpgrades[subId].materials || {};
}

// FUNCTION: startProject
// Charges the gold and assigns every eligible worker.
function startProject(state, buildingId, kind, subId, workerId) {
  if (!canStartProject(state, buildingId, kind, subId).ok) return false;
  // ONE PERSON, ONE THING. A project occupies exactly one worker.
  const eligible = getEligibleWorkers(state, buildingId);
  const worker = (workerId && eligible.indexOf(workerId) !== -1) ? workerId : eligible[0];
  if (!worker) return false;

  const info = buildings[buildingId];
  const level = getBuildingLevel(state, buildingId);
  // The Colony Ledger milestone makes every project cheaper —
  // see MILESTONE_EFFECTS in systems/milestones.js.
  const rawCost = kind === "level" ? info.costs[level] : info.subUpgrades[subId].cost;
  const cost = Math.round(rawCost * getMilestoneEffect(state, "projectCostMultiplier", 1));
  const days = kind === "level" ? info.buildDays[level] : info.subUpgrades[subId].days;

  if (cost > 0 && !spendResource(state, "gold", cost)) return false;

  const resCosts = getProjectResourceCosts(state, buildingId, kind, subId);
  Object.keys(resCosts).forEach((r) => spendResource(state, r, resCosts[r]));

  // Consume the materials now, alongside the gold — the crew
  // takes them to the site.
  const needed = getProjectMaterials(state, buildingId, kind, subId);
  Object.keys(needed).forEach((matId) => {
    for (let i = 0; i < needed[matId]; i++) {
      state.inventory.splice(state.inventory.indexOf(matId), 1);
    }
  });

  state.projects[buildingId] = {
    kind: kind,
    subId: subId || null,
    // Demanding work takes the crew off the board entirely —
    // they can't be brought on an expedition at all. Declared on
    // the building so the preview screen can warn before you commit.
    demanding: info.demanding === true,
    // Whether the building is unusable while the work runs. A
    // rebuild blocks; additive work (more farm land) does not.
    // Declared on the sub-upgrade or the building; default true.
    blocksUse: kind === "sub"
      ? info.subUpgrades[subId].blocksUse !== false
      : !(Array.isArray(info.blocksUse) ? info.blocksUse[level] === false : info.blocksUse === false),
    startedDay: state.day,
    spent: { gold: cost, resources: resCosts, materials: needed },
    daysWorked: 0,
    daysRequired: days,
    workers: [worker]
  };
  return true;
}

// FUNCTION: cancelProject
// Cancel at any time. NOTHING comes back — not the gold, not the
// materials, not the days. The worker is free immediately. This
// is the lever for pulling someone off work when you need them.
function cancelProject(state, buildingId) {
  const p = state.projects[buildingId];
  if (!p) return false;
  const who = p.workers.map((id) => npcs[id].firstName || npcs[id].name).join(", ");
  delete state.projects[buildingId];
  reportDayEvent(state, "bad", `Work on ${buildings[buildingId].name} was called off. ${who} is free; what was spent is gone.`);
  return true;
}

// FUNCTION: getAllWork
// Everything in progress, both kinds, one shape — for the Colony
// screen and anywhere else that lists work.
function getAllWork(state) {
  const out = [];
  Object.keys(state.projects || {}).forEach((bid) => {
    const p = state.projects[bid];
    const d = describeProject(state, bid);
    out.push({ kind: "town", key: bid, label: d ? d.label : buildings[bid].name, site: buildings[bid].name,
      worker: p.workers[0], daysLeft: Math.max(0, p.daysRequired - p.daysWorked), daysWorked: p.daysWorked, daysTotal: p.daysRequired, blocksUse: p.blocksUse });
  });
  Object.keys(state.commissions || {}).forEach((npcId) => {
    const prog = typeof getCommissionProgress === "function" ? getCommissionProgress(state, npcId) : null;
    if (!prog) return;
    const bench = npcs[npcId].schedule && locations[npcs[npcId].schedule.morning] ? locations[npcs[npcId].schedule.morning].name : "their bench";
    out.push({ kind: "job", key: npcId, label: prog.job.name, site: bench,
      worker: npcId, daysLeft: Math.max(0, prog.daysRemaining), daysWorked: prog.daysWorked, daysTotal: prog.daysRequired });
  });
  return out;
}

// FUNCTION: describeProject
function describeProject(state, buildingId) {
  const p = getProject(state, buildingId);
  if (!p) return null;
  const info = buildings[buildingId];
  const label = p.kind === "level"
    ? info.levelNames[getBuildingLevel(state, buildingId) + 1]
    : info.subUpgrades[p.subId].name;
  return {
    label: label,
    daysWorked: p.daysWorked,
    daysRequired: p.daysRequired,
    workers: p.workers
  };
}

// --- Daily progress: the pause rule lives here ---
registerNewDayHook((state) => {
  Object.keys(state.projects).forEach((buildingId) => {
    const p = state.projects[buildingId];

    // THE KEY CHECK: if ANY assigned worker was out with you on
    // the day that just ended, the crew was short and the day
    // doesn't count. Same principle as commissions.
    const someoneWasOut = p.workers.some((npcId) => state.tookOutToday.indexOf(npcId) !== -1);
    if (someoneWasOut) return;
    // Nor does a day when the worker is ill (v116: sickness said it
    // blocked work, but projects carried on regardless).
    if (p.workers.some((npcId) => isSick(state, npcId))) return;

    // Well-Worn gear on the CREW shortens the build. Counted
    // once per project from the best-equipped worker, so gearing
    // one person well is enough rather than needing to kit out
    // the whole crew.
    const crewSpeed = p.workers.reduce((best, npcId) =>
      Math.max(best, getArmourEffect(state, npcId, "projectSpeed")), 0);

    p.daysWorked += 1 + crewSpeed;
    if (p.daysWorked < p.daysRequired) return;

    // Finished — bigger XP than a normal day, split across
    // everyone who worked it, plus the player for overseeing it.
    p.workers.forEach((npcId) => awardNpcXp(state, npcId, 6));
    state.lastWorkDone = state.lastWorkDone || {};
    p.workers.forEach((npcId) => { state.lastWorkDone[npcId] = state.day; });
    p.workers.forEach((npcId) => { state.flags["finishedWork:" + npcId] = true; });
    if (typeof townBark === "function") {
      p.workers.forEach((npcId) => townBark(state, npcId, "workDone"));
      townBarkAll(state, "buildingDone", { except: p.workers[0], chance: 0.35 });
    }
    awardCommandXp(state, 4);

    const label = p.kind === "level"
      ? buildings[buildingId].levelNames[getBuildingLevel(state, buildingId) + 1]
      : buildings[buildingId].subUpgrades[p.subId].name;
    reportDayEvent(state, "work", `${label} is finished.`);

    // Apply the actual result.
    if (p.kind === "level") {
      state.buildings[buildingId] = getBuildingLevel(state, buildingId) + 1;

      // Reaching the right level teaches the colony a new trade.
      const info = buildings[buildingId];
      if (info.unlocksClass && state.buildings[buildingId] >= info.unlocksClass.atLevel) {
        if (unlockClass(state, info.unlocksClass.classId)) {
          reportDayEvent(state, "good",
            `The ${info.levelNames[state.buildings[buildingId]]} is finished — and with it, someone could take up work as a ${classes[info.unlocksClass.classId].name}.`);
        }
      }
    } else {
      if (!state.subUpgrades[buildingId]) state.subUpgrades[buildingId] = [];
      state.subUpgrades[buildingId].push(p.subId);
    }
    delete state.projects[buildingId];
  });
});


// FUNCTION: isBuildingVisible
// Whether a building should appear in the projects list at all.
// An unmet prerequisite HIDES it rather than showing it locked —
// a new colony seeing twelve greyed-out options learns nothing,
// and the list growing as the town hall rises is its own reward.
function isBuildingVisible(state, buildingId) {
  const info = buildings[buildingId];
  if (!info.requiresBuildings) return true;
  return !Object.keys(info.requiresBuildings).some(
    (otherId) => getBuildingLevel(state, otherId) < info.requiresBuildings[otherId]);
}
