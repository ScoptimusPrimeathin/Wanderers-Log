// ===========================================================
// EXCHANGES — two people talking in front of you
// ===========================================================
// A short scripted trade between two NPCs. Fires where both are
// present: at the tavern at dusk, in camp between rooms of the
// ruins, and right after a Link in combat.
//
//   between:  [A, B]          both must be present
//   place:    "tavern" | "camp" | "afterLink" | "anywhere"
//   bond:     { AtoB: type, BtoA: type }  optional; directional
//   minKnown: both directions' bond value at least this (default 10)
//   cooldown: days before it can fire again (default 6)
//   lines:    [[speakerId, "text"], ...]
//
// A BIT is just an exchange with several variants sharing a
// `bit` id; the picker avoids repeating the last variant of a bit.
// ===========================================================

const exchanges = [

  // --- Bram feeds Marie. She says she isn't hungry. She eats it. ---
  { id: "bowl1", bit: "bramFeedsMarie", between: ["bramTheCook", "marie"], place: "tavern", minKnown: 6,
    lines: [["bramTheCook", "He sets a bowl down in front of her. \"Eat up! You've been on your feet all day.\""], ["marie", "\"Oh, I'm not hungry! Thank you, though.\""], ["marie", "She eats it."]] },
  { id: "bowl2", bit: "bramFeedsMarie", between: ["bramTheCook", "marie"], place: "tavern", minKnown: 6,
    lines: [["marie", "\"I already ate.\""], ["bramTheCook", "\"I know you're not hungry. Eat it anyway, for me.\""], ["marie", "She eats all of it."]] },
  { id: "bowl3", bit: "bramFeedsMarie", between: ["bramTheCook", "marie"], place: "tavern", minKnown: 20,
    lines: [["marie", "\"You don't have to keep doing this.\""], ["bramTheCook", "\"I know I don't. I like to.\""], ["marie", "\"...Is there bread?\""]] },

  // --- Marie watches Tom work. ---
  { id: "steady1", between: ["tomBlacksmith", "marie"], place: "camp", minKnown: 10,
    lines: [["marie", "\"How do you not drop things?\""], ["tomBlacksmith", "\"I drop things.\""], ["marie", "\"You don't look like you do.\""], ["tomBlacksmith", "\"That's the trick.\""]] },
  { id: "steady2", between: ["tomBlacksmith", "marie"], place: "afterLink", minKnown: 10,
    lines: [["marie", "\"Did we— was that right?\""], ["tomBlacksmith", "\"It worked.\""], ["marie", "\"It worked!\""]] },
  { id: "steady3", between: ["tomBlacksmith", "marie"], place: "camp", minKnown: 30, bond: { "marie": "student" },
    lines: [["marie", "\"I'm going to finish the fence today.\""], ["tomBlacksmith", "\"Good.\""], ["marie", "\"You're supposed to say 'I know you will.'\""], ["tomBlacksmith", "\"I know you will.\""], ["marie", "\"Thank you.\""]] },

  // --- Odile and Mira, two ledgers. ---
  { id: "ledgers1", between: ["odileTheDoctor", "secretary"], place: "tavern", minKnown: 10,
    lines: [["odileTheDoctor", "\"Your count of the herbs is wrong.\""], ["secretary", "\"My count is what's in the crate.\""], ["odileTheDoctor", "\"Then the crate is wrong.\""]] },

  // --- Fen and Wren, two people who notice things, noticing each other not talking. ---
  { id: "quiet1", between: ["fenTheHunter", "wrenTheListener"], place: "camp", minKnown: 10,
    lines: [["fenTheHunter", "Fen says nothing. Wren says nothing. It goes on for a while, and seems to suit them both."]] }
];
