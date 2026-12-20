// ===========================================================
// SYSTEM: CRAFTING
// ===========================================================
// Turns monster materials into gear. Gated by forge level, so
// better equipment requires BOTH hunting the right monsters and
// developing the colony — the two progression tracks feed each
// other instead of running separately.
// ===========================================================

function countItem(state, itemId) {
  return state.inventory.filter((id) => id === itemId).length;
}

// FUNCTION: canCraft
// Returns { ok } or { ok:false, reason } so the UI explains
// exactly what's missing rather than greying a row out.
function canCraft(state, recipeId) {
  const recipe = recipes[recipeId];
  if (!recipe) return { ok: false, reason: "No such recipe." };

  const forgeLevel = getBuildingLevel(state, "forge");
  if (forgeLevel < recipe.requiresForgeLevel) {
    // Say it as an upgrade: the place is called "The Forge" at
    // every level, so "Needs The Forge" read as nonsense there.
    return { ok: false, reason: `Improve the forge to ${buildings.forge.levelNames[recipe.requiresForgeLevel]} first (it is ${buildings.forge.levelNames[forgeLevel]} now).` };
  }

  // Recipes can require ANY building at a level, not just the
  // forge — the tailor and alchemist gate their own goods.
  if (recipe.requiresBuilding) {
    const shortfall = Object.keys(recipe.requiresBuilding).find(
      (bId) => getBuildingLevel(state, bId) < recipe.requiresBuilding[bId]
    );
    if (shortfall) {
      const needLevel = recipe.requiresBuilding[shortfall];
      const b = buildings[shortfall];
      return { ok: false, reason: `Improve the ${b.name.toLowerCase()} to ${b.levelNames[needLevel]} first (it is ${b.levelNames[getBuildingLevel(state, shortfall)] || "not built"} now).` };
    }
  }

  const missingMat = Object.keys(recipe.materials).find(
    (m) => countItem(state, m) < recipe.materials[m]
  );
  if (missingMat) {
    return { ok: false, reason: `Needs ${recipe.materials[missingMat]} ${items[missingMat].name}.` };
  }

  const missingRes = Object.keys(recipe.resources || {}).find(
    (r) => (state.resources[r] || 0) < recipe.resources[r]
  );
  if (missingRes) {
    return { ok: false, reason: `Needs ${recipe.resources[missingRes]} ${missingRes}.` };
  }
  return { ok: true };
}

// FUNCTION: getWarpChance
// Odds a craft comes out warped. Falls as the workshop improves,
// so early gear is a gamble and a developed colony is reliable —
// but it never reaches zero, because the possibility of a
// surprise is the interesting part.
function getWarpChance(state, recipe, makerId) {
  const workshop = recipe.requiresBuilding
    ? Math.max.apply(null, Object.keys(recipe.requiresBuilding).map((b) => getBuildingLevel(state, b)))
    : getBuildingLevel(state, "forge");
  let base = 0.22 - workshop * 0.04;

  // A Steady Apron on whoever is doing the work. Someone dressed
  // for the job spoils fewer pieces — which makes work clothes
  // matter without touching a single output number.
  if (makerId) base -= getArmourEffect(state, makerId, "warpResist");

  return Math.max(0.02, base);
}

// FUNCTION: getCraftMaker
// Whoever in the colony is best dressed for this recipe's
// workshop. Crafting isn't assigned to a person, so this picks
// the one whose gear would actually help.
function getCraftMaker(state, recipe) {
  const candidates = Object.keys(npcs).filter((id) => npcs[id].classId);
  let best = null, bestScore = -1;
  candidates.forEach((npcId) => {
    const score = getArmourEffect(state, npcId, "warpResist")
      + getArmourEffect(state, npcId, "materialRecovery");
    if (score > bestScore) { bestScore = score; best = npcId; }
  });
  return best;
}

// FUNCTION: rollWarp
// Picks which way a craft went wrong. `inspired` is rare and
// good, so the gamble genuinely cuts both ways.
function rollWarp() {
  const ids = Object.keys(armourWarps);
  const common = ids.filter((id) => !armourWarps[id].rare);
  const rare = ids.filter((id) => armourWarps[id].rare);

  if (rare.length > 0 && Math.random() < 0.12) {
    return rare[Math.floor(Math.random() * rare.length)];
  }
  return common[Math.floor(Math.random() * common.length)];
}

// FUNCTION: getWarpedItemId
// Warped pieces are registered as their own item, keyed by base
// and warp — so two Overworked Pelt Cloaks are the same thing
// and stack in the inventory, rather than every craft producing
// a unique snowflake the save has to track separately.
function getWarpedItemId(baseItemId, warpId) {
  return baseItemId + "__" + warpId;
}

// FUNCTION: registerWarpedItem
// Builds the warped variant if it doesn't exist yet, applying
// the warp's stat shift to a copy of the base.
function registerWarpedItem(state, baseItemId, warpId) {
  const id = getWarpedItemId(baseItemId, warpId);
  if (items[id]) return id;

  const base = items[baseItemId];
  const warp = armourWarps[warpId];
  const variant = JSON.parse(JSON.stringify(base));

  variant.id = id;
  variant.name = warp.prefix + " " + base.name;
  variant.warpedFrom = baseItemId;
  variant.warpId = warpId;

  Object.keys(warp.shift).forEach((stat) => {
    const key = stat + "Bonus";
    variant[key] = Math.max(0, (variant[key] || 0) + warp.shift[stat]);
  });

  items[id] = variant;
  // Persist it so the variant survives a reload.
  if (!state.customContent.items) state.customContent.items = {};
  state.customContent.items[id] = variant;
  return id;
}

// FUNCTION: craft
// Returns { ok, itemId, warped, warp } so the UI can report what
// actually came out of the workshop.
function craft(state, recipeId) {
  if (!canCraft(state, recipeId).ok) return { ok: false };
  const recipe = recipes[recipeId];

  Object.keys(recipe.materials).forEach((matId) => {
    for (let i = 0; i < recipe.materials[matId]; i++) {
      state.inventory.splice(state.inventory.indexOf(matId), 1);
    }
  });
  Object.keys(recipe.resources || {}).forEach((r) => {
    spendResource(state, r, recipe.resources[r]);
  });

  // Only ARMOUR warps — a tonic either works or it doesn't.
  const maker = getCraftMaker(state, recipe);

  // Measured Cut sometimes hands materials back.
  const recovery = maker ? getArmourEffect(state, maker, "materialRecovery") : 0;
  if (recovery > 0) {
    Object.keys(recipe.materials).forEach((matId) => {
      for (let i = 0; i < recipe.materials[matId]; i++) {
        if (Math.random() < recovery) state.inventory.push(matId);
      }
    });
  }

  const isArmour = getItemSlots(recipe.produces).length > 0;
  if (isArmour && Math.random() < getWarpChance(state, recipe, maker)) {
    const warpId = rollWarp();
    const warpedId = registerWarpedItem(state, recipe.produces, warpId);
    state.inventory.push(warpedId);
    return { ok: true, itemId: warpedId, warped: true, warp: armourWarps[warpId] };
  }

  state.inventory.push(recipe.produces);
  return { ok: true, itemId: recipe.produces, warped: false };
}
