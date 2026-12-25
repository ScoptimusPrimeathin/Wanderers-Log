// ===========================================================
// COMBAT
// ===========================================================
// The player is the CONDUCTOR, not a fighter. You never take a
// swing. Each round you spend a limited number of command
// points on orders; everyone you don't direct acts on their own
// personality (systems/ai.js).
//
// ROUND STRUCTURE:
//   1. Enemies pick their intent, and telegraph it (how clearly
//      depends on your readIntent skill).
//   2. You issue orders, up to your command points.
//   3. Resolve: allies act in dexterity order, then enemies.
//   4. Cohesion settles, resources tick, statuses count down.
//
// STATUS EFFECTS live in state.combat.statuses, keyed by the
// same combatant strings targetKey() produces in systems/ai.js.
// ===========================================================

// FUNCTION: startCombat
// Builds the whole combat state: one entry per enemy from the
// location's monster list, one per party member.
// NOTE: a class with `noRegen` keeps whatever it had left. The
// quartermaster's supply is what she PACKED, so it carries
// across fights and only comes back by resting.
function startCombat(monsterIds, state) {
  const enemies = monsterIds.map((monsterId, index) => {
    const template = monsters[monsterId];
    // Combatants use the same stat names as everything else:
    // health / strength / defense / dexterity / accuracy /
    // willpower. `hp` is the CURRENT value, `health` the cap.
    return {
      index: index,
      monsterId: monsterId,
      name: template.name,
      hp: template.health,
      health: template.health,
      strength: template.strength,
      defense: template.defense || 0,
      dexterity: template.dexterity || 3,
      accuracy: template.accuracy || 5,
      willpower: template.willpower || 4,
      intent: null
    };

  });

  const allies = state.party.map((npcId) => buildAllyCombatant(state, npcId));

  state.combat = {
    enemies: enemies,
    firstSeen: monsterIds.filter((m) => !((state.monsterKills || {})[m] > 0)),
    allies: allies,
    statuses: {},
    orders: {},          // { npcId: {skillId, targetKey} } for THIS round
    standingOrders: {},  // last order given, lingers as a preference
    round: 1,
    log: [],
    uiStage: "overview", // overview | chooseSkill | chooseTarget
    uiActor: null,
    uiSkill: null,
    intentRevealed: false,

    // Timer bones — null means no clock on this encounter. A
    // monster can set `turnSeconds` to switch it on later.
    turnSeconds: monsterIds.reduce((longest, id) => {
      const t = monsters[id].turnSeconds;
      return t ? Math.max(longest || 0, t) : longest;
    }, null)
  };

  // LOADED FOR BEAR — reads the pack at fight start and rewards
  // how well the party packed in town, not what they do here.
  state.combat.log.push(...applyPreparedness(state));

  rollEnemyIntents(state);
  // Fights open on a brief encounter beat rather than dropping
  // you straight into the board — it marks the shift from
  // exploring to fighting, and gives you a moment to read what
  // you're facing before the first decision.
  state.encounterIntro = {
    monsterIds: monsterIds.slice(),
    surprise: monsterIds.some((id) => monsters[id].isRare)
  };
  state.mode = "encounter";

  // Someone has never seen this before.
  if (typeof combatBark === "function" && state.combat.firstSeen.length > 0) {
    state.combat.allies.filter((a) => a.hp > 0).forEach((a) => combatBark(state, state.combat.log, a.npcId, "firstSeen", 0.5));
  }
  // PER-TURN ORDERING: walk the order to the first decision.
  state.combat.recent = state.combat.log.slice();
  state.combat.fullLog = state.combat.log.slice();
  beginCycle(state);
  advanceCombat(state);
}

// FUNCTION: buildAllyCombatant
// Snapshots an ally's fighting stats for this encounter,
// combining their class base with any skill-tree bonuses.
function buildAllyCombatant(state, npcId) {
  const cls = classes[npcs[npcId].classId];
  const base = cls.baseStats;

  const health = base.health + getNodeBonus(state, npcId, "health") + getLevelStatBonus(state, npcId, "health");
  // An advanced trade holds its OWN resource plus each mastered
  // prerequisite's, so somebody who reached Emberwright through
  // blacksmith and miner fights with heat and grit both. See
  // getCarriedResources in systems/classchange.js.
  const resources = {};
  const resourceMaxes = {};
  const carried = getCarriedResources(state, npcId);

  Object.keys(carried).forEach((rid) => {
    const def = carried[rid];
    const source = classes[getCarriedClasses(state, npcId)
      .find((cid) => classes[cid].resource && classes[cid].resource.id === rid)];
    // NO-REGEN resources persist across fights — the
    // quartermaster's supply is what she PACKED, so it does not
    // refill just because a new fight started. It comes back
    // only with rest.
    if (source && source.resource.noRegen) {
      state.carriedResources = state.carriedResources || {};
      const held = (state.carriedResources[npcId] || {})[rid];
      resources[rid] = held !== undefined ? held : source.resource.startsAt;
    } else {
      resources[rid] = (source && source.resource.startsAt !== undefined)
        ? source.resource.startsAt : 0;
    }
    resourceMaxes[rid] = def.max + getNodeBonus(state, npcId, rid + "Max");
  });

  // Fallback for anyone whose class somehow resolves to nothing.
  if (Object.keys(resources).length === 0 && cls.resource) {
    resources[cls.resource.id] = cls.resource.startsAt;
    resourceMaxes[cls.resource.id] = cls.resource.max;
  }

  return {
    npcId: npcId,
    name: npcs[npcId].name,
    className: cls.name,
    hp: getNpcHp(state, npcId),
    health: health,
    strength: base.strength + getNodeBonus(state, npcId, "strength") + getLevelStatBonus(state, npcId, "strength")
      + getEquipmentBonus(state, npcId, "strength"),
    defense: base.defense + getNodeBonus(state, npcId, "defense") + getLevelStatBonus(state, npcId, "defense")
      + getEquipmentBonus(state, npcId, "defense"),
    dexterity: base.dexterity + getNodeBonus(state, npcId, "dexterity") + getLevelStatBonus(state, npcId, "dexterity")
      + getEquipmentBonus(state, npcId, "dexterity"),
    accuracy: base.accuracy + getNodeBonus(state, npcId, "accuracy") + getLevelStatBonus(state, npcId, "accuracy")
      + getEquipmentBonus(state, npcId, "accuracy")
      + getArmourEffect(state, npcId, "accuracyBonus"),
    willpower: base.willpower + getNodeBonus(state, npcId, "willpower") + getLevelStatBonus(state, npcId, "willpower")
      + getEquipmentBonus(state, npcId, "willpower"),
    resources: resources,
    // The botanist has NO resource — her state is the garden —
    // so these are null rather than throwing.
    resourceId: cls.resource ? cls.resource.id : null,
    resourceName: cls.resource ? cls.resource.name : null,
    // Per-resource caps now, since a combatant can hold several.
    resourceMaxes: resourceMaxes,
    resourceMax: cls.resource
      ? cls.resource.max + getNodeBonus(state, npcId, cls.resource.id + "Max") : 0
  };
}

// ---------- TURN ORDER ----------

// FUNCTION: getTurnOrder
// The ONE turn order, used both to resolve the round and to
// display it. These were previously two separate functions that
// could — and did — disagree, showing the player one sequence
// while combat ran another. Anything needing the order calls
// this; nothing recomputes it.
//
// Returns entries of { side, ref, name, key, sluggish, dexterity }.
function getTurnOrder(state) {
  const entry = (combatant, side) => {
    const key = side === "ally" ? "ally:" + combatant.npcId : "enemy:" + combatant.index;
    return {
      side: side,
      ref: combatant,
      name: combatant.name,
      key: key,
      sluggish: getStatusValue(state, key, "sluggish") !== 0,
      dexterity: getEffectiveSpeed(state, combatant)
    };
  };

  return state.combat.allies.filter((a) => a.hp > 0).map((a) => entry(a, "ally"))
    .concat(state.combat.enemies.filter((e) => e.hp > 0).map((e) => entry(e, "enemy")))
    .sort((a, b) => b.dexterity - a.dexterity);
}

// ---------- STATUS EFFECTS ----------

function getStatusValue(state, key, statusName) {
  if (!state.combat || !state.combat.statuses[key]) return 0;
  const found = state.combat.statuses[key].filter((s) => s.name === statusName);
  return found.reduce((sum, s) => sum + s.amount, 0);
}

// FUNCTION: absorbWithShields
// Burns through any shield statuses on the target before damage
// reaches health. Returns what gets through.
function absorbWithShields(state, key, dmg, log, t) {
  const list = (state.combat.statuses || {})[key];
  if (!list || dmg <= 0) return dmg;
  let remaining = dmg;
  list.forEach((s) => {
    if (s.name !== "shield" || s.amount <= 0 || remaining <= 0) return;
    const take = Math.min(s.amount, remaining);
    s.amount -= take;
    remaining -= take;
    log.push(`  ${take} of it stops against the cover.`);
  });
  state.combat.statuses[key] = list.filter((s) => !(s.name === "shield" && s.amount <= 0));
  return remaining;
}

function applyStatus(state, key, statusName, amount, duration, targetResolve) {
  if (!state.combat.statuses[key]) state.combat.statuses[key] = [];
  // Surefooted gear: a chance to shrug off being knocked out of
  // the turn order (v116; the effect existed but did nothing).
  if (statusName === "sluggish" && key.indexOf("ally:") === 0) {
    const resist = getArmourEffect(state, key.slice(5), "sluggishResist");
    if (resist > 0 && Math.random() < resist) return;
  }
  // Resolve shortens how long a NEGATIVE status sticks — every 4
  // points of willpower trims a turn, floor of 1 so nothing cures
  // itself instantly.
  let actualDuration = duration;
  if (amount < 0 && targetResolve) {
    actualDuration = Math.max(1, duration - Math.floor(targetResolve / 4));
  }
  state.combat.statuses[key].push({ name: statusName, amount: amount, turns: actualDuration });
}

function tickStatuses(state) {
  Object.keys(state.combat.statuses).forEach((key) => {
    state.combat.statuses[key].forEach((s) => { s.turns -= 1; });
    state.combat.statuses[key] = state.combat.statuses[key].filter((s) => s.turns > 0);
  });
}

// ---------- ENEMY INTENT & TELEGRAPHING ----------

// FUNCTION: rollEnemyIntents
// Enemies commit to an action BEFORE you give orders. That's
// what makes the round a genuine decision rather than a guess —
// the Into the Breach / Slay the Spire model.
// FUNCTION: getActiveSkillPool
// Which skills a monster is choosing from right now. A `phases`
// entry whose `belowHealth` threshold has been crossed replaces
// the default list — so a wounded creature fights differently
// rather than simply dying slower.
function getActiveSkillPool(state, enemy) {
  const template = monsters[enemy.monsterId];
  const fraction = enemy.hp / enemy.health;

  const phase = (template.phases || [])
    .filter((p) => fraction <= p.belowHealth)
    .sort((a, b) => a.belowHealth - b.belowHealth)[0];

  if (phase) {
    // Announce the shift once, the first time it happens.
    if (!enemy.announcedPhases) enemy.announcedPhases = [];
    if (phase.announce && enemy.announcedPhases.indexOf(phase.belowHealth) === -1) {
      enemy.announcedPhases.push(phase.belowHealth);
      enemy.pendingAnnounce = phase.announce;
    }
    return phase.skills;
  }
  return template.skills;
}

function rollEnemyIntents(state) {
  state.combat.enemies.forEach((enemy) => {
    enemy.revealed = false; // a new intent is a new secret
    if (enemy.hp <= 0) { enemy.intent = null; return; }

    // Provisional target first, since a behaviour rule may want
    // to ask about it before deciding whether to override it.
    const provisional = state.combat.allies.filter((a) => a.hp > 0)[0];

    // BEHAVIOUR RULES take precedence over both phases and the
    // plain skill list. See systems/behaviour.js.
    const behaviour = evaluateBehaviour(state, enemy, provisional);
    const options = behaviour
      ? behaviour.skills
      : (getActiveSkillPool(state, enemy) || ["bite"]);
    const skillId = options[Math.floor(Math.random() * options.length)];

    if (behaviour && behaviour.say) enemy.pendingAnnounce = behaviour.say;

    const living = state.combat.allies.filter((a) => a.hp > 0);
    if (living.length === 0) { enemy.intent = null; return; }

    // Enemies favour whoever is already hurt — predictable enough
    // to plan around, which is the point of telegraphing.
    //
    // WEIGHTED, not sorted. A plain sort put everyone at equal
    // health in party order and then always picked index 0, so
    // the first companion was attacked every single time until
    // somebody got hurt.
    // A rule with a targeting preference overrides the usual
    // wounded-weighting entirely.
    if (behaviour && behaviour.targeting && behaviour.targeting !== "usual") {
      const chosen = pickBehaviourTarget(state, behaviour.targeting, provisional);
      if (chosen) {
        enemy.intent = { skillId: skillId, targetNpcId: chosen.npcId };
        return;
      }
    }

    const weights = living.map((a) => {
      const hurt = 1 - (a.hp / a.health);
      return 1 + hurt * 3; // a badly wounded ally is ~4x as likely
    });
    const total = weights.reduce((s, w) => s + w, 0);
    let roll = Math.random() * total;
    let target = living[living.length - 1];
    for (let i = 0; i < living.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { target = living[i]; break; }
    }

    enemy.intent = { skillId: skillId, targetNpcId: target.npcId };
  });
}

// FUNCTION: describeIntent
// How much you can see depends on your readIntent level — a
// learnable skill rather than something you start with. The
// Listener's Observe / Read the Field can also reveal it outright.
function describeIntent(state, enemy) {
  if (!enemy.intent) return "";
  const skill = skills[enemy.intent.skillId];
  const targetName = enemy.intent.targetNpcId
    ? state.combat.allies.find((a) => a.npcId === enemy.intent.targetNpcId).name
    : "someone";

  // Revealed if: a Listener is observing, this enemy was studied,
  // everything was read, or the commander can read intent anyway.
  const level = (state.combat.intentRevealed || enemy.revealed
    || (typeof partyCanSeeIntents === "function" && partyCanSeeIntents(state)))
    ? 2 : state.commander.readIntent;

  if (level >= 2) {
    // Full read: exact action and target.
    return `${enemy.name} ${skill.telegraph.replace("{target}", targetName)}.`;
  }
  if (level >= 1) {
    // Partial: you know the shape, not the mark.
    return `${enemy.name} ${skill.telegraph.replace("{target}", "someone")}.`;
  }
  // Untrained: only the vaguest sense.
  return `${enemy.name} shifts, readying something.`;
}

// ---------- ORDERS ----------

// FUNCTION: issueOrder
// Spends a command point. Costs cohesion if it overrides what
// they'd have done on instinct — which is the round-by-round
// tradeoff at the heart of the system.
// FUNCTION: issueOrder
// STEP 1 OF THE COMBAT REDESIGN: allies no longer act on their
// own, so ordering one is not a limited resource and costs
// nothing. Command points, order potency and override cost are
// gone — all three existed only to manage autonomy.
//
// Cohesion is left in place but has no sink until Links arrive.
function issueOrder(state, npcId, skillId, targetKeyString) {
  state.combat.orders[npcId] = { skillId: skillId, targetKey: targetKeyString };
  state.combat.standingOrders[npcId] = skillId;

  // INTERCEPT registers its guard the moment it's ordered, not
  // when it resolves. Otherwise a slow interceptor would be
  // useless — the blow would land before they stepped in — and
  // "protect this person" would silently depend on initiative,
  // which is the sort of hidden rule that makes a system feel
  // arbitrary rather than tactical.
  if (skills[skillId] && (skills[skillId].effects || []).some((e) => e.kind === "intercept")) {
    const guardTarget = resolveTargetKey(state, targetKeyString);
    if (guardTarget && guardTarget.npcId) {
      if (!state.combat.guards) state.combat.guards = {};
      state.combat.guards[guardTarget.npcId] = npcId;
    }
  }

  return true;
}

// FUNCTION: issueItemOrder
// Directing someone to use a consumable. Costs a command point
// like any other order, and lands harder than them grabbing for
// it themselves.
function issueItemOrder(state, npcId, itemId, targetKey) {
  state.combat.orders[npcId] = { itemId: itemId, targetKey: targetKey };
  return true;
}

// FUNCTION: redirectTarget
// If an ally is being guarded, the blow lands on the guard
// instead. Returns whoever actually gets hit.
function redirectTarget(state, intendedTarget) {
  if (!intendedTarget.npcId || !state.combat.guards) return intendedTarget;
  const guardId = state.combat.guards[intendedTarget.npcId];
  if (!guardId) return intendedTarget;

  const guard = state.combat.allies.find((a) => a.npcId === guardId && a.hp > 0);
  return guard || intendedTarget;
}

// FUNCTION: getGuardedBy
// Who, if anyone, is covering this ally — for the combat screen.
function getGuardedBy(state, npcId) {
  if (!state.combat.guards) return null;
  const guardId = state.combat.guards[npcId];
  return guardId || null;
}

// FUNCTION: clearOrder
// Cancels an order and hands the command point back, so an ally
// who already has orders can be re-tapped to change them rather
// than being locked in for the round.
function clearOrder(state, npcId) {
  if (!state.combat.orders[npcId]) return false;
  delete state.combat.orders[npcId];

  // Drop any guard this order had put in place.
  Object.keys(state.combat.guards || {}).forEach((guardedId) => {
    if (state.combat.guards[guardedId] === npcId) delete state.combat.guards[guardedId];
  });
  return true;
}

// FUNCTION: buildContext
// The bundle of information the AI scorer needs. Rebuilt each
// time so it always reflects current HP and commitments.
function buildContext(state) {
  return {
    allies: state.combat.allies,
    enemies: state.combat.enemies,
    standingOrders: state.combat.standingOrders,
    committed: Object.keys(state.combat.orders).map((npcId) => ({
      npcId: npcId,
      targetKey: state.combat.orders[npcId].targetKey
    }))
  };
}

// ---------- INITIATIVE ----------
// Turn order is a single list covering BOTH sides, sorted by
// dexterity — so it's visible up front who moves when, rather than
// "allies always go first" being an invisible assumption.
//
// `sluggish` is the exception that makes the order matter: a
// slowed combatant drops below everyone, acting after the
// enemies, until it's cured or wears off.

// FUNCTION: getEffectiveSpeed
function getEffectiveSpeed(state, combatant) {
  const key = combatant.npcId ? "ally:" + combatant.npcId : "enemy:" + combatant.index;
  // A large negative number rather than 0, so a slowed fast
  // character still lands behind a slow un-slowed one.
  if (getStatusValue(state, key, "sluggish") !== 0) return -100 + combatant.dexterity;
  return combatant.dexterity + getStatusValue(state, key, "dexterity");
}

// ---------- RESOLUTION ----------

// FUNCTION: resolveRound
// Runs the whole round and returns the log. Allies act in dexterity
// order; ordered actions get the potency bonus, undirected ones
// come from the AI.
// FUNCTION: resolveRound
// Resolves everything, then hands the log to a PLAYBACK screen
// rather than dumping it. `state.playback` drives that.
// FUNCTION: runTurn
// ONE combatant's turn, from a getTurnOrder entry. Shared by the
// per-turn driver (advanceCombat) and the legacy whole-round
// resolver (resolveRound). NOTE: entries are WRAPPERS; the
// combatant is `entry.ref`.
function runTurn(state, entry, log) {
    const actor = entry.ref;

    if (actor.hp <= 0) return; // died earlier this round
    if (state.combat.enemies.every((e) => e.hp <= 0)) return;
    if (state.combat.allies.every((a) => a.hp <= 0)) return;

    if (entry.side === "ally") {
      // ---- LINKS COME FIRST ----
      // This used to sit AFTER the "no order, so brace" check.
      // Link participants cannot be given orders (their turn is
      // committed), so in real play they braced and returned
      // before the Link was ever reached — it never fired. The
      // original test hid this by giving participants orders.
      //
      // Everyone in a Link spends their turn. `linkSpent` is kept
      // separately because the plan is cleared the moment it
      // resolves; without it, anyone whose slot came AFTER the
      // firing slot got a free second action.
      if ((state.combat.linkSpent || []).indexOf(actor.npcId) !== -1) return;

      const plan = state.combat.pendingLink;
      if (plan && plan.ids.indexOf(actor.npcId) !== -1) {
        if (plan.firingOn === actor.npcId) {
          state.combat.linkSpent = plan.ids.slice();
          log.push(...resolveLink(state));
        }
        // Either it just fired, or they are still waiting for it.
        return;
      }

      const given = state.combat.orders[actor.npcId];

      // An INSTANT skill already happened when it was ordered.
      if (given && given.instant) {
        if (given.locked) { log.push(`${actor.name} is still fixed on what they were watching.`); }
        return;
      }

      // NO ORDER = THEY WAIT.
      // Step 1 of the redesign: allies no longer act on their
      // own. An unordered ally braces rather than improvising,
      // so a forgotten order costs you a turn instead of
      // producing a surprise.
      if (!given || given.hold) {
        applyStatus(state, "ally:" + actor.npcId, "defense", 3, 1);
        log.push(given ? `${actor.name} braces.` : `${actor.name} holds position, waiting for a word.`);
        return;
      }

      // An order can be "use this item" rather than a skill.
      if (given.itemId) {
        const itemTarget = resolveTargetKey(state, given.targetKey);
        const used = consumeFromBackpack(state, given.itemId, itemTarget || actor, true, actor.npcId);
        if (used) log.push(...used);

        // FREE ITEM USE. If this character can use an item
        // without spending their turn, they still get to act —
        // which is the whole reason the quartermaster exists.
        if (getFreeItemUses(state, actor.npcId) > 0 && given.alsoSkillId) {
          recordFreeItemUse(state, actor.npcId);
          log.push(`  ${actor.name} does it one-handed and keeps moving.`);
          const t2 = resolveTargetKey(state, given.alsoTargetKey);
          log.push(...performSkill(state, actor, given.alsoSkillId, t2, true, null));
        }
        return;
      }

      const skillId = given.skillId;
      let target = resolveTargetKey(state, given.targetKey);

      // The ordered target may have died earlier this round.
      if (target && target.hp !== undefined && target.hp <= 0) {
        const pool = skills[skillId].target === "ally"
          ? state.combat.allies.filter((a) => a.hp > 0)
          : state.combat.enemies.filter((e) => e.hp > 0);
        target = pool[0];
      }
      if (!target && skills[skillId].target !== "self"
          && skills[skillId].target !== "allEnemies"
          && skills[skillId].target !== "allAllies") return;

      // BOND CHAIN: kept from before — a pair who have fought
      // together act better in sequence.
      const chain = getChainBonus(state, actor.npcId);
      if (chain) {
        log.push(`${actor.name} moves with ${chain.partnerName} — they've done this before.`);
      }

      // A LINK fires on its chosen participant's slot, INSTEAD
      // of that person's own action — everybody in it is
      // committing their turn.


      const blocked = getSkillBlockReason(actor, skills[skillId]);
      if (blocked) {
        applyStatus(state, "ally:" + actor.npcId, "defense", 3, 1);
        log.push(`${actor.name} can't manage ${skills[skillId].name} — ${blocked.toLowerCase()} Braces instead.`);
        return;
      }

      log.push(...performSkill(state, actor, skillId, target, true, chain));
      state.combat.lastOrderedActor = actor.npcId;

      // BONUS ACTIONS: anyone bonded to this actor may act now.
      log.push(...rollBonusActions(state, actor.npcId));

    } else {
      // --- An enemy, acting on the intent it telegraphed ---
      if (!actor.intent) return;

      // TAUNT. A miner ringing the rock is the loudest thing in
      // the cave, so anything choosing a target turns to him.
      const taunter = state.combat.allies.find((a) => a.hp > 0 && a.npcId
        && (state.combat.taunting || {})[a.npcId] >= state.combat.round);
      if (taunter) actor.intent.targetNpcId = taunter.npcId;

      const intended = state.combat.allies.find((a) => a.npcId === actor.intent.targetNpcId);
      let actual = (intended && intended.hp > 0)
        ? intended
        : state.combat.allies.filter((a) => a.hp > 0)
            .slice().sort((a, b) => (a.hp / a.health) - (b.hp / b.health))[0];

      if (!actual) return;

      // Someone may have stepped in front.
      const redirected = redirectTarget(state, actual);
      if (redirected !== actual) {
        log.push(`${redirected.name} takes it instead.`);
        actual = redirected;
      }
      log.push(...performSkill(state, actor, actor.intent.skillId, actual, false));

      // ---- REACTIONS TO BEING ATTACKED ----
      // NOTE: these hooks were first written against an anchor
      // with an extra argument that never matched, so the
      // replacement silently did nothing and the listener's
      // reactions only "worked" when called directly in tests.
      // Anchors here are now verified to match exactly once.

      // STANDING REACTIONS. The listener spends her action
      // buying the right to act HERE, on somebody else's turn.
      log.push(...fireReactions(state, actor, actual));

      // GRIT FROM PUNISHMENT. The miner builds his resource by
      // being hit, which is why taunting and his gimmick are one
      // mechanic rather than two.
      if (actual && actual.npcId && actual.resourceId === "grit") {
        const cls = classes[npcs[actual.npcId].classId];
        if (cls && cls.resource && cls.resource.fromDamage) {
          const g0 = actual.resources.grit || 0;
          actual.resources.grit = Math.min(actual.resourceMax, g0 + 2);
          if (actual.resources.grit !== g0) {
            log.push(`  ${actual.name}: grit ${g0} -> ${actual.resources.grit} (took the hit)`);
          }
        }
      }

      // A LINK participant counts the hits they soak while
      // waiting — the miner's Link grows with every one.
      const pend = state.combat.pendingLink;
      if (pend && actual && pend.ids.indexOf(actual.npcId) !== -1) {
        pend.hitsTaken = pend.hitsTaken || {};
        pend.hitsTaken[actual.npcId] = (pend.hitsTaken[actual.npcId] || 0) + 1;
      }
    }
}

// FUNCTION: runTurnAndTick
function runTurnAndTick(state, entry, log) {
  runTurn(state, entry, log);
  // END OF THE HOST'S TURN — plants on this combatant act.
  if (entry.ref.hp > 0) log.push(...tickPlantsOnHost(state, targetKey(entry.ref)));
  // Anything whose host went down this turn withers now.
  log.push(...sweepPlants(state));
}

// FUNCTION: endCycle
// Everything that happens once per full pass through the order.
function endCycle(state, log) {
  // --- Rare quarry may bolt ---
  // Checked after everyone has acted, so you always get your
  // round in. This is what makes rare monsters a race: every
  // round you spend setting up is a round it might vanish.
  state.combat.enemies.filter((e) => e.hp > 0 && monsters[e.monsterId].isRare).forEach((enemy) => {
    if (Math.random() < monsters[enemy.monsterId].fleeChancePerRound) {
      log.push(monsters[enemy.monsterId].fleeText);
      enemy.hp = 0;
      enemy.fled = true;
    }
  });

  // Any creature that just changed behaviour says so.
  state.combat.enemies.forEach((e) => {
    if (e.pendingAnnounce) { log.push(e.pendingAnnounce); e.pendingAnnounce = null; }
  });

  log.push(...tickConditions(state));
  tickStatuses(state);
  state.combat.orders = {};
  state.combat.guards = {};   // interception lasts one round only
  state.combat.usedCommanderThisRound = false;
  state.combat.lastOrderedActor = null; // bond chains are per-round
  state.combat.round += 1;
  // Bonus actions are once per person per round.
  state.combat.bonusFired = {};
  state.combat.linkSpent = [];
  state.combat.instantLog = [];
  // NOTE: push to the LOCAL `log`, not state.combat.log — that is
  // replaced by `log` a few lines down, which silently discarded
  // the echo, heat-decay and upkeep lines. The effects happened;
  // the player was never told.
  // Echoed Link effects land again at the top of the round.
  log.push(...resolveEchoes(state));
  // Heat bleeds away, so the sweet spot is MAINTAINED rather
  // than parked in.
  log.push(...tickHeatDecay(state));
  // Standing watch costs insight every round it is held.
  log.push(...payObservationUpkeep(state));
  state.combat.intentRevealed = false;
  rollEnemyIntents(state);
}

// FUNCTION: resolveRound  (LEGACY — whole round at once)
// Kept for headless tests and for anything that still calls it.
// The game itself uses advanceCombat below.
function resolveRound(state) {
  const log = [];
  state.combat.hitLastRound = [];
  const order = getTurnOrder(state);
  order.forEach((entry) => runTurnAndTick(state, entry, log));
  endCycle(state, log);
  state.combat.log = log;
  state.combat.fullLog = (state.combat.fullLog || []).concat(log);
  checkCombatEnd(state, log);
  state.playback = { lines: log.slice(), index: 0, returnMode: state.mode === "combatresult" ? "combatresult" : "combat" };
  return log;
}

// ===========================================================
// PER-TURN ORDERING (Persona-style)
// ===========================================================
// You order each person WHEN THEIR SLOT COMES UP, not everyone
// at the top of the round. The driver walks the order; enemies
// and anyone already committed act at once; it stops at the
// first standing ally who needs a decision and sets
// `state.combat.awaiting`. The UI gives that one person an order
// (or Hold, or a Link), then calls advanceCombat again.
//
// A cycle is one pass through the order. Cycle-end ticks (heat
// decay, upkeep, echoes, new intents) run in endCycle, exactly
// as the round-end did.
//
// `state.combat.recent` holds everything that happened since
// the last decision, which is what the board shows.
// ===========================================================

function needsDecision(state, entry) {
  if (entry.side !== "ally") return false;
  const id = entry.ref.npcId;
  if (entry.ref.hp <= 0) return false;
  if ((state.combat.linkSpent || []).indexOf(id) !== -1) return false;
  const plan = state.combat.pendingLink;
  if (plan && plan.ids.indexOf(id) !== -1) return false;
  return !state.combat.orders[id];
}

function beginCycle(state) {
  state.combat.hitLastRound = [];
  state.combat.cycle = { order: getTurnOrder(state), index: 0 };
}

// FUNCTION: advanceCombat
// Runs until a decision is needed or the fight ends.
function advanceCombat(state) {
  const c = state.combat;
  if (!c) return;
  c.recent = c.recent || [];
  if (!c.cycle) beginCycle(state);
  let guard = 0;
  while (c && guard++ < 200) {
    const cyc = c.cycle;
    if (cyc.index >= cyc.order.length) {
      const log = [];
      endCycle(state, log);
      c.recent.push(...log);
      c.fullLog = (c.fullLog || []).concat(log);
      checkCombatEnd(state, log);
      if (!state.combat) return;              // ended on the tick
      beginCycle(state);
      continue;
    }
    const entry = cyc.order[cyc.index];
    // Someone standing at the start of the cycle may be down now.
    if (entry.ref.hp <= 0) { cyc.index += 1; continue; }
    if (needsDecision(state, entry)) { c.awaiting = entry.ref.npcId; c.log = c.recent.slice(); return; }
    const log = [];
    runTurnAndTick(state, entry, log);
    cyc.index += 1;
    c.recent.push(...log);
    c.fullLog = (c.fullLog || []).concat(log);
    c.log = c.recent.slice();
    checkCombatEnd(state, log);
    if (!state.combat) return;
    // A decision consumed: clear awaiting so the board re-derives it.
    c.awaiting = null;
  }
}

// FUNCTION: holdTurn
// The explicit "do nothing": brace. Distinct from "no order"
// so the driver knows the decision was made.
function hasActedThisCycle(state, npcId) {
  const cyc = state.combat && state.combat.cycle;
  if (!cyc) return false;
  const i = cyc.order.findIndex((e) => e.side === "ally" && e.ref.npcId === npcId);
  return i !== -1 && i < cyc.index;
}

function holdTurn(state, npcId) {
  state.combat.orders[npcId] = { hold: true };
}

// FUNCTION: performSkill
// Applies one action. Handles damage, healing, buffs, resources
// and cohesion — for allies and enemies alike, since both use
// the same skill structure.
// FUNCTION: getChainBonus
// Whether this ally is following up on the last ordered ally,
// and how strongly. Requires a real bond — strangers acting in
// sequence is just a sequence.
const CHAIN_BOND_THRESHOLD = 12;

function getChainBonus(state, npcId) {
  const previous = state.combat.lastOrderedActor;
  if (!previous || previous === npcId) return null;

  const bond = getBond(state, previous, npcId);
  if (bond < CHAIN_BOND_THRESHOLD) return null;

  // Scales with the bond, capped so a devoted pair is strong but
  // not dominant.
  const multiplier = 1 + Math.min(0.35, (bond - CHAIN_BOND_THRESHOLD) * 0.015 + 0.1);
  return {
    partner: previous,
    partnerName: npcs[previous].firstName || npcs[previous].name,
    multiplier: multiplier
  };
}

// FUNCTION: applyFiredUpBonus
// A skill's `firedUp` block only lands when the actor is in the
// sweet spot. This is what makes holding the band worth the
// maintenance rather than merely being a bigger number.
function applyFiredUpBonus(state, actor, skill, target, bandAtCast) {
  const log = [];
  // Uses the band AT CAST TIME, not after the cost was paid.
  if (!skill.firedUp || bandAtCast !== "firedUp") return log;
  const bonus = skill.firedUp;
  const key = target && target.npcId ? "ally:" + target.npcId
    : target ? "enemy:" + target.index : null;
  if (!key) return log;

  if (bonus.kind === "elementGuard" || bonus.kind === "both") {
    applyStatus(state, key, "resist:" + bonus.resist, 1, bonus.duration || 3);
    applyStatus(state, key, "weak:" + bonus.weak, 1, bonus.duration || 3);
    log.push(`  ${target.name} turns ${humanize(bonus.resist).toLowerCase()} aside — but will feel ${humanize(bonus.weak).toLowerCase()} the worse.`);
  }
  if (bonus.kind === "weaponElement" || bonus.kind === "both") {
    applyStatus(state, key, "weapon:" + bonus.element, 1, bonus.duration || 3);
    log.push(`  ${target.name}'s weapon carries fire now.`);
  }
  if (bonus.kind === "stunInstead" && Math.random() < (bonus.chance || 0.4)) {
    applyStatus(state, key, "stunned", 1, 1);
    log.push(`  ${target.name} is stunned by it.`);
  }
  return log;
}

function performSkill(state, actor, skillId, target, wasOrdered, chain) {
  const skill = skills[skillId];
  const log = [];
  const actorKey = actor.npcId ? "ally:" + actor.npcId : "enemy:" + actor.index;

  // BAND IS CAPTURED BEFORE COSTS ARE PAID.
  // Otherwise spending 3 heat on a skill drops you out of the
  // band you were in WHEN YOU ACTED, so a Fired Up smith paid
  // for the bonus and then didn't get it.
  // Snapshot every pool so the log can say what changed and why.
  const poolsBefore = snapshotPools(state, actor);

  const bandAtCast = (actor.resourceId === "heat") ? getHeatBand(actor) : null;
  const heatMultAtCast = (actor.resourceId === "heat") ? heatDamageBonus(actor) : 1;
  const buffScaleAtCast = (actor.resourceId === "heat") ? heatBuffScale(actor) : 1;

  // --- Pay costs (several resources at once is allowed) ---
  // A cost in a currency this actor doesn't have is simply not
  // paid — it never falls through to a different resource.
  (skill.costs || []).forEach((cost) => {
    // ENERGY lives on the character, not the combatant, so the
    // old canHoldResource check skipped it and every Energy cost
    // in the game was free. It also never fed the spent-this-
    // expedition tally the Link curve reads.
    if (cost.resource === "energy") {
      if (actor.npcId) spendEnergy(state, actor.npcId, cost.amount);
    } else if (canHoldResource(actor, cost.resource)) {
      actor.resources[cost.resource] = Math.max(0, actor.resources[cost.resource] - cost.amount);
    }
  });

  // --- Generate resources (also several at once) ---
  (skill.generates || []).forEach((gen) => {
    if (canHoldResource(actor, gen.resource)) {
      const genCap = (actor.resourceMaxes && actor.resourceMaxes[gen.resource])
        || actor.resourceMax;
      actor.resources[gen.resource] = Math.min(genCap,
        actor.resources[gen.resource] + gen.amount);
    }
  });

  // Everything is ordered now, so there is nothing for an order
  // to be more potent THAN.
  let potency = 1;
  if (chain) potency *= chain.multiplier;

  // --- Resolve the target list ---
  // `allEnemies` and `allAllies` fan out; everything else is one.
  // Targeting is RELATIVE TO THE ACTOR. "allAllies" means the
  // caster's own side, so an enemy using a party-heal helps the
  // OTHER MONSTERS, not your party. Previously these were hard-
  // wired to the player's lists, which meant a monster casting a
  // group buff would have buffed the people fighting it.
  const actorIsAlly = actor.npcId !== undefined;
  const ownSide = actorIsAlly ? state.combat.allies : state.combat.enemies;
  const otherSide = actorIsAlly ? state.combat.enemies : state.combat.allies;

  let targets;
  if (skill.target === "allEnemies") targets = otherSide.filter((c) => c.hp > 0);
  else if (skill.target === "allAllies") targets = ownSide.filter((c) => c.hp > 0);
  else if (skill.target === "self") targets = [actor];
  else targets = target ? [target] : [];

  if (targets.length === 0) return log;

  log.push(formatSkillLine(skill, actor, targets[0]));

  // --- Apply every effect, in order ---
  // A skill is a LIST of effects, so one ability can deal damage,
  // heal from it, and apply a debuff. `damageDealt` accumulates
  // so later effects (lifesteal) can read what earlier ones did.
  let damageDealt = 0;

  targets.forEach((t) => {
    const targetKey = t.npcId ? "ally:" + t.npcId : "enemy:" + t.index;

    (skill.effects || []).forEach((effect) => {
      if (effect.kind === "damage") {
        // HEAT RAISES EVERYTHING HE SWINGS. Applied to the raw
        // scaled figure, before defense is subtracted.
        const raw = scaledAmount(state, actor, effect) * potency * heatMultAtCast;
        const precision = (actor.accuracy || 0) / 20;
        let dmg = Math.round(raw) - (t.defense + getStatusValue(state, targetKey, "defense"));
        dmg = Math.max(1, dmg + Math.round(Math.random() * 3 - 1 + precision));

        // --- ELEMENTS ---
        // Effectiveness chart first, then armour resistance,
        // then any reaction the hit sets off.
        // Skill element wins; otherwise the weapon carries it.
        const element = effect.element || getAttackElement(state, actor, skill);
        if (element !== "none") {
          const eff = getEffectiveness(element, getDefendElement(state, t));
          dmg = Math.round(dmg * eff.mult);
          if (eff.note) log.push(`  ${eff.note}`);

          if (t.npcId) {
            dmg = Math.max(1, dmg - getElementResistance(state, t.npcId, element));
          }
        }

        // Armour skills worn by the TARGET soften the blow.
        if (t.npcId) {
          dmg -= getArmourEffect(state, t.npcId, "flatDamageReduction");
          // Shock-Absorbing: the first hit this person takes each fight.
          state.combat.hitTaken = state.combat.hitTaken || {};
          if (!state.combat.hitTaken[t.npcId]) {
            state.combat.hitTaken[t.npcId] = true;
            dmg -= getArmourEffect(state, t.npcId, "firstHitReduction");
          }
          if (t.hp / t.health <= 0.25) dmg -= getArmourEffect(state, t.npcId, "desperateDefense");
          dmg = Math.max(1, dmg);
        }

        // A reaction can multiply this hit AND chain to others.
        let reactionResult = null;
        if (element !== "none") {
          const reaction = findReaction(state, element, targetKey);
          if (reaction) {
            dmg = Math.round(dmg * reaction.damageScaling);
            reactionResult = reaction;
          }
        }

        // SHIELDS ABSORB FIRST. Shields were being applied as a
        // status and nothing ever read them back, so the smith's
        // Something to Hide Behind absorbed nothing.
        dmg = absorbWithShields(state, targetKey, dmg, log, t);

        // FIRE BURNS GARDENS. A plant on the host may be destroyed
        // outright by an ember hit, and a burned plant never withers.
        if (element === "ember") log.push(...checkFireOnHost(state, targetKey));

        t.hp = Math.max(0, t.hp - dmg);
        damageDealt += dmg;
        // Floating number over the target on the next screen (v116).
        state.combat.floats = state.combat.floats || [];
        state.combat.floats.push({ key: targetKey, text: "-" + dmg, kind: reactionResult ? "reaction" : "damage" });
        if (!state.combat.hitLastRound) state.combat.hitLastRound = [];
        if (state.combat.hitLastRound.indexOf(targetKey) === -1) state.combat.hitLastRound.push(targetKey);
        log.push(`  ${t.name} takes ${dmg}.`);
        if (t.hp <= 0) log.push(`  ${t.name} falls.`);

        // REACTIONS. The event is already in the log; these are
        // attitude. One line per person per round at most.
        if (typeof combatBark === "function") {
          const tMax = t.health || t.maxHp || 0;
          if (actor.npcId && !t.npcId) {
            combatBark(state, log, actor.npcId, t.hp <= 0 ? "enemyFalls" : (tMax && dmg >= tMax * 0.3 ? "bigHit" : "ownHit"));
            const others = state.combat.allies.filter((a) => a.npcId !== actor.npcId && a.hp > 0);
            if (others.length && !(t.hp <= 0)) combatBark(state, log, others[Math.floor(Math.random() * others.length)].npcId, "allyHit");
          }
          if (t.npcId && t.hp <= 0) {
            combatBark(state, log, t.npcId, "selfDowned");
            state.combat.allies.filter((a) => a.npcId !== t.npcId && a.hp > 0)
              .forEach((a) => combatBark(state, log, a.npcId, "allyDowned", undefined,
                { ally: (npcs[t.npcId] && (npcs[t.npcId].firstName || npcs[t.npcId].name)) || "they" }));
          }
        }

        if (reactionResult) {
          log.push(...triggerReaction(state, reactionResult, actor, t, dmg).log);
        } else if (element !== "none") {
          // No reaction — the element leaves its own condition
          // behind instead, setting up a later one.
          const leaves = Object.keys(elementConditions)
            .find((cid) => elementConditions[cid].from === element);
          if (leaves && applyCondition(state, targetKey, leaves)) {
            log.push(`  ${t.name} is ${elementConditions[leaves].name.toLowerCase()}.`);
          }
        }

      } else if (effect.kind === "heal") {
        const amount = Math.round(scaledAmount(state, actor, effect) * potency);
        const cap = t.health;
        t.hp = Math.min(cap, t.hp + amount);
        if (t.npcId) setNpcHp(state, t.npcId, t.hp);
        state.combat.floats = state.combat.floats || [];
        state.combat.floats.push({ key: targetKey, text: "+" + amount, kind: "heal" });
        log.push(`  ${t.name} recovers ${amount}.`);

      } else if (effect.kind === "drain") {
        // Converts a SHARE of the damage this skill just dealt
        // into something for the actor. `fraction` is that share
        // — 0.4 means 40% of damage dealt comes back. `into`
        // says what it becomes: health, or any class resource.
        const share = Math.max(1, Math.round(damageDealt * (effect.fraction || 0.3)));
        const into = effect.into || "health";

        if (into === "health") {
          actor.hp = Math.min(actor.health, actor.hp + share);
          if (actor.npcId) setNpcHp(state, actor.npcId, actor.hp);
          log.push(`  ${actor.name} draws ${share} back from the wound.`);
        } else if (canHoldResource(actor, into)) {
          const drainCap = (actor.resourceMaxes && actor.resourceMaxes[into])
            || actor.resourceMax;
          actor.resources[into] = Math.min(drainCap, actor.resources[into] + share);
          log.push(`  ${actor.name} draws ${share} ${into} from it.`);
        } else {
          // The actor has no such resource — a wolf draining
          // heat, or a Blacksmith draining supply. The rest of
          // the skill still resolves; this ONE effect does
          // nothing, and never silently substitutes another
          // resource. Said out loud so it isn't a mystery.
          log.push(`  Nothing in ${actor.name} can hold it.`);
        }

      } else if (effect.kind === "burn") {
        // The reverse: strips a resource from the TARGET.
        const amount = effect.amount || 2;
        const from = effect.from || "health";
        if (from === "health") {
          t.hp = Math.max(0, t.hp - amount);
          log.push(`  ${t.name} loses ${amount} health.`);
        } else if (canHoldResource(t, from)) {
          t.resources[from] = Math.max(0, t.resources[from] - amount);
          log.push(`  ${t.name} loses ${amount} ${from}.`);
        } else {
          log.push(`  ${t.name} has no ${from} to lose.`);
        }

      } else if (effect.kind === "buff") {
        // HEAT SCALES BUFFS. A blacksmith's work is as good as
        // his fire — and collapses to half when he boils over.
        const amount = Math.max(1, Math.round(effect.amount * buffScaleAtCast));
        applyStatus(state, targetKey, effect.stat, amount, effect.duration || 2);
        log.push(`  ${t.name}'s ${humanize(effect.stat).toLowerCase()} rises${
          buffScaleAtCast > 1.25 ? " sharply" : buffScaleAtCast < 0.9 ? ", barely" : ""}.`);

      } else if (effect.kind === "shield") {
        // Absorbs a flat amount until the caster's next turn.
        const size = Math.round((actor[effect.scalesFrom || "health"] || 10)
          * (effect.scaling || 0.25));
        applyStatus(state, targetKey, "shield", size, 1);
        log.push(`  ${t.name} has something between them and it. (${size})`);

      } else if (effect.kind === "pushBack") {
        if (Math.random() < (effect.chance || 0.3)) {
          applyStatus(state, targetKey, "sluggish", 1, 1);
          log.push(`  ${t.name} is knocked out of step.`);
        }

      } else if (effect.kind === "dumpHeat") {
        // The way OUT of overheating: spend everything at once.
        actor.resources.heat = 0;
        actor.overheated = false;
        log.push(`  ${actor.name} is empty, and cool.`);

      } else if (effect.kind === "ration") {
        // The item was chosen on the order; without one, nothing.
        const itemId = skill.__chosenItem;
        if (!itemId) { log.push(`  Nothing was chosen to share out.`); }
        else {
          const r = rationItem(state, actor, itemId, 0);
          log.push(...(r.log || ["  " + r.reason]));
        }

      } else if (effect.kind === "rummage") {
        // One of a KNOWN handful, on a random ally.
        const pool = state.combat.allies.filter((a) => a.hp > 0);
        const who = pool[Math.floor(Math.random() * pool.length)];
        const finds = [
          () => { const h = 5; who.hp = Math.min(who.health, who.hp + h); return `a crust of something — ${who.name} recovers ${h}.`; },
          () => { applyStatus(state, "ally:" + who.npcId, "defense", 2, 2); return `a strap that fits — ${who.name}'s defense rises.`; },
          () => { applyStatus(state, "ally:" + who.npcId, "accuracy", 2, 2); return `a clean rag — ${who.name} sees better.`; },
          () => { if (who.resourceId && who.resources[who.resourceId] < who.resourceMax) { who.resources[who.resourceId] += 2; return `something ${who.name} had forgotten packing — ${who.resourceName.toLowerCase()} +2.`; } return `lint.`; }
        ];
        log.push(`  ${actor.name} comes up with ${finds[Math.floor(Math.random() * finds.length)]()}`);

      } else if (effect.kind === "requisition") {
        const itemId = skill.__chosenItem;
        const r = itemId ? requisition(state, actor, itemId) : { ok: false, reason: "Nothing was sent for." };
        log.push(...(r.log || ["  " + r.reason]));

      } else if (effect.kind === "plantSeed") {
        log.push(...plantSeed(state, actor, effect.plantId, t));
      } else if (effect.kind === "waterPlant") {
        log.push(...waterPlant(state, actor, t));
      } else if (effect.kind === "fertilizePlant") {
        log.push(...fertilizePlant(state, actor, t));
      } else if (effect.kind === "transplantPlant") {
        log.push(...transplantPlant(state, actor, t));
      } else if (effect.kind === "takeACutting") {
        log.push(...takeACutting(state, actor, t));
      } else if (effect.kind === "germinate") {
        log.push(...germinate(state, actor));
      } else if (effect.kind === "weeding") {
        log.push(...weedTarget(state, actor, t));

      } else if (effect.kind === "taunt") {
        state.combat.taunting = state.combat.taunting || {};
        state.combat.taunting[actor.npcId] = state.combat.round + (effect.duration || 2) - 1;
        log.push(`  Every head in the place turns toward ${actor.name}.`);

      } else if (effect.kind === "declareReaction") {
        declareReaction(state, actor.npcId, effect.reaction, t.npcId);
        log.push(`  ${actor.name} is watching ${t.name} now.`);

      } else if (effect.kind === "toggleObservation") {
        const res = toggleObservation(state, actor.npcId);
        log.push(res.ok
          ? (res.on ? `  ${actor.name} settles into watching.`
                    : `  ${actor.name} lets it go.`)
          : `  ${res.reason}`);

      } else if (effect.kind === "lockNextTurn") {
        state.combat.locked = state.combat.locked || {};
        state.combat.locked[actor.npcId] = state.combat.round + 1;
        log.push(`  ${actor.name} will be no use for anything else this round.`);

      } else if (effect.kind === "cleanse") {
        if (t.conditions) t.conditions = {};
        log.push(`  ${t.name} is clear of it.`);

      } else if (effect.kind === "makeAmends") {
        const others = state.combat.allies.filter((a) =>
          a.npcId && a.npcId !== actor.npcId && a.hp > 0);
        if (others.length >= 2) {
          const r = makeAmends(state, actor, others[0].npcId, others[1].npcId);
          if (r.ok) log.push(...r.log);
        } else {
          log.push(`  There is nobody to mend anything between.`);
        }

      } else if (effect.kind === "randomDebuff") {
        if (Math.random() < (effect.chance || 0.3)) {
          const options = ["defense", "accuracy", "dexterity"];
          const stat = options[Math.floor(Math.random() * options.length)];
          applyStatus(state, targetKey, stat, -3, 2, t.willpower);
          log.push(`  Something sticks. ${t.name}'s ${humanize(stat).toLowerCase()} drops.`);
        }

      } else if (effect.kind === "raiseHeatCap") {
        actor.resourceMax += (effect.amount || 2);
        log.push(`  ${actor.name} can hold more now. (max ${actor.resourceMax})`);

      } else if (effect.kind === "debuff") {
        applyStatus(state, targetKey, effect.stat, -effect.amount, effect.duration || 2, t.willpower);
        // Name the stat. "Weakened" for everything made a
        // defense debuff indistinguishable from a speed one.
        log.push(`  ${t.name}'s ${humanize(effect.stat).toLowerCase()} drops.`);

      } else if (effect.kind === "intercept") {
        // Marks the actor as covering the target. Resolved in
        // redirectTarget below, which every enemy attack passes
        // through — so a telegraphed blow can be answered rather
        // than merely watched.
        if (!state.combat.guards) state.combat.guards = {};
        if (t.npcId) state.combat.guards[t.npcId] = actor.npcId;
        log.push(`  ${actor.name} stands over ${t.name}.`);

      } else if (effect.kind === "revealIntent") {
        // Per-enemy for a single target, everything for a sweep.
        if (skill.target === "allEnemies") state.combat.intentRevealed = true;
        else if (t && !t.npcId) t.revealed = true;
        log.push("  Their intentions become obvious.");
      }
    });
  });

  // FIRED UP bonuses land after the base effects, on each target.
  targets.forEach((t) => log.push(...applyFiredUpBonus(state, actor, skill, t, bandAtCast)));

  // What this skill did to the actor's pools.
  log.push(...describePoolChanges(state, actor, poolsBefore, skill.name));

  return log;
}

// FUNCTION: snapshotPools / describePoolChanges
// The log records every resource change and what caused it —
// "Tom: heat 4 -> 9 (Work the Bellows)".
function snapshotPools(state, actor) {
  const snap = {};
  Object.keys(actor.resources || {}).forEach((r) => { snap[r] = actor.resources[r]; });
  if (actor.npcId) snap.energy = getEnergy(state, actor.npcId);
  return snap;
}
function describePoolChanges(state, actor, before, cause) {
  const out = [];
  Object.keys(before).forEach((r) => {
    const now = (r === "energy")
      ? (actor.npcId ? getEnergy(state, actor.npcId) : before[r])
      : actor.resources[r];
    if (now !== before[r]) {
      out.push(`  ${actor.name}: ${humanize(r).toLowerCase()} ${before[r]} -> ${now} (${cause})`);
    }
  });
  return out;
}

// FUNCTION: canHoldResource
// Whether this combatant has the named resource at all. Monsters
// have none; a companion has exactly one, set by their class. A
// skill referencing the wrong one does nothing rather than
// quietly using whatever the actor happens to carry.
function canHoldResource(combatant, resourceId) {
  return !!(combatant.resources && combatant.resources[resourceId] !== undefined);
}

// FUNCTION: scaledAmount
// Every skill scales off a STAT rather than carrying a flat
// number — `scalesFrom` names the stat, `scaling` multiplies it.
// A 1.1x Strength attack grows as the character does, which a
// flat power value never did.
function scaledAmount(state, actor, effect) {
  const stat = effect.scalesFrom || "strength";
  let base = actor[stat] !== undefined ? actor[stat] : 0;

  // Armour that pays off when things are going badly.
  if (actor.npcId && stat === "strength" && actor.hp / actor.health <= 0.5) {
    base += getArmourEffect(state, actor.npcId, "woundedStrength");
  }

  // Percentage armour effects multiply AFTER flat bonuses, so
  // stacking Focus Up scales with a well-equipped character
  // rather than being a rounding error.
  if (actor.npcId) {
    if (stat === "accuracy") base *= 1 + getArmourEffect(state, actor.npcId, "accuracyPercent");
    if (stat === "strength") base *= 1 + getArmourEffect(state, actor.npcId, "damagePercent");
  }
  const buffed = base + getStatusValue(state,
    actor.npcId ? "ally:" + actor.npcId : "enemy:" + actor.index, stat);
  return buffed * (effect.scaling !== undefined ? effect.scaling : 1);
}

// FUNCTION: estimateDamage
// The damage a skill would do to one target, as { min, max },
// using the same sums as performSkill but WITHOUT anything the
// player can't know yet: elements, resistances, reactions and
// shields are left out (v116, Scott: "excludes crits and
// resistances until that information is known"). Null if the
// skill does no damage.
function estimateDamage(state, actor, skill, target) {
  const dmgEffects = (skill.effects || []).filter((e) => e.kind === "damage");
  if (dmgEffects.length === 0 || !actor) return null;
  const heatMult = (actor.resourceId === "heat" && typeof heatDamageBonus === "function") ? heatDamageBonus(actor) : 1;
  const precision = (actor.accuracy || 0) / 20;
  let min = 0, max = 0;
  dmgEffects.forEach((effect) => {
    const raw = scaledAmount(state, actor, effect) * heatMult;
    let def = 0;
    if (target) {
      const key = target.npcId ? "ally:" + target.npcId : "enemy:" + target.index;
      def = (target.defense || 0) + getStatusValue(state, key, "defense");
    }
    const base = Math.round(raw) - def;
    min += Math.max(1, base + Math.round(-1 + precision));
    max += Math.max(1, base + Math.round(2 + precision - 0.0001));
  });
  return { min: min, max: Math.max(min, max) };
}

// FUNCTION: estimateVsEnemies
// One range across every enemy still standing: the low end
// against the toughest, the high end against the softest.
function estimateVsEnemies(state, actor, skill) {
  if (!state.combat) return null;
  const foes = state.combat.enemies.filter((e) => e.hp > 0);
  if (foes.length === 0) return estimateDamage(state, actor, skill, null);
  let out = null;
  foes.forEach((f) => {
    const r = estimateDamage(state, actor, skill, f);
    if (!r) return;
    out = out ? { min: Math.min(out.min, r.min), max: Math.max(out.max, r.max) } : r;
  });
  return out;
}

function describeRange(r) {
  return r ? (r.min === r.max ? String(r.min) : r.min + "–" + r.max) : "";
}

// FUNCTION: formatSkillLine
function formatSkillLine(skill, actor, target) {
  return (skill.log || "{actor} uses " + skill.name + " on {target}.")
    .replace("{actor}", actor.name)
    .replace("{target}", target ? target.name : "");
}

function formatLog(template, actor, target) {
  return template
    .replace("{actor}", actor.name)
    .replace("{target}", target ? target.name : "the air");
}

// FUNCTION: resolveTargetKey
// Turns the string an order carries back into a live combatant.
function resolveTargetKey(state, key) {
  if (!key || key === "party") return { isParty: true, name: "the party" };
  if (key.indexOf("ally:") === 0) {
    return state.combat.allies.find((a) => a.npcId === key.slice(5));
  }
  return state.combat.enemies.find((e) => e.index === parseInt(key.slice(6), 10));
}

// FUNCTION: handleAllyDown
// An ally at 0 HP is out for the rest of the fight. Costs
// cohesion, and tallies toward the Shaken trait.
function handleAllyDown(state, ally, log) {
  adjustCohesion(state, -15);
  const changes = bumpCounter(state, ally.npcId, "knockouts");
  changes.earned.forEach((traitId) => {
    log.push(`Something in ${ally.name} shifts. They are becoming ${traits[traitId].name}.`);
  });
  changes.madePermanent.forEach((traitId) => {
    log.push(`${traits[traitId].name} has hardened permanently in ${ally.name}.`);
  });
}

// FUNCTION: checkCombatEnd
// FUNCTION: carryNoRegenResources
// A class with `noRegen` keeps whatever it had left. The
// quartermaster's supply is what she PACKED, so it persists
// across fights and comes back only with rest.
function carryNoRegenResources(state) {
  state.carriedResources = state.carriedResources || {};
  ((state.combat && state.combat.allies) || []).forEach((a) => {
    if (!a.npcId) return;
    const cls = classes[npcs[a.npcId].classId];
    if (cls && cls.resource && cls.resource.noRegen) {
      state.carriedResources[a.npcId] = state.carriedResources[a.npcId] || {};
      state.carriedResources[a.npcId][cls.resource.id] = a.resources[cls.resource.id];
    }
  });
}

function checkCombatEnd(state, log) {
  // Reward/outcome lines pushed below must land in fullLog too,
  // since that's what the result screen actually displays.
  const record = (line) => { log.push(line); if (state.combat.fullLog) state.combat.fullLog.push(line); };
  if (state.combat.enemies.every((e) => e.hp <= 0)) {
    // A fight where EVERYTHING fled isn't a victory — nothing was
    // beaten, the quarry simply left. Reported as its own outcome
    // so the result screen doesn't congratulate you for it.
    const allFled = state.combat.enemies.every((e) => e.fled);

    // Loot, not a purse. rollLoot (systems/dungeon.js) handles
    // materials and the rare gold drop — monsters carry things
    // worth crafting with, which is the actual progression.
    record(allFled ? "Gone. Nothing left to show for it." : "The field is yours.");

    // Loot is tallied into `haul` as well as logged, so the
    // result screen can show what you gained without making you
    // read back through the whole fight to find it.
    const haul = { items: {}, gold: 0 };

    state.combat.enemies.forEach((e) => {
      if (e.fled) return; // it got away — no reward for what you didn't catch
      recordKill(state, e.monsterId); // intel builds by fighting
      // A boss records its defeat as a world flag, which is what
      // opens whatever it was standing in front of.
      if (monsters[e.monsterId].isBoss && !state.arenaRematch) {
        const firstTime = state.flags[e.monsterId + "Felled"] !== true;
        state.flags[e.monsterId + "Felled"] = true;
        record(`${e.name} is down. Whatever it was keeping you from is open.`);
        // v119: a boss's first defeat can carry a guaranteed drop
        // (the Thornwarden's is the first promotion medal).
        if (firstTime && monsters[e.monsterId].firstKillDrops) {
          monsters[e.monsterId].firstKillDrops.forEach((itemId) => {
            state.inventory.push(itemId);
            haul.items[itemId] = (haul.items[itemId] || 0) + 1;
            record(`Recovered a ${items[itemId].name}.`);
          });
        }
      }
      const loot = rollLoot(state, e.monsterId);
      loot.items.forEach((entry) => {
        haul.items[entry.item] = (haul.items[entry.item] || 0) + entry.count;
        record(`Recovered ${entry.count} ${items[entry.item].name}${entry.count > 1 ? "s" : ""}.`);
      });
      if (loot.gold > 0) {
        // A rematch pays in materials, not coin — the arena is
        // for farming gear, not for printing money.
        if (state.arenaRematch) loot.gold = Math.round(loot.gold * 0.25);
        haul.gold += loot.gold;
        record(`Found ${loot.gold} gold on it.`);
      }
      if (loot.items.length === 0 && loot.gold === 0) record("Nothing worth carrying off it.");
    });
    state.combat.haul = haul;

    if (!allFled) adjustCohesion(state, 10);

    // Surviving a fight together builds the bond between everyone
    // who was there — which raises the cohesion the NEXT
    // expedition starts at.
    adjustPartyBonds(state, 2);

    state.combat.allies.forEach((ally) => {
      setNpcHp(state, ally.npcId, ally.hp);
      if (ally.hp <= 0) return;

      // Only a TIER crossing is reported — no running totals.
      const result = adjustRelationship(state, ally.npcId, 2, "combat");
      if (result.message) record(result.message);

      // Normal combat XP. awardNpcXp reports whether it crossed
      // a level, in which case a skill point already landed.
      if (awardNpcXp(state, ally.npcId, 4)) {
        record(`${ally.name} has grown from the experience.`);
      }
      const changes = bumpCounter(state, ally.npcId, "battlesWon");
      changes.earned.forEach((t) => record(`${ally.name} is becoming ${traits[t].name}.`));
      changes.madePermanent.forEach((t) => record(`${traits[t].name} has settled into ${ally.name}.`));
    });

    // Hold on a result screen instead of snapping back to the
    // map, so the player can actually read how the fight went.
    state.arenaRematch = false;
    carryNoRegenResources(state);
    if (!allFled && typeof combatBark === "function") {
      state.combat.round += 1; // a fresh bark budget for the aftermath
      const standing = state.combat.allies.filter((a) => a.hp > 0);
      standing.slice().sort(() => Math.random() - 0.5).slice(0, 2).forEach((a) => combatBark(state, log, a.npcId, "afterWin"));
      state.combat.fullLog = (state.combat.fullLog || []).concat(log.slice(-2).filter((l) => /^  \S.*: /.test(l)));
    }
    state.combatResult = {
      haul: state.combat.haul || { items: {}, gold: 0 },
      outcome: allFled ? "escaped" : "victory",
      // fullLog already includes this round (appended in
      // resolveRound just above), so concatenating again here
      // would print the final round twice.
      log: state.combat.fullLog || log
    };
    state.combat = null;
    state.mode = "combatresult";
    return;
  }

  if (state.combat.allies.every((a) => a.hp <= 0)) {
    record("Nobody is left standing. You pull what's left of the party back to camp.");
    if (typeof townBarkAll === "function") townBarkAll(state, "returnedHurt", { chance: 0.6 });
    // afterLoss lines are said back in camp: queue them as heard.
    if (typeof townBark === "function") state.combat.allies.forEach((a) => townBark(state, a.npcId, "afterLoss", 0.8));
    state.combat.allies.forEach((ally) => { setNpcHp(state, ally.npcId, 0); });
    disbandExpedition(state);
    adjustCohesion(state, -20);
    if (state.run) endRun(state);
    state.expeditionActive = false;
    // A failed expedition still consumed the day — you limp back
    // after dark exactly like a successful one.
    setTimeOfDay(state, "night");
    disbandExpedition(state);
    state.location = "townHub";
    carryNoRegenResources(state);
    state.combatResult = {
      outcome: "defeat",
      log: state.combat.fullLog || log
    };
    disbandExpedition(state);
    state.combat = null;
    state.mode = "combatresult";
  }
}

// FUNCTION: combatFlee
// FUNCTION: getFleeChance
// Breaking off isn't free. The odds turn on how fast the party
// is relative to what's chasing them, so a heavy party in a bad
// spot genuinely struggles to disengage.
function getFleeChance(state) {
  const living = state.combat.allies.filter((a) => a.hp > 0);
  if (living.length === 0) return 1;

  const ourSpeed = living.reduce((sum, a) => sum + getEffectiveSpeed(state, a), 0) / living.length;
  const theirSpeed = state.combat.enemies.filter((e) => e.hp > 0)
    .reduce((sum, e, _, arr) => sum + getEffectiveSpeed(state, e) / arr.length, 0);

  // Cohesion helps — a party that's holding together withdraws
  // in order rather than scattering.
  const base = 0.55 + (ourSpeed - theirSpeed) * 0.05 + (state.cohesion - 50) * 0.003;
  return Math.max(0.2, Math.min(0.92, base));
}

// FUNCTION: combatFlee
// A failed retreat costs a round: everyone still standing takes
// a parting hit and the fight continues. That's the consequence
// that was missing — previously you could always simply leave.
function combatFlee(state) {
  const chance = getFleeChance(state);
  const log = [];

  if (Math.random() > chance) {
    log.push("You call the retreat and it doesn't take.");

    state.combat.enemies.filter((e) => e.hp > 0).forEach((enemy) => {
      const living = state.combat.allies.filter((a) => a.hp > 0);
      if (living.length === 0) return;
      const victim = living[Math.floor(Math.random() * living.length)];
      const dmg = Math.max(1, Math.round(enemy.strength * 0.8) - victim.defense);
      victim.hp = Math.max(0, victim.hp - dmg);
      setNpcHp(state, victim.npcId, victim.hp);
      log.push(`${enemy.name} catches ${victim.name} on the way out. (${dmg})`);
      if (victim.hp <= 0) log.push(`${victim.name} goes down.`);
    });

    adjustCohesion(state, -12);
    state.combat.log = log;
    state.combat.fullLog = (state.combat.fullLog || []).concat(log);
    state.combat.round += 1;
    state.combat.orders = {};
      rollEnemyIntents(state);

    // Everyone down while trying to leave is still a defeat.
    if (state.combat.allies.every((a) => a.hp <= 0)) {
      checkCombatEnd(state, log);
    }
    return false;
  }

  // Clean break. Fleeing still teaches you SOMETHING — you were
  // close enough to be shot at — but far less than killing the
  // thing. Counts as a third of a kill toward intel, so running
  // from the same creature repeatedly does eventually inform you.
  state.combat.enemies.forEach((e) => {
    state.partialIntel = state.partialIntel || {};
    state.partialIntel[e.monsterId] = (state.partialIntel[e.monsterId] || 0) + 1;
    if (state.partialIntel[e.monsterId] >= 3) {
      state.partialIntel[e.monsterId] = 0;
      recordKill(state, e.monsterId);
    }
  });

  state.combat.allies.forEach((ally) => { setNpcHp(state, ally.npcId, ally.hp); });
  adjustCohesion(state, -8);
  state.combatResult = {
    outcome: "fled",
    haul: { items: {}, gold: 0 },
    log: (state.combat.fullLog || []).concat(["You break off and pull the party out clean."])
  };
  state.combat = null;
  state.mode = "combatresult";
  return true;
}
