# Classes and promotion: spec (decided 20 Dec 2026). Wednesday scope BUILT in v119; see DESIGN.md "v119".

A class is **something a person has practised**. Everyone starts with the basics, gets better by doing them, and is promoted into a trade once they've done enough of the right things and have something that proves it. Nothing learned is ever lost. What limits a person is time and how many old skills they can bring along.

## The one backbone

```
class {
  id, name, tier: 0 | 1 | 2 | 3,
  requires: {                       // ALL must hold to promote into it
    levels: { classId: n },         // levels in earlier classes, e.g. { warrior: 3, explorer: 2 }
    medal: "common" | "rare" | ...,  // promotion material, used up on promotion
    building: { buildingId: n },    // optional: e.g. alchemist needs the alchemist's hut
    flag,                           // optional story gate
  },
  levelCap: 20,                     // TBD, see question 2
  growth: { health, strength, ... },// stats per level of THIS class (question 1)
  tree,                             // more nodes than the class can ever pay for
  skills,                           // what it teaches; learned for good
}

person {
  activeClass: classId,             // the one equipped now
  classLevels: { classId: level },  // every class they've ever had
  classXp: { classId: xp },
  slots: n,                         // external skill slots, starts at 0 or 1 (question 3)
  slotted: [skillId | passiveId],   // from any class they've levelled, never the active one
}
```

## Rules

- **Tier 0 is where everyone starts.** Three classes: **Warrior, Explorer, Medic.** The starting crew begin here. People who join later may start at Tier 0 or higher, depending on their background and on what the colony has unlocked by then.
- **Classes level by being used.** Fights give the most XP. The class a person is assigned also levels slowly in town, and town upgrades can raise that rate.
- **Promotion needs three things:** enough levels in the classes it requires, a promotion medal, and (for some classes) a building. Example: Blacksmith needs Warrior 3, Explorer 2 and a common medal. The numbers are placeholders.
- **Medals are rare by design.** The first one is story-gated: the first boss in the dungeon drops it. After that, medals come from rare drops and chests, with better rarities for higher tiers.
- **All 13 trades stay, and more may be added.** The advanced trades (Emberwright, Augur, Wayfarer, Hearthkeeper) stop being two trades blended together. Each becomes its own class at a higher tier, and its requirements are the classes that used to make it up.
- **Learned is learned.** Changing class never loses skills or levels. Leaving a class only means its skills stop being available, unless they're slotted.
- **External slots, shared across every old class.** You can slot skills and passives from any class you've levelled, up to `slots` in total (6 is the working ceiling). Slots start at 0 or 1 and rise through the skill tree, class level-ups, or rare items.
- **Trees can't be maxed.** Every tree has more nodes than its class can earn points for, so each person has to specialise. Time is the main limit, because levelling is slow on purpose.
- **Any character can work any class** (NPC-GUIDE Step 10). Lines tied to a trade stay optional extras gated with `trade:`.

## What exists already (v115) and maps onto this

- `systems/classchange.js` already **banks** a class's progress when someone leaves it and restores it when they return. That's "learned is learned", except that it tracks tree nodes, not levels.
- `classes[id].requires` and `getMastery` already gate the advanced trades by investment in earlier trades. This becomes `requires.levels`. Note: `ADVANCED_TESTING = true` is on, so the gate is currently open to everyone.
- `getCarriedSkills` already lets an advanced trade use its prerequisites' skills. That becomes slots, with the cap added.
- `unlockClass` already ties a trade to the building that teaches it. That becomes `requires.building`.
- `CLASS_GROWTH` in `systems/npcxp.js` already gives stats per level by class (option 1 of question 1). It's missing for the 7 trades that have no tree.
- The **Thornwarden** (Greenwood boss, guards the way into the Descent) exists and can drop the first medal.
- **What's genuinely new:** XP and levels per class rather than one level per person, the three Tier 0 classes, medals as an item type and their drop sources, and the slot screen.

## Where it appears

- **Party → person → Classes**: every class they've touched, its level out of the cap, what's needed to promote, and a Promote button once they qualify.
- **Party → person → Slots**: the slotted skills and passives, with the active class's own skills listed separately.
- **Day report**: "Tom reached Warrior 3." / "Tom can be promoted to Blacksmith once you have a medal."
- **Muster**: each card shows the active class and its level.

---

## Honest pushback

1. **The first medal has a home already, but only one.** The Thornwarden guards the arch between the Greenwood and the Descent, which fits "the first boss to enter the dungeon" exactly, so it should drop the first medal. It is the only boss in the game, though. Until dungeon depth adds more, the second and later medals can only come from chests and rare drops, so those sources need to exist in the same build. Otherwise the first promotion is also the last.
2. **"More nodes than points" multiplies the writing.** If a class caps at 20 levels with one point per level, a tree needs about 30 nodes to force choices. Across 13 classes that's around 400 nodes, and today there are about 60. This is the biggest cost in the whole plan. I'd cap points per class lower (for example 12 points against 18 nodes) and let rank-ups use the rest.
3. **Your starting crew are already their trades in the writing.** Tom made tools for the war and Odile is a physician. Starting them as plain Warrior or Medic is fine under the rule that anyone can work any class, but it reads oddly if Tom can't use a forge on day one. I suggest they start at Tier 0 with levels already banked to match their stories (Tom: Warrior 3, Explorer 2), so the first medal promotes him straight into Blacksmith. The player gets one promotion early that makes sense, and nobody starts as something their story says they aren't.
4. **Permanent stats from every class reward grinding every class.** If stats stay after you leave a class, the best move is to level everything for the stats. Slow levelling holds that back, so I don't think it's fatal, but it's the reason to keep per-level stats small.
5. **Passive town levelling can make the dungeon optional.** If an idle person levels while sitting in town, you can wait your way to promotion. Keep the town rate well below fight XP (a quarter or less) and make the upgrades raise it only modestly.
6. **Medic and Physician overlap, and so do Explorer and Wayfarer/Hunter.** That's fine if Tier 0 is the plain version and the trade is the specialist, but their skills need to be clearly different so Medic doesn't feel like a worse Physician forever.

## Decided (Scott, 20 Dec)

1. **Stats come from class level-ups**, and they're permanent. Each level of any class adds that class's growth.
2. **The cap is 20 levels per class, at one tree point per level.** To keep trees from being maxed: some nodes take several ranks, and (maybe) some nodes lock out others. Both are for tree writing; the engine already supports ranks.
3. **Starting slots: 1.**
4. **Skills and passives share one pool of slots.** If that isn't fun, split them later and give passives fewer.
5. **All XP goes to the active class only**, unless something (a town event, say) explicitly says otherwise.
6. **Medals come from chests for the whole game.** Rare drops, achievements and government quests can give them too, mostly in the mid and late game.
7. **Starting crew: Tier 0, with banked levels** that meet their story trade's requirements, so the first medal promotes them into it.

## Choices made in the build (Scott to confirm)

- **Switching between classes you've already learned is free** (town only, never mid-expedition). The old gold cost would have made levelling more than one Tier 0 class punishing. Promoting into a new class costs a medal and nothing else.
- **Town work goes by the active class.** Jobs, a building's "needs a Blacksmith" and the trade-gated lines all check what someone is right now. This means Tom can't take forge jobs until he's promoted, which makes the Thornwarden the gate to the first jobs. If that feels too slow early on, the alternative is letting town work use a person's story trade until they're promoted.
- **Later recruits arrive at their trade.** Bram arrives as a Cook and Odile as a Physician, with the levels behind those trades already banked, because they came to the island with those trades.
- **Medal rarities match tiers:** Bronze for Tier 1, Silver for Tier 2, Gold for Tier 3.

## Proposed tier split (for Scott to grade)

Rule of thumb: **Tier 1** is a hands-on trade you learn by doing, **Tier 2** needs a trade you already have plus study or a special place, and **Tier 3** needs a Tier 2 trade.

| Trade | Tier | Requires (placeholder numbers) | Why there |
|---|---|---|---|
| Blacksmith | 1 | Warrior 3, Explorer 2 | Scott's example. Muscle plus knowing where the metal comes from. Tom's trade. |
| Quartermaster | 1 | Medic 2, Explorer 3 | Packing for a trip is knowing the route and what people will need. Mira's trade. |
| Listener | 1 | Explorer 3, Medic 2 | Noticing (Explorer) and caring for people (Medic). Wren's trade. |
| Miner | 1 | Warrior 4, Explorer 1 | Mostly endurance. Also needs the quarry building (as now). |
| Farmer | 1 | Warrior 2, Medic 3 | Hard work and tending things. Also needs the farm (as now). |
| Hunter | 1 | Explorer 3, Warrior 2 | Tracking first, then the kill. |
| Cook | 1 | Medic 3, Warrior 2 | Feeding people is care. Kept at Tier 1 so it isn't locked behind the Farmer. |
| Botanist | 2 | Farmer 4, Medic 3 | Knowing what grows and what it does to a body. Also needs its building (as now). |
| Physician | 2 | Medic 6, Quartermaster 3 | A trained doctor, not a field medic. This also keeps Medic from feeling like a worse Physician. |
| Emberwright | 2 | Blacksmith 5, Miner 4, + ruin metal found | Two Tier 1 trades. |
| Augur | 2 | Listener 5, Quartermaster 4, + the standing stone seen | Two Tier 1 trades. |
| Hearthkeeper | 2 | Cook 5, Farmer 4, + ruin metal found | Two Tier 1 trades. |
| Wayfarer | 3 | Hunter 4, Quartermaster 3, Botanist 3, + ruin metal found | Needs the Botanist, which is Tier 2. |

Open for later: Scott mentioned an **Alchemist** class that needs the alchemist's building. It would fit Tier 2 (Botanist plus Physician). It doesn't exist yet. Tier 3 has only the Wayfarer, and no Gold medal source exists yet.

## Build order (sizes)

1. Per-class XP and levels, plus save migration: **M**. Every existing save has one level per person, which turns into levels in their current class.
2. Warrior, Explorer and Medic with basic skills and small trees: **M–L**.
3. Promotion: requirements, medals as items, the Classes screen: **M**.
4. Slots screen and the cap: **M**.
5. Medal drops: the Thornwarden's guaranteed drop plus chest and rare-drop sources: **S–M**.
6. The remaining trees, rewritten to the new cap: **L**, and done one class at a time per CLASS-LOG.md.

Built in v119: 1, 2, 3 and 5. Not yet: 4 (slots; the old advanced-trade carry still stands in for it) and 6.
