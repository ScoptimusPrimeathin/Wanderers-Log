// ===========================================================
// SYSTEM: TRAITS
// ===========================================================
// Owns which traits each NPC has, how permanent each one is,
// the counters that earn new ones, and the decay that lets
// temporary traits fade.
//
// TWO PARALLEL STRUCTURES, and it's worth knowing why:
//   state.traits[npcId]     -> ["brave", "shaken"]   (WHICH traits)
//   state.traitMeta[npcId]  -> { shaken: {...} }     (HOW they're held)
// Keeping the plain id list separate means every `.includes()`
// check elsewhere in the game still works unchanged. The
// tradeoff is that the two can drift apart if you edit one
// without the other — so always go through addTrait /
// removeTrait below rather than touching the arrays directly.
// ===========================================================

state.traits = state.traits || {};
state.traitMeta = state.traitMeta || {};
state.npcCounters = state.npcCounters || {};

// Caps on how many ACQUIRED traits of each tone an npc can
// carry. Core and unique traits are exempt — they're who the
// character is, not something accumulating over play — so a
// starting set can exceed these without conflict.
const MAX_POSITIVE_TRAITS = 4;
const MAX_NEGATIVE_TRAITS = 4;

// Seed each NPC's starting + unique traits, but ONLY if they
// have no entry yet — so a loaded save keeps whatever they've
// become, and an NPC added to the game later still gets seeded.
Object.keys(npcs).forEach((npcId) => {
  if (!state.traits[npcId]) {
    state.traits[npcId] = [];
    state.traitMeta[npcId] = {};

    // Unique trait first, so it takes priority in getTraitLine.
    if (npcs[npcId].uniqueTrait) {
      state.traits[npcId].push(npcs[npcId].uniqueTrait);
      state.traitMeta[npcId][npcs[npcId].uniqueTrait] = { permanent: true, reinforcement: 0, lastReinforcedDay: 0 };
    }
    (npcs[npcId].startingTraits || []).forEach((traitId) => {
      state.traits[npcId].push(traitId);
      state.traitMeta[npcId][traitId] = { permanent: true, reinforcement: 0, lastReinforcedDay: 0 };
    });
  }
});

function getTraits(state, npcId) {
  return state.traits[npcId] || [];
}

function hasTrait(state, npcId, traitId) {
  return getTraits(state, npcId).includes(traitId);
}

// FUNCTION: getTraitMeta
// Returns the "how it's held" record for one trait, or null.
function getTraitMeta(state, npcId, traitId) {
  if (!state.traitMeta[npcId]) return null;
  return state.traitMeta[npcId][traitId] || null;
}

// FUNCTION: isTraitPermanent
function isTraitPermanent(state, npcId, traitId) {
  const meta = getTraitMeta(state, npcId, traitId);
  return meta ? meta.permanent === true : false;
}

// FUNCTION: countTraitsByTone
// How many of an npc's CURRENT traits are positive/negative,
// counting only traits that still exist in data/traits.js.
function countTraitsByTone(state, npcId, tone) {
  return getTraits(state, npcId).filter((id) => traits[id] && traits[id].tone === tone).length;
}

// FUNCTION: addTrait
// Returns true/false so callers (bumpCounter) can tell whether
// it actually landed. An ACQUIRED trait (permanent === false at
// the moment of adding) is capped by tone — seeding from
// data/npcs.js always passes permanent:true and is never capped,
// since that's the character's fixed starting personality.
function addTrait(state, npcId, traitId, permanent) {
  if (!state.traits[npcId]) state.traits[npcId] = [];
  if (!state.traitMeta[npcId]) state.traitMeta[npcId] = {};
  if (state.traits[npcId].includes(traitId)) return false;

  if (!permanent) {
    const tone = traits[traitId] && traits[traitId].tone;
    const cap = tone === "positive" ? MAX_POSITIVE_TRAITS : tone === "negative" ? MAX_NEGATIVE_TRAITS : null;
    if (cap !== null && countTraitsByTone(state, npcId, tone) >= cap) return false;
  }

  state.traits[npcId].push(traitId);
  state.traitMeta[npcId][traitId] = {
    permanent: permanent === true,
    reinforcement: 0,
    lastReinforcedDay: state.day
  };
  return true;
}

// FUNCTION: removeTrait
// Refuses to remove anything permanent — core and unique traits
// are part of who the character is, and a hardened acquired
// trait has earned the same protection.
function removeTrait(state, npcId, traitId) {
  if (isTraitPermanent(state, npcId, traitId)) return false;
  if (!state.traits[npcId]) return false;

  // An npc always keeps at least one negative trait — nobody is
  // purely upside. If this is their last one, the trait fades in
  // name only: it stops decaying (so it won't nag every day) but
  // stays on the sheet.
  const trait = traits[traitId];
  if (trait && trait.tone === "negative" && countTraitsByTone(state, npcId, "negative") <= 1) {
    const meta = getTraitMeta(state, npcId, traitId);
    if (meta) meta.lastReinforcedDay = state.day; // resets the decay clock instead of removing
    return false;
  }

  state.traits[npcId] = state.traits[npcId].filter((id) => id !== traitId);
  if (state.traitMeta[npcId]) delete state.traitMeta[npcId][traitId];
  return true;
}

// --- AFFECTION MULTIPLIER LIMITS ---
// Trait modifiers MULTIPLY together, so a character with three
// gift-affecting traits could hit 3-4x without you intending
// it. These bounds keep stacking from running away.
//
// The FLOOR is fixed: no amount of stacked negatives should
// make a relationship literally impossible to build.
const AFFECTION_FLOOR = 0.25;

// The CAP starts low and is raised by learning to read people —
// specifically, by your own relationship with Wren the Listener.
// This makes the therapist matter mechanically, not just as an
// information screen: time invested with her raises the ceiling
// on every OTHER relationship in the game.
const BASE_AFFECTION_CAP = 1.5;

const INSIGHT_TIERS = [
  { atRelationship: 8, cap: 2.5 },
  { atRelationship: 16, cap: 3.0 },
  { atRelationship: 26, cap: 4.0 }
];

// FUNCTION: getAffectionCap
// Walks the tiers in order, keeping the highest one unlocked.
function getAffectionCap(state) {
  let cap = BASE_AFFECTION_CAP + getMilestoneEffect(state, "affectionCapBonus", 0);
  const insight = getRelationship(state, "wrenTheListener");
  INSIGHT_TIERS.forEach((tier) => {
    if (insight >= tier.atRelationship) cap = tier.cap;
  });
  return cap;
}

// FUNCTION: getNextInsightTier
// What the player is working toward, or null at max — used by
// Wren's dialogue so the progression is visible rather than
// something they'd have to reverse-engineer.
function getNextInsightTier(state) {
  const insight = getRelationship(state, "wrenTheListener");
  for (let i = 0; i < INSIGHT_TIERS.length; i++) {
    if (insight < INSIGHT_TIERS[i].atRelationship) return INSIGHT_TIERS[i];
  }
  return null;
}

// FUNCTION: getAffectionMultiplier
// Walks every trait the npc has, multiplying together any
// modifier matching this source — then clamps the result
// between the floor and the current cap.
function getAffectionMultiplier(state, npcId, source) {
  let multiplier = 1.0;
  getTraits(state, npcId).forEach((traitId) => {
    const trait = traits[traitId];
    if (trait && trait.affectionModifiers && trait.affectionModifiers[source] !== undefined) {
      multiplier *= trait.affectionModifiers[source];
    }
  });

  // Math.min picks the smaller of the two, Math.max the larger —
  // nesting them clamps the value into the allowed range.
  return Math.max(AFFECTION_FLOOR, Math.min(multiplier, getAffectionCap(state)));
}

// FUNCTION: getTraitLine
// First matching situational line wins, so unique traits (seeded
// first above) get to speak before core or acquired ones.
function getTraitLine(state, npcId, situation) {
  const traitIds = getTraits(state, npcId);
  for (let i = 0; i < traitIds.length; i++) {
    const trait = traits[traitIds[i]];
    if (trait && trait.lines && trait.lines[situation]) return trait.lines[situation];
  }
  return null;
}

// FUNCTION: bumpCounter
// Increments a tally, then handles all three things that tally
// can cause: EARNING a new trait, REINFORCING one they already
// have, and that reinforcement HARDENING it into permanence.
//
// Returns an object (not a bare array) describing what changed,
// so callers can tell the player — a trait shifting silently
// would just read as inconsistent behavior.
function bumpCounter(state, npcId, counterName, amount) {
  if (!state.npcCounters[npcId]) state.npcCounters[npcId] = {};
  const counters = state.npcCounters[npcId];
  counters[counterName] = (counters[counterName] || 0) + (amount || 1);

  const changes = { earned: [], reinforced: [], madePermanent: [] };

  Object.keys(traits).forEach((traitId) => {
    const trait = traits[traitId];

    // Only traits watching THIS counter are affected. Without
    // this check, any counter ticking would reinforce every
    // already-earned trait, since their conditions stay true.
    if (trait.counter !== counterName) return;
    if (counters[counterName] < trait.earnedAt) return;

    if (!hasTrait(state, npcId, traitId)) {
      // addTrait can refuse if the relevant cap is already full —
      // in which case nothing is added and nothing is reported.
      if (addTrait(state, npcId, traitId, false)) changes.earned.push(traitId);
      return;
    }

    // Already has it — this is a reinforcement.
    const meta = getTraitMeta(state, npcId, traitId);
    if (!meta || meta.permanent) return; // already hardened, nothing to do

    meta.reinforcement += 1;
    meta.lastReinforcedDay = state.day;
    changes.reinforced.push(traitId);

    if (trait.permanentAt && meta.reinforcement >= trait.permanentAt) {
      meta.permanent = true;
      changes.madePermanent.push(traitId);
    }
  });

  return changes;
}

// FUNCTION: describeTraits
function describeTraits(state, npcId) {
  return getTraits(state, npcId)
    .filter((traitId) => traits[traitId])
    .map((traitId) => {
      const name = traits[traitId].name;
      return isTraitPermanent(state, npcId, traitId) ? name : name + "*";
    })
    .join(", ");
}

// FUNCTION: getTraitDisplayKind
// Which of four visual treatments a trait tag should get — read
// by ui.js when building trait chips. Kept as one function so
// the four categories are defined in exactly one place.
//   "unique"    — the character's one defining trait
//   "permanent" — a core trait, or an acquired one that hardened
//   "temporary" — acquired, still capable of fading
function getTraitDisplayKind(state, npcId, traitId) {
  const trait = traits[traitId];
  if (!trait) return "temporary";
  if (trait.permanence === "unique") return "unique";
  if (isTraitPermanent(state, npcId, traitId)) return "permanent";
  return "temporary";
}

// FUNCTION: getTraitStatus
// Everything the therapist needs to explain ONE trait: how it's
// held, how close it is to hardening, how long before it fades.
// Returns null for permanent traits' progress fields, since
// none of that applies to them.
function getTraitStatus(state, npcId, traitId) {
  const trait = traits[traitId];
  const meta = getTraitMeta(state, npcId, traitId);
  if (!trait || !meta) return null;

  const permanent = meta.permanent === true;
  const status = {
    trait: trait,
    permanent: permanent,
    tier: trait.permanence,
    reinforcement: meta.reinforcement,
    permanentAt: trait.permanentAt || null,
    daysUntilFade: null
  };

  if (!permanent && trait.decaysAfterDays) {
    const daysSince = state.day - meta.lastReinforcedDay;
    status.daysUntilFade = Math.max(0, trait.decaysAfterDays - daysSince);
  }
  return status;
}

// --- DECAY: temporary traits fade if left unreinforced ---
// This is what keeps a bad stretch from being permanent unless
// it genuinely keeps happening.
registerNewDayHook((state) => {
  Object.keys(state.traits).forEach((npcId) => {
    // .slice() copies the list before looping, because
    // removeTrait modifies the original array mid-iteration —
    // which would otherwise cause it to skip entries.
    getTraits(state, npcId).slice().forEach((traitId) => {
      const trait = traits[traitId];
      if (!trait || !trait.decaysAfterDays) return;
      if (isTraitPermanent(state, npcId, traitId)) return;

      const meta = getTraitMeta(state, npcId, traitId);
      if (state.day - meta.lastReinforcedDay >= trait.decaysAfterDays) {
        removeTrait(state, npcId, traitId);
      }
    });
  });
});
