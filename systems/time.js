// ===========================================================
// SYSTEM: TIME
// ===========================================================
// Time now moves in DISCRETE PERIODS (morning, noon, dusk,
// night) instead of a plain day counter, and — unlike the
// earlier version of this file — it no longer advances just
// from walking around. It only moves when something explicitly
// says it should, via `advancesTime` or `setTimeOfDay` fields
// on an exit or dialogue choice (see game.js for where those
// get read).
// ===========================================================

// The four periods, in order. advanceTime() walks forward
// through this array and wraps back to index 0 (bumping
// state.day) once it runs past "night".
const TIME_PERIODS = ["morning", "noon", "dusk", "night"];

// Seasons — 28 days each, four to a year. Birthdays are stored
// as { season, day } and matched against these.
const SEASONS = ["Thaw", "High Sun", "Turning", "Long Dark"];
const DAYS_PER_SEASON = 28;

function getSeason(state) {
  return SEASONS[Math.floor((state.day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

function getDayOfSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

function getYear(state) {
  return Math.floor((state.day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

// FUNCTION: isBirthday
function isBirthday(state, npcId) {
  const b = npcs[npcId] && npcs[npcId].birthday;
  if (!b) return false;
  return b.season === getSeason(state) && b.day === getDayOfSeason(state);
}

state.day = state.day || 1;
state.timeOfDay = state.timeOfDay || "morning";

// FUNCTION: advanceTime
// Moves the clock forward by `steps` periods (default 1).
// Crossing from "night" back to "morning" counts as a new day.
function advanceTime(state, steps) {
  steps = steps || 1;
  for (let i = 0; i < steps; i++) {
    const currentIndex = TIME_PERIODS.indexOf(state.timeOfDay);
    const nextIndex = currentIndex + 1;
    if (nextIndex >= TIME_PERIODS.length) {
      // Crossing from night into morning IS a night's sleep,
      // however you got there. Previously only the Rest action
      // healed anyone, so passing time any other way skipped
      // recovery entirely and people never got better.
      const quality = rollSleepQuality(state);
      const before = {};
      Object.keys(npcs).forEach((id) => {
        if (npcs[id].classId) before[id] = getNpcHp(state, id);
      });
      healAllNpcs(state, quality.amount);
      clearDayReport(state);

      state.timeOfDay = TIME_PERIODS[0]; // wrap back to "morning"
      state.day += 1;
      // A new day began — let every registered system react
      // (systems/commissions.js and systems/projects.js use
      // this to advance NPC work).
      onNewDayHooks.forEach((hook) => hook(state));

      // Stash the night so the morning can report it, whether the
      // player slept deliberately or simply ran out of day.
      state.lastNight = {
        good: quality.good,
        reason: quality.reason,
        recovery: Object.keys(before).map((id) => ({
          name: npcs[id].firstName || npcs[id].name,
          gained: getNpcHp(state, id) - before[id],
          after: getNpcHp(state, id),
          max: getMaxHp(state, id)
        })).filter((r) => r.gained > 0),
        events: state.dayReport.slice()
      };
      state.showMorningReport = true;
    } else {
      state.timeOfDay = TIME_PERIODS[nextIndex];
    }

    // The moment the clock enters dusk, roll everyone's evening
    // location ONCE for the rest of dusk and night — never
    // mid-period, which is what keeps someone from flickering
    // between places on every render. Defined in
    // systems/schedules.js, which loads after this file, but by
    // the time advanceTime is actually CALLED (not defined), all
    // scripts have loaded — same reasoning as any other
    // cross-file function reference in this codebase.
    if (state.timeOfDay === "dusk") {
      computeEveningLocations(state);
    }
  }
}

// FUNCTION: setTimeOfDay
// JUMPS straight to a specific period, same day — for moments
// like "you spent the whole day in the dungeon, it's night
// now," as opposed to ticking forward one period at a time.
function setTimeOfDay(state, period) {
  state.timeOfDay = period;
}

// FUNCTION: sleepUntilMorning
// Advances to the NEXT morning, however late it already is —
// which correctly fires the new-day hooks (job progress, trait
// decay, trade income) exactly once on the way through.
function sleepUntilMorning(state) {
  let guard = 0;
  do {
    advanceTime(state, 1);
    guard += 1;
  } while (state.timeOfDay !== "morning" && guard < 8);
}

// FUNCTION: formatTimeOfDay
// Display-only helper: "morning" -> "Morning". Keeps the
// actual stored value lowercase everywhere else, so comparisons
// like `state.timeOfDay === "morning"` stay simple.
function formatTimeOfDay(period) {
  return period.charAt(0).toUpperCase() + period.slice(1);
}

// NOTE: an earlier version of this file registered a
// registerLocationChangeHook that advanced time automatically
// on every move. That's been removed on purpose — time is now
// entirely "notated" (opt-in per action). The hook system
// itself is untouched in game.js, for anything else that DOES
// want to react to every move automatically.
