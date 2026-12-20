// ===========================================================
// SYSTEM: COMBAT AI
// ===========================================================
// Decides what an ally does when you DON'T order them.
//
// The whole point: an undirected ally acts according to who
// they are. Their traits sum into five hidden personality
// stats, and those stats score every action they could take.
// A brave ally charges. A shaken one protects themselves. A
// warmhearted one covers whoever is bleeding.
//
// THE FIVE STATS (0-100, base 40):
//   aggression        — favors damage over everything else
//   selfPreservation  — defends/heals themselves when hurt
//   allySense         — protects and supports the rest of the party
//   discipline        — follows your last order, does the obvious
//                       correct thing, coordinates with others
//   volatility        — how much noise is added to the scoring
//
// IMPORTANT DESIGN RULE: volatility shifts WHICH GOOD OPTION
// they pick — it never makes them do something actively stupid,
// and it never makes them skip a turn. A character who wastes
// turns reads as broken, not characterful. Skipping only ever
// happens from a real cause: no affordable action, or a status
// that prevents acting.
// ===========================================================

const AI_STAT_BASE = 40;

// FUNCTION: getAiStats
// Sums every trait's contribution onto the base, then adds the
// relationship bonus to discipline — which is the mechanical
// payoff for all the social play. Someone who trusts you reads
// your intent; a near-stranger acts on raw personality.
function getAiStats(state, npcId) {
  const stats = {
    aggression: AI_STAT_BASE,
    selfPreservation: AI_STAT_BASE,
    allySense: AI_STAT_BASE,
    discipline: AI_STAT_BASE,
    volatility: AI_STAT_BASE
  };

  getTraits(state, npcId).forEach((traitId) => {
    const trait = traits[traitId];
    if (!trait || !trait.aiStats) return;
    Object.keys(trait.aiStats).forEach((statName) => {
      if (stats[statName] !== undefined) stats[statName] += trait.aiStats[statName];
    });
  });

  // Relationship -> discipline. Capped so a maxed friendship
  // doesn't erase personality entirely; they still have opinions.
  stats.discipline += Math.min(30, getRelationship(state, npcId));

  // "Steadied" by the Listener's skill — a temporary volatility
  // cut that lasts the fight.
  const steady = getStatusValue(state, "ally:" + npcId, "steady");
  if (steady) stats.volatility -= steady;

  // Clamp everything into 0-100 so no stack runs away.
  Object.keys(stats).forEach((k) => {
    stats[k] = Math.max(0, Math.min(100, stats[k]));
  });
  return stats;
}

// FUNCTION: scoreAction
// Rates one skill+target pairing for one actor. Higher is more
// likely to be chosen. Everything here is a judgement call about
// what a personality would find appealing — this function is
// where the game's characterization actually lives.
function scoreAction(state, npcId, skill, target, context) {
  const stats = getAiStats(state, npcId);
  const self = context.allies.find((a) => a.npcId === npcId);
  let score = 20; // every valid action starts viable — nothing scores zero

  const tags = skill.tags || [];

  // --- Damage appeal ---
  if (tags.includes("damage")) {
    score += stats.aggression * 0.5;

    // Finishing blows are attractive to everyone, not just the
    // aggressive — the enemy being nearly down is objective.
    if (target && target.hp <= skill.power) score += 35;

    // A finisher spent on a healthy enemy is a waste; discipline
    // is what notices that.
    if (tags.includes("finisher") && target && target.hp > skill.power * 2) {
      score -= stats.discipline * 0.2;
    }
  }

  // --- Healing appeal, scaled by how badly it's needed ---
  if (tags.includes("heal") && target) {
    const missing = target.health - target.hp;
    if (missing <= 1) {
      score -= 40; // healing someone at full health is the one genuinely wasted move
    } else {
      const severity = missing / target.health; // 0..1
      const caresAboutSelf = target.npcId === npcId ? stats.selfPreservation : stats.allySense;
      score += caresAboutSelf * severity * 0.9;
    }
  }

  // --- Protection and buffs ---
  if (tags.includes("protect") || tags.includes("buff")) {
    score += stats.allySense * 0.35;
    // Buffing someone already buffed is redundant; discipline spots it.
    if (target && skill.buff && getStatusValue(state, targetKey(target), skill.buff) > 0) {
      score -= stats.discipline * 0.3;
    }
  }

  // --- Utility (resource building, observing) ---
  if (tags.includes("utility")) {
    // Appealing mainly when they're short on resource to do
    // anything interesting — otherwise it's a dull turn.
    const resource = classes[npcs[npcId].classId].resource;
    // Classes with no resource (Botanist, the Tier 0 classes) get a
    // flat middling appeal rather than a crash (v119).
    if (resource) {
      const current = self ? self.resources[resource.id] : 0;
      score += (1 - current / resource.max) * 30;
    } else {
      score += 10;
    }
    score -= stats.aggression * 0.2; // aggressive people hate standing around
  }

  // --- Coordination: don't all pile onto the same thing ---
  // This is the "considers what the rest of the party is doing"
  // piece. High ally-sense characters notice a teammate has
  // already committed to this and spread out instead.
  if (target && context.committed) {
    const alreadyOnTarget = context.committed.filter((c) => c.targetKey === targetKey(target)).length;
    if (alreadyOnTarget > 0 && tags.includes("heal")) {
      score -= stats.allySense * 0.5 * alreadyOnTarget; // double-healing is pure waste
    }
    if (alreadyOnTarget > 0 && tags.includes("buff")) {
      score -= stats.allySense * 0.4 * alreadyOnTarget;
    }
  }

  // --- Discipline: honor the player's standing order ---
  // An order given in a previous round lingers as a preference,
  // which is why disciplined allies feel "commanded" even on
  // rounds you didn't spend a point on them.
  if (context.standingOrders && context.standingOrders[npcId] === skill.id) {
    score += stats.discipline * 0.6;
  }

  // --- Volatility: noise, applied LAST and scaled ---
  // At volatility 40 this is roughly +/-12, enough to shuffle
  // between comparable options but not enough to beat a clearly
  // better one by much.
  const noise = (Math.random() - 0.5) * stats.volatility * 0.6;
  return score + noise;
}

// FUNCTION: chooseAction
// Builds every legal skill+target pairing, scores them all,
// and returns the winner. Guaranteed to return SOMETHING as
// long as the actor has a no-cost basic skill, which every
// class does by design.
function chooseAction(state, npcId, context) {
  const npc = npcs[npcId];
  const cls = classes[npc.classId];
  const self = context.allies.find((a) => a.npcId === npcId);

  let best = null;
  let bestScore = -Infinity;

  // Only skills they've actually unlocked (see systems/skilltree.js).
  getUnlockedSkills(state, npcId).forEach((skillId) => {
    const skill = skills[skillId];
    if (!skill) return;
    if (!canAffordSkill(self, skill)) return; // resource gate — a real reason to not act

    const candidates = validTargets(skill, context, npcId);
    candidates.forEach((target) => {
      const score = scoreAction(state, npcId, skill, target, context);
      if (score > bestScore) {
        bestScore = score;
        best = { skillId: skillId, target: target };
      }
    });
  });

  return best;
}

// FUNCTION: validTargets
// Which targets a skill can legally apply to, given who's still
// standing. "self" and "allAllies" return a single pseudo-target
// so the scoring loop above can treat everything uniformly.
function validTargets(skill, context, actorNpcId) {
  if (skill.target === "self") {
    return [context.allies.find((a) => a.npcId === actorNpcId)];
  }
  if (skill.target === "allAllies") {
    return [{ isParty: true, npcId: null, hp: 1, health: 1 }];
  }
  if (skill.target === "ally") {
    return context.allies.filter((a) => a.hp > 0);
  }
  // "enemy"
  return context.enemies.filter((e) => e.hp > 0);
}

// FUNCTION: canAffordSkill
// A skill with no `cost` is always affordable — that's what
// guarantees nobody is ever stuck with no legal action.
function canAffordSkill(combatant, skill) {
  return getSkillBlockReason(combatant, skill) === null;
}

// FUNCTION: getSkillBlockReason
// WHY a skill cannot be used right now, or null if it can.
//
// REWRITTEN. The old check read only the legacy `cost` object,
// which none of the redesigned skills use — they declare a
// `costs` ARRAY. So every rewritten skill reported itself
// affordable at zero resource, Energy was never checked at all,
// and conditional skills (overheated-only, above-60%-grit-only)
// could be cast in any state.
function getSkillBlockReason(combatant, skill) {
  if (!combatant || !skill) return "Can't.";

  // Legacy object form, still used by older skills.
  if (skill.cost) {
    const short = Object.keys(skill.cost).find((rid) =>
      (combatant.resources[rid] || 0) < skill.cost[rid]);
    if (short) return "Not enough " + humanize(short).toLowerCase() + ".";
  }

  // Current array form, INCLUDING Energy, which lives on the
  // character rather than on the combatant.
  const costs = skill.costs || [];
  for (let i = 0; i < costs.length; i++) {
    const c = costs[i];
    if (c.resource === "energy") {
      if (!combatant.npcId) continue;
      if (getEnergy(state, combatant.npcId) < c.amount) return "Not enough energy.";
    } else if (combatant.resources && combatant.resources[c.resource] !== undefined) {
      if (combatant.resources[c.resource] < c.amount) {
        return "Not enough " + humanize(c.resource).toLowerCase() + ".";
      }
    }
  }

  // Band-locked skills (the smith's Let It All Out).
  if (skill.requiresBand && getHeatBand(combatant) !== skill.requiresBand) {
    return "Only while " + humanize(skill.requiresBand).toLowerCase() + ".";
  }

  // Threshold-locked skills (the miner's Bring It Down).
  if (skill.requiresResourcePct && combatant.resourceId) {
    const pct = (combatant.resources[combatant.resourceId] || 0) / (combatant.resourceMax || 1);
    if (pct < skill.requiresResourcePct) {
      return "Needs " + Math.round(skill.requiresResourcePct * 100) + "% "
        + (combatant.resourceName || "").toLowerCase() + ".";
    }
  }

  // Botanist-specific checks live in systems/botany.js.
  if (typeof getBotanyBlockReason === "function") {
    const r = getBotanyBlockReason(combatant, skill);
    if (r) return r;
  }
  return null;
}

// FUNCTION: targetKey
// A stable string id for any combatant, used for statuses and
// for the coordination check above.
function targetKey(target) {
  if (!target) return "none";
  if (target.isParty) return "party";
  if (target.npcId) return "ally:" + target.npcId;
  return "enemy:" + target.index;
}

// FUNCTION: describeInstinct
// Plain-language summary of what drives someone, shown in the
// order UI so the player can predict them rather than guess.
function describeInstinct(state, npcId) {
  const stats = getAiStats(state, npcId);
  const ranked = Object.keys(stats)
    .filter((k) => k !== "volatility")
    .sort((a, b) => stats[b] - stats[a]);

  const labels = {
    aggression: "presses the attack",
    selfPreservation: "looks after themselves",
    allySense: "covers the others",
    discipline: "holds to orders"
  };

  let text = labels[ranked[0]];
  if (stats.volatility >= 55) text += ", unpredictably";
  else if (stats.volatility <= 30) text += ", reliably";
  return text;
}
