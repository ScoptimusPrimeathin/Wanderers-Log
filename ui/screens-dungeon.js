// ===========================================================
// SCREENS DUNGEON
// ===========================================================
// Split out of game.js, which had grown past 2,900 lines and
// become genuinely hard to navigate. These are PRESENTATION
// only — they read state and render it; they don't own rules.
// ===========================================================

// FUNCTION: renderDungeonMap
// The auto-filling map. Rooms you've seen (across ALL previous
// expeditions, since knowledge persists) are drawn; the rest is
// blank. Built from each room's x/y grid coords in
// data/dungeons.js, so a new layout needs no renderer changes.
function renderDungeonMap(state, handlers, moveToRoom) {
  const dungeon = dungeons[state.run.dungeonId];
  const floor = getFloor(state, state.run.dungeonId);
  const rooms = floor.rooms;
  const visibleHere = getVisibleExits(state, getCurrentRoom(state));

  let maxX = 0, maxY = 0;
  Object.keys(rooms).forEach((id) => {
    maxX = Math.max(maxX, rooms[id].x);
    maxY = Math.max(maxY, rooms[id].y);
  });

  // Matches the 42px cells in style.css; the old 30 left the
  // cells overlapping their own gaps (v116).
  const CELL = 42, GAP = 18;
  const step = CELL + GAP;
  const width = (maxX + 1) * step - GAP;
  const height = (maxY + 1) * step - GAP;

  // --- Dotted connectors, drawn UNDER the cells ---
  // Only between rooms you've seen, and never through a hidden
  // exit — an undiscovered passage leaves no trace on the map.
  let lines = "";
  Object.keys(rooms).forEach((roomId) => {
    const room = rooms[roomId];
    if (!hasSeenRoom(state, state.run.dungeonId, roomId)) return;

    Object.keys(room.exits).forEach((dir) => {
      const exit = room.exits[dir];
      if (isExitHidden(state, exit)) return;
      const destId = getExitTarget(exit);
      if (!hasSeenRoom(state, state.run.dungeonId, destId)) return;
      if (destId < roomId) return; // draw each pair once

      const dest = rooms[destId];
      const x1 = room.x * step + CELL / 2;
      const y1 = room.y * step + CELL / 2;
      const x2 = dest.x * step + CELL / 2;
      const y2 = dest.y * step + CELL / 2;
      lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="map-link" />`;
    });
  });
  // Paths from where you stand to rooms you haven't seen yet, so
  // the way on is visible on the map itself (v116: the "Ways on"
  // list is gone).
  const hereRoom = rooms[state.run.room];
  Object.keys(visibleHere).forEach((d) => {
    const destId = visibleHere[d];
    const dest = rooms[destId];
    if (!dest || hasSeenRoom(state, state.run.dungeonId, destId)) return;
    lines += `<line x1="${hereRoom.x * step + CELL / 2}" y1="${hereRoom.y * step + CELL / 2}" x2="${dest.x * step + CELL / 2}" y2="${dest.y * step + CELL / 2}" class="map-link new" />`;
  });

  // --- Cells ---
  let cells = "";
  Object.keys(rooms).forEach((roomId) => {
    const room = rooms[roomId];
    const seen = hasSeenRoom(state, state.run.dungeonId, roomId);
    const here = state.run.room === roomId;
    const hasPoint = room.point && getPointUses(state, roomId, room.point) > 0;

    // A room reachable only through a hidden exit doesn't render
    // at all until that exit is revealed.
    const reachable = Object.keys(rooms).some((otherId) => {
      const other = rooms[otherId];
      return Object.keys(other.exits).some((d) =>
        getExitTarget(other.exits[d]) === roomId && !isExitHidden(state, other.exits[d]));
    });
    if (!seen && !reachable) return;

    // TAP TO MOVE. A room adjacent to where you stand is
    // tappable directly — walking somewhere shouldn't mean
    // scrolling past the map to find a button naming a compass
    // direction. Non-adjacent rooms stay inert.
    const adjacent = Object.keys(visibleHere).some((d) => visibleHere[d] === roomId);
    if (adjacent) handlers["move:" + roomId] = () => moveToRoom(roomId);

    cells += `<div class="map-cell ${seen ? "seen" : "unseen"} ${here ? "here" : ""} ${adjacent ? "adjacent" : ""} ${room.descends ? "stair" : ""}"
      style="left:${room.x * step}px;top:${room.y * step}px"
      ${adjacent ? `data-action="move:${roomId}"` : ""}>
      ${here ? icon("person") : seen && room.descends ? icon("arrowDown")
        : seen && hasPoint ? icon("star") : seen ? "" : "?"}
    </div>`;
  });

  // LARGE MAPS: the frame keeps its true pixel size and sits
  // inside a fixed-height scrolling viewport, so a big dungeon
  // pans instead of shrinking its cells below a tappable size.
  // `scroll-anchor` is positioned on the current room so the
  // browser keeps you in view as the map grows.
  const anchorX = rooms[state.run.room].x * step;
  const anchorY = rooms[state.run.room].y * step;

  return `<div class="map-viewport">
    <div class="map-frame" style="width:${width}px;height:${height}px">
      <svg class="map-links" width="${width}" height="${height}">${lines}</svg>
      ${cells}
      <div class="scroll-anchor" style="left:${anchorX}px;top:${anchorY}px"></div>
    </div>
  </div>
  <div class="map-hint">${icon("arrowRight")}Tap a highlighted room to move there.</div>`;
}

// FUNCTION: renderDungeon
// The exploration screen: where you are, what's here, where you
// can go, and how overdue a fight is.
function renderDungeon() {
  // No active run means we shouldn't be on this screen at all —
  // a save loaded mid-expedition, or an interrupted end-of-run.
  if (!state.run || !dungeons[state.run.dungeonId]) {
    state.run = null;
    state.mode = "explore";
    render();
    return;
  }

  const dungeon = dungeons[state.run.dungeonId];
  const room = getCurrentRoom(state);
  const handlers = {};
  let html = "";

  // The map panel now carries WHERE YOU ARE and HOW EXPOSED you
  // are — the two things you actually decide on. The dungeon's
  // gimmick was static text you'd read once, so it moved to the
  // pre-departure briefing instead.
  const pct = getEncounterPercent(state);
  const dangerClass = pct >= 60 ? "critical" : pct >= 35 ? "hurt" : "ok";

  const moveToRoom = (destId) => {
    const monsterIds = moveTo(state, destId);

    // A guardian takes precedence over any random encounter.
    if (state.pendingGuardian) {
      const boss = state.pendingGuardian;
      state.pendingGuardian = null;
      recordHostileSeen(state, state.run.dungeonId, boss);
      state.run.stepsSinceFight = 0;
      startCombat([boss], state);
      saveToLocalStorage(); render();
      return;
    }

    if (monsterIds) {
      monsterIds.forEach((id) => recordHostileSeen(state, state.run.dungeonId, id));
      state.run.stepsSinceFight = 0;
      startCombat(monsterIds, state);
    }
    saveToLocalStorage(); render();
  };

  const floor = getFloor(state, state.run.dungeonId);
  const ambient = getRoomProperty(state.run.dungeonId, room.id, "ambient");

  html += panel(floor.name || dungeon.name,
    renderDungeonMap(state, handlers, moveToRoom)
    + `<div class="here-block">
        <div class="here-name">${icon("eye")}${esc(room.name)}</div>
        <div class="here-desc">${esc(room.description)}</div>
        ${ambient ? `<div class="here-ambient">${esc(ambient)}</div>` : ""}
      </div>`
    + `<div class="danger-readout">
        <div class="bar-row">
          <div class="bar-label">${icon("warning")}<span>Ambush risk</span></div>
          <div class="bar-track"><div class="bar-fill ${dangerClass}" style="width:${pct}%"></div></div>
          <div class="bar-value">${pct}%</div>
        </div>
        <div class="card-body">${esc(describeDanger(state))}</div>
      </div>`,
    "home", "accent");



  if (state.run.log.length > 0) {
    html += panel("", state.run.log.map((l) => `<div class="log-line note">${esc(l)}</div>`).join(""), "warning", "danger");
  }

  // --- The arena ---
  if (room.isArena) {
    const beaten = getBeatenBosses(state);
    if (beaten.length === 0) {
      html += panel("Nothing to call", prose(
        "The room is waiting for a name you haven't got yet."), "lock");
    } else {
      const cards = beaten.map((id) => {
        const m = monsters[id];
        handlers["summon:" + id] = () => {
          summonBoss(state, id);
          saveToLocalStorage(); render();
        };
        return `<div class="card hostile" data-action="summon:${id}">
          <div class="card-head">
            <span class="card-title">${icon("warning")}${esc(m.name)}</span>
            <span class="card-meta">again</span>
          </div>
          <div class="card-body">${m.health} health. Drops the same materials; far less gold.</div>
        </div>`;
      }).join("");
      html += panel("Call something back", cards, "warning", "danger");
    }
  }

  // --- Down ---
  // The stair gets its own emphatic card. Going down is the
  // decision the whole dungeon is about, so it shouldn't sit in
  // a list with "forage the brambles".
  if (canDescend(state)) {
    const next = dungeons[state.run.dungeonId].floors[state.run.floor + 1];
    handlers["descend"] = () => {
      descend(state);
      saveToLocalStorage(); render();
    };
    html += `<div class="descend-card" data-action="descend">
      <div class="descend-label">${icon("arrowDown")}Go down</div>
      <div class="descend-name">${esc(next.name)}</div>
      <div class="descend-blurb">${esc(next.blurb)}</div>
    </div>`;
  }

  // --- Interaction point, if this room has an unused one ---
  if (room.point) {
    const uses = getPointUses(state, room.id, room.point);
    if (isPointAvailable(state, room.id, room.point)) {
      handlers["point"] = () => {
        const result = usePoint(state, room.id, room.point);
        state.run.log = [result.text];
        if (result.gained) {
          state.run.log.push(`Gathered ${result.gained.amount} ${result.gained.resource}.`);
        }
        saveToLocalStorage(); render();
      };
      html += panel("Here", `<div class="card available" data-action="point">
        <div class="card-head"><span class="card-title">${icon("star")}${esc(room.point.name)}</span>
        ${room.point.type === "gather" ? `<span class="card-meta">${uses} left</span>` : ""}</div>
      </div>`, "star");
    }
  }

  // --- A chest (v119): opens once for the whole game ---
  if (isChestClosed(state, room)) {
    handlers["chest"] = () => {
      const result = openChest(state, room);
      state.run.log = [result.text, `Found a ${items[result.item].name}.`];
      saveToLocalStorage(); render();
    };
    html += panel("Here", `<div class="card available" data-action="chest">
      <div class="card-head"><span class="card-title">${icon("star")}${esc(room.chest.name)}</span></div>
    </div>`, "star");
  }

  // --- Exits ---
  // Movement is on the map (tap a highlighted room). A list is
  // kept only for an exit whose room has no place on the map, so
  // no way on can ever be unreachable.
  const visibleExits = getVisibleExits(state, room);
  const floorRooms = getFloorRooms(state, state.run.dungeonId);
  const offMap = Object.keys(visibleExits).filter((d) => {
    const dest = floorRooms[visibleExits[d]];
    return !dest || dest.x === undefined || room.x === undefined;
  });
  if (offMap.length) {
    const exitCards = offMap.map((direction) => {
      const destId = visibleExits[direction];
      const seen = getKnowledge(state, state.run.dungeonId).roomsSeen[destId];
      handlers["go:" + direction] = () => moveToRoom(destId);
      return `<div class="card available" data-action="go:${direction}">
        <div class="card-head">
          <span class="card-title">${icon("arrowRight")}${esc(direction)}</span>
          <span class="card-meta">${seen && floorRooms[destId] ? esc(floorRooms[destId].name) : "unexplored"}</span>
        </div>
      </div>`;
    }).join("");
    html += panel("Ways on", exitCards, "arrowRight");
  }

  setSceneHtml(html, [
    makeChoiceButton("Turn back to camp", () => {
      endRun(state);
      emptyBackpack(state); // unused supplies go back to stores
      state.location = "townHub";
      setTimeOfDay(state, "night");
      state.expeditionActive = false;
      disbandExpedition(state);
      state.mode = "explore";
      saveToLocalStorage(); render();
    }, "danger")
  ], handlers);
}

// FUNCTION: renderMuster
// Two stages in one flow: pick who comes, then pick where you're
// going, then depart. Going into this menu only to be dumped
// back in camp made no sense — assembling an expedition IS
// leaving on one.
function renderMuster() {
  // Stage one: WHO comes. Stage two: WHERE you go. Split so
  // neither screen is a wall, and you can back out of either.
  if (state.musterStage === "destination") { renderDestinations(); return; }

  const limit = getPartyLimit(state);
  const handlers = {};
  const holds = {};
  let html = "";

  // Long-pressing anyone gives their full loadout without having
  // to leave the muster screen and walk through three menus.
  const addBreakdown = (npcId) => {
    handlers["peek:" + npcId] = () => {
      state.peekNpc = npcId;
      state.mode = "peek";
      render();
    };
  };

  // Tap someone in your party to stand them down; tap someone in
  // camp to bring them. Same tappable-card interaction as every
  // other screen — no parallel button list.
  const goingCards = state.party.map((npcId) => {
    handlers["drop:" + npcId] = () => {
      removeFromExpedition(state, npcId);
      saveToLocalStorage(); render();
    };
    const hpFrac = getNpcHp(state, npcId) / getMaxHp(state, npcId);
    const hurtChip = hpFrac <= 0.3 ? tag("Badly hurt", "danger", "warning")
      : hpFrac <= 0.6 ? tag("Injured", "danger", "heart") : "";

    addBreakdown(npcId);
    const said = state.musterSaid && state.musterSaid[npcId];
    return `<div class="card available" data-action="drop:${npcId}">
      <div class="card-head">
        <span class="card-title">${icon("person")}${esc(npcs[npcId].name)}</span>
        <span class="card-meta">${esc(classes[npcs[npcId].classId].name)}</span>
      </div>
      ${said ? `<div class="card-body card-quote">${esc(said)}</div>` : ""}
      <div class="card-body">${bar("Health", getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")}</div>
      <div class="card-foot">${tag(describeRelationship(state, npcId), "accent", "chain")}${hurtChip}${tag("Tap to stand down", "", "arrowRight")}</div>
    </div>`;
  }).join("");

  html += panel(`Going with you (${state.party.length}/${limit})`,
    goingCards || prose("Nobody assembled yet. Tap anyone below to bring them."), "people", "accent");

  const availableCards = Object.keys(state.roster)
    .filter((id) => state.roster[id] && !isInParty(state, id))
    .map((npcId) => {
      const probe = canAddToExpedition(state, npcId);

      const assignment = getProjectFor(state, npcId);
      let chips = tag(describeRelationship(state, npcId), "", "chain");

      // HP carries over between expeditions — it only comes back
      // by resting in camp. Taking someone out hurt is allowed,
      // but it should be said out loud rather than discovered
      // when they go down in the first fight.
      const hpFrac = getNpcHp(state, npcId) / getMaxHp(state, npcId);
      if (hpFrac <= 0.3) chips += tag("Badly hurt", "danger", "warning");
      else if (hpFrac <= 0.6) chips += tag("Still carrying injuries", "danger", "heart");
      if (assignment) {
        const d = describeProject(state, assignment.buildingId);
        chips += tag(`Building ${d.label} — ${d.daysWorked}/${d.daysRequired}`, "danger", "hammer");
      }
      if (!probe.ok) chips += tag(probe.reason, "danger", "lock");

      if (probe.ok) {
        handlers["take:" + npcId] = () => {
          addToExpedition(state, npcId);
          saveToLocalStorage(); render();
        };
      }

      addBreakdown(npcId);
      return `<div class="card ${probe.ok ? "available" : "locked"}"${probe.ok ? ` data-action="take:${npcId}"` : ""} data-action="peek:${npcId}">
        <div class="card-head">
          <span class="card-title">${icon("person")}${esc(npcs[npcId].name)}</span>
          <span class="card-meta">${esc(classes[npcs[npcId].classId].name)}</span>
        </div>
        <div class="card-body">${bar("Health", getNpcHp(state, npcId), getMaxHp(state, npcId), "auto", "heart")}</div>
        <div class="card-foot">${chips}</div>
      </div>`;
    }).join("");

  html += panel("In camp", availableCards || prose("Nobody else is willing yet."), "home");

  html += panel("Readiness", statRow("chain", "Starting cohesion", String(computeStartingCohesion(state)))
    + `<div class="card-body">${esc(describeStartingCohesion(state))}</div>`, "chain");

  // --- What the party carries ---
  const cap = getBackpackCapacity(state);
  const packed = getUsableConsumables(state);
  handlers["openPack"] = () => { state.mode = "packing"; render(); };
  html += panel(`Supplies (${state.backpack.length}/${cap})`,
    `<div class="card available" data-action="openPack">
      <div class="card-head"><span class="card-title">${icon("pack")}${
        packed.length > 0
          ? packed.map((e) => esc(e.item.name) + " ×" + e.count).join(", ")
          : "Nothing packed"
      }</span></div>
      <div class="card-body">Anyone can reach into this mid-fight. Once it's gone, it's gone.</div>
    </div>`, "pack");

  setSceneHtml(html, [
    makeChoiceButton("Choose a destination", () => {
      state.musterStage = "destination";
      render();
    }, "positive"),
    makeChoiceButton("Back to camp", () => {
      state.musterStage = null;
      state.mode = "explore";
      saveToLocalStorage(); render();
    })
  ], handlers, holds);
}

// FUNCTION: renderDestinations
// Tapping a destination opens a BRIEFING first — what's known
// about the place and what's been seen there — rather than
// committing straight from the list.
function renderDestinations() {
  if (state.destinationPreview) { renderDestinationBriefing(); return; }

  const isMorning = state.timeOfDay === "morning";
  const handlers = {};
  let html = "";

  if (!isMorning) {
    html += panel("Too late in the day",
      prose("An expedition is a full day's work — out at first light, back after dark. There's no point starting one now."),
      "warning", "danger");
  }

  const cards = Object.keys(dungeons).filter((dungeonId) => {
    // A dungeon can gate on a story flag — the Descent stays
    // invisible until the arch has actually been found.
    const d = dungeons[dungeonId];
    // The Sounding Floor appears only once there's something to
    // call back into it.
    if (d.requiresBeatenBoss && !isArenaAvailable(state)) return false;
    const req = d.requiresFlag;
    return !req || state.flags[req] === true;
  }).map((dungeonId) => {
    const dungeon = dungeons[dungeonId];
    const known = state.dungeonKnowledge[dungeonId] || { visits: 0, seenHostiles: {} };

    let chips = tag("a full day", "", "clock");
    if (known.visits > 0) chips += tag(`${known.visits} visit${known.visits === 1 ? "" : "s"}`, "", "eye");
    else chips += tag("never explored", "accent", "warning");

    if (isMorning) {
      handlers["dest:" + dungeonId] = () => {
        state.destinationPreview = dungeonId;
        render();
      };
    }

    return `<div class="card ${isMorning ? "available" : "locked"}"${isMorning ? ` data-action="dest:${dungeonId}"` : ""}>
      <div class="card-head"><span class="card-title">${icon("arrowRight")}${esc(dungeon.name)}</span></div>
      <div class="card-body">${esc(dungeon.blurb)}</div>
      <div class="card-foot">${chips}</div>
    </div>`;
  }).join("");

  html += panel("Where to?", cards, "arrowRight");

  setSceneHtml(html, [], handlers);
}

// FUNCTION: renderDestinationBriefing
// Everything the colony actually KNOWS about a place — which
// grows as you explore it. A first visit is deliberately thin;
// hostiles only appear here once you've actually met them.
function renderDestinationBriefing() {
  const dungeonId = state.destinationPreview;
  const dungeon = dungeons[dungeonId];
  const known = state.dungeonKnowledge[dungeonId] || { visits: 0, seenHostiles: {}, roomsSeen: {} };

  let body = prose(dungeon.description);

  body += statRow("clock", "Time", "A full day");
  body += statRow("eye", "Previous expeditions", String(known.visits));

  const roomsSeen = Object.keys(known.roomsSeen || {}).length;
  body += statRow("home", "Mapped",
    known.visits === 0 ? "nothing yet" : `${roomsSeen} of ${Object.keys(dungeon.rooms).length} areas`);

  // The dungeon's GIMMICK is known from the outset — it's the
  // sort of thing scouts and rumor would report — but its
  // specifics only matter once you're inside.
  body += `<div class="card-body">${icon("star")}<strong>${esc(dungeon.gimmick.name)}</strong> — ${esc(dungeon.gimmick.description)}</div>`;

  // The arena has no wildlife to report — it lists what you can
  // summon instead.
  if (dungeon.arenaOnly) {
    const beaten = getBeatenBosses(state);
    setSceneHtml(
      panel(dungeon.name, prose(dungeon.description)
        + statRow("clock", "Time", "A full day")
        + statRow("warning", "Can be called back", String(beaten.length)), "home", "accent")
      + panel("Waiting", beaten.map((id) => card(monsters[id].name,
          `<div>${monsters[id].health} health. Drops its materials again; almost no gold.</div>`,
          { icon: "warning", state: "hostile" })).join(""), "warning"),
      [
        makeChoiceButton(`Go down to ${dungeon.name}`, () => departFor(dungeonId), "primary")
      ]);
    return;
  }

  const seen = Object.keys(known.seenHostiles || {});
  let hostileHtml;
  if (seen.length === 0) {
    hostileHtml = prose(known.visits === 0
      ? "Nothing is known about what lives there. That is its own kind of warning."
      : "Nothing hostile encountered so far.");
  } else {
    // Intel reveals in stages as you kill more of them. A name
    // first, then rough numbers, then exact ones, then what it
    // actually does — so a briefing on a familiar enemy reads
    // very differently from one on something you've only glimpsed.
    hostileHtml = seen.map((monsterId) => {
      const m = monsters[monsterId];
      const level = getIntelLevel(state, monsterId);
      const knownBehaviour = getKnownBehaviour(state, monsterId);
      const knownLoot = getKnownLoot(state, monsterId);
      const kills = state.monsterKills[monsterId] || 0;

      let body = "";
      let chips = "";

      const progress = describeIntelProgress(state, monsterId);

      if (level === 0) {
        body = `<div>Seen, not yet fought. Nobody can tell you much.</div>`;
        chips = tag(kills > 0 ? `${kills} killed` : "no intelligence", "", "lock");
      } else if (level === 1) {
        const rough = m.hp >= 24 ? "heavily built" : m.hp >= 14 ? "solid" : "slight";
        const hits = m.strength >= 5 ? "hits hard" : m.strength >= 3 ? "hits about as expected" : "hits lightly";
        body = `<div>${rough}, and ${hits}.</div>`;
        chips = tag(`${kills} killed`, "", "sword");
      } else if (level === 2) {
        body = `<div>Well documented by now.</div>`;
        chips = tag(`${m.hp} HP`, "", "heart") + tag(`${m.strength} attack`, "", "sword")
          + tag(`${m.defense} defense`, "", "shield") + tag(`${m.dexterity} dexterity`, "", "boot")
          + tag(`${kills} killed`, "", "star");
      } else {
        // LEVEL 3+ — what makes it change what it does, which is
        // the thing that actually helps you fight it.
        body = `<div>You know these well enough to predict them.</div>`;
        chips = tag(`${m.hp} HP`, "", "heart") + tag(`${m.strength} attack`, "", "sword")
          + tag(`${m.defense} defense`, "", "shield") + tag(`${m.dexterity} dexterity`, "", "boot")
          + tag(`willpower ${m.willpower}`, "", "shield");
        (m.skills || []).forEach((s) => {
          if (skills[s]) chips += tag(skills[s].name, "accent", "arrowRight");
        });

        if (knownBehaviour && knownBehaviour.length > 0) {
          body += `<div class="intel-section"><span class="intel-head">${
            icon("eye")}What sets it off</span>`;
          knownBehaviour.forEach((line) => {
            body += `<div class="intel-line">${esc(line)}</div>`;
          });
          body += `</div>`;
        }

        // LEVEL 4 — the spoils, listed last because they are the
        // least useful thing to know in a fight.
        if (knownLoot && knownLoot.length > 0) {
          body += `<div class="intel-section"><span class="intel-head">${
            icon("pack")}What it carries</span>`;
          knownLoot.forEach((row) => {
            body += `<div class="loot-row">
              <span class="loot-name">${esc(row.name)}</span>
              <span class="loot-amt">x${esc(row.range)}</span>
              <span class="loot-bar"><span class="loot-fill" style="width:${
                Math.round(row.chance * 100)}%"></span></span>
              <span class="loot-pct">${Math.round(row.chance * 100)}%</span>
            </div>`;
          });
          body += `</div>`;
        }
      }

      if (progress) {
        chips += tag(`${progress.kills}/${progress.next} toward better intel`, "", "eye");
      }
      return card(m.name, body, { icon: "warning", state: "hostile", footer: chips });
    }).join("");
  }

  const buttons = [
    makeChoiceButton(`Set out for ${dungeon.name}`, () => {
      if (state.party.length === 0) {
        setSceneHtml(
          panel("Alone", prose("You don't fight — you direct people who do. With nobody beside you, whatever is out there simply happens to you."), "warning", "danger"),
          [
            makeChoiceButton("Go anyway", () => departFor(dungeonId), "danger"),
            makeChoiceButton("Back", () => render())
          ]);
        return;
      }
      departFor(dungeonId);
    }, "primary")
  ];

  setSceneHtml(
    panel(dungeon.name, body, "arrowRight", "accent") + panel("Known hostiles", hostileHtml, "warning"),
    buttons
  );
}

// FUNCTION: departFor
function departFor(dungeonId) {
  state.musterStage = null;
  state.destinationPreview = null;

  // Cohesion RESETS each expedition — every outing is its own
  // performance, starting from how well this particular group
  // knows you and each other.
  state.cohesion = computeStartingCohesion(state);
  // Recovery during the expedition can't exceed where it began.
  state.expeditionCohesionCeiling = state.cohesion;
  state.expeditionActive = true;

  // Dungeons are their own mode now, not map locations — the run
  // owns where you are from here until you turn back.
  beginRun(state, dungeonId);
  state.mode = "dungeon";

  onLocationChangeHooks.forEach((hook) => hook(state));
  saveToLocalStorage();
  render();
}
