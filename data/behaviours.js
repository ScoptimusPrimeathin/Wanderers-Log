// ===========================================================
// CREATURE BEHAVIOUR
// ===========================================================
// A rule engine for how a creature decides what to do. The old
// system had only `phases` — a health threshold that swapped the
// skill list. That covers "gets desperate" and nothing else.
//
// A rule is WHEN something is true, THEN do this. Rules are
// checked in order and the first match wins, so an author orders
// them most-specific first. Anything with no matching rule falls
// back to the creature's plain `skills` list.
//
// WHY A REGISTRY: the editor builds its form from these two
// tables. Adding a condition here makes it appear as an option
// in the creature editor with its label, help text and whatever
// extra field it needs — no editor code changes.
// ===========================================================

const behaviourConditions = {

  always: {
    id: "always", label: "Always",
    help: "Matches every round. Use as a final fallback rule.",
    test: () => true
  },

  selfBelowHealth: {
    id: "selfBelowHealth", label: "Its own health drops below",
    valueField: { type: "number", label: "Share of health", min: 0.05, max: 1, step: 0.05, default: 0.5 },
    help: "0.5 means half health or less.",
    test: (ctx, v) => ctx.self.hp / ctx.self.health <= v
  },

  selfAboveHealth: {
    id: "selfAboveHealth", label: "Its own health is above",
    valueField: { type: "number", label: "Share of health", min: 0.05, max: 1, step: 0.05, default: 0.7 },
    test: (ctx, v) => ctx.self.hp / ctx.self.health > v
  },

  // The case you asked for.
  targetIsGuarded: {
    id: "targetIsGuarded", label: "Someone is shielding its target",
    help: "Fires when a companion has stepped in to intercept.",
    test: (ctx) => ctx.guards && Object.keys(ctx.guards).length > 0
  },

  targetHasCondition: {
    id: "targetHasCondition", label: "Its target is carrying a condition",
    valueField: { type: "ref", ref: "elementConditions", label: "Condition" },
    help: "Lets a creature punish its own setup.",
    test: (ctx, v) => ctx.target && hasCondition(ctx.state,
      ctx.target.npcId ? "ally:" + ctx.target.npcId : "enemy:" + ctx.target.index, v)
  },

  selfHasCondition: {
    id: "selfHasCondition", label: "It is carrying a condition",
    valueField: { type: "ref", ref: "elementConditions", label: "Condition" },
    test: (ctx, v) => hasCondition(ctx.state, "enemy:" + ctx.self.index, v)
  },

  alliesRemaining: {
    id: "alliesRemaining", label: "Other creatures still standing, at most",
    valueField: { type: "number", label: "How many", min: 0, max: 8, default: 0 },
    help: "0 means it is the last one left.",
    test: (ctx, v) => ctx.livingAllies - 1 <= v
  },

  partyLargerThan: {
    id: "partyLargerThan", label: "It is outnumbered by at least",
    valueField: { type: "number", label: "How many", min: 1, max: 6, default: 2 },
    test: (ctx, v) => ctx.livingParty - ctx.livingAllies >= v
  },

  roundAtLeast: {
    id: "roundAtLeast", label: "The fight has lasted at least",
    valueField: { type: "number", label: "Rounds", min: 1, max: 20, default: 4 },
    help: "For creatures that escalate the longer they're kept busy.",
    test: (ctx, v) => ctx.state.combat.round >= v
  },

  anyPartyBelowHealth: {
    id: "anyPartyBelowHealth", label: "Someone in the party is below",
    valueField: { type: "number", label: "Share of health", min: 0.05, max: 1, step: 0.05, default: 0.3 },
    help: "For creatures that go for the kill.",
    test: (ctx, v) => ctx.state.combat.allies.some((a) => a.hp > 0 && a.hp / a.health <= v)
  },

  wasHitLastRound: {
    id: "wasHitLastRound", label: "It was hit last round",
    test: (ctx) => (ctx.state.combat.hitLastRound || []).indexOf("enemy:" + ctx.self.index) !== -1
  }
};

// ===========================================================
// WHAT IT DOES WHEN A RULE MATCHES
// ===========================================================

const behaviourTargeting = {
  usual:     { id: "usual",     label: "Whoever it would normally pick" },
  weakest:   { id: "weakest",   label: "The most wounded" },
  strongest: { id: "strongest", label: "The healthiest" },
  guard:     { id: "guard",     label: "Whoever is shielding the others" },
  support:   { id: "support",   label: "Whoever can heal" },
  random:    { id: "random",    label: "Anyone at all" }
};

// ===========================================================
// WORKED EXAMPLES
// ===========================================================
// Shipped so the editor's creature list has something to copy,
// and so the engine is exercised by real content rather than
// only by whatever an author writes first.
// ===========================================================

const EXAMPLE_BEHAVIOURS = {
  thornwarden: [
    {
      id: "punishGuard",
      when: "targetIsGuarded",
      // Somebody stepped in front. Sweep instead, so interception
      // costs the party rather than solving the round outright.
      skills: ["shellBite"],
      targeting: "guard",
      say: "The Thornwarden shifts its weight toward whoever stepped forward."
    },
    {
      id: "finishWounded",
      when: "anyPartyBelowHealth", value: 0.25,
      skills: ["savageLunge"],
      targeting: "weakest",
      say: "It has noticed someone failing."
    },
    {
      id: "desperate",
      when: "selfBelowHealth", value: 0.3,
      skills: ["savageLunge", "savageLunge", "shellBite"],
      targeting: "random",
      say: "Something gives inside it and the clearing seems to lean inward."
    }
  ],

  boneSentry: [
    {
      id: "lastStand",
      when: "alliesRemaining", value: 0,
      skills: ["hamstring", "wardingStrike"],
      targeting: "strongest",
      say: "The sentry sets itself between you and the passage."
    }
  ]
};
