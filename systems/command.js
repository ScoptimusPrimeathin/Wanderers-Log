// ===========================================================
// SYSTEM: COMMAND
// ===========================================================
// You are the conductor, not a fighter. This file owns command
// points, cohesion, your own growth, and the player skill tree.
//
// COHESION: yours, bidirectional, continuously affecting your
// command capacity. Overriding an ally's instinct costs it, so
// every round asks whether forcing the optimal move is worth
// the capacity you'll lose next round.
//
// ORDER POTENCY: a commanded action hits harder than the same
// action on instinct, so a veteran party still wants direction.
// ===========================================================

state.cohesion = state.cohesion === undefined ? 50 : state.cohesion;
state.commander = state.commander || { level: 1, xp: 0 };
state.playerNodes = state.playerNodes || [];
state.playerPoints = state.playerPoints === undefined ? 2 : state.playerPoints;

const COHESION_MAX = 100;
const BASE_PARTY_LIMIT = 2;

// ---------- PLAYER SKILL TREE ----------

function hasPlayerNode(state, nodeId) {
  return state.playerNodes.includes(nodeId);
}

// FUNCTION: getPlayerBonus
// Sums a named bonus across every unlocked player node. All the
// numbers below (party size, readIntent, potency) come through
// here, so adding a node never requires touching this file.
function getPlayerBonus(state, bonusName) {
  let total = 0;
  state.playerNodes.forEach((nodeId) => {
    const node = playerTree[nodeId];
    if (node && node.bonuses && node.bonuses[bonusName]) total += node.bonuses[bonusName];
  });
  return total;
}

function canUnlockPlayerNode(state, nodeId) {
  const node = playerTree[nodeId];
  if (!node) return { ok: false, reason: "No such skill." };
  if (hasPlayerNode(state, nodeId)) return { ok: false, reason: "Already learned." };

  const missing = (node.requires || []).filter((r) => !hasPlayerNode(state, r));
  if (missing.length > 0) {
    return { ok: false, reason: "Requires " + missing.map((m) => playerTree[m].name).join(", ") + "." };
  }
  if (state.playerPoints < node.cost) {
    return { ok: false, reason: `Needs ${node.cost} point${node.cost === 1 ? "" : "s"}.` };
  }
  return { ok: true };
}

function unlockPlayerNode(state, nodeId) {
  if (!canUnlockPlayerNode(state, nodeId).ok) return false;
  state.playerPoints -= playerTree[nodeId].cost;
  state.playerNodes.push(nodeId);
  return true;
}

// ---------- DERIVED VALUES ----------

// FUNCTION: getPartyLimit
// Base 2, raised only by investing in the tree. Written so that
// pushing the ceiling to 6 later means adding nodes, not code.
function getPartyLimit(state) {
  return BASE_PARTY_LIMIT + getPlayerBonus(state, "partySize");
}

// FUNCTION: getReadIntent
// How clearly you read enemy telegraphs. Now purely a tree
// investment rather than something handed out on level-up.
function getReadIntent(state) {
  return getPlayerBonus(state, "readIntent");
}

function getCommandPoints(state) {
  let points = 1;
  if (state.cohesion >= 40) points += 1;
  if (state.cohesion >= 75) points += 1;
  return points + getPlayerBonus(state, "commandPoints");
}

// FUNCTION: adjustCohesion
// Losses are unbounded downward (to 0), but RECOVERY can never
// push past where this expedition started. A party that set out
// ragged stays capped at ragged for the day — you can undo
// damage you've done, but you can't drill a group into being
// better than they were when they walked out the gate. That's
// what makes the muster-time cohesion (bonds + standing) the
// number that actually matters.
function adjustCohesion(state, amount) {
  const ceiling = state.expeditionCohesionCeiling !== undefined
    ? state.expeditionCohesionCeiling
    : COHESION_MAX;

  const next = state.cohesion + amount;
  // Only clamp to the ceiling when GAINING — a penalty should
  // always land in full, even if it starts from below the cap.
  const upperBound = amount > 0 ? Math.min(ceiling, COHESION_MAX) : COHESION_MAX;
  state.cohesion = Math.max(0, Math.min(upperBound, next));
}

function getOrderPotency(state) {
  return 1.15 + (state.commander.level - 1) * 0.04 + getPlayerBonus(state, "orderPotency");
}

// FUNCTION: getOverrideCost
// Cohesion cost of ordering someone against their instinct. Free
// when the order matches what they'd have done anyway.
function getOverrideCost(state, npcId, orderedSkillId, instinctChoice) {
  if (!instinctChoice) return 0;
  if (instinctChoice.skillId === orderedSkillId) return 0;

  const stats = getAiStats(state, npcId);
  let cost = 8;
  cost -= Math.round(stats.discipline * 0.06);
  cost += Math.round(stats.volatility * 0.04);
  cost -= getPlayerBonus(state, "overrideDiscount");
  return Math.max(1, cost);
}

// FUNCTION: awardCommandXp
// Growth comes from orders that land. Levels grant PLAYER SKILL
// POINTS rather than abilities directly — you choose where they go.
function awardCommandXp(state, amount) {
  state.commander.xp += amount;
  const needed = state.commander.level * 10;
  if (state.commander.xp >= needed) {
    state.commander.xp -= needed;
    state.commander.level += 1;
    state.playerPoints += 1;
    return true;
  }
  return false;
}

function describeCohesion(state) {
  const c = state.cohesion;
  if (c >= 75) return "moving as one";
  if (c >= 40) return "holding together";
  if (c >= 20) return "ragged";
  return "coming apart";
}

// ===========================================================
// TURN TIMER — BONES ONLY, NOT ACTIVE
// ===========================================================
// Soft-failure design: running out doesn't skip your turn, it
// means undirected allies act first on instinct and you command
// in reaction. You lose tempo, not your turn. Switch it on for
// a specific encounter by giving a monster `turnSeconds`.
function getTurnSeconds(state) {
  if (!state.combat || !state.combat.turnSeconds) return null;
  return Math.max(5, state.combat.turnSeconds + getReadIntent(state) * 2);
}


// ===========================================================
// COMMANDER ABILITIES
// ===========================================================

// FUNCTION: canUseCommanderAbility
function canUseCommanderAbility(state, abilityId) {
  const ability = commanderAbilities[abilityId];
  if (!ability) return { ok: false, reason: "No such order." };
  if (ability.requiresNode && !hasPlayerNode(state, ability.requiresNode)) {
    return { ok: false, reason: "Not something you know how to do yet." };
  }
  if (state.cohesion < ability.cost) {
    return { ok: false, reason: `Needs ${ability.cost} cohesion.` };
  }
  if (state.combat.usedCommanderThisRound) {
    return { ok: false, reason: "Already done this round." };
  }
  return { ok: true };
}

// FUNCTION: getAvailableCommanderAbilities
function getAvailableCommanderAbilities(state) {
  return Object.keys(commanderAbilities)
    .filter((id) => !commanderAbilities[id].requiresNode
      || hasPlayerNode(state, commanderAbilities[id].requiresNode))
    .map((id) => commanderAbilities[id]);
}

// FUNCTION: useCommanderAbility
// Costs COHESION and no command point — see data/commander.js
// for why. Limited to one per round so a huge cohesion pool
// can't simply be dumped all at once.
function useCommanderAbility(state, abilityId, targetNpcId) {
  if (!canUseCommanderAbility(state, abilityId).ok) return null;
  const ability = commanderAbilities[abilityId];

  adjustCohesion(state, -ability.cost);
  state.combat.usedCommanderThisRound = true;

  const log = [(ability.log || ability.name)
    .replace("{target}", targetNpcId ? npcs[targetNpcId].firstName || npcs[targetNpcId].name : "")];

  log.push(...applyCommanderEffect(state, ability, targetNpcId));
  return log;
}

// FUNCTION: applyCommanderEffect
// One branch per effect kind. Adding an ability only needs a new
// branch here if it does something genuinely new.
function applyCommanderEffect(state, ability, targetNpcId) {
  const log = [];
  const effect = ability.effect;

  if (effect.kind === "healParty") {
    const amount = Math.max(1, Math.round(state.commander.level * 3 * (effect.scaling || 1)));
    state.combat.allies.filter((a) => a.hp > 0).forEach((ally) => {
      ally.hp = Math.min(ally.health, ally.hp + amount);
      setNpcHp(state, ally.npcId, ally.hp);
    });
    log.push(`  Everyone recovers ${amount}.`);

  } else if (effect.kind === "partyBuff") {
    state.combat.allies.filter((a) => a.hp > 0).forEach((ally) => {
      applyStatus(state, "ally:" + ally.npcId, effect.stat, effect.amount, effect.duration);
    });
    log.push(`  The party's ${effect.stat} rises.`);

  } else if (effect.kind === "grantPoints") {
    state.combat.commandPointsLeft += effect.amount;
    log.push(`  ${effect.amount} more orders, right now.`);

  } else if (effect.kind === "cleanse") {
    if (targetNpcId) {
      state.combat.statuses["ally:" + targetNpcId] =
        (state.combat.statuses["ally:" + targetNpcId] || []).filter((s) => s.amount > 0);
      log.push(`  Whatever was on them is gone.`);
    }
  }
  return log;
}
