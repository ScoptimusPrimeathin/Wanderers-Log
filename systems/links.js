// ===========================================================
// SYSTEM: LINK UP
// ===========================================================
// Several party members act as one coordinated action.
//
// Cost: 10 cohesion per participant.
// Timing: fires on a chosen participant's turn slot.
// Strength: lowest bond among participants x participant count
//           x each actor's own Energy spent.
// ===========================================================

// FUNCTION: statOfCombatant
// Combatants carry their stats directly, with status effects
// layered on. Exhaustion applies here too, so a spent character
// contributes a weaker Link — which is the right pressure.
function statOfCombatant(state, combatant, statName) {
  let base = combatant[statName] !== undefined ? combatant[statName] : 0;

  // Statuses are an ARRAY of { name, amount, turns }, not an
  // object keyed by stat. Indexing it as a map returned
  // undefined and produced NaN damage.
  const key = combatant.npcId ? "ally:" + combatant.npcId : "enemy:" + combatant.index;
  const mods = (state.combat.statuses || {})[key] || [];
  mods.forEach((m) => { if (m.name === statName) base += m.amount; });
  if (combatant.npcId) {
    base = Math.round(base * getExhaustionMultiplier(state, combatant.npcId, statName));
  }
  return Math.max(0, base);
}

const LINK_COST_PER_PARTICIPANT = 10;
const LINK_COOLDOWN_ROUNDS = 3;

// FUNCTION: getLinkCost
function getLinkCost(state, participantIds) {
  const discount = getPlayerBonus(state, "linkDiscount") || 0;
  return Math.max(1, participantIds.length * (LINK_COST_PER_PARTICIPANT - discount));
}

// FUNCTION: getEnergyMultiplier
// Asymptotic, so it cannot run away and there is no reason to
// farm Energy loss. Deeper floors mean more spent, so a Link is
// naturally strongest where it is most needed.
function getEnergyMultiplier(state, npcId) {
  const spent = getEnergySpent(state, npcId);
  return 1 + 1.2 * (spent / (spent + 80));
}

// FUNCTION: getLinkBondMultiplier
// The LOWEST bond among every pair decides it. A party is only
// as coordinated as its worst pair.
function getLinkBondMultiplier(state, ids) {
  if (ids.length < 2) return 1;
  let lowest = 100;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      lowest = Math.min(lowest, getLinkBond(state, ids[i], ids[j]));
    }
  }
  // -100..100 maps to 0.6x..1.5x. Strangers linking is WORSE
  // than acting separately, which teaches the rule in one round.
  return 0.6 + Math.max(0, (lowest + 100) / 200) * 0.9;
}

// FUNCTION: getParticipantMultiplier
// SUPER-ADDITIVE. Each extra participant strengthens EVERY
// participant's effect — without this, the 2-person version is
// always the efficient choice.
function getParticipantMultiplier(count) {
  return 1 + (count - 1) * 0.25;
}

// FUNCTION: canJoinLink
function canJoinLink(state, npcId, alreadyChosen) {
  if (!state.combat) return { ok: false, reason: "Not in a fight." };
  const ally = state.combat.allies.find((a) => a.npcId === npcId);
  if (!ally || ally.hp <= 0) return { ok: false, reason: "Not standing." };

  const cd = (state.combat.linkCooldown || {})[npcId];
  if (cd && cd > state.combat.round) {
    return { ok: false, reason: "Still recovering from the last one." };
  }

  for (let i = 0; i < alreadyChosen.length; i++) {
    const check = canLinkTogether(state, npcId, alreadyChosen[i]);
    if (!check.ok) {
      return { ok: false, reason: check.reason + " with "
        + (npcs[alreadyChosen[i]].firstName || npcs[alreadyChosen[i]].name) };
    }
  }
  return { ok: true };
}

// FUNCTION: getLinkPreview
// Everything the confirm screen needs, so nobody commits blind.
function getLinkPreview(state, ids) {
  const cost = getLinkCost(state, ids);
  const bondMult = getLinkBondMultiplier(state, ids);
  const partMult = getParticipantMultiplier(ids.length);

  return {
    cost: cost,
    affordable: state.cohesion >= cost,
    cohesionAfter: state.cohesion - cost,
    bondMultiplier: bondMult,
    participantMultiplier: partMult,
    entries: ids.map((npcId) => {
      const effect = linkEffects[npcs[npcId].classId];
      const mod = linkModifiers[npcs[npcId].linkModifier];
      return {
        npcId: npcId,
        name: npcs[npcId].firstName || npcs[npcId].name,
        colour: npcs[npcId].colour || "#888",
        effectName: effect ? effect.name : "—",
        modifierName: mod ? mod.name : "—",
        energyMultiplier: getEnergyMultiplier(state, npcId),
        total: bondMult * partMult * getEnergyMultiplier(state, npcId)
      };
    })
  };
}

// FUNCTION: declareLink
// Stores the plan. It resolves at the chosen slot.
function declareLink(state, ids, firingNpcId, targets) {
  const cost = getLinkCost(state, ids);
  if (state.cohesion < cost) return false;

  adjustCohesion(state, -cost);
  state.combat.pendingLink = {
    ids: ids.slice(),
    firingOn: firingNpcId,
    targets: targets || {},
    declaredRound: state.combat.round
  };
  return true;
}

// FUNCTION: resolveLink
// Runs every participant's effect in the arranged order.
function resolveLink(state) {
  const plan = state.combat.pendingLink;
  if (!plan) return [];

  const log = [];
  const bondMult = getLinkBondMultiplier(state, plan.ids);
  const partMult = getParticipantMultiplier(plan.ids.length);

  const names = plan.ids.map((id) => npcs[id].firstName || npcs[id].name);
  log.push(`${names.join(" and ")} move together.`);

  plan.ids.forEach((npcId, index) => {
    const actor = state.combat.allies.find((a) => a.npcId === npcId);
    if (!actor) return;

    const effect = linkEffects[npcs[npcId].classId];
    if (!effect) return;

    const mod = npcs[npcId].linkModifier;
    let mult = bondMult * partMult * getEnergyMultiplier(state, npcId);

    // --- MODIFIERS that change magnitude ---
    if (mod === "opening" && index === 0) mult *= 1.4;

    // Some effects grow with punishment soaked while waiting.
    if (effect.growsWithHitsTaken) {
      const hits = (plan.hitsTaken || {})[npcId] || 0;
      mult *= 1 + hits * effect.growsWithHitsTaken;
      if (hits > 0) log.push(`  ${npcs[npcId].firstName || npcs[npcId].name} took ${hits} hit${hits === 1 ? "" : "s"} waiting for this.`);
    }
    if (mod === "lateBloom") mult *= 1 + index * 0.2;

    log.push(...applyLinkEffect(state, actor, effect, mod, mult, plan.targets[npcId]));
  });

  // --- ECHO: queue a weaker repeat for next round ---
  plan.ids.forEach((npcId) => {
    if (npcs[npcId].linkModifier !== "echo") return;
    state.combat.echoes = state.combat.echoes || [];
    state.combat.echoes.push({ npcId: npcId, targets: plan.targets[npcId], round: state.combat.round + 1,
      mult: bondMult * partMult * getEnergyMultiplier(state, npcId) * 0.5 });
  });

  // --- THE REFILL ---
  // Proportional and modest. Enough to push onward a little
  // further, never a rejuvenation.
  plan.ids.forEach((npcId) => {
    const back = Math.round(getEnergySpent(state, npcId) * 0.27);
    if (back > 0) {
      restoreEnergy(state, npcId, back);
      log.push(`${npcs[npcId].firstName || npcs[npcId].name} finds something left. (+${back} energy)`);
    }
  });

  // --- COOLDOWN on participants, not the party ---
  // A party-wide cooldown would mean a cheap 2-person Link locks
  // out the big one. Per-participant creates rotation instead.
  state.combat.linkCooldown = state.combat.linkCooldown || {};
  plan.ids.forEach((npcId) => {
    state.combat.linkCooldown[npcId] = state.combat.round + LINK_COOLDOWN_ROUNDS;
  });

  // Linking together builds the bond that made it possible.
  plan.ids.forEach((a) => plan.ids.forEach((b) => {
    if (a !== b) adjustBond(state, a, b, "linked");
  }));

  state.combat.pendingLink = null;

  // Something said in the moment after. A scripted exchange for
  // this pair if one fits, otherwise a reaction each.
  if (typeof pickExchange === "function") {
    const ex = pickExchange(state, "afterLink", plan.ids);
    if (ex) log.push(...exchangeLogLines(ex));
    else if (typeof combatBark === "function") plan.ids.forEach((id) => combatBark(state, log, id, "linkFired"));
  }
  return log;
}

// FUNCTION: applyLinkEffect
// One participant's contribution, with their modifier applied.
function applyLinkEffect(state, actor, effect, mod, mult, targetKey) {
  const log = [];

  // FULL BLOOM: the botanist's effect has no fixed side — it
  // lands wherever her chosen seed prefers to grow. Resolve the
  // seed first, then treat it like any other effect so the NPC
  // modifier (Spread, Rebound...) shapes it normally.
  if (effect.kind === "fullBloom") {
    const seed = getBloomSeed(state, actor);
    if (!seed) return [`  ${actor.name} has nothing ready to plant.`];
    effect = Object.assign({}, effect, { target: plants[seed].prefers, seedId: seed });
  }
  const enemies = state.combat.enemies.filter((e) => e.hp > 0);
  const allies = state.combat.allies.filter((a) => a.hp > 0);

  // The effect decides the SIDE; the modifier decides the shape.
  const pool = (effect.target === "enemy") ? enemies : allies;
  if (pool.length === 0) return log;

  let targets = [];
  if (effect.target === "allAllies") targets = allies;
  else if (mod === "spread") targets = pool;
  else {
    const chosen = targetKey ? resolveTargetKey(state, targetKey) : null;
    targets = [chosen && chosen.hp > 0 ? chosen : pool[0]];
  }

  // REBOUND: also the most wounded valid target, whichever side
  // the effect is aimed at. One sentence, both directions.
  if (mod === "rebound") {
    // Must be a DIFFERENT target — landing twice on the same
    // person is not a rebound, it is a rounding error.
    const wounded = pool.slice()
      .filter((t) => targets.indexOf(t) === -1)
      .sort((a, b) => (a.hp / a.health) - (b.hp / b.health))[0];
    if (wounded) targets = targets.concat([wounded]);
  }

  // TURNABOUT: a weakened version on the opposite side. The one
  // modifier that deliberately flips, which is allowed because
  // it says so rather than assuming.
  let extra = [];
  if (mod === "turnabout") {
    const other = (effect.target === "enemy") ? allies : enemies;
    if (other.length > 0) extra = [other[0]];
  }

  // Filter out anything that resolved to nothing — a modifier
  // can legitimately produce no valid target (Spread on an
  // ally-effect with everyone at full health, say).
  targets.filter(Boolean).forEach((t) =>
    log.push(...oneLinkHit(state, actor, t, effect, mod, mult)));
  extra.filter(Boolean).forEach((t) =>
    log.push(...oneLinkHit(state, actor, t, effect, mod, mult * 0.4)));

  return log;
}

function oneLinkHit(state, actor, target, effect, mod, mult) {
  const log = [];
  if (!target) return log;
  const targetKey = target.npcId ? "ally:" + target.npcId : "enemy:" + target.index;

  // EXPLOIT: doubled against a target already carrying a
  // condition — reads the target's state, whichever side it is.
  if (mod === "exploit" && target.conditions && Object.keys(target.conditions).length > 0) {
    mult *= 2;
  }

  if (effect.kind === "damage") {
    const base = statOfCombatant(state, actor, effect.scalesFrom || "strength");
    let dmg = Math.round(base * (effect.scaling || 1) * mult);
    if (effect.element) {
      const eff = getEffectiveness(effect.element, getDefendElement(state, target));
      dmg = Math.round(dmg * eff.mult);
    }
    target.hp = Math.max(0, target.hp - dmg);
    log.push(`  ${effect.name} — ${target.name} takes ${dmg}.`);
    if (target.hp <= 0) log.push(`  ${target.name} goes down.`);

    // SUSTAIN: a share of magnitude back as Energy to the actor.
    if (mod === "sustain" && actor.resourceId) {
      const back = Math.max(1, Math.round(dmg * 0.25));
      const r0 = actor.resources[actor.resourceId] || 0;
      actor.resources[actor.resourceId] = Math.min(actor.resourceMax, r0 + back);
      log.push(`  ${actor.name}: ${actor.resourceName.toLowerCase()} ${r0} -> ${actor.resources[actor.resourceId]} (Sustain)`);
    }

  } else if (effect.kind === "heal") {
    const base = statOfCombatant(state, actor, effect.scalesFrom || "willpower");
    const amount = Math.round(base * (effect.scaling || 1) * mult);
    target.hp = Math.min(target.health, target.hp + amount);
    log.push(`  ${effect.name} — ${target.name} recovers ${amount}.`);
    if (effect.cleanses && target.conditions) {
      target.conditions = {};
      log.push(`  ${target.name} is clear of it.`);
    }
    if (mod === "sustain" && actor.resourceId) {
      const back = Math.max(1, Math.round(amount * 0.25));
      const r0 = actor.resources[actor.resourceId] || 0;
      actor.resources[actor.resourceId] = Math.min(actor.resourceMax, r0 + back);
      log.push(`  ${actor.name}: ${actor.resourceName.toLowerCase()} ${r0} -> ${actor.resources[actor.resourceId]} (Sustain)`);
    }

  } else if (effect.kind === "buff") {
    applyStatus(state, targetKey, effect.stat,
      Math.round(effect.amount * mult), effect.duration || 2);
    log.push(`  ${effect.name} — ${target.name}'s ${humanize(effect.stat)} rises.`);

    // Some link effects carry a second buff.
    if (effect.alsoBuff) {
      applyStatus(state, targetKey, effect.alsoBuff.stat,
        Math.round(effect.alsoBuff.amount * mult), effect.duration || 2);
      log.push(`  ${target.name}'s ${humanize(effect.alsoBuff.stat)} rises too.`);
    }
    // And the smith's fires HIM up in the doing of it.
    if (effect.firesUpCaster && actor.resourceId === "heat") {
      actor.resources.heat = Math.min(actor.resourceMax,
        Math.round(actor.resourceMax * 0.6));
      log.push(`  ${actor.name} is right up to temperature.`);
    }

  } else if (effect.kind === "fullBloom") {
    // Breaks her one-plant rule for one action, and it acts at once.
    log.push(...plantSeed(state, actor, effect.seedId, target, { fromLink: true, tickNow: true }));

  } else if (effect.kind === "clarity") {
    // Spends EVERY point of insight and scales with it, so
    // hoarding watchfulness is itself a plan.
    const spent = (actor.resources && actor.resources.insight) || 0;
    if (actor.resources) actor.resources.insight = 0;
    const power = 1 + spent * 0.12;

    if (target.conditions) target.conditions = {};
    applyStatus(state, targetKey, "willpower", Math.round(3 * mult * power), 3);
    applyStatus(state, targetKey, "accuracy", Math.round(3 * mult * power), 3);
    log.push(`  ${effect.name} — ${target.name} is clear-headed and steady. (${spent} insight spent)`);

  } else if (effect.kind === "refill" && target.resourceId) {
    // The quartermaster's link: a pool to full, and a wider
    // pool for the rest of the fight.
    if (effect.raisesMax) target.resourceMax += effect.raisesMax;
    target.resources[target.resourceId] = target.resourceMax;
    log.push(`  ${effect.name} — ${target.name} is fully stocked (${
      target.resourceName.toLowerCase()} ${target.resourceMax}/${target.resourceMax}).`);

  } else if (effect.kind === "energy" && target.npcId) {
    restoreEnergy(state, target.npcId, Math.round(effect.amount * mult));
    log.push(`  ${effect.name} — ${target.name} finds a second wind.`);
  }

  if (effect.applies) {
    applyStatus(state, targetKey, effect.applies.stat,
      effect.applies.amount, effect.applies.duration || 2);
  }
  return log;
}


// FUNCTION: getBloomSeed
// The last seed she planted, or failing that the first she knows.
function getBloomSeed(state, actor) {
  if (!actor.npcId) return null;
  const last = state.combat.lastSeed && state.combat.lastSeed[actor.npcId];
  if (last && plants[last]) return last;
  const known = getUnlockedSkills(state, actor.npcId)
    .filter((s) => s.indexOf("plant_") === 0).map((s) => s.slice(6));
  return known.find((id) => plants[id]) || null;
}


// FUNCTION: resolveEchoes
// Called at the start of a round. An Echo participant's effect
// lands again, at half strength, with no cost and no modifier.
function resolveEchoes(state) {
  const log = [];
  const due = (state.combat.echoes || []).filter((e) => e.round === state.combat.round);
  state.combat.echoes = (state.combat.echoes || []).filter((e) => e.round !== state.combat.round);
  due.forEach((e) => {
    const actor = state.combat.allies.find((a) => a.npcId === e.npcId);
    const effect = linkEffects[npcs[e.npcId].classId];
    if (!actor || actor.hp <= 0 || !effect) return;
    log.push(`${actor.name}'s part of it comes round again.`);
    log.push(...applyLinkEffect(state, actor, effect, null, e.mult, e.targets));
  });
  return log;
}
