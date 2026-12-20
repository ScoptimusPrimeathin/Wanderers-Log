// ===========================================================
// DEBT
// ===========================================================
// The clock the whole game hangs from. A payment is due every
// PERIOD days. If the gold is there it is taken; if not, the
// payment is missed, interest is added, and the collectors note
// it. Three misses and the collectors come — for now that is a
// flag and a report line, not a game over. Crude on purpose:
// the point of having it at all is to find out which systems
// matter once something asks for the gold.
// ===========================================================

const DEBT_PERIOD = 30;

state.debt = state.debt || {
  total: 600,       // what you owe altogether
  payment: 60,      // what is due each period
  dueDay: DEBT_PERIOD,
  missed: 0,
  paid: 0,
  history: []       // { day, paid, missed }
};

function getDaysUntilDue(state) {
  return state.debt.dueDay - state.day;
}

// The header chip. Only when it needs you.
function getDebtWarning(state) {
  if (!state.debt || state.debt.total <= 0) return null;
  const d = getDaysUntilDue(state);
  if (d <= 0) return "due today";
  if (d <= 5) return `due ${d}d`;
  if (state.debt.missed > 0 && d <= 10) return "collectors";
  return null;
}

function describeDebt(state) {
  const b = state.debt;
  if (b.total <= 0) return "Paid in full.";
  const d = getDaysUntilDue(state);
  return `${b.payment} gold due in ${d} day${d === 1 ? "" : "s"} · ${b.total} owed`
    + (b.missed ? ` · ${b.missed} missed` : "");
}

// FUNCTION: collectorsCome
// Three misses and they stop sending letters. They take half the
// gold, the biggest pile in the stores, and one made thing; the
// misses reset because they "collected", but the debt does not
// shrink. A second visit with the debt still owed ends the game.
function collectorsCome(state) {
  const b = state.debt;
  const taken = [];
  const gold = Math.floor(state.resources.gold / 2);
  if (gold > 0) { state.resources.gold -= gold; taken.push(gold + " gold"); }
  const piles = ["wood", "stone", "iron", "food"].filter((r) => (state.resources[r] || 0) > 0)
    .sort((x, y) => state.resources[y] - state.resources[x]);
  if (piles.length) { const r = piles[0]; const n = Math.ceil(state.resources[r] * 0.6); state.resources[r] -= n; taken.push(`${n} ${r}`); }
  const made = state.inventory.filter((id) => items[id] && items[id].slot);
  if (made.length) { const id = made[Math.floor(Math.random() * made.length)]; state.inventory.splice(state.inventory.indexOf(id), 1); taken.push(items[id].name); }
  b.visits = (b.visits || 0) + 1;
  b.missed = 0;
  state.flags.collectorsComing = false;
  state.flags.collectorsCame = true;
  reportDayEvent(state, "bad", `The collectors came with people this time. They took ${taken.length ? taken.join(", ") : "what little there was"} and left a mark on the tent pole. ${b.total} still owed.`);
  if (typeof townBarkAll === "function") townBarkAll(state, "collectorsCame", { chance: 0.7 });
  if (b.visits >= 2) {
    state.flags.gameOver = "collectors";
    reportDayEvent(state, "bad", "They said the island would do as payment. You don't think they were joking.");
  }
}

function collectDebt(state) {
  const b = state.debt;
  if (b.total <= 0) return;
  if (state.flags.collectorsComing) { collectorsCome(state); b.dueDay += DEBT_PERIOD; return; }
  const due = Math.min(b.payment, b.total);
  if (state.resources.gold >= due) {
    state.resources.gold -= due;
    b.total -= due;
    b.paid += due;
    b.history.push({ day: state.day, paid: due });
    reportDayEvent(state, b.total > 0 ? "note" : "good", b.total > 0
      ? `The collector's boat came and went. ${due} gold taken; ${b.total} still owed.`
      : `The collector's boat came. ${due} gold taken. You owe nothing.`);
  } else {
    b.missed += 1;
    const interest = Math.round(b.payment * 0.5);
    b.total += interest;
    b.history.push({ day: state.day, missed: true, interest: interest });
    reportDayEvent(state, "bad",
      `The collector's boat came and left empty. ${due} gold was due. ${interest} gold added in interest; ${b.total} owed now.`
      + (b.missed >= 3 ? " They said next time they bring people." : ""));
    if (b.missed >= 3) state.flags.collectorsComing = true;
  }
  b.dueDay += DEBT_PERIOD;
}

registerNewDayHook((state) => {
  if (!state.debt) return;
  if (state.day >= state.debt.dueDay) collectDebt(state);
});
