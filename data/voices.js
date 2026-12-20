// ===========================================================
// VOICE PROFILES
// ===========================================================
// Each character's prose signature, defined as MEASURABLE
// traits rather than "write like author X". Pastiche collapses
// into two or three obvious tics and every character ends up
// sounding like the same impression. Traits don't.
//
// These are checkable. `lintVoice` in systems/voice.js runs a
// character's dialogue against their own profile and reports
// what drifted, which means written content can be verified
// before anyone reads it.
//
// GLOBAL RULE, applies to everyone: no sentences under four
// words. Clipped fragments read as choppy and are a recurring
// failure. Fragments are for a character who is specifically
// bad at talking, and none of these are.
// ===========================================================

const voiceProfiles = {

  tomBlacksmith: {
    id: "tomBlacksmith",
    name: "Tom Ashgrove",

    // The idea in one line, for a writer to hold in mind.
    core: "A tradesman thinking out loud while his hands are busy. Warm, unpolished, says more than he means to and doesn't mind.",

    targets: {
      avgSentenceWords: [10, 26],   // he rambles, but not evenly
      maxFragments: 99,
      contractionRate: [0.5, 1],    // high — informal
      questionRate: [0, 0.15],      // rarely asks; he tells
      subordinateRate: [0.4, 1]     // "which", "because", "so"
    },

    habits: [
      "Joins clauses with 'and' or 'which' rather than stopping.",
      "Reaches for physical comparisons — weight, heat, whether a thing holds.",
      "Understates feeling by describing an object instead.",
      "Will admit something awkward and then keep talking past it."
    ],

    avoid: [
      "Rhetorical questions.",
      "Abstract nouns where a concrete one exists.",
      "Neat closing lines — he trails off rather than landing."
    ],

    sample: "I worked a real forge back home, with a proper chimney and a floor that wasn't sand, so you'll forgive me calling this a fire pit."
  },

  secretary: {
    id: "secretary",
    name: "Mira Callenwood",

    core: "Precise by profession and by temperament. Complete sentences, exact quantities, and a dryness she doesn't flag as humour.",

    targets: {
      avgSentenceWords: [10, 24],
      maxFragments: 99,
      contractionRate: [0, 0.4],    // low — she speaks formally
      questionRate: [0, 0.2],
      subordinateRate: [0.15, 0.7]  // qualified, not relentlessly
    },

    habits: [
      "Qualifies with 'rather', 'very nearly', 'at present' — precision, not hedging.",
      "Gives numbers where another character would give an impression.",
      "States an unflattering fact about herself as though reading it off a ledger.",
      "Lands dry humour without signalling it."
    ],

    avoid: [
      "Slang and heavy contraction.",
      "Exclamation.",
      "Emotional language applied directly to herself — she reports rather than confides."
    ],

    sample: "I don't sleep especially well most nights, because there's rather too much to account for, and I'd be grateful if you didn't repeat that to anyone."
  },

  wrenTheListener: {
    id: "wrenTheListener",
    name: "Wren Sable",

    core: "Manages conversations for a living. The smoothest speech in the colony, used to keep the subject off themselves.",

    targets: {
      avgSentenceWords: [14, 30],
      maxFragments: 99,
      contractionRate: [0.3, 0.8],
      questionRate: [0.2, 0.6],     // HIGH — deflection is the mechanism
      subordinateRate: [0.15, 0.75]
    },

    habits: [
      "Answers a question with a question, or an offer, or an observation about you.",
      "Speaks in long connected clauses that never quite stop for breath.",
      "Names what they are doing while doing it, once regard is high.",
      "Abstract where Tom would be concrete — talks about the shape of things."
    ],

    avoid: [
      "Clipped delivery of any kind. It contradicts the whole character.",
      "Volunteering information unprompted below Devoted.",
      "Warmth expressed directly — it arrives as attention, not statement."
    ],

    sample: "People talk to me, and I've never entirely worked out whether that's a skill I have or just a face I happen to have been born with."
  }
,

  bramTheCook: {
    id: "bramTheCook",
    name: "Bram Ockley",

    core: "Talks constantly and generously and tells you nothing. Every line is him handing you something. The warmth is entirely real and also a way of not being looked at.",

    targets: {
      // A WIDE band on purpose. The previous narrow target made
      // every line the same size, which is exactly what made
      // him read as written rather than spoken.
      avgSentenceWords: [10, 26],
      maxFragments: 99,             // short lines are a tool, not a fault
      contractionRate: [0.6, 1],    // very informal
      questionRate: [0, 0.2],       // he asserts; Wren asks
      subordinateRate: [0.1, 0.7]   // he runs on SOMETIMES, not always
    },

    habits: [
      "Interrupts his own sentence to add a clause, then finishes anyway.",
      "Offers something in nearly every line — food, a seat, the heel of a loaf.",
      "Deflects thanks by claiming the thing was going to waste regardless.",
      "Reaches for kitchen comparisons the way Tom reaches for weight and heat.",
      "Undercuts anything sincere immediately after saying it."
    ],

    avoid: [
      "Asking questions to deflect — that is Wren's move and they must not blur.",
      "Naming his own need below Close. At Wary he is simply relentless.",
      "Sentimentality that he does not then puncture."
    ],

    sample: "Sit, sit — there's a pot on and it's been on since before light, so it's either very good by now or it's a warning to others."
  }
,

  fenTheHunter: {
    id: "fenTheHunter",
    name: "Fen Darrow",

    core: "Terse, precise about the physical world, genuinely elsewhere. Ask her anything and she answers with an observation about an animal. Not cold — she has enormous attention and has never thought to aim it at a person.",

    targets: {
      avgSentenceWords: [6, 18],    // SHORTEST of anyone
      maxFragments: 99,
      // She is MEANT to be clipped. The spread check is a
      // default against accidental monotony, not a law, and
      // forcing her to run on would destroy the character.
      terse: true,
      contractionRate: [0.3, 0.8],
      questionRate: [0, 0.25],
      subordinateRate: [0.05, 0.45] // she does not run on; she stops
    },

    habits: [
      "States a fact and leaves it there, without drawing the conclusion.",
      "Answers a personal question with something about the landscape.",
      "Uses exact numbers — days, counts, distances — where others estimate.",
      "Describes people with the same vocabulary she uses for animals: gait, posture, what they favour.",
      "Corrects herself mid-line when she notices she has been rude."
    ],

    avoid: [
      "Long connected clauses. Bram runs on; she does not.",
      "Warmth expressed as offering — that is Bram's move.",
      "Any line where she asks how somebody is feeling below Close."
    ],

    sample: "Something's been through here dragging a back leg. Two days, maybe three."
  }
,

  odileTheDoctor: {
    id: "odileTheDoctor",
    name: "Odile Harrow",

    core: "Clinical, direct, and entirely without social cushioning. States what she has observed about your body as though reading it aloud from a chart. Not unkind — it does not occur to her that the information might land badly.",

    targets: {
      avgSentenceWords: [8, 24],
      maxFragments: 99,
      contractionRate: [0.2, 0.6],
      questionRate: [0, 0.15],
      subordinateRate: [0.2, 0.7]
    },

    habits: [
      "Opens with an instruction or an observation, never a greeting.",
      "Gives exact figures — hours slept, number of cases, years until.",
      "Qualifies a reassurance immediately after giving it.",
      "Describes people by symptom before name.",
      "States something unflattering about herself in the same flat register as a diagnosis."
    ],

    avoid: [
      "Asking how somebody feels. She observes it instead.",
      "Softening. She does not say 'I'm afraid' or 'unfortunately'.",
      "Admitting uncertainty below regard 95 — that IS the arc."
    ],

    quirk: "Issues single-word instructions as a complete sentence. \"Hands.\" \"Sit.\" \"Both of them.\"",

    sample: "Hold still. You've been favouring that side since you came in."
  }
};

// ===========================================================
// FOR CHARACTERS NOT YET WRITTEN
// ===========================================================
// A default so an unprofiled character still gets checked
// against the rules that apply to everyone.
// ===========================================================

// ===========================================================
// CADENCE — the structural signature
// ===========================================================
// Distinct vocabulary is not enough. If every character's lines
// share one SHAPE, they all sound the same regardless of word
// choice. The default that keeps creeping in is:
//
//     "[statement]"  [stage business]  "[short coda]"
//
// It is a good shape. It is not five characters' shape.
//
// Each person needs their own way of ASSEMBLING a line, and it
// should be noticeable enough to recognise blind. A cadence can
// be structural (where they pause, how they join clauses) or
// lexical (a verbal tic, a repeated construction) — the point is
// that you could identify the speaker with the name removed.
// ===========================================================

const voiceCadences = {

  tomBlacksmith: {
    shape: "Starts mid-thought, as though continuing something. Joins with 'and' rather than stopping. Ends by trailing off rather than landing.",
    marks: ["Opens on a conjunction or a verb", "No stage business — he talks while working", "Rarely a clean final beat"],
    example: "And that's the second time this week the seam's gone on me, which I'd call bad iron if I hadn't cut it myself."
  },

  secretary: {
    shape: "A complete statement, then a corrective clause that narrows it. She revises herself toward precision rather than away from it.",
    marks: ["Second clause tightens the first", "Numbers where others estimate", "Never trails off — she finishes"],
    example: "We have eleven days of stores. Nine, if the weather turns and we cannot get to the woodlot."
  },

  wrenTheListener: {
    shape: "Observation about YOU, then a question that hands the conversation back. The question is the move, every time.",
    marks: ["Ends on a question more often than not", "Subject is the listener, not the speaker", "Long unbroken clauses"],
    example: "You came in the long way round again — is that the walk you like, or is it the arriving you don't?"
  },

  bramTheCook: {
    shape: "An instruction first, then the reason for it, delivered while doing something else. He tells you what to do before he tells you why.",
    marks: ["Opens with an imperative", "Justification arrives after the order", "Interrupts himself to add a clause"],
    example: "Sit down. There's a pot on and there's been a pot on since before light, so you may as well."
  },

  fenTheHunter: {
    shape: "Fragments set side by side with no connective tissue. She states, then states again, and leaves you to join them. When she is being social she attaches a short apology that does not explain itself.",
    marks: ["Two or three short pieces, no 'and' or 'because'", "Exact numbers", "Apologises without elaborating"],
    example: "Back leg's dragging. Two days old. Maybe three."
  }
,

  odileTheDoctor: {
    shape: "An imperative, then the observation that prompted it. She acts on you before she explains, which is exactly the flaw — the information arrives after the intervention.",
    marks: ["Opens on a command", "Explanation follows the instruction", "Exact numbers", "No greeting, ever"],
    example: "Sit down before you ask me anything. You're grey."
  }
};

// ===========================================================
// THE DISCLOSURE LADDER
// ===========================================================
// Applies to EVERY character. The most common failure in
// writing these is having someone state their own central
// problem to a stranger, which is not characterisation — it is
// a character sheet read aloud.
//
//   WARY        Demonstrate the trait. Never name it. The
//               player should learn almost nothing and not
//               quite notice why.
//   ACQUAINTED  Still demonstrating, but now aimed at the
//               player specifically. Warmth arrives as
//               noticing, not as statement.
//   FRIENDLY    They notice their own habit, framed as an
//               observation about the colony rather than a
//               confession about themselves.
//   CLOSE       They can name it plainly. This is where a
//               line about someone's deepest insecurity
//               belongs — not at Wary.
//   DEVOTED     The only tier where they volunteer something
//               unprompted. That is the payoff of the arc.
//
// Words that signal a line has climbed the ladder too early:
// "I've never worked out whether", "the truth is", "what
// frightens me", "I suppose I've always". If one of those
// appears below CLOSE, it is almost certainly misplaced.
// ===========================================================

const EARLY_DISCLOSURE_TELLS = [
  /never (entirely |quite )?worked out whether/i,
  /the truth is/i,
  /what (really )?frightens me/i,
  /I suppose I(\'ve| have) always/i,
  /that\'s the part that sits badly/i,
  /I\'ve never told anyone/i,
  /if I\'m honest with myself/i
];

const DEFAULT_VOICE = {
  core: "Speaks like an ordinary adult with decent communication skills.",
  targets: {
    avgSentenceWords: [12, 32],
    maxFragments: 0,
    contractionRate: [0.2, 0.9],
    questionRate: [0, 0.4],
    subordinateRate: [0.1, 0.8]
  },
  habits: [], avoid: []
};
