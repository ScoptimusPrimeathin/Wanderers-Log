// ===========================================================
// SYSTEM: SCHEDULES
// ===========================================================
// Lets an NPC's location depend on time of day, instead of
// every NPC being nailed to one spot forever. An NPC opts in
// by having a `schedule` object in data/npcs.js (see
// "secretary" for a real example: {morning: "townHall", ...}).
// NPCs without a schedule (like Tom) are unaffected by this
// file entirely — they just stay wherever their location's
// static `npcs` array says.
// ===========================================================

// FUNCTION: getNpcsAtLocation
// Returns an array of npc ids that should appear at
// `locationId` RIGHT NOW. Three sources, in order:
//   1. A location's static `npcs` array — npcs with no
//      schedule at all always show up this way.
//   2. `schedule[timeOfDay]` — job-based placement, used for
//      morning/noon (and any period an npc's schedule names
//      directly, like the Secretary always being at the Town
//      Hall in the morning). This is WORK: where their job puts
//      them.
//   3. For dusk/night, if the schedule doesn't already name a
//      place, a PERSONALITY-driven evening location computed
//      once per dusk transition (see computeEveningLocations
//      below) — this is where they choose to spend their own
//      time, not where their job sends them.
function getNpcsAtLocation(locationId, state) {
  // A room belongs to its building: whoever is scheduled at the
  // tent is in the tent's map room too.
  if (typeof getPlaceKind === "function" && getPlaceKind(locationId) === "room") {
    return getNpcsAtLocation(getPlaceParent(locationId), state);
  }
  const staticNpcIds = locations[locationId].npcs || [];

  const scheduledNpcIds = Object.keys(npcs).filter((npcId) => {
    const npc = npcs[npcId];
    if (!npc.classId) return false;

    if (npc.schedule && npc.schedule[state.timeOfDay]) {
      return npc.schedule[state.timeOfDay] === locationId;
    }
    // No explicit schedule entry for this period — for evening
    // periods, fall back to their computed personal location.
    if (state.timeOfDay === "dusk" || state.timeOfDay === "night") {
      return getEveningLocation(state, npcId) === locationId;
    }
    return false;
  });

  const combined = staticNpcIds.slice();
  scheduledNpcIds.forEach((npcId) => {
    if (!combined.includes(npcId)) combined.push(npcId);
  });

  return combined.filter((npcId) => {
    if (!isInParty(state, npcId)) return true;
    return locationId === state.location;
  }).concat(
    locationId === state.location
      ? state.party.filter((npcId) => !combined.includes(npcId))
      : []
  );
}

// FUNCTION: getHomeLocation
// Where someone sleeps by default. Before Housing exists at
// all, that's the barracks (just the town centre) — once
// Housing is built to any level, home becomes the Residences.
function getHomeLocation(state, npcId) {
  return getBuildingLevel(state, "housing") >= 1 ? "residences" : "townHub";
}

// FUNCTION: getEveningLocation
// The STABLE (not re-rolled every render) place someone chooses
// to spend dusk/night, computed once per transition into dusk —
// see computeEveningLocations. Falls back to home if nothing has
// been computed yet (e.g. right after this npc first appears).
function getEveningLocation(state, npcId) {
  if (!state.npcEvening || !state.npcEvening[npcId]) return getHomeLocation(state, npcId);
  return state.npcEvening[npcId][state.timeOfDay] || getHomeLocation(state, npcId);
}

// FUNCTION: computeEveningLocations
// Rolls everyone's dusk/night location ONCE, at the moment the
// clock enters dusk — never mid-period, which is what keeps
// someone from teleporting between renders. Sociable people
// (high ally-sense) gravitate to the tavern if one exists;
// otherwise, and for nearly everyone at night, home wins. A
// small, seeded-once chance lets a very social character still
// be out at night — the "rare exception," not the rule.
function computeEveningLocations(state) {
  state.npcEvening = state.npcEvening || {};

  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;

    const home = getHomeLocation(state, npcId);
    const stats = getAiStats(state, npcId);
    const tavernExists = !!locations.tavern;

    const dusk = (stats.allySense >= 55 && tavernExists) ? "tavern" : home;
    // Night mostly means home. Only a genuinely social person
    // gets a rare (20%) chance to still be out, and that chance
    // is rolled once here, not re-checked every render.
    const night = (stats.allySense >= 75 && tavernExists && Math.random() < 0.2) ? "tavern" : home;

    state.npcEvening[npcId] = { dusk: dusk, night: night };
  });
}

// WHERE TO TAKE THIS NEXT: give scheduled npcs per-period
// flavor text, e.g. a `scheduleText` object mirroring `schedule`,
// read by a dialogue "start" node the same "function instead of
// plain value" way `text`/`next`/`choices` already work.
