// ===========================================================
// SYSTEM: BARKS (reactions)
// ===========================================================
// A bark is a line that fires because something just happened.
// The event carries the information; the line carries attitude.
// Lines declare `react: "<trigger>"` instead of (or as well as)
// `when`, and never surface as talk.
//
// Two channels:
//   combatBark  → a quoted line in the combat log, at most one
//                 per person per round, with a chance per trigger
//   townBark    → `state.heard`, shown as "Overheard" on the
//                 location screen for the rest of the day
//
// Variants cycle: the last-used line per (person, trigger) is
// avoided, so five variants are felt as five.
//
// TRIGGERS
//   combat: ownHit, bigHit, enemyFalls, allyHit, allyDowned,
//           selfDowned, firstSeen, afterWin, afterLoss, linkFired
//   town:   mustered, notMustered, newArrival, buildingDone,
//           workDone, boatSighted, seasonTurn, returnedHurt
// ===========================================================

state.heard = state.heard || [];
state.barkLast = state.barkLast || {};

const BARK_CHANCE = {
  ownHit: 0.3, bigHit: 0.8, enemyFalls: 0.7, allyHit: 0.2, allyDowned: 1, selfDowned: 1,
  firstSeen: 1, afterWin: 0.8, afterLoss: 1, linkFired: 1,
  mustered: 0.7, notMustered: 0.4, newArrival: 0.6, buildingDone: 0.6, workDone: 0.8,
  boatSighted: 0.7, seasonTurn: 0.5, returnedHurt: 0.6
};

// FUNCTION: pickBark
// The best-fitting reaction line for this trigger, avoiding the
// one used last time. Null if the person has none.
function pickBark(state, npcId, trigger) {
  if (!npcs[npcId] || !npcs[npcId].lines) return null;
  const key = npcId + ":" + trigger;
  const last = state.barkLast[key];
  const pool = npcs[npcId].lines.filter((l) => l.react === trigger);
  if (pool.length === 0) return null;

  // Reuse the context scorer so regard gates, pair conditions and
  // `when` refinements all apply to reactions too.
  const ctx = buildConversationContext(state, npcId);
  let best = -1, candidates = [];
  pool.forEach((line) => {
    const score = lineMatches(line, ctx, "__react:" + trigger);
    if (score < 0) return;
    if (score > best) { best = score; candidates = [line]; }
    else if (score === best) candidates.push(line);
  });
  if (candidates.length === 0) return null;
  if (candidates.length > 1 && last !== undefined) candidates = candidates.filter((l) => l.text !== last);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  state.barkLast[key] = chosen.text;
  const text = typeof chosen.text === "function" ? chosen.text(state) : chosen.text;
  return text;
}

// FUNCTION: combatBark
// Pushes `  Name: "..."` onto the log. One per person per round.
function combatBark(state, log, npcId, trigger, chanceOverride, vars) {
  if (!state.combat) return false;
  const chance = chanceOverride !== undefined ? chanceOverride : (BARK_CHANCE[trigger] || 0.5);
  if (Math.random() > chance) return false;
  state.combat.barked = state.combat.barked || {};
  const roundKey = npcId + "@" + state.combat.round;
  if (state.combat.barked[roundKey]) return false;
  let text = pickBark(state, npcId, trigger);
  if (!text) return false;
  // {ally} and friends: names from the moment, e.g. who just went down.
  if (vars) text = text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  state.combat.barked[roundKey] = true;
  log.push(`  ${npcs[npcId].firstName || npcs[npcId].name}: ${text}`);
  return true;
}

// FUNCTION: townBark
// Records a line heard around camp today.
function townBark(state, npcId, trigger, chanceOverride) {
  const chance = chanceOverride !== undefined ? chanceOverride : (BARK_CHANCE[trigger] || 0.5);
  if (Math.random() > chance) return false;
  const text = pickBark(state, npcId, trigger);
  if (!text) return false;
  // The same line twice in a day reads as a bug, not a character.
  if (state.heard.some((h) => h.day === state.day && h.npcId === npcId && h.text === text)) return false;
  state.heard.push({ day: state.day, npcId: npcId, text: text, trigger: trigger });
  if (state.heard.length > 6) state.heard = state.heard.slice(-6);
  return true;
}

// FUNCTION: townBarkAll
// Everyone on the roster gets a chance to react.
function townBarkAll(state, trigger, opts) {
  opts = opts || {};
  Object.keys(state.roster).forEach((id) => {
    if (!state.roster[id] || id === opts.except) return;
    townBark(state, id, trigger, opts.chance);
  });
}

// FUNCTION: getHeardToday
function getHeardToday(state) {
  return (state.heard || []).filter((h) => h.day === state.day);
}

// Old overheard lines drop off at the new day.
registerNewDayHook((state) => {
  state.heard = (state.heard || []).filter((h) => h.day >= state.day - 1);
  // Season turn, on its first day.
  if (typeof getSeason === "function" && state.lastSeasonSeen !== getSeason(state)) {
    if (state.lastSeasonSeen !== undefined) townBarkAll(state, "seasonTurn");
    state.lastSeasonSeen = getSeason(state);
  }
  // The boat: five days out from a payment.
  if (state.debt && state.debt.total > 0 && state.debt.dueDay - state.day === 5) townBarkAll(state, "boatSighted");
});
