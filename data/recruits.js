// ===========================================================
// RECRUITMENT CANDIDATES
// ===========================================================
// Future companions, written by hand rather than generated —
// each is a real character with their own appearance, class,
// and personality, same as Tom, the Secretary, or Wren.
//
// They don't exist in the world until they arrive. Each has:
//   unlockConditions — a function(state) checking whatever
//                      hidden gate applies (colony development,
//                      a day threshold, a founded district...).
//                      Hidden from the player entirely — no UI
//                      anywhere hints these exist before they show up.
//   arrivalChance    — once conditions are met, the daily odds
//                      (0-1) that THIS is the day they show up.
// ===========================================================

const recruitCandidates = {

  yulenTheDiver: {
    id: "yulenTheDiver",
    name: "Yulen Tesk",
    firstName: "Yulen", lastName: "Tesk",
    species: "human",
    pronouns: "he/him",
    presentation: "Weathered and unfussy; dresses for the water.",
    age: 37,
    birthday: { season: "High Sun", day: 14 },
    jobTitle: "Diver",
    knownLikes: [], knownDislikes: [],
    trueLikes: ["wraithsilver", "sinew"],
    trueDislikes: ["driedHerbs"],
    relations: [],
    face: "Salt-cracked skin and pale squint-lines fanning from the corners of his eyes.",
    build: "More shoulder than height, built by years of hauling himself out of cold water.",
    background: [
      { atRegard: 0, text: "Came in on a trading boat and didn't leave with it." },
      { atRegard: 8, text: "Dove wrecks on the mainland coast. Says the pay was better and the company worse." }
    ],
    classId: "quartermaster",
    appearance: "Weathered dark skin, salt-cracked hands, a diver's build — more shoulder than height. Wears a wetsuit patched so many times the original material barely shows. Never quite still, even standing.",
    growthModifiers: { strength: 1.0, health: 1.1, defense: 1.0, dexterity: 1.15, accuracy: 1.1, willpower: 0.85 },
    uniqueTrait: "quietlyObservant",
    startingTraits: ["warmhearted"],
    schedule: { morning: "port", noon: "port", dusk: "tavern", night: "port" },
    dialogue: {
      start: {
        text: "\"Current's been strange lately. Ships love an excuse to explain away being late.\"",
        choices: [{ label: "Leave", next: null }]
      }
    },

    // Hidden condition: the colony has to look like somewhere
    // worth stopping — Artisan Row founded, real time passed.
    // Nothing in the game hints at this before it's true.
    unlockConditions: (state) => isDistrictUnlocked(state, "artisanRow") && state.day >= 5,
    arrivalChance: 0.25
  }

  // HOW TO ADD A NEW CANDIDATE:
  // 1. Write them like any other npc — appearance, class,
  //    traits, growthModifiers, a small dialogue tree.
  // 2. Set unlockConditions to whatever hidden gate fits their
  //    story (a building, a day count, a relationship level,
  //    a flag from an event).
  // 3. Pick arrivalChance — how eager they are, once eligible.
  // 4. That's it — systems/recruitment.js rolls them in
  //    automatically once conditions are met.

};
