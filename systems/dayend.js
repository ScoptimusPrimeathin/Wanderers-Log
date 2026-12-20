// ===========================================================
// SYSTEM: END OF DAY
// ===========================================================
// Runs LAST. Anything that must happen only after every other
// new-day hook has read the day's state belongs here.
//
// This file exists because `tookOutToday` was being cleared
// inside the commissions hook, which is registered well before
// the projects hook. Projects therefore always read an empty
// list. The rule now: whoever CONSUMES a per-day flag never
// clears it; clearing happens here, after everyone has looked.
//
// LOAD ORDER: this file must be the last new-day hook
// registered, so its script tag goes after every other system.
// ===========================================================

registerNewDayHook((state) => {
  // Who was out with you yesterday. Read by projects,
  // commissions and npcxp; cleared only once all of them have.
  clearTookOutToday(state);

  // The expedition itself is over — people go back to their own
  // work and their own schedules.
  if (!state.expeditionActive) disbandExpedition(state);
});
