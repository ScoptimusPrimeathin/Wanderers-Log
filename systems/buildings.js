// ===========================================================
// SYSTEM: BUILDINGS
// ===========================================================
// The lookup layer between colony infrastructure and every
// system that benefits from it. Nothing outside this file
// reads building LEVELS directly — they ask for an EFFECT by
// name instead. That means rebalancing (or adding a whole new
// building) happens purely in data/buildings.js.
// ===========================================================

state.buildings = state.buildings || {};

// FUNCTION: getBuildingLevel
// 0 means "not built yet" — which is a real state with its own
// description and effects, not an absence.
function getBuildingLevel(state, buildingId) {
  return state.buildings[buildingId] || 0;
}

state.subUpgrades = state.subUpgrades || {}; // { buildingId: [subId, ...] }

// FUNCTION: getBuildingName
// What the player calls this place. Levels are HIDDEN — the
// building simply becomes a different thing as it develops.
function getBuildingName(state, buildingId) {
  const info = buildings[buildingId];
  if (!info.levelNames) return info.name;
  return info.levelNames[getBuildingLevel(state, buildingId)];
}

function hasSubUpgrade(state, buildingId, subId) {
  return (state.subUpgrades[buildingId] || []).includes(subId);
}

// FUNCTION: buySubUpgrade
function buySubUpgrade(state, buildingId, subId) {
  const sub = buildings[buildingId].subUpgrades[subId];
  if (!sub || hasSubUpgrade(state, buildingId, subId)) return false;
  if (getBuildingLevel(state, buildingId) < sub.requiresLevel) return false;
  if (!spendResource(state, "gold", sub.cost)) return false;

  if (!state.subUpgrades[buildingId]) state.subUpgrades[buildingId] = [];
  state.subUpgrades[buildingId].push(subId);
  return true;
}

// FUNCTION: getBuildingEffect
// The function everything else calls. Returns 0 rather than
// undefined for a missing effect, so callers can do arithmetic
// on the result without guarding every time.
function getBuildingEffect(state, buildingId, effectName) {
  const info = buildings[buildingId];
  if (!info || !info.effects) return 0;

  const level = getBuildingLevel(state, buildingId);
  const atLevel = info.effects[level] || {};
  let total = atLevel[effectName] || 0;

  // Sub-upgrades stack ON TOP of the level's own effect.
  (state.subUpgrades[buildingId] || []).forEach((subId) => {
    const sub = info.subUpgrades && info.subUpgrades[subId];
    if (sub && sub.effect && sub.effect[effectName]) total += sub.effect[effectName];
  });
  return total;
}

// FUNCTION: getBuildingDescription
function getBuildingDescription(state, buildingId) {
  const info = buildings[buildingId];
  return info.descriptions[getBuildingLevel(state, buildingId)];
}

// --- Overnight recovery from camp defenses ---
// A safer camp means better sleep. This is the palisade's
// mechanical payoff, applied automatically each new day.
registerNewDayHook((state) => {
  const heal = getBuildingEffect(state, "palisade", "overnightHeal");
  if (heal > 0) healAllNpcs(state, heal);
});
