// ===========================================================
// SCREENS MENU
// ===========================================================
// Split out of game.js, which had grown past 2,900 lines and
// become genuinely hard to navigate. These are PRESENTATION
// only — they read state and render it; they don't own rules.
// ===========================================================

// FUNCTION: renderMenu
// Reached from the Menu button in the toolbar, from anywhere
// except mid-combat. `state.menuReturn` remembers where you
// were so closing it puts you back.
function renderMenu() {
  // Rows of two. Everything here is a SCREEN, never a place —
  // places are in the world. The header stays, so you can still
  // see the day and the gold while you are in here.
  const handlers = {};
  const goto = (mode, extra) => () => { if (extra) extra(); state.mode = mode; render(); };

  handlers["toParty"] = goto("partyscreen");
  handlers["toColony"] = goto("colony");
  handlers["toItems"] = goto("inventory");
  handlers["toJournal"] = goto("library", () => { state.returnTo = state.returnTo || {}; state.returnTo.library = "menu"; });
  handlers["toSave"] = goto("savemenu");
  handlers["toSettings"] = goto("settings");

  const tiles = [
    { label: "Party", meta: "people, gear, growth", icon: "people", action: "toParty" },
    { label: "Colony", meta: "debt, stores, work", icon: "home", action: "toColony" },
    { label: "Items", meta: "what you carry", icon: "pack", action: "toItems" },
    { label: "Journal", meta: "records, bestiary", icon: "scroll", action: "toJournal" },
    { label: "Save", meta: "export, import", icon: "check", action: "toSave" },
    { label: "Settings", meta: "tools", icon: "hammer", action: "toSettings" }
  ];

  let html = panel("", actionGrid(tiles), "home");
  if (typeof describeDebt === "function") {
    html += panel("The debt", prose(describeDebt(state)), "coin", "accent");
  }
  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderSettings
// Tools and data. The content editor and debug live here, out of
// the way of the player-facing menu.
function renderSettings() {
  const handlers = {};
  handlers["toEditor"] = () => { state.editorType = null; state.mode = "editor"; render(); };
  handlers["toDebug"] = () => { state.debugSection = null; state.mode = "debug"; render(); };
  const tiles = [
    { label: "Content editor", meta: "make your own", icon: "hammer", action: "toEditor" },
    { label: "Debug", meta: "testing tools", icon: "warning", action: "toDebug" }
  ];
  let html = panel("Wanderer's Log", kvGrid([
    ["Day", state.day + " · " + getSeason(state), "clock"],
    ["Where", state.run ? dungeons[state.run.dungeonId].name : locations[state.location].name, "home"],
    ["People", String(Object.keys(state.roster).filter((id) => state.roster[id]).length), "people"]
  ]), "home", "accent");
  html += panel("Tools", actionGrid(tiles), "scroll");
  setSceneHtml(html, [makeChoiceButton("Back", () => { state.mode = "menu"; render(); })], handlers);
}

function closeMenu() {
  state.mode = state.menuReturn || "explore";
  state.menuReturn = null;
  render();
}

// FUNCTION: renderSaveMenu
function renderSaveMenu() {
  setScene(
    "Your progress saves automatically. Export a file to keep a backup or move to another device.",
    [
      makeChoiceButton("Export save file", () => { exportSave(); }),
      makeChoiceButton("Import save file", () => { document.getElementById("file-input").click(); }),
      makeChoiceButton("Reset everything", () => {
        if (confirm("Erase your save and start over?")) {
          localStorage.removeItem(SAVE_KEY);
          location.reload();
        }
      }, "danger")
    ]
  );
}

// FUNCTION: renderDebug
// Dev-only shortcuts for testing everything above without
// grinding for it. Not gated behind anything — this is your
// own project's tooling, not player-facing content.
function renderDebug() {
  // Organised into sections rather than one long button list —
  // it had grown past the point where you could find anything.
  const handlers = {};
  const D = (label, fn) => ({ label: label, fn: fn });

  const SECTIONS = [
    { name: "Resources", icon: "coin", items: [
      D("+500 gold", () => addResource(state, "gold", 500)),
      D("+200 of every material", () => {
        ["wood", "stone", "iron", "food"].forEach((r) => addResource(state, r, 200));
      }),
      D("+5 of every craftable item", () => {
        Object.keys(items).forEach((id) => {
          if (items[id].type === "material") {
            for (let i = 0; i < 5; i++) state.inventory.push(id);
            markItemSeen(state, id);
          }
        });
      }),
      D("Reveal all recipes", () => {
        Object.keys(items).forEach((id) => markItemSeen(state, id));
      })
    ]},

    { name: "Time & colony", icon: "clock", items: [
      D("Skip to next morning", () => sleepUntilMorning(state)),
      D("Skip 7 days", () => { for (let i = 0; i < 7; i++) sleepUntilMorning(state); }),
      D("Max the town hall", () => { state.buildings.townHall = 3; }),
      D("Found every district", () => {
        Object.keys(districts).forEach((d) => { state.districts[d] = true; });
      }),
      D("Build everything to level 2", () => {
        Object.keys(buildings).forEach((b) => { state.buildings[b] = 2; });
      })
    ]},

    { name: "People", icon: "people", items: [
      D("Recruit everyone", () => {
        Object.keys(npcs).forEach((id) => { if (npcs[id].classId) recruitToRoster(state, id); });
      }),
      D("+3 skill points to all", () => {
        Object.keys(npcs).forEach((id) => { if (npcs[id].classId) awardSkillPoint(state, id, 3); });
      }),
      D("+3 player skill points", () => { state.playerPoints += 3; }),
      D("+10 regard with everyone", () => {
        Object.keys(state.roster).forEach((id) => {
          if (state.roster[id]) adjustRelationship(state, id, 10, "conversation");
        });
      }),
      D("+20 bonds across the party", () => adjustPartyBonds(state, 20)),
      D("Heal everyone fully", () => {
        Object.keys(npcs).forEach((id) => {
          if (npcs[id].classId) setNpcHp(state, id, getMaxHp(state, id));
        });
      }),
      D("Clear all illness", () => {
        Object.keys(state.npcStatus || {}).forEach((id) => clearNpcStatus(state, id));
      })
    ]},

    { name: "Unlocks", icon: "lock", items: [
      D("Write every tome", () => {
        Object.keys(milestones).forEach((m) => codify(state, m, "tomBlacksmith"));
      }),
      D("Unlock every class", () => {
        Object.keys(classes).forEach((c2) => unlockClass(state, c2));
      }),
      D("Set every story flag", () => {
        ["foundRuinMetal"].forEach((f) => { state.flags[f] = true; });
      }),
      D("Reveal all monster intel", () => {
        Object.keys(monsters).forEach((m) => { state.monsterKills[m] = 40; });
      })
    ]},

    { name: "Combat", icon: "sword", items: [
      D("Fight here", () => {
        const ids = state.run
          ? buildEncounter(state, state.run.dungeonId, state.run.room)
          : ["direWolf"];
        startCombat(ids, state);
      }),
      D("Fight a rare", () => startCombat(["gildedStag"], state)),
      D("Fight a big pack", () =>
        startCombat(["direWolf", "scrubHound", "goblin", "boneSentry"], state)),
      D("Max cohesion", () => { state.cohesion = 100; state.expeditionCohesionCeiling = 100; })
    ]}
  ];

  // NOTE: must test for undefined, not falsiness — section index
  // 0 is a valid section, and `|| null` silently made the first
  // one unopenable.
  if (state.debugSection === undefined) state.debugSection = null;

  // --- Section list ---
  if (state.debugSection === null) {
    const cards = SECTIONS.map((s, i) => {
      handlers["sec:" + i] = () => { state.debugSection = i; render(); };
      return `<div class="card available" data-action="sec:${i}">
        <div class="card-head">
          <span class="card-title">${icon(s.icon)}${esc(s.name)}</span>
          <span class="card-meta">${s.items.length}</span>
        </div>
      </div>`;
    }).join("");

    setSceneHtml(
      panel("Debug", kvGrid([
        ["Day", state.day + " " + state.timeOfDay, "clock"],
        ["Gold", String(state.resources.gold), "coin"],
        ["Cohesion", String(state.cohesion), "chain"],
        ["Where", state.run ? dungeons[state.run.dungeonId].name : state.location, "home"],
        ["Party", String(state.party.length), "people"]
      ]), "warning", "danger") + panel("Sections", cards, "scroll"),
      [],
      handlers);
    return;
  }

  // --- One section's actions ---
  const section = SECTIONS[state.debugSection];
  const buttons = section.items.map((item) =>
    makeChoiceButton(item.label, () => {
      item.fn();
      saveToLocalStorage();
      render();
    }));
  buttons.push();

  setSceneHtml(panel(section.name, prose("Changes apply immediately."), section.icon, "danger"),
    buttons, handlers);
}

// FUNCTION: renderInfoPopup
// Shown when an info icon is tapped. `state.infoPopup` holds
// { title, text, returnMode }.
function renderInfoPopup() {
  const info = state.infoPopup;
  setSceneHtml(
    panel(info.title, prose(info.text), "eye", "accent"),
    []
  );
}

// FUNCTION: renderSleep
// The night, shown rather than silently applied. Two stages:
// a confirmation of what you're about to do, then a report of
// what happened — HP recovered per person, plus anything the
// day's hooks want to tell you (illness, finished work, output).
function renderSleep() {
  // --- Stage two: the morning after ---
  if (state.sleepResult) {
    const result = state.sleepResult;

    let html = panel(result.good ? "A Good Night" : "Morning",
      prose(result.reason), result.good ? "sun" : "moon",
      result.good ? "accent" : "");

    // Per-person recovery, only for people who actually changed.
    const recovered = result.recovery.filter((r) => r.gained > 0);
    if (recovered.length > 0) {
      html += panel("Recovered", recovered.map((r) =>
        `<div class="bar-row">
          <div class="bar-label">${icon("heart")}<span>${esc(r.name)}</span></div>
          <div class="bar-track"><div class="bar-fill ok" style="width:${(r.after / r.max) * 100}%"></div></div>
          <div class="bar-value">${r.after}<span class="bar-max">/${r.max}</span></div>
        </div>
        <div class="sleep-gain">+${r.gained}</div>`
      ).join(""), "heart");
    }

    // Everything the overnight hooks reported.
    if (result.events.length > 0) {
      html += panel("Overnight", result.events.map((e) =>
        `<div class="log-line ${e.kind === "bad" ? "down" : e.kind === "good" ? "heal" : "note"}">${esc(e.text)}</div>`
      ).join(""), "scroll");
    }

    html += panel("", statRow("clock", "Now", `${getSeason(state)} ${getDayOfSeason(state)}, morning`), "sun");

    setSceneHtml(html, [makeChoiceButton("Get up", () => {
      state.sleepResult = null;
      state.mode = "explore";
      saveToLocalStorage();
      render();
    }, "primary")]);
    return;
  }

  // --- Stage one: confirm ---
  const sleepers = Object.keys(npcs).filter((id) => npcs[id].classId);
  const hurt = sleepers.filter((id) => getNpcHp(state, id) < getMaxHp(state, id));

  let html = panel("Turn In", prose(
    "The fires burn down. Whatever is unfinished will still be unfinished tomorrow."
  ), "moon", "accent");

  if (hurt.length > 0) {
    html += panel("Still Hurt", hurt.map((id) =>
      bar(npcs[id].firstName || npcs[id].name, getNpcHp(state, id), getMaxHp(state, id), "auto", "heart")
    ).join(""), "heart");
  }

  setSceneHtml(html, [
    makeChoiceButton("Sleep until morning", () => {
      const quality = rollSleepQuality(state);

      // Snapshot HP before, so the report can show the change.
      const before = {};
      sleepers.forEach((id) => { before[id] = getNpcHp(state, id); });

      healAllNpcs(state, quality.amount);
      clearDayReport(state);
      sleepUntilMorning(state);

      state.sleepResult = {
        good: quality.good,
        reason: quality.reason,
        recovery: sleepers.map((id) => ({
          name: npcs[id].firstName || npcs[id].name,
          gained: getNpcHp(state, id) - before[id],
          after: getNpcHp(state, id),
          max: getMaxHp(state, id)
        })),
        events: state.dayReport.slice()
      };
      saveToLocalStorage();
      render();
    }, "primary"),
    makeChoiceButton("Not yet", () => { state.mode = "explore"; render(); })
  ]);
}


// FUNCTION: renderGather
// Town work sites. Small, fixed yields for a full time period —
// enough to give an early player something to do while people
// heal, never enough to compete with an expedition.
function renderGather(resource) {
  const label = resource === "stone" ? "cutting stone" : "felling timber";
  const site = resource === "stone" ? "quarry" : "woodlot";

  // Yield now comes from the SITE's development, not a flat
  // number — hand-gathering at an undeveloped face is meagre,
  // and a real quarry rewards the hours properly.
  const siteId = resource === "stone" ? "quarrySite" : "woodlotSite";
  const siteYield = getBuildingEffect(state, siteId, "gatherYield");
  if (siteYield <= 0) {
    setSceneHtml(
      panel("Nothing Worked Yet", prose(
        `There's ${resource} in the ground here, but no cutting, no tools left out, no path in. Someone would have to develop the site before a few hours' work would return anything worth carrying.`
      ), "lock", "danger"),
      []
    );
    return;
  }
  // Gatherer's Eye on anyone in the colony helps — someone with
  // the right boots knows where to look.
  const eye = Object.keys(npcs).reduce((best, npcId) =>
    Math.max(best, getArmourEffect(state, npcId, "gatherBonus")), 0);
  const amount = siteYield + eye + Math.floor(Math.random() * 3);
  const cap = getResourceCap(state, resource);
  const room = cap === null ? amount : Math.max(0, cap - state.resources[resource]);

  if (room === 0) {
    setSceneHtml(
      panel("Nowhere to put it", prose(
        `The ${site} has plenty left in it, but there's nowhere to store more ${resource}. Better storage would fix that.`
      ), "warning", "danger"),
      []
    );
    return;
  }

  setSceneHtml(
    panel("A Few Hours' Work", prose(
      `Nobody's idea of a good time, but the colony needs ${resource} and the ${site} has it.`
    ) + statRow("clock", "Takes", "part of a day"), "hammer", "accent"),
    [
      // The work itself is now a skill check — see
      // systems/minigames.js. Yield still comes from the site's
      // development; how well you work decides the multiplier.
      makeChoiceButton(`Spend the hours ${label}`, () => {
        startMinigame(state, resource === "stone" ? "quarry" : "woodlot",
          Math.min(amount, room), "explore");
        state.lastStrike = null;
        state.mode = "minigame";
        render();
      }, "primary"),
      makeChoiceButton(`Just put in the time`, () => {
        // Skipping the check is always allowed, at the poorest
        // rate. Nobody should be forced through a minigame they
        // don't enjoy to play the rest of the game.
        const gained = Math.max(1, Math.round(Math.min(amount, room) * 0.6));
        addResource(state, resource, gained);
        advanceTime(state, 1);

        setSceneHtml(
          panel("Done", prose(`You haul back ${gained} ${resource}. Your back will remember it tomorrow.`)
            + statRow(resource === "stone" ? "hammer" : "hammer", resource, `${state.resources[resource]}/${cap}`),
            "check", "accent"),
          []
        );
      }, "primary")
    ]
  );
}


// FUNCTION: renderPacking
// Choosing what the party carries into the field. The cap is the
// whole decision — everything packed is something left behind.
function renderPacking() {
  const handlers = {};
  const cap = getBackpackCapacity(state);

  const packedRows = state.backpack.map((itemId, idx) => {
    handlers["unpack:" + idx] = () => { unpackItem(state, idx); saveToLocalStorage(); render(); };
    return `<div class="pick-row on" data-action="unpack:${idx}">
      <div class="pick-main">
        <span class="pick-name">${esc(items[itemId].name)}</span>
        <span class="pick-desc">${items[itemId].heal ? "Restores " + items[itemId].heal + " health" : "Field use"}</span>
      </div>
      <span class="pick-tag">remove</span>
    </div>`;
  }).join("");

  // Only consumables are packable — armour and materials do
  // nothing mid-fight.
  const counts = {};
  state.inventory.forEach((id) => {
    if (items[id] && (items[id].type === "consumable" || items[id].heal > 0)) {
      counts[id] = (counts[id] || 0) + 1;
    }
  });

  const availRows = Object.keys(counts).sort((a, b) =>
    items[a].name.localeCompare(items[b].name)
  ).map((itemId) => {
    const full = state.backpack.length >= cap;
    if (!full) {
      handlers["pack:" + itemId] = () => { packItem(state, itemId); saveToLocalStorage(); render(); };
    }
    return `<div class="pick-row ${full ? "" : ""}" ${full ? "" : `data-action="pack:${itemId}"`}>
      <div class="pick-main">
        <span class="pick-name">${esc(items[itemId].name)} &times;${counts[itemId]}</span>
        <span class="pick-desc">${items[itemId].heal ? "Restores " + items[itemId].heal + " health" : "Field use"}</span>
      </div>
      ${full ? '<span class="pick-tag">pack full</span>' : icon("arrowUp")}
    </div>`;
  }).join("");

  setSceneHtml(
    panel(`Packed (${state.backpack.length}/${cap})`,
      packedRows || prose("Nothing packed. Anyone who gets hurt out there stays hurt."), "pack", "accent") +
    panel("In stores", availRows || prose("No consumables in stores. The alchemist could change that."), "home"),
    [makeChoiceButton("Done", () => { state.mode = "muster"; render(); }, "primary")],
    handlers
  );
}


// FUNCTION: renderMorningReport
// Shown on waking, however the night was spent — sleeping
// deliberately or simply running out of day. Previously only the
// Rest action reported anything, so a night that passed while
// you were doing something else vanished silently.
function renderMorningReport() {
  const night = state.lastNight || { recovery: [], events: [] };

  let html = panel(night.good ? "A good night" : "Morning",
    prose(night.reason || "The day begins."),
    night.good ? "sun" : "moon", night.good ? "accent" : "");

  if (night.recovery.length > 0) {
    html += panel("Recovered", night.recovery.map((r) =>
      `<div class="bar-row">
        <div class="bar-label">${icon("heart")}<span>${esc(r.name)}</span></div>
        <div class="bar-track"><div class="bar-fill ok" style="width:${(r.after / r.max) * 100}%"></div></div>
        <div class="bar-value">+${r.gained}</div>
      </div>`).join(""), "heart");
  }

  if (night.events.length > 0) {
    html += panel("Overnight", night.events.map((e) =>
      `<div class="log-line ${e.kind === "bad" ? "down" : e.kind === "good" ? "heal" : "note"}">${esc(e.text)}</div>`
    ).join(""), "scroll");
  } else {
    html += panel("Overnight", prose("Nothing worth reporting."), "scroll");
  }

  html += panel("", statRow("clock", "Now",
    `Day ${state.day} · ${getSeason(state)}, morning`), "sun");

  setSceneHtml(html, [makeChoiceButton("Get up", () => {
    state.showMorningReport = false;
    state.lastNight = null;
    state.mode = "explore";
    saveToLocalStorage();
    render();
  }, "primary")]);
}

// FUNCTION: renderMinigame
// The skill check itself. The marker is driven entirely by CSS,
// so this screen renders once per attempt rather than per frame.
function renderMinigame() {
  const mg = state.minigame;
  const type = MINIGAME_TYPES[mg.type];
  const t = mg.target;
  const handlers = {};

  // --- Finished ---
  if (mg.round >= mg.rounds) {
    const result = getMinigameYield(state);
    // Rolled ONCE when the run finishes, not on every redraw of
    // this screen — otherwise tapping around here would keep
    // re-rolling rare finds.
    if (!mg.rareRolled) {
      mg.rareFinds = rollRareFinds(state, mg.type);
      mg.rareRolled = true;
    }
    const rows = mg.results.map((r, i) =>
      statRow(r.quality === 1 ? "star" : r.quality > 0.5 ? "check" : "warning",
        `${type.verb} ${i + 1}`,
        r.quality === 1 ? "clean" : r.quality > 0.5 ? "good" : "poor",
        r.quality === 1 ? "positive" : r.quality > 0.5 ? "" : "danger")
    ).join("");

    setSceneHtml(
      panel(type.name, prose(describeMinigameRun(state)) + rows
        + statRow("pack", "Brought back", `${result.amount} ${humanize(type.resource).toLowerCase()}`, "positive")
        + (mg.rareFinds || []).map((id) =>
            statRow("star", "Also found", items[id] ? items[id].name : humanize(id), "accent")).join(""),
        "hammer", "accent"),
      [makeChoiceButton("Done", () => {
        addResource(state, type.resource, result.amount);
        const returnTo = mg.onDoneKey || "explore";
        state.minigame = null;
        state.mode = returnTo;
        advanceTime(state, 1);
        saveToLocalStorage();
        render();
      }, "primary")]
    );
    return;
  }

  // --- An attempt ---
  handlers["strike"] = () => {
    const hit = strikeMinigame(state);
    state.lastStrike = hit;
    render();
  };

  const last = state.lastStrike;
  const feedback = last
    ? `<div class="strike-feedback ${last.quality === 1 ? "perfect" : last.quality > 0.5 ? "good" : "poor"}">
        ${esc(last.quality === 1 ? type.perfectText : last.quality > 0.5 ? type.hitText : type.missText)}
      </div>`
    : "";

  setSceneHtml(
    panel(type.name,
      prose(type.instruction)
      + `<div class="mg-track">
          <div class="mg-band" style="left:${t.from}%; width:${t.to - t.from}%"></div>
          <div class="mg-perfect" style="left:${t.perfectFrom}%; width:${t.perfectTo - t.perfectFrom}%"></div>
          <div class="mg-marker" style="animation-duration:${type.sweepMs}ms"></div>
        </div>`
      + `<div class="mg-progress">${type.verb} ${mg.round + 1} of ${mg.rounds}</div>`
      + feedback,
      "hammer", "accent"),
    [makeChoiceButton(type.verb, handlers["strike"], "primary")],
    handlers
  );
}
