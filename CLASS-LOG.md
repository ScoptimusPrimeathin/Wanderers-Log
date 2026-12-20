# Class Design Log

One class at a time, top down. Each entry records what the class IS,
what makes it different, and what still needs doing.

---

## 1. BLACKSMITH — done (v89)

**Identity:** a buffer and a striker, and which one depends on how hot
he is. The only class whose playstyle changes mid-fight without you
choosing it.

### The gimmick — HEAT BANDS

| Band | Range | What happens |
|---|---|---|
| **Cold** | 0-39% | Skills work. Nothing special. |
| **Fired Up** | 40-84% | Buffs gain a bonus effect. Strikes add fire. |
| **Overheated** | 85%+ | Support **weakens to half**. Damage climbs. Ends only when the bar is EMPTY. |

Measured: buffs scale from 1.00x up to 1.50x across Fired Up, then
collapse to 0.50x the moment he boils over.

**Overheat is a MODE CHANGE, not a punishment.** The support half
collapses and the damage half takes over, so the way out is to go
aggressive — which is why Let It All Out dumps the whole bar rather
than merely costing Energy. You cool down by attacking.

**Heat decays every round**, so Fired Up is maintained rather than
parked in.

**What builds heat is a choice:** a free swing builds 2, Work the
Bellows builds 5 for a whole turn, Fan the Flames builds 7 but costs
Energy. Greed is how you overheat by accident.

### Skills

| Skill | Cost | Notes |
|---|---|---|
| Hammer Strike | free | +2 heat |
| Work the Bellows | turn | +5 heat, braces |
| Fan the Flames | 6 energy | +7 heat, raises the ceiling |
| Beat the Plate | 3 heat | Ally defense. *Fired Up:* ember resist, tide weakness |
| Take an Edge Off | 3 heat | Ally strength. *Fired Up:* their weapon carries fire |
| Ringing Blow | 4 heat | Heavy hit, knocks back in the order. *Fired Up:* may stun |
| Full Service | 5 heat | Both buffs at once, reduced |
| Something to Hide Behind | 8 energy + 2 heat | Party cover scaling off **his max health** |
| Let It All Out | 10 energy | Overheated only. Huge ember damage, dumps all heat |

### Decisions made

- **Weapon types cut.** Sharpen works on whatever they carry. Slashing
  vs blunt would drag every item and class into a new taxonomy for one
  skill's sake. Filed as a possible future feature, not a dependency.
- **Max-HP scaling kept, but only for the shield** — "the shield is as
  big as the man" reads instantly. Using it for damage would compete
  confusingly with strength.
- **Heavier Hammer dropped** as superfluous, per your own suspicion.

### Tree — 15 nodes, four lines

- **Support:** Beat the Plate -> Take an Edge Off -> Lasting Work ->
  Two at Once -> Ruinsteel Working (better crafted gear)
- **Heat:** Deep Bellows -> Banked Coals (+max) / Slow to Cool
  (slower decay) -> Fan the Flames
- **Striking:** Ringing Blow -> Something to Hide Behind
- **Overheat:** Iron Stomach (softens the penalty) -> Let It All Out

### All implemented (v90)

- **Bands are visible**: threshold marks on the heat track, the bar
  tints and glows per band, and a chip names Fired Up / Overheated.
- **Engine reads everything**: `firedUp` bonuses, `pushBack`,
  `stunInstead`, `shield`, `dumpHeat`, `raiseHeatCap`, plus heat
  scaling on both damage and buffs, and per-round decay.
- **Link rewritten**: Full Forge applies BOTH buffs to an ally and
  fires the smith up to 60% instantly. His link is him doing his job
  at speed, not a fire attack.

**One bug worth remembering:** the band was first evaluated AFTER the
skill's cost was deducted, so spending 3 heat dropped him out of the
band he was in when he acted — he paid for the bonus and did not get
it. Bands are now captured at cast time. Any future banded class must
do the same.

Measured, at cast time:

| Heat | Band | Ally defense | Damage |
|---|---|---|---|
| 2 | cold | +4 | 5 |
| 6 | **Fired Up** | +5, plus ember resist / tide weakness | 8 |
| 11 | **Overheated** | +2 | 10 |


---

## 2. QUARTERMASTER — done (v91)

**Identity:** the only class whose combat power comes from what the
party prepared beforehand, and the only one that can touch another
class's resource.

### The gimmick — SUPPLY DOES NOT REGENERATE

She starts every expedition full and that is what she packed. It does
NOT refill between fights (verified: spent to 3, next fight starts at
3) and comes back only with rest, the same rule Energy follows.

Nobody else has a non-renewing combat resource. It makes her fight a
budgeting problem rather than a build-and-dump, which is what a
quartermaster IS. Costs are correspondingly low.

**The only refill is Reallocation** — taking it off somebody else — so
a refill costs the party rather than being income.

### Skills

| Skill | Cost | Notes |
|---|---|---|
| Measured Strike | free | Careful, unspectacular |
| Field Dressing | 2 supply | Heal one ally |
| Rally | 3 supply | Party strength |
| **Rationing** | item + optional supply | One item split between everybody |
| **Reallocation** | 7 energy | A third of one pool into another, ACROSS KINDS |
| Have a Rummage | 2 supply | One of a known handful of effects |
| Anything Not Nailed Down | 3 supply | Three weak hits, may leave a debuff |

**Rationing is the standout.** Verified: one Healing Herb across three
people gives 4 each (12 total) against 6 on one. Breadth for depth, and
spending 4 supply raises it from 64% to 96% each. It makes the backpack
a strategic resource rather than a pile of single-use buttons.

**Reallocation crosses resource kinds.** Verified taking 4 heat off the
smith and giving 4 supply to herself. She moves effort, not matter —
which makes her the connective tissue of a mixed party.

**Well Stocked** issues items on departure that are reclaimed on
return. It was never yours, it was issued.

### Link — Full Issue

Refills an ally's resource to full AND raises their ceiling for the
fight. Verified taking the smith from 1/12 heat to full.


### The ITEM ACTION — her real purpose (v92)

**The problem she exists to solve:** using an item costs a turn, and a
herb healing 6 is rarely worth what a skill would have done. So items
sit in the pack unused and preparation never pays off.

| Node | What it does |
|---|---|
| **Second Pair of Hands** | She uses an item WITHOUT spending her turn. Another use per rank. |
| **Knows the Kit** | Items 25% stronger per rank in her hands |
| **Make It Last** | 20% chance per rank the item isn't consumed at all |
| **Field Kit** | EVERYONE gets one free item use per fight |
| **Loaded for Bear** | A full, varied pack gives the party defense and accuracy for the whole fight |
| **Requisition** | Send for an item from COLONY STORES mid-expedition |

**Field Kit is the one that changes the party**, not just her. Once
everyone can use an item without losing a turn, the backpack stops
being a pile of single-use buttons.

**Loaded for Bear rewards the decision made in TOWN.** It reads
fullness and variety at fight start — verified: a sparse pack gives
nothing, a full varied one gives defense +2 and accuracy +1 for the
whole fight.

**Requisition reaches two steps back** — it only works if the colony
actually stocked the item, so building the storehouse becomes
expedition prep at one remove.

Measured: free uses 1 for her and 0 for everyone else until Field Kit;
item potency x1.25 in her hands against x1.00; preservation firing
4 times in 40. The combat screen shows a **Free hands** chip on anyone
whose item action is free.

### Tree — 19 nodes, four lines

- **The pack:** Well Stocked -> Rationing -> Even Shares / Have a
  Rummage / Deeper Pockets (+backpack slots for the whole party)
- **The field:** Field Dressing -> Field Medicine / Rally
- **Logistics:** Reallocation -> Running Tally -> Unflagging (costs
  drop by one)
- **The item line:** Second Pair of Hands -> Knows the Kit -> Make It
  Last -> Field Kit, plus Loaded for Bear and Requisition

### Known tuning issues

- Ally-targeted link effects default to the first ally rather than the
  neediest. Works, but picks oddly.
- `rummage` and `ration` effect kinds are declared on the skills but
  the combat engine does not dispatch them yet — the systems exist and
  are tested, they are simply not wired to the skill path.

---

## REMAINING ORDER

| Class | State |
|---|---|
| ~~Blacksmith~~ | **done** |
| ~~Quartermaster~~ | **done** |
| Listener | 8 nodes, needs review |
| Miner | 5 nodes, thin |
| Forester | 5 nodes, thin |
| Farmer | 5 nodes, thin |
| Cook | **no tree** |
| Hunter | **no tree** |
| Physician | **no tree** |
| Emberwright | **no tree** — grows from Blacksmith + Miner |
| Augur | **no tree** — Listener + Quartermaster |
| Wayfarer | **no tree** — Hunter + Quartermaster + Forester |
| Hearthkeeper | **no tree** — Cook + Farmer |
