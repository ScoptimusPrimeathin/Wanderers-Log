// ===========================================================
// SYSTEM: PARTY / EXPEDITIONS
// ===========================================================
// NPCs are NOT permanent followers. They live and work in the
// colony on their own schedules, and only travel with you on a
// deliberate expedition — which you muster before leaving camp
// and which disbands automatically the moment you return.
//
// That distinction matters: it keeps town life feeling like
// town life (you visit people where they work), and makes
// heading into the ruins a decision with a shape to it.
// ===========================================================

state.party = state.party || [];      // who is with you RIGHT NOW, in the field
state.roster = state.roster || {};     // who has ever agreed to travel with you
state.npcHp = state.npcHp || {};       // persistent HP per npc, carried between expeditions
state.tookOutToday = state.tookOutToday || [];

// Migration from the older save shape, where this was called
// hasEverJoined. Keeps existing saves working.
if (state.hasEverJoined) {
  Object.keys(state.hasEverJoined).forEach((id) => { state.roster[id] = true; });
  delete state.hasEverJoined;
}

// FUNCTION: getMaxHp
// An NPC's real maximum, from their CLASS plus skill tree
// bonuses. data/classes.js is the single source for this —
// npcs.js no longer carries combat stats.
function getMaxHp(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || !npc.classId) return 10;
  return classes[npc.classId].baseStats.health
    + getNodeBonus(state, npcId, "health")
    + getLevelStatBonus(state, npcId, "health")
    + getEquipmentBonus(state, npcId, "health");
}

function getNpcHp(state, npcId) {
  if (state.npcHp[npcId] === undefined) state.npcHp[npcId] = getMaxHp(state, npcId);
  return Math.min(state.npcHp[npcId], getMaxHp(state, npcId));
}

function setNpcHp(state, npcId, hp) {
  state.npcHp[npcId] = Math.max(0, Math.min(hp, getMaxHp(state, npcId)));
}

// FUNCTION: rollSleepQuality
// A night's rest isn't a fixed number. Better conditions raise
// both the base recovery and the chance of a genuinely good
// night on top of it — so investing in the colony's comfort
// shows up as people being ready sooner.
//
// Returns { amount, good, reason }.
function rollSleepQuality(state) {
  const water = getBuildingEffect(state, "waterSupply", "restHeal");
  const walls = getBuildingEffect(state, "palisade", "overnightHeal");
  const homes = getBuildingLevel(state, "housing");
  const fed = state.resources.food > 0;

  let base = water + walls + getPlayerBonus(state, "restBonus");
  // Well-fitted gear helps people actually sleep.
  state.party.concat(Object.keys(state.roster).filter((id) => state.roster[id]))
    .forEach(() => {});
  base += Object.keys(npcs).reduce((best, npcId) =>
    Math.max(best, getArmourEffect(state, npcId, "restBonus")), 0);

  // Comfort raises the ODDS of a good night, not just the amount.
  let goodChance = 0.12 + homes * 0.09 + walls * 0.02;
  if (!fed) goodChance = Math.max(0.02, goodChance - 0.15);

  const good = Math.random() < goodChance;
  const bonus = good ? Math.ceil(base * 0.6) + 2 : 0;

  let reason;
  if (!fed) reason = "Stores are empty. Nobody sleeps well hungry.";
  else if (good && homes >= 2) reason = "Warm beds and a quiet night. Everyone wakes better than they went down.";
  else if (good) reason = "For once, nothing woke anyone. A genuinely good night.";
  else if (homes >= 2) reason = "An ordinary night in real beds.";
  else if (walls > 0) reason = "An ordinary night behind the walls.";
  else reason = "A thin night's sleep, one ear open.";

  return { amount: base + bonus, good: good, reason: reason };
}

// FUNCTION: healAllNpcs
// Used by resting at camp. Everyone recovers, not just whoever
// happened to be in the last expedition.
function healAllNpcs(state, amount) {
  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;
    setNpcHp(state, npcId, getNpcHp(state, npcId) + amount);
  });
}

function isInParty(state, npcId) {
  return state.party.includes(npcId);
}

function isInRoster(state, npcId) {
  return state.roster[npcId] === true;
}

// FUNCTION: recruitToRoster
// What happens when someone AGREES to travel with you. It does
// not put them in your party — it makes them available to muster.
function recruitToRoster(state, npcId) {
  const isNew = !state.roster[npcId];
  state.roster[npcId] = true;
  // Some people arrive already disliking anyone in charge.
  if (isNew && npcs[npcId] && npcs[npcId].startingRegard !== undefined && !state.relationships[npcId]) {
    state.relationships[npcId] = npcs[npcId].startingRegard;
  }
  state.arrivalDay = state.arrivalDay || {};
  if (state.arrivalDay[npcId] === undefined) state.arrivalDay[npcId] = state.day;
  state.lastArrivalDay = state.day;
  // Everyone already here notices a newcomer — first impressions.
  if (isNew && typeof townBarkAll === "function") townBarkAll(state, "newArrival", { except: npcId, chance: 0.6 });
}

// FUNCTION: addToExpedition
// Returns a reason string on failure so the UI can explain,
// rather than a button that silently does nothing.
function addToExpedition(state, npcId) {
  const check = canAddToExpedition(state, npcId);
  if (!check.ok) return check;

  state.party.push(npcId);
  // Their reaction to being picked goes on their card in the
  // muster screen, not into "around camp today": it is said to
  // you, now, at the muster.
  state.musterSaid = state.musterSaid || {};
  const said = typeof pickBark === "function" ? pickBark(state, npcId, "mustered") : null;
  if (said) state.musterSaid[npcId] = said; else delete state.musterSaid[npcId];
  // Being picked is not going out: tookOutToday is set in beginRun,
  // when the party actually leaves (v116).
  return { ok: true };
}

// FUNCTION: canAddToExpedition
// The same checks as addToExpedition with no side effects, so the
// muster screen can ask "could they come?" for every card without
// putting anyone in the party or making them speak.
function canAddToExpedition(state, npcId) {
  if (isInParty(state, npcId)) return { ok: false, reason: "Already with you." };
  if (!isInRoster(state, npcId)) return { ok: false, reason: "Hasn't agreed to travel with you." };
  if (state.party.length >= getPartyLimit(state)) {
    return { ok: false, reason: `You can only lead ${getPartyLimit(state)} into the field.` };
  }
  const unavailable = getUnavailability(state, npcId);
  if (unavailable && unavailable.blocksExpedition) {
    return { ok: false, reason: unavailable.reason };
  }
  return { ok: true };
}

function removeFromExpedition(state, npcId) {
  state.party = state.party.filter((id) => id !== npcId);
  if (state.musterSaid) delete state.musterSaid[npcId];
}

// FUNCTION: disbandExpedition
// Called automatically on returning to camp. Everyone goes back
// to their own work and their own schedule.
function disbandExpedition(state) {
  state.party = [];
  state.musterSaid = {};
}

function clearTookOutToday(state) {
  state.tookOutToday = [];
}

// FUNCTION: describeParty
// Compact summary for the top bar while you're in the field.
function describeParty(state) {
  if (state.party.length === 0) return "";
  return state.party.map((npcId) =>
    `${npcs[npcId].name} ${getNpcHp(state, npcId)}/${getMaxHp(state, npcId)}`
  ).join("  ·  ");
}
