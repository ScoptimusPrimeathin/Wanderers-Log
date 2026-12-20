# Wanderer's Log — Design Document

**Cache version:** v119
**Last updated:** this push

A text-based colony-management RPG, built as an offline-capable PWA.
You lead a small expedition that landed on an uninhabited island to
dig into its ruins, and decided to stay.

---

## FOR AN AI CONTINUING THIS PROJECT

Read this section first.

**Architecture rule:** `data/` = pure content. `systems/` = logic and
rules. `ui/` = screen rendering (presentation only, no rules).
`game.js` = the render router plus shared UI plumbing (`setScene`,
`setSceneHtml`, `makeChoiceButton`, `orderButtons`, `render`).
`ui.js` = the component library (panel/card/bar/tag/icons).
`combat.js` = the combat engine.

`game.js` was split at v32 — it had reached 2,900 lines. Screens now
live in `ui/screens-colony.js`, `-party.js`, `-combat.js`, `-dungeon.js`,
`-menu.js`. They must load AFTER `game.js` and BEFORE `main.js`.
Adding content (a monster, building, skill, dungeon, NPC) should require
editing ONLY a `data/` file. If you find yourself editing a system to add
content, the system is probably missing a generalization.

**Load order matters.** All scripts share one global scope (no modules).
`index.html` defines the order: data → ui.js → combat.js → game.js →
systems/ → main.js. Systems set their own `state` defaults at load time.
`main.js` runs last and actually starts the game. Cross-file function
calls are fine as long as they happen at *runtime*, not at load time.

**Critical process warning.** This codebase has repeatedly had edits
*silently fail* — a find-and-replace whose target string didn't match
because an earlier edit had already changed it. The tool reports success
and nothing happens. At least four shipped bugs came from this
(`renderDebug`, `renderBondChart`, `renderWellbeing`, the Dire Wolf loot
table, `startCommission`'s busy guard). **Always `grep` to confirm an
edit landed, and run the test harness before claiming something works.**

**Test harness pattern:** concatenate all JS into one file, run it in a
Node `vm` context with a stubbed DOM, and expose internals via
`this.__name = name` appended at the end. See any prior session's
commands for the exact shape.

**Cache busting:** every push must bump `CACHE_NAME` in `sw.js`, or the
service worker serves stale files and changes silently don't appear.

---

## CORE LOOP

1. **In camp** — talk to people, assign colony projects, set ordinances,
   craft, manage development.
2. **Muster an expedition** — pick who comes (party cap starts at 2),
   pick a destination. Costs a full day; only launches in the morning.
3. **Explore a dungeon** — room-by-room, gathering, triggering events,
   with escalating random encounters.
4. **Return at night** — the party disbands back to their jobs.
5. **Sleep** — a new day fires production, consumption, project progress,
   trait decay, and recruit arrivals.

---

## MAJOR SYSTEMS

### Time (`systems/time.js`)
Four periods: morning, noon, dusk, night. Time only advances on
*notated* actions — nothing passive. `sleepUntilMorning()` jumps to the
next morning. Crossing into morning fires `onNewDayHooks`, which is the
backbone for every daily system. Entering dusk recomputes NPC evening
locations once (not per-render, to avoid flicker).

### Stats and skill scaling — CHANGED AT v38
Stats are **health, strength, defense, dexterity, accuracy, willpower**
(was maxHp/attack/defense/speed/accuracy/resolve). A combatant's `hp` is
the CURRENT value; `health` is the cap.

Skills no longer carry a flat `power`. Every skill has an `effects` LIST,
applied in order, where each effect names the stat it scales from and a
multiplier: `{ kind: "damage", scalesFrom: "strength", scaling: 1.1 }`.
Damage grows with the character rather than staying fixed.

**Effects layer.** One ability can damage, heal from that damage, and
debuff. `lifesteal` reads the damage that effects ABOVE it dealt, so
order matters. Effect kinds: damage, heal, lifesteal, buff, debuff,
revealIntent. See `drainingStrike` and `sweepingArc` in data/skills.js
as worked examples.

**Targets are RELATIVE TO THE ACTOR:** enemy, allEnemies, ally, allAllies,
self. "allAllies" means the caster's OWN side — an enemy using a group
heal helps the other monsters. Never hard-wire these to
`state.combat.allies`.

**Resource mismatches fail safe and loud.** `canHoldResource` gates every
cost, generation, drain and burn. A wolf draining heat, or a Blacksmith
draining supply, still deals its damage — that ONE effect does nothing,
logs "Nothing in X can hold it", and NEVER substitutes another resource.
The editor warns about this at authoring time (`collectWarnings`).

**drain / burn** move a share of damage into any resource:
`{ kind: "drain", fraction: 0.4, into: "heat" }` converts 40% of damage
dealt into heat; `burn` strips a named resource from the target.

**Costs and generation are LISTS** — a skill can consume and restore
several resources at once.

### Combat UI (`ui/screens-combat.js`)
Portrait-first. Turn queue strip across the top, enemies in a wrapping
row with their telegraphed intent, a command bar, then the party as
tappable cards. Tapping an ally who ALREADY has an order calls
`clearOrder` (refunding the point) and reopens the menu, so orders are
changeable rather than locked in for the round.

**WARNING, learned the hard way:** `getTurnOrder` returns WRAPPER entries
(`{side, ref, name, key, sluggish, speed}`), not raw combatants.
`entry.ref` is the actual object. Reading `.hp` or `.npcId` off the entry
silently no-ops the ENTIRE round — this shipped once and made "Resolve
the round" do nothing but advance the counter.

### Elements (`data/elements.js`, `systems/elements.js`)
Six elements in a cycle plus Gloom. Effectiveness is 1.5x / 0.6x.
**Only monsters have a defensive element.** Characters deliberately do
not — a patchwork set built from whatever you've killed lately would
give an incoherent affinity nobody could reason about. Armour still
matters defensively through per-element `resistances` (flat, can be
negative), which stack cleanly from mixed gear.

**Attack element comes from the WEAPON**, resolved by `getAttackElement`
in priority order: the skill's own `element` if it declares one,
otherwise the equipped weapon's, otherwise plain. So every ordinary
swing carries whatever you're holding, and an Ember Brand is fire
regardless.

**Conditions and reactions are the point.** An elemental hit that
triggers nothing leaves its condition behind (Tide -> Soaked, Ember ->
Burning...). An element landing on a conditioned target fires a REACTION
from `ELEMENT_REACTIONS`, and reactions with `chain: true` catch every
other combatant carrying that condition. Storm into three Soaked enemies
is a three-target kill. That setup-then-payoff loop is what makes target
order and turn order matter.

### Commander abilities (`data/commander.js`, `systems/command.js`)
What YOU do rather than what you order. They cost COHESION and **no
command point** — deliberately, because cohesion already gates how many
command points you get (1 / 2 at 40 / 3 at 75). Spending it therefore
costs you orders in LATER rounds, which is the anti-hoarding tension
without needing an extra rule. Charging a point as well would make them
strictly worse than an order and nobody would use them.

Limited to one per round so a large pool can't be dumped at once.
Gated by player-tree nodes via `requiresNode`.

### Bond chains
When an ordered ally acts immediately after another ordered ally they
have a bond of 12+ with, their action gains a multiplier (1.15x rising
to a capped 1.35x). This makes WHO you order matter as much as what, and
gives the bond system a tactical use beyond starting cohesion. Ally
cards show a "chains" cue when the pairing would trigger.

### Skill ranks
A node with `maxRank` can be invested in repeatedly; `getNodeRank`
multiplies its `bonuses` and `personalEffects`. Cost escalates per rank.
A node can gate on `requiresRank: { nodeId: 2 }` rather than mere
ownership, so depth is a real alternative to breadth. Milestone
thresholds were doubled to match the larger point sink.

### Combat pacing
`startCombat` opens on mode `encounter` (a brief banner showing what you
face, intel-gated) rather than the board. `resolveRound` queues
`state.playback`, which replays the round one line at a time before
returning — `returnMode` is set AFTER `checkCombatEnd` so a killing blow
lands on the results screen.

### Creature behaviour rules (`data/behaviours.js`, `systems/behaviour.js`)
A rule is WHEN something is true, THEN do this. Checked in order, first
match wins, falls back to the plain `skills` list. Supersedes `phases`,
which could only express "gets desperate".

```js
behaviour: [
  { id: "punishGuard", when: "targetIsGuarded",
    skills: ["shellBite"], targeting: "guard",
    say: "It shifts toward whoever stepped forward." }
]
```

**REGISTRY-DRIVEN.** `behaviourConditions` and `behaviourTargeting` in
data/behaviours.js define both the engine AND the editor form — each
condition carries its own label, help text and optional `valueField`.
Adding a condition there makes it appear in the creature editor with no
editor code changes. 11 conditions, 6 targeting modes.

A malformed rule is caught and skipped rather than taking the fight
down. `say` fires once per fight per rule.

### Editor list fields
Lists support reordering (arrows) and a `summarize` hook that renders a
plain-language read-back of each entry — an author should never have to
parse their own data structure to check whether a rule says what they
meant.

### Creature phases
A monster can declare `phases: [{ belowHealth, skills, announce }]`.
`getActiveSkillPool` swaps its skill list when worn down and announces
the shift once. Order phases most-wounded first.

### Universal actions & interception
Four skills marked `universal: true` are available to everyone regardless
of class: Strike, Brace, Intercept, Steady. They plus any gear-granted
skill live in a collapsed "Basics & gear" group so they don't bury the
class skills that are the real decision most rounds.

**Intercept** registers its guard when ORDERED, not when it resolves —
otherwise a slow interceptor would be useless and "protect this person"
would silently depend on initiative. `redirectTarget` routes every enemy
attack through the guard table; guards clear at end of round.

### Combat (`combat.js`, `systems/command.js`, `systems/ai.js`)
**You are the conductor, not a fighter.** You have no HP. Each round:
enemies telegraph intent → you spend command points on orders →
everyone resolves in one unified initiative order (both sides, by speed).

- **Cohesion** — party-wide, 0–100. Sets your command points (1/2/3).
  Resets at the start of each expedition to a value computed from your
  standing with the party plus their bonds with each other. **Recovery
  is capped at the departure value**; penalties are uncapped.
- **Order potency** — commanded actions hit ~1.15x+ harder, so ordering
  is always worth doing.
- **Override cost** — ordering someone against their instinct costs
  cohesion, shown before you commit. The core round-to-round tradeoff.
- **Undirected allies act on personality** via five hidden AI stats
  (aggression, self-preservation, ally sense, discipline, volatility)
  derived from traits. Relationship feeds discipline.
- **Sluggish** debuff forces a combatant behind all enemies in initiative.

### Encounters (`systems/encounters.js`)
Encounters are **built from a threat-point budget**, not picked at
random. Budget = base + party size + average level, multiplied by room
`dangerMultiplier`, dungeon gimmick multiplier, and 0.65–1.5x variance.
Each monster has a `threat` cost. Verified scaling: 1 member/lvl1 → ~12
budget (always a single monster); 3 members/lvl10 → ~43 (packs of 3–4).

Each dungeon sets `budgetCap` (a hard ceiling regardless of party
strength, so early zones stay easy on revisit) and `maxEnemies` (4-8).

**Rare quarry** (`isRare`) rolls separately at ~4%, is never budgeted,
and flees with a per-round chance — a race, not a fight. Fleeing yields
nothing and reports as `escaped`, not victory.

**Enemy skills** are defined in `data/skills.js` exactly like ally
skills — `data/monsters.js` only lists skill IDs. Both sides share one
resolution path in `performSkill`. Enemies use the same 6-stat line as
allies (hp/attack/defense/speed/accuracy/resolve).

### Day report (`systems/dayreport.js`)
Anything happening in a new-day hook that the player should know about
calls `reportDayEvent(state, kind, text)`. The sleep screen shows them.
This exists because illness, finished projects and daily production were
all happening silently — the player would discover an NPC was sick only
by noticing they were unavailable.

**Load order matters:** dayreport.js must load BEFORE any system that
reports into it.

### Sleep (`renderSleep` in `ui/screens-menu.js`)
Two stages: confirm, then a report of the night — per-person HP recovery
plus everything in the day report. `rollSleepQuality` gives a variable
amount and a chance of a genuinely good night, both scaling with housing
and defenses (roughly 14% base, 38% with full housing).

### Armour (`systems/equipment.js`, `data/armorskills.js`)
**Multi-slot.** An item declares `slots: [...]`. Most claim one; oversized
pieces claim several (the Wolfhide Longcoat takes upperOuter AND
lowerOuter). Equipping fills every claimed slot with the same item id and
returns anything displaced to stores. `getWornItems` deduplicates, so a
two-slot piece counts its stats ONCE — anything summing bonuses must go
through it.

Slots: weapon, head, upperOuter, upperInner, lowerOuter, lowerInner,
feet, accessory.

**Armour skills are a SEPARATE pool from skill trees.** Tree skills are
actions a character learns; armour skills are conditions true while worn.

They STACK ADDITIVELY — three pieces carrying Focus Up gives Focus Up 3
and triple the effect. `getArmourSkillLevels` counts them; `maxLevel`
caps each so nothing scales forever; a completed set can grant a level
of its own. Percentage effects (listed in `PERCENT_EFFECTS`) are stored
as fractions and multiply AFTER flat bonuses. Read via
`getArmourEffect(state, npcId, "<effect>")`. Wired into: damage taken,
wounded-strength scaling, accuracy, pack slots, cohesion drain, ambush
odds, and overnight rest.

**Warping.** Crafted armour has a chance (22% falling to ~10% with
workshop level, never zero) of coming out warped — stats SHIFT rather
than being lost, so a bad roll is a niche item, not a waste. One warp
(`inspired`) is rare and strictly good. Warped variants are registered as
their own item id (`base__warpId`) and persisted, so identical warps
stack rather than each craft producing a unique snowflake.

**Armour affects TOWN WORK too**, and this does NOT create a
swap-two-sets problem — an NPC on an expedition doesn't work that day
(projects, commissions and XP all skip anyone in `tookOutToday`), so a
person is either fighting or working, never both. Gearing someone for
their trade competes with taking them exploring at all, which is a
roster decision rather than a wardrobe one.

Work effects deliberately change how work BEHAVES rather than adding
flat output: shorter builds (`projectSpeed`), fewer spoiled crafts
(`warpResist`), materials handed back (`materialRecovery`), faster
commissions and tome-writing. A percentage effect must be added to
`PERCENT_EFFECTS` or it renders as a raw decimal.

**Set bonuses** (`armourSets`) escalate at piece thresholds and can grant
an armour skill at the top tier.

**The gear screen** (`renderArmourMenu`, mode `armour`) is the Monster
Hunter style equipment box: every slot, every active skill with level
pips and its real numeric effect, set progress, and stat totals showing
the gear contribution. Equipping happens here. The picker warns before
committing when a piece spans slots or would displace something.

### The backpack (`systems/backpack.js`)
A shared, capped store of consumables packed before departure. Anyone in
the party can draw from it mid-fight; ordering someone to use an item
costs a command point and boosts its effect, same as a skill. Undirected
allies reach for it only when someone is below 40% health AND their
self-preservation or ally-sense is high enough — a reckless character
keeps swinging. Emptied back into stores on returning to camp.

### Pronouns (`systems/profile.js`)
Stored as a set id, not a display string. `describeWith(npcId, template)`
fills `{They} {are} {their} {them} {themselves}` and conjugates for
singular/plural, so authored text reads correctly for anyone.

### Availability (`systems/availability.js`)
ONE function answers "can this NPC act, and why not" — sickness,
outings, demanding projects, injury. Every other system asks
`isAvailableForWork` / `isAvailableForExpedition` rather than
inventing its own busy-check (which is how NPCs got double-booked
repeatedly in earlier versions). Illness rolls daily, worse when
food has run out.

### COHESION — settled
Cohesion RESETS at the start of each expedition to a value computed from
your standing with the party plus their bonds with each other
(`computeStartingCohesion`). It does not persist between expeditions and
does not regenerate on its own. Within a run, recovery is capped at the
departure value. So the muster-screen number is the ceiling for the day.

### LESSON: use data-action, not a parallel event path
Condition explanations were broken across THREE attempts because they
used `data-hold` + addEventListener — a second event system built
alongside the `data-action` + onclick path that every other control in
the game uses and that demonstrably works. They are now data-action.
When something interactive does not respond, check whether it is on the
standard path before debugging the element.

Second lesson: the information was hidden behind an interaction at all.
Active conditions are now listed in an ALWAYS-VISIBLE "In play" panel
during combat, with what each does, which element sets off its reaction,
whether that reaction spreads, and who is carrying it. Tapping any chip
opens the full six-condition guide. The round's central decision should
never require a discovery gesture to read.

### Explain-on-tap (`data-hold`)
An element with `data-hold` and NO `data-action` responds to a plain
CLICK as well as a long press. Long press alone is undiscoverable with a
mouse and proved unreliable across browsers; a chip that exists only to
be explained should simply be clickable. Such elements get a dotted
underline so they read as tappable.

On touch, `[data-hold]` also needs `-webkit-touch-callout: none` and
`user-select: none`, or iOS hijacks the press for text selection.

### The arena (`soundingFloor` in data/descent.js)
Its OWN dungeon, not a floor of the Descent. As a floor it sat in the
floors array, so `descend()` could walk into it and `getDeepestReached`
counted it as progress. It appears as a destination only once a boss has
been beaten (`requiresBeatenBoss`), holds nothing but beaten bosses, and
`getEncounterChance` returns 0 there outright.

### Bosses and gated rooms
A room can declare `guardedBy: "monsterId"`. Arriving starts that fight
and keeps doing so until `state.flags[monsterId + "Felled"]` is set,
which `checkCombatEnd` sets for anything flagged `isBoss`. A room point
can gate on `requiresFlag`, so the Greenwood arch can't be examined —
and the Descent therefore can't be reached — until the Thornwarden is
beaten.

### Layered dungeons — The Descent (`data/descent.js`)
A dungeon is either FLAT (a `rooms` object) or LAYERED (a `floors`
array). `getFloor()` resolves either, so the map, encounters and
movement never branch on which. `state.run.floor` tracks depth; rooms
are marked seen as `floor:roomId` so two floors can reuse an id.

A room with `descends: true` offers the stair down. Each floor carries
its own `encounterTable` (with `budgetCap`), optional `gimmick` and
`zones`, so tone and difficulty move together — measured 30 budget at
depth 1 rising to 69 at depth 5.

**Progression shape:** depths 1-3 are plain earth and familiar
creatures, so the player learns the systems on legible ground. Depth 4+
stops being a cave (hanging islands, a refracting cavern). The
strangeness is the reward for descending, and it arrives only once the
fundamentals are second nature. A dungeon can gate on `requiresFlag` —
the Descent is invisible until the Greenwood's arch is found.

### Dungeons (`systems/dungeon.js`, `data/dungeons.js`)
Premade room layouts with x/y grid coords for an auto-filling map.
Knowledge persists across expeditions (rooms mapped, hostiles seen).
Rooms may have a `point` (interactive; gather or examine) or a `trigger`
(fires on arrival). **Zones** apply shared properties to groups of rooms;
they stack and overlap, later zones winning, and a room's own value beats
its zones'. **Hidden exits** (`hiddenUntil: "flagName"`) are invisible on
the map and in the exit list until the flag is set — absent, not greyed. **Gathering points restock every expedition, in all
dungeons.** Encounter pressure rises each step without a fight and
resets after one.

Gimmicks are per-dungeon rules: Greenwood is *Open Ground* (0.8x
encounter budget); First Hall is *Lightless* (cohesion drain per step,
1.15x budget).

### Colony
- **Districts** (`systems/districts.js`) — wings of the colony, founded
  with gold. Descriptions are generated from average building level with
  `{slot}` tokens filled by individual buildings, plus automatic
  standout/lacking callouts when there's a 2+ level spread.
- **Buildings** (`systems/buildings.js`) — levels are HIDDEN from the
  player; they see a changing name. Sub-upgrades gate behind a minimum
  level. Effects are read by name via `getBuildingEffect`.
- **Projects** (`systems/projects.js`) — building takes gold, days, an
  assigned crew of the right class, and optionally monster materials.
  **Progress stalls on any day a crew member was on an expedition.**
  One job per NPC at a time (projects and commissions cross-check).
- **Production** (`systems/production.js`) — buildings with a `passiveX`
  effect produce daily. Declare the effect on the building and add it to
  `PASSIVE_OUTPUTS`; no other code needed.
- **Ordinances** (`systems/ordinances.js`) — governance choices with
  tradeoffs. Food Distribution sets per-person consumption and a global
  relationship-growth multiplier.

### People
- **Traits** (`systems/traits.js`) — three permanence tiers: `unique`
  (one per character, permanent, distinct styling), `core` (starting,
  permanent), `acquired` (temporary; fades unless reinforced, hardens
  after enough reinforcement). Caps of 4 positive / 4 negative acquired.
  **An NPC always keeps at least one negative trait.**
- **Relationships** (`systems/relationships.js`) — five tiers. **Raw
  numbers are never shown**; only tier crossings are reported.
  Trait multipliers by source (gift/conversation/combat/commerce/quest),
  clamped between 0.25x and a cap that rises with your regard for Wren.
- **Bonds** (`systems/bonds.js`) — NPC-to-NPC, stored per sorted pair.
  Feeds starting cohesion. Viewable as one person's perspective.
- **Schedules** (`systems/schedules.js`) — work hours come from
  `schedule`; dusk/night come from personality (high ally-sense → tavern),
  defaulting to home. Home is the barracks until Housing is built.
- **XP** (`systems/npcxp.js`) — passive trickle for working, bonus for
  finishing projects/commissions, normal for combat. Levels grant a
  skill point plus stat growth = class rate × personal modifier.
- **Recruitment** (`systems/recruitment.js`) — premade candidates with
  hidden unlock conditions and a daily arrival roll. They wait at the
  Port; meeting them merges them into the live `npcs` object.

### WHERE TO EDIT MILESTONE EFFECTS
`MILESTONE_EFFECTS` at the bottom of `systems/milestones.js`. That table
is the single place defining what each milestone mechanically DOES.
Numeric ones are read via `getMilestoneEffect(state, name, fallback)`;
on/off capability reveals are checked with `libraryHas(state, id)`
directly in the UI that hides behind them.

### Per-day flags: who clears them
A flag consumed by several new-day hooks (`tookOutToday`) is cleared in
`systems/dayend.js`, which registers LAST. It used to be cleared inside
the commissions hook, which runs at position 6 — so the projects hook at
position 12 always read an empty list and **projects never advanced**.
Rule: whoever CONSUMES a per-day flag never clears it.

### Hiring (`systems/hiring.js`)
Random port arrivals are gone. A candidate becomes KNOWN when their
conditions are met, and is then sent for deliberately from the command
tent: costs gold, takes days, no roll. Waiting you chose and can see the
end of, rather than waiting on RNG. The **port is now a building** that
starts as bare shingle — until it is built, nobody can cross at all.

### Screen guards
Every screen that depends on a lookup (`characterSubject`, `craftDetail`,
`state.run`, `state.location`, tree subject) bounces to a safe mode when
that lookup fails rather than throwing. Stale saves and interrupted
flows produce exactly this state, and a blank screen is worse than a
wrong one.

### Gathering minigames (`systems/minigames.js`)
A timing check that decides how well a work site pays. Yield still comes
from the SITE's development; the check supplies a 0.6x-1.5x multiplier.

**No animation loop.** The marker is moved by a CSS keyframe of known
duration; on tap, `readMarkerPosition` derives where it must be from
elapsed time. The screen renders once per attempt, not per frame, and
stays accurate if the page stutters.

Three types (quarry / woodlot / forage) differ in sweep speed and round
count. **A skip option always exists** at the poorest rate — nobody
should have to play a minigame they dislike to play the rest of the game.

### Crafting & discovery (`systems/discovery.js`)
A recipe declares its `workshop` (which building shows it) and a
`rarity`. It stays HIDDEN until at least one of its materials has been
seen; unknown materials render as `?????`. A forge that lists everything
in the game teaches nothing — one that grows as you bring things home
makes each drop a reveal.

The crafting screen is shared by every workshop: categories (Weapons /
Armour / Accessories / Consumables), search, ready/missing filters,
rarity dots, element icon in the name, and a detail view showing stat
changes, affinity bars and granted armour skills whether or not you can
currently make it. Adding a shop needs no new screen — just recipes
tagged with its `workshop`.

### Advanced trades (`systems/classchange.js`)
Previously there was no reason to change class or learn a second one.
Advanced trades give the banked-class system a purpose: depth in one or
two ordinary trades is the KEY to something that isn't ordinary.

`getMastery(state, npcId, classId)` counts nodes unlocked plus ranks
invested, LIVE OR BANKED — so mastery survives changing trade, and the
banking system finally pays off.

**Each needs TWO OR THREE ordinary trades**, and the combination has to
mean something — there is deliberately no advanced trade for every
pairing. Emberwright (blacksmith + miner: ruin-iron behaves like the
rock it came from), Augur (listener + quartermaster: a feeling becomes a
method once you keep records), Wayfarer (hunter + quartermaster +
forester), Hearthkeeper (chef + farmer).

**`combatOnly: true`.** Advanced trades have short strong trees and NO
town effects or milestones. Ordinary trades stay the colony's economic
layer, so there is always a reason to keep somebody in one and no reason
to rush past them.

**They CARRY their prerequisites.** `getCarriedClasses` /
`getCarriedResources` / `getCarriedSkills` grant the skills and resource
pools of every prerequisite the person actually mastered — an
Emberwright who came through blacksmith and miner fights holding heat
AND grit, with both trees available. Combatants therefore have
`resourceMaxes` (per pool) as well as `resourceMax`. Two Emberwrights
who arrived differently play differently, which is what makes the
prerequisite path a build decision rather than a checklist.

NOTE: `canChangeClass` routes advanced trades through
`canLearnAdvanced` rather than `isClassUnlocked` — they gate on
per-person mastery, not a colony-wide unlock.

**`ADVANCED_TESTING = true` in systems/classchange.js bypasses every
gate.** Flip it to false for the finished game, at which point the
`requiresFlag` entries take effect and these should be tied to clearing
a floor.

The class-change screen shows progress bars toward each requirement, so
the path is visible long before it is walkable.

### The class ladder (`systems/classchange.js`, `data/buildings.js`)
Three classes are available from the start (`STARTING_CLASSES`); the rest
are taught by work sites. A building with `unlocksClass: {atLevel, classId}`
teaches that trade when it reaches that level. A building with
`requiresClass: {atLevel, classId}` needs someone actually practising it
before it can go further.

**Order matters and is deliberate:** build → unlocks role → role enables
the next tier. If the trade were required first there would be no way to
get the first practitioner. Currently: Quarry→Miner, Woodlot→Forester,
Farm→Farmer, each at level 2, gating level 3.

### Colony milestones (`systems/milestones.js`) — IMPORTANT
**Colony capabilities are NOT skill tree nodes.** They unlock
automatically once enough total skill points have been invested in a
trade — by anyone, ever, including progress banked from a class change.

Why: a colony capability only ever needs learning ONCE. As a tree node
it sat redundant in every additional same-class NPC's tree, and offered
nothing to someone switching into that trade after it was learned.
As a milestone, further investment goes toward the NEXT milestone instead
of a dead option, and two Quartermasters both contribute to the same total.

Skill trees therefore contain only: combat skills, stat `bonuses`, and
`personalEffects` (how good THIS person is at their own work — craft
quality, healing strength, project thrift). Nothing colony-wide.

Reaching a threshold only makes a tome AVAILABLE. Someone of that trade
must then spend `writingDays` at the library writing it, consuming
`materials`, and is completely unavailable while doing so. A library
building (level 1+) is required before any writing is possible.

Milestones codify into the library on completion, so every consumer keeps
asking `libraryHas(state, name)` unchanged.

### NPC profiles (`systems/profile.js`)
Separates what's TRUE about someone from what the PLAYER has learned.
`trueLikes`/`trueDislikes` drive gift reactions (1.6x / 0.4x) but only
enter `state.discovered` once actually given. Background entries unlock
at regard thresholds. `species` is hidden from the UI entirely until the
colony meets a non-human.

### Seasons (`systems/time.js`)
Four 28-day seasons: Thaw, High Sun, Turning, Long Dark. Birthdays are
`{ season, day }`; `isBirthday()` checks against the current date.

### The Library (`systems/library.js`) — IMPORTANT
Town/colony capabilities are **colony state, not per-NPC state.** When a
milestone fires, that knowledge is *codified* into `state.library`
permanently, crediting whoever currently practises the trade.

The fiction: they write it down, the tome stays on the shelf. The
mechanical consequence: colony capability survives the author changing
class, leaving the party, or dying. Ask `libraryHas(state, unlockName)`,
never "does anyone currently have this skill."

This is what makes **class change** safe. It also resolved the class-vs-
character-tree question: no character tree is needed, because the thing
that felt character-bound (town roles) is actually colony-bound — and
milestones are what stop it being redundantly re-offered.

Older saves are migrated once on load (`state.libraryMigrated`).

### Class change (`systems/classchange.js`)
Reassign someone's trade at the Library. Costs gold scaling with how
much they'd invested. Their old class's nodes and points are **banked**,
not destroyed — switching back restores them exactly. `npcs[].classId`
is rebuilt from data files each load, so the change is persisted
separately in `state.npcClassOverride` and reapplied at startup.

### Skill trees (`systems/skilltree.js`)
One unified renderer for the player and all companions via
`getTreeSubject()`. Auto-layout computes tier depth and x/y positions;
connectors are drawn as SVG beziers (each anchored only to its own two
endpoints — a shared-elbow version made unrelated nodes look connected).
Gates: `requires` (other nodes), `requiresCounter` (earned through play),
`requiresEvent` (hidden until a world flag is set).

### Crafting (`systems/crafting.js`)
Monster-Hunter-shaped: materials from kills, gated by building level.
`requiresForgeLevel` and `requiresBuilding: { tailor: 2 }`.

---

## IN-GAME CONTENT EDITOR

`systems/content.js` + `data/schemas.js` + `ui/screens-editor.js`.

Custom entries live in `state.customContent`, keyed by content type,
and are merged over the base globals by `applyCustomContent()` in
`main.js` at startup. A new id ADDS content; reusing an existing id
OVERRIDES it. Nothing downstream knows the difference.

**Live-bound inputs:** fields with `data-bind="path"` are real inputs
whose typing writes into the draft WITHOUT re-rendering (see
`setBoundValue` in game.js). Re-rendering mid-keystroke is what wipes a
field and steals focus — never call render() from an input handler.

**Schema field options:** `group` (section heading), `cols` (2 or 3 per
row), `help` (text under the field), `showIf: {key, equals}` (hide
irrelevant fields), `filter` (restrict a picker's pool).

**The editor has no per-type code.** It generates forms from
`contentSchemas`. To make a new type editable: add its global to
`CONTENT_TARGETS` in systems/content.js, add a schema entry. Done.

**The hard part, and how it's handled:** content fields holding
FUNCTIONS (a location's dynamic description, a dialogue choice's
`effect`) can't be authored in a form. Those use **effect descriptors**
instead — `{ type: "spendGold", amount: 15 }` — interpreted by
`applyEffectDescriptor`. Hand-written functions still work in the data
files for anything descriptors can't express. Add a new descriptor by
extending `EFFECT_TYPES` and its `switch` case.

**Not yet editable:** dungeons (room graphs need a spatial editor),
locations, districts, milestones, skill trees.

## UI CONVENTIONS

### VERIFY THROUGH REAL PLAY — the rule behind six silent bugs

A test that calls a system directly proves the system works. It does
NOT prove the game ever calls it. Energy payment, cost gating, tree
skill grants, shields and Links all passed direct tests while being
broken or unreachable in play. Test mechanics through `resolveRound`
with orders given the way the UI gives them (Link participants get NO
orders), and test tree skills by unlocking nodes and reading
`getUnlockedSkills`, never by calling performSkill on a skill id.

### Skill tree node schema

The engine reads `description`, `bonuses: {stat: n}`, `grantsSkill`,
`personalEffects`. The class redesigns were written with `blurb` and an
`effects` array; `normalizeSkillTrees()` in systems/skilltree.js
translates them at load. Either form works — prefer the engine form.

### Classes without a resource

The botanist has none. Combatants carry `resourceId: null` and
`resourceMax: 0`. Any code reading `cls.resource.x` must guard it.

### ENTRY ANIMATIONS — only on arrival
Every render rebuilds `innerHTML`, so any rule of the form
`#scene-text > * { animation: ... }` re-runs on EVERY tap. That reads as
the whole screen flashing, and it is worst in combat where a tap changes
one small thing.

All entry animations are scoped behind `.arriving`, which `setSceneHtml`
and `setScene` add ONLY when `state.mode` differs from
`state.lastAnimatedMode`. Never add an unscoped animation to
`#scene-text > *`.

The same code preserves `#scene.scrollTop` across redraws within a
screen — rebuilding otherwise resets a long screen to the top every time
you tap anything.



**Screen headers are automatic.** `setSceneHtml` prepends one from
`SCREEN_TITLES` (game.js), keyed by mode. To give a new screen a header,
add its mode to that map — a screen physically cannot forget its own
header, which is what keeps the game consistent as it grows. `null`
means deliberately headerless (the world map, combat, and the dungeon
each have their own dominant element).

**Visual language, applied globally in style.css:**
1. Hard diagonals — headers, buttons, cards and tags all carry a shear
   or notch. Nothing is purely rectangular.
2. Headers are solid colour blocks, not outlines.
3. Heavy wide-tracked uppercase for display type; normal weight and
   spacing for anything actually read as prose.
4. The accent fills, it doesn't tint.

**classifyLogLine (ui.js) must match what performSkill actually emits.**
It silently coloured nothing for several versions because it still
matched an older "(5)" damage format. If log colours look wrong, check
those patterns first.

**The notch belongs to CONTAINERS only** — panels, cards, buttons.
Anything nested inside one (tags, chips, gear slots, list rows) keeps
square corners via `clip-path: none`, or a card full of tags looks
frayed. Chips are colour-coded by KIND of fact: `.tag.cost` gold,
`.tag.time` blue, `.tag.worker` violet, `.tag.material` tan,
`.tag.upgrade` accent.

**Long press** — any element with `data-hold="key"` fires the matching
handler from setSceneHtml's FOURTH argument after 420ms. A drag cancels
it and the following click is swallowed, so holding never also taps.
`explain(title, text, returnMode)` is the standard response.

### VISUAL LANGUAGE — read this before touching style.css
The angular Persona geometry (sheared corners, triangle notches) was
REMOVED wholesale in v68. It read as sleek and urban, which is the
opposite of a salvage colony on a warm island. Do not reintroduce
`clip-path: polygon()` shearing.

The vocabulary now: **arches** (verandah openings), **scallops**
(awning edges under every panel header), **rope** (twisted-cord card
spines), **weave** (rattan texture), **pebbles** (fully rounded chips).
Nothing is a sharp diagonal; everything either curves or is tied.

**Per-section colour.** `#game[data-section]` is set from NAV_GROUP on
every render, and `--tab` / `--tab-soft` cascade to panel headers, card
spines, buttons, the status bar and the nav. Sea / coral / brass / palm
/ dusk for World / Party / Colony / Items / More. You can tell where you
are from the edges of the screen before reading a word.

**BACK is a header bar, never a bottom button.** `BACK_TO` maps each
mode to where it returns; nav roots have no entry and show no bar.
47 bottom Back buttons were removed — two ways out of one screen is
worse than one, and a Back button sitting among real choices makes
"leave" and "do" look identical.

**iPhone:** the nav uses `env(safe-area-inset-bottom)` and the status
bar `env(safe-area-inset-top)`, or they sit under the home indicator
and the notch.

### Themed chrome — the island vocabulary
Translated from CyberCode's cyberpunk language rather than copied:

| cyberpunk | island colony |
|---|---|
| corner brackets | rope lashings (`.lashed`) |
| circuit traces | woven rattan + wood grain |
| angular label tab | hanging signboard (`.slot-tag`) |
| neon glow | brass on deep teal |

All CSS gradients — no image assets, so it costs nothing to load and
recolours with the theme. Components in ui.js: `actionGrid` (two-column
tiles), `subTabs`, `taggedCard`, `callout`, `deltaRow`, `capacity`.

Use `actionGrid` for any flat list of peer choices; stacked full-width
cards waste enormous space on a phone.

### DIALOGUE — what plays do that prose does not
The failure to watch for is EVERY LINE BEING A FINISHED BIT: setup,
clause, wry payoff, repeat. That is a writer being clever through a
character rather than a person speaking, and it is the single thing
that most makes dialogue read as fake.

What actually works:
- Most lines are PLAIN. People say boring, functional things.
- Sentence length swings HARD. A four-word line next to a forty-word
  one is what makes either of them land. Measure spread, never a mean.
- The sharp line arrives ONCE; the flat lines around it make the room.
- People do not answer, they repeat themselves, they trail off.
- Stage business between quotes ("He does not look up.") characterises
  more than another clever clause would.

**A warning from experience:** the lint originally enforced an average
sentence length and a subordinate-clause FLOOR. Optimising toward those
produced a character who said everything in one long elegant sentence
every time — the measure caused the problem. It now checks spread,
shortest and longest, and treats short sentences as a tool not a fault.

### CADENCE — each character assembles a line differently
Distinct vocabulary is not enough. If every character's lines share one
SHAPE they all sound the same regardless of word choice. The default
that keeps creeping in is:

    "[statement]"   [stage business]   "[short coda]"

It is a good shape. It is not five characters' shape. `voiceCadences`
in data/voices.js gives each person a structural signature — where they
pause, how they join clauses, how they open and land — and the test is
whether you could identify the speaker with the name removed.

`lintCadence(npcId)` catches what is hardest to see by reading, because
each line looks fine alone: the share of lines using quote /
stage-business / quote, repeated opening words, and whether too many
land on a short beat.

**Also:** self-awareness is a LATE-tier move. "I've noticed I do that"
at mid friendship is insight where deflection belongs — "Sorry. Habit."
is what a person actually says.

### EXPRESSIVENESS — separate from regard tier
Regard decides WHICH tier's lines fire. Expressiveness decides how warm
the language is at every tier, and it does not change with regard.

| Level | At Wary | At Devoted |
|---|---|---|
| **Open** (Bram) | Already friendly | Effusive, unmistakable |
| **Measured** (Mira, Tom) | Polite, brisk | Plainly warm |
| **Guarded** (Wren, Fen) | Neutral, deflecting | Warm by their own standard only |

A guarded character's Devoted lines SHOULD read cooler than an open
character's Acquainted ones. Do not "fix" that.

**Why it matters:** the player never sees a regard number. Dialogue
carries it. So TIER-CROSSING LINES must be unmistakable regardless of
personality — they are the calibration that lets a player tell progress
from temperament. Steady-state lines can be as coloured as you like;
the crossing announcement must be plain.

### THE DISCLOSURE LADDER — the most important writing rule here
A stranger stating their own central insecurity is not characterisation;
it is a character sheet read aloud. At low regard a flaw is
DEMONSTRATED, never described.

- **Wary** — demonstrate the trait, never name it. The player should
  learn almost nothing and not quite notice why.
- **Acquainted** — still demonstrating, now aimed at the player.
  Warmth arrives as noticing, not as statement.
- **Friendly** — they notice their own habit, framed as an observation
  about the colony rather than a confession about themselves.
- **Close** — they can name it plainly. A line about someone's deepest
  insecurity belongs HERE, not at Wary.
- **Devoted** — the only tier where they volunteer something unprompted.
  That is the payoff of the arc.

`lintDisclosure(npcId)` flags tells ("never worked out whether", "the
truth is", "what frightens me") appearing below Close. Run it alongside
the voice lint after writing anyone.

### Voice profiles (`data/voices.js`, `systems/voice.js`)
Each character's prose signature as MEASURABLE traits — average
sentence length, fragment count, question rate, contraction rate,
connected-clause rate — not "write like author X", which collapses into
two obvious tics and makes everyone sound like the same impression.

`lintVoice(npcId)` measures dialogue against the profile and reports
drift. **This is what makes write-content-you-do-not-read workable:**
prose can be verified mechanically before anyone reads it. Run it from
the debug menu after writing.

Current signatures: Tom rambles in long connected clauses and never
asks questions; Mira speaks formally with few contractions and exact
qualifiers; Wren has the longest sentences and the highest question
rate, because deflection is the character.

**DIALOGUE: no clipped fragments.** Two- and three-word sentences
("I noticed." / "They do." / "Rusted through.") read as choppy and are a
recurring tic to watch for. People with ordinary communication skills
speak in connected clauses joined by conjunctions. Reserve fragments for
a character who is specifically bad at talking — and note that for
someone like Wren, whose whole skill is managing a conversation, clipped
speech actively contradicts the characterisation. Target: few or no
sentences under four words, average around 15.

**WRITING STYLE** (learned over three passes): concrete nouns over
summary, one specific sensory detail rather than three general ones,
and vary sentence length. But do NOT chop into fragments either —
"People drink it. Someone is always sick." is as mannered as the
flowery version, just in the opposite direction. Aim for connected
mid-length sentences with one short one for emphasis, not a staccato
run of them.
Do NOT end every description with a wry summarising clause ("...which
was either a comfort or an accusation"); that tic makes every location
sound like the same narrator. Show the thing; let the reader infer.

**Never print an internal key.** `humanize(key)` in ui.js maps effect
keys to readable labels (`restHeal` -> "Recovery when resting") and
falls back to splitting camelCase. Printing raw keys gave us
"RESTHEAL 5" in shipped UI.

**Buttons that advance the clock** get a `costs-time` class
automatically from their label, applied in makeChoiceButton — screens
don't mark it themselves.

Readability wins every conflict — this is a text game on a phone, and
geometry that costs legibility is wrong. Do NOT append another style
pass; edit the VISUAL SYSTEM block, or the rules will start fighting
each other the way three earlier passes did.


- **Two render paths:** `setScene()` for prose (dialogue, narrative),
  `setSceneHtml()` for structured panels. Pick per screen.
- **Components** live in `ui.js`: `panel`, `card`, `bar`, `tag`,
  `statRow`, `kvGrid`, `prose`, `logLines`, `traitChips`, plus 22 inline
  SVG icons that inherit theme color.
- **Actions happen where the information is.** Tap the thing itself —
  the ally card to order them, the project card to open it, the skill
  card to pick it. Do NOT put an action in a bottom button list when its
  information is displayed in a panel above; that forces scrolling past
  the very thing being decided on. Use `data-action` attributes wired
  through the `handlers` argument of `setSceneHtml`.
- **Complex actions get a confirmation screen**, not an inline commit —
  see `renderProjectPreview` and the class change flow. Bottom buttons
  are for navigation (Back/Leave) and final confirmation only.
- **Button order is enforced globally** by `orderButtons()`: leaving is
  always last, sleeping just above it.
- **Button variants** auto-detect from label text (Back/Leave → subtle,
  Pull back → danger, Engage/Build → primary).
- **Themes** are CSS variable sets swapped by class on `#game`:
  `theme-town`, `theme-forest`, `theme-dungeon`, plus `theme-menu`
  (a cool slate, deliberately unlike any in-world zone).
- **Menu is a pause.** Tapping Menu from any menu screen returns to the
  world (see `MENU_MODES`).

---

## KNOWN GAPS

- First Hall is not reachable — nothing connects the Greenwood's archway
  to it.
- Dead `expeditionTarget` fields remain on old forest locations.
- No way to sell or dismantle crafted gear.
- Only one ordinance category exists.
- Leisure/date locations are NOT built — the availability system supports
  the "outing" state but nothing sets it yet.
- No "class up" / tier-2 class promotions yet (class *change* exists).
- Housing has only one meaningful tier (home switches at level 1).
- Turn timer is built but dormant (`getTurnSeconds`); intended for a boss.
- Several town unlocks defined in skill trees are unwired:
  `cheaperProjects`, `cheaperDistricts`, `removeTraits`,
  `raisedAffectionCap`, `advancedCommissions`, `ruinsteelCommissions`.
- Equipment for head/lower/shoes slots exists but little sells it.


---

## Shell v2 (v103) — header / centre / nav

The five-tab bar and the header Back bar are gone. One grammar:

- **Header** (`#head`): line 1 = day · period · season left, gold + warnings right, hugging the ≡ button. Line 2 = where you are, danger chip when in a dungeon. `#party-line` under it in the field: name, health over Energy, coloured by the NPC's `colour`. The header never changes shape.
- **Centre** (`#scene`): the only scroller. Everything you *do* lives here.
- **Nav** (`#nav`): `#action-bar` (contextual buttons) + `#leave-btn`, the fixed slot on the right. Always red, always "leave this container". `paintButtons` pulls the first leave-type button (Back / Leave / Step away / Turn back…) out of the row and into the slot; if a screen supplies none, `BACK_TO` decides; inside the menu the slot closes the menu. Root of the world → slot disabled, still visible.
- **≡ menu**: `menu` mode, rows of two (Party / Colony / Items / Journal / Save / Settings). Screens, never places. Tapping ≡ again returns to `state.menuReturn`. `MENU_MODES` lists every screen reached through it; those show the screen title in the header and **not** in the scene.
- **Debt** (`systems/debt.js`): `state.debt {total, payment, dueDay, missed}`; collected on a new-day hook every 30 days; miss → +50% of payment as interest, 3 misses → `flags.collectorsComing`. Header warns at ≤5 days. Colony hub shows it first.

Rules: nothing but the leave slot is red in the shell. Buttons in `#action-bar` are for moving through the game (next, room, out); doing-things belongs in the centre as cards. Stage 2 (places tree) moves crafting / library / projects / hiring / muster into the world; stage 3 is the project backbone (PROJECTS-SPEC.md).

Fixed on the way: `game.js` wired `#menu-btn`, an element that did not exist, which threw on load and left the save-import handler unattached.


## Places tree (v104) — stage two

`data/places.js` declares `PLACE_TREE`: every camp location has a `parent` and a `kind` (root / district / building / room / site), optionally a `condition(state)`. `renderExplore` is driven by it:

- **Centre**: description, people here, "Here you can" (green), then what is *below* you grouped as Districts / Places / Outskirts / Inside.
- **Nav row**: at the root, Rest. Inside a **room**, Entrance + the sibling rooms (short names via `location.short`). Everywhere else, nothing.
- **Leave slot**: up one container. From a room it leaves the whole *building* ("Leave tent"), not the room.
- A location outside the tree (the legacy forest chain) still uses its `exits`.

Rooms are real locations declared in places.js; the command tent has the Map Table (projects), Ledger (governance) and Tally (production); the library has the Shelves (lore) and the Desk (reassign a trade). The Ruin Entry (`ruinGate`) is a site off the root; expeditions muster there, not at the hub. The port's actions now include Send for someone (hiring).

`state.returnTo[mode]` overrides `BACK_TO` for a screen opened from somewhere specific (a world action sets it to "explore"; Journal from the menu sets library → "menu"), so the slot always goes back to where you came from. The Colony screen is read-only and says where things get done.

Nav row layout: `paintButtons` lays the bar out as a **row** when there are ≤4 buttons with short labels (≤16 chars, no meta line), otherwise stacked. Screens don't declare it.


## Projects backbone (v106) — stage three

PROJECTS-SPEC.md, built. Both kinds share the rules:

- **One person, one thing.** `startProject(state, bid, kind, subId, workerId)` assigns exactly one worker (chosen on the preview; tap the Worker row to cycle). Jobs (`state.commissions[npcId]`) are per person already. Muster and `isAvailableForWork` see both.
- **No queueing.** `canStartJob` refuses with the reason and the day they free up.
- **Cancel keeps nothing.** `cancelProject` / `cancelJob`; the Colony → Work list arms on first tap, fires on second; a busy person's "Ask about the work" offers Stop the work. Day report line either way.
- **Confirm before commit.** Project preview shows Worker, Occupies-until, While-it-runs (blocksUse), If-cancelled. Job confirm (`__jobConfirm` dialogue node) shows cost, items used up, days, occupies, cancel, and where the output goes.
- **blocksUse.** `project.blocksUse` from `building.blocksUse` (boolean or per-level array) or `subUpgrade.blocksUse`; default true; the farm is false. A blocked building's location replaces its actions with a Work in progress panel.
- **Jobs are by trade.** `data/commissions.js` entries carry `trade` (classId) and `requirements {gold, items, buildingLevel, season, minRegard}`. The uniform dialogue menu adds "Ask about work" only when the person is at their workplace (`ctx.atWorkplace`) or already on something. Output goes to storage on completion; no collect step. Authored `commission`/`collect` dialogue nodes are no longer reached.
- `getAllWork(state)` is the one list, used by Colony → Work and the party cards.


## Reactions, pairs, exchanges (v107) — the NPC-GUIDE plumbing

- **Reactions** (`systems/barks.js`): a line with `react: "<trigger>"` fires from events and never as talk. Combat triggers (ownHit, bigHit, enemyFalls, allyHit, allyDowned, selfDowned, firstSeen, afterWin, linkFired) go into the combat log as `  Name: "..."`, at most one per person per round, with a chance per trigger (`BARK_CHANCE`). Town triggers (mustered, notMustered, newArrival, buildingDone, workDone, boatSighted, seasonTurn, returnedHurt, afterLoss) go into `state.heard` and show as "Around camp today" on camp locations, deduped per day. Variants cycle: the last-used line per (person, trigger) is avoided.
- **Work states**: contexts `workFirstDay` / `workPartway` / `workLastDay` / `workDone` (the morning after), plus `working`, `workTown`, `workJob`, `idleHands`. Built from `getAllWork` and `state.lastWorkDone`.
- **Pairs**: `about: npcId` needs the speaker to know them (bond ≥10 either way); `aboutType` the speaker's current bond type toward them; `with: npcId` needs them present; `aboutNew: {trade|trait}` matches a newcomer (arrived ≤7 days, `state.arrivalDay`) and may use `{name}`. `trade: classId` gates per-trade work comments.
- **Card quotes**: every NPC card on a location shows one idle line under the name, cached per period.
- **Exchanges** (`data/exchanges.js`, `systems/exchanges.js`): scripted trades between two present people with `place` tavern / camp / afterLink, optional directional `bond`, `minKnown`, `cooldown`, and `bit` rotation. Shown as an "Overheard" panel on a location (once per period per place) and appended to the combat log after a Link (falls back to `linkFired` barks).
- **Marie** is in (`data/npcs-marie.js`, loaded after voices): placeholder trade farmer, reactions, work-state lines, pair lines about Tom and Bram, voice profile. Her stall mechanic is pinned.
- Not wired yet: exchanges between dungeon rooms; `returnedHurt` on a wounded-but-victorious return; Tom and the other five have no `react` lines, so they are silent in combat until written.

## ASCII art (v108)

`data/art.js`. Plain ASCII only, never box-drawing (iOS mono lacks them). Panels are composited: `artBase` pads every row to 46; `artPlace(grid, sprite, x, y)` overlays with spaces transparent; `artHtml(rows, rowClass)` colours whole rows (ground / water / tree / wood). Sprites are 11×8 with one tell each; four slots across a field (`SLOT_X`). `getLocationArt(state, locationId)` returns the panel: the Landing grows with buildings (tent · fire pit→forge · crates→stall · well; palisade replaces the treeline); districts fill by level; buildings and sites have close-ups; rooms show their building's. Ground colour follows the season via `#game.season-*`. No people, ever. `renderExplore` draws the panel above the description.


## v109 — per-turn ordering, collectors, hunger, walkable buildings

**Per-turn ordering (Persona-style).** `combat.js`: `runTurn(state, entry, log)` is one slot; `endCycle` is the old round-end; `beginCycle` snapshots `getTurnOrder` into `state.combat.cycle {order, index}`; `advanceCombat` walks the order, running enemies and committed allies, and stops at the first standing ally without an order, setting `state.combat.awaiting`. Everything since the last decision accumulates in `state.combat.recent` ("Since your last order" on the board). `holdTurn` = an explicit brace. `hasActedThisCycle` gates Link participants: only people later in the pass can join, the person whose turn it is leads, and the Link fires on their slot immediately. `resolveRound` remains for headless tests only. The board shows acted / current / upcoming on the strip, highlights the person whose turn it is, and offers Attack · Skills & items · Link up · Hold · Pull back for them alone. Playback mode is no longer entered. The Listener "instant vs. in-order" pin is dissolved: everything happens on the turn it's chosen.

**Collectors.** `collectorsCome` (debt.js) fires in place of a collection when `flags.collectorsComing`: half the gold, 60% of the biggest pile, one made item; misses reset, debt doesn't. Second visit sets `flags.gameOver = "collectors"`; `renderGameOver` offers Start over.

**Hunger.** `state.hungerDays` counts consecutive short days (ordinances.js). Each costs regard with everyone (−1…−3), raises the illness roll (6% → +4%/day, cap 22%, availability.js), halves Energy recovery from day two (energy.js), reports, and fires `hungry` barks.

**Buildings as places.** `data/places-buildings.js` (loads after buildings.js) makes a location for tradingPost, waterSupply, housing, tailor (crafts), weaversHut, kiln, alchemist, farm, named and described by the building's current level, in the tree under its district, visible once built (the crates from day one). `spriteCloseup` gives each a panel. Standing at any building offers "Improve: <next level name>" which previews only that building.

## Art colour (v110)

Two tint layers, neither authored by hand. `artPlace` tags every cell it writes with the sprite's palette class (`SPRITE_TINT`: canvas, iron, awning, wood, stone, cloth, glass, crop…); `artHtml` emits one span per run of same-tinted cells, falling back to `GLYPH_TINT` by character (`~` water, `^` leaf, `( )` smoke, `,` crop, `#` iron, `$` gold, `o O` ember). Whole-row classes still win. Grids carry a parallel `.tint` array; copy bases with `artCopy`, not `.slice()`.

## v111 — Tom rewritten; character events wired; gift reactions

- **Tom** (`data/npcs-tom.js`, loaded after voices): 70 lines incl. 28 reactions, work states, pair lines about Marie/Bram/Mira, one trade-gated line (chef), five events on the Margret arc ending in `theFirstLine` (sets `flags.margretLetterSent`, the hook for Margret as a later NPC). Hostile lines gate at regard ≤ −5, not 0.
- **Character events** (`systems/npcevents.js`): `npc.events` are finally read. On arrival at a location (location-change hook, once per place per period) the first ready event for anyone present fires as mode `npcevent`: a scene with speaker lines in the person's colour and a Continue. Conditions: minRegard, location, timeOfDay, afterDay, season, requiresFlag, requiresEvent, otherNpcRegard. Firing marks `state.seenEvents[id]`, +3 regard, `setsFlag`, and a day-report line. `requiresProjectStalled` / `atWorkSite` (Marie's pin) never fire yet.
- **Gift reactions**: giving an item appends a `gifted` bark (or `giftedValuable` when value ≥ 12).

## v112 — Mira rewritten; Mira's Plan; rooms inherit their building's people

- **Mira** (`data/npcs-mira.js`): 57 lines across Wary / Warm / Devoted bands (regard gates), reactions, work states, a food-days line (`foodLow` context, `getFoodDays`), the Varley hook, five events: theProposal (sets `rationingProposed`), theSilence, theLedger (the backstory, said once), theApology, theThankYou. `startingRegard: -10`, honoured in `recruitToRoster`.
- **Mira's Plan**: a fourth Food Distribution option (`stretch: 0.75` on consumption), hidden until `flags.rationingProposed`; `renderOrdinances` filters options by `requiresFlag`.
- `getNpcsAtLocation` on a room returns the building's people, so events and cards work inside the tent and library.
- Header food warning now reads days ("food 2d") at ≤3 days.

## v113 — Wren rewritten (masks)

`data/npcs-wren.js`: 43 lines, each carrying `mask: liora | june | dimitri | elara | wren`. Masks are smooth; at Warm one Liora greeting gains narration; Wren's own lines gate on regard and include work states and silence. Pronouns stay they/them (the rewrite's drafts slipped into she; reverted). Five events: theImpression → theQuiet → theLetter → doneMyWay (needs `flags["finishedWork:wrenTheListener"]`, now set by both project and job completion for any worker) → theFirstFeeling. The masks are known at Devoted and sometimes used on purpose — tools, not a cure; the stress line at 48+ still reaches for "who'd handle this," and the last event ends "I'll still borrow theirs. But this one's mine." Mask share per regard band is her measurable (not yet linted).

## v114 — Bram rewritten

`data/npcs-bram.js`: 109 lines and five events, written to Scott's material and his grade of a 12-line sample (the rest unseen on purpose). Stance: holds himself to the kindness he thinks Helga expected of him, and treats every bad day as letting her down. Nouns: Helga (arc, explained only in the last event), the Moonlight, the Raid (shared, never resolved in a pool line); objects: the locket (his tell when he slips), the lamp. Events: twoJobs → theLamp → tomsTurn (needs Tom regard 10) → theBadDay → helga (95, day 45+, sets `bramToldHelga`; Scott's grief line verbatim). Cook lines gated `trade: "chef"`. Still recruitable (day 6, water supply), not a starter.

Engine: `combatBark(state, log, npcId, trigger, chance, vars)` fills `{key}` placeholders from `vars`; allyDowned passes `{ally}` (the downed ally's first name). Exchanges: Bram's bowl lines with Marie now have words. Tom's line about Bram updated ("always there to lend a helping hand"). Fixes: Marie's Fen line he → she; Wren header comments she → they; Marie header notes `trade` as built; DESIGN header cache version.

Known: `<Player>` is never substituted (no player name exists); it shows literally in Mira, Wren and Bram lines.

## v115 — skill-tree crash fix

- Opening the skill tree for anyone whose trade has no tree (Cook, Hunter, Physician, and the four advanced trades) threw in `renderSkillTree` (`Object.keys(undefined)`) and broke the screen. It now shows "There is no tree for <trade> yet." with the usual way back, and skips the Trade progress panel, which used to claim every practice had been written down.
- `getTreeSubject` drops fact rows with no value, so trades without a `role` no longer show "Role: undefined".
- Found by a random-tap run (about 2,400 taps over three new games) on v114; that was the only page error. Verified on v115: all 13 trades open their tree screen with no errors, the player tree opens, and two more random-tap runs found nothing.


## v116 — fixes from the first iPhone playtest

- **Line text can be a function.** `pickContextualLine` now resolves `text: (s) => ...` before returning, so every caller gets a string. Mira's food-days line printed its own source code on the Talk screen. Her two food lines also say "1 day", not "1 days".
- **Muster screen side effects.** The "In camp" cards probed availability by calling `addToExpedition` and then removing the person. That fired a `mustered` bark for everyone not picked (the Bram/Tom lines in "Around camp today") and put everyone in `tookOutToday`, so just opening the muster screen left nobody able to work a project that day. New `canAddToExpedition` does the checks with no side effects. `tookOutToday` is now set in `beginRun`, when the party leaves, so picking someone and standing them down costs nothing. The `mustered` reaction is stored in `state.musterSaid[npcId]` and shown on that person's "Going with you" card; it no longer goes into `state.heard`.
- **"Around camp today"** shows only at the root of the places tree (the main camp area), not in every camp building and site. A job board can show it later.
- **Worker "tap to change"**: only the label half of the row was wired, and only by string-replacing the HTML. `statRow(icon, label, value, tone, action)` takes an optional action and makes the whole row tappable; the project preview uses it.
- **Start-menu work button** reads "Ask" (was "Ask about work" / "Ask about the work"); button space is tight. The topic labels under Talk are unchanged.
- **Party hub**: the "Your own tree" tile is gone; the commander tree is reached through Growth, which lists "You" first. An odd last tile now spans the row.
- **iPhone safe areas**: `#game` no longer pads top and bottom. The header takes the top inset (so the strip under the status bar is header-coloured instead of page-coloured, which read as a gradient) and `#nav` already took the bottom inset, which was being counted twice and left an empty band under the buttons. `height: 100dvh` with `100vh` fallback.
- Verified (first batch) with Playwright at iPhone 13 size on the real index.html: Mira's food line renders as text over 60 renders with no `=>`; opening the muster screen leaves `tookOutToday` and `state.heard` empty; picking two people shows both reactions on their cards; tapping the worker value cycles Mira → Tom → Mira; "Around camp today" shows at the camp root only; no page errors.

## v117 — playtest batch 2

- **Attack picks a target** when more than one enemy stands: "Attack" opens the existing Choose-a-target screen for `strike` (with a Back). One enemy keeps the one-tap "Attack <name>".
- **Back goes one step.** `getOpenInnerView()` in game.js: when a detail is open inside a screen (recipe, gear slot, project preview, destination briefing, trade-change subject, a tree picked from the Growth picker), the leave slot closes that first instead of jumping to the screen before. Growth no longer skips its picker when only one companion exists (the picker is the way to "You").
- **Dungeon exit labels** come from the rooms' map coordinates, not the authored exit key. Eight Greenwood exits were authored with the wrong direction (e.g. Scree "west" to a room drawn south). Up/down stay as written.
- **Recipe workshop reason**: "Improve the forge to The Forge first (it is The Fire Pit now)." instead of "Needs The Forge." while standing in the place called The Forge.
- **Armour skills say exactly what they do**, with numbers per piece and the cap (Keen-Lined is "+3 Accuracy, per piece worn (up to 3 pieces)"; its old text described a different effect). Three effects did nothing and are now wired: `firstHitReduction` (Shock-Absorbing, first hit each fight, `state.combat.hitTaken`), `sluggishResist` (Surefooted, now 0.25 chance per level in `applyStatus`), `commissionSpeed` (Patient Hands, commission day progress).
- **Retreat vs wipe**: the result screen has four endings. "fled" is "You got out" (still in the field, Cohesion −8); "defeat" is "The party fell" (back at camp, night, run over, Cohesion −20).
- **Sickness**: `isSick(state, id)`. A sick worker now pauses their project and commission (both used to carry on). The illness report and the unavailability reason say what it means; talking to a sick person adds a plain line about it. New context `selfSick` (weight 6) for lines a writing round can add.
- **Improve tiles removed** from building screens. Upgrades are ordered from the Command Tent; the Map Table's action is now "Town improvements".
- **Button rows**: a row's label budget is 34 characters split across its buttons, so labels are no longer cut off ("Attac..."); dialogue always stacks so every person's menu looks the same.
- Debug editor: a stale entry with no type looped `render` forever (found by a random-tap run); fixed.
- Verified with Playwright at iPhone 13 size: recipe reason text; Back from a recipe returns to the recipe list, then to the forge; Scree's exit reads "south"; Attack with two wolves opens the target list and hits the chosen one; flee and wipe show their own headings; a sick worker's project does not advance, the project card shows "Paused: Tom is ill", and Tom's Talk screen says so; 2,000 random taps over four new games, no page errors.

## v118 — combat feedback, map navigation, People here

Scott's answers to the four proposals (20 Dec): show estimated damage and float numbers over targets; drop the "Ways on" list; put People here behind one card with what each person is doing. The element rework is parked as a later big-system item.

- **Damage estimates.** `estimateDamage(state, actor, skill, target)` in combat.js runs performSkill's sums over the full range of the random roll and returns `{ min, max }` after defense, before elements, resistances, reactions and shields (what the player can't know yet). `estimateVsEnemies` gives one range across the enemies standing. Shown on the one-enemy Attack button ("Attack Dire Wolf (3–6)"), on each Choose-a-target card, and in the skill list in place of the old pre-defense "about N". Checked against 400 real strikes: estimate 3–6, observed 3–6.
- **Floating numbers.** performSkill pushes `{ key, text, kind }` to `state.combat.floats` for every hit and heal; `floatsFor(key)` (ui.js) draws them over enemy cards and party-bar chips with a 1.6s rise-and-fade (`.dmg-float`, staggered 0.25s each). The fight screen clears them once drawn, so each number shows once.
- **Map navigation only.** The "Ways on" list is gone; adjacent rooms on the map pulse and are tapped to move, with a dashed line from your room to any unexplored neighbour and a "Tap a highlighted room" hint. A list remains only for an exit whose room has no map position. The map's JS cell size now matches the CSS (42px; it was 30 and the cells overlapped their gaps).
- **People here.** The location screen shows one card, "People here (n)" with first names; tapping opens mode `people`, where each card says what the person is doing (`describeActivity`): ill, with you, their project or commission with days left, talking with whoever they share this period's exchange with, at work in their trade, by the fire, winding down at night. A character can override per place with `npc.activities[locationId]` (string or function). Their opening line now appears only once you talk to them.
- Verified with Playwright at iPhone 13 size: the People card and list, Back returns to the place; no "Ways on" in the Greenwood; tapping an adjacent map cell moves the party; a strike shows "-3" over the wolf; 1,500 random taps over three new games, no page errors.

## v119 — class progression: Tier 0, per-class levels, promotion, medals

Spec: docs/CLASSES-SPEC.md (Scott's answers of 20 Dec). Not built yet: skill slots (the old advanced-trade carry, `getCarriedSkills`, still stands in), multi-rank/lockout tree writing, the remaining trees.

- **Tier 0 classes.** `warrior`, `explorer`, `medic` in data/classes.js: no class resource, two skills each (the first known from level 1, as for every class; the second is a root tree node), small trees in data/skilltrees.js (a skill node plus two ranked passives) and `CLASS_GROWTH` rows. The trees are placeholders and can be finished; real ones should outnumber the 19 points a class can earn.
- **data/promotions.js** (loads after classes.js): `PROMOTIONS[classId] = { tier, levels: { classId: n } }`, `MEDAL_FOR_TIER` (1 bronze, 2 silver, 3 gold), `STARTING_CREW`. Sets `classes[id].tier`. The tier split and every number are a proposal for Scott to grade; editing this table is all a change needs.
- **Per-class levels.** `state.classLevels[npcId][classId]`, `state.classXp[npcId][classId]`. `awardNpcXp` gives everything to the active class, caps at `CLASS_LEVEL_CAP` (20), and grants one tree point per level. `getNpcLevel` is now the overall level, 1 + every level gained in every class (Energy and encounter scaling read it). `getLevelStatBonus` sums each class's growth × its levels and keeps it after a switch (stats are permanent). `getClassGrowth` falls back to `classes[id].growth` multipliers on a baseline for trades without a `CLASS_GROWTH` row. `getActiveClassLevel`, `getXpProgress` (active class, `capped` at 20).
- **Switch and promote** (systems/classchange.js). `canChangeClass` returns `kind: "switch"` for a learned class or any Tier 0 class (free) and `kind: "promote"` otherwise. Promotion needs the levels, a medal of the tier (used up), the teaching building if one has `unlocksClass` for it (`getTeachingBuilding`), and the class's `requiresFlag`. `getPromotionRows` gives the requirement rows. No gold cost any more (`getClassChangeCost` returns 0). Never mid-expedition. `noticePromotions` puts "X has the experience to become a Y. It takes a Z." in the day report once, for people in the roster.
- **Starting crew and recruits.** `setupClassLevels(state)` runs from main.js after the save loads (and after an import). A new game puts Tom, Mira, Wren and Marie at Tier 0 with their story trade's prerequisites banked (Tom: Warrior 3 active, Explorer 2), one tree point per banked level waiting in that class, and `state.calling` recording the story trade. Later recruits arrive in their trade with its prerequisites banked (Odile: Physician 1, with Medic 6, Quartermaster 3, Explorer 3). An old save keeps every trade: the person's old level becomes their current class's level and the prerequisites are banked, so overall levels rise a little on load.
- **Fix:** `npcClassOverride` used to be reapplied when classchange.js loaded, before the save was read, so a changed trade reverted on every reload. It's now reapplied in `setupClassLevels`.
- **Medals.** Items `medalBronze`, `medalSilver`, `medalGold` (type `medal`). Monsters can carry `firstKillDrops`; the Thornwarden's is a bronze medal, on its first defeat only. Rooms can carry a `chest { id, name, item, flavor }` that opens once for the whole game (`state.flags["chest:<id>"]`, `openChest`); bronze chests on Descent floors 2 (Long Gallery), 3 (Flooded Hall) and 4 (the Chain), a silver one on floor 5 (the Spectrum). No gold source yet.
- **Classes screen** (mode `classchange`, Party → Classes, now always shown; also the library Desk). Pick a person; see the class now with its XP bar, the classes to switch to (with banked points), and every promotion sorted closest first, with requirement rows and "Tap to promote" when ready. Party cards and the character sheet show "Warrior 3".
- **Town work goes by the active class**, as before: Tom can't take forge jobs until he's promoted to Blacksmith, and the Listener-gated bond views wait for Wren's promotion. Flagged to Scott in the spec.
- Fixes on the way: the AI's utility score crashed for a class with no resource (`systems/ai.js`); the skill menu drew an empty resource bar ("null undefined/0") for classes with none; the tree screen said "the garden" as the resource for every class without one.
- Verified with Playwright on the real index.html at iPhone size: new game class setup for all seven characters; Classes screen through taps; promotion locked without a medal; Thornwarden drops one medal on the first defeat and none on the second; promotion uses the medal and banks Warrior's points; XP goes only to the active class and stops at 20; switching back is free; classes survive a reload; the Gallery strongbox gives a medal once; all six Tier 0 skills used in eight won fights; 40 days of sleeping; a v115 save loads with trades intact; 750 random taps. No page errors.

