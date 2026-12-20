// ===========================================================
// SYSTEM: BONUS ACTIONS
// ===========================================================
// A bond gives a chance that somebody acts again on their
// bondmate's turn.
//
//   - Does NOT consume their own turn. Pure extra.
//   - Does NOT advance the turn order. Already free value;
//     compounding it would let a well-bonded party snowball.
//   - Generates cohesion. This is the main way cohesion is
//     earned, which makes building bonds the way you FUND Links.
//
// The direction that matters is A->B: A acts on B's turn because
// A has feelings about B, requited or not.
// ===========================================================

// FUNCTION: rollBonusActions
// Called when `actorId` takes their turn. Anyone bonded to them
// may act.
function rollBonusActions(state, actorId) {
  if (!state.combat) return [];
  const log = [];

  state.combat.allies.forEach((other) => {
    if (!other.npcId || other.npcId === actorId || other.hp <= 0) return;

    const type = getBondType(state, other.npcId, actorId);
    if (!type) return;

    // Already acted this round? A bonus action is extra, not a
    // second full turn every round.
    const fired = state.combat.bonusFired || {};
    if (fired[other.npcId]) return;

    if (Math.random() > type.bonusChance) return;

    state.combat.bonusFired = fired;
    fired[other.npcId] = true;

    // Marked so the log reads as OUT OF TURN rather than as a
    // mysterious extra action nobody ordered.
    const name = other.name || npcs[other.npcId].name;
    log.push(`— ${name} moves out of turn (${type.name.toLowerCase()} with ${
      (npcs[actorId].firstName || npcs[actorId].name)}) —`);
    log.push(...performBonusAction(state, other, actorId, type));

    // It reinforces itself, gently.
    adjustBond(state, other.npcId, actorId, "bonusAction");
    adjustCohesion(state, 4);
    log.push(`  The party pulls together. (+4 cohesion)`);
  });

  return log;
}

// FUNCTION: performBonusAction
// WHAT they do depends on PERSONALITY and on the SIGN of the
// bond, not on class.
//
//   positive — the action helps the bondmate
//   negative — the action is ABOUT them without being FOR them
//
// That distinction is what keeps a negative bond from being a
// flat penalty. Bad Blood produces plenty of bonus actions; they
// simply are not kindnesses.
function performBonusAction(state, actor, towardId, type) {
  const log = [];
  const target = state.combat.allies.find((a) => a.npcId === towardId);
  if (!target) return log;

  const ai = npcs[actor.npcId].ai || {};
  const enemies = state.combat.enemies.filter((e) => e.hp > 0);

  if (type.sign > 0) {
    // --- HELPING ---
    const hurt = target.hp / target.health < 0.5;

    if (hurt && (ai.allyFocus || 0) >= 5) {
      const heal = Math.round(statOfCombatant(state, actor, "willpower") * 0.4);
      target.hp = Math.min(target.health, target.hp + heal);
      log.push(`${actor.name} breaks off to help ${target.name}. (+${heal})`);

    } else if ((ai.selfPreservation || 0) >= 6) {
      applyStatus(state, "ally:" + towardId, "defense", 3, 1);
      log.push(`${actor.name} moves to cover ${target.name}.`);

    } else if (enemies.length > 0) {
      const foe = enemies[0];
      const dmg = Math.round(statOfCombatant(state, actor, "strength") * 0.5);
      foe.hp = Math.max(0, foe.hp - dmg);
      log.push(`${actor.name} follows ${target.name} in. (${dmg} to ${foe.name})`);

    } else {
      // FALLBACK. Every branch above can fail to match — nobody
      // hurt, no enemies standing, wrong personality — and a
      // bonus action that fires and does nothing is invisible,
      // which reads as the system being broken.
      applyStatus(state, "ally:" + towardId, "defense", 2, 1);
      log.push(`${actor.name} falls in beside ${target.name}.`);
    }

  } else {
    // --- NOT HELPING, BUT STILL ACTING ---
    if (enemies.length > 0) {
      const foe = enemies[0];
      const dmg = Math.round(statOfCombatant(state, actor, "strength") * 0.55);
      foe.hp = Math.max(0, foe.hp - dmg);
      log.push(`${actor.name} gets there first. (${dmg} to ${foe.name})`);
    } else if (type.wastesTurns && Math.random() < type.wastesTurns) {
      log.push(`${actor.name} says something to ${target.name} that does not help.`);
    } else {
      // Same fallback reasoning. Spite still does something.
      applyStatus(state, "ally:" + actor.npcId, "accuracy", 2, 1);
      log.push(`${actor.name} makes a point of not looking at ${target.name}.`);
    }
  }

  return log;
}
