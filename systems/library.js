// ===========================================================
// SYSTEM: THE LIBRARY
// ===========================================================
// When someone learns a skill that changes how the COLONY works
// — bookkeeping, field medicine, reading people — they write it
// down. The tome stays in the library whether or not that person
// still holds the job, or is even still doing that work.
//
// This is what makes class change safe: a Quartermaster who
// becomes a Hunter doesn't take the colony's accounting practice
// with her. She already wrote it down. Whoever picks up the
// ledgers reads what she left.
//
// Mechanically: town capabilities are COLONY state, not per-NPC
// state. Combat skills stay personal; knowledge is shared.
// ===========================================================

// { unlockName: { author: npcId, day: n } }
state.library = state.library || {};

// MIGRATION: older saves recorded town unlocks only as skill
// tree nodes. Walk everyone's learned nodes once and codify
// anything already earned, so an existing colony doesn't lose
// capabilities it had before the library existed.
if (!state.libraryMigrated) {
  Object.keys(state.skillNodes || {}).forEach((npcId) => {
    if (!npcs[npcId] || !npcs[npcId].classId) return;
    const tree = skillTrees[npcs[npcId].classId];
    if (!tree) return;
    (state.skillNodes[npcId] || []).forEach((nodeId) => {
      const node = tree[nodeId];
      if (!node || !node.townUnlocks) return;
      node.townUnlocks.forEach((unlockName) => {
        if (!state.library[unlockName]) {
          state.library[unlockName] = { author: npcId, day: state.day || 1 };
        }
      });
    });
  });
  state.libraryMigrated = true;
}

// FUNCTION: codify
// Called when a node granting townUnlocks is learned. Records
// the author, which is what the library screen displays — the
// colony's knowledge has a history of who contributed it.
function codify(state, unlockName, authorNpcId) {
  if (state.library[unlockName]) return false; // already written
  state.library[unlockName] = { author: authorNpcId, day: state.day };
  return true;
}

// FUNCTION: libraryHas
// THE question every colony system should ask. Replaces the old
// rosterHasUnlock, which checked whether any CURRENT roster
// member still had the skill — and so would have silently
// revoked colony capabilities on a class change.
function libraryHas(state, unlockName) {
  return state.library[unlockName] !== undefined;
}

// FUNCTION: getWrittenTomes
// Everything codified so far, for the library screen.
function getWrittenTomes(state) {
  return Object.keys(state.library).map((unlockName) => ({
    unlock: unlockName,
    title: TOME_TITLES[unlockName] ? TOME_TITLES[unlockName].title : unlockName,
    description: TOME_TITLES[unlockName] ? TOME_TITLES[unlockName].description : "",
    author: state.library[unlockName].author,
    day: state.library[unlockName].day
  }));
}

// Display names for each town unlock. A skill tree node grants a
// raw unlock string; this is what the colony calls the book.
const TOME_TITLES = {
  fasterCommissions:   { title: "On Efficient Smithing", description: "Wastes less at the forge. Commissioned work finishes sooner." },
  advancedCommissions: { title: "Beyond the Blade", description: "Techniques for work more complex than simple weapons." },
  ruinsteelCommissions:{ title: "Notes on Ruinsteel", description: "What the old builders used, and how it might be worked." },
  cheaperProjects:     { title: "The Colony Ledger", description: "Finds savings in every building project." },
  cheaperDistricts:    { title: "On Laying Ground", description: "How to survey and found a new district for less." },
  viewStatGrowth:      { title: "A Practical Anatomy", description: "How people actually grow with experience." },
  revealTraits:        { title: "On Reading People", description: "The signs by which character can be read." },
  bondChart:           { title: "The Social Map", description: "How the colony's people regard one another." },
  removeTraits:        { title: "On Unsettled Minds", description: "Talking someone out of a habit before it hardens." },
  raisedAffectionCap:  { title: "Deeper Understanding", description: "How far trust can be built, with patience." },
  colonyRecords:       { title: "The Standing Accounts", description: "Exact figures for what the colony consumes and produces." }
};
