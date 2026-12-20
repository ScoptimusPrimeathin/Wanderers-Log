# Wanderer's Log — State of the Game

**Build v119 · 20 Dec 2026** (supersedes the v108 version of 29 Nov)

Goal, unchanged: a debt colony on an island with a dungeon at its centre. Two halves, Persona-style: walk the town, talk to people, order work, throw events; take a party into the ruins for monsters, puzzles, learning, treasure. Pay the collectors monthly, then in full, then something larger.

Verified on 13 Dec by loading the real index.html in a headless browser: it boots clean, the places tree walks, talk works, a per-turn fight with four people runs to the end with reactions in the log, and 180 days of debt clock behave as written (pay, miss, interest, collectors). Zero console errors.

---

## 1. A play session right now

You start at The Landing with 5 gold and 600 owed, 60 due every 30 days. You walk the places tree (districts → buildings → rooms), talk to whoever is there, order building work at the Command Tent's Map Table, and ask people at their benches for jobs. To go out, you muster a party (two people to start) at the Ruin Entry, explore room by room, fight and gather, and come home at night. Sleep moves work forward, eats food and checks the debt.

**The loop runs end to end. What it lacks is reasons** (Scott, 13 Dec — keep these in view when choosing what to build next):

1. **There's little to buy.** Gold has one real use, the debt.
2. **The dungeon has nothing new to show once you've cleared it.** Floors differ in numbers, not in kind.
3. **The town never asks anything of you.** No events, no requests, no personal projects.

---

## 2. Done since the v108 version

| | What | Build |
|---|---|---|
| ● | **Per-turn combat.** Each person is ordered when their slot comes up (`advanceCombat`); Links fire on the leader's slot. Listener pin dissolved. | v109 |
| ● | **Collector consequences.** Three misses → they come and take half the gold, 60% of the biggest pile and one made item. A second visit is game over. | v109 |
| ● | **Hunger.** Short days cost regard, raise illness, slow Energy recovery from day two, and fire `hungry` reactions. | v109 |
| ● | **Buildings as places.** Trading post, housing, tailor, weaver, kiln, alchemist, farm and water supply appear in their district once built, with close-up art and "Improve: …" for their next level. | v109 |
| ● | **Art colour.** Sprites and glyphs tint themselves; no hand-authored colour. | v110 |
| ● | **Tom rewritten.** 70 lines, 28 reactions, five events on the Margret arc. | v111 |
| ● | **Character events wired.** Fire on arrival at a place, once per place per period. Gift reactions. | v111 |
| ● | **Mira rewritten.** 57 lines across Wary / Warm / Devoted, 25 reactions, five events; Mira's Plan (a fourth food ordinance) unlocks from her first event. | v112 |
| ● | **Wren rewritten (masks).** 45 lines, 19 reactions, four borrowed voices plus their own, five events. They/them. | v113 |
| ● | **Bram rewritten.** 109 lines (about 60 reactions), five events on the Helga arc; locket tell; `{ally}` names in combat lines. Verified in a headless fight and event check. | v114 |
| ● | **Skill-tree crash fixed.** Trades with no tree (Cook, Hunter, Physician, advanced trades) used to break the tree screen; they now say there's no tree yet. Found by a random-tap run; nothing else turned up. | v115 |
| ● | **First iPhone playtest fixes.** Mira's food line no longer prints code; opening the muster screen no longer makes everyone speak or locks them out of project work for the day; picked people's reactions show on their muster card; "Around camp today" only in the main camp area; worker "tap to change" works on the whole row; "Ask" button; one way into the commander tree (via Growth); header covers the status-bar strip and the doubled bottom inset is gone. | v116 |
| ● | **Playtest batch 2.** Attack lets you pick a target; Back goes one screen; dungeon exits name the right direction; recipes say which upgrade they need; every armour skill states its numbers (three that did nothing now work); retreat and party wipe have their own result text; sickness pauses work and says so; no Improve tiles at buildings (Command Tent → Town improvements); button labels never cut off. | v117 |
| ● | **Combat feedback, map, People here.** Attacks and skills show estimated damage (after defense, before elements); damage and healing numbers float over the target; the dungeon moves by tapping the map (no "Ways on" list); People here is one card that opens a list saying what each person is doing. | v118 |
| ● | **Class progression.** Everyone starts as a Warrior, Explorer or Medic; classes level separately (cap 20, stats stay); promotion into a trade takes levels plus a medal (Thornwarden's first kill, four chests in the Descent); the starting crew have their story trade's levels banked. Classes screen under Party. Spec: CLASSES-SPEC.md. | v119 |

## 3. Where each system stands

**Built and working**
- **Shell and art.** Two-line header, one scroller, red leave slot, ≡ menu. ASCII panels grow with the colony and follow the season.
- **Town.** 15 buildings with upgrade paths, districts, 17 milestones, library, hiring at the port, one ordinance category (food distribution).
- **Projects.** One person one thing, confirm before commit, cancel keeps nothing, job output to storage. 5 jobs.
- **Debt, collectors, hunger.** As above.
- **Combat.** Per-turn orders, Energy and exhaustion, Links (with the Energy curve), bonus actions, cohesion, 14 bond types. Five classes playable: Blacksmith, Quartermaster, Listener, Miner, Botanist.
- **Dungeon.** Greenwood, First Hall, and the Descent (layered floors). Auto-filling map, gathering points, hidden exits, encounter pressure, 8 monsters, bestiary.
- **Crafting.** 16 recipes, discovery, gear with armour skills.
- **People.** Reactions, work states, pair lines, 9 scripted exchanges, character events, gifts. Marie, Tom, Mira, Wren, Bram done under the method.

**Partly there**
- 13 classes exist; 6 have skill trees, and Farmer's has nothing playable behind it. Chef, Hunter, Doctor and the four advanced trades have none.
- **Fen** (she/her, may be renamed): old lines, 0 reactions, 0 events. **Odile**: 5 events, 0 reactions. Both are silent in combat.
- The Descent's deeper floors (4+) aren't yet strange. No puzzles. Retreat is free.
- Unwired town unlocks in skill trees (`cheaperProjects`, `raisedAffectionCap`, and others). No selling gear. Leisure/date places don't exist. Housing has one real tier.
- Marie's stall mechanic (`requiresProjectStalled`) is authored but never fires.
- Old command-point code remains in `systems/command.js` with no caller.

**Designed or not started**
- Town events ("throw an event"). Nothing exists; needs a one-page spec first.
- Skill slots for skills from earlier classes (CLASSES-SPEC.md, build step 4), and trees for the remaining trades, rewritten to the 20-level cap.
- Depth progression: floors that differ in kind.
- Combat UI redesign, the endgame fight that replaces the collectors' game over, marriage, NPC↔NPC events.

---

## 4. What needs doing — in order

### Now — finish the cast
1. ~~Bram~~ done in v114 (Scott may do a dialog pass later). Next **Fen** (Scott may rename her: Fen/Wren too similar), then **Odile** (mostly reactions; her `allyDowned` / `selfDowned` lines matter most).
2. Then **stop writing characters.**

### Next — give the loop reasons (Scott chooses which first)
3. **Town events** (design first, both). What an event costs, who it needs, what it yields, where it's thrown from. Answers "the town never asks anything". Cook's "cater an event" milestone waits on it.
4. **Depth progression** (design first, Scott leads). Answers "nothing new once cleared"; prerequisite for rare resources meaning anything.
5. ~~Tier 0 jobs~~ built in v119 as Warrior / Explorer / Medic. Next for classes: Scott grades the tier split, then skill slots, then trees one class at a time.
6. **Things to spend gold on.** Not yet specced. Answers "little to buy". Could ride on 3 (events cost something) or the trading post.
7. Retreat cost, puzzles, points of interest that aren't fights (after 4).

### Later
8. Combat UI redesign (Scott's flowchart first).
9. Remaining class trees, or fewer if Tier 0 gates them.
10. Forge/crafting menu revamp (empty until drops seen, "?????", categories, element icons, filters).
11. Marriage, NPC↔NPC events, Marie's stall-to-boon.
12. The endgame fight that replaces the collectors' game over.
13. Creator/editor refresh (parked).

---

## World notes (Scott, 14 Dec — ideas, not built)

- Backstories should tie into the world, since the whole game is on the island. The government is the antagonist: passive early, more active later; near the end the world may come to the island.
- **The Raid**: one night when many places were raided; each character touched by it has their own theory. Never resolved in a pool line.
- Idea, parked: the war ended because the government ran out of money, which indirectly causes the game's events.
- Four characters already trace to the government (Tom, Wren, Mira, Bram). Fen and Odile should lean toward the island, the dungeon and the mystical.

## 5. Pinned (deliberately not doing yet)

Marie's stall mechanic · per-trade work comments (wait for Tier 0 jobs) · combat UI redesign · skill-tree overhaul · class×character skill-building · Farmer barn + animals · Cook build · Hunter's three questions · the endgame fight.

## 6. Small fixes waiting for the next build

- **Waiting on Scott:** the talk-menu layout. Menus differ by person (Bram, Fen and Odile still use hand-written start menus; button count changes the layout from a row to a stack). Scott likes Tom's stacked layout and has a rotating-options idea to explain before this is reworked.
- **Parked (Scott, 20 Dec):** element system rework. Big system change; do it as its own piece of work later, once there are fixed ways of interacting with elements.
- **Still open from the combat UI:** the button stack takes half the screen in a fight (five actions). Scott's rotating-options idea for menus may answer this too.
- **Writing:** nobody has lines for being ill yet (context `selfSick` exists). Candidate for each character's next round.
- **Unconfirmed on a real phone:** whether the v116 header change fully removes the gradient under the iPhone status bar. It can't be checked from the build machine.

- **Bug:** `<Player>` is never replaced; it shows literally in four Mira/Wren lines (and Bram's). There's no player name in the game yet. Decided (Scott, 18 Dec): the player enters a name at the start of a playthrough, once a game start exists. Keep the `<Player>` lines; not urgent until most of the game is done.

## 7. Docs and where they stand

| File | Status |
|---|---|
| STATE-OF-THE-GAME.md | This file. Current at v119. |
| CLASSES-SPEC.md | Decided 20 Dec; Wednesday scope built in v119. The Tier 1/2/3 split and all numbers are proposals for Scott to grade. Not built: skill slots, the remaining trees. |
| plans/PLAN-TO-WEDNESDAY.md | Plan of attack, 20–23 Dec: classes before trees, dungeon depth alongside. |
| DESIGN.md | Current. Build log runs to v119; some older sections predate per-turn combat. |
| NPC-GUIDE.md | Current method. |
| NPC-REWORK.md | Raw material and draft stances for Bram, Fen, Odile, as suggestions only (Scott is reworking the characters freely). Tom, Mira, Wren sections are history. |
| NPC-GUIDE.md, Step 10 | Any character can work any class; trade lines are optional extras gated with `trade:`. |
| BRAM-ROUND-1.md | Bram batch 1 and the feedback on Scott's material; history now. |
| bram.js | Bram, as built in v114 (identical to data/npcs-bram.js). |
| WRITING-ROUND-1.md | Tom, Mira, Wren round; graded and built (v111–v113). |
| PROJECTS-SPEC.md | Built in v106. |
| COMBAT-REDESIGN.md | Built in large part; status note at the top says what isn't. |
| CLASS-LOG.md | In the build zip, not the project folder. One class per entry. |
