// ===========================================================
// COMBAT SKILLS
// ===========================================================
// Every action anyone can take in a fight, ally or enemy.
//
// KEY FIELDS:
//   cost / generates — resource spent or built. A skill with no
//                      cost is a "basic" action, always
//                      available. Every class has at least one,
//                      which is what guarantees nobody ever
//                      wastes a turn for lack of resource.
//   target           — "enemy" | "ally" | "self" | "allAllies"
//   tags             — what the AI uses to score this. See
//                      systems/ai.js: tags map onto the hidden
//                      personality stats.
//   power            — damage, healing, or buff magnitude.
// ===========================================================

const skills = {

  // ---------- TIER 0 (v119): Warrior, Explorer, Medic ----------
  // No class resource. Energy is the only cost, and the universal
  // Strike / Brace / Intercept / Steady cover the basics.

  heavyBlow: {
    id: "heavyBlow", name: "Heavy Blow", side: "ally",
    description: "Puts their whole weight behind one hit.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 1.35 }],
    costs: [{ resource: "energy", amount: 6 }],
    tags: ["damage"],
    log: "{actor} puts everything into one blow on {target}."
  },
  standFirm: {
    id: "standFirm", name: "Stand Firm", side: "ally",
    description: "Plants their feet. Much harder to hurt for two rounds.",
    target: "self", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 4, duration: 2 }],
    costs: [{ resource: "energy", amount: 4 }],
    tags: ["protect"],
    log: "{actor} plants their feet and waits for it."
  },
  cleave: {
    id: "cleave", name: "Cleave", side: "ally",
    description: "A wide, heavy swing that lowers the target's guard.",
    target: "enemy", type: "attack", element: "none",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 1.1 },
      { kind: "debuff", stat: "defense", amount: 2, duration: 2 }
    ],
    costs: [{ resource: "energy", amount: 8 }],
    tags: ["damage", "setup"],
    log: "{actor} cuts through {target}'s guard."
  },

  sizeUp: {
    id: "sizeUp", name: "Size Up", side: "ally",
    description: "Watches the target for a moment and learns what it means to do next.",
    target: "enemy", type: "utility", element: "none",
    effects: [{ kind: "revealIntent" }],
    costs: [{ resource: "energy", amount: 2 }],
    tags: ["utility"],
    log: "{actor} watches {target} closely."
  },
  aimedThrow: {
    id: "aimedThrow", name: "Aimed Throw", side: "ally",
    description: "A stone or a knife, thrown where it will hurt most.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "accuracy", scaling: 1.2 }],
    costs: [{ resource: "energy", amount: 5 }],
    tags: ["damage"],
    log: "{actor} throws, and it lands where they meant it to on {target}."
  },
  quickFeet: {
    id: "quickFeet", name: "Quick Feet", side: "ally",
    description: "Keeps moving. Higher dexterity for two rounds.",
    target: "self", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "dexterity", amount: 4, duration: 2 }],
    costs: [{ resource: "energy", amount: 4 }],
    tags: ["protect"],
    log: "{actor} stays light on their feet."
  },

  patchUp: {
    id: "patchUp", name: "Patch Up", side: "ally",
    description: "A quick bandage on whoever needs it most.",
    target: "ally", type: "heal", element: "none",
    effects: [{ kind: "heal", scalesFrom: "willpower", scaling: 0.75 }],
    costs: [{ resource: "energy", amount: 5 }],
    tags: ["heal"],
    log: "{actor} patches {target} up."
  },
  steadyBreathing: {
    id: "steadyBreathing", name: "Steady Breathing", side: "ally",
    description: "Talks an ally through it. Steadier nerves for two rounds.",
    target: "ally", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "willpower", amount: 3, duration: 2 }],
    costs: [{ resource: "energy", amount: 3 }],
    tags: ["support"],
    log: "{actor} gets {target} breathing slowly again."
  },
  triage: {
    id: "triage", name: "Triage", side: "ally",
    description: "A little for everyone, rather than a lot for one.",
    target: "allAllies", type: "heal", element: "none",
    effects: [{ kind: "heal", scalesFrom: "willpower", scaling: 0.4 }],
    costs: [{ resource: "energy", amount: 9 }],
    tags: ["heal", "sweep"],
    log: "{actor} goes down the line and sees to everyone."
  },


  // ---------- BLACKSMITH ----------

  // ===========================================================
  // BLACKSMITH — build heat, hold the sweet spot, or boil over
  // ===========================================================
  // What builds heat is itself a CHOICE: a free basic swing
  // builds a little, Bellows builds a lot for a whole turn, and
  // Fan the Flames builds most but costs Energy. That means
  // overheating is something you can do BY ACCIDENT if you are
  // greedy, which is the whole tension of the class.
  // ===========================================================

  hammerStrike: {
    id: "hammerStrike", name: "Hammer Strike", side: "ally",
    description: "A straightforward swing. Builds a little heat.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 1.0 }],
    generates: [{ resource: "heat", amount: 2 }],
    tags: ["damage"],
    log: "{actor} brings the hammer down on {target}."
  },

  workTheBellows: {
    id: "workTheBellows", name: "Work the Bellows", side: "ally",
    description: "A turn spent getting hot. Builds a lot of heat and braces.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 3, duration: 1 }],
    generates: [{ resource: "heat", amount: 5 }],
    tags: ["setup"],
    log: "{actor} works the bellows and the colour changes."
  },

  fanTheFlames: {
    id: "fanTheFlames", name: "Fan the Flames", side: "ally",
    description: "Builds heat hard and raises the ceiling for the rest of the fight.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "raiseHeatCap", amount: 4 }],
    generates: [{ resource: "heat", amount: 7 }],
    costs: [{ resource: "energy", amount: 6 }],
    tags: ["setup"],
    log: "{actor} opens it right up."
  },

  armourUp: {
    id: "armourUp", name: "Beat the Plate", side: "ally",
    description: "Works an ally's armour mid-fight. Fired Up: maximum protection, plus resistance to ember — and a weakness to tide.",
    target: "ally", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 4, duration: 3 }],
    costs: [{ resource: "heat", amount: 3 }],
    firedUp: { kind: "elementGuard", resist: "ember", weak: "tide", duration: 3 },
    tags: ["support"],
    log: "{actor} beats {target}'s plate back into shape."
  },

  sharpenBlade: {
    id: "sharpenBlade", name: "Take an Edge Off", side: "ally",
    description: "Sharpens whatever they're carrying. Fired Up: the weapon carries fire as well.",
    target: "ally", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "strength", amount: 4, duration: 3 }],
    costs: [{ resource: "heat", amount: 3 }],
    firedUp: { kind: "weaponElement", element: "ember", duration: 3 },
    tags: ["support"],
    log: "{actor} takes an edge off {target}'s weapon."
  },

  bluntBop: {
    id: "bluntBop", name: "Ringing Blow", side: "ally",
    description: "A heavy swing. May knock the target back in the order. Fired Up: harder, and it may stun instead.",
    target: "enemy", type: "attack", element: "none",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 1.2 },
      { kind: "pushBack", chance: 0.35 }
    ],
    costs: [{ resource: "heat", amount: 4 }],
    firedUp: { kind: "stunInstead", chance: 0.4 },
    tags: ["damage", "control"],
    log: "{actor} swings at {target} and something rings."
  },

  impromptuShield: {
    id: "impromptuShield", name: "Something to Hide Behind", side: "ally",
    description: "Throws up cover for everyone. Absorbs damage based on their own constitution, until their next turn.",
    target: "allAllies", type: "buff", element: "none",
    // Scales off the smith's MAX HEALTH — the shield is as big
    // as the man, which reads immediately and makes health an
    // offensive investment for this class alone.
    effects: [{ kind: "shield", scalesFrom: "health", scaling: 0.25 }],
    costs: [{ resource: "energy", amount: 8 }, { resource: "heat", amount: 2 }],
    tags: ["support", "protect"],
    log: "{actor} drags something heavy into the way."
  },

  fullService: {
    id: "fullService", name: "Full Service", side: "ally",
    description: "Armour and edge in one action, at reduced strength. Fired Up bonuses still apply to both.",
    target: "ally", type: "buff", element: "none",
    effects: [
      { kind: "buff", stat: "defense", amount: 3, duration: 3 },
      { kind: "buff", stat: "strength", amount: 3, duration: 3 }
    ],
    costs: [{ resource: "heat", amount: 5 }],
    firedUp: { kind: "both", resist: "ember", weak: "tide", element: "ember", duration: 3 },
    tags: ["support"],
    log: "{actor} works over {target}'s whole kit without looking up."
  },

  overheatedObliterate: {
    id: "overheatedObliterate", name: "Let It All Out", side: "ally",
    description: "Only while Overheated. Enormous ember damage, and dumps every point of heat — which is how you cool down fast.",
    target: "enemy", type: "attack", element: "ember",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 2.2 },
      { kind: "dumpHeat" }
    ],
    costs: [{ resource: "energy", amount: 10 }],
    requiresBand: "overheated",
    tags: ["damage", "element"],
    log: "{actor} stops holding it in."
  },

  // ---------- QUARTERMASTER ----------

  // ===========================================================
  // QUARTERMASTER — a finite pool and a full backpack
  // ===========================================================
  // Supply does NOT regenerate. She starts full and that is what
  // she packed. The only refill is taking it off somebody else.
  // Costs are low to match, so the fight is a budgeting problem
  // rather than a build-and-dump.
  // ===========================================================

  measuredStrike: {
    id: "measuredStrike", name: "Measured Strike", side: "ally",
    description: "A careful, unspectacular attack. Costs nothing.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "dexterity", scaling: 0.9 }],
    tags: ["damage"],
    log: "{actor} strikes {target}, economical about it."
  },

  fieldDressing: {
    id: "fieldDressing", name: "Field Dressing", side: "ally",
    description: "Patches an ally up mid-fight.",
    target: "ally", type: "heal", element: "none",
    effects: [{ kind: "heal", scalesFrom: "willpower", scaling: 0.85 }],
    costs: [{ resource: "supply", amount: 2 }],
    tags: ["heal"],
    log: "{actor} binds {target}'s wounds fast and tight."
  },

  rally: {
    id: "rally", name: "Rally", side: "ally",
    description: "Steadies the whole party.",
    target: "allAllies", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "strength", amount: 2, duration: 2 }],
    costs: [{ resource: "supply", amount: 3 }],
    tags: ["support", "sweep"],
    log: "{actor} says something short and everyone stands straighter."
  },

  rationing: {
    id: "rationing", name: "Rationing", side: "ally",
    description: "One item from the pack, split between everybody. Weaker each, but it reaches all of them. Spend supply to lose less in the splitting.",
    target: "allAllies", type: "utility", element: "none",
    effects: [{ kind: "ration" }],
    tags: ["support", "sweep", "item"],
    log: "{actor} opens the pack and starts dividing."
  },

  resourceSiphon: {
    id: "resourceSiphon", name: "Reallocation", side: "ally",
    description: "Takes a third of one ally's resource pool and puts a third into another's. The pools need not match — she is moving effort, not matter.",
    target: "ally", type: "utility", element: "none",
    effects: [{ kind: "siphon" }],
    costs: [{ resource: "energy", amount: 7 }],
    tags: ["support", "utility"],
    log: "{actor} redistributes."
  },

  requisitionItem: {
    id: "requisitionItem", name: "Requisition", side: "ally",
    description: "Sends for something from the colony stores. Only works if the colony actually has one — stocking the storehouse is expedition prep two steps removed.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "requisition" }],
    costs: [{ resource: "supply", amount: 4 }],
    tags: ["support", "utility"],
    log: "{actor} checks a list she has clearly been keeping."
  },

  backpackRummage: {
    id: "backpackRummage", name: "Have a Rummage", side: "ally",
    description: "Digs for something useful. One of a known handful of effects, on a target picked at random.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "rummage" }],
    costs: [{ resource: "supply", amount: 2 }],
    tags: ["support", "chance"],
    log: "{actor} goes elbow-deep into the pack."
  },

  throwEverything: {
    id: "throwEverything", name: "Anything Not Nailed Down", side: "ally",
    description: "Hurls whatever comes to hand. Three weak hits, each with a chance of leaving something nasty behind.",
    target: "enemy", type: "attack", element: "none",
    effects: [
      { kind: "damage", scalesFrom: "dexterity", scaling: 0.35 },
      { kind: "damage", scalesFrom: "dexterity", scaling: 0.35 },
      { kind: "damage", scalesFrom: "dexterity", scaling: 0.35 },
      { kind: "randomDebuff", chance: 0.3 }
    ],
    costs: [{ resource: "supply", amount: 3 }],
    tags: ["damage"],
    log: "{actor} starts throwing things at {target}."
  },

  // ---------- LISTENER ----------

  // ===========================================================
  // LISTENER — the reaction class
  // ===========================================================
  // Every other class takes its turn and does a thing. She does
  // not. Her power operates OUTSIDE the turn order: she spends
  // her action buying the right to act LATER, when it matters.
  //
  // Insight is watchfulness — spent to stay alert rather than
  // to cast.
  // ===========================================================

  observe: {
    id: "observe", name: "Observe", side: "ally",
    description: "Watches rather than acts. Builds insight and sharpens her eye.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "buff", stat: "accuracy", amount: 2, duration: 2 }],
    generates: [{ resource: "insight", amount: 4 }],
    tags: ["setup", "insight"],
    log: "{actor} says nothing and takes it all in."
  },

  observationMode: {
    // INSTANT: acts the moment it is ordered, not at the end of the
    // round — information that arrives after every order is locked
    // is worthless.
    instant: true, freeAction: true,
    id: "observationMode", name: "Observation", side: "ally",
    description: "A standing watch. While it holds, every enemy's intent and target is visible. Costs insight each round and can be dropped at will — but not switched twice in a round.",
    target: "self", type: "toggle", element: "none",
    effects: [{ kind: "toggleObservation" }],
    upkeep: { resource: "insight", amount: 2 },
    tags: ["insight", "utility"],
    log: "{actor} settles into watching."
  },

  headsUp: {
    id: "headsUp", name: "Heads Up", side: "ally",
    description: "A word of warning. The ally is much harder to hit for two rounds.",
    target: "ally", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "dexterity", amount: 5, duration: 2 }],
    costs: [{ resource: "insight", amount: 3 }],
    tags: ["support"],
    log: "{actor} says one word and {target} moves."
  },

  doubleTap: {
    id: "doubleTap", name: "Waiting For It", side: "ally",
    description: "Picks an ally and watches them. The next time anything attacks that ally, she answers with a free strike that cannot miss. Ends at the start of her next turn.",
    target: "ally", type: "reaction", element: "none",
    effects: [{ kind: "declareReaction", reaction: "doubleTap" }],
    costs: [{ resource: "insight", amount: 4 }],
    tags: ["reaction", "damage"],
    log: "{actor} puts herself where she can see {target} properly."
  },

  focusedStudy: {
    // INSTANT: acts the moment it is ordered, not at the end of the
    // round — information that arrives after every order is locked
    // is worthless.
    instant: true,
    id: "focusedStudy", name: "Focused Study", side: "ally",
    description: "Fixes on one enemy. Reveals exactly what it will do this round and builds a great deal of insight — but she can do nothing else until her next turn.",
    target: "enemy", type: "utility", element: "none",
    effects: [{ kind: "revealIntent" }, { kind: "lockNextTurn" }],
    generates: [{ resource: "insight", amount: 9 }],
    costs: [{ resource: "energy", amount: 5 }],
    tags: ["insight", "setup"],
    log: "{actor} stops paying attention to anything but {target}."
  },

  makeAmends: {
    id: "makeAmends", name: "Make Amends", side: "ally",
    description: "Says the right thing to two people who needed to hear it. Improves how they regard one another and steadies the party.",
    target: "ally", type: "utility", element: "none",
    effects: [{ kind: "makeAmends" }],
    costs: [{ resource: "energy", amount: 6 }],
    tags: ["support", "bond"],
    log: "{actor} has a quiet word."
  },

  steadyNerves: {
    id: "steadyNerves", name: "Steady Nerves", side: "ally",
    description: "Calms an ally. Clears what's on them and steadies their resolve.",
    target: "ally", type: "buff", element: "none",
    effects: [
      { kind: "cleanse" },
      { kind: "buff", stat: "willpower", amount: 3, duration: 3 }
    ],
    costs: [{ resource: "insight", amount: 3 }],
    tags: ["support", "cleanse"],
    log: "{actor} talks {target} down out of it."
  },

  readTheField: {
    // INSTANT: acts the moment it is ordered, not at the end of the
    // round — information that arrives after every order is locked
    // is worthless.
    instant: true,
    id: "readTheField", name: "Read the Field", side: "ally",
    description: "Calls out what everything is about to do, for everyone.",
    target: "allEnemies", type: "utility", element: "none",
    effects: [{ kind: "revealIntent" }],
    costs: [{ resource: "insight", amount: 5 }],
    tags: ["insight"],
    log: "{actor} calls it out before it happens."
  },

  // ---------- RESOURCE GENERATORS ----------
  // AUDIT FINDING: six classes could spend their resource and
  // never build it, so after two or three uses they were locked
  // into basic attacks permanently. Every class now has at least
  // one skill that generates.
  //
  // Each generator costs the TURN rather than a resource, so the
  // rhythm is the same everywhere: spend a round setting up, then
  // spend what you built.

  tendTheFire: {
    id: "tendTheFire", name: "Tend the Fire", side: "ally",
    description: "Works the pot while the fighting happens. Builds the larder.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 2, duration: 1 }],
    generates: [{ resource: "larder", amount: 5 }],
    tags: ["setup"],
    log: "{actor} keeps one eye on the pot and one on the fight."
  },

  takeStock: {
    id: "takeStock", name: "Take Stock", side: "ally",
    description: "A hand into the kit, counting what's left. Builds supply.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "buff", stat: "accuracy", amount: 2, duration: 1 }],
    generates: [{ resource: "supply", amount: 5 }],
    tags: ["setup"],
    log: "{actor} goes through the kit without looking down at it."
  },

  listenClose: {
    id: "listenClose", name: "Listen Close", side: "ally",
    description: "Says nothing and takes everything in. Builds insight.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "revealIntent" }],
    generates: [{ resource: "insight", amount: 5 }],
    tags: ["setup", "insight"],
    log: "{actor} goes quiet and watches the whole field at once."
  },

  // ---------- PHYSICIAN ----------
  holdTheWound: {
    id: "holdTheWound", name: "Hold the Wound", side: "ally",
    description: "Stops the worst of it. They cannot drop below one health for two rounds.",
    target: "ally", type: "heal", element: "none",
    effects: [
      { kind: "heal", scalesFrom: "willpower", scaling: 0.6 },
      { kind: "buff", stat: "defense", amount: 3, duration: 2 }
    ],
    costs: [{ resource: "supply", amount: 5 }],
    tags: ["heal", "protect"],
    log: "{actor} gets both hands on it and does not let go."
  },

  // ---------- ADVANCED TRADES ----------
  kindleWithin: {
    id: "kindleWithin", name: "Kindle Within", side: "ally",
    description: "Sets the heat inside a wound rather than on it. Burns for longer than it should.",
    target: "enemy", type: "attack", element: "ember",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 0.8 },
      { kind: "drain", fraction: 0.3, into: "heat" }
    ],
    costs: [{ resource: "heat", amount: 5 }],
    tags: ["damage", "element"],
    log: "{actor} puts the heat somewhere it will keep."
  },
  borrowedCertainty: {
    id: "borrowedCertainty", name: "Borrowed Certainty", side: "ally",
    description: "Tells an ally what is about to happen. They act as though they already knew.",
    target: "ally", type: "buff", element: "none",
    effects: [
      { kind: "buff", stat: "accuracy", amount: 5, duration: 2 },
      { kind: "buff", stat: "dexterity", amount: 3, duration: 2 }
    ],
    costs: [{ resource: "insight", amount: 5 }],
    tags: ["support"],
    log: "{actor} says something quiet to {target}, who stops hesitating."
  },
  gloomTether: {
    id: "gloomTether", name: "Tether", side: "ally",
    description: "Binds something in place with whatever the stones taught you.",
    target: "enemy", type: "attack", element: "gloom",
    effects: [
      { kind: "damage", scalesFrom: "willpower", scaling: 0.9 },
      { kind: "debuff", stat: "dexterity", amount: 4, duration: 2 }
    ],
    costs: [{ resource: "insight", amount: 6 }],
    tags: ["damage", "control"],
    log: "{actor} closes a hand and {target} finds the ground unhelpful."
  },
  trailBlaze: {
    id: "trailBlaze", name: "Cut the Trail", side: "ally",
    description: "Finds the way through. The whole party moves better for it.",
    target: "allAllies", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "dexterity", amount: 4, duration: 2 }],
    costs: [{ resource: "marks", amount: 6 }],
    tags: ["support", "sweep"],
    log: "{actor} points twice and everyone stops tripping over the same root."
  },
  bankedFire: {
    id: "bankedFire", name: "Banked Fire", side: "ally",
    description: "Something kept warm for exactly this. Heals the whole party.",
    target: "allAllies", type: "heal", element: "none",
    effects: [{ kind: "heal", scalesFrom: "willpower", scaling: 0.65 }],
    costs: [{ resource: "larder", amount: 9 }],
    tags: ["heal", "sweep"],
    log: "{actor} hands round something that has been waiting all day for this."
  },

  // ===========================================================
  // BOTANIST — tending, not casting
  // ===========================================================
  // No resource bar. Her state is the garden. Plant skills are
  // generated per seed in systems/botany.js; these are what she
  // does with a plant once it is in the ground. Everything that
  // costs anything costs Energy.
  // ===========================================================

  waterPlant: {
    id: "waterPlant", name: "Water", side: "ally",
    description: "Gives her plant one more turn and makes it act right now.",
    target: "any", type: "utility", element: "none",
    effects: [{ kind: "waterPlant" }],
    tags: ["plant"],
    log: "{actor} waters it."
  },

  takeACutting: {
    id: "takeACutting", name: "Take a Cutting", side: "ally",
    description: "Withers her plant now, at however grown it is. The less it has grown, the weaker the wither.",
    target: "any", type: "utility", element: "none",
    effects: [{ kind: "takeACutting" }],
    tags: ["plant"],
    log: "{actor} cuts it."
  },

  fertilizePlant: {
    id: "fertilizePlant", name: "Fertilize", side: "ally",
    description: "Feeds her plant so it withers harder. Twice at most.",
    target: "any", type: "utility", element: "none",
    effects: [{ kind: "fertilizePlant" }],
    costs: [{ resource: "energy", amount: 4 }],
    tags: ["plant"],
    log: "{actor} works something into the roots."
  },

  transplantPlant: {
    id: "transplantPlant", name: "Transplant", side: "ally",
    description: "Lifts her plant off its host and sets it on someone else, keeping everything about it.",
    target: "any", type: "utility", element: "none",
    effects: [{ kind: "transplantPlant" }],
    costs: [{ resource: "energy", amount: 5 }],
    tags: ["plant"],
    log: "{actor} moves it."
  },

  germinate: {
    id: "germinate", name: "Germinate", side: "ally",
    description: "Readies the next seed. Whatever she plants next lasts a turn longer and grows stronger.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "germinate" }],
    tags: ["plant", "setup"],
    log: "{actor} readies a seed."
  },

  weeding: {
    id: "weeding", name: "Weeding", side: "ally",
    description: "Pulls one helpful effect off an enemy, the way you'd pull a weed.",
    target: "enemy", type: "utility", element: "none",
    effects: [{ kind: "weeding" }],
    costs: [{ resource: "energy", amount: 3 }],
    tags: ["control"],
    log: "{actor} gets hold of something on {target} and pulls."
  },

  // ---------- HUNTER ----------
  readTheGround: {
    id: "readTheGround", name: "Read the Ground", side: "ally",
    description: "Spend a turn learning something. Reveals what it intends and banks a mark.",
    target: "enemy", type: "utility", element: "none",
    effects: [{ kind: "revealIntent" }],
    generates: [{ resource: "marks", amount: 3 }],
    tags: ["utility", "setup"],
    log: "{actor} watches {target} move and says nothing."
  },
  loose: {
    id: "loose", name: "Loose", side: "ally",
    description: "One shot, placed. Hits harder the more you have watched.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "accuracy", scaling: 1.35 }],
    costs: [{ resource: "marks", amount: 4 }],
    tags: ["damage"],
    log: "{actor} looses, and does not watch to see whether it landed."
  },

  // ---------- COOK ----------
  hotMeal: {
    id: "hotMeal", name: "Hot Meal", side: "ally",
    description: "Something from the pack, still warm. Restores health and steadies the nerves.",
    target: "ally", type: "heal", element: "none",
    effects: [
      { kind: "heal", scalesFrom: "willpower", scaling: 0.9 },
      { kind: "buff", stat: "willpower", amount: 2, duration: 2 }
    ],
    costs: [{ resource: "larder", amount: 4 }],
    tags: ["heal", "support"],
    log: "{actor} presses something hot into {target}'s hands."
  },
  sharpenAppetite: {
    id: "sharpenAppetite", name: "Sharpen Appetite", side: "ally",
    description: "Gets everyone moving. The whole party hits harder for a round.",
    target: "allAllies", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "strength", amount: 3, duration: 1 }],
    costs: [{ resource: "larder", amount: 6 }],
    tags: ["support", "sweep"],
    log: "{actor} says something short and rude and everyone picks their feet up."
  },

  // ---------- ELEMENTAL ----------
  // Each leaves its element's condition behind when it doesn't
  // trigger a reaction, so a first hit sets up a second.

  emberBrand: {
    id: "emberBrand", name: "Ember Brand", side: "ally",
    description: "Sets the target alight. Ignites anything Rooted nearby.",
    target: "enemy", type: "attack", element: "ember",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 0.9 }],
    costs: [{ resource: "heat", amount: 4 }],
    tags: ["damage", "element"],
    log: "{actor} brands {target} with fire."
  },
  tideSurge: {
    id: "tideSurge", name: "Tide Surge", side: "ally",
    description: "Soaks everything in front of you. Sets up conduction.",
    target: "allEnemies", type: "attack", element: "tide",
    effects: [{ kind: "damage", scalesFrom: "willpower", scaling: 0.5 }],
    costs: [{ resource: "supply", amount: 5 }],
    tags: ["damage", "element", "sweep"],
    log: "{actor} sends water across the ground."
  },
  stormCall: {
    id: "stormCall", name: "Storm Call", side: "ally",
    description: "Lightning. Catches every Soaked thing on the field.",
    target: "enemy", type: "attack", element: "storm",
    effects: [{ kind: "damage", scalesFrom: "accuracy", scaling: 1.1 }],
    costs: [{ resource: "insight", amount: 5 }],
    tags: ["damage", "element"],
    log: "{actor} calls the air down on {target}."
  },

  // ---------- MINER ----------

  // ===========================================================
  // MINER — the loudest thing in the cave
  // ===========================================================
  // He doesn't provoke anything. He RINGS THE ROCK — a pick on
  // stone is the loudest thing in any cave, so things come at
  // him. That makes taunting physical rather than social.
  //
  // The loop: ring the rock -> get hit -> build grit -> spend it
  // on something enormous. Grit ALSO raises his defense, so
  // spending it makes him softer. That is the decision.
  // ===========================================================

  pickSwing: {
    id: "pickSwing", name: "Pick Swing", side: "ally",
    description: "A heavy, unhurried swing. Builds a little grit.",
    target: "enemy", type: "attack", element: "none",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 1.0 }],
    generates: [{ resource: "grit", amount: 2 }],
    tags: ["damage"],
    log: "{actor} swings at {target} without hurrying."
  },

  bracedStance: {
    id: "bracedStance", name: "Braced", side: "ally",
    description: "Plants and takes it. Defense rises sharply and grit builds.",
    target: "self", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 5, duration: 1 }],
    generates: [{ resource: "grit", amount: 3 }],
    tags: ["setup", "protect"],
    log: "{actor} plants both feet."
  },

  ringTheRock: {
    id: "ringTheRock", name: "Ring the Rock", side: "ally",
    description: "Brings the pick down on the stone itself. The noise draws every enemy toward him for two rounds.",
    target: "self", type: "utility", element: "none",
    effects: [{ kind: "taunt", duration: 2 }],
    generates: [{ resource: "grit", amount: 2 }],
    tags: ["protect", "control"],
    log: "{actor} strikes the stone and the whole place rings with it."
  },

  strikeTheEarth: {
    id: "strikeTheEarth", name: "Strike the Earth", side: "ally",
    description: "Several blows on one target, each harder than the last.",
    target: "enemy", type: "attack", element: "none",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 0.45 },
      { kind: "damage", scalesFrom: "strength", scaling: 0.65 },
      { kind: "damage", scalesFrom: "strength", scaling: 0.9 }
    ],
    costs: [{ resource: "grit", amount: 4 }],
    tags: ["damage"],
    log: "{actor} works at {target} like a seam that won't give."
  },

  weakenTheEarth: {
    id: "weakenTheEarth", name: "Weaken the Earth", side: "ally",
    description: "Stone damage that leaves the target softer for everyone after.",
    target: "enemy", type: "attack", element: "stone",
    effects: [
      { kind: "damage", scalesFrom: "strength", scaling: 1.0 },
      { kind: "debuff", stat: "defense", amount: -4, duration: 3 }
    ],
    costs: [{ resource: "grit", amount: 3 }, { resource: "energy", amount: 5 }],
    tags: ["damage", "element"],
    log: "{actor} finds the fault in {target} and opens it."
  },

  shoreItUp: {
    id: "shoreItUp", name: "Shore It Up", side: "ally",
    description: "Spends grit to take the edge off everything coming at the party this round.",
    target: "allAllies", type: "buff", element: "none",
    effects: [{ kind: "buff", stat: "defense", amount: 3, duration: 1 }],
    costs: [{ resource: "grit", amount: 4 }],
    tags: ["support", "protect"],
    log: "{actor} gets under it and holds it up."
  },

  caveIn: {
    id: "caveIn", name: "Bring It Down", side: "ally",
    description: "Only above 60% grit. Brings the ceiling down on everything opposite. He cannot reach this fresh.",
    target: "allEnemies", type: "attack", element: "stone",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 1.4 }],
    costs: [{ resource: "grit", amount: 7 }, { resource: "energy", amount: 8 }],
    requiresResourcePct: 0.6,
    tags: ["damage", "sweep", "element"],
    log: "{actor} brings the roof down."
  },

  // ---------- FORESTER ----------

  markQuarry: {
    id: "markQuarry", name: "Mark Quarry",
    description: "Picks a target apart with the eyes. Light damage, builds marks.",
    target: "enemy", type: "attack", power: 3,
    generates: { marks: 2 },
    tags: ["damage", "basic"],
    log: "{actor} circles {target}, learning them.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.6}],
    generates: [{"resource": "marks", "amount": 2}],
    side: "ally"
  },
  fellingBlow: {
    id: "fellingBlow", name: "Felling Blow",
    description: "Strikes where the marks were placed.",
    target: "enemy", type: "attack", power: 9,
    cost: { marks: 4 },
    tags: ["damage", "finisher"],
    log: "{actor} strikes {target} exactly where it will hurt most.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 1.8}],
    costs: [{"resource": "marks", "amount": 4}],
    side: "ally"
  },
  // RENAMED from readTheGround. It collided with the Hunter
  // skill of the same id, and the later definition silently
  // overwrote this one — which meant the Forester lost their
  // party buff AND the Hunter lost their only mark generator.
  callTheLine: {
    id: "callTheLine", name: "Call the Line",
    description: "Reveals what's coming and sharpens the whole party's footing.",
    target: "allAllies", type: "buff",
    tags: ["support", "insight"],
    log: "{actor} reads the ground and calls out what's coming.",
    effects: [{ kind: "buff", stat: "dexterity", amount: 2, duration: 2 }, { kind: "revealIntent" }],
    costs: [{ resource: "marks", amount: 3 }],
    side: "ally"
  },

  // ---------- FARMER ----------

  scytheSweep: {
    id: "scytheSweep", name: "Scythe Sweep",
    description: "A broad, practised swing. Builds fodder.",
    target: "enemy", type: "attack", power: 4,
    generates: { fodder: 2 },
    tags: ["damage", "basic"],
    log: "{actor} sweeps the scythe through {target}.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.8}],
    generates: [{"resource": "fodder", "amount": 2}],
    side: "ally"
  },
  sharedRations: {
    id: "sharedRations", name: "Shared Rations",
    description: "Something kept back for exactly this. Heals the whole party.",
    target: "allAllies", type: "heal", power: 5,
    cost: { fodder: 5 },
    tags: ["heal", "support"],
    log: "{actor} passes around what they'd been saving.",
    effects: [{"kind": "heal", "scalesFrom": "willpower", "scaling": 1.25}],
    costs: [{"resource": "fodder", "amount": 5}],
    side: "ally"
  },
  hardyStock: {
    id: "hardyStock", name: "Hardy Stock",
    description: "Steadies an ally against whatever is coming.",
    target: "ally", type: "buff", power: 4, duration: 3,
    buff: "resolve", cost: { fodder: 3 },
    tags: ["support", "protect"],
    log: "{actor} steadies {target} with a word and a hand on the shoulder.",
    effects: [{"kind": "buff", "stat": "willpower", "amount": 4, "duration": 3}],
    costs: [{"resource": "fodder", "amount": 3}],
    side: "ally"
  },

  // ===========================================================
  // UNIVERSAL ACTIONS
  // ===========================================================
  // Available to EVERYONE regardless of class, and free. These
  // exist so a character is never out of options — a Listener
  // with no insight left can still swing, and someone facing a
  // telegraphed heavy hit can always brace for it.
  // ===========================================================

  strike: {
    id: "strike", name: "Strike", side: "ally", universal: true,
    description: "A plain attack. Always available, costs nothing.",
    target: "enemy", type: "attack",
    effects: [{ kind: "damage", scalesFrom: "strength", scaling: 0.8 }],
    tags: ["damage", "basic"],
    log: "{actor} strikes at {target}."
  },

  brace: {
    id: "brace", name: "Brace", side: "ally", universal: true,
    description: "Plant and take it. Raises defense sharply for the round.",
    target: "self", type: "buff",
    effects: [{ kind: "buff", stat: "defense", amount: 5, duration: 1 }],
    tags: ["protect", "basic"],
    log: "{actor} sets their feet and waits for it."
  },

  // The answer to a telegraphed hit landing on the wrong person.
  // Stepping in front of someone is the clearest expression of
  // the conductor role — you can't swing the sword, but you can
  // decide who takes the blow.
  intercept: {
    id: "intercept", name: "Intercept", side: "ally", universal: true,
    description: "Step in front of an ally. Attacks aimed at them hit you instead this round.",
    target: "ally", type: "utility",
    effects: [{ kind: "intercept" }],
    tags: ["protect", "basic"],
    log: "{actor} moves to cover {target}."
  },

  steady: {
    id: "steady", name: "Steady", side: "ally", universal: true,
    description: "A word to someone faltering. Restores a little of what the fight has taken.",
    target: "ally", type: "heal",
    effects: [{ kind: "heal", scalesFrom: "willpower", scaling: 0.5 }],
    tags: ["heal", "basic"],
    log: "{actor} steadies {target}."
  },

  // ---------- ENEMY SKILLS ----------
  // Enemies use the same structure, which means the same
  // resolution code handles both sides.

  bite: {
    id: "bite",
    name: "Bite",
    description: "A straightforward lunge.",
    target: "enemy",
    type: "attack",
    power: 5,
    tags: ["damage", "basic"],
    telegraph: "bares its teeth at {target}",
    log: "{actor} lunges at {target}.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 1.0}],
    side: "enemy"
  },

  circleAndHarry: {
    id: "circleAndHarry",
    name: "Circle and Harry",
    description: "Wears a target down and lowers their defense.",
    target: "enemy",
    type: "attack",
    power: 3,
    debuff: "defense",
    debuffPower: 2,
    duration: 2,
    tags: ["damage", "debuff"],
    telegraph: "circles {target}, looking for an opening",
    log: "{actor} harries {target}, driving them off balance.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.6}, {"kind": "debuff", "stat": "defense", "amount": 2, "duration": 2}],
    side: "enemy"
  },

  hamstring: {
    id: "hamstring",
    name: "Hamstring",
    description: "Goes for the legs. The target acts last until it wears off.",
    target: "enemy",
    type: "attack",
    power: 4,
    debuff: "sluggish",
    debuffPower: 1,
    duration: 3,
    tags: ["damage", "debuff"],
    telegraph: "lowers itself, eyeing {target}'s legs",
    log: "{actor} tears at {target}'s leg — they stumble, half a step behind.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.8}, {"kind": "debuff", "stat": "sluggish", "amount": 1, "duration": 3}],
    side: "enemy"
  },

  harryingNip: {
    id: "harryingNip",
    name: "Harrying Nip",
    description: "A fast, shallow bite. Little damage, but it keeps a target off balance.",
    target: "enemy",
    type: "attack",
    power: 2,
    debuff: "attack",
    debuffPower: 1,
    duration: 2,
    tags: ["damage", "debuff"],
    telegraph: "darts in and out around {target}",
    log: "{actor} snaps at {target}, more nuisance than wound.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.4}, {"kind": "debuff", "stat": "strength", "amount": 1, "duration": 2}],
    side: "enemy"
  },

  shellBite: {
    id: "shellBite",
    name: "Shell Bite",
    description: "A heavy, armor-splitting bite.",
    target: "enemy",
    type: "attack",
    power: 7,
    debuff: "defense",
    debuffPower: 3,
    duration: 3,
    tags: ["damage", "debuff"],
    telegraph: "rears back, mandibles spread toward {target}",
    log: "{actor} bites down on {target} — something gives.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 1.4}, {"kind": "debuff", "stat": "defense", "amount": 3, "duration": 3}],
    side: "enemy"
  },

  wardingStrike: {
    id: "wardingStrike",
    name: "Warding Strike",
    description: "A measured blow that leaves the striker braced.",
    target: "enemy",
    type: "attack",
    power: 4,
    tags: ["damage"],
    telegraph: "raises its guard and steps toward {target}",
    log: "{actor} strikes {target} without ever dropping its guard.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 0.8}],
    side: "enemy"
  },

  savageLunge: {
    id: "savageLunge",
    name: "Savage Lunge",
    description: "A committed, heavy attack.",
    target: "enemy",
    type: "attack",
    power: 8,
    tags: ["damage", "finisher"],
    telegraph: "coils, about to spring at {target}",
    log: "{actor} throws itself at {target}.",
    effects: [{"kind": "damage", "scalesFrom": "strength", "scaling": 1.6}],
    side: "enemy"
  }

};
