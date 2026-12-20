// ===========================================================
// UI COMPONENTS
// ===========================================================
// Small library for building STRUCTURED screens instead of
// walls of text. Every function here returns an HTML string;
// screens compose them and hand the result to setSceneHtml().
//
// Icons are INLINE SVG rather than an icon font or image files,
// for two reasons: they inherit the current theme color via
// `currentColor` (so they re-skin along with everything else
// when you change zones), and they need no network request,
// which keeps the game fully offline.
// ===========================================================

const icons = {
  // Each is a 16x16 path drawn in currentColor.
  // Door: the leave slot. An open door with the handle side out.
  arrowLeft: '<path d="M13 8H3"/><path d="M7 4L3 8l4 4"/>',
  escape: '<path d="M10 2H4v12h6"/><path d="M8 8h7"/><path d="M12.5 5.5L15 8l-2.5 2.5"/>',
  door: '<path d="M10 2H3v12h7"/><path d="M10 2l4 1.5v9L10 14"/><circle cx="8.3" cy="8" r=".6" fill="currentColor"/>',
  flare: '<path d="M8 14V7"/><path d="M5.5 7h5l-.8-3h-3.4z"/><path d="M8 4V2"/><path d="M4.5 2.5l1.5 1.5M11.5 2.5L10 4"/>',
  heart:    '<path d="M8 14s-5-3.2-5-6.6A2.9 2.9 0 0 1 8 5.5a2.9 2.9 0 0 1 5 1.9C13 10.8 8 14 8 14z"/>',
  flame:    '<path d="M8 1.5s3.5 3 3.5 6a3.5 3.5 0 1 1-7 0c0-1.3.6-2.3 1.2-3 .2 1 .8 1.6 1.4 1.6.9 0 .9-1.4.9-4.6z"/>',
  pack:     '<path d="M4 5h8v9H4z"/><path d="M6.5 5V3.5h3V5"/>',
  eye:      '<path d="M1.5 8S4 4 8 4s6.5 4 6.5 4-2.5 4-6.5 4-6.5-4-6.5-4z"/><circle cx="8" cy="8" r="1.6"/>',
  sword:    '<path d="M13.5 2.5 7 9m-2 2-1.5 1.5M6 10l-.8.8 1 1 .8-.8M13.5 2.5H11L5 8.5l2 2 6-6z"/>',
  shield:   '<path d="M8 1.8 13 3.5v4.2c0 3-2.2 5.4-5 6.5-2.8-1.1-5-3.5-5-6.5V3.5z"/>',
  boot:     '<path d="M4 2.5h3v6l4 2v3H4z"/>',
  coin:     '<circle cx="8" cy="8" r="5.5"/><path d="M8 5.4v5.2M6.4 6.6h3.2M6.4 9.4h3.2"/>',
  clock:    '<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.3 1.6"/>',
  person:   '<circle cx="8" cy="5.2" r="2.4"/><path d="M3.4 13.6c0-2.6 2-4.4 4.6-4.4s4.6 1.8 4.6 4.4"/>',
  people:   '<circle cx="6" cy="5.4" r="2.1"/><path d="M2 13.4c0-2.3 1.8-3.9 4-3.9s4 1.6 4 3.9"/><path d="M11 5.6a2 2 0 1 1 1.6 3.3c1.4.4 2.4 1.7 2.4 3.4"/>',
  lock:     '<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.6 7V5.2a2.4 2.4 0 0 1 4.8 0V7"/>',
  check:    '<path d="M3 8.4 6.4 12 13 4.6"/>',
  star:     '<path d="M8 2 9.8 6h4.2l-3.4 2.6L11.8 13 8 10.4 4.2 13l1.2-4.4L2 6h4.2z"/>',
  hammer:   '<path d="M9.5 3.2 12.8 6.5 11 8.3 7.7 5zM7 6l-4.4 4.4a1.4 1.4 0 0 0 2 2L9 8"/>',
  warning:  '<path d="M8 2.2 14.5 13.4h-13z"/><path d="M8 6.4v3M8 11.2v.1"/>',
  arrowUp:  '<path d="M8 13V3.4M4.2 7.2 8 3.4l3.8 3.8"/>',
  arrowDown: '<path d="M8 3v9.6M4.2 8.8 8 12.6l3.8-3.8"/>',

  // --- Elements ---
  ember:   '<path d="M8 14c2.4 0 4-1.6 4-3.8 0-2.8-2.6-3.6-2-7.2-2 .8-4.4 3-4.4 5.6 0 .9.3 1.6.7 2.1-.9-.2-1.5-1-1.7-1.9-.4.7-.6 1.5-.6 2.3C4 12.4 5.6 14 8 14Z"/>',
  tide:    '<path d="M8 2.4c2.6 3 4.2 5 4.2 7A4.2 4.2 0 0 1 8 13.6 4.2 4.2 0 0 1 3.8 9.4c0-2 1.6-4 4.2-7Z"/>',
  verdant: '<path d="M8 14V7M8 7c0-2.2 1.8-4 4-4 0 2.2-1.8 4-4 4ZM8 9c0-1.8-1.5-3.2-3.3-3.2C4.7 7.6 6.2 9 8 9Z"/>',
  stone:   '<path d="m8 2.6 4.6 2.7v5.4L8 13.4l-4.6-2.7V5.3Z"/><path d="M8 2.6v10.8M3.4 5.3 8 8l4.6-2.7"/>',
  storm:   '<path d="M9.4 2.2 4.6 8.6h3L6.6 13.8l4.8-6.4h-3Z"/>',
  gloom:   '<path d="M11.4 9.6A4.4 4.4 0 0 1 6.4 4.6a4.6 4.6 0 1 0 5 5Z"/>',

  // --- Combat ---
  shielded: '<path d="M8 2.4 3.6 4v4c0 2.6 1.9 4.6 4.4 5.6 2.5-1 4.4-3 4.4-5.6V4Z"/><path d="m6 8 1.5 1.5L10.4 6.6"/>',
  target:   '<circle cx="8" cy="8" r="5.2"/><circle cx="8" cy="8" r="2"/><path d="M8 1.4v1.8M8 12.8v1.8M1.4 8h1.8M12.8 8h1.8"/>',
  crossed:  '<path d="M3.4 3.4 8 8l4.6-4.6M3.4 12.6 8 8l4.6 4.6"/>',
  potion:   '<path d="M6.6 2.4h2.8M7.2 2.4v3L4.6 10.8c-.6 1.2.2 2.8 1.6 2.8h3.6c1.4 0 2.2-1.6 1.6-2.8L8.8 5.4v-3"/><path d="M5.4 9.6h5.2"/>',
  chainLink:'<path d="M6.6 9.4a2.4 2.4 0 0 1 0-3.4l1.6-1.6a2.4 2.4 0 1 1 3.4 3.4l-.8.8"/><path d="M9.4 6.6a2.4 2.4 0 0 1 0 3.4l-1.6 1.6a2.4 2.4 0 1 1-3.4-3.4l.8-.8"/>',
  arrowRight:'<path d="M3 8h10M9.2 4.2 13 8l-3.8 3.8"/>',
  chain:    '<path d="M6.6 9.4a2.6 2.6 0 0 0 3.8 0l2-2a2.7 2.7 0 0 0-3.8-3.8l-.9.9"/><path d="M9.4 6.6a2.6 2.6 0 0 0-3.8 0l-2 2a2.7 2.7 0 0 0 3.8 3.8l.9-.9"/>',
  home:     '<path d="M2.6 7.4 8 2.6l5.4 4.8V13H2.6z"/>',
  scroll:   '<path d="M4 2.6h7.4v10.8H4z"/><path d="M6 5.4h3.4M6 8h3.4M6 10.6h2"/>',
  sun:      '<circle cx="8" cy="8" r="3"/><path d="M8 1.4v1.8M8 12.8v1.8M1.4 8h1.8M12.8 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3"/>',
  moon:     '<path d="M12.6 9.6A5.2 5.2 0 0 1 6.4 3.4a5.4 5.4 0 1 0 6.2 6.2z"/>'
};

// FUNCTION: icon
// Wraps a path in an <svg>. `cls` lets a screen tint one icon
// differently (e.g. "danger") without new markup.
function icon(name, cls) {
  if (!icons[name]) return "";
  return `<svg class="icon ${cls || ""}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

// FUNCTION: esc
// Escapes user-facing text before it goes into innerHTML. Not a
// security matter in a single-player local game, but it stops a
// stray < or & in a description from silently eating content.
function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ---------- BUILDING BLOCKS ----------

// FUNCTION: panel
// A titled section. The title bar is what breaks a long screen
// into scannable chunks instead of one undifferentiated block.
function panel(title, bodyHtml, iconName, accent) {
  // No title, no head bar — a bare body panel.
  return `<section class="panel ${accent || ""}">
    ${title ? `<header class="panel-head">${iconName ? icon(iconName) : ""}<span>${esc(title)}</span></header>` : ""}
    <div class="panel-body">${bodyHtml}</div>
  </section>`;
}

// FUNCTION: bar
// A labelled progress bar. `tone` picks the fill color; pass
// "auto" to color by how full it is (green -> amber -> red),
// which is what HP wants.
function bar(label, current, max, tone, iconName) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  let fillClass = tone || "";
  if (tone === "auto") fillClass = pct <= 25 ? "critical" : pct <= 60 ? "hurt" : "ok";

  return `<div class="bar-row">
    <div class="bar-label">${iconName ? icon(iconName) : ""}<span>${esc(label)}</span></div>
    <div class="bar-track"><div class="bar-fill ${fillClass}" style="width:${pct}%"></div></div>
    <div class="bar-value">${current}<span class="bar-max">/${max}</span></div>
  </div>`;
}

// FUNCTION: statRow
// Icon + label + value, for compact readouts.
function statRow(iconName, label, value, tone, action) {
  return `<div class="stat-row ${tone || ""}${action ? " tappable" : ""}"${action ? ` data-action="${action}"` : ""}>
    <span class="stat-row-label">${icon(iconName)}${esc(label)}</span>
    <span class="stat-row-value">${esc(value)}</span>
  </div>`;
}

// ===========================================================
// LABELS
// ===========================================================
// Effect keys are written in camelCase for code. Printing them
// raw gave us "RESTHEAL 5" and "PRICEDISCOUNT 1" — readable to
// nobody. Anything shown to the player goes through here.
// ===========================================================

const EFFECT_LABELS = {
  restHeal: "Recovery when resting",
  overnightHeal: "Recovery overnight",
  priceDiscount: "Cheaper goods",
  tradeIncome: "Daily income",
  jobSpeedBonus: "Faster commissions",
  giftBonus: "Gifts land better",
  storageMax: "Storage",
  foodStorageCap: "Food storage",
  woodStorageCap: "Wood storage",
  stoneStorageCap: "Stone storage",
  ironStorageCap: "Iron storage",
  passiveFood: "Food per day",
  passiveWood: "Wood per day",
  passiveStone: "Stone per day",
  passiveIron: "Iron per day",
  passiveCloth: "Cloth per day",
  passiveHerbs: "Herbs per day",
  gatherYield: "Yield from gathering",
  homeCapacity: "Homes",
  tomeCapacity: "Tome capacity",
  clothingQuality: "Clothing quality",
  remedyQuality: "Remedy quality",
  commandPoints: "Command points",
  orderPotency: "Order strength",
  partySize: "Party size",
  packSlots: "Pack space",
  maxHp: "Health", health: "Health", strength: "Strength",
  defense: "Defense", dexterity: "Dexterity",
  accuracy: "Accuracy", willpower: "Willpower"
};

// FUNCTION: humanize
// A readable label for any internal key. Uses EFFECT_LABELS when
// it has one, otherwise splits camelCase into words — so a key
// added later still reads as "Rest Heal" rather than "RESTHEAL".
function humanize(key) {
  if (EFFECT_LABELS[key]) return EFFECT_LABELS[key];
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (s) => s.toUpperCase());
}

// FUNCTION: tag
// A small inline chip — traits, statuses, roles.
function tag(text, tone, iconName) {
  return `<span class="tag ${tone || ""}">${iconName ? icon(iconName) : ""}${esc(text)}</span>`;
}

// FUNCTION: card
// A bordered entry in a list: title, optional right-hand meta,
// body text, and optional footer chips. This is the workhorse
// for skill nodes, buildings, and party members.
function card(title, bodyHtml, opts) {
  opts = opts || {};
  return `<div class="card ${opts.state || ""}">
    <div class="card-head">
      <span class="card-title">${opts.icon ? icon(opts.icon) : ""}${esc(title)}</span>
      ${opts.meta ? `<span class="card-meta">${esc(opts.meta)}</span>` : ""}
    </div>
    ${bodyHtml ? `<div class="card-body">${bodyHtml}</div>` : ""}
    ${opts.footer ? `<div class="card-foot">${opts.footer}</div>` : ""}
  </div>`;
}

// FUNCTION: prose
// Narrative text, in the storybook serif. Used for descriptions
// and dialogue, kept visually distinct from UI readouts.
function prose(text) {
  return `<p class="prose">${esc(text)}</p>`;
}

// FUNCTION: logLines
// Turns the combat log into colored rows. Classification is a
// heuristic on the line's shape — damage lines end in "(12)",
// healing in "(+7)". If the log ever needs more precision than
// this, the fix is to have combat.js push {text, kind} objects
// instead of plain strings.
function logLines(lines) {
  return lines.map((line) => `<div class="log-line ${classifyLogLine(line)}">${esc(line)}</div>`).join("");
}

// FUNCTION: classifyLogLine
// ONE ordered set of rules, first match wins — so the same kind
// of event always gets the same color. Previously several rules
// could fire on one line and the last one silently won, which
// made the coloring look arbitrary.
//
// If this ever needs to be exact rather than inferred, the fix
// is for combat.js to push { text, kind } objects instead of
// plain strings; this function is the seam where that would go.
// FUNCTION: classifyLogLine
// Assigns a colour class so a fight can be SCANNED rather than
// read. Order matters — the first match wins, so the most
// specific patterns come first.
function classifyLogLine(line) {
  // NOTE: these patterns must match what performSkill actually
  // emits ("X takes 5.", "X recovers 3."). They previously still
  // matched the old "(5)" format and so coloured nothing.
  if (/field is yours|recovered \d+ |found \d+ gold|nothing worth carrying/i.test(line)) return "reward";
  if (/falls\.|goes down|knocked out|limps back|nobody is left|driven back/i.test(line)) return "down";
  if (/takes \d+/i.test(line)) return "damage";
  if (/recovers \d+|draws \d+ back|drinks the/i.test(line)) return "heal";
  if (/draws \d+ \w+ from|loses \d+/i.test(line)) return "drain";
  if (/rises|is slowed|is weakened|intentions become/i.test(line)) return "status";
  if (/becoming|hardened|settled|trust|at ease|counts you|would follow|cohesion|grown from/i.test(line)) return "note";
  if (/nothing in .* can hold|has no .* to lose/i.test(line)) return "muted";
  return "neutral";
}

// FUNCTION: kvGrid
// Two-column readout for dense numeric blocks.
function kvGrid(pairs) {
  return `<div class="kv-grid">` + pairs.map((p) =>
    `<div class="kv"><span class="kv-k">${p[2] ? icon(p[2]) : ""}${esc(p[0])}</span><span class="kv-v">${esc(p[1])}</span></div>`
  ).join("") + `</div>`;
}


// FUNCTION: traitChips
// Builds a trait's tag with a visual treatment matching its
// permanence tier — unique, permanent, or still-temporary — so
// the three read differently at a glance rather than all being
// identical pills. getTraitDisplayKind is in systems/traits.js.
function traitChips(state, npcId) {
  return getTraits(state, npcId).filter((id) => traits[id]).map((traitId) => {
    const trait = traits[traitId];
    const kind = getTraitDisplayKind(state, npcId, traitId);

    if (kind === "unique") {
      // A trait's ONE defining feature gets its own distinct
      // look — solid accent fill, a star, never confusable with
      // an ordinary trait tag.
      return `<span class="tag unique-trait">${icon("star")}${esc(trait.name)}</span>`;
    }
    if (kind === "permanent") {
      const tone = trait.tone === "positive" ? "positive" : trait.tone === "negative" ? "danger" : "";
      return tag(trait.name, tone, "lock");
    }
    // temporary: dashed border reads as "still settling"
    const tone = trait.tone === "positive" ? "positive" : trait.tone === "negative" ? "danger" : "";
    return `<span class="tag temp-trait ${tone}">${icon("clock")}${esc(trait.name)}</span>`;
  }).join("");
}

// ===========================================================
// THEMED COMPONENTS
// ===========================================================
// The chrome vocabulary from style.css, as functions. These
// exist so the look is applied consistently rather than
// re-hand-rolled per screen.
// ===========================================================

// FUNCTION: actionGrid
// Two-column tile grid. Denser than stacked cards for anything
// that's a flat list of peer choices — places to go, things to
// interact with.
// entries: { label, icon, action, wide, hot, meta }
function actionGrid(entries) {
  return `<div class="action-grid">` + entries.map((e) =>
    `<div class="action-tile ${e.wide ? "wide" : ""} ${e.hot ? "hot" : ""}"
       data-action="${e.action}">
      ${icon(e.icon || "arrowRight")}
      <span>${esc(e.label)}${e.meta ? `<br><span class="card-meta">${esc(e.meta)}</span>` : ""}</span>
    </div>`
  ).join("") + `</div>`;
}

// FUNCTION: subTabs
// A row of sub-sections within one screen, so a screen can hold
// several views without becoming several screens.
function subTabs(tabs, activeId) {
  return `<div class="sub-tabs">` + tabs.map((t) =>
    `<span class="sub-tab ${t.id === activeId ? "on" : ""}" data-action="${t.action}">${esc(t.label)}</span>`
  ).join("") + `</div>`;
}

// FUNCTION: taggedCard
// A card with a hanging signboard tag above it — the slot name,
// the rarity, whatever category the thing belongs to. This is
// the single most characterful piece of the vocabulary.
function taggedCard(tagText, bodyHtml, opts) {
  opts = opts || {};
  return `<div class="tagged-block">
    <span class="slot-tag">${esc(tagText)}</span>
    <div class="card ${opts.state || ""} lashed"${opts.action ? ` data-action="${opts.action}"` : ""}>
      ${bodyHtml}
    </div>
  </div>`;
}

// FUNCTION: callout
// One number, large, for the thing that should be read first.
function callout(value, label, range) {
  return `<div class="callout-block">
    <div class="callout-label">${esc(label)}</div>
    <div class="callout">${esc(String(value))}${
      range ? `<span class="callout-range">${esc(range)}</span>` : ""}</div>
  </div>`;
}

// FUNCTION: deltaRow
// before => after, with the change. For anything that modifies
// numbers the player already has.
function deltaRow(label, from, to) {
  const diff = to - from;
  return `<div class="delta-row">
    <span class="delta-label">${esc(label)}</span>
    <span class="delta-from">${from}</span>
    <span class="delta-arrow">&rArr;</span>
    <span class="delta-to">${to}</span>
    <span class="${diff >= 0 ? "delta-gain" : "delta-loss"}">${diff >= 0 ? "+" : ""}${diff}</span>
  </div>`;
}

// FUNCTION: capacity
// Filled/empty pips for a bounded resource.
function capacity(filled, total) {
  let out = `<div class="capacity">`;
  for (let i = 0; i < total; i++) {
    out += `<span class="capacity-pip ${i < filled ? "filled" : ""}"></span>`;
  }
  return out + `</div>`;
}


// ===========================================================
// SPECIFIC SKILL NUMBERS
// ===========================================================
// Prose descriptions say what a skill is FOR. This says what it
// will actually DO, from the actor's own stats: "about 9 damage
// (strength x1.2)", "+4 defense for 3 rounds". Shown wherever a
// skill is offered, so nobody has to guess.
// FUNCTION: floatsFor
// Damage and healing numbers that rise over a combatant and fade,
// like a clicker game (v116). Read from state.combat.floats, which
// performSkill fills and the fight screen empties once drawn.
function floatsFor(key) {
  if (typeof state === "undefined" || !state.combat || !state.combat.floats) return "";
  return state.combat.floats.filter((f) => f.key === key).map((f, i) =>
    `<span class="dmg-float ${f.kind}" style="--i:${i}">${esc(f.text)}</span>`).join("");
}

function describeSkillNumbers(skill, actor) {
  const parts = [];
  const stat = (name) => actor && actor[name] !== undefined ? actor[name] : null;
  const rounds = (n) => (n || 2) + " round" + ((n || 2) === 1 ? "" : "s");

  (skill.effects || []).forEach((e) => {
    if (e.kind === "damage" && typeof state !== "undefined" && state.combat && actor && typeof estimateVsEnemies === "function") {
      // In a fight: the real range against what's in front of you,
      // after defense, before elements and resistances.
      const r = estimateVsEnemies(state, actor, { effects: [e] });
      parts.push(`${describeRange(r)} damage${e.element && e.element !== "none" ? ", " + e.element : ""} (before elements and resistances)`);
    } else if (e.kind === "damage") {
      const s = stat(e.scalesFrom || "strength");
      parts.push(s !== null
        ? `about ${Math.round(s * (e.scaling || 1))} damage (${humanize(e.scalesFrom || "strength").toLowerCase()} x${e.scaling || 1})${e.element && e.element !== "none" ? ", " + e.element : ""}`
        : `damage (${humanize(e.scalesFrom || "strength").toLowerCase()} x${e.scaling || 1})`);
    } else if (e.kind === "heal") {
      const s = stat(e.scalesFrom || "willpower");
      parts.push(s !== null ? `heals about ${Math.round(s * (e.scaling || 1))}` : `heals (${humanize(e.scalesFrom || "willpower").toLowerCase()} x${e.scaling || 1})`);
    } else if (e.kind === "buff" || e.kind === "debuff") {
      parts.push(`${e.amount > 0 ? "+" : ""}${e.amount} ${humanize(e.stat).toLowerCase()} for ${rounds(e.duration)}`);
    } else if (e.kind === "shield") {
      const s = stat(e.scalesFrom || "health");
      parts.push(s !== null ? `${Math.round(s * (e.scaling || 0.25))} cover until their next turn` : `cover (${e.scalesFrom} x${e.scaling})`);
    } else if (e.kind === "revealIntent") parts.push("shows what the target will do");
    else if (e.kind === "taunt") parts.push(`every enemy targets them for ${rounds(e.duration)}`);
    else if (e.kind === "pushBack") parts.push(`${Math.round((e.chance || 0.3) * 100)}% to knock back in the order`);
    else if (e.kind === "randomDebuff") parts.push(`${Math.round((e.chance || 0.3) * 100)}% to leave a debuff`);
    else if (e.kind === "cleanse") parts.push("clears afflictions");
    else if (e.kind === "dumpHeat") parts.push("dumps all heat");
    else if (e.kind === "raiseHeatCap") parts.push(`+${e.amount || 2} maximum heat this fight`);
    else if (e.kind === "declareReaction") parts.push("a free, unmissable strike when they are next attacked");
    else if (e.kind === "lockNextTurn") parts.push("no other action until their next turn");
    else if (e.kind === "plantSeed" && typeof plants !== "undefined" && plants[e.plantId]) {
      const p = plants[e.plantId];
      parts.push(`lasts ${p.duration} turns`);
    }
  });
  (skill.generates || []).forEach((g) => parts.push(`+${g.amount} ${humanize(g.resource).toLowerCase()}`));
  if (skill.firedUp) parts.push("Fired Up: " + (skill.firedUp.kind === "elementGuard" ? "resists ember, weak to tide"
    : skill.firedUp.kind === "weaponElement" ? "their weapon carries fire"
    : skill.firedUp.kind === "stunInstead" ? `${Math.round((skill.firedUp.chance || 0.4) * 100)}% to stun` : "bonus"));
  if (skill.requiresBand) parts.push("only while " + humanize(skill.requiresBand).toLowerCase());
  if (skill.requiresResourcePct) parts.push(`needs ${Math.round(skill.requiresResourcePct * 100)}% of the bar`);
  return parts.join(" · ");
}
