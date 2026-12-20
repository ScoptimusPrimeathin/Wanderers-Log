// ===========================================================
// BOND TYPES
// ===========================================================
// Bonds are DIRECTIONAL. A toward B and B toward A are separate
// values, which is why several types are naturally one-sided:
// how you feel about somebody is not how they feel about you.
//
// `at` is the strength at which this type is reached. Positive
// and negative run on the same scale in opposite directions.
// ===========================================================

const bondTypes = {

  // ---------- POSITIVE ----------
  steady: {
    id: "steady", name: "Steady", sign: 1, at: 6,
    blurb: "A reliable colleague. No drama in either direction.",
    bonusChance: 0.12
  },
  comrades: {
    id: "comrades", name: "Comrades", sign: 1, at: 20,
    blurb: "Forged by fighting together, and it shows when they do.",
    bonusChance: 0.2,
    // Only reachable through combat, not through town work.
    requiresSource: "combat"
  },
  kindred: {
    id: "kindred", name: "Kindred", sign: 1, at: 20,
    blurb: "Found family. Will step in front of something for them.",
    bonusChance: 0.2,
    covers: true
  },
  mentor: {
    id: "mentor", name: "Mentor", sign: 1, at: 20,
    blurb: "Invested in the other's growth. Naturally one-sided.",
    bonusChance: 0.18,
    // The other direction tends toward `student`.
    pairsWith: "student"
  },
  student: {
    id: "student", name: "Student", sign: 1, at: 20,
    blurb: "Learning from them, and aware of it.",
    bonusChance: 0.18,
    pairsWith: "mentor"
  },
  devoted: {
    id: "devoted", name: "Devoted", sign: 1, at: 48,
    blurb: "Would follow them into anything, and has.",
    bonusChance: 0.3,
    covers: true
  },
  infatuated: {
    id: "infatuated", name: "Infatuated", sign: 1, at: 48,
    blurb: "One-sided, usually unreturned, and awkward for both.",
    bonusChance: 0.28,
    covers: true
  },

  // ---------- NEGATIVE ----------
  wary: {
    id: "wary", name: "Wary", sign: -1, at: 6,
    blurb: "Distrust rather than dislike. Usually from being let down.",
    bonusChance: 0.08
  },
  prickly: {
    id: "prickly", name: "Prickly", sign: -1, at: 20,
    blurb: "Friction without malice. Occasionally wastes a turn.",
    bonusChance: 0.15,
    wastesTurns: 0.1
  },
  rivalry: {
    id: "rivalry", name: "Rivalry", sign: -1, at: 20,
    blurb: "Both hit harder while the other is watching. Cannot Link.",
    bonusChance: 0.25,
    blocksLink: true,
    // THE interesting negative: a bond you would build on purpose.
    damageBonus: 0.15
  },
  resentment: {
    id: "resentment", name: "Resentment", sign: -1, at: 48,
    blurb: "One-sided, from perceived unfairness. They may not know.",
    bonusChance: 0.22
  },
  contempt: {
    id: "contempt", name: "Contempt", sign: -1, at: 48,
    blurb: "Looks down on them. Ugly, and real.",
    bonusChance: 0.2,
    wastesTurns: 0.15
  },
  badBlood: {
    id: "badBlood", name: "Bad Blood", sign: -1, at: 75,
    blurb: "Cohesion cannot regenerate while both are in the party.",
    bonusChance: 0.3,
    blocksLink: true,
    blocksCohesion: true
  }
};

// ===========================================================
// WHAT BUILDS A BOND
// ===========================================================
// Deliberately slow. Bonds drive bonus actions, Links, covering
// and queue drift — the most load-bearing stat in the design —
// and a stat that moves quickly stops meaning anything.
//
// BOND_RATE_MULTIPLIER is the testing dial. Set it to 1 for the
// finished game.
// ===========================================================

const BOND_RATE_MULTIPLIER = 8;

const bondSources = {
  sameParty:      { amount: 0.2, label: "time in the same party" },
  foughtTogether: { amount: 1,   label: "fought side by side" },
  covered:        { amount: 3,   label: "covered for them" },
  linked:         { amount: 2.5, label: "linked with them" },
  bonusAction:    { amount: 0.8, label: "acted on their turn" },
  sharedProject:  { amount: 1,   label: "worked together" },
  camped:         { amount: 2,   label: "camped together" },
  relaxed:        { amount: 2,   label: "time off together" },

  // --- friction ---
  watchedThemFall:  { amount: -2, label: "watched them go down" },
  failedToCover:    { amount: -3, label: "failed to cover them" },
  competedFor:      { amount: -2, label: "competed for the same work" }
};
