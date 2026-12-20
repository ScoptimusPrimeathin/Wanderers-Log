// ===========================================================
// SYSTEM: THE EXPEDITION BACKPACK
// ===========================================================
// Consumables the party can reach mid-fight. You pack it before
// leaving; anyone can take from it during a fight, and the
// supply is shared — one person using the last tonic means
// nobody else gets it.
//
// This is the only way items enter combat, which keeps the
// decision at PACKING time rather than letting the whole
// inventory be available at every moment.
// ===========================================================

const BASE_BACKPACK_SLOTS = 4;

state.backpack = state.backpack || []; // item ids, one per slot used

// FUNCTION: getBackpackCapacity
// Grows with the quartermaster's Deep Packs node and with the
// colony's storage — a better-supplied colony sends people out
// carrying more.
function getBackpackCapacity(state) {
  let capacity = BASE_BACKPACK_SLOTS;
  state.party.forEach((npcId) => {
    capacity += getPersonalEffect(state, npcId, "packSlots");
    capacity += getArmourEffect(state, npcId, "packSlots"); // Deep-Pocketed

  });
  return capacity;
}

function getBackpackContents(state) {
  return state.backpack;
}

// FUNCTION: packItem
function packItem(state, itemId) {
  if (state.backpack.length >= getBackpackCapacity(state)) return false;
  const at = state.inventory.indexOf(itemId);
  if (at === -1) return false;
  state.inventory.splice(at, 1);
  state.backpack.push(itemId);
  return true;
}

// FUNCTION: unpackItem
function unpackItem(state, index) {
  if (index < 0 || index >= state.backpack.length) return false;
  state.inventory.push(state.backpack.splice(index, 1)[0]);
  return true;
}

// FUNCTION: emptyBackpack
// On returning to camp, everything unused goes back to stores.
function emptyBackpack(state) {
  while (state.backpack.length > 0) unpackItem(state, 0);
}

// FUNCTION: getUsableConsumables
// What's in the pack that would actually help right now.
function getUsableConsumables(state) {
  const counts = {};
  state.backpack.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  return Object.keys(counts).map((id) => ({ itemId: id, count: counts[id], item: items[id] }));
}

// FUNCTION: consumeFromBackpack
// Uses one item on a target. `wasOrdered` boosts it the same way
// ordering a skill does — a directed hand is steadier than
// someone grabbing at the pack themselves.
function consumeFromBackpack(state, itemId, target, wasOrdered, userId) {
  const at = state.backpack.indexOf(itemId);
  if (at === -1) return null;

  const item = items[itemId];

  // MAKE IT LAST — a chance the item survives being used, which
  // is what lets a party actually afford to use things.
  const preserved = userId ? rollItemPreserved(state, userId) : false;
  if (!preserved) state.backpack.splice(at, 1);

  // Items are stronger in a quartermaster's hands.
  const potency = (wasOrdered ? 1 : 1)
    * (userId ? getItemPotency(state, userId) : 1);
  const log = [];

  if (item.heal) {
    const amount = Math.round(item.heal * potency);
    target.hp = Math.min(target.health, target.hp + amount);
    if (target.npcId) setNpcHp(state, target.npcId, target.hp);
    log.push(`${target.name} drinks the ${item.name} and recovers ${amount}.`);
  } else {
    log.push(`${target.name} uses the ${item.name}.`);
  }
  if (preserved) log.push(`  Barely touched it. Still good.`);

  // A quartermaster who uses an item finds a little more supply in
  // the doing of it — the one way her pool refills besides taking
  // it off somebody else. Rewards using the pack she built.
  if (userId && npcs[userId] && npcs[userId].classId === "quartermaster" && state.combat) {
    const me = state.combat.allies.find((a) => a.npcId === userId);
    if (me && me.resources.supply !== undefined && me.resources.supply < me.resourceMax) {
      const s0 = me.resources.supply;
      me.resources.supply = Math.min(me.resourceMax, s0 + 1);
      log.push(`  ${me.name}: supply ${s0} -> ${me.resources.supply} (used the pack)`);
    }
  }
  return log;
}

// FUNCTION: shouldUseConsumable
// The AI's judgement call. An undirected ally reaches for the
// pack only when someone is genuinely in trouble AND their own
// self-preservation or ally-sense is high enough to think of it
// — a reckless character will keep swinging instead.
function shouldUseConsumable(state, npcId) {
  if (state.backpack.length === 0) return null;

  const healing = getUsableConsumables(state).filter((c) => c.item.heal > 0);
  if (healing.length === 0) return null;

  const stats = getAiStats(state, npcId);
  const combatants = state.combat.allies.filter((a) => a.hp > 0);

  // Who most needs it — themselves included.
  const hurt = combatants
    .map((a) => ({ ally: a, frac: a.hp / a.health }))
    .filter((entry) => entry.frac <= 0.4)
    .sort((a, b) => a.frac - b.frac)[0];
  if (!hurt) return null;

  const selfish = hurt.ally.npcId === npcId;
  const drive = selfish ? stats.selfPreservation : stats.allySense;
  if (drive < 50) return null; // not the sort to think of it

  // The worse it is, the likelier they act.
  const urgency = (0.4 - hurt.frac) / 0.4;
  if (Math.random() > urgency * (drive / 100) * 1.6) return null;

  return { itemId: healing[0].itemId, target: hurt.ally };
}
