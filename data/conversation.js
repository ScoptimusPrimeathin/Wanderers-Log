// ===========================================================
// CONVERSATION CONTEXT
// ===========================================================
// The previous system picked a random line from a pool keyed
// only by regard. A line with no occasion has to justify its own
// existence, which pushes every one of them into being either a
// bland pleasantry or a statement of the character's thesis.
// Neither sounds like a person.
//
// A line needs something to BE ABOUT. Here that comes from four
// places, and a line can require any combination:
//
//   WHERE   they are, which usually means what they're doing
//   WHEN    time of day, weather, season
//   WHAT    is going on — the colony's situation right now
//   TOPIC   what you actually asked them about
//
// A line that matches more conditions is preferred over a
// vaguer one, so the specific comment about the rain beats the
// generic one about the forge.
// ===========================================================

// ---------- WHAT COUNTS AS A SITUATION ----------
// Each returns true when it applies. The editor builds its
// condition list from this, so adding one here makes it
// authorable with no other changes.
// `weight` makes a condition count for more when scoring, so an
// urgent situation beats an ambient one. Somebody bleeding in
// the corner should outrank an observation about the season.
const conversationContexts = {

  // --- Their work ---
  atWork: {
    label: "They're at their workplace",
    test: (c) => c.atWorkplace
  },
  offDuty: {
    label: "They're not working",
    test: (c) => !c.atWorkplace
  },
  atTheBar: {
    label: "Drinking",
    test: (c) => c.location === "tavern"
  },

  // --- Time and weather ---
  morning: { label: "Morning", test: (c) => c.timeOfDay === "morning" },
  night:   { label: "After dark", test: (c) => c.timeOfDay === "night" },
  noon:    { label: "Midday", test: (c) => c.timeOfDay === "noon" },
  dusk:    { label: "Dusk", test: (c) => c.timeOfDay === "dusk" },
  inDungeon: { weight: 2, label: "In the ruins", test: (c) => c.inDungeon },
  inCamp:    { label: "In camp", test: (c) => !c.inDungeon },

  // --- WHAT THEY'RE WORKING ON ---
  // A project is a trigger that lasts days and keeps changing.
  // Four states; each is a reason to have something new to say.
  working:      { weight: 2, label: "On a job", test: (c) => !!c.workState },
  workFirstDay: { weight: 3, label: "First day of work", test: (c) => c.workState === "firstDay" },
  workPartway:  { weight: 3, label: "Partway through work", test: (c) => c.workState === "partway" },
  workLastDay:  { weight: 3, label: "Last day of work", test: (c) => c.workState === "lastDay" },
  workDone:     { weight: 3, label: "Finished yesterday", test: (c) => c.workState === "done" },
  workTown:     { label: "Colony work", test: (c) => c.workKind === "town" },
  workJob:      { label: "Work for you", test: (c) => c.workKind === "job" },
  idleHands:    { label: "Nothing on", test: (c) => !c.workState },
  foodLow:      { weight: 1, label: "Food running out", test: (c) => c.foodDays !== null && c.foodDays <= 5 },
  raining: { weight: 2, label: "Raining", test: (c) => c.weather === "rain" },
  cold:    { label: "Cold season", test: (c) => c.season === "Long Dark" },
  hot:     { label: "Hot season", test: (c) => c.season === "High Sun" },

  // --- What's happening in the colony ---
  partyHurt: {
    weight: 5,
    label: "Somebody came back hurt",
    test: (c) => c.someoneInjured
  },
  someoneSick: {
    weight: 4,
    label: "Somebody's ill",
    test: (c) => c.someoneSick
  },
  // The speaker is the one who's ill. No lines use it yet; a
  // writing round can add them with when: ["selfSick"].
  selfSick: {
    weight: 6,
    label: "They're ill",
    test: (c) => c.selfSick
  },
  foodShort: {
    weight: 5,
    label: "Food is running out",
    test: (c) => c.foodLow
  },
  buildingUp: {
    label: "Something's being built",
    test: (c) => c.projectsRunning > 0
  },
  newArrival: {
    weight: 3,
    label: "Somebody just joined",
    test: (c) => c.daysSinceArrival !== null && c.daysSinceArrival <= 3
  },
  earlyDays: {
    label: "First fortnight",
    test: (c) => c.day <= 14
  },
  settled: {
    label: "The colony's established",
    test: (c) => c.day > 40
  },

  // --- Them specifically ---
  theyreHurt: {
    weight: 4,
    label: "They're injured",
    test: (c) => c.selfInjured
  },
  wasOnExpedition: {
    weight: 3,
    label: "They went out with you today",
    test: (c) => c.selfWasOut
  },
  theirBirthday: {
    weight: 6,
    label: "It's their birthday",
    test: (c) => c.selfBirthday
  }
};

// ---------- WHAT YOU CAN ASK ----------
// Replaces the single "Talk" button. You pick a subject, and
// what they'll say about it depends on how well they know you —
// which is how the regard ladder becomes something you DO
// rather than something that happens to you.
const conversationTopics = {
  work: {
    id: "work", label: "Ask about the work",
    // Always available. It's the safe subject, which is why a
    // stranger will happily talk about it all day.
    minRegard: 0,
    advancesTime: false
  },
  colony: {
    id: "colony", label: "Talk about the colony",
    minRegard: 0,
    advancesTime: false
  },
  others: {
    id: "others", label: "Ask about the others",
    minRegard: 6,
    advancesTime: false
  },
  themselves: {
    id: "themselves", label: "Ask about them",
    // Not until they've decided you're worth answering.
    minRegard: 20,
    advancesTime: true
  },
  past: {
    id: "past", label: "Ask what brought them here",
    minRegard: 48,
    advancesTime: true
  }
};
