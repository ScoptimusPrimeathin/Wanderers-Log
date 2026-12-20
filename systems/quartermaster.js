// ===========================================================
// SYSTEM: QUARTERMASTER
// ===========================================================
// SUPPLY DOES NOT REGENERATE. She starts a fight full and that
// is what she packed. Nobody else has a non-renewing combat
// resource, and it makes her whole fight a budgeting problem —
// which is exactly what a quartermaster is.
//
// The only refill is SIPHONING from an ally, which costs them,
// so a refill is a decision rather than income.
//
// Her other half is the BACKPACK. She is the only class whose
// combat power comes from what the party prepared beforehand.
// ===========================================================

// FUNCTION: rationItem
// Use ONE item on EVERYONE, at reduced potency. The reduction
// scales with how many people benefit, so it is never strictly
// better than using it on one person — it trades depth for
// breadth. Spending supply narrows the loss.
function rationItem(state, actor, itemId, extraSupply) {
  const at = state.backpack.indexOf(itemId);
  if (at === -1) return { ok: false, reason: "Not in the pack." };

  const living = state.combat.allies.filter((a) => a.hp > 0);
  if (living.length === 0) return { ok: false, reason: "Nobody to give it to." };

  // Base loss grows with the party, so a full party gets less
  // each. Supply spent buys some of that back.
  const spread = Math.max(0, living.length - 1);
  let potency = 1 - (spread * 0.18);
  const bought = Math.min(extraSupply || 0, actor.resources.supply || 0);
  potency += bought * 0.08;
  potency = Math.max(0.25, Math.min(1, potency));

  if (bought > 0) actor.resources.supply -= bought;

  const item = items[itemId];
  if (!item) return { ok: false, reason: "Nothing like that in there." };

  state.backpack.splice(at, 1);
  const log = [`${actor.name} breaks out the ${item.name} and splits it ${living.length} ways.`];

  living.forEach((t) => {
    if (item.heal) {
      const amount = Math.max(1, Math.round(item.heal * potency));
      t.hp = Math.min(t.health, t.hp + amount);
      log.push(`  ${t.name} recovers ${amount}.`);
    }
    if (item.restores && t.resources && t.resources[t.resourceId] !== undefined) {
      const amount = Math.max(1, Math.round(item.restores * potency));
      t.resources[t.resourceId] = Math.min(t.resourceMax,
        t.resources[t.resourceId] + amount);
    }
    if (item.cures && state.combat.conditions) {
      delete (t.conditions || {})[item.cures];
    }
  });

  return { ok: true, log: log, potency: potency };
}

// FUNCTION: describeRationing
function describeRationing(state, actor) {
  const living = state.combat ? state.combat.allies.filter((a) => a.hp > 0).length : 1;
  const potency = Math.max(0.25, 1 - Math.max(0, living - 1) * 0.18);
  return `Split ${living} ways at ${Math.round(potency * 100)}% each. Spend supply to raise that.`;
}

// ===========================================================
// SIPHON
// ===========================================================
// Moves a THIRD of somebody's maximum resource pool to somebody
// else. Costs Energy, because moving things is work.
//
// She is the only class that can touch another class's
// resource, which makes her the connective tissue of a party —
// and gives a smith his heat back, or an augur her insight.
// ===========================================================

function canSiphon(state, fromCombatant, toCombatant) {
  if (!fromCombatant || !toCombatant) return { ok: false, reason: "Need both ends." };
  if (fromCombatant === toCombatant) return { ok: false, reason: "That does nothing." };
  if (!fromCombatant.resourceId) return { ok: false, reason: "Nothing to take." };
  if (!toCombatant.resourceId) return { ok: false, reason: "Nowhere to put it." };
  const have = fromCombatant.resources[fromCombatant.resourceId] || 0;
  const third = Math.ceil(fromCombatant.resourceMax / 3);
  if (have < third) return { ok: false, reason: "They haven't got enough to give." };
  return { ok: true, amount: third };
}

// FUNCTION: siphonResource
// The two pools need not be the same KIND. A third of a
// smith's heat becomes a third of an augur's insight — she is
// moving effort around, not matter.
function siphonResource(state, actor, fromC, toC) {
  const check = canSiphon(state, fromC, toC);
  if (!check.ok) return { ok: false, reason: check.reason };

  const taken = Math.ceil(fromC.resourceMax / 3);
  const given = Math.ceil(toC.resourceMax / 3);

  fromC.resources[fromC.resourceId] = Math.max(0,
    fromC.resources[fromC.resourceId] - taken);
  toC.resources[toC.resourceId] = Math.min(toC.resourceMax,
    (toC.resources[toC.resourceId] || 0) + given);

  return { ok: true, log: [
    `${actor.name} takes ${taken} ${fromC.resourceName.toLowerCase()} off ${fromC.name}.`,
    `  ${toC.name} gains ${given} ${toC.resourceName.toLowerCase()}.`
  ]};
}

// ===========================================================
// WELL STOCKED
// ===========================================================
// Supplies the expedition on departure. What she provides is
// LOST on return — it was never really yours, it was issued.
// ===========================================================

const WELL_STOCKED_TIERS = [
  { rank: 1, items: ["healingHerb", "healingHerb"] },
  { rank: 2, items: ["healingHerb", "healingHerb", "tonicOfNerve"] },
  { rank: 3, items: ["healingHerb", "healingHerb", "tonicOfNerve", "tonicOfNerve"] }
];

function issueSupplies(state) {
  const qm = (state.party || []).find((id) =>
    npcs[id] && npcs[id].classId === "quartermaster");
  if (!qm) return [];

  const rank = getNodeRank(state, qm, "wellStocked");
  if (!rank) return [];

  const tier = WELL_STOCKED_TIERS[Math.min(rank, WELL_STOCKED_TIERS.length) - 1];
  state.issuedItems = [];
  tier.items.forEach((itemId) => {
    if (!items[itemId]) return;
    state.backpack.push(itemId);
    state.issuedItems.push(itemId);
  });
  return state.issuedItems.length
    ? [`${npcs[qm].firstName || npcs[qm].name} issues supplies for the trip.`]
    : [];
}

// FUNCTION: reclaimSupplies
// Issued stock goes back in the stores on return.
function reclaimSupplies(state) {
  (state.issuedItems || []).forEach((itemId) => {
    const at = state.backpack.indexOf(itemId);
    if (at !== -1) state.backpack.splice(at, 1);
  });
  state.issuedItems = [];
}


// Packed supply comes back with REST, not with victory — the
// same rule Energy follows.
registerNewDayHook((state) => {
  state.carriedResources = {};
});

// ===========================================================
// THE ITEM ACTION
// ===========================================================
// The core problem the quartermaster exists to solve: using an
// item COSTS A TURN, and a herb healing 6 is rarely worth what
// a skill would have done. So items sit in the pack unused and
// preparation never pays off.
//
// She is the answer. With her present, items stop costing a
// turn — first for her, then for the whole party — which flips
// items from "rarely worth it" to "always worth considering".
// ===========================================================

// FUNCTION: getFreeItemUses
// How many item actions this character gets WITHOUT spending
// their turn, this round.
function getFreeItemUses(state, npcId) {
  const npc = npcs[npcId];
  if (!npc) return 0;

  // Her own hands are free once she has learned it.
  if (npc.classId === "quartermaster" && getNodeRank(state, npcId, "secondPairOfHands")) {
    return 1 + (getNodeRank(state, npcId, "secondPairOfHands") - 1);
  }

  // FIELD KIT extends it to everyone — once each per fight,
  // which is the node that changes how the whole party plays.
  const qm = (state.party || []).find((id) =>
    npcs[id] && npcs[id].classId === "quartermaster");
  if (qm && getNodeRank(state, qm, "fieldKit")) {
    const used = (state.combat && state.combat.freeItemsUsed) || {};
    return used[npcId] ? 0 : 1;
  }
  return 0;
}

function recordFreeItemUse(state, npcId) {
  if (!state.combat) return;
  state.combat.freeItemsUsed = state.combat.freeItemsUsed || {};
  state.combat.freeItemsUsed[npcId] = true;
}

// FUNCTION: getItemPotency
// Items are better in her hands, and better still when she has
// invested in it.
function getItemPotency(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || npc.classId !== "quartermaster") return 1;
  return 1 + 0.25 * getNodeRank(state, npcId, "knowsTheKit");
}

// FUNCTION: rollItemPreserved
// MAKE IT LAST — a chance the item is not consumed. She is the
// reason you can afford to use things.
function rollItemPreserved(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || npc.classId !== "quartermaster") return false;
  const rank = getNodeRank(state, npcId, "makeItLast");
  if (!rank) return false;
  return Math.random() < (0.2 * rank);
}

// ===========================================================
// LOADED FOR BEAR
// ===========================================================
// Reads the pack at the START of a fight and rewards the
// decision you made in TOWN rather than the one you make in the
// fight. A full, varied pack is a better pack.
// ===========================================================

function getPreparednessBonus(state) {
  const qm = (state.party || []).find((id) =>
    npcs[id] && npcs[id].classId === "quartermaster");
  if (!qm || !getNodeRank(state, qm, "loadedForBear")) return null;

  const pack = state.backpack || [];
  const distinct = pack.filter((v, i, a) => a.indexOf(v) === i).length;
  const capacity = getBackpackCapacity(state);

  // Fullness rewards bringing enough; variety rewards bringing
  // the RIGHT things, which is the harder decision.
  const fullness = capacity > 0 ? pack.length / capacity : 0;
  if (fullness < 0.5) return null;

  return {
    defense: Math.round(fullness * 2),
    accuracy: distinct >= 3 ? 2 : distinct >= 2 ? 1 : 0,
    note: distinct >= 3
      ? "Everything anybody could need is in that pack, and they know it."
      : "The pack is heavy, and that is a comfort."
  };
}

// FUNCTION: applyPreparedness
function applyPreparedness(state) {
  const bonus = getPreparednessBonus(state);
  if (!bonus) return [];
  state.combat.allies.forEach((a) => {
    if (!a.npcId) return;
    if (bonus.defense) applyStatus(state, "ally:" + a.npcId, "defense", bonus.defense, 99);
    if (bonus.accuracy) applyStatus(state, "ally:" + a.npcId, "accuracy", bonus.accuracy, 99);
  });
  return [bonus.note];
}

// ===========================================================
// REQUISITION
// ===========================================================
// Pull an item from the COLONY STORES mid-expedition. Only
// works if the colony actually has one, so stocking the
// storehouse becomes expedition prep two steps removed.
// ===========================================================

function canRequisition(state, itemId) {
  if (!state.storehouse || !state.storehouse[itemId]) {
    return { ok: false, reason: "The colony hasn't got one." };
  }
  return { ok: true };
}

function requisition(state, actor, itemId) {
  const check = canRequisition(state, itemId);
  if (!check.ok) return { ok: false, reason: check.reason };
  if ((actor.resources.supply || 0) < 4) {
    return { ok: false, reason: "Not enough supply to send for it." };
  }

  actor.resources.supply -= 4;
  state.storehouse[itemId] -= 1;
  if (state.storehouse[itemId] <= 0) delete state.storehouse[itemId];
  state.backpack.push(itemId);

  return { ok: true, log: [
    `${actor.name} produces a ${items[itemId].name} from somewhere she had clearly planned for.`
  ]};
}
