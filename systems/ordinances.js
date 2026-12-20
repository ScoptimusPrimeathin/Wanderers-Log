// ===========================================================
// SYSTEM: ORDINANCES
// ===========================================================
// Owns which option is currently chosen per category, and the
// daily food consumption that the Food Distribution ordinance
// governs. Population is EVERY npc who exists in the colony
// (not just your travel roster) — Tom, the Secretary, and
// anyone recruited all eat, whether or not you ever take them
// exploring.
// ===========================================================

state.ordinances = state.ordinances || { foodDistribution: "standard" };

function getOrdinanceOption(state, category) {
  const chosenId = state.ordinances[category];
  return ordinances[category].options[chosenId];
}

function setOrdinance(state, category, optionId) {
  if (!ordinances[category] || !ordinances[category].options[optionId]) return false;
  state.ordinances[category] = optionId;
  return true;
}

function getColonyPopulation(state) {
  // Everyone who has actually arrived. (Previously every NPC in the
  // data ate from day one, including people not yet on the island.)
  const here = Object.keys(state.roster || {}).filter((id) => state.roster[id] && npcs[id] && npcs[id].classId).length;
  return Math.max(1, here);
}

// FUNCTION: getOrdinanceRelationshipMultiplier
// Applied ON TOP OF trait multipliers in adjustRelationship — a
// generous colony makes every relationship grow faster, a
// meager one slows all of them down, regardless of who's involved.
function getOrdinanceRelationshipMultiplier(state) {
  return getOrdinanceOption(state, "foodDistribution").relationshipMultiplier;
}

// --- Daily food consumption ---
registerNewDayHook((state) => {
  const population = getColonyPopulation(state);
  const perPerson = getOrdinanceOption(state, "foodDistribution").foodPerPerson;
  const consumption = Math.ceil(population * perPerson * (getOrdinanceOption(state, "foodDistribution").stretch || 1));

  const before = state.resources.food;
  state.resources.food = Math.max(0, before - consumption);

  // Running out isn't just a number hitting zero — it costs the
  // colony something felt, via cohesion, rather than silently
  // capping at empty.
  // HUNGER. Consecutive short days are tracked; each one costs
  // regard with everyone, and the illness roll (availability.js)
  // and Energy recovery (energy.js) read `state.hungerDays`.
  if (before < consumption) {
    adjustCohesion(state, -5);
    state.hungerDays = (state.hungerDays || 0) + 1;
    Object.keys(state.roster).forEach((id) => {
      if (!state.roster[id]) return;
      if (typeof adjustRelationship === "function") adjustRelationship(state, id, -Math.min(3, state.hungerDays));
    });
    if (state.hungerDays === 1) reportDayEvent(state, "bad", "The stores ran out. People went to bed hungry.");
    else if (state.hungerDays % 3 === 0) reportDayEvent(state, "bad", `${state.hungerDays} days on short rations. Tempers are short and nobody is sleeping well.`);
    if (typeof townBarkAll === "function") townBarkAll(state, "hungry", { chance: 0.5 });
  } else {
    if ((state.hungerDays || 0) >= 2) reportDayEvent(state, "good", "Everyone ate. It shows.");
    state.hungerDays = 0;
  }
});

// FUNCTION: getFoodDays
// How many days the stores last at current use. The header and
// Mira's lines read this.
function getFoodDays(state) {
  const opt = getOrdinanceOption(state, "foodDistribution");
  const perDay = Math.max(1, Math.ceil(getColonyPopulation(state) * opt.foodPerPerson * (opt.stretch || 1)));
  return Math.floor((state.resources.food || 0) / perDay);
}
