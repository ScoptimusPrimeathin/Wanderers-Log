// ===========================================================
// SYSTEM: NPC AVAILABILITY
// ===========================================================
// ONE place that answers "can this person do anything right
// now, and if not, why." Previously each system checked its own
// idea of busy (projects checked projects, commissions checked
// commissions), which is how the same NPC ended up double-booked
// more than once in this codebase.
//
// Every reason an NPC can be unavailable lives here, and every
// system asks THIS rather than inventing its own check.
// ===========================================================

// { npcId: { kind, until, detail } }
// kind: "sick" | "outing" | "committed"
state.npcStatus = state.npcStatus || {};

// FUNCTION: getUnavailability
// Returns null if free, otherwise { kind, reason, blocksExpedition,
// blocksWork }. Some states block everything; a normal project
// blocks other work but you can still drag them into the field
// (at the cost of stalling the project).
function getUnavailability(state, npcId) {
  const status = state.npcStatus[npcId];

  if (status && status.kind === "sick") {
    return {
      kind: "sick",
      reason: "Ill, " + describeRecoveryTime(state, status.until - state.day) + ". No work or expeditions",
      blocksExpedition: true,
      blocksWork: true
    };
  }

  if (status && status.kind === "writing") {
    return {
      kind: "writing",
      reason: status.detail || "Writing",
      blocksExpedition: true,
      blocksWork: true
    };
  }

  if (status && status.kind === "outing") {
    return {
      kind: "outing",
      reason: status.detail || "Away with someone",
      blocksExpedition: true,
      blocksWork: true
    };
  }

  // A project flagged `demanding` means the crew can't be pulled
  // away at all — stated up front, before you commit to it.
  const assignment = getProjectFor(state, npcId);
  if (assignment) {
    const project = assignment.project;
    if (project.demanding) {
      return {
        kind: "committed",
        reason: "Committed to demanding work",
        blocksExpedition: true,
        blocksWork: true
      };
    }
    return {
      kind: "working",
      reason: "On a colony project",
      blocksExpedition: false, // allowed, but stalls the work
      blocksWork: true
    };
  }

  if (state.commissions[npcId]) {
    return {
      kind: "working",
      reason: "Working a commission",
      blocksExpedition: false,
      blocksWork: true
    };
  }

  if (getNpcHp(state, npcId) <= 0) {
    return {
      kind: "injured",
      reason: "In no shape for anything",
      blocksExpedition: true,
      blocksWork: true
    };
  }

  return null;
}

function isAvailableForExpedition(state, npcId) {
  const u = getUnavailability(state, npcId);
  return !u || !u.blocksExpedition;
}

// FUNCTION: describeRecoveryTime
// Says HOW LONG, plainly, always.
//
// This used to be vague until a medical tome was written. That
// was the wrong thing to gate: "when can they work again"
// decides whether you wait a day or go without them, so hiding
// it taxed planning rather than rewarding investment. Gating
// information is right only where it makes you BETTER at a
// decision you can already make — never where it blocks the
// decision itself.
//
// "A Practical Anatomy" still earns its place by revealing stat
// GROWTH, which is optimisation rather than planning.
function describeRecoveryTime(state, daysLeft) {
  return daysLeft <= 1 ? "back tomorrow" : `${daysLeft} days to recover`;
}

// FUNCTION: isSick
function isSick(state, npcId) {
  const s = state.npcStatus && state.npcStatus[npcId];
  return !!(s && s.kind === "sick");
}

function isAvailableForWork(state, npcId) {
  const u = getUnavailability(state, npcId);
  return !u || !u.blocksWork;
}

// FUNCTION: setNpcStatus
// `days` is how long it lasts; the clear-up happens on the
// new-day hook below.
function setNpcStatus(state, npcId, kind, days, detail) {
  state.npcStatus[npcId] = {
    kind: kind,
    until: state.day + days,
    detail: detail || null
  };
}

function clearNpcStatus(state, npcId) {
  delete state.npcStatus[npcId];
}

// --- Daily: expire finished statuses, and roll for illness ---
registerNewDayHook((state) => {
  Object.keys(state.npcStatus).forEach((npcId) => {
    if (state.day < state.npcStatus[npcId].until) return;
    const kind = state.npcStatus[npcId].kind;
    clearNpcStatus(state, npcId);
    if (kind === "sick") {
      reportDayEvent(state, "good", `${npcs[npcId].firstName || npcs[npcId].name} is back on their feet.`);
    }
  });

  // A small chance of illness, worse when the colony is
  // underfed — which gives the food ordinance a consequence
  // beyond relationship growth.
  // Hunger compounds: 6% on the first empty day, +4% per day after, capped at 22%.
  const hungry = state.hungerDays || 0;
  const foodPressure = hungry > 0 ? Math.min(0.22, 0.06 + 0.04 * (hungry - 1)) : 0.012;
  Object.keys(npcs).forEach((npcId) => {
    if (!npcs[npcId].classId) return;
    if (state.npcStatus[npcId]) return;
    if (state.party.indexOf(npcId) !== -1) return; // not while they're out with you
    if (Math.random() < foodPressure) {
      const days = 2 + Math.floor(Math.random() * 3);
      setNpcStatus(state, npcId, "sick", days);
      // Say so. Illness used to happen silently in this hook and
      // the player only found out by noticing someone missing.
      reportDayEvent(state, "bad",
        state.resources.food <= 0
          ? `${npcs[npcId].firstName || npcs[npcId].name} has fallen ill for ${days} days. Empty stores can't have helped. Nobody who is ill can work or go on expeditions, and any project or commission of theirs is paused until they recover.`
          : `${npcs[npcId].firstName || npcs[npcId].name} has fallen ill for ${days} days. Nobody who is ill can work or go on expeditions, and any project or commission of theirs is paused until they recover.`);
    }
  });
});


// FUNCTION: describeAvailability
// Short readable status for UI. Was removed in an earlier
// cleanup as unused; the loadout screen needs it again.
function describeAvailability(state, npcId) {
  const u = getUnavailability(state, npcId);
  return u ? u.reason : "Ready";
}
