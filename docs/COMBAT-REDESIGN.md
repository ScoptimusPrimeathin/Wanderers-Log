# Combat Redesign — Planning Document

**Status (checked against the v113 build, 13 Dec 2026): built in large part.** This was written at v78 as design only; the sections below are kept as the reasoning and have not been rewritten.

- **Built:** all five steps of §14. You order every ally (per-turn since v109: each person when their slot comes up, see DESIGN.md "v109"), Energy and exhaustion, bond types including negatives, bonus actions, and Link Up with the Energy curve from §5 (`systems/links.js`). Listener-gated bond visibility (§13) exists in `systems/bondtypes.js`. Skills carry Energy costs (e.g. Fan the Flames 6).
- **Different from this doc:** turns are per-slot rather than "order everyone, then the round plays out" (§3, §8). Party size starts at 2 (`BASE_PARTY_LIMIT`) and grows through the player tree, rather than the fixed 4 active / 6 roster in §2.
- **Left over:** the old command-point code (`getCommandPoints`) still sits in `systems/command.js` with no caller.
- **Still open from §12:** how fast bonds should move has not been tuned in play. The combat UI redesign (Scott's flowchart) is separate from this doc and pinned.

---

## 1. The core change

Allies no longer act on their own. You order every active party member,
every round.

**Removed:** command points, order potency, override cost, and the
combat role of the five hidden AI stats. All four existed only to manage
autonomy.

**The AI stats are relocated, not deleted.** They still decide
out-of-combat behaviour — who volunteers for work, who takes risks — and
they decide what a character's BONUS ACTION looks like (§5).

**Cohesion changes job:** from permission-to-command to fuel for
coordination. Better fantasy anyway — you are not a person who grants
permission, you are a person who makes people work together.

---

## 2. Party size

- **Expedition roster: up to 6**
- **Active in a fight: 4**
- **Swap between fights, never during** — at camp points or after a win

Six orders a round is 18–24 taps on a phone. Persona asks 4, Etrian 5.
This keeps input load at 4 while giving reserves a real job: rotate the
wounded, bring element coverage for a floor you know is Drowned, bring
the person whose bond completes a Link you want.

**Build 4-active first.** Raising it later is a constant; lowering it
after the UI assumes 6 is not.

---

## 3. WHAT A TURN CAN BE

Every active character, every round, chooses one:

| Action | Notes |
|---|---|
| **Attack** | Basic strike. Costs nothing. Uses the weapon's element. |
| **Skill** | Class skills, universal skills, gear-granted skills. May cost a class resource, Energy, or both. |
| **Defend** | Brace — raise own defense for the round. |
| **Cover** | Defend SOMEONE ELSE. Attacks aimed at them hit you instead. Already built as Intercept. |
| **Item** | From the shared expedition backpack. Already built. |
| **Link** | Coordinated action with other participants (§5). |
| **Flee** | Party-wide. Odds scale off party speed vs enemy speed. Already built. |

Cover and Item already exist and carry over unchanged. Attack, Defend
and Flee exist. The change is that all of these become explicit choices
for every character rather than something the AI picked.

---

## 4. ENERGY — the new scarce resource

The attrition layer the game currently lacks. Class resources are
volatile (low cap, fast build, fast spend, reset each fight). HP
threatens death. Energy threatens *narrowing options*, which is the
Etrian floor-by-floor pressure.

- **Per character**, not shared. You do not share energy with coworkers.
- **Spent only by POTENT skills** — advanced-class abilities, elemental
  attacks, party-wide effects, revives. Basic attacks and ordinary
  class-resource skills never touch it.
- **Does not regenerate in the field.** Restored by sleeping; partially
  at camp points. Never by winning a fight.
- Named Energy rather than MP because these people are debtors on a
  beach, not mages — it reads as *how much you have left in you* and
  connects to the injury and rest systems already built.

### Exhaustion (Energy at zero)

**−30% to strength, defense, accuracy, willpower.**

- **NOT dexterity** — flee chance scales off party speed, and the
  intended answer to running dry is to turn back. Penalising speed
  closes that exit and creates a death spiral. The last thing tired
  people lose is the ability to leave.
- **NOT max health or max Energy** — a max-HP cut could drop max below
  current and kill someone on the transition.
- **A cliff, not a gradient.** "You hit zero and it hurts" is readable.
  A creeping penalty would be invisible and feel like cheating.

Because Energy is per-character, exhaustion is personal — one wrecked
member while the others are fine is a more interesting state than a
party-wide wall, and it creates a genuine swap decision at the next
camp point.

**Recovery: one to two days of rest, reduced by housing quality.**
Expedition members already do no town work the day they return, so this
mostly costs the following day.

### Visibility — three places, non-negotiable

1. **In combat** — a status chip in the condition family, but
   unmistakable. Red, and the only one that never ticks down.
2. **On the Energy bar** — an empty bar must LOOK like a problem. Empty
   bars read as neutral, and this is where the state is caused.
3. **At muster** — anyone still exhausted shown on their card alongside
   the existing injury warnings. Taking them out should be a knowing
   decision, not a discovery on floor two.

---

## 5. LINK UP

Several party members act as one coordinated action.

### Cost and timing

- **10 cohesion per participant.**
- **Fires on a chosen participant's turn slot.** If A, B and C hold
  slots 2, 3 and 6 and you Link A and C, you may fire at slot 2 or 6.
  Early lands before the enemy acts; late means more buffs are up.
- **Order within the Link is set per character**, adjustable in town.
  A support effect resolves before a damage effect, so a heal lands and
  then the striker swings at full health and full resource.
  **Sequencing is the product, not raw damage.**

### Scaling

- **Lowest bond among participants decides base strength.** A party is
  only as coordinated as its worst pair.
- **More participants strengthens EVERY participant's effect** —
  super-additive, so a 4-person Link is not merely four effects. Without
  this, the 2-person version is always the efficient choice.
- **Each participant's own spent Energy scales their own contribution.**
  The person who has been carrying the expedition hits hardest.

The real cost of a big Link is **variance**, not inefficiency: it spends
your entire round. If the target dies to the first effect or resists the
element, you have spent four turns and 40 cohesion. Small Links are the
safe play; big ones are the swing.

### The Energy curve

Link potency scales off **Energy spent this expedition**, asymptotically:

```
multiplier = 1 + 1.2 × (spent / (spent + 80))
```

| Spent | Multiplier |
|---|---|
| 0 | 1.00× |
| 40 | 1.40× |
| 80 | 1.60× |
| 160 | 1.80× |
| 400 | 2.00× |
| ∞ | 2.20× ceiling |

Early spending is felt strongly, it can never run away, and past a point
there is no reason to farm Energy loss. Deeper floors mean more spent,
so the Link is naturally strongest at depth 5 — progression falling out
of the curve rather than bolted on.

### The refill

The Link returns some Energy — **proportional and modest**, roughly
25–30% of what has been spent, capped at maximum. Enough to push onward
a little further, never a rejuvenation.

Potency carries the scaling; the refill stays small. If both scaled
steeply the Link would become the obvious best action every fight
instead of a desperation move.

**The loop:** spend Energy on potent skills → Link hits harder → Link
returns some Energy → push one floor deeper than you should have.

### Rules

- **NOT capped at once per fight.** Cohesion cost and participant
  cooldown limit it naturally. It may end up being roughly once per
  fight in practice, but that should be a consequence of the economy,
  not a rule imposed on the player.
- **Downed participants survive at 1 HP** if reduced to zero while
  waiting for the Link to resolve. Cohesion is persistent and scarce;
  losing a stockpile to one unlucky roll would be miserable.
- **Unconscious characters cannot be selected.** Their spent Energy does
  not count toward the multiplier — you cannot work with a body.
- **Cooldown applies to PARTICIPANTS, not the party.** A party-wide
  cooldown would mean a cheap 2-person Link locks out the big one,
  punishing small plays. Participant cooldown creates rotation — Link
  one pair, then another — which is what justifies carrying six people
  and rewards building bonds broadly rather than one power pair.
- Cooldown blocks only further Links. Those characters act normally
  otherwise.

---

## 6. BONUS ACTIONS

A bond gives a chance that someone acts again on their bondmate's turn.

### Gated by bond strength — in EITHER direction

Bonus actions do not fire between people who barely know each other.
They require a bond past a threshold, and a **strong negative bond
counts**: a rival acting to show you up is as plausible as a friend
acting to help you, and mechanically it is the same free action.

| Bond (A to B) | Chance A acts on B's turn |
|---|---|
| Below threshold | Never |
| Steady / Prickly | Occasionally |
| Kindred / Rivalry | Often |
| Devoted / Bad Blood | Frequently |

The direction that matters is **A to B** — A acts on B's turn because A
has feelings about B, requited or not.

### What they do

**Depends on PERSONALITY and on the SIGN of the bond**, not on class.
The AI stats already describe the personality half — a self-preserving
character guards, a reckless one attacks, an ally-focused one heals.

The sign decides who benefits:

- **Positive bond** — the action helps the bondmate. Guard them, heal
  them, finish what they started.
- **Negative bond** — the action is about the bondmate without being
  for them. Strike the same target harder, act before they can, take
  the kill. Still useful to you; not generous.

That distinction is what keeps a negative bond from being a flat
penalty. Bad Blood produces plenty of bonus actions — they simply are
not kindnesses.

### Rules

- **Does NOT consume their own turn.** Pure extra.
- **Does NOT advance the turn order.** Already free value; compounding
  it would let a well-bonded party snowball, and it would make the turn
  strip jitter unpredictably.
- **Generates cohesion.** The main way cohesion is earned during a run,
  which makes building bonds — of either sign — the way you FUND Links.

---

## 7. BOND TYPES

Bonds become a relationship with a KIND, not a single number. The kind
decides what it does in combat AND in town — that is what stops bonds
from being a combat stat wearing a social costume.

### Positive

| Type | In combat | Elsewhere |
|---|---|---|
| **Steady** | Reliable bonus actions, low drama | Work together without friction |
| **Kindred** | Covering — steps in front of a killing blow unprompted | Refuse commissions that separate them |
| **Devoted** | Strongest Links, frequent bonus actions | Will follow into anything |

### Negative — these have their own uses

| Type | In combat | Elsewhere |
|---|---|---|
| **Prickly** | Occasionally wastes a turn correcting the other | Slower shared projects |
| **Rivalry** | **Both hit harder while the other is watching.** Cannot Link together. | Compete — faster solo, worse together |
| **Bad Blood** | Cohesion cannot regenerate while both are active | Refuse to be assigned together |

**Rivalry is the one worth building deliberately.** Two rivals in the
same party hit harder and cannot coordinate — a real trade rather than a
penalty, and it gives the town side something to cultivate as well as
repair. It also makes Bram's flaw mechanical: a man keeping a tally is
one bad season from Bad Blood with whoever did not thank him.


### How bonds form — emergent, and ASYMMETRICAL

Bonds are not authored per pair. They **emerge from what two people go
through together**: fighting side by side, Linking, one covering the
other, sharing a project, being in camp on a bad night.

**Traits make certain bonds easier to forge.** A generous character
forms Kindred faster; a prickly one slides toward Rivalry. Traits bias
the odds; they do not decide the outcome.

**Bonds run in ONE DIRECTION.** A to B and B to A are separate values.
How you feel about somebody is not how they feel about you, and the
mechanics read cleanly either way:

| Feature | Direction used | Why |
|---|---|---|
| Bonus action | A to B | A acts on B's turn because A cares |
| Covering | A to B | You step in front of someone YOU care about |
| Link strength | min(A to B, B to A) | Coordination requires both |
| Rivalry damage | A to B | Can be entirely one-sided |
| Queue drift | min of the two | Both must want to be near the other |

**This makes unrequited bonds a real space.** Someone can consider you a
close friend while you regard them as an irritation — they cover you,
you do not cover them, and a Link between you is weak because the pair
is only as coordinated as its thinner direction. Mechanically simple,
and far truer than a single shared number.


### How bonds are EARNED

Bonds should be slow. They drive bonus actions, Links, covering and
queue drift — the most load-bearing stat in the design — and a stat that
moves quickly stops meaning anything.

| Source | Rate | Notes |
|---|---|---|
| Time in the same party | Very slow | A trickle for simply being present |
| Fighting side by side | Slow | Per fight survived together |
| Covering one another | Moderate | Direct, deliberate, and it is A to B only |
| Linking together | Moderate | Coordination breeds coordination |
| Bonus action firing | Slow | Reinforces itself gently |
| Working a shared project | Slow | Days, not hours |
| Camping together | Moderate | A night in a bad place does more than a week in a good one |
| Relaxing together in town | Moderate | Requires the buildings that allow it |

**Negative bonds form from the same sources with the sign flipped**, and
from specific friction: being ordered to cover someone who then fails,
watching a bondmate go down, competing for the same commission. Traits
bias which way a pair drifts — a generous character slides toward
Kindred, a prickly one toward Rivalry — without deciding it.

**BOND_RATE_MULTIPLIER, a single constant, for testing.** Set it high
while building so the tiers can be reached in one session, and drop it
to 1 for the finished game. The same pattern as ADVANCED_TESTING.

---

## 8. TURN ORDER

- **Not everyone gets manipulation.** A few characters and a few skills
  push or pull people through the queue. Keeping it rare is what makes
  it a speciality rather than another thing everyone does every round.
- **Bonded pairs drift toward each other in the queue.** Small, passive,
  quietly increases how often bonus actions and chains fire. Bonds
  shaping turn order without announcing it rewards noticing.

---

## 9. COHESION, RESTATED

**Commander abilities are CUT.** Rally, Hold the Line, Press the
Advantage, Seize the Moment and Steady Hand all go — one of them granted
command points, which no longer exist, and the rest were superfluous
next to Links. Their slot in the player tree is repurposed below.

### The hoarding problem, and the fix

With Links as the only sink, cohesion becomes a resource you sit on
until spending is convenient. Holding it would cost nothing, so there
would be no decision.

**So holding it does something.** Cohesion gives the whole party passive
bonuses at thresholds:

| Cohesion | Party effect |
|---|---|
| 0–19 | Nothing. The party is not working together. |
| 20–39 | Small accuracy bonus |
| 40–74 | Accuracy and defense bonus |
| 75+ | Accuracy, defense, and faster bond growth |

Now a 40-cohesion Link genuinely **costs** you — you drop a tier and
everyone gets slightly worse until you build it back. Every Link is a
trade rather than a free cash-in, and the number on screen stops being
abstract: it is visible morale.

### Sinks

| Sink | Cost | Notes |
|---|---|---|
| **Link Up** | 10 per participant | The main use |
| **Interrupt** | Small, fixed | Let an ally act immediately, out of turn order. Gives the awkward remainder something to do. |

### Sources

- Bonus actions firing (the main one)
- Clean victories
- Resting at camp points
- A Listener spending a turn

### Starting value

Set by the PLAYER's own skills, not NPC bonds. The commander's
competence is what you bring; bonds are what the party brings.

Around **40–60** — one big Link or two small ones across an expedition,
plus whatever bonus actions generate.

### The commander tree, repurposed

With abilities cut, the player tree now improves:

- Starting cohesion
- Cohesion regeneration rate
- Active party size (4 to 5)
- Link discounts — fewer cohesion per participant
- **Unlocking NPC modifiers** — some shapes are things you teach a
  party to do, not things a person arrives knowing

That last one is the interesting one: it makes the commander tree the
thing that expands what Links can DO, which keeps you central to
coordination without putting you in the turn order.

---

## 10. THE LINK MATRIX — how a Link is composed

A Link is **not** authored per character. It is composed of two pieces:

    CLASS supplies the EFFECT.    NPC supplies the SHAPE.

That means N characters x M classes produces N x M distinct Links from
N + M pieces of authored content, and a character who changes trade
genuinely changes what they bring to a Link rather than keeping the same
move with a new coat of paint.

### Class link effects — WHAT happens

| Class | Effect |
|---|---|
| Blacksmith | Fire damage to a target, or a defense buff to an ally |
| Quartermaster | Restores HP and class resource |
| Listener | Reveals intent and raises accuracy |
| Hunter | Heavy precise single-target damage |
| Cook | Heals and clears a condition |
| Miner | Stone damage, applies Brittle |
| Forester | Verdant damage, applies Rooted |
| Farmer | Restores Energy — small, and the only in-combat source |
| **Emberwright** | Fire damage that leaves Burning and banks heat |
| **Augur** | Gloom damage that tethers, plus a party accuracy buff |
| **Wayfarer** | Damage plus a party dexterity buff |
| **Hearthkeeper** | Party heal plus a willpower buff |

### NPC modifiers — HOW it lands

Personal to the character. Survives changing class.

**THE COMPOSABILITY RULE:** a modifier is defined against **the effect's
own target set**, never against a hardcoded "enemies" or "allies".

This is the invariant that makes the matrix work. A modifier written as
"all valid targets" resolves to enemies for a damage effect and allies
for a buff, with no special-casing and no second version to maintain —
including for classes added years from now.

It is **not** a ban on flipping sides. A modifier MAY deliberately
target the other side, or add a second effect on it, as an authored
property. What it may not do is assume which side the class effect was
aimed at.

| Modifier | What it does |
|---|---|
| **Spread** | Applies to ALL valid targets of the effect |
| **Rebound** | Applies AGAIN to the most wounded valid target |
| **Late Bloom** | Stronger the later in the turn order it fires |
| **Opening** | Stronger if it is the FIRST effect in the sequence |
| **Echo** | Repeats at reduced strength on the following round |
| **Exploit** | Doubled against a target carrying any condition |
| **Sustain** | Returns a share of magnitude to the actor as Energy |
| **Turnabout** | Applies a weakened version to the OPPOSITE side |

**Rebound** (previously the badly-named Mercy) is the clearest example
of the rule paying off. One sentence, both directions:

- On an attack — double-taps the enemy nearest death, finishing things
  that would otherwise survive a round.
- On a heal — lands twice on whoever is worst off, which is the
  difference between someone standing and someone not.

### Counterintuitive combinations are a FEATURE

Some pairings will look actively bad in isolation. They should still be
allowed, because a combination that is useless alone can be the basis of
a real strategy.

The example worth holding onto: a modifier that applies a **debuff to
your own party** is plainly terrible — until you follow it with an
effect that **cleanses debuffs and deals damage scaled to how many it
cleared**. Now the first move is setup and the two together are a
combo nobody handed you.

This is why the rule is about composability rather than safety. Barring
"bad" combinations would remove exactly the space where the interesting
discoveries live. The design stance:

1. **Never block a combination for looking silly.** Block it only if it
   is incoherent — an effect with no defined behaviour for that case.
2. **Author the payoff pieces deliberately.** Cleanse-for-damage,
   consume-your-own-buffs, spend-HP-for-effect. Without these, self-harm
   modifiers really are just bad.
3. **Let sequencing carry it.** Link order is already player-controlled,
   which means setup-then-payoff inside a single Link is available
   without any new machinery.

### Worked examples

- **Tom as Blacksmith** — Spread x fire damage = *all enemies burn.*
- **Tom as Quartermaster** — Spread x restore = *the whole party is
  topped up.* Same person, different trade, genuinely different Link.
- **Fen as Hunter** — Late Bloom x heavy single-target = a Link you
  deliberately fire on the LAST slot for maximum damage.
- **Mira as Quartermaster** — Opening x restore = strongest when it
  leads the sequence, so she heals first and everyone else acts topped
  up. Her modifier and her class agree, which is what a natural fit
  looks like.
- **Bram as Cook** — Rebound x heal = heals the target, then lands again
  on whoever is worst off. Exactly his flaw, mechanised.
- **Bram as Hunter** — Rebound x heavy damage = hits the target, then
  hits again at the enemy nearest death. Same modifier, opposite class,
  no special-casing. That is the rule working.
- **Turnabout x a party debuff**, followed by an ally whose effect
  cleanses and deals damage per debuff cleared. Nonsense on its own;
  a deliberate combo in sequence.

### Why this shape

1. **Content scales multiplicatively.** Twelve classes and eight
   characters is ninety-six Links from twenty authored pieces.
2. **Class change becomes meaningful** beyond stats — it changes what a
   person contributes to the party's coordinated move.
3. **Modifiers characterise.** Bram's Mercy and Fen's Late Bloom are
   their personalities expressed as mechanics, not flavour text.
4. **Sequencing stays the product.** Mira's Opening and Fen's Late Bloom
   pull in opposite directions, so a party containing both has a real
   decision about which slot to fire on.

---

## 11. LINK UI

**Two screens: BUILD, then CONFIRM.** Splitting them is what buys the
vertical room to show everything at once on the first.

### Screen one — BUILD

```
  TURN STRIP        who acts when; tap a participant to set
                    the firing slot (highlighted)
  ------------------------------------------------
  ENEMIES           reticles in the colour of whoever
                    is aiming at them, marked with their initial
  ------------------------------------------------
  ALLIES            tap to add or remove a participant
                    each ally owns a COLOUR
                    coloured border = in    grey = unavailable
  ------------------------------------------------
  [ colour ] Tom - Spread fire      [target] [up][down]
  [ colour ] Mira - Restore         [target] [up][down]
  [ ghost  ] empty slot
  [ ghost  ] empty slot
  ------------------------------------------------
  [ CANCEL ]                          [ REVIEW ]
```

### Colour is the targeting language

Each ally owns a colour. That colour appears on their ally card, on
their skill card, and on the reticle over whatever they are aiming at.
Which effect hits what becomes readable at a glance with nothing to
parse.

**Colour must not carry the meaning alone.** The reticle also shows the
ally's initial — four similar colours on a small screen are hard to tell
apart regardless of eyesight.

**Auto-target on selection**, so a fast Link needs zero targeting taps:
damage pre-selects whatever the party is focused on, heals pre-select
the most wounded. The per-card target button is the OVERRIDE, not a
required step.

### Vertical budget — the skill list scrolls, nothing else does

Turn strip, enemy row and ally row stay FIXED. Only the skill card list
scrolls.

| Element | Height | Scrolls |
|---|---|---|
| Turn strip | 60 | no |
| Enemy row | 100 | no |
| Ally row | 110 | no |
| Skill cards | remaining ~330 | **yes** |
| Buttons | 56 | no |

**Why not compress instead:** the obvious saving is to shrink the enemy
and ally rows once selection is done. Rejected — you would lose sight of
enemy health and status exactly while choosing targets, and you could no
longer swap a participant without expanding something first. Live combat
state must stay visible throughout.

**Cards may therefore be TWO LINES** — name, effect description, target
chip, reorder arrows — at the cost of scrolling once three or four
participants are in. Information wins over compression.

Revisit once it is on a real phone; if four two-line cards turn out to
fit, the scroll simply never engages.

### Fixed slots, so nothing ever reflows

**All four skill slots render at all times**, with unselected ones
ghosted. Adding a participant FILLS a slot rather than inserting one.

Nothing below ever moves, there is no layout jump, and the graphical
errors that come from a list growing mid-interaction cannot happen.

### Ordering

Order follows tap order — first ally selected fires first — adjusted
with up/down arrows. No dragging: small targets, scroll conflicts and no
affordance make it feel bad more often than good, and the list never
exceeds four.

### Screen two — CONFIRM

Reached by REVIEW. Shows what screen one had no room for:

- **Cost** — participants x 10 cohesion, and which tier that drops you to
- **Strength** — bond multiplier (lowest pair) and Energy multiplier,
  shown SEPARATELY so it is clear why it is strong or weak
- **Sequence** — each effect in order, with its target, in colour
- **[ BACK ]   [ COMMIT ]**

Cancel exists on both screens and costs nothing.

### Progressive disclosure

| State | What is live |
|---|---|
| Nothing selected | Ally row only. Slots ghosted, REVIEW disabled. |
| One participant | Turn strip tappable. First slot filled. REVIEW enabled. |
| Two or more | Reorder arrows appear — order only matters with 2+. |

Everything updates live as participants are added or removed.

### Defaults and shortcuts

- **Firing slot defaults to the earliest participant.** A Link can be
  committed in three taps by somebody who does not care about timing.
- **Repeat last Link** — one button that rebuilds the previous
  configuration if those characters are present and able. The fastest
  possible path for a player who found a combination they like.
- **Saved loadouts** — name and store a configuration, recalled from the
  same button. Managed in town rather than mid-fight, since naming
  things is not a combat activity.

### Resolution

The Link resolves through the EXISTING playback screen — effects
revealed one at a time in the order arranged. That already exists and is
exactly the pacing a coordinated action wants, so the most dramatic
moment in the redesign needs no new presentation code.

---

## 12. STILL OPEN

1. Exact Energy costs per skill tier, and starting Energy per class.
3. Does the Link refill scale with participant count?
4. How fast should bonds move? Too fast and they are meaningless; too
   slow and asymmetry never gets a chance to show.
5. Can the player SEE both directions of a bond, or only how someone
   regards them? Hiding the other direction is more interesting and
   harder to plan around.

---

## 13. WHAT THE PLAYER CAN SEE

### NPC to NPC — vague, until the Listener earns it

Bonds between other people are **not** shown as numbers. Reading a room
is a skill, and it belongs to the Listener.

| Listener progression | What you see |
|---|---|
| None | "They seem to get on." / "There's something there." — vibes only |
| Early | DIRECTION — which of them cares more |
| Mid | TYPE — Kindred or Rivalry, Steady or Prickly |
| Late | Exact standing, both directions |

This gives the Listener class a job nobody else can do, and makes
party composition something you get better at reading rather than
something the UI hands you.

### Player to NPC — hidden, and carried by the writing

How somebody regards YOU is never shown as a number.

**The consequence: dialogue must carry it.** And personality modulates
expression — a guarded person at Close may sound cooler than an open
person at Acquainted. Without a reference point the player cannot tell
progress from temperament.

**So tier-crossings must be unmistakable.** The crossing line — "X seems
more at ease around you" — is the calibration. Steady-state dialogue can
be as personality-coloured as it likes, because MOVEMENT is announced
plainly. The player learns a baseline and then notices change against it.

That makes an unexpressive character interesting rather than
frustrating: Wren sounding guarded at Close is characterisation, not
ambiguity, because the crossing said plainly that something shifted.

### The writing rule this creates

Every character needs an **expressiveness** level, independent of their
regard tier. It does not change WHICH tier's lines fire — actual regard
does that — it changes how warm the language is at every tier.

| Expressiveness | At Wary | At Devoted |
|---|---|---|
| **Open** (Bram) | Already friendly | Effusive, unmistakable |
| **Measured** (Mira, Tom) | Polite, brisk | Plainly warm |
| **Guarded** (Wren, Fen) | Neutral, deflecting | Warm by their own standard only |

A guarded character's Devoted lines should still read cooler than an
open character's Acquainted ones. That is correct and should not be
"fixed" — it is what makes the crossing announcements load-bearing.

---

## 14. WHAT TO BUILD FIRST
### What blocks what

Nothing blocks step 1 — it removes systems rather than adding them.

| Step | Blocked by |
|---|---|
| 1. Strip autonomy | **Nothing** |
| 2. Energy + exhaustion | Starting values, per-skill costs, which existing skills become Energy-tier |
| 3. Bond types | Nothing — visibility decided in section 14 |
| 4. Bonus actions | Nothing — the personality mapping already exists in the AI stats |
| 5. Link Up | Refill scaling, the class link effects table, NPC modifier assignments |

Energy numbers and refill scaling are better tuned against a playable
build than guessed at now. Bond visibility is the one worth deciding in
the abstract, because it changes what the bond screen is FOR.


Suggested order, each playable before the next:

1. **Remove autonomy.** Orders for all 4 active. Strip command points
   and override cost. Combat still works, just fully manual.
2. **Energy + exhaustion.** The attrition layer, with all three
   visibility surfaces.
3. **Bond types.** Including negatives, since they change party
   selection immediately.
4. **Bonus actions.** Personality-driven, cohesion-generating.
5. **Link Up.** Last, because it depends on all four above.
