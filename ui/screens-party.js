// ===========================================================
// SCREENS PARTY
// ===========================================================
// Split out of game.js, which had grown past 2,900 lines and
// become genuinely hard to navigate. These are PRESENTATION
// only — they read state and render it; they don't own rules.
// ===========================================================

// FUNCTION: renderPartyScreen
// Who is with you and who is available. Also where you see each
// person's condition, class and standing at a glance.
// FUNCTION: renderPartyScreen
// The Party tab is now a HUB. Everything about your people lives
// under it — sheets, gear, growth, wellbeing, bonds — rather
// than being scattered across the old menu. You should never
// have to guess which top-level tab holds the skill trees.
function renderPartyScreen() {
  const handlers = {};
  let html = "";

  const npcCard = (npcId) => {
    handlers["open:" + npcId] = () => {
      state.characterSubject = npcId;
      state.mode = "character";
      render();
    };
    const xpP = getXpProgress(state, npcId);
    let body = bar("Health", getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")
      + (xpP.capped ? "" : bar("Experience", xpP.current, xpP.need, "", "star"));
    let chips = tag(describeRelationship(state, npcId), "accent", "chain")
      + tag("Level " + getNpcLevel(state, npcId), "", "star");
    const work = getAllWork(state).find((w) => w.worker === npcId);
    if (work) chips += tag(`${work.label} · ${work.daysLeft}d`, "", "hammer");
    return `<div class="card${isInParty(state, npcId) ? "" : ""}" data-action="open:${npcId}">
      <div class="card-head">
        <span class="card-title">${icon("person")}${esc(npcs[npcId].name)}</span>
        <span class="card-meta">${esc(classes[npcs[npcId].classId].name)} ${getActiveClassLevel(state, npcId)}</span>
      </div>
      <div class="card-body">${body}</div>
      <div class="card-foot">${chips}</div>
    </div>`;
  };

  if (state.party.length > 0) {
    html += panel("In the Field", state.party.map(npcCard).join(""), "people", "accent");
  }
  const rosterIds = Object.keys(state.roster).filter((id) => state.roster[id] && !isInParty(state, id));
  if (rosterIds.length > 0) {
    html += panel("Willing to travel", rosterIds.map(npcCard).join(""), "people");
  }
  if (!html) html = panel("Party", prose("Nobody has agreed to travel with you yet. Ask them in person."), "people");

  // --- HUB TILES ---
  // Everything about your people lives under this one tab now.
  // You should never have to guess which top-level section holds
  // the skill trees.
  handlers["toTrees"] = () => {
    // Clear the subject so the picker runs — jumping straight to
    // whoever happened to be selected looked like a random pick.
    state.skillTreeSubject = null;
    state.mode = "skilltree"; render();
  };
  handlers["toWell"] = () => { state.mode = "wellbeing"; render(); };
  handlers["toBonds"] = () => { state.characterSubject = null; state.mode = "bondchart"; render(); };
  handlers["toClass"] = () => { state.mode = "classchange"; render(); };

  const hubTiles = [
    { label: "Growth", meta: "skill trees", icon: "star", action: "toTrees" },
    { label: "Constitution", meta: "how they're holding up", icon: "heart", action: "toWell" },
    { label: "Bonds", meta: "who trusts whom", icon: "chain", action: "toBonds" }
  ];
  // v119: always here. Promotion is how people grow, so it can't
  // wait on the town hall.
  hubTiles.push({ label: "Classes", meta: "switch, promote", icon: "hammer", action: "toClass" });
  // Two to a row; an odd one out spans the row instead of leaving a gap.
  if (hubTiles.length % 2 === 1) hubTiles[hubTiles.length - 1].wide = true;

  html += panel("The colony's people", actionGrid(hubTiles), "people");

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderCharacterSheet
// The detail screen opened by tapping a companion. Appearance
// and core stats are always visible; traits, the bond chart, and
// class stat growth are each gated behind their own Listener or
// medic unlock, so this screen grows richer as YOU develop your
// people, not just as they do.
function renderCharacterSheet() {
  // A stale subject (deleted npc, old save, interrupted flow)
  // should bounce back to the party list rather than throw.
  if (!state.characterSubject || !npcs[state.characterSubject]) {
    state.characterSubject = null;
    state.mode = "partyscreen";
    render();
    return;
  }

  const npcId = state.characterSubject;
  const npc = npcs[npcId];
  const cls = classes[npc.classId];
  const handlers = {};

  const facts = [
    ["Class", `${cls.name} ${getActiveClassLevel(state, npcId)}`, "person"],
    ["Pronouns", npc.pronouns || "—", "person"],
    ["Age", describeAge(state, npcId), "clock"],
    ["Level", String(getNpcLevel(state, npcId)), "star"],
    ["Standing", describeRelationship(state, npcId), "chain"]
  ];
  // Species is only a category anyone here thinks in once the
  // colony has actually met someone who isn't human.
  if (hasMetNonHuman(state)) facts.splice(1, 0, ["Species", npc.species || "—", "person"]);

  let html = panel(npc.name, kvGrid(facts), "person", "accent");

  if (isBirthday(state, npcId)) {
    html += panel("", prose(`It's ${npc.firstName || npc.name}'s birthday.`), "star", "accent");
  }

  if (npc.presentation) html += panel("Presentation", prose(npc.presentation), "eye");

  // Appearance split into face and build.
  if (npc.face || npc.build) {
    html += panel("Appearance",
      (npc.face ? prose(npc.face) : "") + (npc.build ? prose(npc.build) : ""), "eye");
  }

  // What you've actually LEARNED, not what's true.
  const known = getDiscovered(state, npcId);
  let tastes = "";
  if (known.likes.length > 0) {
    tastes += statRow("check", "Appreciates", known.likes.map((i) => items[i].name).join(", "), "positive");
  }
  if (known.dislikes.length > 0) {
    tastes += statRow("warning", "Has no use for", known.dislikes.map((i) => items[i].name).join(", "), "danger");
  }
  if (!tastes) tastes = prose("You haven't worked out what they care for yet. Try giving them something.");
  html += panel("Tastes", tastes, "star");

  if (npc.relations && npc.relations.length > 0) {
    html += panel("Relations", npc.relations.map((r) =>
      statRow("chain", r.name, r.relation + (r.note ? " — " + r.note : ""))
    ).join(""), "chain");
  }

  const backgroundKnown = getKnownBackground(state, npcId);
  html += panel("Background",
    backgroundKnown.length > 0
      ? backgroundKnown.map((t) => prose(t)).join("")
      : prose("You barely know them."),
    "scroll");

  // Stats in a compact grid rather than one per line — the same
  // density as the editor. The "attack" here was a leftover from
  // before the stat rename and read as NaN.
  const statCells = [
    ["sword", "Strength", "strength"],
    ["shield", "Defense", "defense"],
    ["boot", "Dexterity", "dexterity"],
    ["eye", "Accuracy", "accuracy"],
    ["star", "Willpower", "willpower"]
  ].map(([ic, label, key]) =>
    `<div class="stat-cell">
      <span class="stat-cell-label">${icon(ic)}${esc(label)}</span>
      <span class="stat-cell-value">${getAllyStatPreview(state, npcId, key)}</span>
    </div>`
  ).join("");

  const xp = getXpProgress(state, npcId);
  html += panel("Condition",
    bar("Health", getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")
    + (xp.capped ? "" : bar(`Toward ${cls.name} ${xp.level + 1}`, xp.current, xp.need, "", "star"))
    + `<div class="stat-grid">${statCells}</div>`,
    "heart");

  // --- Equipment: three slots, each opens the fitting picker ---
  // Gear lives on its own screen now — see renderArmourMenu.
  const wornCount = getWornItems(state, npcId).length;
  const skillCount = getWornArmourSkills(state, npcId).length;
  handlers["openGear"] = () => { state.mode = "armour"; render(); };
  html += panel("Equipment",
    `<div class="card available" data-action="openGear">
      <div class="card-head">
        <span class="card-title">${icon("pack")}${wornCount} piece${wornCount === 1 ? "" : "s"} worn</span>
        <span class="card-meta">${skillCount} skill${skillCount === 1 ? "" : "s"} active</span>
      </div>
      <div class="card-body">Review and change what they're carrying.</div>
    </div>`, "pack");

  // --- Gated: traits ---
  if (libraryHas(state, "revealTraits")) {
    html += panel("Traits", traitChips(state, npcId) || prose("Nothing notable yet."), "star");
  } else {
    html += panel("Traits", prose("You haven't learned to read people well enough to see this yet."), "lock");
  }

  // REMOVED: "In a Fight" described what somebody would do
  // UNPROMPTED, which was meaningful when allies acted on their
  // own. You order everyone now, so it described nothing.

  const buttons = [];
  if (libraryHas(state, "bondChart")) {
    buttons.push(makeChoiceButton("View bonds with others", () => {
      state.mode = "bondchart";
      render();
    }));
  }
  if (libraryHas(state, "viewStatGrowth")) {
    buttons.push(makeChoiceButton("How this class grows", () => {
      state.mode = "wellbeing";
      render();
    }));
  }
  // ---- WHAT THEY BRING TO A LINK ----
  // The Link matrix is class effect x personal shape, so this
  // changes when they change trade. Worth showing on the sheet
  // rather than only discovering it mid-fight.
  const linkEff = linkEffects[npc.classId];
  const linkMod = linkModifiers[npc.linkModifier];
  if (linkEff) {
    // ONE SENTENCE, plain. "Effect: Triage / Shape: Sustain" was
    // two proper nouns and a jargon word — technically complete
    // and completely opaque.
    html += panel("Working together",
      prose(describeLinkPlainly(npc, linkEff, linkMod))
      + `<div class="card-foot">${tag(linkEff.name, "upgrade", "star")}${
        linkMod ? tag(linkMod.name, "cost", "chain") : ""}</div>`,
      "chain", "accent");
  }

  // ---- ENERGY ----
  const enNow = getEnergy(state, npcId), enMax = getMaxEnergy(state, npcId);
  html += panel("Energy", bar("Energy", enNow, enMax, "auto", "flame")
    + (isExhausted(state, npcId)
      ? `<div class="card-body">${icon("warning")}${esc(describeExhaustion(state, npcId))}</div>`
      : `<div class="card-body">Spent on the heavier skills. Comes back with rest, never with victory.</div>`),
    "flame");

  buttons.push();

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: describeLinkPlainly
// The character sheet said "Effect: Triage / Shape: Sustain",
// which is two proper nouns and a jargon word. Nobody could tell
// what their own character did. This says it in a sentence, in
// the order it happens.
function describeLinkPlainly(npc, eff, mod) {
  const who = npc.firstName || npc.name;

  // Every Link kind needs a plain sentence here. Three kinds
  // added by later classes (refill, clarity, fullBloom) fell
  // through to "does something", which told the player nothing.
  const action = {
    damage: eff.target === "allAllies" ? "hurts everyone opposite" : "hits one enemy hard",
    heal: eff.target === "allAllies" ? "patches up the whole party" : "patches somebody up",
    buff: eff.target === "allAllies" ? "steadies the whole party" : "steadies one of your own",
    energy: "puts some energy back into somebody",
    refill: "fills somebody's reserves to the brim and lets them hold more",
    clarity: "spends everything she has noticed to clear someone's head",
    fullBloom: "plants her last seed on the target, ignoring her one-plant limit, and it acts at once"
  }[eff.kind] || "does something";

  const elementBit = (eff.element && eff.element !== "none")
    ? ` with ${humanize(eff.element).toLowerCase()}` : "";

  const shape = {
    spread: " — and it lands on every valid target rather than one",
    rebound: " — then lands a second time on whoever is worst off",
    lateBloom: ", and it hits harder the later in the round it goes",
    opening: ", and it hits harder when it leads",
    echo: " — and it happens again, weaker, next round",
    exploit: ", doubled against anything already suffering",
    sustain: " — and gives them back some energy for doing it",
    turnabout: " — with a weaker version landing on the other side too"
  }[npc.linkModifier] || "";

  // Numbers from their real stats, so "hits hard" becomes "about 14".
  let figure = "";
  try {
    const cmb = buildAllyCombatant(state, npc.id);
    if (eff.kind === "damage") figure = ` — about ${Math.round((cmb[eff.scalesFrom || "strength"] || 0) * (eff.scaling || 1))} before bond and energy multipliers`;
    else if (eff.kind === "heal") figure = ` — about ${Math.round((cmb[eff.scalesFrom || "willpower"] || 0) * (eff.scaling || 1))} before multipliers`;
    else if (eff.kind === "buff") figure = ` — +${eff.amount} ${humanize(eff.stat).toLowerCase()}${eff.alsoBuff ? ` and +${eff.alsoBuff.amount} ${humanize(eff.alsoBuff.stat).toLowerCase()}` : ""} for ${eff.duration || 2} rounds`;
    else if (eff.kind === "refill") figure = ` — their resource to full, and +${eff.raisesMax || 0} to its maximum this fight`;
  } catch (e) { figure = ""; }
  return `In a link, ${who} ${action}${elementBit}${figure}${shape}.`;
}

// FUNCTION: getAllyStatPreview
// A stat's value OUTSIDE combat (level + node + equipment
// bonuses, no combat-only buffs), for the character sheet.
function getAllyStatPreview(state, npcId, statName) {
  const base = classes[npcs[npcId].classId].baseStats[statName];
  return base + getNodeBonus(state, npcId, statName)
    + getLevelStatBonus(state, npcId, statName)
    + getEquipmentBonus(state, npcId, statName);
}

// FUNCTION: renderEquipPicker
function renderEquipPicker() {
  const npcId = state.characterSubject;
  const slot = state.equipSlotOpen;
  const current = getEquipped(state, npcId, slot);
  const handlers = {};

  let html = "";

  if (current) {
    handlers["remove"] = () => {
      unequipItem(state, npcId, slot);
      state.equipSlotOpen = null;
      saveToLocalStorage(); render();
    };
    html += panel("Currently worn",
      gearCard(state, npcId, current, "remove", "Take off"), "check", "accent");
  }

  // Anything in stores that CAN go here — including oversized
  // pieces that merely include this slot.
  const counts = {};
  state.inventory.forEach((id) => {
    if (getItemSlots(id).indexOf(slot) !== -1) counts[id] = (counts[id] || 0) + 1;
  });

  const options = Object.keys(counts)
    .sort((a, b) => items[a].name.localeCompare(items[b].name))
    .map((itemId) => {
      handlers["wear:" + itemId] = () => {
        equipItem(state, npcId, itemId);
        state.equipSlotOpen = null;
        saveToLocalStorage(); render();
      };
      return gearCard(state, npcId, itemId, "wear:" + itemId, "Wear");
    }).join("");

  html += panel(SLOT_LABELS[slot],
    options || prose("Nothing in stores fits here."), SLOT_ICONS[slot]);

  setSceneHtml(html, [], handlers);
}

// FUNCTION: gearCard
// One piece of gear with everything you need to judge it: its
// stat changes, the skills it carries, what it would displace,
// and whether it spans more than one slot.
function gearCard(state, npcId, itemId, action, actionLabel) {
  const item = items[itemId];
  const slots = getItemSlots(itemId);

  let chips = "";
  ["strength", "defense", "dexterity", "accuracy", "willpower", "health"].forEach((stat) => {
    const v = item[stat + "Bonus"];
    if (v) chips += tag(`${humanize(stat)} ${v > 0 ? "+" : ""}${v}`, v > 0 ? "positive" : "danger",
      v > 0 ? "arrowUp" : "arrowDown");
  });

  (item.armourSkills || []).forEach((skillId) => {
    if (armourSkills[skillId]) chips += tag(armourSkills[skillId].name, "accent", "star");
  });
  if (item.setId && armourSets[item.setId]) {
    chips += tag(armourSets[item.setId].name + " set", "", "chain");
  }

  // Spanning and displacement are the things most likely to
  // surprise, so they're stated outright rather than discovered.
  let warning = "";
  if (slots.length > 1) {
    warning += `<div class="gear-warn">${icon("warning")}Occupies ${
      slots.map((s) => SLOT_LABELS[s]).join(" and ")}.</div>`;
  }
  const displaced = getConflicts(state, npcId, itemId).filter((id) => id !== itemId);
  if (displaced.length > 0) {
    warning += `<div class="gear-warn">${icon("warning")}Would take off ${
      displaced.map((id) => items[id].name).join(", ")}.</div>`;
  }

  return `<div class="card available" data-action="${action}">
    <div class="card-head">
      <span class="card-title">${icon("pack")}${esc(item.name)}</span>
      <span class="card-meta">${esc(actionLabel)}</span>
    </div>
    ${warning}
    <div class="card-foot">${chips}</div>
  </div>`;
}

// FUNCTION: renderSkillTree
// Spend an NPC's skill points. Nodes mix combat unlocks, passive
// stats and TOWN capabilities in one tree, so developing someone
// changes what they can do for the colony as much as in a fight.
function renderSkillTree() {
  if (!state.skillTreeSubject) {
    renderSubjectPicker("Whose growth?",
      "Points are spent per person. Pick whose tree to open.",
      "skilltree", "star");
    return;
  }

  const subjectId = state.skillTreeSubject;

  // --- Subject picker: you and your companions in one list ---
  if (!subjectId) {
    // Tappable cards only — matching the Party screen's pattern.
    // Previously this rendered cards AND a duplicate button per
    // person, which is what made this tab feel out of step with
    // the rest of the menus.
    const handlers = {};
    const cards = getAllTreeSubjects(state).map((id) => {
      const subject = getTreeSubject(state, id);
      handlers["subject:" + id] = () => {
        state.skillTreeSubject = id; state.selectedNode = null; render();
      };

      return `<div class="card ${subject.points > 0 ? "available" : ""}" data-action="subject:${id}">
        <div class="card-head">
          <span class="card-title">${icon(subject.kind === "player" ? "star" : "person")}${esc(subject.name)}</span>
          <span class="card-meta">${esc(subject.title)}</span>
        </div>
        <div class="card-foot">${
          tag(`${subject.points} unspent`, subject.points > 0 ? "accent" : "", "star")
          + (subject.kind === "npc" ? tag(describeRelationship(state, id), "", "chain") : "")
        }</div>
      </div>`;
    }).join("");

    setSceneHtml(
      panel("Development", cards, "people", "accent"),
      [],
      handlers
    );
    return;
  }

  const subject = getTreeSubject(state, subjectId);
  const tree = subject.tree;
  const buttons = [];
  const handlers = {};

  let html = panel(subject.name, kvGrid(subject.facts),
    subject.kind === "player" ? "star" : "person", "accent");

  // TRADE PROGRESS — colony capabilities come from total
  // investment in this trade by anyone, not from a node in this
  // person's tree. Shown here so spending points feels directed.
  const hasTree = !!tree && Object.keys(tree).length > 0;
  if (subject.kind === "npc" && hasTree) {
    const classId = npcs[subject.id].classId;
    const progress = describeTradeProgress(state, classId);
    let body = "";
    if (progress.next) {
      body += bar(progress.next.name, progress.invested, progress.next.atPoints, "", "scroll");
      body += `<div class="card-body">${icon("eye")}Everything this colony learns about ${esc(classes[classId].name.toLowerCase())} work counts toward this — whoever does the learning.</div>`;
    } else {
      body += `<div class="card-body">${icon("check")}${esc(progress.text)}</div>`;
    }
    html += panel("The Trade", body, "scroll");
  }

  // A trade with no tree yet (Cook, Hunter, Physician, the advanced
  // trades) says so instead of drawing one. Object.keys(undefined)
  // used to throw here and break the screen.
  if (!hasTree) {
    const tradeName = subject.kind === "npc" && classes[npcs[subject.id].classId]
      ? classes[npcs[subject.id].classId].name : "this trade";
    html += panel("Growth", prose(`There is no tree for ${tradeName} yet.`), "eye");
    buttons.push(makeChoiceButton("Someone else", () => {
      state.skillTreeSubject = null; state.selectedNode = null; render();
    }));
    setSceneHtml(html, buttons, handlers);
    return;
  }

  // --- LAYOUT: positions and links are computed, never hardcoded ---
  const visible = Object.keys(tree).filter((id) => isNodeVisible(state, tree, id));
  const hiddenCount = Object.keys(tree).length - visible.length;
  const layout = layoutSkillTree(tree, visible);

  // Connector lines, drawn as an SVG layer UNDER the nodes.
  const linkPaths = layout.links.map((link) => {
    const from = layout.positions[link.from];
    const to = layout.positions[link.to];
    const done = subject.has(link.from) && subject.has(link.to);
    const open = subject.has(link.from);
    return `<path d="${treeLinkPath(from, to)}" class="tree-edge ${done ? "done" : open ? "open" : ""}" />`;
  }).join("");

  const nodeDivs = visible.map((nodeId) => {
    const node = tree[nodeId];
    const pos = layout.positions[nodeId];
    const owned = subject.has(nodeId);
    const check = subject.canUnlock(nodeId);
    const selected = state.selectedNode === nodeId;
    const glyph = node.townUnlocks ? "home" : node.grantsSkill ? "sword" : "arrowUp";

    handlers["node:" + nodeId] = () => {
      state.selectedNode = state.selectedNode === nodeId ? null : nodeId;
      render();
    };

    return `<div class="tree-node ${owned ? "owned" : check.ok ? "open" : "shut"} ${selected ? "selected" : ""}"
      style="left:${pos.x}px;top:${pos.y}px"
      data-action="node:${nodeId}">
      <div class="tree-node-icon">${icon(glyph)}</div>
      <div class="tree-node-name">${esc(node.name)}</div>
      <div class="tree-node-cost">${owned ? "&#10003;" : node.cost}</div>
    </div>`;
  }).join("");

  // The detail card renders ABOVE the tree, so tapping a node never
  // means scrolling down to read it. The tree pans inside a fixed
  // viewport, ready for larger trees.
  html += "%%TREE_DETAIL%%";

  html += panel(subject.title + " Discipline",
    `<div class="tree-scroll tree-viewport"><div class="tree-canvas" style="width:${layout.width}px;height:${layout.height}px">
      <svg class="tree-edges" width="${layout.width}" height="${layout.height}">${linkPaths}</svg>
      ${nodeDivs}
    </div></div>` +
    (hiddenCount > 0
      ? `<div class="card-body">${icon("lock")}${hiddenCount} further ${hiddenCount === 1 ? "path" : "paths"} exist, but nothing has opened them yet.</div>`
      : ""),
    "scroll");

  // --- Detail for the selected node ---
  if (state.selectedNode && tree[state.selectedNode]) {
    const node = tree[state.selectedNode];
    const owned = subject.has(state.selectedNode);
    const check = subject.canUnlock(state.selectedNode);

    let chips = "";
    if (node.grantsSkill) chips += tag("Unlocks " + skills[node.grantsSkill].name, "accent", "sword");
    if (node.bonuses) Object.keys(node.bonuses).forEach((b) =>
      chips += tag(`${b} +${node.bonuses[b]}`, "positive", "arrowUp"));
    if (node.townUnlocks) node.townUnlocks.forEach((u) => chips += tag("Colony: " + u, "", "home"));
    if (node.requires && node.requires.length)
      chips += tag("After " + node.requires.map((r) => tree[r].name).join(", "), "", "chain");
    if (node.requiresCounter) Object.keys(node.requiresCounter).forEach((k) =>
      chips += tag(`${node.requiresCounter[k]} ${k}`, "", "star"));

    // RANKS: an owned node can be invested in further, up to its
    // maxRank, each rank multiplying its bonuses. This is what
    // makes going deep in one line a real alternative to
    // spreading points across several.
    const isNpc = subject.kind === "npc";
    const rank = isNpc && owned ? getNodeRank(state, subject.id, state.selectedNode) : 0;
    const maxRank = isNpc ? getNodeMaxRank(state, subject.id, state.selectedNode) : 1;
    const rankable = owned && maxRank > 1;
    const rankCheck = rankable ? canRankUp(state, subject.id, state.selectedNode) : null;

    let rankRow = "";
    if (rankable) {
      let pips = "";
      for (let i = 0; i < maxRank; i++) pips += `<span class="pip ${i < rank ? "on" : ""}"></span>`;
      rankRow = `<div class="rank-row">
        <span class="rank-label">Rank ${rank} of ${maxRank}</span>
        <span class="rank-pips">${pips}</span>
      </div>`;
    }

    var detailHtml = panel(node.name,
      prose(node.description) +
      statRow("star", "Cost", owned ? "Learned" : node.cost + " points") +
      (owned ? "" : statRow(check.ok ? "check" : "lock", "Status", check.ok ? "Available now" : check.reason)) +
      rankRow +
      `<div class="card-foot">${chips}</div>`,
      "star", check.ok && !owned ? "accent" : "");

    if (rankable && rankCheck.ok) {
      buttons.push(makeChoiceButton(`Deepen to rank ${rank + 1} (${rankCheck.cost} points)`, () => {
        rankUpNode(state, subject.id, state.selectedNode);
        saveToLocalStorage();
        if (state.pendingMilestones && state.pendingMilestones.length > 0) {
          renderMilestoneReached();
          return;
        }
        render();
      }, "primary"));
    }

    if (!owned && check.ok) {
      buttons.push(makeChoiceButton(`Learn ${node.name} (${node.cost})`, () => {
        subject.unlock(state.selectedNode);
        saveToLocalStorage();
        // A milestone crossing gets its own screen — a colony
        // capability appearing silently would read as a bug.
        if (state.pendingMilestones && state.pendingMilestones.length > 0) {
          renderMilestoneReached();
          return;
        }
        render();
      }, "primary"));
    }
  } else {
    var detailHtml = panel("Growth", prose("Tap a node below to see what it does, what it needs, and what it leads to. Filled nodes are learned; outlined ones are open."), "eye");
  }
  html = html.replace("%%TREE_DETAIL%%", detailHtml);

  buttons.push(makeChoiceButton("Someone else", () => {
    state.skillTreeSubject = null; state.selectedNode = null; render();
  }));
  buttons.push();
  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderWellbeing
function renderWellbeing() {
  const statIcon = { health: "heart", attack: "sword", defense: "shield", dexterity: "boot", accuracy: "eye", willpower: "shield" };

  // Every companion in the roster, not just a generic per-class
  // table — growth is class rate TIMES that individual's own
  // modifier, so two people of the same class actually differ.
  const cards = Object.keys(npcs).filter((id) => npcs[id].classId && state.roster[id]).map((npcId) => {
    const growth = CLASS_GROWTH[npcs[npcId].classId];
    if (!growth) return "";
    const rows = Object.keys(growth).map((stat) => {
      const personal = (npcs[npcId].growthModifiers && npcs[npcId].growthModifiers[stat]) || 1;
      const rate = (growth[stat] * personal).toFixed(2);
      const note = personal > 1.05 ? " (a natural gift)" : personal < 0.95 ? " (never their strength)" : "";
      return statRow(statIcon[stat] || "star", stat, `+${rate} / level${note}`);
    }).join("");
    return card(npcs[npcId].name, rows, { icon: "person", meta: classes[npcs[npcId].classId].name });
  }).join("");

  setSceneHtml(
    panel("Constitution", prose("How each of your people actually grows — their class sets the baseline, but who THEY are shifts it further.") + cards, "heart", "accent"),
    []
  );
}

// FUNCTION: renderBondChart
// FUNCTION: renderBondChart
// ONE person's view of everyone else — not a global matrix of
// every pair. You opened this from a specific character sheet,
// so this answers "how does THIS person see the others," which
// is both easier to read and scales properly as the roster
// grows (n rows, not n-squared).
function renderBondChart() {
  // No subject means show a chooser rather than bailing to the
  // menu, which is what made this button look broken.
  if (!state.characterSubject || !npcs[state.characterSubject]) {
    renderSubjectPicker("Whose bonds?",
      "Pick someone to see how they regard the others.",
      "bondchart", "chain");
    return;
  }
  const subject = state.characterSubject;

  const others = Object.keys(npcs).filter((id) =>
    id !== subject && npcs[id].classId && state.roster[id]
  );

  let rows = "";
  if (others.length === 0) {
    rows = prose("There's nobody else they've met yet to have formed an opinion of.");
  } else {
    others.forEach((otherId) => {
      const value = getBond(state, subject, otherId);
      const shown = Math.max(-10, Math.min(30, value));
      const pct = ((shown + 10) / 40) * 100;
      rows += `<div class="bar-row">
        <div class="bar-label">${icon("person")}<span>${esc(npcs[otherId].name)}</span></div>
        <div class="bar-track"><div class="bar-fill ${value >= 10 ? "ok" : value < 0 ? "critical" : ""}" style="width:${pct}%"></div></div>
        <div class="bar-value">${esc(describeBond(state, subject, otherId))}</div>
      </div>`;
    });
  }

  setSceneHtml(
    panel(`How ${npcs[subject].name} sees the others`, rows, "chain", "accent"),
    []
  );
}

// FUNCTION: renderInventory
function renderInventory() {
  // Four tabs rather than one undifferentiated list. Resources
  // lives here too now — having a separate top-level Resources
  // screen split "things the colony owns" across two menus for
  // no reason.
  const TABS = [
    { id: "weapons", label: "Weapons", icon: "sword" },
    { id: "equipment", label: "Equipment", icon: "shield" },
    { id: "consumables", label: "Supplies", icon: "potion" }
  ];

  state.inventoryTab = state.inventoryTab || "weapons";
  const handlers = {};

  let html = `<div class="tab-row">${TABS.map((t) => {
    handlers["tab:" + t.id] = () => { state.inventoryTab = t.id; render(); };
    return `<span class="tab ${state.inventoryTab === t.id ? "on" : ""}" data-action="tab:${t.id}">
      ${icon(t.icon)}${esc(t.label)}
    </span>`;
  }).join("")}</div>`;

  // Stores moved to the Colony tab — if an old save left this
  // selected, fall back rather than showing an empty screen.
  if (state.inventoryTab === "resources") state.inventoryTab = "weapons";

  // --- Carried items, filtered by tab ---
  const counts = {};
  state.inventory.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });

  const inTab = (itemId) => {
    const item = items[itemId];
    if (!item) return false;
    const slots = getItemSlots(itemId);
    if (state.inventoryTab === "weapons") return slots.indexOf("weapon") !== -1;
    if (state.inventoryTab === "equipment") {
      return slots.length > 0 && slots.indexOf("weapon") === -1;
    }
    return slots.length === 0; // supplies: materials, consumables, gifts
  };

  const ids = Object.keys(counts).filter(inTab)
    .sort((a, b) => items[a].name.localeCompare(items[b].name));

  // Supplies get sub-grouped, since that tab holds the most.
  if (state.inventoryTab === "consumables") {
    const groups = {};
    ids.forEach((id) => {
      const t = items[id].type === "consumable" ? "Remedies"
        : items[id].type === "gift" ? "Gifts" : "Materials";
      if (!groups[t]) groups[t] = [];
      groups[t].push(id);
    });
    Object.keys(groups).sort().forEach((g) => {
      html += panel(`${g} (${groups[g].length})`, groups[g].map((id) =>
        itemRow(state, id, counts[id])).join(""), "pack");
    });
  } else {
    html += panel(TABS.find((t) => t.id === state.inventoryTab).label,
      ids.length ? ids.map((id) => itemRow(state, id, counts[id])).join("")
        : prose("Nothing here."), "pack", "accent");
  }

  setSceneHtml(html, [], handlers);
}

// FUNCTION: itemRow
// One inventory line. Shows the element mark for weapons and any
// stat changes, so the list is readable without tapping through.
function itemRow(state, itemId, count) {
  const item = items[itemId];
  const el = item.element && item.element !== "none" ? elements[item.element] : null;

  let chips = "";
  ["strength", "defense", "dexterity", "accuracy", "willpower", "health"].forEach((s) => {
    const v = item[s + "Bonus"];
    if (v) chips += tag(`${humanize(s)} ${v > 0 ? "+" : ""}${v}`,
      v > 0 ? "positive" : "danger", v > 0 ? "arrowUp" : "arrowDown");
  });
  if (item.heal) chips += tag(`Restores ${item.heal}`, "positive", "heart");

  return `<div class="recipe-row">
    <span class="recipe-name">
      ${el ? `<span class="el-mark" style="color:${el.colour}">${icon(el.icon)}</span>` : ""}
      ${esc(item.name)}
    </span>
    <span class="recipe-meta">
      ${chips}
      <span class="item-count">&times;${count}</span>
    </span>
  </div>`;
}


// FUNCTION: renderArmourMenu
// The gear screen: every slot down one side, every active skill
// with its level down the other. Modelled on Monster Hunter's
// equipment box, where the point is seeing how a whole outfit
// adds up rather than judging pieces one at a time.
function renderArmourMenu() {
  if (state.equipSlotOpen) { renderEquipPicker(); return; }

  const npcId = state.characterSubject;
  const npc = npcs[npcId];
  const handlers = {};

  // ---------- SLOTS ----------
  // A multi-slot piece shows in every slot it fills, marked so
  // it's obvious WHY the neighbouring slot is spoken for.
  let slotRows = "";
  EQUIPMENT_SLOTS.forEach((slot) => {
    const equippedId = getEquipped(state, npcId, slot);
    const item = equippedId ? items[equippedId] : null;
    const spans = item ? getItemSlots(equippedId).length > 1 : false;

    handlers["slot:" + slot] = () => { state.equipSlotOpen = slot; render(); };

    // The hanging signboard tag carries the slot name, the way
    // the reference hangs "PRIMARY WEAPON" off its cards.
    const el = item && item.element && item.element !== "none" ? elements[item.element] : null;
    slotRows += `<div class="tagged-block">
      <span class="slot-tag">${esc(SLOT_LABELS[slot])}</span>
      <div class="gear-slot ${item ? "filled" : "empty"}" data-action="slot:${slot}">
        <span class="gear-slot-item">${
          el ? `<span class="el-mark" style="color:${el.colour}">${icon(el.icon)}</span>` : ""
        }${item ? esc(item.name) : "— empty —"}${
          spans ? ' <span class="gear-span">spans</span>' : ""}</span>
        <span class="gear-slot-stats">${
          item ? ["strength","defense","dexterity","accuracy","willpower"]
            .filter((s) => item[s + "Bonus"])
            .map((s) => `${humanize(s).slice(0,3)} ${item[s+"Bonus"] > 0 ? "+" : ""}${item[s+"Bonus"]}`)
            .join("  ") : ""
        }</span>
      </div>
    </div>`;
  });

  // ---------- ACTIVE SKILLS ----------
  // Level shown as filled pips against the cap, with the actual
  // numeric effect beside it — the whole reason to read this.
  const levels = getArmourSkillLevels(state, npcId);
  const skillRows = Object.keys(levels)
    .sort((a, b) => levels[b] - levels[a] || armourSkills[a].name.localeCompare(armourSkills[b].name))
    .map((skillId) => {
      const info = describeArmourSkill(state, npcId, skillId);
      const cap = info.maxLevel || info.level;
      let pips = "";
      for (let i = 0; i < cap; i++) {
        pips += `<span class="pip ${i < info.level ? "on" : ""}"></span>`;
      }
      const maxed = info.maxLevel && info.level >= info.maxLevel;
      return `<div class="gear-skill ${maxed ? "maxed" : ""}">
        <div class="gear-skill-head">
          <span class="gear-skill-name">${esc(info.name)}</span>
          <span class="gear-skill-pips">${pips}</span>
          <span class="gear-skill-level">Lv ${info.level}${maxed ? " MAX" : ""}</span>
        </div>
        <div class="gear-skill-effect">${esc(info.summary)}</div>
        <div class="gear-skill-desc">${esc(info.description)}</div>
      </div>`;
    }).join("");

  // ---------- SETS ----------
  const sets = describeWornSets(state, npcId);
  let setRows = "";
  sets.forEach((set) => {
    setRows += `<div class="gear-set ${set.active ? "on" : ""}">
      <span class="gear-set-name">${esc(set.name)}</span>
      <span class="gear-set-count">${set.count} piece${set.count === 1 ? "" : "s"}</span>
      <span class="gear-set-note">${
        set.active ? esc(set.active.note) : `Needs ${set.next} for the first bonus.`
      }</span>
    </div>`;
  });

  // ---------- TOTALS ----------
  const statCells = [
    ["sword", "Strength", "strength"], ["shield", "Defense", "defense"],
    ["boot", "Dexterity", "dexterity"], ["eye", "Accuracy", "accuracy"],
    ["star", "Willpower", "willpower"]
  ].map(([ic, label, key]) => {
    const fromGear = getEquipmentBonus(state, npcId, key);
    return `<div class="stat-cell">
      <span class="stat-cell-label">${icon(ic)}${esc(label)}</span>
      <span class="stat-cell-value">${getAllyStatPreview(state, npcId, key)}${
        fromGear ? `<span class="stat-from-gear">+${fromGear}</span>` : ""
      }</span>
    </div>`;
  }).join("");

  let html = panel(npc.firstName || npc.name, `<div class="gear-slots">${slotRows}</div>`, "pack", "accent");
  html += panel("With gear", `<div class="stat-grid">${statCells}</div>`, "star");
  html += panel("Active skills",
    skillRows || prose("Nothing worn grants a skill yet. Crafted gear usually does."), "sword");
  if (setRows) html += panel("Sets", setRows, "chain");

  setSceneHtml(html, [], handlers);
}


// FUNCTION: renderPeek
// A read-only summary of one companion — what they can do, what
// they're wearing, what's wrong with them. Reached by holding
// their card at muster, so planning a party doesn't mean walking
// through three separate menus per person.
function renderPeek() {
  const npcId = state.peekNpc;
  const npc = npcs[npcId];
  const cls = classes[npc.classId];

  let html = panel(npc.firstName || npc.name, kvGrid([
    ["Trade", cls.name, "person"],
    ["Level", String(getNpcLevel(state, npcId)), "star"],
    ["Standing", describeRelationship(state, npcId), "chain"],
    ["Condition", describeAvailability(state, npcId), "heart"]
  ]), "person", "accent");

  // --- Readiness ---
  const statCells = [
    ["sword", "Strength", "strength"], ["shield", "Defense", "defense"],
    ["boot", "Dexterity", "dexterity"], ["eye", "Accuracy", "accuracy"],
    ["star", "Willpower", "willpower"]
  ].map(([ic, label, key]) =>
    `<div class="stat-cell">
      <span class="stat-cell-label">${icon(ic)}${esc(label)}</span>
      <span class="stat-cell-value">${getAllyStatPreview(state, npcId, key)}</span>
    </div>`).join("");

  html += panel("Condition",
    bar("Health", getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")
    + `<div class="stat-grid">${statCells}</div>`, "heart");

  // --- What they can do ---
  const known = getKnownSkills(state, npcId);
  html += panel("Can do", known.map((sid) =>
    `<div class="recipe-row">
      <span class="recipe-name">${icon(skills[sid].type === "attack" ? "sword" : "heart")}${esc(skills[sid].name)}</span>
      <span class="recipe-meta"><span class="card-meta">${esc(describeSkillCost(skills[sid]))}</span></span>
    </div>`).join("") || prose("Only the basics."), "sword");

  // --- Carrying ---
  const worn = getWornItems(state, npcId);
  let gearRows = worn.map((itemId) => {
    const item = items[itemId];
    const el = item.element && item.element !== "none" ? elements[item.element] : null;
    return `<div class="recipe-row">
      <span class="recipe-name">${
        el ? `<span class="el-mark" style="color:${el.colour}">${icon(el.icon)}</span>` : ""
      }${esc(item.name)}</span>
      <span class="recipe-meta"><span class="card-meta">${
        getItemSlots(itemId).map((s) => SLOT_LABELS[s]).join(" + ")}</span></span>
    </div>`;
  }).join("");
  html += panel("Wearing", gearRows || prose("Nothing but what they landed in."), "pack");

  // --- Armour skills at their levels ---
  const levels = getArmourSkillLevels(state, npcId);
  if (Object.keys(levels).length > 0) {
    html += panel("Gear grants", Object.keys(levels).map((sid) => {
      const info = describeArmourSkill(state, npcId, sid);
      return statRow("star", `${info.name} ${info.level}`, info.summary, "positive");
    }).join(""), "star");
  }

  setSceneHtml(html, []);
}


// FUNCTION: renderSubjectPicker
// A shared "which of your people?" chooser. Several screens are
// about ONE person, and previously they either bailed silently
// or picked somebody arbitrary — both of which read as the
// button being broken.
function renderSubjectPicker(title, blurb, targetMode, iconName) {
  const handlers = {};
  const ids = Object.keys(state.roster).filter((id) => state.roster[id] && npcs[id]);

  if (ids.length === 0) {
    setSceneHtml(panel(title, prose("Nobody has joined you yet."), "lock"), [], {});
    return;
  }

  // One person means no decision to make. Not for growth, which
  // always lists "You" as well.
  if (ids.length === 1 && targetMode !== "skilltree") {
    state.characterSubject = ids[0];
    state.skillTreeSubject = ids[0];
    state.mode = targetMode;
    render();
    return;
  }

  const tiles = ids.map((npcId) => {
    handlers["pick:" + npcId] = () => {
      state.characterSubject = npcId;
      state.skillTreeSubject = npcId;
      state.subjectViaPicker = targetMode;
      state.mode = targetMode;
      render();
    };
    const npc = npcs[npcId];
    return {
      label: npc.firstName || npc.name,
      meta: classes[npc.classId] ? classes[npc.classId].name : "",
      icon: "person",
      action: "pick:" + npcId
    };
  });

  // The commander's own tree belongs in the growth chooser.
  if (targetMode === "skilltree") {
    handlers["pick:player"] = () => {
      state.skillTreeSubject = "player";
      state.subjectViaPicker = "skilltree";
      state.mode = "skilltree";
      render();
    };
    tiles.unshift({ label: "You", meta: "commander", icon: "star", action: "pick:player", wide: true });
  }

  setSceneHtml(
    panel(title, prose(blurb) + actionGrid(tiles), iconName || "people"),
    [], handlers);
}
