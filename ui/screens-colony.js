// ===========================================================
// SCREENS COLONY
// ===========================================================
// Split out of game.js, which had grown past 2,900 lines and
// become genuinely hard to navigate. These are PRESENTATION
// only — they read state and render it; they don't own rules.
// ===========================================================

// FUNCTION: renderTownHall
// Draws the "manage the town's buildings" screen. Unlike
// dialogue (a fixed tree written by hand in npcs.js), this
// screen is BUILT FROM A LOOP over data/buildings.js — so
// adding a 4th, 5th, 10th building never requires touching
// this function at all.
function renderTownHall() {
  if (state.projectPreview) { renderProjectPreview(); return; }

  const buttons = [];
  const handlers = {};
  let html = "";

  Object.keys(districts).forEach((districtId) => {
    if (!isDistrictUnlocked(state, districtId)) return;

    const cards = getDistrictBuildings(districtId)
      .filter((buildingId) => isBuildingVisible(state, buildingId))
      .map((buildingId) => {
      const info = buildings[buildingId];
      const level = getBuildingLevel(state, buildingId);
      const maxLevel = info.costs.length;
      const active = describeProject(state, buildingId);

      let body = `<div>${esc(info.descriptions[level])}</div>`;
      let chips = "";

      if (active) {
        body += bar("Progress", active.daysWorked, active.daysRequired, "", "hammer");
        chips += tag(`Building ${active.label}`, "accent", "hammer");
        active.workers.forEach((w) => chips += tag(npcs[w].name.split(" ")[0], "", "person"));
        active.workers.filter((w) => isSick(state, w)).forEach((w) =>
          chips += tag(`Paused: ${npcs[w].firstName || npcs[w].name} is ill`, "danger", "warning"));
      } else if (level < maxLevel) {
        // Only what it WILL BE and how long. Costs belong in the
        // preview — a list of every price is noise when you're
        // deciding what to look at, not what to buy.
        chips += tag(`Next: ${info.levelNames[level + 1]}`, "upgrade", "arrowUp");
        chips += tag(`${info.buildDays[level]} days`, "time", "clock");

        (info.requiredJobs || []).forEach((j) =>
          chips += tag(classes[j] ? classes[j].name : j, "worker", "person"));

        // If nobody eligible is currently free, say WHY plainly —
        // never "not recruited," since living in the colony (not
        // your travel roster) is what makes someone eligible at all.
        if (getEligibleWorkers(state, buildingId).length === 0) {
          chips += tag("Everyone qualified is occupied", "danger", "lock");
        }

        handlers["proj:" + buildingId] = () => {
          state.projectPreview = { buildingId: buildingId, kind: "level" };
          render();
        };
      } else {
        chips += tag("Fully developed", "positive", "check");
      }

      // Sub-upgrades are NOT listed here. Showing every locked
      // one made this list long and mostly unactionable; they now
      // appear inside the building's own preview screen, where
      // there's room to explain them and where you've already
      // signalled interest by tapping in.
      if (info.subUpgrades && !active) {
        const owned = Object.keys(info.subUpgrades)
          .filter((subId) => hasSubUpgrade(state, buildingId, subId)).length;
        const ready = Object.keys(info.subUpgrades).filter((subId) =>
          !hasSubUpgrade(state, buildingId, subId)
          && level >= info.subUpgrades[subId].requiresLevel).length;

        if (owned > 0) chips += tag(`${owned} fitted`, "positive", "check");
        if (ready > 0) chips += tag(`${ready} available`, "upgrade", "hammer");
      }

      const actionAttr = handlers["proj:" + buildingId] ? ` data-action="proj:${buildingId}"` : "";
      return `<div class="card ${level > 0 ? "learned" : ""}"${actionAttr}>
        <div class="card-head">
          <span class="card-title">${icon("home")}${esc(getBuildingName(state, buildingId))}</span>
          ${active ? '<span class="card-meta">under construction</span>' : ""}
        </div>
        <div class="card-body">${body}</div>
        <div class="card-foot">${chips}</div>
      </div>`;
    }).join("");

    // Say that more exists, without listing what.
    const hidden = getDistrictBuildings(districtId)
      .filter((b) => !isBuildingVisible(state, b)).length;
    const footer = hidden > 0
      ? `<div class="card-body">${icon("lock")}${hidden} more would be possible with a better town hall.</div>`
      : "";
    html += panel(districts[districtId].name, cards + footer, "home");
  });

  // --- Expansion: now a TAPPABLE card, same as everything else,
  // opening the same preview/confirm flow instead of a button
  // that lives below a scroll. ---
  // Expansion is the command tent's job. Until it's been raised
  // at least once, the colony has nobody organising anything on
  // that scale — which makes upgrading it the obvious first move
  // rather than one option among many.
  const canExpand = getBuildingLevel(state, "townHall") >= 1;

  const expansionCards = !canExpand ? "" :
    Object.keys(districts).filter((id) => !isDistrictUnlocked(state, id)).map((districtId) => {
    const d = districts[districtId];
    handlers["found:" + districtId] = () => {
      state.projectPreview = { districtId: districtId, kind: "district" };
      render();
    };
    return `<div class="card available" data-action="found:${districtId}">
      <div class="card-head"><span class="card-title">${icon("home")}${esc(d.name)}</span></div>
      <div class="card-body">Ground could be cleared for this.</div>
      <div class="card-foot">${tag(d.foundingCost + " gold", "accent", "coin")}</div>
    </div>`;
  }).join("");
  if (expansionCards) {
    html += panel("Expansion", expansionCards, "arrowRight");
  } else if (!canExpand) {
    html += panel("Expansion", prose(
      "Nobody is planning that far ahead. Raise the command tent into something with a roof and a table, and the question of where to put a second district becomes worth asking."
    ), "lock");
  }

  // --- Tutorial: full text once, then a small "?" from then on ---
  if (!hasSeenTutorial(state, "townHall")) {
    markTutorialSeen(state, "townHall");
    html += panel("How this works",
      prose("Tap any project to see what it costs, who has to work on it, and how long it will take. Crews only make progress on days they're in the colony — take them on an expedition and the work stalls."),
      "eye");
  }

  buttons.push();
  // Hiring lives here — deciding who joins is command-tent work.
  if (getBuildingLevel(state, "townHall") >= 1) {
    handlers["hiring"] = () => { state.mode = "hiring"; render(); };
    const pending = getPendingArrivals(state).length;
    const known = getKnownCandidates(state).length;
    html = `<div class="card available" data-action="hiring">
      <div class="card-head">
        <span class="card-title">${icon("people")}Send word to the mainland</span>
        <span class="card-meta">${pending > 0 ? pending + " crossing" : known > 0 ? known + " known" : "nobody yet"}</span>
      </div>
      <div class="card-body">Passage can be arranged for anyone whose name has reached you.</div>
    </div>` + html;
  }

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderProjectPreview
// The confirmation panel: everything the commitment involves,
// with a way back out. This is what a tapped project opens.
function renderProjectPreview() {
  const preview = state.projectPreview;

  // Founding a district is a different shape of commitment (no
  // crew, no days — just gold), so it gets its own short branch
  // rather than being forced through the building fields below.
  if (preview.kind === "district") {
    const d = districts[preview.districtId];
    const affordable = canAfford(state, "gold", d.foundingCost);
    const body = prose("Clears the ground and opens this wing of the colony for its own buildings.")
      + statRow("coin", "Cost", d.foundingCost + " gold")
      + (affordable ? "" : `<div class="card-body">${icon("warning", "danger")}Not enough gold yet.</div>`);

    const buttons = [];
    if (affordable) {
      buttons.push(makeChoiceButton(`Found ${d.name} (${d.foundingCost}g)`, () => {
        foundDistrict(state, preview.districtId);
        state.projectPreview = null;
        saveToLocalStorage(); render();
      }, "primary"));
    }
    buttons.push(makeChoiceButton("Back", () => { state.projectPreview = null; render(); }, "subtle"));
    setSceneHtml(panel(d.name, body, "home", affordable ? "accent" : "danger"), buttons);
    return;
  }

  const info = buildings[preview.buildingId];
  const level = getBuildingLevel(state, preview.buildingId);
  const isLevel = preview.kind === "level";

  const label = isLevel ? info.levelNames[level + 1] : info.subUpgrades[preview.subId].name;
  const cost = isLevel ? info.costs[level] : info.subUpgrades[preview.subId].cost;
  const days = isLevel ? info.buildDays[level] : info.subUpgrades[preview.subId].days;
  const check = canStartProject(state, preview.buildingId, preview.kind, preview.subId);

  const crew = getEligibleWorkers(state, preview.buildingId);
  const jobNames = (info.requiredJobs || []).map((j) => classes[j] ? classes[j].name : j);

  let body = prose(isLevel
    ? info.descriptions[level + 1]
    : info.subUpgrades[preview.subId].description);

  if (cost > 0) body += statRow("coin", "Cost", cost + " gold");
  const resCosts = getProjectResourceCosts(state, preview.buildingId, preview.kind, preview.subId);
  Object.keys(resCosts).forEach((r) => {
    const have = state.resources[r] || 0;
    body += statRow("hammer", humanize(r), have + "/" + resCosts[r],
      have >= resCosts[r] ? "positive" : "danger");
  });

  // Monster parts, when this upgrade calls for them.
  const mats = getProjectMaterials(state, preview.buildingId, preview.kind, preview.subId);
  Object.keys(mats).forEach((m) => {
    const have = countItem(state, m);
    body += statRow("pack", items[m].name, `${have}/${mats[m]}`, have >= mats[m] ? "positive" : "danger");
  });

  body += statRow("clock", "Time", days + " days of work");
  body += statRow("person", "Crew needed", jobNames.join(" or "));
  // ONE worker. Tap the row to choose another when more than one
  // person could do it.
  if (!preview.workerId || crew.indexOf(preview.workerId) === -1) preview.workerId = crew[0] || null;
  const chosen = preview.workerId;
  body += statRow(crew.length ? "check" : "lock", "Worker",
    chosen ? npcs[chosen].name + (crew.length > 1 ? " · tap to change" : "") : "nobody free",
    crew.length ? "positive" : "danger", crew.length > 1 ? "pickWorker" : null);
  if (chosen) {
    body += statRow("person", "Occupies", `${npcs[chosen].firstName || npcs[chosen].name} until Day ${state.day + days} — no expeditions`);
    const blocks = isLevel
      ? !(Array.isArray(info.blocksUse) ? info.blocksUse[level] === false : info.blocksUse === false)
      : info.subUpgrades[preview.subId].blocksUse !== false;
    body += statRow(blocks ? "lock" : "check", "While it runs", blocks ? `${info.name} can't be used` : `${info.name} stays usable`);
    body += statRow("warning", "If cancelled", "nothing comes back");
  }

  // What this unlocks in turn.
  const effects = isLevel ? (info.effects[level + 1] || {}) : info.subUpgrades[preview.subId].effect;
  let chips = Object.keys(effects).filter((k) => effects[k] !== 0)
    .map((k) => tag(`${humanize(k)} +${effects[k]}`, "positive", "arrowUp")).join("");

  if (isLevel && info.subUpgrades) {
    Object.keys(info.subUpgrades).forEach((subId) => {
      if (info.subUpgrades[subId].requiresLevel === level + 1) {
        chips += tag("Unlocks " + info.subUpgrades[subId].name, "accent", "hammer");
      }
    });
  }
  if (chips) body += `<div class="card-foot">${chips}</div>`;
  if (!check.ok) body += `<div class="card-body">${icon("warning", "danger")}${esc(check.reason)}</div>`;

  const buttons = [];
  if (check.ok) {
    buttons.push(makeChoiceButton(`Begin work (${cost}g, ${days} days)`, () => {
      startProject(state, preview.buildingId, preview.kind, preview.subId, preview.workerId);
      state.projectPreview = null;
      saveToLocalStorage(); render();
    }, "primary"));
  }
  buttons.push(makeChoiceButton("Back", () => { state.projectPreview = null; render(); }, "subtle"));

  let html = panel(label, body, "hammer", check.ok ? "accent" : "danger");
  const handlers = {};
  if (crew.length > 1) {
    handlers["pickWorker"] = () => {
      const i = crew.indexOf(preview.workerId);
      preview.workerId = crew[(i + 1) % crew.length];
      render();
    };
  }

  // ---------- SUB-UPGRADES ----------
  // Shown HERE rather than in the projects list. Anything whose
  // level prerequisite is already met appears, even if you can't
  // currently afford it — knowing what this building could
  // become is the reason to invest in it, and hiding that until
  // you happen to have the gold made the choice invisible.
  if (isLevel && info.subUpgrades) {
    const currentLevel = getBuildingLevel(state, preview.buildingId);

    const rows = Object.keys(info.subUpgrades).filter((subId) =>
      currentLevel >= info.subUpgrades[subId].requiresLevel
    ).map((subId) => {
      const sub = info.subUpgrades[subId];
      const fitted = hasSubUpgrade(state, preview.buildingId, subId);
      const subCheck = fitted
        ? { ok: false, reason: "Already fitted." }
        : canStartProject(state, preview.buildingId, "sub", subId);

      let subChips = "";
      if (fitted) {
        subChips += tag("fitted", "positive", "check");
      } else {
        subChips += tag(`${sub.cost}g`, "cost", "coin");
        subChips += tag(`${sub.days} days`, "time", "clock");
        const subMats = getProjectMaterials(state, preview.buildingId, "sub", subId);
        Object.keys(subMats).forEach((m) => {
          const have = countItem(state, m);
          subChips += tag(`${items[m].name} ${have}/${subMats[m]}`,
            have >= subMats[m] ? "positive" : "material", "pack");
        });
        if (!subCheck.ok) subChips += tag(subCheck.reason, "danger", "lock");
      }

      if (subCheck.ok) {
        handlers["startSub:" + subId] = () => {
          startProject(state, preview.buildingId, "sub", subId, preview.workerId);
          state.projectPreview = null;
          saveToLocalStorage(); render();
        };
      }

      return `<div class="card ${fitted ? "learned" : subCheck.ok ? "available" : "locked"}"${
        subCheck.ok ? ` data-action="startSub:${subId}"` : ""}>
        <div class="card-head">
          <span class="card-title">${icon("hammer")}${esc(sub.name)}</span>
          ${subCheck.ok ? '<span class="card-meta">tap to begin</span>' : ""}
        </div>
        <div class="card-body">${esc(sub.description)}</div>
        <div class="card-foot">${subChips}</div>
      </div>`;
    }).join("");

    if (rows) html += panel("Fittings", rows, "hammer");
  }

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderOrdinances
function renderOrdinances() {
  const handlers = {};
  let html = "";

  Object.keys(ordinances).forEach((categoryId) => {
    const category = ordinances[categoryId];
    const current = getOrdinanceOption(state, categoryId);

    const optionCards = Object.keys(category.options).filter((optId) => {
      const o = category.options[optId];
      return !o.requiresFlag || state.flags[o.requiresFlag] === true;
    }).map((optId) => {
      const opt = category.options[optId];
      const active = optId === state.ordinances[categoryId];

      // Precise figures only once someone has written The
      // Standing Accounts. Before that the Secretary can tell you
      // the SHAPE of a policy but not its numbers — she's keeping
      // impressions, not books.
      const precise = libraryHas(state, "colonyRecords");
      let chips = "";
      if (opt.foodPerPerson !== undefined) {
        chips += precise
          ? tag(`${opt.foodPerPerson} food/person/day`, "", "flame")
          : tag(opt.foodPerPerson >= 3 ? "costly to feed" : opt.foodPerPerson <= 1 ? "cheap to feed" : "moderate upkeep", "", "flame");
      }
      if (opt.relationshipMultiplier !== undefined) {
        const pct = Math.round(opt.relationshipMultiplier * 100);
        chips += precise
          ? tag(`${pct}% relationship growth`, pct > 100 ? "positive" : pct < 100 ? "danger" : "", "chain")
          : tag(pct > 100 ? "people warm to you" : pct < 100 ? "people resent it" : "no strong feeling",
              pct > 100 ? "positive" : pct < 100 ? "danger" : "", "chain");
      }

      if (!active) {
        handlers["ord:" + categoryId + ":" + optId] = () => {
          setOrdinance(state, categoryId, optId);
          saveToLocalStorage(); render();
        };
      }

      return `<div class="card ${active ? "learned" : "available"}"${active ? "" : ` data-action="ord:${categoryId}:${optId}"`}>
        <div class="card-head">
          <span class="card-title">${icon(active ? "check" : "arrowRight")}${esc(opt.name)}</span>
          ${active ? '<span class="card-meta">current</span>' : ""}
        </div>
        <div class="card-body">${esc(opt.description)}</div>
        <div class="card-foot">${chips}</div>
      </div>`;
    }).join("");

    html += panel(category.name, optionCards, "scroll");
  });

  if (!libraryHas(state, "colonyRecords")) {
    handlers["recordsHelp"] = () => {
      state.infoPopup = {
        title: "Rough Figures",
        text: "Nobody is keeping exact accounts. Your Secretary can tell you roughly what each policy does, but not by how much — that would take someone of that trade sitting down and writing The Standing Accounts.",
        returnMode: "ordinances"
      };
      state.mode = "infopopup";
      render();
    };
    html += infoIcon("recordsHelp");
  }

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderProduction
// What the colony makes on its own each day, and where it comes
// from. Reads describeProduction (systems/production.js), so a
// new producing building appears here automatically.
function renderProduction() {
  // Same gate as the ordinance screen — without The Standing
  // Accounts, the colony has impressions rather than figures.
  if (!libraryHas(state, "colonyRecords")) {
    const roughFood = getPassiveOutput(state, "passiveFood");
    const eaten = getColonyPopulation(state) * getOrdinanceOption(state, "foodDistribution").foodPerPerson;
    const verdict = roughFood > eaten ? "There is more coming in than going out. Slowly, stores are growing."
      : roughFood === eaten ? "It roughly balances. Nobody is worried yet."
      : "More is being eaten than grown. Someone should be worried.";

    setSceneHtml(
      panel("The Stores", prose(verdict), "flame", roughFood >= eaten ? "accent" : "danger") +
      panel("", prose("Nobody has written down exact figures. Someone keeping proper accounts could tell you precisely what this colony produces and consumes."), "eye"),
      []
    );
    return;
  }

  const lines = describeProduction(state);

  let html = panel("Daily Output",
    lines.length === 0
      ? prose("The colony produces nothing on its own yet. Build a farm, a tailor, or a kiln and that changes.")
      : lines.map((l) => statRow(
          l.kind === "resource" ? (l.target === "food" ? "flame" : "hammer") : "pack",
          l.label, `+${l.amount} / day`, "positive"
        )).join(""),
    "arrowUp", "accent");

  // The other half of the ledger — what gets eaten every day.
  const population = getColonyPopulation(state);
  const perPerson = getOrdinanceOption(state, "foodDistribution").foodPerPerson;
  const eaten = population * perPerson;
  const foodMade = getPassiveOutput(state, "passiveFood");

  html += panel("Food Balance",
    statRow("people", "Mouths to feed", String(population)) +
    statRow("scroll", "Ration policy", getOrdinanceOption(state, "foodDistribution").name) +
    statRow("flame", "Eaten per day", String(eaten), "danger") +
    statRow("arrowUp", "Grown per day", String(foodMade), "positive") +
    statRow(foodMade >= eaten ? "check" : "warning", "Net",
      (foodMade - eaten >= 0 ? "+" : "") + (foodMade - eaten) + " / day",
      foodMade >= eaten ? "positive" : "danger"),
    "flame");

  setSceneHtml(html, []);
}

// FUNCTION: renderResources
function renderResources() {
  const rows = Object.keys(state.resources).map((r) => {
    const cap = getResourceCap(state, r);
    const iconName = r === "gold" ? "coin" : r === "food" ? "flame" : "hammer";
    return cap !== null
      ? bar(r, state.resources[r], cap, "auto", iconName)
      : statRow(iconName, r, String(state.resources[r]));
  }).join("");

  setSceneHtml(
    panel("Storehouse", rows, "pack", "accent"),
    []
  );
}

// FUNCTION: renderLibrary
// What the colony has written down, and who wrote it. Unwritten
// tomes show as blank spines — you can see there are gaps
// without being told how to fill them.
function renderLibrary() {
  const handlers = {};
  const built = getBuildingLevel(state, "library") >= 1;

  if (!built) {
    setSceneHtml(
      panel("No Shelves Yet", prose("There is nowhere to keep a book, and nothing to bind one with. Until the colony builds a library, whatever anyone here works out stays in their head and leaves with them."), "lock", "danger"),
      []
    );
    return;
  }

  // Ordered by trade, then by the threshold that unlocked them —
  // so the shelf reads as a progression rather than the order
  // they happened to be written in.
  const written = getWrittenTomes(state).sort((a, b) => {
    const ma = milestones[a.unlock], mb = milestones[b.unlock];
    if (!ma || !mb) return 0;
    if (ma.classId !== mb.classId) return ma.classId.localeCompare(mb.classId);
    return ma.atPoints - mb.atPoints;
  });
  const available = getAvailableMilestones(state);
  const totalPossible = Object.keys(milestones).length;
  const emptySpots = totalPossible - written.length;

  let html = "";

  // --- In progress ---
  if (state.writingTome) {
    const w = state.writingTome;
    const m = milestones[w.milestoneId];
    html += panel("Being Written",
      card(m.name, bar("Progress", w.daysWorked, w.daysRequired, "", "scroll"), {
        icon: "scroll", state: "available",
        footer: tag(npcs[w.npcId].firstName || npcs[w.npcId].name, "accent", "person")
      }), "scroll", "accent");
  }

  // --- Ready to write ---
  if (available.length > 0 && !state.writingTome) {
    const cards = available.map((m) => {
      const author = Object.keys(npcs).find((id) =>
        npcs[id].classId === m.classId && canWriteTome(state, m.id, id).ok);
      const check = author ? { ok: true } : canWriteTome(state, m.id,
        Object.keys(npcs).find((id) => npcs[id].classId === m.classId) || "");

      let chips = tag(`${m.writingDays} day${m.writingDays === 1 ? "" : "s"}`, "", "clock");
      Object.keys(m.materials || {}).forEach((mat) => {
        const have = countItem(state, mat);
        chips += tag(`${items[mat].name} ${have}/${m.materials[mat]}`,
          have >= m.materials[mat] ? "positive" : "danger", "pack");
      });
      if (!author) chips += tag(check.reason || "Nobody free to write it", "danger", "lock");

      if (author) {
        handlers["write:" + m.id] = () => {
          startWritingTome(state, m.id, author);
          saveToLocalStorage(); render();
        };
      }

      return `<div class="card ${author ? "available" : "locked"}"${author ? ` data-action="write:${m.id}"` : ""}>
        <div class="card-head"><span class="card-title">${icon("scroll")}${esc(m.name)}</span></div>
        <div class="card-body">${esc(m.announce)}</div>
        <div class="card-foot">${chips}</div>
      </div>`;
    }).join("");
    html += panel("Waiting to be written", cards, "arrowUp", "accent");
  }

  // --- Written ---
  if (written.length > 0) {
    const cards = written.map((tome) => card(tome.title, `<div>${esc(tome.description)}</div>`, {
      icon: "scroll", state: "learned",
      meta: `day ${tome.day}`,
      footer: tag("written by " + (npcs[tome.author]
        ? (npcs[tome.author].firstName || npcs[tome.author].name)
        : "someone since gone"), "accent", "person")
    })).join("");
    html += panel("Written", cards, "scroll");
  }

  // --- Empty shelves: a count, not a list of what you're missing ---
  if (emptySpots > 0) {
    html += panel("", prose(`There ${emptySpots === 1 ? "is" : "are"} ${emptySpots} empty ${emptySpots === 1 ? "spot" : "spots"} on the shelf.`), "lock");
  }

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderClassChange
// Reassigning someone's trade. Safe because anything they
// contributed to the colony is already in the library — what
// they lose access to is their own class skills, and even those
// are banked rather than destroyed.
// FUNCTION: renderClassChange
// Now shows ORDINARY trades and ADVANCED ones separately, with
// visible progress toward the latter. The point of the split is
// that an advanced trade should read as something you are
// working toward rather than something that appears one day.
function renderClassChange() {
  // v119: the Classes screen. Every class this person has learned
  // (switch freely), and every promotion they could work toward,
  // with what it still needs. Rules: docs/CLASSES-SPEC.md.
  const handlers = {};

  // Stage one: pick who. Only people who have joined you.
  if (!state.classChangeSubject) {
    const ids = Object.keys(npcs).filter((id) => npcs[id].classId && state.roster[id]);
    const cards = ids.map((npcId) => {
      handlers["who:" + npcId] = () => { state.classChangeSubject = npcId; render(); };
      const u = getUnavailability(state, npcId);
      const ready = Object.keys(PROMOTIONS).some((c) => (classes[c].tier || 0) > 0
        && canChangeClass(state, npcId, c).kind === "promote" && canChangeClass(state, npcId, c).ok);
      return `<div class="card available" data-action="who:${npcId}">
        <div class="card-head">
          <span class="card-title">${icon("person")}${esc(npcs[npcId].name)}</span>
          <span class="card-meta">${esc(classes[npcs[npcId].classId].name)} ${getActiveClassLevel(state, npcId)}</span>
        </div>
        <div class="card-foot">${
          (ready ? tag("can be promoted", "positive", "arrowUp") : "")
          + (u ? tag(u.reason, "danger", "lock") : "")
        }</div>
      </div>`;
    }).join("");

    handlers["classHelp"] = () => {
      state.infoPopup = {
        title: "Classes",
        text: "Everyone starts as a Warrior, Explorer or Medic. A class levels up when it's the one they're using, up to level 20, and every level makes them a little stronger for good. With enough levels in the right classes and a promotion medal, they can be promoted into a trade. Nothing learned is lost: switching back to a class they already know is free, and they pick up where they left off.",
        returnMode: "classchange"
      };
      state.mode = "infopopup";
      render();
    };
    setSceneHtml(
      panel("Whose class?", cards || prose("Nobody has joined you yet."), "people", "accent") + infoIcon("classHelp"),
      [],
      handlers
    );
    return;
  }

  const npcId = state.classChangeSubject;
  const current = npcs[npcId].classId;
  const xp = getXpProgress(state, npcId);
  const name = npcs[npcId].firstName || npcs[npcId].name;

  let html = panel(npcs[npcId].name, kvGrid([
    ["Class now", `${classes[current].name} ${xp.level}`, "person"],
    ["Overall level", String(getNpcLevel(state, npcId)), "star"],
    ["Medals", `Bronze ${countItem(state, "medalBronze")} · Silver ${countItem(state, "medalSilver")} · Gold ${countItem(state, "medalGold")}`, "check"]
  ]) + (xp.capped ? prose(`${classes[current].name} is at level ${CLASS_LEVEL_CAP}, the most it can reach.`)
       : bar(`Toward ${classes[current].name} ${xp.level + 1}`, xp.current, xp.need, "", "star")),
    "person", "accent");

  // --- Classes they already know: switch for free ---
  const learned = Object.keys(classes).filter((c) =>
    (getClassLevel(state, npcId, c) > 0 || (classes[c].tier || 0) === 0) && c !== current);
  const learnedCards = learned.map((classId) => {
    const check = canChangeClass(state, npcId, classId);
    const lvl = Math.max(1, getClassLevel(state, npcId, classId));
    const banked = getBankedSummary(state, npcId, classId);
    if (check.ok) {
      handlers["to:" + classId] = () => {
        changeClass(state, npcId, classId);
        saveToLocalStorage(); render();
      };
    }
    let chips = tag(`level ${lvl}`, "", "star");
    if (banked && banked.points > 0) chips += tag(`${banked.points} point${banked.points === 1 ? "" : "s"} waiting`, "positive", "check");
    if (!check.ok) chips += tag(check.reason, "danger", "lock");
    return `<div class="card ${check.ok ? "available" : "locked"}"${check.ok ? ` data-action="to:${classId}"` : ""}>
      <div class="card-head"><span class="card-title">${icon("arrowRight")}${esc(classes[classId].name)}</span>
        <span class="card-meta">Tier ${classes[classId].tier || 0}</span></div>
      <div class="card-body">${esc(classes[classId].role || classes[classId].blurb || "")}</div>
      <div class="card-foot">${chips}</div>
    </div>`;
  }).join("");
  html += panel("Switch to", learnedCards || prose("Nothing else learned yet."), "arrowRight");

  // --- Promotions: every class above Tier 0 they don't have yet ---
  const promos = Object.keys(PROMOTIONS).filter((c) =>
    (PROMOTIONS[c].tier || 0) > 0 && getClassLevel(state, npcId, c) === 0 && classes[c]);
  // Closest first: most requirements met, then lowest tier.
  promos.sort((a, b) => {
    const left = (c) => getPromotionRows(state, npcId, c).filter((r) => !r.met).length;
    return left(a) - left(b) || PROMOTIONS[a].tier - PROMOTIONS[b].tier;
  });
  const promoCards = promos.map((classId) => {
    const info = classes[classId];
    const check = canChangeClass(state, npcId, classId);
    if (check.ok) {
      handlers["promote:" + classId] = () => {
        changeClass(state, npcId, classId);
        saveToLocalStorage(); render();
      };
    }
    const rows = getPromotionRows(state, npcId, classId).map((r) => `<div class="req-row ${r.met ? "met" : ""}">
        <span class="req-name">${icon(r.met ? "check" : "lock")}${esc(r.label)}</span>
        <span class="req-bar"><span class="req-fill" style="width:${Math.min(100, (r.have / r.need) * 100)}%"></span></span>
        <span class="req-count">${r.have}/${r.need}</span>
      </div>`).join("");
    const isCalling = state.calling && state.calling[npcId] === classId;
    return `<div class="card ${check.ok ? "available" : "locked"}"${check.ok ? ` data-action="promote:${classId}"` : ""}>
      <div class="card-head">
        <span class="card-title">${icon("star")}${esc(info.name)}</span>
        <span class="card-meta">Tier ${info.tier}${check.ok ? " · ready" : ""}</span>
      </div>
      <div class="card-body">${esc(info.blurb || info.role || "")}${isCalling ? `${/[.!?]$/.test(info.blurb || info.role || "") ? "" : "."} ${esc(name)} did this work before coming here.` : ""}</div>
      ${rows}
      <div class="card-foot">${check.ok ? tag("Tap to promote. The medal is used up.", "positive", "arrowUp") : ""}</div>
    </div>`;
  }).join("");
  html += panel("Promote to", promoCards, "star", "accent");

  setSceneHtml(html, [
    makeChoiceButton("Someone else", () => { state.classChangeSubject = null; render(); })
  ], handlers);
}

// FUNCTION: renderMilestoneReached
// Shown when accumulated investment in a trade crosses a
// threshold and a new tome is written.
function renderMilestoneReached() {
  const reached = state.pendingMilestones;
  const cards = reached.map((m) => card(m.name, `<div>${esc(m.announce)}</div>`, {
    icon: "scroll", state: "available",
    footer: tag("someone could write this now", "accent", "arrowUp")
      + tag(`${m.writingDays} day${m.writingDays === 1 ? "" : "s"} of work`, "", "clock")
  })).join("");

  const hasLibrary = getBuildingLevel(state, "library") >= 1;
  const guidance = hasLibrary
    ? "Knowing something and writing it down are different jobs. Send someone of that trade to the library when you can spare them — they won't be available for anything else while they write."
    : "Knowing something and writing it down are different jobs, and this colony has nowhere to keep a book. Build a library and this can be set down before whoever learned it takes it with them.";

  setSceneHtml(
    panel("Enough Has Been Learned", cards, "scroll", "accent")
      + panel("", prose(guidance), hasLibrary ? "arrowRight" : "lock",
          hasLibrary ? "" : "danger"),
    [makeChoiceButton("Continue", () => {
      state.pendingMilestones = [];
      render();
    }, "primary")]
  );
}

// FUNCTION: renderCrafting
function renderCrafting() {
  // Which workshop we're standing in. The same screen serves the
  // forge, the tailor and anything added later — a recipe's
  // `workshop` field decides where it appears, so adding a shop
  // needs no new screen.
  const workshopId = state.craftWorkshop || "forge";

  if (state.craftDetail) { renderRecipeDetail(); return; }

  const handlers = { doSearch: () => render() };
  const search = (state.craftSearch || "").toLowerCase();

  const known = getWorkshopRecipes(state, workshopId).filter((rid) => {
    if (!search) return true;
    return (recipes[rid].name + " " + getRecipeCategory(state, rid)).toLowerCase().indexOf(search) !== -1;
  });

  if (getWorkshopRecipes(state, workshopId).length === 0) {
    setSceneHtml(
      panel("Nothing to work with", prose(
        "Nobody here knows what to make yet. Bring something back from out there and that changes — every material you carry home suggests its own uses."
      ), "lock"),
      []);
    return;
  }

  let html = searchBox("craftSearch", "Search recipes", state.craftSearch);

  // --- Filter by what you can make right now ---
  state.craftFilter = state.craftFilter || "all";
  const filters = [["all", "All"], ["ready", "Can make"], ["missing", "Missing parts"]];
  html += `<div class="filter-row">${filters.map(([id, label]) => {
    handlers["filter:" + id] = () => { state.craftFilter = id; render(); };
    return `<span class="filter-chip ${state.craftFilter === id ? "on" : ""}" data-action="filter:${id}">${esc(label)}</span>`;
  }).join("")}</div>`;

  const visible = known.filter((rid) => {
    if (state.craftFilter === "all") return true;
    const ok = canCraft(state, rid).ok;
    return state.craftFilter === "ready" ? ok : !ok;
  });

  // --- Grouped by category, sorted by rarity then name ---
  const groups = {};
  visible.forEach((rid) => {
    const cat = getRecipeCategory(state, rid);
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(rid);
  });

  const ORDER = ["Weapons", "Armour", "Accessories", "Consumables", "Other"];
  ORDER.filter((cat) => groups[cat]).forEach((cat) => {
    const rows = groups[cat].sort((a, b) => {
      const ra = RARITY_ORDER[recipes[a].rarity || "common"];
      const rb = RARITY_ORDER[recipes[b].rarity || "common"];
      return ra - rb || recipes[a].name.localeCompare(recipes[b].name);
    }).map((rid) => {
      const recipe = recipes[rid];
      const product = items[recipe.produces];
      const check = canCraft(state, rid);
      const rarity = recipe.rarity || "common";

      handlers["detail:" + rid] = () => { state.craftDetail = rid; render(); };

      // Element icon in the NAME, so a weapon's role reads at a
      // glance without opening anything.
      const el = product.element && product.element !== "none" ? elements[product.element] : null;

      // How many you already have, rather than a tick — "owned"
      // tells you nothing once you're making a second set.
      const owned = countItem(state, recipe.produces);

      return `<div class="recipe-row ${rarity} ${check.ok ? "ready" : ""}" data-action="detail:${rid}">
        <span class="recipe-name">
          ${el ? `<span class="el-mark" style="color:${el.colour}">${icon(el.icon)}</span>` : ""}
          ${esc(product.name)}
        </span>
        <span class="recipe-meta">
          ${owned > 0 ? `<span class="owned-count">&times;${owned}</span>` : ""}
          <span class="rarity-dot ${rarity}"></span>
          ${check.ok ? `<span class="ready-mark">${icon("check")}</span>` : ""}
        </span>
      </div>`;
    }).join("");
    html += panel(`${cat} (${groups[cat].length})`, `<div class="recipe-list">${rows}</div>`, "hammer");
  });

  if (visible.length === 0) html += panel("", prose("Nothing matches that."), "eye");

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderRecipeDetail
// Everything a recipe does, shown whether or not you can make it
// — knowing what something WOULD be is the reason to go looking
// for its materials.
function renderRecipeDetail() {
  const rid = state.craftDetail;
  const recipe = recipes[rid];

  // Custom content can be deleted while its detail screen is
  // open; fall back to the list rather than throwing.
  if (!recipe || !items[recipe.produces]) {
    state.craftDetail = null;
    render();
    return;
  }

  const product = items[recipe.produces];
  const check = canCraft(state, rid);
  const handlers = {};

  const el = product.element && product.element !== "none" ? elements[product.element] : null;

  const ownedNow = countItem(state, recipe.produces);
  let head = kvGrid([
    ["Kind", getRecipeCategory(state, rid), "pack"],
    ["Rarity", recipe.rarity || "common", "star"],
    ["You have", String(ownedNow), "pack"]
  ].concat(el ? [["Element", el.name, el.icon]] : []));

  let html = panel(product.name, head, "hammer", check.ok ? "accent" : "");

  // --- What it does ---
  let statRows = "";
  [["strength", "Strength"], ["defense", "Defense"], ["dexterity", "Dexterity"],
   ["accuracy", "Accuracy"], ["willpower", "Willpower"], ["health", "Health"]].forEach(([k, label]) => {
    const v = product[k + "Bonus"];
    if (v) statRows += statRow(v > 0 ? "arrowUp" : "arrowDown", label,
      (v > 0 ? "+" : "") + v, v > 0 ? "positive" : "danger");
  });
  if (product.heal) statRows += statRow("heart", "Restores", product.heal + " health", "positive");
  if (statRows) html += panel("What it does", statRows, "sword");

  // --- Affinity breakdown, for anything with resistances ---
  if (product.resistances) {
    const resRows = Object.keys(product.resistances).map((e) => {
      const v = product.resistances[e];
      return `<div class="affinity-row">
        <span class="affinity-name" style="color:${elements[e].colour}">${icon(elements[e].icon)}${esc(elements[e].name)}</span>
        <span class="affinity-bar"><span class="affinity-fill ${v > 0 ? "pos" : "neg"}"
          style="width:${Math.min(100, Math.abs(v) * 25)}%"></span></span>
        <span class="affinity-value ${v > 0 ? "pos" : "neg"}">${v > 0 ? "+" : ""}${v}</span>
      </div>`;
    }).join("");
    html += panel("Affinities", resRows, "shield");
  }

  if (product.armourSkills && product.armourSkills.length) {
    html += panel("Grants", product.armourSkills.map((s) =>
      armourSkills[s] ? card(armourSkills[s].name, `<div>${esc(armourSkills[s].description)}</div>`,
        { icon: "star" }) : "").join(""), "star");
  }

  if (product.setId && armourSets[product.setId]) {
    html += panel("Set", prose(`Part of the ${armourSets[product.setId].name} set.`), "chain");
  }

  // --- Cost, with unknown materials masked ---
  let costRows = "";
  Object.keys(recipe.materials || {}).forEach((m) => {
    const known = hasSeenItem(state, m);
    const have = countItem(state, m);
    costRows += `<div class="cost-row ${known && have >= recipe.materials[m] ? "met" : ""}">
      <span>${icon("pack")}${esc(describeMaterial(state, m))}</span>
      <span>${known ? have : "?"}/${recipe.materials[m]}</span>
    </div>`;
  });
  Object.keys(recipe.resources || {}).forEach((r) => {
    const have = state.resources[r] || 0;
    costRows += `<div class="cost-row ${have >= recipe.resources[r] ? "met" : ""}">
      <span>${icon("coin")}${esc(r)}</span>
      <span>${have}/${recipe.resources[r]}</span>
    </div>`;
  });
  html += panel("Needs", costRows + (check.ok ? "" :
    `<div class="card-body">${icon("warning", "danger")}${esc(check.reason)}</div>`),
    "pack", check.ok ? "" : "danger");

  const buttons = [];
  if (check.ok) {
    buttons.push(makeChoiceButton("Make it", () => {
      const result = craft(state, rid);
      if (result.itemId) markItemSeen(state, result.itemId);
      saveToLocalStorage();
      if (result.warped) {
        setSceneHtml(
          panel("It Came Out Wrong", prose(result.warp.description)
            + statRow("pack", "You made", items[result.itemId].name, "accent"),
            "warning", result.warp.rare ? "accent" : "danger"),
          [makeChoiceButton("Take it", () => { state.craftDetail = null; render(); }, "primary")]);
        return;
      }
      state.craftDetail = null;
      render();
    }, "primary"));
  }
  buttons.push();

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderMeetRecruit
function renderMeetRecruit() {
  const candidateId = getWaitingRecruit(state);
  if (!candidateId) { state.mode = "explore"; render(); return; }

  const candidate = recruitCandidates[candidateId];
  const html = panel(candidate.name,
    prose(candidate.appearance) +
    statRow("person", "Would serve as", classes[candidate.classId].name, ""),
    "person", "accent");

  setSceneHtml(html, [
    makeChoiceButton(`Welcome ${candidate.name} to the colony`, () => {
      meetRecruit(state, candidateId);
      saveToLocalStorage(); render();
    }, "primary"),
    makeChoiceButton("Not yet", () => { state.mode = "explore"; render(); }, "subtle")
  ]);
}

// FUNCTION: renderHiring
// Sending word for someone. Reached from the command tent, since
// deciding who joins the colony is exactly the sort of thing a
// command tent is for.
function renderHiring() {
  const handlers = {};
  let html = "";

  const portLevel = getBuildingLevel(state, "port");
  if (portLevel < 1) {
    setSceneHtml(
      panel("No way in", prose(
        "There is nowhere here for a boat to tie up — only shingle and the mark where yours was dragged out of the water. Until that changes, nobody is crossing to join you."
      ) + statRow("lock", "Needs", "The Rough Jetty"), "lock", "danger"),
      []);
    return;
  }

  // --- On their way ---
  const pending = getPendingArrivals(state);
  if (pending.length > 0) {
    html += panel("Crossing", pending.map((p) =>
      statRow("clock", p.name,
        p.daysLeft === 1 ? "arrives tomorrow" : `${p.daysLeft} days out`, "accent")
    ).join(""), "clock", "accent");
  }

  // --- Who you could send for ---
  const known = getKnownCandidates(state);
  if (known.length === 0) {
    html += panel("Nobody yet", prose(
      "You haven't heard of anyone who'd make the crossing. Word travels as the colony grows — build something worth coming to and names will follow."
    ), "eye");
  } else {
    const cards = known.map((npcId) => {
      const c = recruitCandidates[npcId] || npcs[npcId];
      const check = canSendFor(state, npcId);
      const cost = getHiringCost(state, npcId);

      if (check.ok) {
        handlers["send:" + npcId] = () => {
          sendFor(state, npcId);
          saveToLocalStorage(); render();
        };
      }

      let chips = tag(`${cost}g passage`, "cost", "coin");
      chips += tag(`${getHiringDays(state)} days`, "time", "clock");
      if (c.classId && classes[c.classId]) chips += tag(classes[c.classId].name, "worker", "person");
      if (!check.ok) chips += tag(check.reason, "danger", "lock");

      return `<div class="card ${check.ok ? "available" : "locked"}"${check.ok ? ` data-action="send:${npcId}"` : ""}>
        <div class="card-head">
          <span class="card-title">${icon("person")}${esc(c.name)}</span>
          ${check.ok ? '<span class="card-meta">send word</span>' : ""}
        </div>
        <div class="card-body">${esc(c.blurb || c.hook || "Might be persuaded to come out.")}</div>
        <div class="card-foot">${chips}</div>
      </div>`;
    }).join("");
    html += panel("Word has reached you of", cards, "people", "accent");
  }

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderColonyHub
// The Colony tab's root. Previously this was the projects list,
// which is one THING you do rather than a picture of the place.
// This is the picture: what stands, what it produces, who is
// doing what, and what is in hand.
//
// DETAIL IS EARNED. Without the relevant tomes written you get
// impressions rather than numbers — the colony knows what it has
// bothered to learn how to measure.
function renderColonyHub() {
  const handlers = {};
  let html = "";

  // NOTE: exact resource counts are NO LONGER GATED. "How much
  // food do I have" is a number you need to plan with today —
  // hiding it prevented planning rather than creating mystery.
  // Gating information is right only where it makes you BETTER
  // at a decision you can already make (monster stats), never
  // where it blocks the decision itself.
  const canForecast = libraryHas(state, "surveying");

  // --- AT A GLANCE ---
  const built = Object.keys(buildings).filter((b) => getBuildingLevel(state, b) > 0);
  const people = Object.keys(state.roster).filter((id) => state.roster[id]).length;
  const working = Object.keys(state.projects || {}).length
    + Object.keys(state.commissions || {}).length;

  // --- THE DEBT, first. It is the reason the colony exists. ---
  if (state.debt) {
    const b = state.debt;
    const d = getDaysUntilDue(state);
    const rows = [
      ["Owed", b.total > 0 ? b.total + " gold" : "nothing", "coin"],
      ["Next payment", b.total > 0 ? `${Math.min(b.payment, b.total)} gold in ${d} day${d === 1 ? "" : "s"}` : "—", "clock"],
      ["Gold on hand", String(state.resources.gold), "coin"]
    ];
    if (b.missed) rows.push(["Missed", String(b.missed), "warning"]);
    html += panel("The debt", kvGrid(rows), "coin", b.total > 0 && state.resources.gold < b.payment && d <= 5 ? "danger" : "accent");
  }

  html += panel("The colony", kvGrid([
    ["Standing", built.length + (built.length === 1 ? " building" : " buildings"), "home"],
    ["People", String(people), "people"],
    ["Under way", working > 0 ? String(working) + " in progress" : "nothing", "hammer"],
    ["Day", state.day + " · " + getSeason(state), "sun"]
  ]), "home", "accent");

  // --- STORES ---
  // Moved here from the Items tab; bulk resources are a fact
  // about the colony, not something you carry.
  const rows = Object.keys(state.resources).map((r) => {
    const cap = getResourceCap(state, r);
    const ic = r === "gold" ? "coin" : r === "food" ? "flame" : "hammer";
    return cap !== null
      ? bar(humanize(r), state.resources[r], cap, "auto", ic)
      : statRow(ic, humanize(r), String(state.resources[r]));
  }).join("");

  html += panel("Stores", rows, "pack");

  // --- WHAT IT MAKES ---
  if (canForecast) {
    const income = getDailyProduction(state);
    const prodRows = Object.keys(income).filter((r) => income[r] !== 0)
      .map((r) => statRow("arrowUp", humanize(r), "+" + income[r] + " a day", "positive")).join("");
    html += panel("Each day", prodRows || prose("Nothing is producing yet."), "sun");
  }

  // --- WHO IS DOING WHAT ---
  // --- WORK: everything in progress, both kinds. Cancel here
  // takes two taps and says what it costs. ---
  const work = getAllWork(state);
  if (work.length > 0) {
    const cards = work.map((w) => {
      const key = w.kind + ":" + w.key;
      const arming = state.cancelArm === key;
      handlers["cancel:" + key] = () => {
        if (!arming) { state.cancelArm = key; render(); return; }
        if (w.kind === "town") cancelProject(state, w.key); else cancelJob(state, w.key);
        state.cancelArm = null; saveToLocalStorage(); render();
      };
      return `<div class="card">
        <div class="card-head"><span class="card-title">${icon("hammer")}${esc(w.label)}</span>
          <span class="card-meta">${w.daysLeft} day${w.daysLeft === 1 ? "" : "s"} left</span></div>
        <div class="card-body">${esc(npcs[w.worker].name)} · ${esc(w.site)}${w.blocksUse ? " · in use" : ""}</div>
        <div class="card-foot"><span class="tag ${arming ? "danger" : ""}" data-action="cancel:${key}">${icon("warning")}${arming ? "Tap again — nothing comes back" : "Call it off"}</span></div>
      </div>`;
    }).join("");
    html += panel("Work", cards, "clock");
  } else {
    state.cancelArm = null;
  }


  // Colony is READ-ONLY. Ordering work, governance, hiring and
  // the shelves are things you do in the world: the command tent,
  // the port, the library. This screen tells you where to go.
  html += panel("Where things get done", prose(
    "Work is ordered at the command tent's map table. Rules are kept at its ledger. "
    + "Passage for newcomers is arranged at the port. The library's shelves hold what the colony knows."
  ), "home");

  setSceneHtml(html, [], handlers);
}
