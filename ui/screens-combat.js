// ===========================================================
// SCREENS COMBAT
// ===========================================================
// Split out of game.js, which had grown past 2,900 lines and
// become genuinely hard to navigate. These are PRESENTATION
// only — they read state and render it; they don't own rules.
// ===========================================================

// FUNCTION: renderCombat
// Draws the fight screen with Attack/Flee buttons.
function renderCombat() {
  if (state.combat.uiStage === "chooseItemFor") { renderChooseItemFor(); return; }
  if (state.combat.uiStage === "link") { renderLinkBuild(); return; }
  if (state.combat.uiStage === "linkConfirm") { renderLinkConfirm(); return; }

  const c = state.combat;

  if (c.uiStage === "chooseSkill") { renderChooseSkill(); return; }
  if (c.uiStage === "chooseTarget") { renderChooseTarget(); return; }

  const buttons = [];
  const handlers = {};
  let html = "";

  // ---------- TURN ORDER STRIP ----------
  // A horizontal queue across the top, like the reference
  // layouts — compact enough for portrait, and the one thing you
  // need at a glance before deciding anything.
  // The LIVE cycle: who has acted, whose turn it is, who is next.
  const cyc = c.cycle || { order: getTurnOrder(state), index: 0 };
  const order = cyc.order;
  const queue = order.map((entry, i) => {
    const pct = Math.max(0, (entry.ref.hp / entry.ref.health) * 100);
    const acted = i < cyc.index || entry.ref.hp <= 0;
    const current = i === cyc.index && entry.ref.hp > 0;
    const ordered = entry.side === "ally" && (c.orders[entry.ref.npcId] || (c.linkSpent || []).indexOf(entry.ref.npcId) !== -1);
    return `<div class="queue-unit ${entry.side}${entry.sluggish ? " slowed" : ""}${ordered ? " ready" : ""}${acted ? " acted" : ""}${current ? " current" : ""}">
      <span class="queue-slot">${i + 1}</span>
      <div class="queue-portrait">${icon(entry.side === "ally" ? "person" : "warning")}</div>
      <div class="queue-name">${esc(entry.name.split(" ")[0])}</div>
      <div class="queue-hp"><div class="queue-hp-fill" style="width:${pct}%"></div></div>
      ${current ? `<span class="queue-state now">${icon("arrowRight")}</span>` : acted ? `<span class="queue-state">${icon("check")}</span>` : ""}
    </div>`;
  }).join('<span class="queue-arrow">&#9656;</span>');

  // Labelled, because an unlabelled strip of portraits does not
  // read as a turn order — it reads as decoration.
  html += `<div class="queue-wrap">
    <div class="queue-label">${icon("clock")}Cycle ${c.round} · ${c.awaiting ? esc((npcs[c.awaiting].firstName || npcs[c.awaiting].name)) + "'s turn" : "resolving"}</div>
    <div class="combat-queue">${queue}</div>
  </div>`;

  // ---------- ENEMIES ----------
  const enemyRow = c.enemies.map((enemy) => {
    if (enemy.hp <= 0) {
      return `<div class="enemy-unit down"><div class="enemy-name">${esc(enemy.name)}</div>
        <div class="enemy-status">down</div></div>`;
    }
    const pct = Math.max(0, (enemy.hp / enemy.health) * 100);
    const wasHit = (c.hitLastRound || []).indexOf("enemy:" + enemy.index) !== -1;
    const enemyEl = monsters[enemy.monsterId].element;
    const elInfo = enemyEl && enemyEl !== "none" ? elements[enemyEl] : null;
    const conds = describeConditions(state, "enemy:" + enemy.index);

    return `<div class="enemy-unit${wasHit ? " struck" : ""}">
      ${floatsFor("enemy:" + enemy.index)}
      <div class="enemy-portrait">${icon("warning")}</div>
      <div class="enemy-name">${
        elInfo ? (() => {
          handlers["el:" + enemy.index] = () => {
            const strong = (ELEMENT_STRENGTHS[enemyEl] || []).map((e) => elements[e].name).join(", ");
            const weakTo = Object.keys(ELEMENT_STRENGTHS)
              .filter((e) => (ELEMENT_STRENGTHS[e] || []).indexOf(enemyEl) !== -1)
              .map((e) => elements[e].name).join(", ");
            explain(elInfo.name + " creature",
              `Resists ${strong || "nothing"}. Takes extra from ${weakTo || "nothing"}.`, "combat");
          };
          return `<span class="el-mark tappable" style="color:${elInfo.colour}" data-action="el:${enemy.index}">${icon(elInfo.icon)}</span>`;
        })() : ""
      }${esc(enemy.name)}</div>
      ${plantChipsFor(state, "enemy:" + enemy.index, handlers)}
      ${conds.length ? `<div class="cond-strip">${conds.map((cd) => {
        // data-action, not data-hold. The tap mechanism used
        // everywhere else in the game demonstrably works; the
        // separate long-press path did not.
        handlers["cond:" + cd.id] = () => showConditionGuide(cd.id);
        return `<span class="cond-chip ${cd.id}" data-action="cond:${cd.id}">${esc(cd.name)} ${cd.turns}</span>`;
      }).join("")}</div>` : ""}
      <div class="hp-track"><div class="hp-fill ${pct <= 25 ? "critical" : pct <= 60 ? "hurt" : "ok"}" style="width:${pct}%"></div></div>
      <div class="enemy-hp">${enemy.hp}/${enemy.health}</div>
      <div class="enemy-intent">${icon("eye")}${esc(describeIntent(state, enemy))}</div>
    </div>`;
  }).join("");

  html += `<div class="combat-field">${enemyRow}</div>`;

  // ---------- WHAT'S IN PLAY ----------
  // Every condition currently on the field, explained inline.
  // Three attempts at putting this behind a tap failed, and it
  // shouldn't have been hidden in the first place — this is the
  // information the round's decision rests on.
  const activeConds = {};
  c.allies.concat(c.enemies).forEach((unit) => {
    if (unit.hp <= 0) return;
    const key = unit.npcId ? "ally:" + unit.npcId : "enemy:" + unit.index;
    describeConditions(state, key).forEach((cd) => {
      if (!activeConds[cd.id]) activeConds[cd.id] = [];
      activeConds[cd.id].push(unit.name);
    });
  });

  if (Object.keys(activeConds).length > 0) {
    const rows = Object.keys(activeConds).map((cid) => {
      const def = elementConditions[cid];
      const reaction = ELEMENT_REACTIONS.find((r) => r.on === cid);
      return `<div class="legend-row">
        <span class="cond-chip ${cid}">${esc(def.name)}</span>
        <span class="legend-text">
          ${esc(def.description)}
          ${reaction ? `<em>Hit it with ${esc(elements[reaction.when].name)} to cause ${esc(reaction.name)}${reaction.chain ? ", which spreads" : ""}.</em>` : ""}
          <span class="legend-who">On: ${esc(activeConds[cid].join(", "))}</span>
        </span>
      </div>`;
    }).join("");
    html += panel("In play", rows, "flame", "accent");
  }

  // ---------- COMMAND BAR ----------
  // How many living allies still have no order. This replaces
  // command points — the constraint is no longer how MANY you
  // can order, it is remembering to order everyone.
  const linkIds = (c.pendingLink && c.pendingLink.ids) || [];
  const pendingOrders = c.allies.filter((a) =>
    a.hp > 0 && !c.orders[a.npcId] && linkIds.indexOf(a.npcId) === -1).length;
  handlers["explainRound"] = () => explain("Cycle",
    "One pass through the order above. Each person acts when their slot comes up; you decide for yours as they arrive. At the end of a pass, heat cools, upkeep is paid, and a new pass begins.", "combat");
  handlers["explainPending"] = () => explain("Whose turn",
    "The fight has stopped on this person. Give them an order, have them hold, or build a Link with anyone who hasn't acted yet this pass. Enemies and anyone already committed act on their own.", "combat");
  handlers["explainCohesion"] = () => explain("Cohesion",
    "How well the party is holding together. It sets your command points, and it can't be recovered past the value you set out with. Ordering someone against their instinct costs it; your own commander abilities spend it outright.", "combat");

  html += `<div class="command-bar">
    <div class="command-stat" data-action="explainRound"><span class="command-label">Round</span><span class="command-value">${c.round}</span></div>
    <div class="command-stat" data-action="explainPending"><span class="command-label">Turn</span><span class="command-value">${c.awaiting ? esc(npcs[c.awaiting].firstName || npcs[c.awaiting].name.split(" ")[0]) : "—"}</span></div>
    <div class="command-stat" data-action="explainCohesion"><span class="command-label">Cohesion</span><span class="command-value">${state.cohesion}</span></div>
  </div>`;

  // ---------- YOUR ORDERS ----------
  // Commander abilities cost COHESION and no command point, so
  // they sit apart from the party list — this is you acting, not
  // you directing.
  const abilities = getAvailableCommanderAbilities(state);
  if (abilities.length > 0) {
    state.commanderOpen = state.commanderOpen || false;
    handlers["toggleCommander"] = () => {
      state.commanderOpen = !state.commanderOpen;
      render();
    };

    const usable = abilities.filter((a) => canUseCommanderAbility(state, a.id).ok).length;
    html += `<div class="group-head ${state.commanderOpen ? "open" : ""} commander-head"
      data-action="toggleCommander">
      ${icon(state.commanderOpen ? "arrowUp" : "arrowRight")}
      <span class="group-name">Your own orders</span>
      <span class="group-count">${usable}/${abilities.length} ready</span>
    </div>`;

    if (state.commanderOpen) {
      const cards = abilities.map((ability) => {
        const check = canUseCommanderAbility(state, ability.id);
        if (check.ok) {
          handlers["cmd:" + ability.id] = () => {
            const result = useCommanderAbility(state, ability.id,
              ability.targets === "ally" ? state.party[0] : null);
            if (result) c.log = (c.log || []).concat(result);
            if (c.fullLog) c.fullLog.push.apply(c.fullLog, result || []);
            saveToLocalStorage(); render();
          };
        }
        return `<div class="card ${check.ok ? "available" : "locked"}"${check.ok ? ` data-action="cmd:${ability.id}"` : ""}>
          <div class="card-head">
            <span class="card-title">${icon("star")}${esc(ability.name)}</span>
            <span class="card-meta">${ability.cost} cohesion</span>
          </div>
          <div class="card-body">${esc(ability.description)}</div>
          ${check.ok ? "" : `<div class="card-foot">${tag(check.reason, "danger", "lock")}</div>`}
        </div>`;
      }).join("");
      html += `<div class="group-body">${cards}
        <div class="commander-note">Spending cohesion here means fewer orders in later rounds.</div>
      </div>`;
    }
  }

  // ---------- YOUR PARTY ----------
  // Every living ally is tappable, whether or not they already
  // have an order — tapping an ordered ally opens the same menu
  // to CHANGE that order rather than doing nothing.
  const allyCards = c.allies.map((ally) => {
    if (ally.hp <= 0) {
      return `<div class="ally-unit down">
        <div class="ally-name">${esc(ally.name)}</div><div class="ally-note">down</div></div>`;
    }

    const given = c.orders[ally.npcId];
    const plan = c.pendingLink;
    const inLink = plan && plan.ids.indexOf(ally.npcId) !== -1;
    const firing = plan && plan.firingOn === ally.npcId;
    const hpPct = Math.max(0, (ally.hp / ally.health) * 100);
    // No resource (the botanist) means no bar — her state is the
    // garden, shown instead below.
    const hasRes = !!ally.resourceId;
    const resPct = hasRes ? Math.max(0, (ally.resources[ally.resourceId] / ally.resourceMax) * 100) : 0;
    // Classes with BANDS get their thresholds drawn on the bar,
    // and the bar itself changes colour in each band.
    let bandMarks = "", bandClass = "";
    const clsDef = classes[npcs[ally.npcId].classId];
    if (clsDef && clsDef.bands) {
      const band = getHeatBand(ally);
      bandClass = " banded " + band;
      Object.keys(clsDef.bands).forEach((b) => {
        bandMarks += `<span class="band-mark ${b}" style="left:${clsDef.bands[b] * 100}%"></span>`;
      });
    }

    const energyNow = getEnergy(state, ally.npcId);
    const energyMax = getMaxEnergy(state, ally.npcId);
    const energyPct = energyMax > 0 ? (energyNow / energyMax) * 100 : 0;

    // Tappable if a point remains OR they already have an order
    // (changing an existing order refunds its point first).
    // Not orderable while committed to a link — their turn is
    // already spent.
    const isTurn = c.awaiting === ally.npcId;
    const tappable = isTurn && !inLink;
    if (tappable) {
      handlers["order:" + ally.npcId] = () => {
        if (given) clearOrder(state, ally.npcId); // hand the point back before re-choosing
        c.uiStage = "chooseSkill";
        c.uiActor = ally.npcId;
        render();
      };
    }

    let statusChips = "";

    // Who is about to be hit, and who is covering them — the two
    // facts that should drive the round's decision.
    const threatened = c.enemies.some((e) =>
      e.hp > 0 && e.intent && e.intent.targetNpcId === ally.npcId);
    const guardedBy = getGuardedBy(state, ally.npcId);
    if (threatened && !guardedBy) statusChips += `<span class="mini-chip danger">targeted</span>`;
    // Flag a strong bond with someone already ordered — the cue
    // that ordering this person next will chain.
    if (c.lastOrderedActor && c.lastOrderedActor !== ally.npcId) {
      if (getBond(state, c.lastOrderedActor, ally.npcId) >= 12) {
        statusChips += `<span class="mini-chip good">chains</span>`;
      }
    }
    // Element conditions the party is carrying.
    const allyConds = describeConditions(state, "ally:" + ally.npcId);
    allyConds.forEach((cd) => {
      handlers["cond:" + cd.id] = () => showConditionGuide(cd.id);
      statusChips += `<span class="cond-chip ${cd.id}" data-action="cond:${cd.id}">${esc(cd.name)} ${cd.turns}</span>`;
    });
    if (guardedBy) {
      statusChips += `<span class="mini-chip good">covered by ${esc((npcs[guardedBy].firstName || npcs[guardedBy].name).split(" ")[0])}</span>`;
    }
    if (getStatusValue(state, "ally:" + ally.npcId, "sluggish") !== 0) statusChips += `<span class="mini-chip danger">slowed</span>`;
    if (getStatusValue(state, "ally:" + ally.npcId, "attack") > 0) statusChips += `<span class="mini-chip good">atk+</span>`;
    if (getStatusValue(state, "ally:" + ally.npcId, "defense") > 0) statusChips += `<span class="mini-chip good">def+</span>`;

    // WORKS AHEAD OF THE TIMELINE — a standing tag for anyone whose
    // kit includes instant skills, so the rule is visible before
    // you ever open their menu.
    if (getUnlockedSkills(state, ally.npcId).some((id) => skills[id] && skills[id].instant)) {
      handlers["ahead:" + ally.npcId] = () => explain("Works ahead of the timeline",
        "Some of their skills happen the moment you choose them, before the round resolves, because what they give you is only useful BEFORE you decide anything else. Everyone else acts on their slot in the turn order.", "combat");
      statusChips += `<span class="cond-chip ahead" data-action="ahead:${ally.npcId}">${icon("eye")}Acts ahead</span>`;
    }

    // FREE HANDS — the item action does not cost this person
    // their turn, which is the whole point of the quartermaster.
    if (getFreeItemUses(state, ally.npcId) > 0) {
      handlers["freehands:" + ally.npcId] = () => explain("Free hands",
        "Using an item doesn't cost them their turn. They can hand something over and still act.", "combat");
      statusChips += `<span class="cond-chip good" data-action="freehands:${ally.npcId}">${icon("pack")}Free hands</span>`;
    }


    // EXHAUSTION — the one chip that never ticks down, and the
    // one the player must never discover by wondering why their
    // numbers got worse.
    if (clsDef && clsDef.bands) {
      const band = getHeatBand(ally);
      if (band === "firedUp" || band === "overheated") {
        handlers["band:" + ally.npcId] = () => explain(
          band === "firedUp" ? "Fired Up" : "Overheated",
          describeHeatBand(band), "combat");
        statusChips += `<span class="cond-chip ${band}" data-action="band:${ally.npcId}">${
          band === "firedUp" ? "Fired Up" : "Overheated"}</span>`;
      }
    }

    if (isExhausted(state, ally.npcId)) {
      handlers["exhaust:" + ally.npcId] = () => explain("Exhausted",
        "Out of energy. Strength, defense, accuracy and willpower are all down by 30% until they rest. Speed is untouched, so retreating is still an option — and usually the right one.", "combat");
      statusChips += `<span class="cond-chip exhausted" data-action="exhaust:${ally.npcId}">${icon("warning")}Exhausted</span>`;
    }

    // What they'd do UNPROMPTED, named outright. Knowing the
    // instinct is the whole basis for deciding whether an order
    // is worth a command point.
    let orderLine;
    if (given) {
      const what = given.hold ? "Braced" : given.itemId ? items[given.itemId].name : skills[given.skillId].name;
      orderLine = `<div class="ally-order">${icon("check")}${esc(what)}</div>`;
    } else if (inLink) {
      // IN A LINK — their turn is already committed. They were
      // still showing "Awaiting orders", which read as needing
      // direction when they had nothing left to give.
      orderLine = `<div class="ally-order linked">${icon("chain")}Linked${
        firing ? " — fires here" : " — waiting for it"}</div>`;
    } else if (isTurn) {
      orderLine = `<div class="ally-instinct waiting now">${icon("arrowRight")}Their turn — tap to order</div>`;
    } else if ((c.linkSpent || []).indexOf(ally.npcId) !== -1) {
      orderLine = `<div class="ally-order">${icon("check")}Spent on the Link</div>`;
    } else {
      const i = order.findIndex((e) => e.ref === ally);
      orderLine = `<div class="ally-instinct waiting">${icon("clock")}${i >= 0 && i < cyc.index ? "Has acted" : "Up later this pass"}</div>`;
    }

    const wasHit = (c.hitLastRound || []).indexOf("ally:" + ally.npcId) !== -1;
    const own = npcs[ally.npcId].colour || "#888";
    return `<div class="ally-unit ${given ? "ordered" : ""} ${tappable ? "tappable" : ""}${isTurn ? " is-turn" : ""}${wasHit ? " struck" : ""}" style="--own:${own}"
      ${tappable ? `data-action="order:${ally.npcId}"` : ""}>
      <div class="ally-head">
        <span class="ally-name">${esc(ally.name.split(" ")[0])}</span>
        <span class="ally-class">${esc(ally.className)}</span>
      </div>
      <div class="ally-bars">
        <div class="hp-track"><div class="hp-fill ${hpPct <= 25 ? "critical" : hpPct <= 60 ? "hurt" : "ok"}" style="width:${hpPct}%"></div></div>
        ${hasRes ? `<div class="bar-row"><span class="bar-tag">${esc((ally.resourceName || "").slice(0, 3))}</span><div class="res-track${bandClass}">${bandMarks}<div class="res-fill" style="width:${resPct}%"></div></div></div>` : ""}
        <div class="bar-row"><span class="bar-tag">EN</span><div class="energy-track${energyPct <= 0 ? " empty" : ""}"><div class="energy-fill" style="width:${energyPct}%"></div></div></div>
      </div>
      <div class="ally-numbers">${ally.hp}/${ally.health}${hasRes
        ? ` &middot; ${esc(ally.resourceName)} ${ally.resources[ally.resourceId]}/${ally.resourceMax}` : ""}
        &middot; <span class="energy-num${energyPct <= 0 ? " spent" : ""}">EN ${energyNow}/${energyMax}</span></div>
      ${statusChips ? `<div class="ally-chips">${statusChips}</div>` : ""}
      ${plantChipsFor(state, "ally:" + ally.npcId, handlers)}
      ${gardenLineFor(state, ally)}
      ${orderLine}
    </div>`;
  }).join("");

  html += `<div class="combat-party">${allyCards}</div>`;

  // What instant skills did THIS round, before anything resolves.
  if (c.instantLog && c.instantLog.length) {
    html += panel("Just now", c.instantLog.map((l) => `<div class="log-line">${esc(l.trim())}</div>`).join(""), "eye", "accent");
  }

  // What's left in the shared pack — a shrinking number that
  // everyone draws from.
  const packLeft = getUsableConsumables(state);
  if (packLeft.length > 0) {
    html += `<div class="pack-strip">${icon("pack")}${
      packLeft.map((e) => `<span class="pack-item">${esc(e.item.name)} &times;${e.count}</span>`).join("")
    }</div>`;
  }

  // ---------- LAST ROUND ----------
  // Only the most recent few lines inline. A full fight's log
  // gets long fast and pushes the actual decision off screen, so
  // the whole thing lives on its own page.
  const since = (c.recent || []).slice(-10);
  if (since.length > 0) {
    const recent = since;
    const more = (c.fullLog || []).length - recent.length;
    handlers["fullLog"] = () => { state.mode = "combatlog"; render(); };

    html += `<div class="round-log">
      <div class="log-head">Since your last order</div>
      ${recent.map((l) => `<div class="log-line ${classifyLogLine(l)}">${esc(l)}</div>`).join("")}
      ${more > 0 ? `<div class="log-more" data-action="fullLog">${icon("scroll")}Full log (${more} earlier)</div>` : ""}
    </div>`;
  }

  // ---------- THIS PERSON'S TURN ----------
  // Attack the obvious target, open their skills, use an item,
  // hold, or build a Link with whoever hasn't acted yet.
  const who = c.awaiting && c.allies.find((a) => a.npcId === c.awaiting);
  if (who) {
    const living = c.enemies.filter((e) => e.hp > 0);
    const first = living[0];
    if (first && living.length === 1) {
      const est = estimateDamage(state, who, skills.strike, first);
      buttons.push(makeChoiceButton(`Attack ${first.name} (${describeRange(est)})`, () => {
        issueOrder(state, who.npcId, "strike", "enemy:" + first.index);
        c.recent = []; advanceCombat(state);
        saveToLocalStorage(); render();
      }, "primary"));
    } else if (first) {
      // More than one enemy: choose who to hit (v116; it used to
      // always hit the first one).
      buttons.push(makeChoiceButton("Attack", () => {
        c.uiActor = who.npcId; c.uiSkill = "strike"; c.uiItem = null;
        c.uiStage = "chooseTarget"; render();
      }, "primary"));
    }
    buttons.push(makeChoiceButton("Skills & items", () => {
      c.uiActor = who.npcId; c.uiStage = "chooseSkill"; render();
    }, "opens"));
    const linkable = c.allies.filter((a) => a.hp > 0 && a.npcId !== who.npcId && !hasActedThisCycle(state, a.npcId) && canJoinLink(state, a.npcId, [who.npcId]).ok);
    if (linkable.length >= 1 && !c.pendingLink && canJoinLink(state, who.npcId, []).ok) {
      const cheapest = getLinkCost(state, [1, 2]);
      buttons.push(makeChoiceButton(`Link up (${cheapest}+ cohesion)`, () => {
        c.uiStage = "link";
        c.linkChosen = [who.npcId];
        c.linkFiringOn = who.npcId;   // fires now, on this slot
        render();
      }, state.cohesion >= cheapest ? "opens" : "subtle"));
    }
    buttons.push(makeChoiceButton("Hold", () => {
      holdTurn(state, who.npcId);
      c.recent = []; advanceCombat(state);
      saveToLocalStorage(); render();
    }, "subtle"));
  } else if (state.combat) {
    // Nobody awaiting and the fight is on: the driver stalled.
    buttons.push(makeChoiceButton("Continue", () => { c.recent = []; advanceCombat(state); saveToLocalStorage(); render(); }, "primary"));
  }

  const fleeOdds = Math.round(getFleeChance(state) * 100);
  buttons.push(makeChoiceButton(`Pull back (${fleeOdds}%)`, () => {
    combatFlee(state);
    state.justResolved = true;
    saveToLocalStorage();
    render();
  }, "danger"));

  setSceneHtml(html, buttons, handlers);
  // Numbers shown once; the next screen starts clean.
  c.floats = [];
}

// FUNCTION: renderChooseSkill
// Stage two of giving an order: which action. Shows the cohesion
// cost of overriding their instinct BEFORE you commit, so the
// tradeoff is an informed one.
function renderChooseSkill() {
  // A Link participant has no turn to give. Bounce rather than
  // offer a menu of things they cannot do.
  if (state.combat.pendingLink && state.combat.uiActor
      && state.combat.pendingLink.ids.indexOf(state.combat.uiActor) !== -1) {
    state.combat.uiStage = "overview"; state.combat.uiActor = null; render(); return;
  }
  // A BACK BUTTON. Opening this screen used to commit you to
  // giving an order — the only way out was to pick something.

  const c = state.combat;
  const npcId = c.uiActor;
  const ally = c.allies.find((a) => a.npcId === npcId);
  const instinct = chooseAction(state, npcId, buildContext(state));
  const handlers = {};

  let html = panel(ally.name, 
    // No class resource (Botanist, Tier 0) means no bar (v119).
    (ally.resourceId ? bar(ally.resourceName, ally.resources[ally.resourceId], ally.resourceMax, "",
      ally.resourceId === "heat" ? "flame" : ally.resourceId === "supply" ? "pack" : "eye") : "") +

    (instinct ? `<div class="card-body">${icon("arrowRight")}Left alone, they would <strong>${esc(skills[instinct.skillId].name)}</strong>.</div>` : ""),
    "person", "accent");

  const buttons = [makeChoiceButton("Back", () => {
    state.combat.uiStage = "overview";
    state.combat.uiActor = null;
    render();
  }, "subtle")];

  // THE TIMELINE RULE, made visible. Most skills happen on the
  // character's slot in the turn order. A few happen RIGHT NOW,
  // because what they give you is only worth having before you
  // decide anything else. Grouped and labelled, so the Listener
  // reads as the one class that works ahead of the timeline
  // rather than as an inconsistency.
  const allIds = getUnlockedSkills(state, npcId);
  const instantIds = allIds.filter((id) => skills[id].instant);
  const timedIds = allIds.filter((id) => !skills[id].instant);
  let lastGroup = null;

  const cards = instantIds.concat(timedIds).map((skillId) => {
    const skill = skills[skillId];
    const blockReason = getSkillBlockReason(ally, skill);
    const group = skill.instant ? "now" : "turn";
    let header = "";
    if (instantIds.length > 0 && group !== lastGroup) {
      header = group === "now"
        ? `<div class="skill-group now">${icon("eye")}Right now, before anyone moves</div>`
        : `<div class="skill-group turn">${icon("clock")}On their turn in the order</div>`;
      lastGroup = group;
    }
    const affordable = blockReason === null;

    // COSTS from BOTH forms. Rewritten skills declare a `costs`
    // array, which this menu never read — so none of them showed
    // a price at all.
    let chips = "";
    const costIcon = (r) => r === "heat" ? "flame" : r === "supply" ? "pack"
      : r === "energy" ? "flame" : r === "grit" ? "shield" : "eye";
    if (skill.cost) {
      Object.keys(skill.cost).forEach((r) => {
        chips += tag(`${skill.cost[r]} ${humanize(r).toLowerCase()}`, affordable ? "" : "danger", costIcon(r));
      });
    }
    (skill.costs || []).forEach((cost) => {
      chips += tag(`${cost.amount} ${humanize(cost.resource).toLowerCase()}`,
        affordable ? (cost.resource === "energy" ? "cost" : "") : "danger", costIcon(cost.resource));
    });
    (skill.generates || []).forEach((g) => {
      chips += tag(`+${g.amount} ${humanize(g.resource).toLowerCase()}`, "positive", "arrowUp");
    });
    // Say WHY it can't be used rather than a bare "Not enough".
    if (!affordable) chips += tag(blockReason, "danger", "lock");
    const numbers = describeSkillNumbers(skill, ally);
    if (skill.instant) chips = tag(skill.freeAction ? "Now, keeps the turn" : "Now, spends the turn", "accent", "eye") + chips;

    if (affordable) {
      handlers["skill:" + skillId] = () => {
        c.uiSkill = skillId;
        // RATIONING and REQUISITION need an item chosen first.
        const needsItem = (skill.effects || []).some((e) => e.kind === "ration" || e.kind === "requisition");
        if (needsItem) { c.uiStage = "chooseItemFor"; saveToLocalStorage(); render(); return; }
        if (skill.target === "self" || skill.target === "allAllies" || skill.target === "allEnemies") {
          commitOrder(state, npcId, skillId, skill.target === "self" ? "ally:" + npcId : "party");
          c.uiStage = "overview"; c.uiActor = null;
        } else {
          c.uiStage = "chooseTarget";
        }
        saveToLocalStorage();
        render();
      };
    }

    const glyph = skill.type === "attack" ? "sword" : skill.type === "heal" ? "heart"
      : skill.type === "buff" ? "shield" : "eye";
    // Override cost: what ordering THIS instead of their instinct
    // costs in cohesion. Zero when it matches what they'd have
    // done anyway, which is the cheapest way to command.
    // Cost stated on EVERY skill, the same way the basics say
    // "free" — so what an action costs is never something you
    // have to remember or work out.
    return header + `<div class="card ${affordable ? "available" : "locked"}"${affordable ? ` data-action="skill:${skillId}"` : ""}>
      <div class="card-head">
        <span class="card-title">${icon(glyph)}${esc(skill.name)}</span>
        <span class="card-meta">${esc(describeSkillCost(skill))}</span>
      </div>
      <div class="card-body">${esc(skill.description)}${numbers ? `<div class="skill-numbers">${esc(numbers)}</div>` : ""}</div>
      <div class="card-foot">${chips}</div>
    </div>`;
  }).join("");

  html += panel("Available Actions", cards, "scroll");
  // --- BASICS ---
  // Universal actions and anything granted by worn gear, kept in
  // one collapsed group so they don't bury the class skills that
  // are the actual decision most rounds.
  const basicIds = Object.keys(skills).filter((id) => skills[id].universal);
  getWornItems(state, npcId).forEach((itemId) => {
    if (items[itemId].grantsSkill && basicIds.indexOf(items[itemId].grantsSkill) === -1) {
      basicIds.push(items[itemId].grantsSkill);
    }
  });

  state.combatBasicsOpen = state.combatBasicsOpen || false;
  handlers["toggleBasics"] = () => {
    state.combatBasicsOpen = !state.combatBasicsOpen;
    render();
  };

  html += `<div class="group-head ${state.combatBasicsOpen ? "open" : ""}" data-action="toggleBasics">
    ${icon(state.combatBasicsOpen ? "arrowUp" : "arrowRight")}
    <span class="group-name">Basics &amp; gear</span>
    <span class="group-count">${basicIds.length}</span>
  </div>`;

  if (state.combatBasicsOpen) {
    const basicCards = basicIds.map((skillId) => {
      const skill = skills[skillId];
      handlers["skill:" + skillId] = () => {
        c.uiSkill = skillId;
        if (skill.target === "self" || skill.target === "allAllies" || skill.target === "allEnemies") {
          commitOrder(state, npcId, skillId,
            skill.target === "self" ? "ally:" + npcId : "party");
          c.uiStage = "overview"; c.uiActor = null;
        } else {
          c.uiStage = "chooseTarget";
        }
        saveToLocalStorage(); render();
      };
      const glyph = skill.type === "attack" ? "sword" : skill.type === "heal" ? "heart"
        : skill.type === "buff" ? "shield" : "eye";
      return `<div class="card available" data-action="skill:${skillId}">
        <div class="card-head">
          <span class="card-title">${icon(glyph)}${esc(skill.name)}</span>
          <span class="card-meta">${esc(describeSkillCost(skill))}${skill.universal ? "" : " · gear"}</span>
        </div>
        <div class="card-body">${esc(skill.description)}</div>
      </div>`;
    }).join("");
    html += `<div class="group-body">${basicCards}</div>`;
  }

  // --- Reaching into the shared pack ---
  const supplies = getUsableConsumables(state);
  if (supplies.length > 0) {
    const supplyCards = supplies.map((entry) => {
      handlers["item:" + entry.itemId] = () => {
        c.uiItem = entry.itemId;
        c.uiStage = "chooseTarget";
        render();
      };
      return `<div class="card available" data-action="item:${entry.itemId}">
        <div class="card-head">
          <span class="card-title">${icon("pack")}${esc(entry.item.name)}</span>
          <span class="card-meta">${entry.count} left</span>
        </div>
        <div class="card-body">${entry.item.heal ? `Restores ${entry.item.heal} health.` : "Used in the field."}</div>
      </div>`;
    }).join("");
    html += panel("From the pack", supplyCards, "pack");
  }

  buttons.push();
  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: commitOrder
// EVERY order goes through here. Instant skills fire the moment
// they are ordered — a Listener's reveal is useless after every
// order is already locked — and their result is shown in a
// "what just happened" panel rather than waiting for playback.
// Free-action instants (Observation) do not spend the turn.
function commitOrder(state, npcId, skillId, targetKey) {
  const c = state.combat;
  const skill = skills[skillId];
  // Skills that need an item chosen carry it on the order.
  if (c.uiChosenItem) { skill.__chosenItem = c.uiChosenItem; c.uiChosenItem = null; }
  if (!skill.instant) {
    issueOrder(state, npcId, skillId, targetKey);
    c.recent = []; advanceCombat(state);
    return;
  }
  const actor = c.allies.find((a) => a.npcId === npcId);
  const target = resolveTargetKey(state, targetKey);
  const lines = performSkill(state, actor, skillId, target, true, null);
  c.instantLog = (c.instantLog || []).concat(lines);
  if (!skill.freeAction) {
    // Turn spent. Marked so resolution skips them, and so the
    // card shows them as ordered.
    const locked = (c.locked || {})[npcId] > c.round;
    c.orders[npcId] = { skillId: skillId, targetKey: targetKey, instant: true, locked: locked };
    c.recent = lines.slice(); advanceCombat(state);
  } else {
    // A free action: still their turn. Show what just happened.
    c.recent = (c.recent || []).concat(lines);
  }
}

// FUNCTION: renderChooseItemFor
// Rationing picks WHICH item to share out; Requisition picks
// WHAT to send for from the colony stores.
function renderChooseItemFor() {
  const c = state.combat;
  const skill = skills[c.uiSkill];
  const isRequisition = (skill.effects || []).some((e) => e.kind === "requisition");
  const handlers = {};

  const source = isRequisition
    ? Object.keys(state.storehouse || {}).filter((id) => items[id] && state.storehouse[id] > 0)
    : (state.backpack || []).filter((v, i, a) => a.indexOf(v) === i && items[v]);

  const cards = source.map((itemId) => {
    const it = items[itemId];
    handlers["pick:" + itemId] = () => {
      c.uiChosenItem = itemId;
      commitOrder(state, c.uiActor, c.uiSkill, "party");
      c.uiStage = "overview"; c.uiActor = null; c.uiSkill = null;
      saveToLocalStorage(); render();
    };
    const count = isRequisition ? state.storehouse[itemId]
      : (state.backpack || []).filter((x) => x === itemId).length;
    return `<div class="card available" data-action="pick:${itemId}">
      <div class="card-head"><span class="card-title">${icon("pack")}${esc(it.name)}</span>
        <span class="card-meta">x${count}</span></div>
      <div class="card-body">${esc(it.description || "")}${
        !isRequisition ? `<div class="card-meta">${esc(describeRationing(state, c.allies.find((a) => a.npcId === c.uiActor)))}</div>` : ""}</div>
    </div>`;
  }).join("");

  const html = panel(skill.name, prose(skill.description) +
    (cards || `<div class="card-body">${icon("lock")}${isRequisition ? "The colony has nothing in store." : "The pack is empty."}</div>`),
    "pack", "accent");
  setSceneHtml(html, [makeChoiceButton("Back", () => { c.uiStage = "chooseSkill"; render(); }, "subtle")], handlers);
}

// FUNCTION: renderChooseTarget

function renderChooseTarget() {
  const c = state.combat;
  const skill = skills[c.uiSkill];
  // "any" — a skill that can land on either side, which the
  // botanist's plants are. Enemies listed first.
  const pool = skill.target === "any"
    ? c.enemies.filter((e) => e.hp > 0).concat(c.allies.filter((a) => a.hp > 0))
    : skill.target === "ally"
      ? c.allies.filter((a) => a.hp > 0)
      : c.enemies.filter((e) => e.hp > 0);

  let html = panel(skill.name, prose(skill.description), "star", "accent");

  const buttons = [];
  const handlers = {};
  const cards = pool.map((target) => {
    const key = target.npcId ? "ally:" + target.npcId : "enemy:" + target.index;
    handlers["target:" + key] = () => {
      if (c.uiItem) {
        issueItemOrder(state, c.uiActor, c.uiItem, key);
        c.uiItem = null;
        // FREE ITEM USE: if this character doesn't spend their
        // turn on an item, send them straight back to pick an
        // action rather than ending their turn on a herb.
        if (getFreeItemUses(state, c.uiActor) > 0) {
          c.uiStage = "chooseSkill";
          c.freeItemPending = c.uiActor;
          render();
          return;
        }
      } else {
        commitOrder(state, c.uiActor, c.uiSkill, key);
      }
      c.uiStage = "overview"; c.uiActor = null; c.uiSkill = null;
      saveToLocalStorage();
      render();
    };
    return `<div class="card available ${target.npcId ? "" : "hostile"}" data-action="target:${key}">
      <div class="card-head"><span class="card-title">${icon(target.npcId ? "person" : "warning")}${esc(target.name)}</span></div>
      <div class="card-body">${bar("Health", target.hp, target.health, "auto", "heart")}</div>
      ${(() => {
        const actor = c.allies.find((a) => a.npcId === c.uiActor);
        const est = !c.uiItem && skill && !target.npcId ? estimateDamage(state, actor, skill, target) : null;
        return est ? `<div class="card-foot">${tag(describeRange(est) + " damage, before elements and resistances", "accent", "sword")}</div>` : "";
      })()}
    </div>`;
  }).join("");

  html += panel("Choose a target", cards, "arrowRight");
  buttons.push(makeChoiceButton("Back", () => {
    c.uiStage = c.uiSkill === "strike" && !c.uiItem ? "overview" : "chooseSkill";
    if (c.uiStage === "overview") { c.uiActor = null; c.uiSkill = null; }
    render();
  }, "subtle"));
  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderCombatResult
// Shows how the fight actually went. Combat used to snap
// straight back to exploring, which meant the whole exchange
// flashed past unread.
function renderCombatResult() {
  const result = state.combatResult;
  const victory = result.outcome === "victory";
  const escaped = result.outcome === "escaped";
  const handlers = {};

  // Four different endings, four different screens (v116): a
  // retreat and a party wipe used to share "Driven back".
  const fled = result.outcome === "fled";
  const heading = victory ? "The field is yours"
    : escaped ? "It got away"
    : fled ? "You got out"
    : "The party fell";

  let html = panel(heading,
    prose(victory ? "Whatever was here, it isn't standing."
      : escaped ? "Gone before anyone could close the distance."
      : fled ? "You called the retreat and it held. The party is clear of the fight and still in the field, but whatever you ran from is still here. Cohesion dropped by 8."
      : "Nobody was left standing. You dragged everyone back to camp. The expedition is over, it is night, and everyone who went is down to nothing and needs rest. Cohesion dropped by 20."),
    victory ? "star" : escaped ? "eye" : "warning",
    victory ? "accent" : escaped ? "" : "danger");

  // ---------- WHAT YOU GAINED ----------
  // Its own panel, so you never have to read back through the
  // fight to find out what you're carrying home.
  const haul = result.haul || { items: {}, gold: 0 };
  const itemIds = Object.keys(haul.items);
  if (itemIds.length > 0 || haul.gold > 0) {
    let rows = "";
    itemIds.sort((a, b) => items[a].name.localeCompare(items[b].name)).forEach((id) => {
      rows += `<div class="loot-row">
        <span class="loot-name">${icon("pack")}${esc(items[id].name)}</span>
        <span class="loot-count">&times;${haul.items[id]}</span>
      </div>`;
    });
    if (haul.gold > 0) {
      rows += `<div class="loot-row">
        <span class="loot-name">${icon("coin")}Gold</span>
        <span class="loot-count">${haul.gold}</span>
      </div>`;
    }
    html += panel("Recovered", rows, "pack", "accent");
  } else if (victory) {
    html += panel("Recovered", prose("Nothing worth carrying."), "pack");
  }

  // ---------- PARTY ----------
  const partyRows = state.party.map((npcId) =>
    bar(npcs[npcId].firstName || npcs[npcId].name,
      getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")
  ).join("");
  if (partyRows) html += panel("The party", partyRows, "people");

  // ---------- LOG, COLLAPSED ----------
  // A finished fight's log is reference material, not the point
  // of the screen. Closed by default; one tap opens it.
  state.resultLogOpen = state.resultLogOpen || false;
  handlers["toggleLog"] = () => {
    state.resultLogOpen = !state.resultLogOpen;
    render();
  };
  html += `<div class="group-head ${state.resultLogOpen ? "open" : ""}" data-action="toggleLog">
    ${icon(state.resultLogOpen ? "arrowUp" : "arrowRight")}
    <span class="group-name">Battle log</span>
    <span class="group-count">${result.log.length} lines</span>
  </div>`;
  if (state.resultLogOpen) {
    html += `<div class="group-body">${logLines(result.log)}</div>`;
  }

  setSceneHtml(html, [makeChoiceButton("Continue", () => {
    state.combatResult = null;
    state.resultLogOpen = false;
    state.mode = state.run ? "dungeon" : "explore";
    saveToLocalStorage();
    render();
  }, "primary")], handlers);
}


// FUNCTION: describeSkillCost
// One phrasing for every skill, basics included.
function describeSkillCost(skill) {
  const costs = skill.costs || [];
  if (costs.length === 0) return "free";
  return costs.map((c) => `${c.amount} ${c.resource}`).join(" + ");
}

// FUNCTION: renderCombatLog
// The whole fight, on its own page. Kept out of the combat
// screen because a long fight's log otherwise pushes the actual
// decision below the fold.
function renderCombatLog() {
  const c = state.combat;
  setSceneHtml(
    panel("The Fight So Far", logLines(c.fullLog || c.log), "scroll", "accent"),
    [makeChoiceButton("Back to the fight", () => { state.mode = "combat"; render(); }, "primary")]
  );
}

// FUNCTION: renderEncounter
// The beat between exploring and fighting. Shows what you're
// facing and what it's made of, then gets out of the way.
function renderEncounter() {
  const intro = state.encounterIntro;
  const counts = {};
  intro.monsterIds.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });

  const cards = Object.keys(counts).map((id) => {
    const m = monsters[id];
    const el = m.element && m.element !== "none" ? elements[m.element] : null;
    const level = getIntelLevel(state, id);

    let chips = "";
    if (el) chips += tag(elements[m.element].name, "accent", el.icon);
    if (level >= 2) {
      chips += tag(`${m.health} health`, "", "heart");
      chips += tag(`${m.strength} strength`, "", "sword");
    } else if (level === 1) {
      chips += tag(m.health >= 24 ? "heavily built" : m.health >= 14 ? "solid" : "slight", "", "eye");
    } else {
      chips += tag("unknown", "danger", "lock");
    }

    return `<div class="encounter-unit">
      <div class="encounter-portrait" ${el ? `style="color:${el.colour}"` : ""}>${icon("warning")}</div>
      <div class="encounter-name">${esc(m.name)}${counts[id] > 1 ? ` &times;${counts[id]}` : ""}</div>
      <div class="encounter-chips">${chips}</div>
    </div>`;
  }).join("");

  const heading = intro.surprise ? "Something rare" : "Something moves";
  const line = intro.surprise
    ? "It hasn't seen you. Whatever this is, it doesn't stay long once it has."
    : intro.monsterIds.length > 2
      ? "More than you'd choose to meet at once, and no way round them."
      : "It has already noticed you.";

  setSceneHtml(
    `<div class="encounter-banner">${esc(heading)}</div>`
    + panel("", prose(line) + `<div class="encounter-row">${cards}</div>`,
        "warning", "danger"),
    [makeChoiceButton("Ready", () => {
      state.encounterIntro = null;
      state.mode = "combat";
      render();
    }, "danger")]
  );
}

// FUNCTION: renderPlayback
// Replays a resolved round one line at a time. Brisk — this
// happens every round, so it has to read as pace rather than
// as waiting. Tapping skips straight to the end.
function renderPlayback() {
  const pb = state.playback;
  const shown = pb.lines.slice(0, pb.index + 1);

  const finish = () => {
    state.playback = null;
    state.mode = pb.returnMode;
    state.justResolved = true;
    saveToLocalStorage();
    render();
  };

  // --- Finished: wait for the player ---
  // Auto-returning meant the last line of a round flashed past.
  // The playback holds until you choose to move on.
  if (pb.index >= pb.lines.length) {
    const lines = pb.lines.map((l) =>
      `<div class="log-line ${classifyLogLine(l)}">${esc(l.trim())}</div>`).join("");

    setSceneHtml(
      panel("The round", `<div class="playback done">${lines}</div>`, "sword", "accent"),
      [makeChoiceButton("Continue", finish, "primary")]
    );
    return;
  }

  // Advance on a timer; the sub-lines of a skill move faster
  // than the headline ones so a single action reads as one beat.
  const current = pb.lines[pb.index];
  const delay = current.startsWith("  ") ? 380 : 620;

  setTimeout(() => {
    if (!state.playback) return; // skipped
    state.playback.index += 1;
    render();
  }, delay);

  const lines = shown.map((l, i) =>
    `<div class="log-line ${classifyLogLine(l)} ${i === pb.index ? "current" : ""}">${esc(l.trim())}</div>`
  ).join("");

  setSceneHtml(
    panel("", `<div class="playback">${lines}</div>`, "sword", "accent"),
    [makeChoiceButton("Skip to the end", () => {
      state.playback.index = pb.lines.length;
      render();
    }, "subtle")]
  );
}


// FUNCTION: showConditionGuide
// The full reference for every condition, opened by tapping any
// of them. Shows all of them rather than just the one tapped —
// what a condition is FOR is the reaction it enables, and that
// only makes sense alongside the others.
function showConditionGuide(highlightId) {
  const rows = Object.keys(elementConditions).map((cid) => {
    const def = elementConditions[cid];
    const from = elements[def.from];
    const reactions = ELEMENT_REACTIONS.filter((r) => r.on === cid);

    return `<div class="guide-entry ${cid === highlightId ? "highlight" : ""}">
      <div class="guide-head">
        <span class="cond-chip ${cid}">${esc(def.name)}</span>
        <span class="guide-source">from ${esc(from.name)}, ${def.duration} rounds</span>
      </div>
      <div class="guide-desc">${esc(def.description)}</div>
      ${reactions.map((r) => `<div class="guide-reaction">
        ${icon(elements[r.when].icon)}<strong>${esc(elements[r.when].name)}</strong> causes
        <strong>${esc(r.name)}</strong> — ${esc(r.text)}
        ${r.chain ? '<span class="guide-chain">spreads to everything else carrying it</span>' : ""}
      </div>`).join("")}
    </div>`;
  }).join("");

  setSceneHtml(
    panel("Conditions", prose(
      "An elemental hit that triggers nothing leaves its own condition behind. Hitting a conditioned target with the right element sets off a reaction instead — and some of those spread to everything carrying the same condition."
    ) + rows, "flame", "accent"),
    [makeChoiceButton("Back to the fight", () => {
      state.mode = "combat";
      render();
    }, "primary")]
  );
}

// ===========================================================
// LINK UI — two screens, BUILD then CONFIRM
// ===========================================================
// Splitting them is what buys the vertical room to show
// everything at once on the first.
//
// Colour is the targeting language: each ally owns a colour that
// appears on their card, their skill card, and the reticle over
// their target. Which effect hits what reads at a glance.
// ===========================================================

// FUNCTION: renderLinkBuild
function renderLinkBuild() {
  const c = state.combat;
  const handlers = {};
  const chosen = c.linkChosen || [];
  let html = "";

  // ---- TURN STRIP: tap a participant to set the firing slot ----
  const order = getTurnOrder(state);
  const strip = order.map((entry, i) => {
    const id = entry.ref.npcId;
    const isIn = id && chosen.indexOf(id) !== -1;
    if (isIn) {
      handlers["fire:" + id] = () => { c.linkFiringOn = id; render(); };
    }
    const firing = c.linkFiringOn === id;
    return `<div class="queue-unit ${entry.side}${isIn ? " in-link" : ""}${firing ? " firing" : ""}"
      ${isIn ? `data-action="fire:${id}"` : ""}
      ${isIn ? `style="--own:${npcs[id].colour || "#888"}"` : ""}>
      <span class="queue-slot">${i + 1}</span>
      <div class="queue-portrait">${icon(entry.side === "ally" ? "person" : "warning")}</div>
      <div class="queue-name">${esc(entry.name.split(" ")[0])}</div>
      ${firing ? `<span class="firing-mark">${icon("star")}</span>` : ""}
    </div>`;
  }).join('<span class="queue-arrow">&#9656;</span>');

  html += `<div class="queue-wrap">
    <div class="queue-label">${icon("clock")}${chosen.length > 0
      ? "Fires now, on ${esc(npcs[c.awaiting] ? (npcs[c.awaiting].firstName || npcs[c.awaiting].name) : 'this')}'s turn"
      : "Turn order"}</div>
    <div class="combat-queue">${strip}</div>
  </div>`;

  // ---- ENEMIES with coloured reticles ----
  const reticles = {};
  chosen.forEach((id) => {
    const eff = linkEffects[npcs[id].classId];
    if (eff && eff.target === "enemy") {
      const key = (c.linkTargets || {})[id] || "enemy:0";
      (reticles[key] = reticles[key] || []).push(id);
    }
  });

  const enemyRow = c.enemies.filter((e) => e.hp > 0).map((e) => {
    const key = "enemy:" + e.index;
    const aiming = reticles[key] || [];
    return `<div class="link-target">
      <div class="lt-name">${esc(e.name)}</div>
      <div class="lt-hp"><div class="lt-hp-fill" style="width:${(e.hp / e.health) * 100}%"></div></div>
      <div class="lt-marks">${aiming.map((id) =>
        `<span class="reticle" style="background:${npcs[id].colour || "#888"}">${
          esc((npcs[id].firstName || npcs[id].name)[0])}</span>`).join("")}</div>
    </div>`;
  }).join("");
  html += panel("Against", `<div class="link-target-row">${enemyRow}</div>`, "warning", "danger");

  // ---- ALLIES: tap to add or remove ----
  const allyRow = c.allies.map((a) => {
    if (!a.npcId) return "";
    let check = canJoinLink(state, a.npcId, chosen.filter((x) => x !== a.npcId));
    // Per-turn: only people who haven't acted this pass can join,
    // and the person whose turn it is leads and can't be removed.
    if (check.ok && hasActedThisCycle(state, a.npcId)) check = { ok: false, reason: "Already acted this pass." };
    const isIn = chosen.indexOf(a.npcId) !== -1;
    const isLead = a.npcId === c.awaiting;
    const colour = npcs[a.npcId].colour || "#888";

    if ((check.ok || isIn) && !isLead) {
      handlers["pick:" + a.npcId] = () => {
        c.linkChosen = isIn
          ? chosen.filter((x) => x !== a.npcId)
          : chosen.concat([a.npcId]);
        // Firing slot must stay valid.
        if (c.linkFiringOn && c.linkChosen.indexOf(c.linkFiringOn) === -1) {
          c.linkFiringOn = c.linkChosen[0] || null;
        }
        if (!c.linkFiringOn) c.linkFiringOn = c.linkChosen[0] || null;
        render();
      };
    }
    return `<div class="link-ally ${isIn ? "in" : ""} ${check.ok || isIn ? "" : "blocked"}"
      ${(check.ok || isIn) ? `data-action="pick:${a.npcId}"` : ""}
      style="--own:${colour}">
      <div class="la-name">${esc(a.name.split(" ")[0])}</div>
      <div class="la-class">${esc(a.className)}</div>
      ${check.ok || isIn ? "" : `<div class="la-block">${esc(check.reason)}</div>`}
    </div>`;
  }).join("");
  html += panel("Who", `<div class="link-ally-row">${allyRow}</div>`, "people");

  // ---- SKILL SLOTS: always four, ghosted when empty ----
  // Fixed slots mean adding a participant FILLS one rather than
  // inserting one, so nothing below ever moves and the layout
  // cannot jump mid-interaction.
  let slots = "";
  for (let i = 0; i < 4; i++) {
    const id = chosen[i];
    if (!id) { slots += `<div class="link-slot ghost">&mdash;</div>`; continue; }

    const npc = npcs[id];
    const eff = linkEffects[npc.classId];
    const mod = linkModifiers[npc.linkModifier];

    if (i > 0) handlers["up:" + id] = () => {
      const a = c.linkChosen.slice();
      [a[i - 1], a[i]] = [a[i], a[i - 1]];
      c.linkChosen = a; render();
    };
    if (i < chosen.length - 1) handlers["down:" + id] = () => {
      const a = c.linkChosen.slice();
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
      c.linkChosen = a; render();
    };
    handlers["retarget:" + id] = () => { c.linkRetarget = id; render(); };

    const targetName = describeLinkTarget(state, id);
    slots += `<div class="link-slot" style="--own:${npc.colour || "#888"}">
      <div class="ls-top">
        <span class="ls-order">${i + 1}</span>
        <span class="ls-name">${esc(npc.firstName || npc.name)}</span>
        <span class="ls-effect">${esc(eff ? eff.name : "—")}</span>
      </div>
      <div class="ls-what">${esc(describeLinkPlainly(npc, eff, mod))}</div>
      <div class="ls-bottom">
        <span class="ls-target" data-action="retarget:${id}">${icon("arrowRight")}${esc(targetName)}</span>
        <span class="ls-arrows">
          ${i > 0 ? `<span data-action="up:${id}">&#9650;</span>` : `<span class="dim">&#9650;</span>`}
          ${i < chosen.length - 1 ? `<span data-action="down:${id}">&#9660;</span>` : `<span class="dim">&#9660;</span>`}
        </span>
      </div>
    </div>`;
  }
  html += panel("In what order", slots, "chain");

  const buttons = [];
  if (chosen.length >= 2) {
    buttons.push(makeChoiceButton("Review", () => {
      c.uiStage = "linkConfirm"; render();
    }, "opens"));
  }
  buttons.push(makeChoiceButton("Cancel", () => {
    c.uiStage = "overview"; c.linkChosen = []; c.linkFiringOn = null; render();
  }, "subtle"));

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: describeLinkTarget
function describeLinkTarget(state, npcId) {
  const eff = linkEffects[npcs[npcId].classId];
  if (!eff) return "—";
  if (eff.target === "allAllies") return "everyone";
  if (npcs[npcId].linkModifier === "spread") return "all of them";
  const key = (state.combat.linkTargets || {})[npcId];
  const t = key ? resolveTargetKey(state, key) : null;
  if (t) return t.name.split(" ")[0];
  return eff.target === "enemy" ? "nearest" : "most hurt";
}

// FUNCTION: renderLinkConfirm
// Everything screen one had no room for. Nobody commits blind.
function renderLinkConfirm() {
  const c = state.combat;
  const handlers = {};
  const ids = c.linkChosen || [];
  const p = getLinkPreview(state, ids);

  let html = "";

  // Cost, and what tier it drops you to.
  const after = p.cohesionAfter;
  html += panel("What it costs", `
    <div class="link-cost">
      <span class="lc-value ${p.affordable ? "" : "short"}">${p.cost}</span>
      <span class="lc-label">cohesion</span>
    </div>
    <div class="delta-row">
      <span class="delta-label">Cohesion</span>
      <span class="delta-from">${state.cohesion}</span>
      <span class="delta-arrow">&rArr;</span>
      <span class="delta-to">${Math.max(0, after)}</span>
      <span class="${after >= 40 ? "delta-gain" : "delta-loss"}">${describeCohesionTier(after)}</span>
    </div>`, "chain", "accent");

  // Strength, broken out so it is clear WHY it is strong or weak.
  html += panel("How strong", `
    <div class="delta-row"><span class="delta-label">Bond between them</span>
      <span class="delta-to">${p.bondMultiplier.toFixed(2)}&times;</span>
      <span class="${p.bondMultiplier >= 1 ? "delta-gain" : "delta-loss"}">${
        p.bondMultiplier >= 1.2 ? "close" : p.bondMultiplier >= 0.95 ? "workable" : "barely know each other"}</span></div>
    <div class="delta-row"><span class="delta-label">${ids.length} taking part</span>
      <span class="delta-to">${p.participantMultiplier.toFixed(2)}&times;</span>
      <span class="delta-gain">&nbsp;</span></div>
    ${p.entries.map((e) => `<div class="delta-row">
      <span class="delta-label"><span class="dot" style="background:${e.colour}"></span>${esc(e.name)} spent</span>
      <span class="delta-to">${e.energyMultiplier.toFixed(2)}&times;</span>
      <span class="delta-gain">&nbsp;</span></div>`).join("")}`, "star");

  // The sequence, in colour, in order.
  html += panel("What happens", p.entries.map((e, i) => `
    <div class="link-seq" style="--own:${e.colour}">
      <span class="lq-n">${i + 1}</span>
      <span class="lq-name">${esc(e.name)}</span>
      <span class="lq-what">${esc(e.effectName)} &middot; ${esc(e.modifierName)}</span>
      <span class="lq-mult">${e.total.toFixed(2)}&times;</span>
    </div>`).join(""), "arrowRight");

  const buttons = [];
  if (p.affordable) {
    buttons.push(makeChoiceButton("Commit", () => {
      declareLink(state, ids, c.awaiting || c.linkFiringOn || ids[0], c.linkTargets || {});
      c.uiStage = "overview";
      c.linkChosen = [];
      c.recent = []; advanceCombat(state);
      saveToLocalStorage();
      render();
    }, "opens"));
  }
  buttons.push(makeChoiceButton("Back", () => { c.uiStage = "link"; render(); }, "subtle"));

  setSceneHtml(html, buttons, handlers);
}

function describeCohesionTier(value) {
  if (value >= 75) return "united";
  if (value >= 40) return "steady";
  if (value >= 20) return "holding";
  return "frayed";
}


// ===========================================================
// GARDEN DISPLAY
// ===========================================================
// A plant is shown ON ITS HOST, like a condition, with the turns
// it has left — so you can see at a glance what is growing where
// and when it will go. Tapping explains what it does and what it
// will do when it withers.
function plantChipsFor(state, key, handlers) {
  if (!state.combat || !state.combat.plants) return "";
  const here = getPlantsOnHost(state, key);
  if (here.length === 0) return "";
  return `<div class="cond-strip">${here.map((p) => {
    const def = plants[p.plantId];
    handlers["plantinfo:" + p.uid] = () => explain(def.name,
      def.blurb + " " + p.turnsLeft + " turn" + (p.turnsLeft === 1 ? "" : "s") + " left."
      + (p.fertilized ? " Fertilized x" + p.fertilized + "." : "")
      + " Fire may burn it away before it withers.", "combat");
    return `<span class="cond-chip plant" data-action="plantinfo:${p.uid}">${icon("star")}${esc(def.name)} ${p.turnsLeft}</span>`;
  }).join("")}</div>`;
}

// FUNCTION: gardenLineFor
// On the botanist's own card: what she has growing, and where.
function gardenLineFor(state, ally) {
  const cls = classes[npcs[ally.npcId].classId];
  if (!cls || cls.id !== "botanist") return "";
  const mine = state.combat.plants ? getOwnerPlants(state, ally.npcId) : [];
  const plots = getPlots(state, ally.npcId);
  const germ = state.combat.germinated && state.combat.germinated[ally.npcId];
  if (mine.length === 0) {
    return `<div class="garden-line">${icon("star")}Nothing growing${germ ? " · a seed is ready" : ""} (${plots} plot${plots === 1 ? "" : "s"})</div>`;
  }
  return `<div class="garden-line">${icon("star")}${mine.map((p) => {
    const host = resolveTargetKey(state, p.hostKey);
    return esc(plants[p.plantId].name) + " on " + esc(host ? hostLabel(p.hostKey, host) : "?");
  }).join(", ")} (${mine.length}/${plots})${germ ? " · seed ready" : ""}</div>`;
}
