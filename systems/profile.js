// ===========================================================
// SYSTEM: NPC PROFILES
// ===========================================================
// Tracks what the PLAYER has actually learned about someone, as
// opposed to what's true about them. A character sheet fills in
// through play — gifts reveal tastes, conversation reveals
// history — rather than handing you a complete dossier on
// first meeting.
// ===========================================================

// { npcId: { likes: [itemId], dislikes: [itemId], background: n } }
state.discovered = state.discovered || {};

function getDiscovered(state, npcId) {
  if (!state.discovered[npcId]) {
    state.discovered[npcId] = { likes: [], dislikes: [], background: 0 };
  }
  return state.discovered[npcId];
}

// FUNCTION: recordGiftReaction
// Giving a gift teaches you whether they liked it. Returns a
// short reaction line, and whether this was a new discovery.
function recordGiftReaction(state, npcId, itemId) {
  const npc = npcs[npcId];
  const known = getDiscovered(state, npcId);

  const loves = (npc.trueLikes || []).indexOf(itemId) !== -1;
  const hates = (npc.trueDislikes || []).indexOf(itemId) !== -1;

  let learned = false;
  if (loves && known.likes.indexOf(itemId) === -1) {
    known.likes.push(itemId);
    learned = true;
  } else if (hates && known.dislikes.indexOf(itemId) === -1) {
    known.dislikes.push(itemId);
    learned = true;
  }

  return {
    multiplier: loves ? 1.6 : hates ? 0.4 : 1.0,
    learned: learned,
    reaction: loves
      ? `${npc.firstName || npc.name} turns it over carefully. This one lands.`
      : hates
        ? `${npc.firstName || npc.name} accepts it politely and sets it aside.`
        : `${npc.firstName || npc.name} thanks you.`
  };
}

// FUNCTION: getKnownBackground
// Background entries unlock at regard thresholds, but only ones
// you've actually reached — and they stay unlocked.
function getKnownBackground(state, npcId) {
  const npc = npcs[npcId];
  if (!npc.background) return [];
  const regard = getRelationship(state, npcId);
  return npc.background.filter((entry) => regard >= entry.atRegard).map((entry) => entry.text);
}

// FUNCTION: hasMetNonHuman
// The species field stays hidden until the colony has met
// someone who isn't human — before that it isn't a category
// anyone here thinks in.
function hasMetNonHuman(state) {
  return Object.keys(npcs).some((npcId) =>
    npcs[npcId].species && npcs[npcId].species !== "human"
  );
}

// FUNCTION: describeAge
function describeAge(state, npcId) {
  const npc = npcs[npcId];
  if (!npc.age) return "unknown";
  const birthday = npc.birthday
    ? `${npc.birthday.season} ${npc.birthday.day}`
    : "unrecorded";
  return `${npc.age} — born ${birthday}`;
}


// ===========================================================
// PRONOUNS
// ===========================================================
// Stored as a SET rather than a display string, so text can be
// generated correctly rather than only shown on a sheet. Written
// as an id on the npc (`pronounSet`), expanded here.
// ===========================================================

const PRONOUN_SETS = {
  "he/him":   { subject: "he", object: "him", possessive: "his", reflexive: "himself", plural: false },
  "she/her":  { subject: "she", object: "her", possessive: "her", reflexive: "herself", plural: false },
  "they/them":{ subject: "they", object: "them", possessive: "their", reflexive: "themselves", plural: true },
  "it/its":   { subject: "it", object: "it", possessive: "its", reflexive: "itself", plural: false }
};

// FUNCTION: pronounOf
// `form` is subject / object / possessive / reflexive.
function pronounOf(npcId, form) {
  const npc = npcs[npcId];
  const set = PRONOUN_SETS[npc && npc.pronouns] || PRONOUN_SETS["they/them"];
  return set[form] || set.subject;
}

// FUNCTION: verbFor
// Picks the right conjugation for a pronoun set, so generated
// text reads correctly for singular and plural alike:
//   verbFor(id, "is", "are") -> "is" for she/her, "are" for they/them
function verbFor(npcId, singular, plural) {
  const npc = npcs[npcId];
  const set = PRONOUN_SETS[npc && npc.pronouns] || PRONOUN_SETS["they/them"];
  return set.plural ? plural : singular;
}

// FUNCTION: describeWith
// Fills pronoun tokens in authored text, so an author writes
// "{They} {are} watching {their} footing" once and it reads
// correctly for anyone.
function describeWith(npcId, template) {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return template
    .replace(/\{They\}/g, cap(pronounOf(npcId, "subject")))
    .replace(/\{they\}/g, pronounOf(npcId, "subject"))
    .replace(/\{Them\}/g, cap(pronounOf(npcId, "object")))
    .replace(/\{them\}/g, pronounOf(npcId, "object"))
    .replace(/\{Their\}/g, cap(pronounOf(npcId, "possessive")))
    .replace(/\{their\}/g, pronounOf(npcId, "possessive"))
    .replace(/\{themselves\}/g, pronounOf(npcId, "reflexive"))
    .replace(/\{are\}/g, verbFor(npcId, "is", "are"))
    .replace(/\{have\}/g, verbFor(npcId, "has", "have"))
    .replace(/\{s\}/g, verbFor(npcId, "s", ""));
}
