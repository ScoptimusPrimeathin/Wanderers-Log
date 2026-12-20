// ===========================================================
// SYSTEM: BEHAVIOUR EVALUATION
// ===========================================================
// Runs a creature's rules and returns what it should do. The
// first matching rule wins, which is why authors order them
// most-specific first.
// ===========================================================

// FUNCTION: buildBehaviourContext
// Everything a condition can ask about, gathered once per
// creature per round.
function buildBehaviourContext(state, self, provisionalTarget) {
  return {
    state: state,
    self: self,
    target: provisionalTarget,
    guards: state.combat.guards || {},
    livingAllies: state.combat.enemies.filter((e) => e.hp > 0).length,
    livingParty: state.combat.allies.filter((a) => a.hp > 0).length
  };
}

// FUNCTION: evaluateBehaviour
// Returns { skills, targeting, say } or null for "no rule
// matched, behave normally".
function evaluateBehaviour(state, self, provisionalTarget) {
  const template = monsters[self.monsterId];
  const rules = template.behaviour || EXAMPLE_BEHAVIOURS[self.monsterId];
  if (!rules || rules.length === 0) return null;

  const ctx = buildBehaviourContext(state, self, provisionalTarget);

  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    const cond = behaviourConditions[rule.when];
    if (!cond) continue;

    let matched = false;
    try {
      matched = cond.test(ctx, rule.value);
    } catch (err) {
      // A malformed rule should never take a fight down with it.
      console.warn("Behaviour rule failed on " + self.monsterId + ":" + rule.id, err);
      continue;
    }
    if (!matched) continue;

    // `say` fires once per fight per rule, so a creature doesn't
    // repeat its own line every round the condition holds.
    if (!self.saidRules) self.saidRules = [];
    let say = null;
    if (rule.say && self.saidRules.indexOf(rule.id) === -1) {
      self.saidRules.push(rule.id);
      say = rule.say;
    }

    return {
      skills: rule.skills && rule.skills.length ? rule.skills : template.skills,
      targeting: rule.targeting || "usual",
      say: say,
      ruleId: rule.id
    };
  }
  return null;
}

// FUNCTION: pickBehaviourTarget
// Applies a rule's targeting preference to the living party.
function pickBehaviourTarget(state, mode, fallback) {
  const living = state.combat.allies.filter((a) => a.hp > 0);
  if (living.length === 0) return null;

  if (mode === "weakest") {
    return living.slice().sort((a, b) => (a.hp / a.health) - (b.hp / b.health))[0];
  }
  if (mode === "strongest") {
    return living.slice().sort((a, b) => (b.hp / b.health) - (a.hp / a.health))[0];
  }
  if (mode === "random") {
    return living[Math.floor(Math.random() * living.length)];
  }
  if (mode === "guard") {
    // Whoever is currently shielding somebody.
    const guardIds = Object.values(state.combat.guards || {});
    const guard = living.find((a) => guardIds.indexOf(a.npcId) !== -1);
    if (guard) return guard;
  }
  if (mode === "support") {
    const healer = living.find((a) =>
      getKnownSkills(state, a.npcId).some((sid) =>
        (skills[sid].effects || []).some((e) => e.kind === "heal")));
    if (healer) return healer;
  }
  return fallback || living[0];
}

// FUNCTION: describeBehaviourRule
// Plain-language summary, used by the editor so an author can
// read back what they just built without parsing their own data.
function describeBehaviourRule(rule) {
  const cond = behaviourConditions[rule.when];
  if (!cond) return "An unrecognised condition.";

  let when = cond.label;
  if (cond.valueField && rule.value !== undefined) {
    when += " " + rule.value;
  }

  const what = (rule.skills && rule.skills.length)
    ? rule.skills.map((s) => (skills[s] ? skills[s].name : s)).join(", ")
    : "its usual attacks";

  const who = behaviourTargeting[rule.targeting || "usual"].label.toLowerCase();

  return `When ${when.toLowerCase()}, it uses ${what} against ${who}.`;
}
