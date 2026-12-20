// ===========================================================
// SYSTEM: PASSIVE PRODUCTION
// ===========================================================
// Buildings that logically MAKE something now make it every day,
// without anyone being assigned or an expedition being run. This
// is what turns the colony from a place you spend resources into
// a place that generates them — the difference between a camp
// and a settlement.
//
// EVERY passive output is declared as an effect on the building
// (data/buildings.js), so adding a new producer needs no code
// here: name the effect `passiveX` and add X to the table below.
// ===========================================================

// Which passive effect feeds which resource or material.
// `resource` entries go to state.resources (and respect storage
// caps); `item` entries go to the inventory as craftable stock.
const PASSIVE_OUTPUTS = {
  passiveFood:  { kind: "resource", target: "food" },
  passiveWood:  { kind: "resource", target: "wood" },
  passiveStone: { kind: "resource", target: "stone" },
  passiveIron:  { kind: "resource", target: "iron" },
  passiveCloth: { kind: "item", target: "spunCloth" },
  passiveHerbs: { kind: "item", target: "driedHerbs" }
};

// FUNCTION: getPassiveOutput
// Total daily output of one passive effect across every building
// in a FOUNDED district. A building in a district you haven't
// founded contributes nothing, since it doesn't exist yet.
function getPassiveOutput(state, effectName) {
  let total = 0;
  Object.keys(buildings).forEach((buildingId) => {
    if (!isDistrictUnlocked(state, buildings[buildingId].district)) return;
    total += getBuildingEffect(state, buildingId, effectName);
  });
  return total;
}

// FUNCTION: describeProduction
// Everything the colony currently makes per day — used by the
// production summary screen so the player can see where their
// income actually comes from.
function describeProduction(state) {
  const lines = [];
  Object.keys(PASSIVE_OUTPUTS).forEach((effectName) => {
    const amount = getPassiveOutput(state, effectName);
    if (amount <= 0) return;
    const output = PASSIVE_OUTPUTS[effectName];
    const label = output.kind === "resource"
      ? output.target
      : items[output.target].name;
    lines.push({ label: label, amount: amount, kind: output.kind });
  });
  return lines;
}

// --- Daily production ---
// Runs on the new-day hook alongside food consumption. Ordering
// against consumption doesn't matter mechanically (both are
// simple addition/subtraction), but production landing first
// means a farm can cover that same day's meals.
registerNewDayHook((state) => {
  Object.keys(PASSIVE_OUTPUTS).forEach((effectName) => {
    const amount = getPassiveOutput(state, effectName);
    if (amount <= 0) return;

    const output = PASSIVE_OUTPUTS[effectName];
    if (output.kind === "resource") {
      addResource(state, output.target, amount);
    } else {
      for (let i = 0; i < amount; i++) state.inventory.push(output.target);
    }
  });

  const made = describeProduction(state);
  if (made.length > 0) {
    reportDayEvent(state, "work",
      "Produced: " + made.map((l) => `${l.amount} ${l.label}`).join(", ") + ".");
  }
});
