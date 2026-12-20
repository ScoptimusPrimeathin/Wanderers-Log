# Projects — spec (decided 25 Oct 2026) — BUILT in v106; see DESIGN.md "Projects backbone"

A project is **someone's days**. Every project, whatever its type, has the same backbone; the types differ only in where they start and who asked.

## The one backbone

```
{
  id, kind: "town" | "job" | "personal",
  requester: "player" | npcId | "town",
  worker: npcId,              // exactly one person; they are unavailable for anything else
  site: locationId,           // where the work happens
  daysTotal, daysLeft,
  requirements: {             // ALL must hold to start; any may be absent
    gold, items: {itemId: n}, // consumed at start
    buildingLevel: {buildingId: n},
    flag, season, minRegard,
  },
  yields: { building upgrade | item(s) | event flag },
}
```

## Rules

- **One person, one thing.** A worker on a project cannot be given another project, cannot be mustered for an expedition, and shows as busy on their glance card. Expeditions and both project types draw from the same pool of NPC-days.
- **No queueing.** Starting a project on a busy person is refused with the reason ("Tom is on the forge until Day 9"). Revisit later if it hurts.
- **Cancel at any time, keep nothing.** Spent gold, items and elapsed days are gone. The person is free immediately. This is the lever for pulling someone off work when the collector is due; the UI must make the loss plain in the confirm.
- **Time is shown before commit.** The confirm screen for any project states days, cost, materials consumed, who it occupies, and what it blocks ("Tom won't be available for expeditions until Day 9"). Nothing starts without that screen.
- **Requirements are per-project, not per-type.** A cake may need the kitchen at level 2 and a season; a sword may need ore you bring; a town repair may need nothing but days. Use the existing fields (`requiresFlag`, building levels, item costs, `season`) rather than inventing new ones.

## Types

| | Town | Job | Personal (later) |
|---|---|---|---|
| Starts at | Command tent / town hall only | The worker's workplace, during their working hours, in person | The NPC asks you |
| Requester | Player (or "town" for repair requests raised by events) | Player | NPC |
| Yields | Building built / upgraded / repaired | Item(s): custom gear, food for gifts and events | Probably character events |
| Examples | New forge, upgrade stream → seep pit, storm repair | Custom sword, a cake, a tonic | "Bring me three geodes" |

Personal projects are left as a slot in `kind`; nothing built until the NPC-event work.

## Where projects appear

- **≡ → Colony → Work**: every project in progress, read-only. Who, what, days left, cancel.
- **A building's card in the world**: its own project if one is running, otherwise its next available upgrade (preview only; starting still happens at the tent).
- **The person's glance card**: "Working on: forge upgrade · 2 days" so party planning sees it without leaving the party screen.
- **The person in the world**: a green "Ask about work" card only while they are at their workplace and working. Absent otherwise.

## What exists already (v102) and maps onto this

- `systems/projects.js`: one project per building, crew requirement, day costs, `getProjectFor(npcId)`. This is the Town type, minus the shared backbone and cancel.
- `data/commissions.js` + `systems/commissions.js`: one commission, started from the Commission option in dialogue. This is the Job type's seed.
- Schedules already know working hours per NPC → the "only while working" condition is free.
- `townhall` preview per building already behaves like the building-card preview above.

## Also decided

- **Job output goes to storage** as an ordinary item. Events, gifts and equipping consume items from storage. One system.
- **A town project may block the building while it runs, per upgrade.** Rebuilding the forge blocks crafting; adding fertilised land to the farm does not block growing on the existing land. Each upgrade carries a `blocksUse: true|false` flag; default true, set false where the upgrade is additive.
