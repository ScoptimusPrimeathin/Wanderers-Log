// ===========================================================
// SYSTEM: TUTORIALS
// ===========================================================
// A short explanation shown in full THE FIRST TIME a screen is
// seen; every visit after, the same text sits behind a small
// "?" icon instead of taking up permanent space.
// ===========================================================

state.tutorialsSeen = state.tutorialsSeen || {};

function hasSeenTutorial(state, id) {
  return state.tutorialsSeen[id] === true;
}

function markTutorialSeen(state, id) {
  state.tutorialsSeen[id] = true;
}
