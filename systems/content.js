// ===========================================================
// SYSTEM: CUSTOM CONTENT
// ===========================================================
// Lets content be authored IN GAME and stored in the save,
// overlaying the base data files without editing them.
//
// HOW IT WORKS: every content type is a plain object keyed by id
// (`monsters`, `items`, `npcs`...). Custom entries are merged
// over the base at load. A custom entry with a NEW id adds
// content; one reusing an existing id overrides it.
//
// WHY THIS IS CHEAP: the whole codebase already reads content
// through those globals. Nothing needs to know an entry was
// authored rather than shipped.
//
// THE LIMIT: fields holding FUNCTIONS (a location's dynamic
// description, a dialogue choice's effect) can't be authored in
// a form. Those use declarative descriptors instead — see
// applyEffectDescriptor below — which the engine interprets.
// ===========================================================

state.customContent = state.customContent || {};

// Which globals can be extended, and what the editor calls them.
const CONTENT_TARGETS = {
  monsters: () => monsters,
  items: () => items,
  npcs: () => npcs,
  buildings: () => buildings,
  skills: () => skills
};

// FUNCTION: applyCustomContent
// Merges everything authored into the live globals. Called once
// at startup, before the first render.
function applyCustomContent(state) {
  Object.keys(state.customContent).forEach((typeId) => {
    const target = CONTENT_TARGETS[typeId];
    if (!target) return;
    const live = target();
    Object.keys(state.customContent[typeId]).forEach((entryId) => {
      live[entryId] = JSON.parse(JSON.stringify(state.customContent[typeId][entryId]));
    });
  });

  // Expand authored taste categories into concrete items. Runs
  // after the merge so custom items are eligible.
  Object.keys(npcs).forEach((npcId) => {
    if (npcs[npcId].likeGroups) resolveTasteGroups(state, npcId);
  });
}

// FUNCTION: resolveTasteGroups
// Expands an NPC's authored taste CATEGORIES into concrete item
// ids. Authoring "likes jewellery" is far more maintainable than
// hand-picking items — and because membership is computed, a
// newly created necklace joins the category automatically.
//
// Selection is seeded off the npc id so it's stable: the same
// person always likes the same things across sessions.
function resolveTasteGroups(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || !npc.likeGroups) return;

  const pickFrom = (groupIds, count, seedOffset) => {
    const pool = [];
    (groupIds || []).forEach((gId) => {
      const group = itemGroups[gId];
      if (!group) return;
      Object.keys(items).forEach((itemId) => {
        if (group.test(items[itemId]) && pool.indexOf(itemId) === -1) pool.push(itemId);
      });
    });
    pool.sort();
    // Deterministic pseudo-shuffle from the npc's name.
    let seed = seedOffset;
    for (let i = 0; i < npcId.length; i++) seed += npcId.charCodeAt(i);
    const picked = [];
    for (let i = 0; i < Math.min(count, pool.length); i++) {
      seed = (seed * 1103515245 + 12345) % 2147483647;
      const idx = Math.abs(seed) % pool.length;
      const choice = pool.splice(idx, 1)[0];
      if (choice) picked.push(choice);
    }
    return picked;
  };

  // Caps so a character's taste stays legible rather than
  // becoming a list nobody reads.
  const MAX_TASTES = 6;

  const likes = (npc.trueLikes || []).concat(
    pickFrom(npc.likeGroups, npc.likeCount || 3, 17));

  // Dislikes are drawn symmetrically, then filtered so nothing
  // is both liked and disliked — if the roll collides, it draws
  // more until it has enough distinct picks or runs out.
  const rawDislikes = (npc.trueDislikes || []).concat(
    pickFrom(npc.dislikeGroups, (npc.dislikeCount || 2) + 3, 91));
  const dislikes = rawDislikes.filter((id) => likes.indexOf(id) === -1);

  npc.trueLikes = dedupe(likes).slice(0, MAX_TASTES);
  npc.trueDislikes = dedupe(dislikes).slice(0, Math.min(npc.dislikeCount || 2, MAX_TASTES));
}

function dedupe(list) {
  const seen = [];
  list.forEach((x) => { if (seen.indexOf(x) === -1) seen.push(x); });
  return seen;
}

// FUNCTION: saveCustomEntry
function saveCustomEntry(state, typeId, entryId, data) {
  if (!state.customContent[typeId]) state.customContent[typeId] = {};
  state.customContent[typeId][entryId] = data;

  const target = CONTENT_TARGETS[typeId];
  if (target) target()[entryId] = JSON.parse(JSON.stringify(data));
  return true;
}

// FUNCTION: deleteCustomEntry
// Only removes things the player authored. A base-game entry
// that was overridden reverts to its original on next load
// rather than vanishing.
function deleteCustomEntry(state, typeId, entryId) {
  if (!state.customContent[typeId]) return false;
  delete state.customContent[typeId][entryId];
  return true;
}

function isCustomEntry(state, typeId, entryId) {
  return !!(state.customContent[typeId] && state.customContent[typeId][entryId]);
}

// ===========================================================
// EFFECT DESCRIPTORS
// ===========================================================
// The answer to "how do you author a function in a form".
// Instead of writing code, an author picks an effect type and
// fills in its arguments; the engine interprets it at runtime.
// Anything not expressible here still supports a hand-written
// function in the data files.
// ===========================================================

const EFFECT_TYPES = {
  spendGold:      { label: "Costs gold", args: [{ key: "amount", type: "number", label: "Amount" }] },
  giveGold:       { label: "Gives gold", args: [{ key: "amount", type: "number", label: "Amount" }] },
  giveItem:       { label: "Gives an item", args: [{ key: "item", type: "ref", ref: "items", label: "Item" }] },
  takeItem:       { label: "Takes an item", args: [{ key: "item", type: "ref", ref: "items", label: "Item" }] },
  changeRegard:   { label: "Changes how they feel about you",
                    args: [{ key: "amount", type: "number", label: "Amount (can be negative)" }] },
  setFlag:        { label: "Sets a story flag", args: [{ key: "flag", type: "text", label: "Flag name" }] },
  advanceTime:    { label: "Passes time", args: [{ key: "steps", type: "number", label: "Periods" }] },
  healParty:      { label: "Heals everyone", args: [{ key: "amount", type: "number", label: "Amount" }] }
};

// FUNCTION: applyEffectDescriptor
// Runs one authored effect. `context.npcId` is supplied when the
// effect belongs to a conversation, so relationship changes know
// who they're about.
function applyEffectDescriptor(state, descriptor, context) {
  context = context || {};
  switch (descriptor.type) {
    case "spendGold":    return spendResource(state, "gold", descriptor.amount);
    case "giveGold":     return addResource(state, "gold", descriptor.amount);
    case "giveItem":     state.inventory.push(descriptor.item); return true;
    case "takeItem": {
      const i = state.inventory.indexOf(descriptor.item);
      if (i !== -1) state.inventory.splice(i, 1);
      return i !== -1;
    }
    case "changeRegard":
      if (!context.npcId) return false;
      adjustRelationship(state, context.npcId, descriptor.amount, "conversation");
      return true;
    case "setFlag":      state.flags[descriptor.flag] = true; return true;
    case "advanceTime":  advanceTime(state, descriptor.steps || 1); return true;
    case "healParty":    healAllNpcs(state, descriptor.amount); return true;
    default: return false;
  }
}

// FUNCTION: runEffects
// Applies a list of descriptors in order. This is what a data
// file uses in place of a hand-written `effect` function.
function runEffects(state, descriptors, context) {
  (descriptors || []).forEach((d) => applyEffectDescriptor(state, d, context));
}
