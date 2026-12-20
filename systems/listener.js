// ===========================================================
// SYSTEM: LISTENER — the reaction class
// ===========================================================
// Every other class takes its turn and does a thing. She
// doesn't. Her power operates OUTSIDE the turn order: she
// watches, and when something happens she answers it.
//
// That is why she was hard to pin down as "buffer" or
// "information" — she is neither. INSIGHT is watchfulness, and
// it is spent to stay alert rather than to cast.
//
// Mechanically: she declares standing reactions that fire on
// somebody else's turn, and pays upkeep to maintain them.
// ===========================================================

// ---------- OBSERVATION MODE ----------
// A toggle, not an action. Costs insight EVERY ROUND it is on,
// and shows every enemy's intent and target continuously.
//
// Toggling costs no turn, but you cannot switch it on and off
// in the same round — otherwise it is free information with no
// decision attached.

function isObserving(state, npcId) {
  return !!(state.combat && (state.combat.observing || {})[npcId]);
}

function canToggleObservation(state, npcId) {
  if (!state.combat) return { ok: false, reason: "Not in a fight." };
  const lastToggled = (state.combat.observeToggled || {})[npcId];
  if (lastToggled === state.combat.round) {
    return { ok: false, reason: "Already changed that this round." };
  }
  if (!isObserving(state, npcId)) {
    const ally = state.combat.allies.find((a) => a.npcId === npcId);
    if (!ally || (ally.resources.insight || 0) < 2) {
      return { ok: false, reason: "Not enough insight to keep it up." };
    }
  }
  return { ok: true };
}

function toggleObservation(state, npcId) {
  const check = canToggleObservation(state, npcId);
  if (!check.ok) return check;
  state.combat.observing = state.combat.observing || {};
  state.combat.observeToggled = state.combat.observeToggled || {};
  state.combat.observing[npcId] = !state.combat.observing[npcId];
  state.combat.observeToggled[npcId] = state.combat.round;
  return { ok: true, on: state.combat.observing[npcId] };
}

// FUNCTION: payObservationUpkeep
// Charged at the start of each round. Running dry drops it.
function payObservationUpkeep(state) {
  if (!state.combat || !state.combat.observing) return [];
  const log = [];
  Object.keys(state.combat.observing).forEach((npcId) => {
    if (!state.combat.observing[npcId]) return;
    const ally = state.combat.allies.find((a) => a.npcId === npcId);
    if (!ally || ally.hp <= 0) { state.combat.observing[npcId] = false; return; }

    if ((ally.resources.insight || 0) < 2) {
      state.combat.observing[npcId] = false;
      log.push(`${ally.name} loses the thread of it.`);
      return;
    }
    const i0 = ally.resources.insight;
    ally.resources.insight -= 2;
    log.push(`  ${ally.name}: insight ${i0} -> ${ally.resources.insight} (keeping watch)`);
  });
  return log;
}

// FUNCTION: partyCanSeeIntents
// Anyone observing reveals EVERY enemy's intent to the player.
function partyCanSeeIntents(state) {
  if (!state.combat || !state.combat.observing) return false;
  return Object.keys(state.combat.observing).some((id) => state.combat.observing[id]);
}

// ===========================================================
// STANDING REACTIONS
// ===========================================================
// Declared on her turn, fire on somebody else's. This is the
// heart of the class — she spends her action buying the right
// to act later, when it matters.
// ===========================================================

function declareReaction(state, npcId, kind, targetNpcId) {
  if (!state.combat) return false;
  state.combat.reactions = state.combat.reactions || {};
  state.combat.reactions[npcId] = {
    kind: kind,
    watching: targetNpcId,
    expires: state.combat.round + 1
  };
  return true;
}

// FUNCTION: fireReactions
// Called when an enemy attacks an ally. Any watcher answers.
function fireReactions(state, attacker, victim) {
  if (!state.combat || !state.combat.reactions) return [];
  const log = [];

  Object.keys(state.combat.reactions).forEach((npcId) => {
    const r = state.combat.reactions[npcId];
    if (!r || r.expires < state.combat.round) return;
    if (r.watching && victim.npcId !== r.watching) return;

    const watcher = state.combat.allies.find((a) => a.npcId === npcId);
    if (!watcher || watcher.hp <= 0) return;

    if (r.kind === "doubleTap" && attacker && attacker.hp > 0) {
      // A free basic attack, guaranteed to land. She was already
      // watching for exactly this.
      const dmg = Math.max(1, Math.round((watcher.accuracy || 5) * 0.8));
      attacker.hp = Math.max(0, attacker.hp - dmg);
      log.push(`${watcher.name} was waiting for that. (${dmg} to ${attacker.name})`);
      adjustCohesion(state, 3);
      log.push(`  The party reads it together. (+3 cohesion)`);
      if (attacker.hp <= 0) log.push(`  ${attacker.name} goes down.`);
    }

    delete state.combat.reactions[npcId];
  });
  return log;
}

// ===========================================================
// MAKE AMENDS
// ===========================================================
// She is the only class that can touch a BOND mid-fight.
// ===========================================================

function makeAmends(state, actor, aId, bId) {
  if (aId === bId) return { ok: false, reason: "That does nothing." };
  adjustBond(state, aId, bId, "covered");
  adjustBond(state, bId, aId, "covered");
  adjustCohesion(state, 5);

  const an = npcs[aId].firstName || npcs[aId].name;
  const bn = npcs[bId].firstName || npcs[bId].name;
  return { ok: true, log: [
    `${actor.name} says something to ${an} about ${bn} that neither of them expected.`,
    `  They work better together for it. (+5 cohesion)`
  ]};
}
