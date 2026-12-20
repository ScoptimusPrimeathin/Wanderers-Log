// ===========================================================
// SYSTEM: CONVERSATION
// ===========================================================
// Builds the situation, then finds the line that best fits it.
// ===========================================================

// FUNCTION: buildConversationContext
// Everything a line can be keyed to, gathered once.
function buildConversationContext(state, npcId) {
  const npc = npcs[npcId];
  const workplace = npc.schedule ? npc.schedule[state.timeOfDay] : null;

  // "Hurt" means visibly wounded, not unconscious. getUnavailability
  // only reports 'injured' at zero HP, which is far too late to be
  // the thing anybody in camp is remarking on.
  const injured = Object.keys(state.roster).filter((id) => {
    // Guard the CLASS lookup, not just the field — getMaxHp
    // dereferences classes[classId].baseStats and throws for any
    // id that no longer resolves.
    if (!state.roster[id] || !npcs[id]) return false;
    if (!npcs[id].classId || !classes[npcs[id].classId]) return false;
    const max = getMaxHp(state, id);
    return max > 0 && getNpcHp(state, id) / max <= 0.5;
  });
  const sick = Object.keys(state.npcStatus || {}).filter((id) => {
    const u = getUnavailability(state, id);
    return u && u.kind === "sick";
  });

  return {
    npcId: npcId,
    location: state.location,
    atWorkplace: workplace === state.location,
    timeOfDay: state.timeOfDay,
    season: getSeason(state),
    weather: state.weather || "clear",
    day: state.day,

    someoneInjured: injured.length > 0,
    someoneSick: sick.length > 0,
    foodLow: (state.resources.food || 0) < 10,
    projectsRunning: Object.keys(state.projects || {}).length,
    daysSinceArrival: state.lastArrivalDay !== undefined
      ? state.day - state.lastArrivalDay : null,

    selfInjured: injured.indexOf(npcId) !== -1,
    selfSick: sick.indexOf(npcId) !== -1,
    selfWasOut: (state.tookOutToday || []).indexOf(npcId) !== -1,
    selfBirthday: isBirthday(state, npcId),

    regard: getRelationship(state, npcId),
    tier: describeRelationship(state, npcId),

    inDungeon: !!state.run,
    foodDays: typeof getFoodDays === "function" ? getFoodDays(state) : null,

    // What they're on, and where in it they are.
    workState: workStateFor(state, npcId),
    workKind: (typeof getAllWork === "function" ? (getAllWork(state).find((w) => w.worker === npcId) || {}).kind : null) || null,

    // Who else is here (same place in camp, same party in the field).
    present: presentWith(state, npcId),
    // People who arrived in the last week, for first impressions.
    newcomers: Object.keys(state.roster).filter((id) => state.roster[id] && id !== npcId
      && state.arrivalDay && state.arrivalDay[id] !== undefined && state.day - state.arrivalDay[id] <= 7)
  };
}

// FUNCTION: workStateFor
// firstDay / partway / lastDay / done (the morning after) / null.
function workStateFor(state, npcId) {
  if (typeof getAllWork !== "function") return null;
  const w = getAllWork(state).find((x) => x.worker === npcId);
  if (w) {
    const total = w.daysTotal || (w.daysLeft + (w.daysWorked || 0));
    if (w.daysWorked === 0 || w.daysWorked === undefined && w.daysLeft === total) return "firstDay";
    if (w.daysLeft <= 1) return "lastDay";
    return "partway";
  }
  const done = (state.lastWorkDone || {})[npcId];
  if (done !== undefined && state.day - done <= 1) return "done";
  return null;
}

// FUNCTION: presentWith
function presentWith(state, npcId) {
  if (state.run) return state.party.filter((id) => id !== npcId);
  if (typeof getNpcsAtLocation !== "function") return [];
  return getNpcsAtLocation(state.location, state).filter((id) => id !== npcId);
}

// FUNCTION: lineMatches
// Whether a line's conditions hold, and how specific it is.
// Returns -1 for no match, otherwise the number of conditions
// satisfied — so a line that fits three things beats one that
// fits one, and the rain comment wins over the generic.
function lineMatches(line, ctx, topic) {
  // Reactions fire from events (systems/barks.js), never as talk.
  if (line.react && topic !== "__react:" + line.react) return -1;
  if (!line.react && topic && topic.indexOf("__react:") === 0) return -1;
  if (topic && topic.indexOf("__react:") === 0) topic = "idle";

  // Topic first: a line written as an answer about their past
  // should never surface as idle chatter.
  if (line.topic && line.topic !== topic) return -1;
  if (!line.topic && topic && topic !== "idle") return -1;

  // Per-trade work comments: only while they hold that trade.
  if (line.trade && npcs[ctx.npcId].classId !== line.trade) return -1;

  // PAIRS. `with: id` needs that person present. `about: id` needs
  // the speaker to KNOW them (bond either way above 10), and
  // `aboutType` the speaker's current bond type toward them.
  // `aboutNew: { trade | trait }` matches any newcomer who fits,
  // and the line may use {name}.
  if (line.with && ctx.present.indexOf(line.with) === -1) return -1;
  if (line.about) {
    if (!state.roster[line.about]) return -1;
    const known = Math.max(getBondValue(state, ctx.npcId, line.about), getBondValue(state, line.about, ctx.npcId));
    if (known < 10) return -1;
    if (line.aboutType) {
      const bt = getBondType(state, ctx.npcId, line.about);
      if ((bt && bt.id ? bt.id : bt) !== line.aboutType) return -1;
    }
  }
  if (line.aboutNew) {
    const fits = ctx.newcomers.filter((id) =>
      (!line.aboutNew.trade || npcs[id].classId === line.aboutNew.trade)
      && (!line.aboutNew.trait || (typeof hasTrait === "function" && hasTrait(state, id, line.aboutNew.trait))));
    if (fits.length === 0) return -1;
    line.__newcomer = fits[0];
  }

  // Regard gate.
  if (line.minRegard !== undefined && ctx.regard < line.minRegard) return -1;
  if (line.maxRegard !== undefined && ctx.regard > line.maxRegard) return -1;

  let score = 0;
  const conditions = line.when || [];
  for (let i = 0; i < conditions.length; i++) {
    const c = conversationContexts[conditions[i]];
    if (!c) continue;
    if (!c.test(ctx)) return -1; // ALL listed conditions must hold
    score += (c.weight || 1);
  }

  // Prefer the HIGHEST-regard line the player qualifies for. A
  // stranger and a confidant asking the same question were
  // getting the same answer at random, because both lines
  // matched equally well.
  if (line.minRegard !== undefined) score += 1 + (line.minRegard / 20);
  return score;
}

// FUNCTION: pickContextualLine
// The best-fitting line, with ties broken at random so a
// situation doesn't always produce the same words.
function pickContextualLine(state, npcId, topic) {
  const npc = npcs[npcId];
  let pool = (npc.lines || []).concat(getEventLines(state, npcId));

  // BACK-COMPAT: a character still using tier-keyed talkPools is
  // folded into the same pool, with the tier becoming a regard
  // gate. Nobody should be second-class just because they were
  // written before the context system existed.
  if (npc.talkPools) {
    const TIER_REGARD = { Wary: 0, Acquainted: 6, Friendly: 20, Close: 48, Devoted: 95 };
    Object.keys(npc.talkPools).forEach((tier) => {
      (npc.talkPools[tier] || []).forEach((text) => {
        pool.push({ text: text, minRegard: TIER_REGARD[tier] || 0 });
      });
    });
  }

  if (pool.length === 0) return null;

  const ctx = buildConversationContext(state, npcId);

  let best = -1;
  let candidates = [];
  pool.forEach((line) => {
    const score = lineMatches(line, ctx, topic || "idle");
    if (score < 0) return;
    if (score > best) { best = score; candidates = [line]; }
    else if (score === best) candidates.push(line);
  });

  if (candidates.length === 0) return null;
  // Don't repeat the line said last time in this slot, when there's a choice.
  state.lineLast = state.lineLast || {};
  const slot = npcId + ":" + (topic || "idle");
  if (candidates.length > 1) {
    const fresh = candidates.filter((l) => l.text !== state.lineLast[slot]);
    if (fresh.length) candidates = fresh;
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  state.lineLast[slot] = chosen.text;
  // A line's text can be a function of state (Mira reading out the
  // food count). Resolve it here, once, so every caller gets a
  // plain string and nobody prints the function's source.
  let text = typeof chosen.text === "function" ? chosen.text(state) : chosen.text;
  if (chosen.__newcomer && typeof text === "string" && text.indexOf("{name}") !== -1) {
    const n = npcs[chosen.__newcomer];
    text = text.replace(/\{name\}/g, n.firstName || n.name);
  }
  return text === chosen.text ? chosen : Object.assign({}, chosen, { text: text });
}

// ===========================================================
// LIFE EVENTS
// ===========================================================
// Temporary lines that enter the pool when something happens to
// a person and leave when it stops being news. This is what
// makes a character feel like they have a life running
// alongside yours rather than a fixed script.
// ===========================================================

state.npcEvents = state.npcEvents || {}; // { npcId: [{ id, until, lines }] }

// FUNCTION: addNpcEvent
function addNpcEvent(state, npcId, eventId, daysLasting, lines) {
  if (!state.npcEvents[npcId]) state.npcEvents[npcId] = [];
  // Re-adding refreshes rather than stacking.
  state.npcEvents[npcId] = state.npcEvents[npcId].filter((e) => e.id !== eventId);
  state.npcEvents[npcId].push({
    id: eventId,
    until: state.day + daysLasting,
    lines: lines
  });
}

function getEventLines(state, npcId) {
  const events = state.npcEvents[npcId] || [];
  let out = [];
  events.forEach((e) => { out = out.concat(e.lines || []); });
  return out;
}

// Events expire on their own.
registerNewDayHook((state) => {
  Object.keys(state.npcEvents || {}).forEach((npcId) => {
    state.npcEvents[npcId] = state.npcEvents[npcId].filter((e) => e.until > state.day);
    if (state.npcEvents[npcId].length === 0) delete state.npcEvents[npcId];
  });
});

// FUNCTION: getAvailableTopics
// Which subjects you can raise, given how well they know you.
function getAvailableTopics(state, npcId) {
  const regard = getRelationship(state, npcId);
  return Object.keys(conversationTopics)
    .map((id) => conversationTopics[id])
    .filter((t) => regard >= t.minRegard)
    .filter((t) => pickContextualLine(state, npcId, t.id) !== null);
}

// FUNCTION: describeWhyTopicLocked
// So a missing subject reads as "not yet" rather than as the
// game having nothing there.
function describeWhyTopicLocked(state, npcId, topicId) {
  const t = conversationTopics[topicId];
  if (!t) return null;
  const regard = getRelationship(state, npcId);
  if (regard < t.minRegard) {
    return "They'd change the subject.";
  }
  return null;
}
