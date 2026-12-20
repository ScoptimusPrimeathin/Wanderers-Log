// ===========================================================
// SYSTEM: DAY REPORT
// ===========================================================
// Collects everything that happened overnight so the sleep
// screen can tell the player about it. Before this existed,
// things like an NPC falling ill happened silently in a
// new-day hook and the player only discovered it later by
// noticing someone was unavailable.
//
// Any system with a new-day hook can push a line here. Ordering
// matters: this file must load BEFORE the systems that report
// into it, so `state.dayReport` exists when they run.
// ===========================================================

state.dayReport = state.dayReport || [];

// FUNCTION: reportDayEvent
// `kind` drives the icon and colour on the sleep screen:
// "good" | "bad" | "neutral" | "work"
function reportDayEvent(state, kind, text) {
  state.dayReport.push({ kind: kind, text: text });
}

function clearDayReport(state) {
  state.dayReport = [];
}
