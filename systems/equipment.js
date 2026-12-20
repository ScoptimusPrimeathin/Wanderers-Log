// ===========================================================
// SYSTEM: EQUIPMENT
// ===========================================================
// MULTI-SLOT ARMOUR. A piece declares `slots: [...]` — one entry
// for most things, several for anything oversized. An overcoat
// occupying both outer layers means wearing it costs you the
// lower-outer slot too, which is the whole point: coverage
// versus flexibility.
//
// Slots are stored one key per slot, all pointing at the same
// item id when a piece spans several. That keeps "what is in
// this slot" a single lookup while still letting one garment
// fill more than one.
// ===========================================================

// Order matters — this is display order head to foot.
const EQUIPMENT_SLOTS = [
  "weapon", "head", "upperOuter", "upperInner",
  "lowerOuter", "lowerInner", "feet", "accessory"
];

const ARMOUR_SLOTS = ["head", "upperOuter", "upperInner", "lowerOuter", "lowerInner", "feet"];

const SLOT_LABELS = {
  weapon: "Weapon", head: "Head",
  upperOuter: "Upper Outer", upperInner: "Upper Inner",
  lowerOuter: "Lower Outer", lowerInner: "Lower Inner",
  feet: "Feet", accessory: "Accessory"
};

const SLOT_ICONS = {
  weapon: "sword", head: "star", upperOuter: "shield", upperInner: "shield",
  lowerOuter: "boot", lowerInner: "boot", feet: "boot", accessory: "star"
};

state.equipment = state.equipment || {};

// FUNCTION: getItemSlots
// Every item's slot list, tolerating the older single `slot`
// field so existing content keeps working.
function getItemSlots(itemId) {
  const item = items[itemId];
  if (!item) return [];
  if (item.slots && item.slots.length) return item.slots;
  return item.slot ? [item.slot] : [];
}

function getEquipped(state, npcId, slot) {
  return (state.equipment[npcId] && state.equipment[npcId][slot]) || null;
}

// FUNCTION: getWornItems
// Distinct items being worn — a two-slot coat appears ONCE, not
// twice. Anything summing bonuses must use this, or a multi-slot
// piece would count its stats for every slot it fills.
function getWornItems(state, npcId) {
  const worn = state.equipment[npcId] || {};
  const seen = [];
  EQUIPMENT_SLOTS.forEach((slot) => {
    if (worn[slot] && seen.indexOf(worn[slot]) === -1) seen.push(worn[slot]);
  });
  return seen;
}

// FUNCTION: getConflicts
// What would have to come off to wear this. Shown BEFORE
// equipping, so an oversized piece never silently strips gear.
function getConflicts(state, npcId, itemId) {
  const needed = getItemSlots(itemId);
  const worn = state.equipment[npcId] || {};
  const displaced = [];
  needed.forEach((slot) => {
    if (worn[slot] && displaced.indexOf(worn[slot]) === -1) displaced.push(worn[slot]);
  });
  return displaced;
}

// FUNCTION: equipItem
// Fills every slot the piece claims, returning anything it
// displaced to the inventory.
function equipItem(state, npcId, itemId) {
  const needed = getItemSlots(itemId);
  if (needed.length === 0) return false;
  if (state.inventory.indexOf(itemId) === -1) return false;

  if (!state.equipment[npcId]) state.equipment[npcId] = {};

  // Take off anything in the way first, whole.
  getConflicts(state, npcId, itemId).forEach((displacedId) => {
    unequipItem(state, npcId, getItemSlots(displacedId)[0]);
  });

  state.inventory.splice(state.inventory.indexOf(itemId), 1);
  needed.forEach((slot) => { state.equipment[npcId][slot] = itemId; });
  return true;
}

// FUNCTION: unequipItem
// Clears EVERY slot the piece occupies, not just the one tapped.
function unequipItem(state, npcId, slot) {
  const worn = state.equipment[npcId];
  if (!worn || !worn[slot]) return false;

  const itemId = worn[slot];
  getItemSlots(itemId).forEach((s) => {
    if (worn[s] === itemId) worn[s] = null;
  });
  state.inventory.push(itemId);
  return true;
}

// FUNCTION: getEquipmentBonus
// Summed across DISTINCT worn items, plus any set bonus.
function getEquipmentBonus(state, npcId, statName) {
  let total = 0;
  const key = statName + "Bonus";
  getWornItems(state, npcId).forEach((itemId) => {
    const item = items[itemId];
    if (item && item[key]) total += item[key];
  });
  total += getSetBonus(state, npcId, statName);
  return total;
}

// FUNCTION: getArmourSkillLevels
// Armour skills STACK. Wearing three pieces with Focus Up gives
// Focus Up 3, and its effect is three times as strong. This is
// what makes a coherent outfit worth assembling rather than just
// wearing the highest-defense piece in every slot.
//
// Returns { skillId: level }. A skill's `maxLevel` caps it, so
// some effects plateau rather than scaling forever.
function getArmourSkillLevels(state, npcId) {
  const levels = {};

  getWornItems(state, npcId).forEach((itemId) => {
    (items[itemId].armourSkills || []).forEach((skillId) => {
      if (!armourSkills[skillId]) return;
      levels[skillId] = (levels[skillId] || 0) + 1;
    });
  });

  // A completed set can grant a level of its own on top.
  Object.keys(armourSets).forEach((setId) => {
    const tier = getActiveSetTier(state, npcId, setId);
    if (tier && tier.grants) {
      levels[tier.grants] = (levels[tier.grants] || 0) + 1;
    }
  });

  // Apply caps.
  Object.keys(levels).forEach((skillId) => {
    const max = armourSkills[skillId].maxLevel;
    if (max && levels[skillId] > max) levels[skillId] = max;
  });

  return levels;
}

// FUNCTION: getWornArmourSkills
// Just the ids, for anything that only needs to know what's on.
function getWornArmourSkills(state, npcId) {
  return Object.keys(getArmourSkillLevels(state, npcId));
}

// FUNCTION: getArmourEffect
// THE lookup every other system uses. An effect is its per-level
// value times the level reached, so three Focus Up pieces really
// do give three times the accuracy.
function getArmourEffect(state, npcId, effectName) {
  const levels = getArmourSkillLevels(state, npcId);
  let total = 0;
  Object.keys(levels).forEach((skillId) => {
    const effects = armourSkills[skillId].effects || {};
    if (effects[effectName]) total += effects[effectName] * levels[skillId];
  });
  return total;
}

// FUNCTION: describeArmourSkill
// One skill's current standing, for the armour menu: its level,
// its cap, and what it's actually doing at that level.
function describeArmourSkill(state, npcId, skillId) {
  const level = getArmourSkillLevels(state, npcId)[skillId] || 0;
  const skill = armourSkills[skillId];
  const parts = [];

  Object.keys(skill.effects || {}).forEach((effectName) => {
    const per = skill.effects[effectName];
    const total = per * level;
    parts.push(formatArmourEffect(effectName, total));
  });

  return {
    id: skillId,
    name: skill.name,
    description: skill.description,
    level: level,
    maxLevel: skill.maxLevel || null,
    summary: parts.join(", ")
  };
}

// FUNCTION: formatArmourEffect
// Turns a raw effect total into something readable. Percentage
// effects are stored as fractions and shown as percentages.
// Effects stored as fractions and shown as percentages. A new
// percentage effect MUST be listed here or it displays as a raw
// decimal ("+0.04") in the gear screen.
const PERCENT_EFFECTS = [
  "accuracyPercent", "ambushResist", "critChance", "damagePercent",
  "warpResist", "materialRecovery"
];

function formatArmourEffect(effectName, total) {
  const pretty = humanize(effectName);

  if (PERCENT_EFFECTS.indexOf(effectName) !== -1) {
    return `${pretty} +${Math.round(total * 100)}%`;
  }
  return `${pretty} +${total}`;
}

// ===========================================================
// SET BONUSES
// ===========================================================
// Wearing several pieces sharing a `setId` grants escalating
// bonuses, Monster-Hunter style. Thresholds live on the set.
// ===========================================================

const armourSets = {
  wolfhide: {
    id: "wolfhide", name: "Wolfhide",
    tiers: [
      { pieces: 2, bonuses: { dexterity: 1 }, note: "Moves like the thing it came from." },
      { pieces: 4, bonuses: { dexterity: 2, strength: 2 }, grants: "ashbound",
        note: "Whatever the wolves had, it carries over." }
    ]
  },
  ruinsteel: {
    id: "ruinsteel", name: "Ruinsteel",
    tiers: [
      { pieces: 2, bonuses: { defense: 2 }, note: "Older metal, better metal." },
      { pieces: 4, bonuses: { defense: 3, willpower: 3 }, grants: "ironbacked",
        note: "Whoever built the ruins knew something." }
    ]
  }
};

// FUNCTION: getActiveSetTier
// The highest tier currently satisfied for a given set.
function getActiveSetTier(state, npcId, setId) {
  const set = armourSets[setId];
  if (!set) return null;
  const count = getWornItems(state, npcId)
    .filter((itemId) => items[itemId].setId === setId).length;

  let active = null;
  set.tiers.forEach((tier) => { if (count >= tier.pieces) active = tier; });
  return active;
}

function getSetBonus(state, npcId, statName) {
  let total = 0;
  Object.keys(armourSets).forEach((setId) => {
    const tier = getActiveSetTier(state, npcId, setId);
    if (tier && tier.bonuses[statName]) total += tier.bonuses[statName];
  });
  return total;
}

// FUNCTION: describeWornSets
// For the character sheet — which sets are partially or fully on.
function describeWornSets(state, npcId) {
  const out = [];
  Object.keys(armourSets).forEach((setId) => {
    const count = getWornItems(state, npcId)
      .filter((itemId) => items[itemId].setId === setId).length;
    if (count === 0) return;
    const tier = getActiveSetTier(state, npcId, setId);
    const next = armourSets[setId].tiers.find((t) => t.pieces > count);
    out.push({
      name: armourSets[setId].name,
      count: count,
      active: tier,
      next: next ? next.pieces : null
    });
  });
  return out;
}
