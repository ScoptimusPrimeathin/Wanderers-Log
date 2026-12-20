// ===========================================================
// SYSTEM: ENCOUNTER BUILDING
// ===========================================================
// An encounter isn't "pick one monster at random" — it's a
// BUDGET of threat points spent on a roster. That budget scales
// with how strong the party actually is, so the same forest
// throws a lone wolf at two green recruits and a pack of them at
// a seasoned four.
//
// BUDGET COMES FROM:
//   party size        — more people, more opposition
//   average level     — stronger people, stronger opposition
//   room depth        — deeper rooms are more dangerous
//   dungeon gimmick   — a per-dungeon multiplier
//   variance          — a wide random swing, so a run can throw
//                       an unexpectedly brutal fight or a gift
//
// The variance is deliberately generous. A budget that always
// matched party strength exactly would make every fight the same
// fight; the occasional overwhelming pack is what makes retreat
// a real option and cohesion worth protecting.
// ===========================================================

const BASE_ENCOUNTER_BUDGET = 8;
const BUDGET_PER_PARTY_MEMBER = 7;
const BUDGET_PER_AVERAGE_LEVEL = 4;

// FUNCTION: getPartyAverageLevel
function getPartyAverageLevel(state) {
  if (state.party.length === 0) return 1;
  const total = state.party.reduce((sum, npcId) => sum + getNpcLevel(state, npcId), 0);
  return total / state.party.length;
}

// FUNCTION: getEncounterBudget
// The threat points available to spend on this fight.
function getEncounterBudget(state, dungeonId, roomId) {
  const dungeon = dungeons[dungeonId];
  const floor = getFloor(state, dungeonId);
  const room = floor.rooms[roomId];

  let budget = BASE_ENCOUNTER_BUDGET
    + state.party.length * BUDGET_PER_PARTY_MEMBER
    + getPartyAverageLevel(state) * BUDGET_PER_AVERAGE_LEVEL;

  budget *= (getRoomProperty(dungeonId, roomId, "dangerMultiplier") || 1);
  // A floor's own gimmick takes precedence over the dungeon's.
  const gim = floor.gimmick || dungeon.gimmick || {};
  budget *= (gim.encounterBudgetMultiplier || 1);

  // VARIANCE: 0.65x to 1.5x. The low end is a breather, the high
  // end is the fight you tell stories about. Skewed slightly
  // toward the middle by averaging two rolls, so the extremes
  // stay uncommon rather than constant.
  const variance = 0.65 + ((Math.random() + Math.random()) / 2) * 0.85;
  budget *= variance;

  // HARD CEILING per dungeon. This is what keeps a late-game
  // party from meeting a scaled-up horde in the starting forest —
  // early areas stay early areas, and revisiting one is genuinely
  // easy rather than pointlessly re-tuned.
  const cap = (floor.encounterTable || dungeon.encounterTable).budgetCap;
  if (cap !== undefined) budget = Math.min(budget, cap);

  return Math.max(5, Math.round(budget));
}

// FUNCTION: buildEncounter
// Spends the budget on the dungeon's roster, cheapest-affordable
// first with a random pick among what fits. Always returns at
// least one monster — a fight that triggered has to have someone
// in it.
function buildEncounter(state, dungeonId, roomId) {
  const table = getFloor(state, dungeonId).encounterTable
    || dungeons[dungeonId].encounterTable;
  let budget = getEncounterBudget(state, dungeonId, roomId);

  // Affordable options, cheapest first.
  const roster = table.roster
    .map((id) => ({ id: id, threat: monsters[id].threat }))
    .sort((a, b) => a.threat - b.threat);

  const chosen = [];
  // Per-dungeon cap on bodies. Open forest holds fewer things
  // than a ruin's halls, and beyond ~6 the combat screen stops
  // being readable regardless.
  const maxEnemies = Math.min(8, table.maxEnemies || 4);

  while (chosen.length < maxEnemies) {
    const affordable = roster.filter((m) => m.threat <= budget);
    if (affordable.length === 0) break;

    // Bias toward the most expensive thing that still fits, so a
    // big budget produces genuinely dangerous monsters rather
    // than a swarm of the cheapest one — but not always, so
    // mixed groups still happen.
    const pick = Math.random() < 0.6
      ? affordable[affordable.length - 1]
      : affordable[Math.floor(Math.random() * affordable.length)];

    chosen.push(pick.id);
    budget -= pick.threat;
  }

  if (chosen.length === 0) chosen.push(roster[0].id);
  return chosen;
}

// FUNCTION: rollRareEncounter
// Rare quarry is rolled SEPARATELY from the normal budget — it
// isn't competing with ordinary monsters for points, it's its
// own low-probability event. Returns a monster id or null.
const RARE_ENCOUNTER_CHANCE = 0.04;

function rollRareEncounter(state, dungeonId) {
  const table = getFloor(state, dungeonId).encounterTable
    || dungeons[dungeonId].encounterTable;
  if (!table.rare || table.rare.length === 0) return null;
  if (Math.random() >= RARE_ENCOUNTER_CHANCE) return null;
  return table.rare[Math.floor(Math.random() * table.rare.length)];
}

// FUNCTION: describeEncounterSize
// Flavor for the log when a fight starts, so the player feels
// the difference between a budget of 12 and one of 60.
function describeEncounterSize(monsterIds) {
  if (monsterIds.length === 1) return "Something moves ahead.";
  if (monsterIds.length === 2) return "Two of them, circling.";
  if (monsterIds.length === 3) return "Three. This is a pack.";
  return "Too many. Far too many.";
}
