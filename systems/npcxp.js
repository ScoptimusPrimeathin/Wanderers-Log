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

// v119: levels belong to CLASSES now (state.classLevels, set up by
// systems/classchange.js). A person's overall level is everything
// they've practised: 1 + every level gained in every class. That
// is what Energy and encounter scaling read. Old saves without
// class levels fall back to the old single number.
state.classLevels = state.classLevels || {};
state.classXp = state.classXp || {};
const CLASS_LEVEL_CAP = 20;

function getClassLevel(state, npcId, classId) {
  const map = state.classLevels[npcId];
  return (map && map[classId]) || 0;
}

function getActiveClassLevel(state, npcId) {
  return Math.max(1, getClassLevel(state, npcId, npcs[npcId] && npcs[npcId].classId));
}

function getNpcLevel(state, npcId) {
  const map = state.classLevels[npcId];
  if (!map) return state.npcLevel[npcId] || 1;
  let total = 1;
  Object.keys(map).forEach((c) => { total += Math.max(0, map[c] - 1); });
  return total;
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
  const classId = npcs[npcId].classId;
  // All XP goes to the ACTIVE class (Scott, 20 Dec), capped at 20.
  if (!state.classLevels[npcId]) state.classLevels[npcId] = {};
  if (!state.classXp[npcId]) state.classXp[npcId] = {};
  const levels = state.classLevels[npcId];
  if (!levels[classId]) levels[classId] = 1;
  if (levels[classId] >= CLASS_LEVEL_CAP) return false;

  state.classXp[npcId][classId] = (state.classXp[npcId][classId] || 0) + amount;
  let leveled = false;
  while (levels[classId] < CLASS_LEVEL_CAP
      && state.classXp[npcId][classId] >= xpForLevel(levels[classId])) {
    state.classXp[npcId][classId] -= xpForLevel(levels[classId]);
    levels[classId] += 1;
    awardSkillPoint(state, npcId, 1); // one tree point per class level
    leveled = true;
  }
  if (levels[classId] >= CLASS_LEVEL_CAP) state.classXp[npcId][classId] = 0;
  if (leveled && typeof noticePromotions === "function") noticePromotions(state, npcId);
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
  farmer:        { health: 1.3, strength: 0.2,  defense: 0.3,  dexterity: 0.15, accuracy: 0.15, willpower: 0.25 },
  // Tier 0 (v119): lower than the trades, so promotion is worth it.
  warrior:       { health: 1.2, strength: 0.25, defense: 0.2,  dexterity: 0.05, accuracy: 0.05, willpower: 0.05 },
  explorer:      { health: 0.8, strength: 0.1,  defense: 0.1,  dexterity: 0.25, accuracy: 0.2,  willpower: 0.1 },
  medic:         { health: 0.8, strength: 0.05, defense: 0.1,  dexterity: 0.1,  accuracy: 0.1,  willpower: 0.3 }
};

// Trades without a hand-tuned row (Cook, Hunter, Physician and
// the advanced trades) carry `growth` multipliers in classes.js.
// Their per-level rate is those multipliers on this baseline.
const GROWTH_BASELINE = { health: 1.0, strength: 0.18, defense: 0.18, dexterity: 0.18, accuracy: 0.15, willpower: 0.2 };

function getClassGrowth(classId) {
  if (CLASS_GROWTH[classId]) return CLASS_GROWTH[classId];
  const mult = classes[classId] && classes[classId].growth;
  if (!mult) return GROWTH_BASELINE;
  const out = {};
  Object.keys(GROWTH_BASELINE).forEach((k) => { out[k] = GROWTH_BASELINE[k] * (mult[k] || 1); });
  return out;
}

// FUNCTION: getLevelStatBonus
// Growth is CLASS base rate times that individual's personal
// modifier (data/npcs.js's growthModifiers) — so two Blacksmiths
// wouldn't level identically. An npc with no modifier for a stat
// just uses the class rate unscaled (multiplier of 1).
function getLevelStatBonus(state, npcId, statName) {
  // v119: every level of every class adds that class's growth, and
  // it stays when they move on (Scott, 20 Dec: stats from level-ups,
  // permanent). Old saves without class levels use the old rule.
  const personal = (npcs[npcId].growthModifiers && npcs[npcId].growthModifiers[statName]) || 1;
  const map = state.classLevels[npcId];
  if (!map) {
    const growth = CLASS_GROWTH[npcs[npcId].classId];
    if (!growth) return 0;
    return Math.floor((growth[statName] || 0) * personal * (getNpcLevel(state, npcId) - 1));
  }
  let total = 0;
  Object.keys(map).forEach((c) => {
    total += (getClassGrowth(c)[statName] || 0) * Math.max(0, map[c] - 1);
  });
  return Math.floor(total * personal);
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
        `${npcs[npcId].firstName || npcs[npcId].name} reached ${classes[npcs[npcId].classId].name} ${getActiveClassLevel(state, npcId)}.`);
    }
  });
});

// FUNCTION: getXpProgress
// Where someone is toward their next level, for the UI. Growth
// that can't be seen may as well not be happening.
function getXpProgress(state, npcId) {
  // The ACTIVE class's progress (v119).
  const classId = npcs[npcId].classId;
  const level = getActiveClassLevel(state, npcId);
  const xp = (state.classXp[npcId] && state.classXp[npcId][classId]) || 0;
  if (level >= CLASS_LEVEL_CAP) return { current: 0, need: 0, level: level, capped: true };
  return { current: xp, need: xpForLevel(level), level: level };
}
