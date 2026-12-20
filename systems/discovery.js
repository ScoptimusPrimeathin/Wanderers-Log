// ===========================================================
// SYSTEM: DISCOVERY
// ===========================================================
// Tracks which items the colony has ever actually SEEN. A recipe
// stays hidden until every material it calls for is known, and a
// known-but-unheld material shows as "?????".
//
// WHY: a crafting list containing everything in the game is a
// wall of things you can't make, and reading it teaches you
// nothing about where to go. A list that grows as you bring
// things home turns each new drop into a small reveal.
// ===========================================================

state.seenItems = state.seenItems || {};

// FUNCTION: markItemSeen
// Called wherever an item enters the player's awareness — loot,
// gathering, crafting output, gifts.
function markItemSeen(state, itemId) {
  if (state.seenItems[itemId]) return false;
  state.seenItems[itemId] = true;
  return true;
}

function hasSeenItem(state, itemId) {
  return state.seenItems[itemId] === true;
}

// FUNCTION: describeMaterial
// A material's name if known, otherwise a blank. Showing the
// SHAPE of what's missing ("????? x3") tells the player a recipe
// exists and needs something they haven't found, without saying
// what or where.
function describeMaterial(state, itemId) {
  return hasSeenItem(state, itemId) ? items[itemId].name : "?????";
}

// FUNCTION: isRecipeDiscovered
// A recipe appears once ANY of its materials has been seen —
// enough to hint at it — and shows unknown components masked.
function isRecipeDiscovered(state, recipeId) {
  const recipe = recipes[recipeId];
  if (!recipe) return false;
  const mats = Object.keys(recipe.materials || {});
  if (mats.length === 0) return true;
  return mats.some((m) => hasSeenItem(state, m));
}

// FUNCTION: getWorkshopRecipes
// Everything belonging to one workshop that the player knows
// about at all.
function getWorkshopRecipes(state, workshopId) {
  return Object.keys(recipes).filter((rid) =>
    (recipes[rid].workshop || "forge") === workshopId
    && items[recipes[rid].produces]
    && isRecipeDiscovered(state, rid));
}

// FUNCTION: getRecipeCategory
// Which sub-list a recipe belongs in. Driven by what it makes,
// so a new item lands in the right place with no extra data.
function getRecipeCategory(state, recipeId) {
  const produced = items[recipes[recipeId].produces];
  if (!produced) return "Other";
  const slots = getItemSlots(produced.id);
  if (slots.indexOf("weapon") !== -1) return "Weapons";
  if (slots.indexOf("accessory") !== -1) return "Accessories";
  if (slots.length > 0) return "Armour";
  if (produced.type === "consumable") return "Consumables";
  return "Other";
}

const RARITY_ORDER = { common: 0, uncommon: 1, rare: 2, legendary: 3 };

// --- Seeing things ---
// Anything added to the inventory becomes known. Hooked here
// rather than at each call site so nothing can be missed.
function seeInventory(state) {
  state.inventory.forEach((id) => markItemSeen(state, id));
  EQUIPMENT_SLOTS.forEach(() => {});
  Object.keys(state.equipment || {}).forEach((npcId) => {
    Object.keys(state.equipment[npcId] || {}).forEach((slot) => {
      if (state.equipment[npcId][slot]) markItemSeen(state, state.equipment[npcId][slot]);
    });
  });
}

registerNewDayHook((state) => { seeInventory(state); });
