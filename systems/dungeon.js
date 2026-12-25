// ===========================================================
// SYSTEM: DUNGEON EXPLORATION
// ===========================================================
// Room-by-room movement through a premade layout, with a map
// that fills in as you go, interaction points, triggers, and
// escalating random encounters.
//
// ENCOUNTER PRESSURE is the core loop tension: every step you
// take WITHOUT a fight raises the odds of the next one, and a
// fight resets it. That means a long quiet stretch is not safe,
// it's overdue — which is what makes "one more room" an actual
// decision rather than a free action.
// ===========================================================

// Persistent knowledge ACROSS expeditions — what the colony has
// learned about each dungeon. Survives leaving; this is what the
// destination briefing reads.
state.dungeonKnowledge = state.dungeonKnowledge || {};

// The CURRENT run. Null when not in a dungeon.
state.run = state.run || null;

// ===========================================================
// FLOORS
// ===========================================================
// A dungeon is either FLAT (a `rooms` object) or LAYERED (a
// `floors` array). These helpers resolve either shape, so the
// map, encounters and movement don't care which they're in.
// ===========================================================

function isLayered(dungeonId) {
  return !!(dungeons[dungeonId] && dungeons[dungeonId].floors);
}

// FUNCTION: getFloor
// The floor definition currently being explored. For a flat
// dungeon this returns the dungeon itself, which is why nothing
// downstream needs to branch.
function getFloor(state, dungeonId, floorIndex) {
  const dungeon = dungeons[dungeonId];
  if (!dungeon.floors) return dungeon;
  const idx = floorIndex === undefined ? (state.run ? state.run.floor : 0) : floorIndex;
  return dungeon.floors[Math.min(idx, dungeon.floors.length - 1)];
}

function getFloorRooms(state, dungeonId, floorIndex) {
  return getFloor(state, dungeonId, floorIndex).rooms;
}

// FUNCTION: getDeepestReached
// How far down the colony has ever got, which is what the
// briefing screen reports and what gates the descent.
function getDeepestReached(state, dungeonId) {
  return getKnowledge(state, dungeonId).deepestFloor || 0;
}

function getKnowledge(state, dungeonId) {
  if (!state.dungeonKnowledge[dungeonId]) {
    state.dungeonKnowledge[dungeonId] = {
      visits: 0,
      seenHostiles: {},
      roomsSeen: {},
      pointsUsed: {},  // { roomId+pointId: usesRemaining }
      deepestFloor: 0
    };
  }
  return state.dungeonKnowledge[dungeonId];
}

// FUNCTION: beginRun
// Starts an expedition into a dungeon. Gathering points restock
// here if the dungeon's gimmick says they do — that's the
// Greenwood's whole identity as a supply run.
function beginRun(state, dungeonId) {
  const dungeon = dungeons[dungeonId];
  // The ones left behind have something to say about it.
  if (typeof townBark === "function") Object.keys(state.roster).forEach((id) => {
    if (state.roster[id] && state.party.indexOf(id) === -1) townBark(state, id, "notMustered");
  });
  // Whoever leaves now has been out today, which keeps them off
  // projects until tomorrow. Set here, not at the muster, so
  // picking someone and standing them down again costs nothing.
  state.party.forEach((id) => { if (!state.tookOutToday.includes(id)) state.tookOutToday.push(id); });
  const known = getKnowledge(state, dungeonId);
  known.visits += 1;

  // Gathering points restock every expedition, everywhere. A
  // depleted point that stayed depleted forever just turned each
  // dungeon into a one-time vending machine; restocking makes
  // repeat runs a real supply strategy.
  known.pointsUsed = {};

  const firstFloor = getFloor(state, dungeonId, 0);

  state.run = {
    dungeonId: dungeonId,
    floor: 0,
    room: firstFloor.entrance,
    stepsSinceFight: 0,
    log: [],
    firedTriggers: {}
  };

  markRoomSeen(state, dungeonId, firstFloor.entrance);
  applyArrival(state);
}

function endRun(state) {
  state.run = null;
}

// Rooms are keyed by floor so two floors can reuse a room id
// without one revealing the other.
function markRoomSeen(state, dungeonId, roomId, floorIndex) {
  const floor = floorIndex === undefined ? (state.run ? state.run.floor : 0) : floorIndex;
  getKnowledge(state, dungeonId).roomsSeen[floor + ":" + roomId] = true;
}

function hasSeenRoom(state, dungeonId, roomId, floorIndex) {
  const floor = floorIndex === undefined ? (state.run ? state.run.floor : 0) : floorIndex;
  return !!getKnowledge(state, dungeonId).roomsSeen[floor + ":" + roomId];
}

// FUNCTION: getExitTarget / isExitHidden
// An exit is either a plain room id string, or an object with
// `to` plus optional `hiddenUntil`. These two normalize that so
// callers never care which form was written.
function getExitTarget(exit) {
  return typeof exit === "string" ? exit : exit.to;
}

function isExitHidden(state, exit) {
  if (typeof exit === "string") return false;
  if (!exit.hiddenUntil) return false;
  return state.flags[exit.hiddenUntil] !== true;
}

// FUNCTION: getVisibleExits
// The exits a player can actually see and use right now.
function getVisibleExits(state, room) {
  const visible = {};
  Object.keys(room.exits).forEach((dir) => {
    if (isExitHidden(state, room.exits[dir])) return;
    visible[dir] = getExitTarget(room.exits[dir]);
  });
  return visible;
}

// FUNCTION: getZoneProperties
// Merges every zone containing this room. Zones stack, later
// ones overriding earlier on conflict — so a broad "deep wood"
// zone can set the baseline and a narrow one refine it.
function getZoneProperties(dungeonId, roomId) {
  const source = (typeof state !== "undefined" && state.run && state.run.dungeonId === dungeonId)
    ? getFloor(state, dungeonId) : dungeons[dungeonId];
  const merged = {};
  (source.zones || []).forEach((zone) => {
    if (zone.rooms.indexOf(roomId) === -1) return;
    Object.keys(zone).forEach((key) => {
      if (key === "rooms" || key === "id") return;
      merged[key] = zone[key];
    });
  });
  return merged;
}

// FUNCTION: getRoomProperty
// A room's OWN value wins over its zones' — zones are defaults
// for a group, not overrides of a specific room.
function getRoomProperty(dungeonId, roomId, key) {
  const source = (typeof state !== "undefined" && state.run && state.run.dungeonId === dungeonId)
    ? getFloor(state, dungeonId) : dungeons[dungeonId];
  const room = source.rooms[roomId];
  if (!room) return undefined;
  if (room[key] !== undefined) return room[key];
  return getZoneProperties(dungeonId, roomId)[key];
}

function getCurrentRoom(state) {
  if (!state.run) return null;
  return getFloorRooms(state, state.run.dungeonId)[state.run.room];
}

// FUNCTION: getEncounterChance
// Base chance plus accumulated pressure. Displayed to the player
// as a vague descriptor rather than a number (see describeDanger)
// — knowing something is "overdue" is atmospheric; knowing it's
// at 43% is a spreadsheet.
function getEncounterChance(state) {
  // An arena has no wildlife. Returning 0 outright rather than
  // relying on an empty roster keeps the danger readout honest —
  // it was showing 2% in a room where nothing can happen.
  if (dungeons[state.run.dungeonId].arenaOnly) return 0;

  const table = getFloor(state, state.run.dungeonId).encounterTable
    || dungeons[state.run.dungeonId].encounterTable;
  const raw = table.baseChance + table.perStepIncrease * state.run.stepsSinceFight;

  // Quiet-soled gear on the best-equipped party member.
  const stealth = state.party.reduce((best, npcId) =>
    Math.max(best, getArmourEffect(state, npcId, "ambushResist")), 0);

  return Math.min(0.85, Math.max(0.02, raw * (1 - stealth)));
}

// FUNCTION: getEncounterPercent
// The chance as a whole number, for showing outright on the map
// panel rather than only as a mood line.
function getEncounterPercent(state) {
  return Math.round(getEncounterChance(state) * 100);
}

function describeDanger(state) {
  const chance = getEncounterChance(state);
  if (chance >= 0.6) return "Something is going to happen. Soon.";
  if (chance >= 0.4) return "The quiet has gone on too long.";
  if (chance >= 0.22) return "You are being watched, probably.";
  return "Nothing stirring yet.";
}

// FUNCTION: rollEncounter
// Called after each move. Returns an ARRAY of monster ids (a
// built encounter), or null for nothing.
//
// Rare quarry is checked FIRST and independently — it's its own
// event, not something competing for the normal threat budget.
function rollEncounter(state) {
  const rare = rollRareEncounter(state, state.run.dungeonId);
  if (rare) return [rare];

  if (Math.random() >= getEncounterChance(state)) return null;
  return buildEncounter(state, state.run.dungeonId, state.run.room);
}

// FUNCTION: moveTo
// The main verb. Moves, marks the map, fires any trigger, applies
// the dungeon's per-step gimmick, then rolls for an encounter.
// Returns an array of monster ids if a fight starts, else null.
function moveTo(state, roomId) {
  const dungeon = dungeons[state.run.dungeonId];
  state.run.room = roomId;
  state.run.stepsSinceFight += 1;
  state.run.log = [];

  markRoomSeen(state, state.run.dungeonId, roomId);

  // Per-step gimmick cost (the First Hall's lightless drain).
  if (dungeon.gimmick.cohesionDrainPerStep) {
    // Warm-lined gear on ANYONE in the party takes the edge off.
    const resist = state.party.reduce((best, npcId) =>
      Math.max(best, getArmourEffect(state, npcId, "cohesionDrainResist")), 0);
    const drain = Math.max(0, dungeon.gimmick.cohesionDrainPerStep - resist);
    if (drain > 0) adjustCohesion(state, -drain);
  }

  applyArrival(state);
  return rollEncounter(state);
}

// FUNCTION: canDescend
function canDescend(state) {
  const room = getCurrentRoom(state);
  if (!room || !room.descends) return false;
  const dungeon = dungeons[state.run.dungeonId];
  return !!(dungeon.floors && state.run.floor < dungeon.floors.length - 1);
}

// FUNCTION: descend
// Down one floor. Encounter pressure resets — you've just had a
// stair's worth of quiet — but nothing else does, so arriving
// on a new floor hurt is your own problem.
function descend(state) {
  if (!canDescend(state)) return false;

  state.run.floor += 1;
  const floor = getFloor(state, state.run.dungeonId);
  state.run.room = floor.entrance;
  state.run.stepsSinceFight = 0;
  state.run.log = [`You come down onto ${floor.name}.`];

  const known = getKnowledge(state, state.run.dungeonId);
  known.deepestFloor = Math.max(known.deepestFloor || 0, state.run.floor);

  markRoomSeen(state, state.run.dungeonId, floor.entrance);

  // A floor can soak everyone the moment they arrive — the
  // Drowned Floor does, which changes what every Storm attack
  // means down there.
  if (floor.gimmick && floor.gimmick.soaksEveryone && state.combat) {
    state.combat.allies.forEach((a) => applyCondition(state, "ally:" + a.npcId, "soaked"));
  }

  applyArrival(state);
  return true;
}

// FUNCTION: applyArrival
// Fires a room's `trigger` if it has one and hasn't already gone
// off. Triggers are one-shot narrative beats, distinct from
// `point`s, which are things you choose to interact with.
function applyArrival(state) {
  const room = getCurrentRoom(state);

  // A GUARDED room starts its fight the moment you walk in, and
  // keeps doing so until the guardian is beaten. This is how a
  // boss blocks progress without needing a locked door.
  if (room.guardedBy && !state.flags[room.guardedBy + "Felled"]) {
    state.pendingGuardian = room.guardedBy;
  }

  if (!room.trigger) return;

  const key = state.run.dungeonId + ":" + room.id + ":" + room.trigger.id;
  if (room.trigger.once && state.run.firedTriggers[key]) return;
  state.run.firedTriggers[key] = true;

  state.run.log.push(room.trigger.text);
  if (room.trigger.cohesionChange) {
    adjustCohesion(state, room.trigger.cohesionChange);
  }
}

// FUNCTION: getPointUses
// How many uses a gathering point has left this run. Undefined
// means untouched, so it falls back to the point's own `uses`.
function getPointUses(state, roomId, point) {
  const known = getKnowledge(state, state.run.dungeonId);
  const key = roomId + ":" + point.id;
  // An examine point has no `uses` — it's available until used
  // once. Defaulting to undefined made every one of them read as
  // depleted the moment a flag gate was added.
  const base = point.uses === undefined ? 1 : point.uses;
  return known.pointsUsed[key] === undefined ? base : known.pointsUsed[key];
}

// FUNCTION: isPointAvailable
// A point can require a flag — the arch can't be examined until
// what's standing over it has been dealt with.
function isPointAvailable(state, roomId, point) {
  if (point.requiresFlag && state.flags[point.requiresFlag] !== true) return false;
  return getPointUses(state, roomId, point) > 0;
}

// FUNCTION: usePoint
// Interact with a room's point. Gather points yield resources
// and deplete; examine points fire once and can set a world flag
// (which is how a dungeon can unlock a skill tree node).
function usePoint(state, roomId, point) {
  const known = getKnowledge(state, state.run.dungeonId);
  const key = roomId + ":" + point.id;
  const result = { text: point.flavor, gained: null };

  if (point.type === "gather") {
    const remaining = getPointUses(state, roomId, point);
    if (remaining <= 0) return { text: "Nothing left here worth taking.", gained: null };

    const [min, max] = point.amount;
    const amount = min + Math.floor(Math.random() * (max - min + 1));
    addResource(state, point.resource, amount);
    known.pointsUsed[key] = remaining - 1;
    result.gained = { resource: point.resource, amount: amount };

  } else if (point.type === "examine") {
    if (point.setsFlag) state.flags[point.setsFlag] = true;
    known.pointsUsed[key] = 0; // examined; won't offer again this run
  }
  return result;
}

// FUNCTION: openChest (v119)
// A room's `chest` holds one item and opens once for the whole
// game, not once per run: state.flags["chest:<id>"].
function isChestClosed(state, room) {
  return !!room.chest && state.flags["chest:" + room.chest.id] !== true;
}

function openChest(state, room) {
  if (!isChestClosed(state, room)) return null;
  state.flags["chest:" + room.chest.id] = true;
  state.inventory.push(room.chest.item);
  if (typeof markItemSeen === "function") markItemSeen(state, room.chest.item);
  return { text: room.chest.flavor, item: room.chest.item };
}

// FUNCTION: recordHostileSeen
// Adds a monster to what the colony knows about this dungeon —
// which is what makes the destination briefing fill in over time.
function recordHostileSeen(state, dungeonId, monsterId) {
  getKnowledge(state, dungeonId).seenHostiles[monsterId] = true;
}

// FUNCTION: recordKill
// Intel builds by fighting. `state.monsterKills` drives how much
// the pre-departure briefing will tell you — a name at first,
// then numbers, then how it behaves.
state.monsterKills = state.monsterKills || {};

function recordKill(state, monsterId) {
  state.monsterKills[monsterId] = (state.monsterKills[monsterId] || 0) + 1;
}

// FUNCTION: getIntelLevel
// Thresholds are deliberately long. Encounters are frequent, so
// a full read has to represent real familiarity across many
// expeditions rather than a single afternoon's hunting.
// 0 — glimpsed: a name and nothing else.
// 1 — 3 kills: rough impressions.
// 2 — 15 kills: exact stats.
// 3 — 40 kills: what it actually does, move by move.
// ===========================================================
// MONSTER INTEL
// ===========================================================
// REBUILT. The old tiers were 3 / 15 / 40 kills and revealed
// health and strength — which are the LEAST interesting facts
// about a monster now that elements, resistances and behaviour
// rules exist. Level 3 was never read by any code at all.
//
// Thresholds are lower because the information is what makes
// fighting something interesting, not a reward for having
// already mastered it.
//
//   1  BUILD       rough size, confirmed element
//   2  NUMBERS     exact health and strength, resistances
//   3  BEHAVIOUR   what makes it change what it does
//   4  SPOILS      full loot table with drop chances
//
// Behaviour before loot deliberately: knowing when a thing
// turns on you matters more than knowing what it drops.
// ===========================================================

const INTEL_THRESHOLDS = { build: 2, numbers: 6, behaviour: 14, spoils: 25 };

function getIntelLevel(state, monsterId) {
  const kills = state.monsterKills[monsterId] || 0;
  if (kills >= INTEL_THRESHOLDS.spoils) return 4;
  if (kills >= INTEL_THRESHOLDS.behaviour) return 3;
  if (kills >= INTEL_THRESHOLDS.numbers) return 2;
  if (kills >= INTEL_THRESHOLDS.build) return 1;
  return 0;
}

// FUNCTION: describeIntelTier
function describeIntelTier(level) {
  return [
    "Nothing but a name.",
    "You know roughly what you're looking at.",
    "You know what it can take and what it can do.",
    "You know what sets it off.",
    "You know what it's carrying."
  ][level] || "";
}

// FUNCTION: getKnownBehaviour
// What makes this thing change what it does. Level 3.
function getKnownBehaviour(state, monsterId) {
  if (getIntelLevel(state, monsterId) < 3) return null;
  const m = monsters[monsterId];
  if (!m || !m.behaviour) return null;
  return m.behaviour
    .filter((rule) => rule.when)
    .map((rule) => describeBehaviourRule(rule));
}

// FUNCTION: getKnownLoot
// The full drop table with chances. Level 4 — the last thing
// you learn, because it is the least useful in a fight.
function getKnownLoot(state, monsterId) {
  if (getIntelLevel(state, monsterId) < 4) return null;
  const m = monsters[monsterId];
  if (!m) return null;

  const rows = (m.lootTable || []).map((entry) => {
    const [min, max] = entry.amount || [1, 1];
    return {
      itemId: entry.item,
      name: items[entry.item] ? items[entry.item].name : humanize(entry.item),
      chance: entry.chance,
      range: min === max ? String(min) : min + "-" + max
    };
  }).sort((a, b) => b.chance - a.chance);

  // Gold is listed last because it is the rare exception, not
  // the point — these things carry materials.
  if (m.goldChance) {
    const [gmin, gmax] = m.goldDrop || [0, 0];
    rows.push({ itemId: "gold", name: "Gold", chance: m.goldChance,
      range: gmin === gmax ? String(gmin) : gmin + "-" + gmax });
  }
  return rows;
}

// FUNCTION: describeIntelProgress
// How close the colony is to the next tier of understanding, so
// the long thresholds read as progress rather than a wall.
function describeIntelProgress(state, monsterId) {
  const kills = state.monsterKills[monsterId] || 0;
  const level = getIntelLevel(state, monsterId);
  if (level >= 3) return null;
  const next = level === 0 ? INTEL_THRESHOLDS.rough
    : level === 1 ? INTEL_THRESHOLDS.exact : INTEL_THRESHOLDS.complete;
  return { kills: kills, next: next };
}

// FUNCTION: rollLoot
// Monster Hunter style: materials are the real reward, gold is
// an occasional bonus rather than the point.
function rollLoot(state, monsterId) {
  const template = monsters[monsterId];
  const gained = [];

  (template.lootTable || []).forEach((entry) => {
    if (Math.random() >= entry.chance) return;
    const [min, max] = entry.amount;
    const count = min + Math.floor(Math.random() * (max - min + 1));
    for (let i = 0; i < count; i++) state.inventory.push(entry.item);
    markItemSeen(state, entry.item); // recipes needing it can now appear
    gained.push({ item: entry.item, count: count });
  });

  let gold = 0;
  if (Math.random() < (template.goldChance || 0)) {
    const [min, max] = template.goldDrop;
    gold = min + Math.floor(Math.random() * (max - min + 1));
    if (gold > 0) addResource(state, "gold", gold);
  }
  return { items: gained, gold: gold };
}


// ===========================================================
// THE ARENA
// ===========================================================
// Refighting beaten bosses. Rewards are reduced — the point is
// the fight and the materials, not repeating the story beat.
// ===========================================================

// FUNCTION: getBeatenBosses
function getBeatenBosses(state) {
  return Object.keys(monsters).filter((id) =>
    monsters[id].isBoss && state.flags[id + "Felled"] === true);
}

// FUNCTION: isArenaAvailable
// The Sounding Floor only exists as a destination once something
// has been put down to call back.
function isArenaAvailable(state) {
  return getBeatenBosses(state).length > 0;
}

// FUNCTION: summonBoss
// Calls a beaten boss back for a rematch. `state.arenaRematch`
// marks the fight so rewards can be scaled down.
function summonBoss(state, monsterId) {
  if (!state.flags[monsterId + "Felled"]) return false;
  state.arenaRematch = true;
  startCombat([monsterId], state);
  return true;
}
