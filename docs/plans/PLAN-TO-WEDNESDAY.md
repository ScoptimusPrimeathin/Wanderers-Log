# Plan of attack: now to Wednesday (20–23 Dec)

Starting point: build v114. You're right that it's already playable. I ran it through about 2,400 random taps across three fresh games and the loop holds: towns, talk, projects, muster, gather and fights all run with no dead ends. I found **one crash** (item 0).

Sizes: **S** = an hour or two of my build time. **M** = half a day to a day. **L** = more than a day. **You** = it waits on a decision or writing from you, not on me.

The main thing to know: **class progression decides how skill trees are built.** If I write the seven missing trees now and then you rework classes, most of that work gets thrown away. So classes come first, then trees. Dungeon depth doesn't depend on either one, so it can run alongside.

---

## 0. Fix the skill-tree crash: S, no dependencies

If you open the skill tree for someone whose class has no tree (Odile as Physician, for example), the game throws an error and the screen breaks. It will happen to anyone who becomes a Cook, Hunter, Physician or one of the four advanced trades. The fix is to show "No tree for this trade yet" in place of the tree. I'd do this first so it doesn't catch you in play.

## 1. Play it yourself for 30 minutes: You, today

You said you need to test it, and you should, because random taps find crashes but can't tell what feels flat. Note anything that bores you or confuses you. That list should beat this plan wherever the two disagree.

## 2. Decide class progression (Tier 0 jobs): You first, then M–L to build

This is the item that blocks the most. The docs say Warrior and Scavenger become Tier 0, with the five finished classes as prestige behind them, but nothing past that is decided. I need these answered, and each one is about a sentence:

1. Does everyone start as a Tier 0 job, and is the old starting class gone?
2. How does someone move from Tier 0 to a trade: by level, by a building, by a choice, or by an event?
3. Do the 13 trades stay, or do some merge or get cut? (Fewer trades means fewer trees to write.)
4. Do advanced trades (Emberwright, Augur, Wayfarer, Hearthkeeper) stay as "two trades combined"?
5. Is there a level cap, or a point budget per person?

Once those are answered I write a short CLASSES-SPEC.md (shaped like PROJECTS-SPEC.md) and build Tier 0. Depends on: your answers.

## 3. Skill trees: M per tree, after item 2

What exists: Blacksmith and Quartermaster are done. Listener has 8 nodes and needs review. Miner, Forester and Farmer have 5 thin nodes each, and Farmer has nothing playable behind its nodes. Cook, Hunter, Physician and the four advanced trades have no tree at all.

Two parts don't wait on item 2:
- **Wire the town unlocks that already exist:** S. Library and milestone unlocks like "The Colony Ledger" (cheaper projects) and "Deeper Understanding" (raised affection cap) are defined but do nothing in play. Hooking them up is small and makes the library feel worth using.
- **Review Listener:** S. It's already a starting trade, so it will probably survive any overhaul.

Everything else waits, so nothing gets written twice.

## 4. Dungeon depth: You to lead the design, then M per floor

Five Descent floors exist (Upper Workings, Long Gallery, Drowned Floor, Hanging Stones, Prismatic Cavern), plus Greenwood, First Hall and the arena. The problem is the one you named: floors differ in numbers, not in kind. The names promise more than the floors deliver. The Drowned Floor should feel drowned and the Hanging Stones should have no floor.

Proposal: one rule per floor that changes how you play it. For example, the Drowned Floor puts out fire skills and slows the heavy fighters, and the Hanging Stones has falls that split the party for a room. You pick the rules and I build them. A good Wednesday target is **floors 3 and 4 each getting one rule, plus one puzzle room.** Doesn't depend on classes, so it can happen while you think about item 2.

After this: retreat costing something (S) and rooms that aren't fights (M).

## 5. Gold sinks and town events: L, after Wednesday

These are the other two gaps in STATE-OF-THE-GAME.md ("little to buy", "town never asks anything"). They're the biggest of the lot and both need a design page first. I'd leave them until after Wednesday unless your playtest shows they're what hurts most.

## 6. Fen and Odile: waiting on you, no rush

Fen's rework is still yours to decide (her name, whether she's on a settler's contract, her flaws). Odile mostly needs combat reactions. Neither one blocks the plan above.

---

## Suggested order

| When | Me | You |
|---|---|---|
| Sun/Mon | Fix the crash (0), wire the town unlocks (3a), review Listener | Play 30 min (1), answer the 5 class questions (2) |
| Tue | Write CLASSES-SPEC.md and build Tier 0 | Pick a rule for floors 3 and 4 (4) |
| Wed | Build the floor rules and one puzzle room, ship the build, update the docs | Play it |

If you only get to one decision before Wednesday, make it the class questions, because that one unblocks the most work.

## Not planned until you ask

Combat UI redesign (waits on your flowchart), the endgame fight, marriage, NPC-to-NPC events, the forge menu revamp, and Marie's stall mechanic.
