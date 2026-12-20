// ===========================================================
// SYSTEM: DIRECTIONAL BONDS
// ===========================================================
// state.bondsDirected[A][B] = number. Positive builds toward
// the positive types, negative toward the negative ones.
//
// Different features read different DIRECTIONS:
//   bonus action   A->B   (A acts because A cares)
//   covering       A->B   (you step in front of someone YOU care about)
//   link strength  min(A->B, B->A)  (coordination needs both)
//   rivalry bonus  A->B   (can be entirely one-sided)
// ===========================================================

state.bondsDirected = state.bondsDirected || {};

function getBondValue(state, fromId, toId) {
  if (!state.bondsDirected[fromId]) return 0;
  return state.bondsDirected[fromId][toId] || 0;
}

// FUNCTION: adjustBond
// One direction only. `sourceId` names a bondSources entry.
function adjustBond(state, fromId, toId, sourceId, override) {
  if (fromId === toId) return;
  const source = bondSources[sourceId];
  const raw = override !== undefined ? override : (source ? source.amount : 0);
  if (!raw) return;

  // Traits bias WHICH WAY a pair drifts without deciding it.
  const bias = getBondBias(state, fromId, toId, raw > 0);
  const amount = raw * bias * BOND_RATE_MULTIPLIER;

  if (!state.bondsDirected[fromId]) state.bondsDirected[fromId] = {};
  state.bondsDirected[fromId][toId] =
    Math.max(-100, Math.min(100, getBondValue(state, fromId, toId) + amount));
}

// FUNCTION: getBondBias
// A character's own tendencies. Someone generous slides toward
// Kindred; a proud one toward Contempt.
function getBondBias(state, fromId, toId, positive) {
  const npc = npcs[fromId];
  if (!npc || !npc.bondBiases) return 1;
  const biases = npc.bondBiases;

  // Average the biases on the relevant side of the scale.
  let total = 0, count = 0;
  Object.keys(biases).forEach((typeId) => {
    const t = bondTypes[typeId];
    if (!t) return;
    if ((t.sign > 0) === positive) { total += biases[typeId]; count += 1; }
  });
  return count > 0 ? total / count : 1;
}

// FUNCTION: getBondType
// Which type this DIRECTION has reached. Returns null below the
// first threshold.
function getBondType(state, fromId, toId) {
  const value = getBondValue(state, fromId, toId);
  const magnitude = Math.abs(value);
  const sign = value >= 0 ? 1 : -1;
  if (magnitude < 6) return null;

  // An authored type wins — some pairs have history.
  const authored = getAuthoredBondType(fromId, toId);
  if (authored && Math.abs(value) < 20) return bondTypes[authored];

  const eligible = Object.keys(bondTypes)
    .map((id) => bondTypes[id])
    .filter((t) => t.sign === sign && t.at <= magnitude)
    .sort((a, b) => b.at - a.at);

  if (eligible.length === 0) return null;

  // Among types at the same threshold, the character's biases
  // decide which one they landed on.
  const top = eligible.filter((t) => t.at === eligible[0].at);
  if (top.length === 1) return top[0];

  const npc = npcs[fromId];
  const biases = (npc && npc.bondBiases) || {};
  return top.slice().sort((a, b) =>
    (biases[b.id] || 1) - (biases[a.id] || 1))[0];
}

function getAuthoredBondType(fromId, toId) {
  const npc = npcs[fromId];
  if (!npc || !npc.startingBonds) return null;
  const entry = npc.startingBonds.find((b) => b.toward === toId);
  return entry ? entry.type : null;
}

// FUNCTION: getLinkBond
// Coordination requires BOTH directions, so the weaker one
// decides. This is the "a party is only as coordinated as its
// worst pair" rule, applied per-direction.
function getLinkBond(state, a, b) {
  return Math.min(getBondValue(state, a, b), getBondValue(state, b, a));
}

// FUNCTION: canLinkTogether
// Rivalry and Bad Blood block coordination in either direction.
function canLinkTogether(state, a, b) {
  const ab = getBondType(state, a, b);
  const ba = getBondType(state, b, a);
  if (ab && ab.blocksLink) return { ok: false, reason: ab.name };
  if (ba && ba.blocksLink) return { ok: false, reason: ba.name };
  return { ok: true };
}

// FUNCTION: seedAuthoredBonds
// Some characters knew each other before they got here.
function seedAuthoredBonds(state) {
  Object.keys(npcs).forEach((fromId) => {
    (npcs[fromId].startingBonds || []).forEach((b) => {
      if (getBondValue(state, fromId, b.toward) !== 0) return;
      if (!state.bondsDirected[fromId]) state.bondsDirected[fromId] = {};
      const type = bondTypes[b.type];
      state.bondsDirected[fromId][b.toward] =
        (b.value || 10) * (type && type.sign < 0 ? -1 : 1);
    });
  });
}

// FUNCTION: describeBondVaguely
// What you see WITHOUT the Listener. Reading a room is a skill
// and it belongs to somebody.
function describeBondVaguely(state, a, b) {
  const strongest = Math.max(
    Math.abs(getBondValue(state, a, b)), Math.abs(getBondValue(state, b, a)));
  if (strongest < 6) return "Nothing much either way.";
  const negative = getBondValue(state, a, b) < 0 || getBondValue(state, b, a) < 0;
  if (strongest < 20) return negative ? "A little stiff together." : "They get on.";
  if (strongest < 48) return negative ? "Something's off between them." : "There's something there.";
  return negative ? "You would not put them on the same job." : "Thick as anything.";
}
