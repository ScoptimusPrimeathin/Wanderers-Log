// ===========================================================
// SYSTEM: RELATIONSHIPS
// ===========================================================
// Tracks how much each NPC likes the player. Since traits were
// added, affection gains are no longer a flat number — every
// gain names its SOURCE ("gift", "conversation", "combat"...),
// and systems/traits.js multiplies it based on the NPC's
// personality. A materialistic NPC gains double from gifts and
// half from small talk, without this file needing to know
// anything about what "materialistic" means.
// ===========================================================

state.relationships = state.relationships || {};

// FUNCTION: adjustRelationship
// `source` is optional and defaults to "conversation" — so any
// older call written before traits existed still works, it just
// gets treated as ordinary talk.
//
// Returns the amount ACTUALLY applied after trait modifiers, so
// callers can show the player "+4" instead of the raw "+2" when
// a trait amplified it.
// Tier thresholds, in ascending order. Crossing one is the ONLY
// time the player is told anything about a relationship — raw
// point values are deliberately never shown, because watching a
// number tick turns a relationship into a progress bar.
// Thresholds widen sharply. Getting someone from wary to
// acquainted is a few good conversations; getting them to
// devoted should take most of a playthrough. The old curve got
// there in about a third of the time.
const RELATIONSHIP_TIERS = [
  { at: 0,   name: "Wary" },
  { at: 6,   name: "Acquainted", crossing: "{name} seems more at ease around you." },
  { at: 20,  name: "Friendly",   crossing: "{name} is beginning to trust you." },
  { at: 48,  name: "Close",      crossing: "{name} counts you as someone worth having around." },
  { at: 95,  name: "Devoted",    crossing: "{name} would follow you into anything." }
];

// FUNCTION: tierFor
function tierFor(value) {
  let tier = RELATIONSHIP_TIERS[0];
  RELATIONSHIP_TIERS.forEach((t) => { if (value >= t.at) tier = t; });
  return tier;
}

function adjustRelationship(state, npcId, amount, source) {
  source = source || "conversation";

  // getAffectionMultiplier comes from systems/traits.js (the
  // individual's personality). getOrdinanceRelationshipMultiplier
  // comes from systems/ordinances.js (how the WHOLE colony is
  // run) — a generous food ordinance lifts every relationship's
  // growth, a meager one dampens all of them, on top of whatever
  // that person's own traits already do.
  const multiplier = getAffectionMultiplier(state, npcId, source) * getOrdinanceRelationshipMultiplier(state);

  // Math.round keeps affection as whole numbers.
  const applied = Math.round(amount * multiplier);

  const current = state.relationships[npcId] || 0;
  const before = tierFor(current);
  state.relationships[npcId] = current + applied;
  const after = tierFor(state.relationships[npcId]);

  // Report a TIER CHANGE, never a number. Most gains produce no
  // message at all, which is the point — you notice a
  // relationship deepening, not accumulating.
  if (after.at > before.at && after.crossing) {
    return { applied: applied, message: after.crossing.replace("{name}", npcs[npcId].name) };
  }
  return { applied: applied, message: null };
}

// FUNCTION: getRelationship
function getRelationship(state, npcId) {
  return state.relationships[npcId] || 0;
}

// FUNCTION: describeRelationship
// Turns the raw number into a readable tier. Handy for UI and
// for keeping "what counts as high affection" defined in ONE
// place rather than scattered `>= 5` checks across data files.
function describeRelationship(state, npcId) {
  return tierFor(getRelationship(state, npcId)).name;
}

// WHERE TO TAKE THIS NEXT:
// Right now dialogue gates check raw numbers directly
// (`getRelationship(s, "tomBlacksmith") >= 5`). If you find
// yourself tuning those thresholds a lot, consider switching
// those checks to describeRelationship(...) === "Friendly" so
// the tiers above become the single source of truth.
