// ===========================================================
// SYSTEM: EXCHANGES
// ===========================================================
state.exchangeLast = state.exchangeLast || {}; // { id: day }, { "bit:<id>": variantId }

// FUNCTION: pickExchange
// The best exchange for this place among people present. Null if
// none applies. Respects cooldowns and bit rotation.
function pickExchange(state, place, presentIds) {
  const pool = exchanges.filter((ex) => {
    if (ex.place !== place && ex.place !== "anywhere") return false;
    const [a, b] = ex.between;
    if (presentIds.indexOf(a) === -1 || presentIds.indexOf(b) === -1) return false;
    if (!state.roster[a] || !state.roster[b]) return false;
    const minKnown = ex.minKnown !== undefined ? ex.minKnown : 10;
    if (getBondValue(state, a, b) < minKnown || getBondValue(state, b, a) < minKnown) return false;
    if (ex.bond) {
      for (const who of Object.keys(ex.bond)) {
        const other = who === a ? b : a;
        const bt = getBondType(state, who, other);
        if ((bt && bt.id ? bt.id : bt) !== ex.bond[who]) return false;
      }
    }
    const last = state.exchangeLast[ex.id];
    if (last !== undefined && state.day - last < (ex.cooldown || 6)) return false;
    if (ex.bit && state.exchangeLast["bit:" + ex.bit] === ex.id) return false;
    return true;
  });
  if (pool.length === 0) return null;
  const ex = pool[Math.floor(Math.random() * pool.length)];
  state.exchangeLast[ex.id] = state.day;
  if (ex.bit) state.exchangeLast["bit:" + ex.bit] = ex.id;
  return ex;
}

// FUNCTION: exchangeHtml
function exchangeHtml(ex) {
  return ex.lines.map(([who, text]) => {
    const quoted = /^["“]/.test(text);
    const name = npcs[who] ? (npcs[who].firstName || npcs[who].name) : who;
    return quoted
      ? `<div class="exchange-line"><span class="exchange-who" style="--own:${npcs[who] && npcs[who].colour ? npcs[who].colour : "inherit"}">${esc(name)}</span> ${esc(text)}</div>`
      : `<div class="exchange-line exchange-action">${esc(text)}</div>`;
  }).join("");
}

// FUNCTION: exchangeLogLines
function exchangeLogLines(ex) {
  return ex.lines.map(([who, text]) => {
    const name = npcs[who] ? (npcs[who].firstName || npcs[who].name) : who;
    return /^["“]/.test(text) ? `  ${name}: ${text}` : `  ${text}`;
  });
}
