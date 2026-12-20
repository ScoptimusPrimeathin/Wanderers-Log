// ===========================================================
// SYSTEM: SKILL TREES
// ===========================================================
// Tracks which nodes each NPC has unlocked and what those
// unlocks actually grant. A node can grant a combat skill, a
// passive stat bonus, OR a town-side benefit — mixing all three
// in one tree is the point, so investing in someone shapes both
// how they fight and what they can do for the colony.
// ===========================================================

// ===========================================================
// NODE NORMALISER — runs once at load
// ===========================================================
// Two node schemas exist in data/skilltrees.js:
//
//   ENGINE   { id, name, description, cost, requires,
//              bonuses: {stat: n}, grantsSkill, personalEffects }
//   DESIGN   { name, blurb, tier, cost, requires,
//              effects: [{ kind: "skill"|"stat"|"resourceMax", ... }] }
//
// The class redesigns were written in the DESIGN form, and the
// engine only reads the ENGINE form — so for a while none of
// those nodes granted their skill, applied their stat, or showed
// a description. Nothing errored; the skills simply could never
// be learned. This translates DESIGN nodes into ENGINE fields
// so both forms work, and any effect kind the engine does not
// know is left in place for the systems that read it by node id.
// ===========================================================
function normalizeSkillTrees() {
  Object.keys(skillTrees).forEach((classId) => {
    const tree = skillTrees[classId];
    Object.keys(tree).forEach((nodeId) => {
      const node = tree[nodeId];
      if (!node.id) node.id = nodeId;
      if (!node.requires) node.requires = [];
      if (!node.description && node.blurb) node.description = node.blurb;

      (node.effects || []).forEach((e) => {
        if (e.kind === "skill" && e.skillId && !node.grantsSkill) {
          node.grantsSkill = e.skillId;
        } else if (e.kind === "stat" && e.stat) {
          node.bonuses = node.bonuses || {};
          node.bonuses[e.stat] = (node.bonuses[e.stat] || 0) + (e.amount || 0);
        } else if (e.kind === "resourceMax" && e.resource) {
          node.bonuses = node.bonuses || {};
          const key = e.resource + "Max";
          node.bonuses[key] = (node.bonuses[key] || 0) + (e.amount || 0);
        }
      });
    });
  });
}
normalizeSkillTrees();

state.skillNodes = state.skillNodes || {};   // { npcId: [nodeId, ...] }
state.skillPoints = state.skillPoints || {}; // { npcId: number }

// FUNCTION: getUnlockedNodes
function getUnlockedNodes(state, npcId) {
  return state.skillNodes[npcId] || [];
}

function hasNode(state, npcId, nodeId) {
  return getUnlockedNodes(state, npcId).includes(nodeId);
}

function getSkillPoints(state, npcId) {
  return state.skillPoints[npcId] || 0;
}

function awardSkillPoint(state, npcId, amount) {
  state.skillPoints[npcId] = getSkillPoints(state, npcId) + (amount || 1);
}

// FUNCTION: getUnlockedSkills
// Which combat skills an NPC can actually use. Their class's
// FIRST skill is always available (the no-cost basic — this is
// what guarantees they can always act); everything else has to
// be unlocked from the tree.
function getUnlockedSkills(state, npcId) {
  const cls = classes[npcs[npcId].classId];
  if (!cls) return [];

  const available = [cls.skills[0]];

  getUnlockedNodes(state, npcId).forEach((nodeId) => {
    const node = skillTrees[npcs[npcId].classId] && skillTrees[npcs[npcId].classId][nodeId];
    if (node && node.grantsSkill && !available.includes(node.grantsSkill)) {
      available.push(node.grantsSkill);
    }
  });
  return available;
}

// FUNCTION: getNodeBonus
// Sums a named passive stat bonus across every unlocked node.
// Used for maxHp/attack/defense/speed and for resource caps.
function getNodeBonus(state, npcId, bonusName) {
  const tree = skillTrees[npcs[npcId].classId];
  if (!tree) return 0;

  let total = 0;
  getUnlockedNodes(state, npcId).forEach((nodeId) => {
    const node = tree[nodeId];
    // Scaled by RANK — a node at rank 3 gives three times its
    // listed bonus, which is the whole point of investing again.
    if (node && node.bonuses && node.bonuses[bonusName]) {
      total += node.bonuses[bonusName] * getNodeRank(state, npcId, nodeId);
    }
  });
  return total;
}

// FUNCTION: canUnlockNode
// A node is available when its prerequisites are met and the
// npc has the points. Returns a reason string when it can't, so
// the UI can explain rather than just greying out.
// FUNCTION: getNodeTier
// How deep a node sits in the prerequisite chain — 0 for roots,
// 1 for anything needing only roots, and so on. This is what
// lets the tree render as ordered rows instead of a flat list.
function getNodeTier(tree, nodeId, memo) {
  memo = memo || {};
  if (memo[nodeId] !== undefined) return memo[nodeId];
  const reqs = tree[nodeId].requires || [];
  const tier = reqs.length === 0 ? 0
    : 1 + Math.max.apply(null, reqs.map((r) => getNodeTier(tree, r, memo)));
  memo[nodeId] = tier;
  return tier;
}

// ===========================================================
// AUTOMATIC TREE LAYOUT
// ===========================================================
// Computes real x/y coordinates for every node so connector
// lines can be drawn between a prerequisite and what it leads
// to. Nothing is hardcoded — add, remove or re-link a node in
// data/skilltrees.js and the layout re-solves itself.
// ===========================================================

const TREE_NODE_W = 84;
const TREE_NODE_H = 62;
const TREE_GAP_X = 14;
const TREE_GAP_Y = 44;

// FUNCTION: layoutSkillTree
// Takes any tree object plus the ids that should be shown, and
// returns positions and links ready to render.
//
// The ordering pass is what keeps connectors from crossing more
// than they have to: each tier is sorted by the average
// position of its parents, so children sit under the nodes
// they descend from.
function layoutSkillTree(tree, visibleIds) {
  const memo = {};
  const tiers = [];

  visibleIds.forEach((nodeId) => {
    const t = getNodeTier(tree, nodeId, memo);
    if (!tiers[t]) tiers[t] = [];
    tiers[t].push(nodeId);
  });

  // Width is set by whichever tier is widest.
  let widest = 0;
  tiers.forEach((row) => { if (row && row.length > widest) widest = row.length; });
  const width = Math.max(1, widest) * (TREE_NODE_W + TREE_GAP_X) + TREE_GAP_X;

  const positions = {};

  tiers.forEach((row, tierIndex) => {
    if (!row) return;

    // Sort by mean parent x — children line up under their
    // prerequisites instead of landing wherever the object key
    // order happened to put them.
    if (tierIndex > 0) {
      row.sort((a, b) => meanParentX(tree, a, positions) - meanParentX(tree, b, positions));
    }

    // Centre the row within the overall width.
    const rowWidth = row.length * TREE_NODE_W + (row.length - 1) * TREE_GAP_X;
    const startX = (width - rowWidth) / 2;

    row.forEach((nodeId, i) => {
      positions[nodeId] = {
        x: startX + i * (TREE_NODE_W + TREE_GAP_X),
        y: TREE_GAP_Y * 0.6 + tierIndex * (TREE_NODE_H + TREE_GAP_Y),
        tier: tierIndex
      };
    });
  });

  // Links: one per prerequisite edge that has both ends visible.
  const links = [];
  visibleIds.forEach((nodeId) => {
    (tree[nodeId].requires || []).forEach((parentId) => {
      if (!positions[parentId] || !positions[nodeId]) return;
      links.push({ from: parentId, to: nodeId });
    });
  });

  const rowCount = tiers.filter((r) => r).length;
  const height = TREE_GAP_Y * 0.6 + rowCount * TREE_NODE_H + (rowCount - 1) * TREE_GAP_Y + 12;

  return { width: width, height: height, positions: positions, links: links, tiers: tiers };
}

// FUNCTION: meanParentX
// Average x of a node's already-placed prerequisites. Returns a
// large number for nodes whose parents aren't placed yet, so
// they sort to the end rather than to position zero.
function meanParentX(tree, nodeId, positions) {
  const reqs = (tree[nodeId].requires || []).filter((r) => positions[r]);
  if (reqs.length === 0) return 9999;
  return reqs.reduce((sum, r) => sum + positions[r].x, 0) / reqs.length;
}

// FUNCTION: treeLinkPath
// A smooth curve from the bottom of the parent to the top of the
// child.
//
// This used to be an orthogonal elbow (down, across, down) with
// every edge bending at the SAME height between two tiers. That
// was a real bug, not just a style choice: when several edges
// in one tier shared that height, their horizontal segments sat
// on one continuous line and visually fused into a single bus
// touching every node in the row — a node could look connected
// to a parent it didn't actually require (exactly what happened
// with Master Smith appearing to descend from Temper Work).
//
// A cubic bezier has no shared straight segment between
// unrelated pairs — each curve is anchored ONLY to its own two
// endpoints, so two edges can never fuse into a line that
// implies a connection that isn't in the data.
function treeLinkPath(from, to) {
  const x1 = from.x + TREE_NODE_W / 2;
  const y1 = from.y + TREE_NODE_H;
  const x2 = to.x + TREE_NODE_W / 2;
  const y2 = to.y;
  const bend = (y2 - y1) / 2;

  return `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`;
}

// FUNCTION: isNodeVisible
// Nodes gated behind an EXTERNAL EVENT stay hidden until that
// event fires, so the tree doesn't spoil content you have no
// way to pursue yet. Everything else is always visible, because
// seeing what you're working toward is the point of a tree.
function isNodeVisible(state, tree, nodeId) {
  const node = tree[nodeId];
  if (!node || !node.requiresEvent) return true;
  return state.flags[node.requiresEvent] === true;
}

function canUnlockNode(state, npcId, nodeId) {
  const tree = skillTrees[npcs[npcId].classId];
  if (!tree || !tree[nodeId]) return { ok: false, reason: "No such skill." };
  if (hasNode(state, npcId, nodeId)) return { ok: false, reason: "Already learned." };

  const node = tree[nodeId];
  const missing = (node.requires || []).filter((req) => !hasNode(state, npcId, req));
  if (missing.length > 0) {
    return { ok: false, reason: "Requires " + missing.map((m) => tree[m].name).join(", ") + "." };
  }
  // Counter gates: experience earned through play rather than
  // points spent, e.g. "has survived five fights".
  if (node.requiresCounter) {
    const counters = state.npcCounters[npcId] || {};
    const unmet = Object.keys(node.requiresCounter).filter(
      (k) => (counters[k] || 0) < node.requiresCounter[k]
    );
    if (unmet.length > 0) {
      const k = unmet[0];
      return { ok: false, reason: `Needs ${node.requiresCounter[k]} ${k} (has ${counters[k] || 0}).` };
    }
  }

  // Event gates: something has to have happened in the world.
  if (node.requiresEvent && state.flags[node.requiresEvent] !== true) {
    return { ok: false, reason: "Something has yet to happen." };
  }

  if (getSkillPoints(state, npcId) < node.cost) {
    return { ok: false, reason: `Needs ${node.cost} skill point${node.cost === 1 ? "" : "s"}.` };
  }
  return { ok: true };
}

// FUNCTION: unlockNode
// ===========================================================
// SKILL RANKS
// ===========================================================
// A node can be invested in repeatedly up to `maxRank`, each
// rank strengthening its bonuses. Some nodes gate on a
// PREREQUISITE RANK rather than mere ownership, so depth in one
// line is a real alternative to breadth across several.
// ===========================================================

state.nodeRanks = state.nodeRanks || {};

function getNodeRank(state, npcId, nodeId) {
  if (!hasNode(state, npcId, nodeId)) return 0;
  return (state.nodeRanks[npcId] && state.nodeRanks[npcId][nodeId]) || 1;
}

function getNodeMaxRank(state, npcId, nodeId) {
  const tree = skillTrees[npcs[npcId].classId] || {};
  return (tree[nodeId] && tree[nodeId].maxRank) || 1;
}

// FUNCTION: getRankUpCost
// Each rank costs more than the last, so the last point in a
// line is a genuine commitment rather than an afterthought.
function getRankUpCost(state, npcId, nodeId) {
  const tree = skillTrees[npcs[npcId].classId] || {};
  const node = tree[nodeId];
  if (!node) return 99;
  return Math.max(1, Math.round(node.cost * (0.6 + getNodeRank(state, npcId, nodeId) * 0.5)));
}

function canRankUp(state, npcId, nodeId) {
  const rank = getNodeRank(state, npcId, nodeId);
  if (rank === 0) return { ok: false, reason: "Not learned yet." };
  if (rank >= getNodeMaxRank(state, npcId, nodeId)) return { ok: false, reason: "Already mastered." };
  const cost = getRankUpCost(state, npcId, nodeId);
  if (getSkillPoints(state, npcId) < cost) return { ok: false, reason: `Needs ${cost} points.` };
  return { ok: true, cost: cost };
}

function rankUpNode(state, npcId, nodeId) {
  const check = canRankUp(state, npcId, nodeId);
  if (!check.ok) return false;

  state.skillPoints[npcId] = getSkillPoints(state, npcId) - check.cost;
  if (!state.nodeRanks[npcId]) state.nodeRanks[npcId] = {};
  state.nodeRanks[npcId][nodeId] = getNodeRank(state, npcId, nodeId) + 1;

  const reached = checkMilestones(state);
  state.pendingMilestones = (state.pendingMilestones || []).concat(reached);
  return true;
}

function unlockNode(state, npcId, nodeId) {
  const check = canUnlockNode(state, npcId, nodeId);
  if (!check.ok) return false;

  const node = skillTrees[npcs[npcId].classId][nodeId];
  state.skillPoints[npcId] = getSkillPoints(state, npcId) - node.cost;
  if (!state.skillNodes[npcId]) state.skillNodes[npcId] = [];
  state.skillNodes[npcId].push(nodeId);

  // Colony capabilities aren't granted by nodes any more — they
  // fire from accumulated investment in the trade. Spending a
  // point may have just crossed a threshold.
  const reached = checkMilestones(state);
  state.pendingMilestones = (state.pendingMilestones || []).concat(reached);

  return true;
}

// FUNCTION: getPersonalEffect
// How good THIS npc is at their own work — craft quality, healing
// strength, project thrift. Summed across their unlocked nodes.
// Distinct from getNodeBonus, which handles combat stats.
function getPersonalEffect(state, npcId, effectName) {
  const tree = skillTrees[npcs[npcId].classId];
  if (!tree) return 0;

  let total = 0;
  getUnlockedNodes(state, npcId).forEach((nodeId) => {
    const node = tree[nodeId];
    if (node && node.personalEffects && node.personalEffects[effectName]) {
      total += node.personalEffects[effectName] * getNodeRank(state, npcId, nodeId);
    }
  });
  return total;
}


// ===========================================================
// UNIFIED TREE ACCESS
// ===========================================================
// The player's tree and a companion's tree behave identically —
// same tiers, same prerequisites, same points. The only real
// differences are where the data lives and where the points are
// counted, so this adapter hides that and lets ONE renderer
// serve both. Adding a third kind of tree later means adding a
// branch here, not another screen.
// ===========================================================

function getTreeSubject(state, subjectId) {
  // Defensive: a missing or malformed subject should fall back
  // to the commander rather than crash the screen. This is the
  // kind of state a stale save or a mid-flow navigation can
  // produce, and a blank screen is much worse than a wrong one.
  if (!subjectId || (subjectId !== "player" && !npcs[subjectId])) subjectId = "player";

  if (subjectId === "player") {
    return {
      id: "player",
      kind: "player",
      name: "You",
      title: "Commander",
      subtitle: "Level " + state.commander.level,
      tree: playerTree,
      points: state.playerPoints,
      has: (nodeId) => hasPlayerNode(state, nodeId),
      canUnlock: (nodeId) => canUnlockPlayerNode(state, nodeId),
      unlock: (nodeId) => unlockPlayerNode(state, nodeId),
      facts: [
        ["Level", String(state.commander.level), "star"],
        ["Experience", `${state.commander.xp}/${state.commander.level * 10}`, "arrowUp"],
        ["Party limit", String(getPartyLimit(state)), "people"],
        ["Order potency", `${Math.round(getOrderPotency(state) * 100)}%`, "sword"],
        ["Read intent", ["None", "Partial", "Full"][getReadIntent(state)] || "Full", "eye"],
        ["Points", String(state.playerPoints), "star"]
      ]
    };
  }

  const cls = classes[npcs[subjectId].classId];
  return {
    id: subjectId,
    kind: "npc",
    name: npcs[subjectId].name,
    title: cls.name,
    subtitle: cls.role,
    tree: skillTrees[npcs[subjectId].classId],
    points: getSkillPoints(state, subjectId),
    has: (nodeId) => hasNode(state, subjectId, nodeId),
    canUnlock: (nodeId) => canUnlockNode(state, subjectId, nodeId),
    unlock: (nodeId) => unlockNode(state, subjectId, nodeId),
    facts: [
      ["Class", cls.name, "person"],
      ["Role", cls.role, "sword"],
      // No resource (the botanist) reads as her garden instead.
      cls.resource
        ? ["Resource", cls.resource.name,
            cls.resource.id === "heat" ? "flame" : cls.resource.id === "supply" ? "pack" : "eye"]
        : ["Resource", npcs[subjectId].classId === "botanist" ? "the garden" : "none", "star"],
      ["Standing", describeRelationship(state, subjectId), "chain"],
      ["Health", `${getNpcHp(state, subjectId)}/${getMaxHp(state, subjectId)}`, "heart"],
      ["Points", String(getSkillPoints(state, subjectId)), "star"]
    ].filter((row) => row[1] !== undefined) // trades without a role (Physician, Cook...) skip that row
  };
}

// FUNCTION: getAllTreeSubjects
// You first, then anyone on the roster — one list, one menu.
function getAllTreeSubjects(state) {
  return ["player"].concat(
    Object.keys(npcs).filter((id) => npcs[id].classId && state.roster[id])
  );
}




// FUNCTION: getKnownSkills
// Every skill this character can actually use: their class
// basics, anything their tree has granted, and anything their
// gear grants. Universal actions are excluded — everyone has
// those, so listing them tells you nothing about this person.
function getKnownSkills(state, npcId) {
  // Delegates to the carried-classes version, so an advanced
  // trade can draw on everything it was built from.
  if (typeof getCarriedSkills === "function") return getCarriedSkills(state, npcId);
  return getKnownSkillsLegacy(state, npcId);
}

function getKnownSkillsLegacy(state, npcId) {
  const npc = npcs[npcId];
  if (!npc || !npc.classId) return [];

  const found = (classes[npc.classId].skills || []).slice();

  const tree = skillTrees[npc.classId] || {};
  getUnlockedNodes(state, npcId).forEach((nodeId) => {
    const node = tree[nodeId];
    if (node && node.grantsSkill && found.indexOf(node.grantsSkill) === -1) {
      found.push(node.grantsSkill);
    }
  });

  getWornItems(state, npcId).forEach((itemId) => {
    const granted = items[itemId].grantsSkill;
    if (granted && found.indexOf(granted) === -1) found.push(granted);
  });

  return found.filter((sid) => skills[sid]);
}
