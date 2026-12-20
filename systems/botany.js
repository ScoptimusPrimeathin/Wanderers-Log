// ===========================================================
// SYSTEM: BOTANY
// ===========================================================
// The botanist has NO RESOURCE BAR. Her state is the garden.
//
//   - She tends ONE plant at a time (more with Second Plot).
//   - A plant ticks at the END OF ITS HOST'S TURN, every turn,
//     then WITHERS with its signature effect.
//   - If its host goes down, it withers early.
//   - FIRE on the host may burn it away, and a burned plant
//     never withers. A SOAKED host protects its plant.
//
// Planting over a full plot is refused rather than silently
// uprooting the old plant — cutting it first is a decision, and
// Take a Cutting exists to make it.
// ===========================================================

const FIRE_KILL_CHANCE = 0.5;
const FERTILIZE_STEP = 0.5;
const FERTILIZE_MAX = 2;

function ensureGarden(state) {
  if (!state.combat.plants) state.combat.plants = [];
  if (!state.combat.germinated) state.combat.germinated = {};
  if (!state.combat.lastSeed) state.combat.lastSeed = {};
  return state.combat.plants;
}

function keyOf(c) { return c.npcId ? "ally:" + c.npcId : "enemy:" + c.index; }

function sideOfKey(state, key) {
  return key.indexOf("ally:") === 0 ? state.combat.allies : state.combat.enemies;
}
function otherSideOfKey(state, key) {
  return key.indexOf("ally:") === 0 ? state.combat.enemies : state.combat.allies;
}

function ownerCombatant(state, ownerId) {
  return state.combat.allies.find((a) => a.npcId === ownerId);
}

// Allies by first name, enemies by full name — "Dire" is not a
// name, "Dire Wolf" is.
function hostLabel(key, host) {
  return key.indexOf("ally:") === 0 ? host.name.split(" ")[0] : host.name;
}

function getPlots(state, ownerId) {
  return 1 + getNodeRank(state, ownerId, "secondPlot");
}

function getOwnerPlants(state, ownerId) {
  return ensureGarden(state).filter((p) => p.owner === ownerId && !p.fromLink);
}

function getPlantsOnHost(state, key) {
  return ensureGarden(state).filter((p) => p.hostKey === key);
}

// FUNCTION: getBotanyBlockReason
// Read by getSkillBlockReason in systems/ai.js.
function getBotanyBlockReason(combatant, skill) {
  if (!state.combat || !combatant || !combatant.npcId) return null;
  const effect = (skill.effects || [])[0];
  if (!effect) return null;
  const mine = getOwnerPlants(state, combatant.npcId);

  if (effect.kind === "plantSeed" && mine.length >= getPlots(state, combatant.npcId)) {
    const p = mine[0];
    const host = resolveTargetKey(state, p.hostKey);
    return `Already tending ${plants[p.plantId].name}${host ? " on " + hostLabel(p.hostKey, host) : ""}.`;
  }
  if (["waterPlant", "fertilizePlant", "transplantPlant", "takeACutting"]
      .indexOf(effect.kind) !== -1 && mine.length === 0) {
    return "Nothing growing.";
  }
  return null;
}

// FUNCTION: plantSeed
function plantSeed(state, owner, plantId, target, opts) {
  opts = opts || {};
  const def = plants[plantId];
  if (!def || !target) return [];
  ensureGarden(state);

  const germ = !opts.fromLink && state.combat.germinated[owner.npcId];
  if (germ) delete state.combat.germinated[owner.npcId];

  const duration = def.duration + getNodeRank(state, owner.npcId, "deepRoots") + (germ ? 1 : 0);
  const plant = {
    uid: "p" + Math.random().toString(36).slice(2, 8),
    owner: owner.npcId,
    plantId: plantId,
    hostKey: keyOf(target),
    duration: duration,
    turnsLeft: duration,
    lived: 0,
    potency: 1 + (germ ? 0.25 : 0) + 0.15 * getNodeRank(state, owner.npcId, "greenThumb"),
    fertilized: 0,
    fromLink: !!opts.fromLink
  };
  state.combat.plants.push(plant);
  state.combat.lastSeed[owner.npcId] = plantId;

  const log = [`  ${def.name} takes root on ${target.name}.${germ ? " It was ready for this." : ""}`];
  if (opts.tickNow) log.push(...runPlantEffects(state, plant, "tick", 1));
  return log;
}

// FUNCTION: runPlantEffects
function runPlantEffects(state, plant, which, factor) {
  const def = plants[plant.plantId];
  const host = resolveTargetKey(state, plant.hostKey);
  const owner = ownerCombatant(state, plant.owner);
  const will = owner ? (owner.willpower || 0) : 0;
  const mult = plant.potency * factor
    * (which === "wither" ? 1 + plant.fertilized * FERTILIZE_STEP : 1);
  const log = [];

  (def[which] || []).forEach((e) => {
    let targets = [];
    if (e.to === "hostSide") targets = sideOfKey(state, plant.hostKey).filter((c) => c.hp > 0);
    else if (host) targets = [host];

    targets.forEach((t) => {
      const key = keyOf(t);
      if (e.kind === "damage") {
        if (t.hp <= 0) return;
        let amt = Math.max(1, Math.round((e.base + will * e.perWill) * mult));
        if (e.element && e.element !== "none") {
          amt = Math.max(1, Math.round(amt * getEffectiveness(e.element, getDefendElement(state, t)).mult));
        }
        amt = absorbWithShields(state, key, amt, log, t);
        t.hp = Math.max(0, t.hp - amt);
        if (t.npcId) setNpcHp(state, t.npcId, t.hp);
        log.push(`  ${def.name}: ${t.name} takes ${amt}${e.element ? " (" + e.element + ")" : ""}.`);
        if (t.hp <= 0) log.push(`  ${t.name} goes down.`);

      } else if (e.kind === "condition") {
        if (t.hp > 0 && applyCondition(state, key, e.id)) {
          log.push(`  ${t.name} is ${elementConditions[e.id].name.toLowerCase()}.`);
        }

      } else if (e.kind === "heal") {
        if (t.hp <= 0) return;
        const amt = Math.max(1, Math.round(t.health * e.fraction * mult));
        t.hp = Math.min(t.health, t.hp + amt);
        if (t.npcId) setNpcHp(state, t.npcId, t.hp);
        log.push(`  ${def.name}: ${t.name} recovers ${amt}.`);

      } else if (e.kind === "cleanse") {
        const list = (state.combat.statuses || {})[key] || [];
        const bad = list.findIndex((s) => s.amount < 0);
        if (bad !== -1) {
          const gone = list.splice(bad, 1)[0];
          log.push(`  ${def.name} draws the ${humanize(gone.name).toLowerCase()} drop out of ${t.name}.`);
          return;
        }
        const conds = getConditions(state, key).filter((cd) => cd.id !== "soaked");
        if (conds.length > 0) {
          removeCondition(state, key, conds[0].id);
          log.push(`  ${def.name} clears ${t.name} of ${elementConditions[conds[0].id].name.toLowerCase()}.`);
        }

      } else if (e.kind === "buff" || e.kind === "debuff") {
        if (t.hp <= 0) return;
        const amt = Math.round(e.amount * mult) || (e.amount > 0 ? 1 : -1);
        applyStatus(state, key, e.stat, amt, e.duration || 2, e.kind === "debuff" ? t.willpower : undefined);
        log.push(`  ${def.name}: ${t.name}'s ${humanize(e.stat).toLowerCase()} ${amt > 0 ? "rises" : "drops"}.`);

      } else if (e.kind === "shield") {
        if (t.hp <= 0) return;
        const amt = Math.max(1, Math.round(t.health * e.fraction * mult));
        applyStatus(state, key, "shield", amt, 2);
        log.push(`  ${def.name} hardens around ${t.name}. (${amt} cover)`);

      } else if (e.kind === "stagger") {
        if (t.hp <= 0) return;
        applyStatus(state, key, "sluggish", 1, 1);
        log.push(`  ${def.name} snaps tight. ${t.name} is knocked out of step.`);

      } else if (e.kind === "drain") {
        if (t.hp <= 0) return;
        const amt = Math.max(1, Math.min(t.hp, Math.round((e.base + will * e.perWill) * mult)));
        t.hp -= amt;
        if (t.npcId) setNpcHp(state, t.npcId, t.hp);
        const needy = otherSideOfKey(state, plant.hostKey).filter((c) => c.hp > 0)
          .sort((a, b) => (a.hp / a.health) - (b.hp / b.health))[0];
        if (needy) {
          needy.hp = Math.min(needy.health, needy.hp + amt);
          if (needy.npcId) setNpcHp(state, needy.npcId, needy.hp);
        }
        log.push(`  ${def.name} draws ${amt} from ${t.name}${needy ? " into " + needy.name : ""}.`);
        if (t.hp <= 0) log.push(`  ${t.name} goes down.`);
      }
    });
  });
  return log;
}

// FUNCTION: removePlant
function removePlant(state, plant) {
  state.combat.plants = state.combat.plants.filter((p) => p.uid !== plant.uid);
}

// FUNCTION: witherPlant
// The signature moment. `factor` below 1 for a cutting taken
// early — a plant is weaker the less it was allowed to grow.
function witherPlant(state, plant, factor, why) {
  const def = plants[plant.plantId];
  const log = [`${def.name} withers${why ? " — " + why : ""}.`];
  log.push(...runPlantEffects(state, plant, "wither", factor));
  removePlant(state, plant);
  return log;
}

// FUNCTION: burnChance
function burnChance(state, plant) {
  return Math.max(0, FIRE_KILL_CHANCE - 0.2 * getNodeRank(state, plant.owner, "fireHardy"));
}

// FUNCTION: checkFireOnHost
// Called from the damage path on any ember hit.
function checkFireOnHost(state, key) {
  if (!state.combat || !state.combat.plants) return [];
  const log = [];
  getPlantsOnHost(state, key).forEach((p) => {
    if (hasCondition(state, key, "soaked")) {
      log.push(`  ${plants[p.plantId].name} is too wet to catch.`);
      return;
    }
    if (Math.random() >= burnChance(state, p)) return;

    // THE HOST BURNS WITH IT. A plant that catches is fuel
    // strapped to whoever is wearing it — so torching a plant is
    // a real second way to cash one in, and a real reason to
    // think before planting on an ally near an ember user.
    //
    // Deliberately scaled BELOW the wither: a mature plant burns
    // for more, but burning is always worse than letting it
    // finish. Cashing out early costs you, the same way Take a
    // Cutting does.
    const host = resolveTargetKey(state, key);
    const maturity = 0.4 + 0.6 * Math.min(1, p.lived / Math.max(1, p.duration));
    const owner = ownerCombatant(state, p.owner);
    const will = owner ? (owner.willpower || 0) : 0;
    let burn = Math.max(1, Math.round((2 + will * 0.3) * maturity * p.potency));

    removePlant(state, p);
    log.push(`  ${plants[p.plantId].name} goes up. Nothing is left to wither.`);

    if (host && host.hp > 0) {
      burn = absorbWithShields(state, key, burn, log, host);
      host.hp = Math.max(0, host.hp - burn);
      if (host.npcId) setNpcHp(state, host.npcId, host.hp);
      log.push(`  It takes ${host.name} with it. (${burn})`);
      if (applyCondition(state, key, "burning")) {
        log.push(`  ${host.name} is burning.`);
      }
      if (host.hp <= 0) log.push(`  ${host.name} goes down.`);
    }
  });
  return log;
}

// FUNCTION: tickPlantsOnHost
// END OF THE HOST'S TURN.
function tickPlantsOnHost(state, key) {
  if (!state.combat || !state.combat.plants) return [];
  const log = [];
  getPlantsOnHost(state, key).forEach((p) => {
    const host = resolveTargetKey(state, key);
    if (!host || host.hp <= 0) return;

    // Burning hosts may lose their plant before it can act.
    if (hasCondition(state, key, "burning") && !hasCondition(state, key, "soaked")
        && Math.random() < burnChance(state, p)) {
      removePlant(state, p);
      log.push(`${plants[p.plantId].name} burns on ${host.name}. Nothing is left to wither.`);
      return;
    }

    log.push(...runPlantEffects(state, p, "tick", 1));
    p.lived += 1;
    p.turnsLeft -= 1;
    if (p.turnsLeft <= 0) log.push(...witherPlant(state, p, 1, "it has run its course"));
  });
  return log;
}

// FUNCTION: sweepPlants
// Any plant whose host went down withers immediately.
function sweepPlants(state) {
  if (!state.combat || !state.combat.plants) return [];
  const log = [];
  state.combat.plants.slice().forEach((p) => {
    const host = resolveTargetKey(state, p.hostKey);
    if (!host || host.hp <= 0) {
      log.push(...witherPlant(state, p, 1, "its host has fallen"));
    }
  });
  return log;
}

// ===========================================================
// TENDING
// ===========================================================

function findTendedPlant(state, owner, target) {
  const mine = getOwnerPlants(state, owner.npcId);
  if (target) {
    const onTarget = mine.find((p) => p.hostKey === keyOf(target));
    if (onTarget) return onTarget;
  }
  return mine[0] || null;
}

// WATER — one more turn, and its tick fires right now.
function waterPlant(state, owner, target) {
  const p = findTendedPlant(state, owner, target);
  if (!p) return [`  There is nothing growing to water.`];
  p.turnsLeft += 1;
  return [`  ${owner.name} waters the ${plants[p.plantId].name}.`]
    .concat(runPlantEffects(state, p, "tick", 1));
}

// FERTILIZER — a stronger wither.
function fertilizePlant(state, owner, target) {
  const p = findTendedPlant(state, owner, target);
  if (!p) return [`  There is nothing growing to feed.`];
  if (p.fertilized >= FERTILIZE_MAX) return [`  The ${plants[p.plantId].name} can't take any more.`];
  p.fertilized += 1;
  return [`  ${owner.name} feeds the ${plants[p.plantId].name}. It will go out bigger.`];
}

// TRANSPLANT — move it, keeping everything about it.
function transplantPlant(state, owner, target) {
  const p = findTendedPlant(state, owner, null);
  if (!p) return [`  There is nothing growing to move.`];
  if (p.hostKey === keyOf(target)) return [`  It is already there.`];
  const from = resolveTargetKey(state, p.hostKey);
  p.hostKey = keyOf(target);
  return [`  ${owner.name} lifts the ${plants[p.plantId].name} off ${from ? from.name : "its host"} and sets it on ${target.name}.`];
}

// TAKE A CUTTING — wither now, at its current strength.
function takeACutting(state, owner, target) {
  const p = findTendedPlant(state, owner, target);
  if (!p) return [`  There is nothing growing to cut.`];
  const maturity = 0.4 + 0.6 * Math.min(1, p.lived / Math.max(1, p.duration));
  return witherPlant(state, p, maturity, `cut early (${Math.round(maturity * 100)}% grown)`);
}

// GERMINATE — the next seed goes in stronger and lasts longer.
function germinate(state, owner) {
  ensureGarden(state);
  state.combat.germinated[owner.npcId] = true;
  return [`  ${owner.name} readies the next seed.`];
}

// WEEDING — pull one growth that shouldn't be there.
function weedTarget(state, owner, target) {
  const key = keyOf(target);
  const list = (state.combat.statuses || {})[key] || [];
  const good = list.findIndex((s) => s.amount > 0 && s.name !== "shield");
  if (good === -1) return [`  ${target.name} has nothing on them worth pulling.`];
  const gone = list.splice(good, 1)[0];
  return [`  ${owner.name} pulls the ${humanize(gone.name).toLowerCase()} off ${target.name} like a weed.`];
}

// ===========================================================
// PLANT SKILLS — generated, one per plant
// ===========================================================
// Adding a plant is data only: a new entry in data/plants.js and
// a tree node granting "plant_<id>".
Object.keys(plants).forEach((plantId) => {
  const p = plants[plantId];
  skills["plant_" + plantId] = {
    id: "plant_" + plantId,
    name: "Plant " + p.name,
    side: "ally",
    description: p.blurb + " Lasts " + p.duration + " turns. Burns in fire.",
    target: "any", type: "utility", element: "none",
    effects: [{ kind: "plantSeed", plantId: plantId }],
    tags: ["plant", p.prefers === "enemy" ? "control" : "support"],
    log: "{actor} kneels and sets something growing on {target}."
  };
});
