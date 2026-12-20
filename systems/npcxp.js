// ===========================================================
// SYSTEM: NPC EXPERIENCE
// ===========================================================
// Companions level up from three sources: a trickle from doing
// their job day to day, a lump sum on finishing a project or
// commission, and a normal amount from winning a fight. Leveling
// grants a skill point AND a small automatic stat bump — the
// stat growth itself is what the medic's page (systems/wellbeing.js)
// exists to document.
// ===========================================================

state.npcXp = state.npcXp || {};
state.npcLevel = state.npcLevel || {};

function getNpcLevel(state, npcId) {
  return state.npcLevel[npcId] || 1;
}

// FUNCTION: awardNpcXp
// Returns true if this pushed them up a level, so callers can
// report it. A while loop rather than a single check, since one
// large award (finishing a big project) could cross more than
// one threshold at once.
// FUNCTION: xpForLevel
// Cost of the NEXT level. Grows faster than linearly so early
// levels arrive quickly and later ones are earned — a flat
// `level * 8` meant level 20 cost only twice what level 10 did,
// which flattened the whole curve.
function xpForLevel(level) {
  return Math.round(8 * Math.pow(level, 1.45));
}

function awardNpcXp(state, npcId, amount) {
  if (!npcs[npcId] || !npcs[npcId].classId) return false;
  state.npcXp[npcId] = (state.npcXp[npcId] || 0) + amount;

  let leveled = false;
  while (state.npcXp[npcId] >= xpForLevel(getNpcLevel(state, npcId))) {
    state.npcXp[npcId] -= xpForLevel(getNpcLevel(state, npcId));
    state.npcLevel[npcId] = getNpcLevel(state, npcId) + 1;
    awardSkillPoint(state, npcId, 1);
    leveled = true;
  }
  return leveled;
}

// FUNCTION: getLevelStatBonus
// The automatic, passive stat growth from levels alone — on top
// of whatever the skill tree adds. Every class grows differently,
// which is what the medic's page exists to reveal, since
// otherwise this growth is invisible math.
const CLASS_GROWTH = {
  blacksmith:    { health: 1.4, strength: 0.35, defense: 0.15, dexterity: 0.05, accuracy: 0.1, willpower: 0.1 },
  quartermaster: { health: 1.0, strength: 0.15, defense: 0.35, dexterity: 0.15, accuracy: 0.1, willpower: 0.2 },
  listener:      { health: 0.8, strength: 0.1,  defense: 0.15, dexterity: 0.35, accuracy: 0.2, willpower: 0.15 },
  miner:         { health: 1.8, strength: 0.3,  defense: 0.4,  dexterity: 0.05, accuracy: 0.1, willpower: 0.3 },
  botanist:      { health: 0.85, strength: 0.1, defense: 0.15, dexterity: 0.3,  accuracy: 0.25, willpower: 0.45 },
  farmer:        { health: 1.3, strength: 0.2,  defense: 0.3,  dexterity: 0.15, accuracy: 0.15, willpower: 0.25 }
};

// FUNCTION: getLevelStatBonus
// Growth is CLASS base rate times that individual's personal
// modifier (data/npcs.js's growthModifiers) — so two Blacksmiths
// wouldn't level identically. An npc with no modifier for a stat
// just uses the class rate unscaled (multiplier of 1).
function getLevelStatBonus(state, npcId, statName) {
  const growth = CLASS_GROWTH[npcs[npcId].classId];
  if (!growth) return 0;
  const personal = (npcs[npcId].growthModifiers && npcs[npcId].growthModifiers[statName]) || 1;
  const levels = getNpcLevel(state, npcId) - 1; // level 1 has no bonus yet
  return Math.floor((growth[statName] || 0) * personal * levels);
}

// --- Passive XP: a small trickle for every day actually worked ---
// Mirrors the pause rule elsewhere: someone pulled onto an
// expedition doesn't collect this for that day, same as their
// project or commission not advancing.
registerNewDayHook((state) => {
  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;

    // Everyone in the colony learns something from a day's work,
    // assigned or not — previously this only paid out to people
    // on a named project, which is almost nobody most days, so
    // passive growth effectively didn't happen.
    let gain = 1;
    if (getProjectFor(state, npcId) !== null) gain = 3;
    else if (state.commissions[npcId] !== undefined) gain = 3;
    else if (state.tookOutToday.indexOf(npcId) !== -1) gain = 2; // out in the field

    const u = getUnavailability(state, npcId);
    if (u && u.kind === "sick") gain = 0; // lying down teaches nothing

    if (gain > 0 && awardNpcXp(state, npcId, gain)) {
      reportDayEvent(state, "good",
        `${npcs[npcId].firstName || npcs[npcId].name} has reached level ${getNpcLevel(state, npcId)}.`);
    }
  });
});

// FUNCTION: getXpProgress
// Where someone is toward their next level, for the UI. Growth
// that can't be seen may as well not be happening.
function getXpProgress(state, npcId) {
  const level = getNpcLevel(state, npcId);
  const need = xpForLevel(level);
  return { current: state.npcXp[npcId] || 0, need: need, level: level };
}
