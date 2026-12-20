// ===========================================================
// SYSTEM: VOICE LINTING
// ===========================================================
// Measures a character's dialogue against their own profile.
// The point is that written content can be CHECKED before
// anybody reads it — which matters when the whole arrangement
// is that some content gets written and not reviewed.
//
// This is a writing tool, not a game system. Nothing in play
// calls it; it runs from the debug menu.
// ===========================================================

function splitSentences(line) {
  return line.split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter(Boolean);
}

// FUNCTION: measureVoice
// Raw numbers for one character's dialogue.
function measureVoice(npcId) {
  const npc = npcs[npcId];
  if (!npc || (!npc.talkPools && !npc.lines)) return null;

  const lines = [];
  // Both formats: the old tier-keyed talkPools and the newer
  // context-keyed `lines` array.
  Object.keys(npc.talkPools || {}).forEach((tier) => {
    npc.talkPools[tier].forEach((l) => lines.push(l.replace(/^"|"$/g, "")));
  });
  (npc.lines || []).forEach((entry) => {
    if (entry && typeof entry.text === "string") {
      lines.push(entry.text.replace(/^"|"$/g, ""));
    }
  });
  // Only string entries — a dialogue value can be a nested
  // object (shop flows, branching nodes), and stringifying one
  // produced "[object Object]" in the results.
  Object.keys(npc.dialogue || {}).forEach((k) => {
    const v = npc.dialogue[k];
    if (typeof v === "string") lines.push(v.replace(/^"|"$/g, ""));
    else if (Array.isArray(v)) v.forEach((x) => {
      if (typeof x === "string") lines.push(x.replace(/^"|"$/g, ""));
    });
  });
  if (lines.length === 0) return null;

  const sentences = [];
  lines.forEach((l) => splitSentences(l).forEach((s) => sentences.push(s)));

  const words = sentences.map((s) => s.split(/\s+/).length);
  const fragments = sentences.filter((s) => s.split(/\s+/).length < 4);
  const questions = sentences.filter((s) => s.indexOf("?") !== -1);
  const contracted = lines.filter((l) => /\b\w+'(s|t|re|ve|ll|d|m)\b/.test(l));
  const subordinate = sentences.filter((s) =>
    /\b(which|because|although|while|so that|and I|, and|, but|rather than)\b/i.test(s));

  // VARIANCE matters more than the mean. Optimising toward an
  // average sentence length is what produced a character who
  // said everything in one long elegant clause every time. Real
  // speech swings hard — a four-word line next to a thirty-word
  // one is what makes either of them land.
  const mean = words.reduce((a, b) => a + b, 0) / words.length;
  const spread = Math.sqrt(
    words.reduce((s, w) => s + Math.pow(w - mean, 2), 0) / words.length);

  return {
    lines: lines.length,
    sentences: sentences.length,
    shortest: Math.min.apply(null, words),
    longest: Math.max.apply(null, words),
    spread: spread,
    avgSentenceWords: mean,
    fragments: fragments,
    fragmentCount: fragments.length,
    questionRate: questions.length / sentences.length,
    contractionRate: contracted.length / lines.length,
    subordinateRate: subordinate.length / sentences.length
  };
}

// FUNCTION: lintVoice
// Compares measurements against the profile and returns a list
// of what drifted. An empty list means it reads as that person.
function lintVoice(npcId) {
  const m = measureVoice(npcId);
  if (!m) return { ok: false, notes: ["No dialogue to measure."] };

  const profile = voiceProfiles[npcId] || DEFAULT_VOICE;
  const t = profile.targets;
  const notes = [];

  const inRange = (v, range) => v >= range[0] && v <= range[1];

  // NOTE: fragments are no longer banned outright. A short line
  // is a tool — it is a RUN of them, with nothing long between,
  // that reads as choppy. So the test is the proportion.
  const fragShare = m.fragmentCount / m.sentences;
  if (fragShare > 0.3) {
    notes.push(`${(fragShare * 100).toFixed(0)}% of sentences are under four words — that reads as clipped.`);
  }

  // The failure this replaced: everything the same length.
  if (m.spread < 6 && !t.terse) {
    notes.push(`Sentence lengths barely vary (spread ${m.spread.toFixed(1)}). Every line the same size reads as written, not spoken — mix short and long.`);
  }
  if (m.longest < 18 && !t.terse) {
    notes.push(`Longest sentence is only ${m.longest} words; nobody ever really runs on.`);
  }
  if (!inRange(m.avgSentenceWords, t.avgSentenceWords)) {
    notes.push(`Average sentence ${m.avgSentenceWords.toFixed(1)} words; wants ${t.avgSentenceWords[0]}-${t.avgSentenceWords[1]}.`);
  }
  if (!inRange(m.questionRate, t.questionRate)) {
    notes.push(`Questions ${(m.questionRate * 100).toFixed(0)}% of sentences; wants ${(t.questionRate[0] * 100)}-${(t.questionRate[1] * 100)}%.`);
  }
  if (!inRange(m.contractionRate, t.contractionRate)) {
    notes.push(`Contractions in ${(m.contractionRate * 100).toFixed(0)}% of lines; wants ${(t.contractionRate[0] * 100)}-${(t.contractionRate[1] * 100)}%.`);
  }
  if (!inRange(m.subordinateRate, t.subordinateRate)) {
    notes.push(`Connected clauses in ${(m.subordinateRate * 100).toFixed(0)}% of sentences; wants at least ${(t.subordinateRate[0] * 100)}%.`);
  }

  return { ok: notes.length === 0, notes: notes, measured: m };
}

// FUNCTION: lintDisclosure
// Flags lines that name a character's inner life too early.
// A stranger hearing someone's central insecurity is the single
// most common failure in this kind of writing, and it is
// mechanically detectable often enough to be worth checking.
function lintDisclosure(npcId) {
  const npc = npcs[npcId];
  if (!npc || !npc.talkPools) return [];

  const EARLY = ["Wary", "Acquainted", "Friendly"];
  const found = [];

  EARLY.forEach((tier) => {
    (npc.talkPools[tier] || []).forEach((line) => {
      EARLY_DISCLOSURE_TELLS.forEach((pattern) => {
        if (pattern.test(line)) {
          found.push({
            tier: tier,
            line: line.slice(0, 70) + "...",
            why: "Names an inner state at " + tier + "; belongs at Close or later."
          });
        }
      });
    });
  });
  return found;
}

// FUNCTION: lintCadence
// Catches STRUCTURAL monotony — lines that all assemble
// themselves the same way. Distinct vocabulary does not save a
// character whose every line is the same shape, and this is the
// failure that is hardest to see by reading, because each line
// looks fine on its own.
//
// The default that keeps reappearing:
//     "[statement]"  [stage business]  "[short coda]"
function lintCadence(npcId) {
  const npc = npcs[npcId];
  const lines = [];
  Object.keys(npc.talkPools || {}).forEach((tier) => {
    (npc.talkPools[tier] || []).forEach((l) => lines.push(l));
  });
  (npc.lines || []).forEach((e) => {
    if (e && typeof e.text === "string") lines.push(e.text);
  });
  if (lines.length < 4) return [];

  const notes = [];

  // How many use narration BETWEEN two quoted pieces? The whole
  // line is itself wrapped in quotes, so the test is whether a
  // quote CLOSES, prose happens, and another quote OPENS.
  const sandwiched = lines.filter((l) => {
    const t = l.replace(/\\"/g, '"');
    const inner = t.replace(/^"|"$/g, "");        // strip the outer pair
    return /"\s*[^"]*[a-z][^"]*\s*"/.test(inner); // prose between quotes
  });
  const share = sandwiched.length / lines.length;
  if (share > 0.35) {
    notes.push(`${(share * 100).toFixed(0)}% of lines are quote / stage-business / quote. That shape is fine once; as a default it flattens everyone into the same rhythm.`);
  }

  // Do too many open the same way?
  const openers = {};
  lines.forEach((l) => {
    const first = l.replace(/[\\"']/g, "").trim().split(/\s+/)[0];
    if (first) openers[first.toLowerCase()] = (openers[first.toLowerCase()] || 0) + 1;
  });
  Object.keys(openers).forEach((w) => {
    if (openers[w] >= 4) {
      notes.push(`${openers[w]} lines open with "${w}".`);
    }
  });

  // Are the endings all the same length? A character whose every
  // line lands on a short beat is doing one trick.
  const enders = lines.map((l) => {
    const parts = l.replace(/\\"/g, '"').split(/(?<=[.?!])\s+/);
    return parts[parts.length - 1].split(/\s+/).length;
  });
  const shortEndings = enders.filter((n) => n <= 4).length / enders.length;
  if (shortEndings > 0.55) {
    notes.push(`${(shortEndings * 100).toFixed(0)}% of lines end on a very short beat. Vary where they land.`);
  }

  return notes;
}

// FUNCTION: lintAllVoices
function lintAllVoices() {
  return Object.keys(npcs)
    .filter((id) => npcs[id].talkPools || npcs[id].lines)
    .map((id) => ({
      id: id,
      name: npcs[id].name,
      result: lintVoice(id),
      disclosure: lintDisclosure(id),
      cadence: lintCadence(id)
    }));
}
