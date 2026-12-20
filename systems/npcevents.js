// ===========================================================
// SYSTEM: CHARACTER EVENTS
// ===========================================================
// The scenes in each NPC's `events` array. Until now they were
// data nobody read. An event fires ONCE, when you arrive somewhere
// its conditions hold, as its own screen with a Continue.
//
// Conditions (all optional, all must hold):
//   minRegard         your regard with this person
//   location          where you must be (a location id)
//   timeOfDay         morning / noon / dusk / night
//   afterDay          day number
//   season            season name
//   requiresFlag      state.flags[x] true
//   requiresEvent     another event id already seen
//   otherNpcRegard    { npcId, min } — your regard with someone else
//   requiresProjectStalled, atWorkSite — not supported yet (pinned);
//                     an event with either never fires
// On firing: marks seen, +3 regard, sets `setsFlag` if given, and
// writes a day-report line so it shows up in the morning too.
// ===========================================================

state.seenEvents = state.seenEvents || {};

function eventConditionsHold(state, npcId, ev) {
  if (state.seenEvents[ev.id]) return false;
  if (ev.requiresProjectStalled || ev.location === "atWorkSite") return false;
  if (ev.minRegard !== undefined && getRelationship(state, npcId) < ev.minRegard) return false;
  if (ev.location && ev.location !== state.location) return false;
  if (ev.timeOfDay && ev.timeOfDay !== state.timeOfDay) return false;
  if (ev.afterDay !== undefined && state.day < ev.afterDay) return false;
  if (ev.season && getSeason(state) !== ev.season) return false;
  if (ev.requiresFlag && state.flags[ev.requiresFlag] !== true) return false;
  if (ev.requiresEvent && !state.seenEvents[ev.requiresEvent]) return false;
  if (ev.otherNpcRegard) {
    const o = ev.otherNpcRegard;
    if (!state.roster[o.npcId]) return false;
    if (getRelationship(state, o.npcId) < (o.min || 0)) return false;
  }
  return true;
}

// FUNCTION: findReadyEvent
// The first event ready for anyone present here. One at a time.
function findReadyEvent(state) {
  if (state.run || state.mode !== "explore") return null;
  const present = getNpcsAtLocation(state.location, state);
  for (const npcId of present) {
    const evs = (npcs[npcId] && npcs[npcId].events) || [];
    for (const ev of evs) {
      if (eventConditionsHold(state, npcId, ev)) return { npcId: npcId, event: ev };
    }
  }
  return null;
}

// FUNCTION: fireEvent
function fireEvent(state, npcId, ev) {
  state.seenEvents[ev.id] = state.day;
  if (ev.setsFlag) state.flags[ev.setsFlag] = true;
  adjustRelationship(state, npcId, 3, "event");
  reportDayEvent(state, "note", `${npcs[npcId].name} — ${ev.id.replace(/([A-Z])/g, " $1").toLowerCase().trim()}.`);
  state.npcEvent = { npcId: npcId, text: ev.text, id: ev.id };
  state.eventReturnMode = "explore";
  state.mode = "npcevent";
}

// Check on arrival. Once per place per period, so an event never
// hijacks a screen you were already standing on.
registerLocationChangeHook((state) => {
  const key = state.location + "|" + state.day + "|" + state.timeOfDay;
  if (state.lastEventCheck === key) return;
  state.lastEventCheck = key;
  const ready = findReadyEvent(state);
  if (ready) fireEvent(state, ready.npcId, ready.event);
});

// FUNCTION: renderNpcEvent
// Speaker lines ("Name: ...") become quoted lines in that person's
// colour; everything else is narration.
function renderNpcEvent() {
  const ev = state.npcEvent;
  if (!ev) { state.mode = "explore"; render(); return; }
  const paras = ev.text.split("\n\n").map((p) => {
    const m = p.match(/^([A-Z][A-Za-z' ]+?): (.*)$/s);
    if (m) {
      const who = Object.values(npcs).find((n) => n.name === m[1]);
      const colour = who && who.colour ? who.colour : "inherit";
      return `<div class="exchange-line"><span class="exchange-who" style="--own:${colour}">${esc(who ? (who.firstName || who.name) : m[1])}</span> ${esc(m[2])}</div>`;
    }
    return `<div class="exchange-line exchange-action">${esc(p)}</div>`;
  }).join("");
  const html = panel(npcs[ev.npcId].name, `<div class="exchange">${paras}</div>`, "person", "accent");
  setSceneHtml(html, [makeChoiceButton("Continue", () => {
    state.npcEvent = null;
    state.mode = state.eventReturnMode || "explore";
    saveToLocalStorage(); render();
  }, "primary")], {});
}
