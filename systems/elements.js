// ===========================================================
// SYSTEM: ELEMENTS
// ===========================================================
// Effectiveness, conditions, and reactions. The reaction layer
// is the point: a lone elemental hit is a small multiplier, but
// setting up a condition on several enemies and then triggering
// it is a genuine play.
// ===========================================================

// FUNCTION: getEffectiveness
// Attacker element versus defender element. Returns a
// multiplier and a word for the log.
function getEffectiveness(attackElement, defendElement) {
  if (!attackElement || attackElement === "none") return { mult: 1, note: null };
  if (!defendElement || defendElement === "none") return { mult: 1, note: null };

  const strong = ELEMENT_STRENGTHS[attackElement] || [];
  if (strong.indexOf(defendElement) !== -1) {
    return { mult: EFFECTIVE_MULTIPLIER, note: "It tells." };
  }
  const theirStrong = ELEMENT_STRENGTHS[defendElement] || [];
  if (theirStrong.indexOf(attackElement) !== -1) {
    return { mult: RESISTED_MULTIPLIER, note: "It barely registers." };
  }
  return { mult: 1, note: null };
}

// FUNCTION: getDefendElement
// Only MONSTERS have a defensive element. Characters deliberately
// do not: a patchwork set built from whatever you've killed
// lately would produce an incoherent affinity nobody could
// reason about. Armour still matters defensively — through
// per-element `resistances`, which stack cleanly from mixed gear
// in a way a single "your element is X" never could.
function getDefendElement(state, combatant) {
  if (combatant.monsterId) return monsters[combatant.monsterId].element || "none";
  return "none";
}

// FUNCTION: getAttackElement
// What element an attack carries, in priority order:
//   1. The SKILL's own element, if it declares one. An Ember
//      Brand is fire regardless of what you're holding.
//   2. Otherwise the WEAPON's element — so every plain swing
//      carries whatever you're swinging.
//   3. Otherwise plain.
// For monsters, their own element stands in for the weapon.
function getAttackElement(state, actor, skill) {
  if (skill && skill.element && skill.element !== "none") return skill.element;

  if (actor.monsterId) return monsters[actor.monsterId].element || "none";
  if (actor.npcId) return getWeaponElement(state, actor.npcId);
  return "none";
}

// FUNCTION: getWeaponElement
// Whatever is in the weapon slot. One slot, one answer — which
// is why this reads cleanly where an armour-wide affinity did not.
function getWeaponElement(state, npcId) {
  const weaponId = getEquipped(state, npcId, "weapon");
  if (!weaponId) return "none";
  return items[weaponId].element || "none";
}

// FUNCTION: getElementResistance
// Flat damage reduction from armour tuned against an element,
// separate from the effectiveness chart. Monster Hunter style:
// gear has per-element resistance values.
function getElementResistance(state, npcId, element) {
  if (!element || element === "none") return 0;
  let total = 0;
  getWornItems(state, npcId).forEach((itemId) => {
    const res = items[itemId].resistances;
    if (res && res[element]) total += res[element];
  });
  return total;
}

// ===========================================================
// CONDITIONS
// ===========================================================

function getConditions(state, key) {
  if (!state.combat.elementConditions) state.combat.elementConditions = {};
  return state.combat.elementConditions[key] || [];
}

function hasCondition(state, key, conditionId) {
  return getConditions(state, key).some((c) => c.id === conditionId);
}

function applyCondition(state, key, conditionId) {
  if (!state.combat.elementConditions) state.combat.elementConditions = {};
  if (!state.combat.elementConditions[key]) state.combat.elementConditions[key] = [];

  const existing = state.combat.elementConditions[key].find((c) => c.id === conditionId);
  if (existing) {
    existing.turns = elementConditions[conditionId].duration; // refreshed, not stacked
    return false;
  }
  state.combat.elementConditions[key].push({
    id: conditionId,
    turns: elementConditions[conditionId].duration
  });
  return true;
}

function removeCondition(state, key, conditionId) {
  if (!state.combat.elementConditions || !state.combat.elementConditions[key]) return;
  state.combat.elementConditions[key] =
    state.combat.elementConditions[key].filter((c) => c.id !== conditionId);
}

// FUNCTION: tickConditions
// Called once per round. Burning does its damage here, and
// everything counts down.
function tickConditions(state) {
  const log = [];
  if (!state.combat.elementConditions) return log;

  Object.keys(state.combat.elementConditions).forEach((key) => {
    const target = resolveTargetKey(state, key);
    if (!target || target.hp <= 0) return;

    state.combat.elementConditions[key].forEach((cond) => {
      if (cond.id === "burning") {
        const burn = 2;
        target.hp = Math.max(0, target.hp - burn);
        if (target.npcId) setNpcHp(state, target.npcId, target.hp);
        log.push(`${target.name} burns. (${burn})`);
        if (target.hp <= 0) log.push(`${target.name} falls.`);
      }
      cond.turns -= 1;
    });

    state.combat.elementConditions[key] =
      state.combat.elementConditions[key].filter((c) => c.turns > 0);
  });
  return log;
}

// ===========================================================
// REACTIONS
// ===========================================================

// FUNCTION: findReaction
// Whether this element landing on this target sets something off.
function findReaction(state, element, targetKey) {
  if (!element || element === "none") return null;
  return ELEMENT_REACTIONS.find((r) =>
    r.when === element && hasCondition(state, targetKey, r.on)) || null;
}

// FUNCTION: triggerReaction
// Resolves a reaction, including chaining to every other
// combatant carrying the same condition. That chain is the whole
// reason to spread a condition before setting it off.
function triggerReaction(state, reaction, actor, primaryTarget, baseDamage) {
  const log = [`  ${reaction.name}! ${reaction.text}`];
  const primaryKey = primaryTarget.npcId ? "ally:" + primaryTarget.npcId : "enemy:" + primaryTarget.index;

  const affected = [{ target: primaryTarget, key: primaryKey }];

  if (reaction.chain) {
    // Everyone ELSE carrying the same condition, on either side.
    state.combat.allies.concat(state.combat.enemies).forEach((c) => {
      if (c.hp <= 0) return;
      const key = c.npcId ? "ally:" + c.npcId : "enemy:" + c.index;
      if (key === primaryKey) return;
      if (hasCondition(state, key, reaction.on)) affected.push({ target: c, key: key });
    });
  }

  affected.forEach((entry, index) => {
    // The primary target already took the hit; chained ones take
    // the reaction's damage instead.
    if (index > 0) {
      const dmg = Math.max(1, Math.round(baseDamage * reaction.damageScaling));
      entry.target.hp = Math.max(0, entry.target.hp - dmg);
      if (entry.target.npcId) setNpcHp(state, entry.target.npcId, entry.target.hp);
      log.push(`  ${entry.target.name} is caught in it. (${dmg})`);
      if (entry.target.hp <= 0) log.push(`  ${entry.target.name} falls.`);
    }

    if (reaction.consumes) removeCondition(state, entry.key, reaction.on);
    if (reaction.appliesCondition) applyCondition(state, entry.key, reaction.appliesCondition);
  });

  return { log: log, extraMultiplier: reaction.damageScaling };
}

// FUNCTION: describeConditions
// Short chips for the combat screen.
function describeConditions(state, key) {
  return getConditions(state, key).map((c) => ({
    id: c.id,
    name: elementConditions[c.id].name,
    turns: c.turns
  }));
}
