// ===========================================================
// SYSTEM: GATHERING MINIGAMES
// ===========================================================
// A short skill check that decides how well a gathering trip
// goes. Gathering was previously a button that handed you a
// random number, which made work sites feel like vending
// machines rather than places you went.
//
// HOW IT WORKS WITHOUT AN ANIMATION LOOP: the marker is moved by
// a CSS animation of known duration. When the player taps, we
// read the elapsed time and compute where the marker must be.
// No interval, no re-rendering sixty times a second, and it
// stays accurate even if the page stutters.
// ===========================================================

const MINIGAME_TYPES = {
  quarry: {
    id: "quarry",
    name: "Working the face",
    verb: "Strike",
    resource: "stone",
    sweepMs: 1900,
    rounds: 3,
    instruction: "Stone splits clean along its grain. Strike when the marker is in the seam.",
    hitText: "The block comes away whole.",
    missText: "It shatters. Half of that is grit now.",
    perfectText: "It parts like it wanted to."
  },
  woodlot: {
    id: "woodlot",
    name: "Felling",
    verb: "Cut",
    resource: "wood",
    sweepMs: 2200,
    rounds: 3,
    instruction: "Every cut wants to land in the same notch. Time it with the swing.",
    hitText: "The cut bites deep.",
    missText: "The axe skates off the bark.",
    perfectText: "Straight into the notch."
  },
  forage: {
    id: "forage",
    name: "Foraging",
    verb: "Pick",
    resource: "food",
    sweepMs: 1600,
    rounds: 4,
    instruction: "Take the ripe and leave the rest, and there'll be more next season.",
    hitText: "Ripe, and it comes away easily.",
    missText: "Green. That one was a waste.",
    perfectText: "Perfect — and the stem stays on the plant."
  }
};

// FUNCTION: startMinigame
// `onDone(quality)` receives 0..1 — the share of the best
// possible result earned.
function startMinigame(state, typeId, baseAmount, onDoneKey) {
  const type = MINIGAME_TYPES[typeId];
  state.minigame = {
    type: typeId,
    round: 0,
    rounds: type.rounds,
    results: [],
    baseAmount: baseAmount,
    onDoneKey: onDoneKey,
    startedAt: Date.now(),
    // The target band moves each round, so it can't be learned
    // as a single rhythm.
    target: rollTargetBand()
  };
}

// FUNCTION: rollTargetBand
// Where the good zone sits this round, as percentages. A narrow
// inner band is the perfect hit.
function rollTargetBand() {
  const centre = 25 + Math.random() * 50; // never hard against an edge
  return {
    from: centre - 11,
    to: centre + 11,
    perfectFrom: centre - 3.5,
    perfectTo: centre + 3.5
  };
}

// FUNCTION: readMarkerPosition
// Where the marker is right now, derived from elapsed time
// against the CSS animation's known duration. Returns 0..100.
function readMarkerPosition(state) {
  const type = MINIGAME_TYPES[state.minigame.type];
  const elapsed = Date.now() - state.minigame.startedAt;
  const phase = (elapsed % type.sweepMs) / type.sweepMs;

  // The CSS animation runs there-and-back, so the first half of
  // the cycle travels right and the second half travels left.
  return phase < 0.5 ? phase * 200 : (1 - phase) * 200;
}

// FUNCTION: strikeMinigame
// One attempt. Returns the result so the UI can report it.
function strikeMinigame(state) {
  const mg = state.minigame;
  const pos = readMarkerPosition(state);
  const t = mg.target;

  let quality = 0;
  if (pos >= t.perfectFrom && pos <= t.perfectTo) quality = 1;
  else if (pos >= t.from && pos <= t.to) quality = 0.6;
  else quality = 0.15; // a miss still yields something

  mg.results.push({ position: pos, quality: quality });
  mg.round += 1;
  mg.target = rollTargetBand();
  mg.startedAt = Date.now();

  return { quality: quality, position: pos, done: mg.round >= mg.rounds };
}

// FUNCTION: getMinigameYield
// Total earned. A clean run roughly doubles a poor one — enough
// that skill matters, not so much that a bad run is worthless.
function getMinigameYield(state) {
  const mg = state.minigame;
  const avg = mg.results.reduce((s, r) => s + r.quality, 0) / Math.max(1, mg.results.length);
  const multiplier = 0.6 + avg * 0.9;
  return {
    amount: Math.max(1, Math.round(mg.baseAmount * multiplier)),
    average: avg,
    perfect: mg.results.every((r) => r.quality === 1)
  };
}

// ===========================================================
// RARE FINDS — a general gathering feature
// ===========================================================
// Any gathering run can turn up something better than the base
// resource, and the RARE finds are what crafting actually wants.
// Good technique raises the odds, so skill at the minigame
// matters beyond raw quantity.
//
// Miner's Eye raises them further for stone specifically.
// ===========================================================

// Only items that actually exist in data/items.js. Several of
// the first-draft names were invented and silently filtered out,
// which made this return nothing at all.
const RARE_FINDS = {
  quarry: [
    { item: "flint", chance: 0.25 },
    { item: "ironSeam", chance: 0.1 },
    { item: "geode", chance: 0.03 },
    // Ruin metal turns up in the rock too, very rarely.
    { item: "wraithsilver", chance: 0.015 }
  ],
  woodlot: [
    { item: "heartwood", chance: 0.12 }
  ],
  forage: [
    { item: "driedHerbs", chance: 0.2 },
    { item: "healingHerb", chance: 0.08 }
  ]
};

// FUNCTION: rollRareFinds
function rollRareFinds(state, typeId) {
  const table = RARE_FINDS[typeId];
  if (!table) return [];

  const y = getMinigameYield(state);
  // Good technique roughly doubles the odds at the top end.
  let mult = 0.6 + y.average * 0.9;

  // KNOWS THE HEDGEROW — a botanist in the colony finds more.
  if (typeId === "forage") {
    let best = 0;
    Object.keys(state.roster).forEach((id) => {
      if (state.roster[id] && npcs[id]) best = Math.max(best, getNodeRank(state, id, "knowsTheHedgerow"));
    });
    mult *= 1 + best * 0.4;
  }

  // MINER'S EYE — anyone in the colony who knows stone makes the
  // face give up more.
  if (typeId === "quarry") {
    const miners = Object.keys(state.roster).filter((id) =>
      state.roster[id] && npcs[id] && npcs[id].classId === "miner");
    let best = 0;
    miners.forEach((id) => { best = Math.max(best, getNodeRank(state, id, "minersEye")); });
    mult *= 1 + best * 0.4;
  }

  const found = [];
  table.forEach((row) => {
    if (!items[row.item]) return;
    if (Math.random() < row.chance * mult) {
      state.inventory.push(row.item);
      markItemSeen(state, row.item);
      found.push(row.item);
    }
  });
  return found;
}

// FUNCTION: describeMinigameRun
function describeMinigameRun(state) {
  const y = getMinigameYield(state);
  if (y.perfect) return "Not a wasted swing between them.";
  if (y.average >= 0.75) return "Good work, and quick.";
  if (y.average >= 0.45) return "Steady enough.";
  return "Hard going, and not much to show for it.";
}
