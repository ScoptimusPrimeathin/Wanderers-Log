// ===========================================================
// SYSTEM: DISTRICTS
// ===========================================================
// Turns a district's building levels into the prose the player
// reads, and handles founding new districts.
//
// Nothing here knows about "The Landing" or "Artisan Row"
// specifically — it all works off data/districts.js and the
// `district` tag on each building. A new wing of the colony is
// therefore pure data.
// ===========================================================

// Which districts the colony has founded so far.
state.districts = state.districts || {};

// Seed the starting districts. Same "only if absent" pattern as
// the other systems, so loading a save never resets progress.
Object.keys(districts).forEach((districtId) => {
  if (state.districts[districtId] === undefined) {
    state.districts[districtId] = districts[districtId].unlockedFromStart === true;
  }
});

// FUNCTION: isDistrictUnlocked
function isDistrictUnlocked(state, districtId) {
  return state.districts[districtId] === true;
}

// FUNCTION: getDistrictBuildings
// Reads the `district` tag off each building, so a district's
// contents live in ONE place (data/buildings.js) rather than
// being listed twice and drifting apart.
function getDistrictBuildings(districtId) {
  return Object.keys(buildings).filter((id) => buildings[id].district === districtId);
}

// FUNCTION: getDistrictAverageLevel
// The number that decides which tier of description applies.
function getDistrictAverageLevel(state, districtId) {
  const ids = getDistrictBuildings(districtId);
  if (ids.length === 0) return 0;

  // `.reduce()` walks an array accumulating a single value —
  // here, summing every building's level. The 0 at the end is
  // the starting total.
  const total = ids.reduce((sum, id) => sum + getBuildingLevel(state, id), 0);
  return total / ids.length;
}

// FUNCTION: pickTier
// Walks tiers low-to-high, keeping the last one whose
// minAverage the district has reached.
function pickTier(state, districtId) {
  const district = districts[districtId];
  const average = getDistrictAverageLevel(state, districtId);

  let chosen = district.tiers[0];
  district.tiers.forEach((tier) => {
    if (average >= tier.minAverage) chosen = tier;
  });
  return chosen;
}

// FUNCTION: getStandoutAndLacking
// Finds the best and worst developed buildings in a district,
// but only reports them when there's a real SPREAD — if
// everything is level 2, nothing stands out and nothing is
// lacking, and saying otherwise would be noise.
function getStandoutAndLacking(state, districtId) {
  const ids = getDistrictBuildings(districtId);
  if (ids.length < 2) return { standout: null, lacking: null };

  let best = ids[0];
  let worst = ids[0];
  ids.forEach((id) => {
    if (getBuildingLevel(state, id) > getBuildingLevel(state, best)) best = id;
    if (getBuildingLevel(state, id) < getBuildingLevel(state, worst)) worst = id;
  });

  // A gap of at least 2 levels is what counts as noteworthy.
  const gap = getBuildingLevel(state, best) - getBuildingLevel(state, worst);
  if (gap < 2) return { standout: null, lacking: null };

  return { standout: best, lacking: worst };
}

// FUNCTION: fillSlots
// Replaces {tokens} in a tier's text. Any {buildingId} becomes
// that building's `shorts` phrase for its current level;
// {standout} and {lacking} become the notable ones.
function fillSlots(state, districtId, text) {
  const notable = getStandoutAndLacking(state, districtId);

  // Replace {standout} / {lacking} first, mapping them onto a
  // real building id so the generic replacement below handles
  // the actual phrase lookup.
  text = text.replace(/\{standout\}/g, notable.standout ? `{${notable.standout}}` : "one of the works");
  text = text.replace(/\{lacking\}/g, notable.lacking ? `{${notable.lacking}}` : "another");

  // Now swap every {buildingId} for its current short phrase.
  // The regex captures whatever is inside the braces, and the
  // replacer function looks it up.
  text = text.replace(/\{(\w+)\}/g, (whole, buildingId) => {
    const info = buildings[buildingId];
    if (!info || !info.shorts) return whole; // unknown token: leave it visible so the typo is obvious
    return info.shorts[getBuildingLevel(state, buildingId)];
  });

  // A slot at the start of a sentence would otherwise read
  // "a ring of brush and stakes marks the edge" with a
  // lowercase opening. This capitalizes the first letter after
  // any sentence break (start of text, or after . ! ?).
  return text.replace(/(^|[.!?]\s+)([a-z])/g, (whole, prefix, letter) => prefix + letter.toUpperCase());
}

// FUNCTION: describeDistrict
// The function a location's `description` calls. Tier text
// first, then automatic callouts for anything notably ahead of
// or behind the rest — which is what makes an excellent forge
// beside a neglected trading post read correctly.
function describeDistrict(state, districtId) {
  const tier = pickTier(state, districtId);
  let text = fillSlots(state, districtId, tier.text);

  const notable = getStandoutAndLacking(state, districtId);

  // Only append these if the tier text didn't already use the
  // tokens inline — otherwise the same building gets mentioned
  // twice in one paragraph.
  const usedInline = tier.text.indexOf("{standout}") !== -1 || tier.text.indexOf("{lacking}") !== -1;

  if (!usedInline && notable.standout) {
    const standoutPhrase = buildings[notable.standout].shorts[getBuildingLevel(state, notable.standout)];
    const lackingPhrase = buildings[notable.lacking].shorts[getBuildingLevel(state, notable.lacking)];
    text += `\n\nThe difference is hard to miss: ${standoutPhrase}, and a stone's throw away, ${lackingPhrase}.`;
  }

  return text;
}

// FUNCTION: foundDistrict
// Pays the cost and unlocks a district. Returns true/false, the
// same pattern as spendResource and startJob.
function foundDistrict(state, districtId) {
  const district = districts[districtId];
  if (!district || isDistrictUnlocked(state, districtId)) return false;
  const cost = Math.round(district.foundingCost * getMilestoneEffect(state, "districtCostMultiplier", 1));
  if (!spendResource(state, "gold", cost)) return false;

  state.districts[districtId] = true;
  return true;
}

// --- Daily trade income from artisan buildings ---
// Any building anywhere with a `tradeIncome` effect contributes,
// so a future district can add income just by defining that
// effect — this hook never needs updating.
registerNewDayHook((state) => {
  let income = 0;
  Object.keys(buildings).forEach((buildingId) => {
    if (!isDistrictUnlocked(state, buildings[buildingId].district)) return;
    income += getBuildingEffect(state, buildingId, "tradeIncome");
  });
  if (income > 0) addResource(state, "gold", income);
});
