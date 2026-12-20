// ===========================================================
// NPCS (non-player characters)
// ===========================================================
// Same object-of-objects pattern as locations.js. Each NPC
// owns a small "dialogue tree" — a set of conversation nodes
// they can be in, similar in shape to how `locations` works,
// just scoped to one character instead of the whole world.
// ===========================================================

const npcs = {

  tomBlacksmith: {
    id: "tomBlacksmith",
    linkModifier: "spread",
    colour: "#c0392b",
    // Topic lines. Cadence: starts mid-thought, joins with "and"
    // or "which", ends by trailing off rather than landing.
    lines: [
      { when: ["atWork"], text: "\"Mind yourself, that's been in the fire.\"" },
      { when: ["atWork"], text: "\"Give me a minute and I'll be with you, only this cools wrong if I leave it.\"" },
      { when: ["atWork", "morning"], text: "\"Been at it since it was dark enough to see the colour of the metal, which is the only way to judge it properly.\"" },
      { when: ["raining"], text: "\"Fire's fighting me today. Everything's damp and it all goes into the coals.\"" },
      { when: ["partyHurt"], text: "\"I heard. Bring me whatever broke and I'll see what I can do with it, and tell them I said to sit down.\"" },
      { when: ["foodShort"], text: "\"Been eating less and telling Bram I ate already, and I'd thank you not to mention that to him.\"" },
      { when: ["earlyDays"], text: "\"Half my tools are still on the beach in a crate and I've been making do, which is most of this trade anyway.\"" },

      { topic: "work", text: "\"It's a fire pit and a stump. That's the whole of my forge, and I've made worse work in better places.\"" },
      { topic: "work", text: "\"Iron's poor and there's not much of it, so everything I make is thinner than I'd like it.\"" },
      { topic: "work", minRegard: 20, text: "\"Worked a proper forge back home, chimney and a floor and everything, and I'd be lying if I said I didn't miss the floor most.\"" },

      { topic: "colony", text: "\"It's standing. That's about all you can say for it yet, and it's more than I expected.\"" },
      { topic: "colony", minRegard: 20, text: "\"There's a rhythm starting. People know where to be, which took a fortnight and I didn't think it would happen at all.\"" },

      { topic: "others", minRegard: 6, text: "\"The Secretary drives a harder bargain than anyone her size has a right to, and I respect it more than I'd say to her face.\"" },
      { topic: "others", minRegard: 6, text: "\"Bram feeds everyone and won't be thanked for it, so I've stopped trying and just eat what he puts down.\"" },

      { topic: "themselves", minRegard: 20, text: "\"Not much to me. I hit things until they're the right shape and I've been doing it since I was eleven.\"" },
      { topic: "themselves", minRegard: 48, text: "\"My little brother and I turned up an old sword in a field once, rusted through, worth nothing — and I'd still call it the best day I had as a boy.\"" },

      { topic: "past", minRegard: 48, text: "\"Shop went. Not dramatically, it just stopped paying, and one day the man came round and that was the end of it.\"" },
      { topic: "past", minRegard: 95, text: "\"Didn't want to come out here. Not for one moment of it, and now I'd not go back if the boat came tomorrow.\"" }
    ],

    name: "Tom Ashgrove",
    // --- IDENTITY ---
    // `species` is hidden in the UI until the colony has met a
    // non-human; before that it's simply not a category anyone
    // here thinks about.
    firstName: "Tom", lastName: "Ashgrove",
    species: "human",
    pronouns: "he/him",
    presentation: "Reads as a man, and has never given it much thought.",
    age: 41,
    birthday: { season: "Turning", day: 9 },
    jobTitle: "Colony Smith",
    // Filled in as the player learns them — see systems/profile.js.
    // Nothing here is shown until it's been discovered in play.
    knownLikes: [],
    knownDislikes: [],
    trueLikes: ["ironSword", "wolfFang", "crudeBlade"],
    trueDislikes: ["wildflowers"],
    relations: [
      { npcId: null, name: "Ellis Ashgrove", relation: "younger brother", note: "Stayed on the mainland." }
    ],
    face: "A broad, weathered face under a short-cropped beard, kept short so it won't catch a spark. Deep-set eyes that squint out of habit from years of judging heat by colour.",
    build: "Heavy through the shoulders and forearms, thick-wristed, with the slight forward stoop of someone who spends his days over an anvil.",
    // Background entries unlock as you talk with him — the
    // `atRegard` threshold is checked by systems/profile.js.
    background: [
      { atRegard: 0, text: "Came out on the second boat, with his tools and not much else." },
      { atRegard: 6, text: "Worked a real forge on the mainland before this. Says this one is a fire pit by comparison, and he isn't entirely joking." },
      { atRegard: 20, text: "He and his younger brother found a rusted sword buried near their home as boys. He says that's what started all of it." },
      { atRegard: 48, text: "He didn't want to come on this expedition. Signed on because his brother couldn't, and someone from the family had to." }
    ],

    // `recruitable: true` is all it takes to get a join/dismiss
    // option added to this npc's "start" node automatically —
    // game.js's renderDialogue handles it, so there's no choice
    // to hand-write here for it.
    recruitable: true,

    // Trait ids from data/traits.js. systems/traits.js copies
    // these into state.traits the first time the game runs, and
    // from then on the STATE copy is the live one — so traits
    // he earns later stick, and this list stays his "at birth"
    // set rather than his current one.
    // One unique trait per character — permanent, defining,
    // never earned or lost. Seeded alongside startingTraits by
    // systems/traits.js.
    classId: "blacksmith",
    schedule: { morning: "forge", noon: "forge" },
    // Shown in the character detail screen. Purely descriptive —
    // nothing mechanical reads this.
    // Personal growth modifiers, multiplied onto the class's
    // base growth rate per stat — this is what makes two
    // Blacksmiths level differently from each other, not just
    // differently from a Quartermaster.
    growthModifiers: { strength: 1.15, health: 1.0, defense: 0.9, dexterity: 0.8, accuracy: 0.9, willpower: 1.0 },

    // Small talk lines, grouped by relationship TIER (matching
    // RELATIONSHIP_TIERS in systems/relationships.js). A random
    // one from the current tier's pool is picked each time — see
    // pickTalkLine in game.js. Later tiers include everything a
    // stranger would never hear: what he did before, what he
    // thinks of the others.
    talkPools: {
      Wary: [
        "\"Careful of that fire if you're stopping here, because it doesn't much forgive a person who isn't paying attention.\"",
        "\"I haven't got a great deal to say to somebody I've only just met, but you're welcome to stand there while I work.\""
      ],
      Acquainted: [
        "\"I worked a real forge back home, with a proper chimney and a floor that wasn't sand, so you'll forgive me calling this a fire pit.\"",
        "\"You've got a decent eye for when to push and when to wait. I did notice that, for what it's worth, though I wasn't going to be the one to bring it up.\""
      ],
      Friendly: [
        "\"My little brother and I found an old sword buried near our home once. It was half rusted through by the time we found it. Started all this, if I'm honest.\"",
        "\"The Secretary drives a hard bargain. I respect it more than I let on.\""
      ],
      Close: [
        "\"I didn't want to come on this expedition, you know. Glad I did, now.\"",
        "\"Wren doesn't miss a great deal, which is unsettling the first few times you catch them at it and rather a comfort after that.\""
      ],
      Devoted: [
        "\"Whatever's out there in those ruins, I'd rather face it beside you than sit safe back here.\""
      ]
    },
    appearance: "Built like the anvil he works — broad through the shoulders, forearms scarred pale from old burns. Keeps his beard short so it won't catch a spark. Wears the same singed leather apron whether he's at the forge or not.",
    uniqueTrait: "forgemarked",
    startingTraits: ["brave", "stoic"],

    // `dialogue` is itself an object. Each key inside it is one
    // "node" (one screen) of conversation. "start" is a special
    // name by convention — it's always the FIRST node shown when
    // the player begins talking to this NPC (game.js looks for
    // it by that exact name).
    dialogue: {

      start: {
        // `text` is normally just a string, but it CAN be a
        // function of `state` instead — game.js checks for this
        // (see renderDialogue) and calls it to get the actual
        // string to display. This is what lets Tom's greeting
        // react to how much he likes the player, using the
        // relationship system from systems/relationships.js.
        text: (s) => {
          // If he's mid-commission, lead with a work update —
          // getCommissionProgress is from systems/commissions.js.
          const progress = getCommissionProgress(s, "tomBlacksmith");
          if (progress) {
            if (progress.isComplete) {
              return `"Your ${progress.job.name.toLowerCase()} is finished — come collect it."`;
            }
            return `"Still working on your ${progress.job.name.toLowerCase()}. ${progress.daysWorked} of ${progress.daysRequired} days of work done."`;
          }
          if (getRelationship(s, "tomBlacksmith") >= 5) {
            return "\"Back again, are you — it's always good to see a face I recognise around here.\"";
          }
          return "\"Careful past the treeline, stranger. Wolves have been bold lately.\"";
        },

        // `choices` as a function so the available options can
        // change depending on whether he has work in progress.
        choices: (s) => {
          const progress = getCommissionProgress(s, "tomBlacksmith");
          const busyOnProject = getProjectFor(s, "tomBlacksmith") !== null;
          const options = [];

          if (progress && progress.isComplete) {
            options.push({
              label: `Collect your ${progress.job.name}`,
              effect: (s2) => { collectCommission(s2, "tomBlacksmith"); },
              next: "collected"
            });
          } else if (!progress && busyOnProject) {
            // He can only work on one thing — a colony project
            // he's assigned to blocks a personal commission, same
            // as the reverse. No option shown, just an explanation.
            options.push({ label: "Ask to see his wares", next: "busyElsewhere" });
          } else if (!progress) {
            options.push({ label: "Ask to see his wares", next: "shop" });
            options.push({ label: "Commission a custom blade", next: "commission" });
          }

          options.push({
            label: "Ask how he's been",
            effect: (s) => { adjustRelationship(s, "tomBlacksmith", 2, "conversation"); },
            advancesTime: true,
            next: (s) => "smalltalk"
          });
          options.push({ label: "Leave", next: null });
          return options;
        }
      },

      // A random pick from whichever pool matches the current
      // relationship tier — see pickTalkLine in game.js. Different
      // things get said to a stranger than to someone he trusts.
      smalltalk: {
        text: (s) => pickTalkLine(s, "tomBlacksmith"),
        choices: [{ label: "Leave", next: null }]
      },

      commission: {
        text: "\"A blade made proper takes days at the forge — more if we're still working out of a fire pit. Twenty gold, and I'll start today, though I can't very well hammer steel if you've got me out in the ruins.\"",

        // A FUNCTION, so the quoted number is calculated when
        // the player opens this node — not when the file first
        // loads (at which point `state` doesn't exist yet, and
        // the forge's level could since have changed anyway).
        choices: (s) => [
          {
            label: `Commission Iron Sword (20 gold, ${getCommissionDays(s, "ironSwordCommission")} days of work)`,
            effect: (s2) => {
              // startCommission (systems/commissions.js) charges the gold and
              // returns whether it succeeded, same true/false
              // pattern as spendResource.
              s2.flags.lastCommissionSucceeded = startCommission(s2, "ironSwordCommission");
            },
            next: (s2) => s2.flags.lastCommissionSucceeded ? "commissioned" : "failedPurchase"
          },
          { label: "Never mind", next: "start" }
        ]
      },

      commissioned: {
        text: "\"Right then, that's three days of honest work and she'll be yours at the end of it.\"",
        choices: [{ label: "Leave", next: null }]
      },

      collected: {
        text: "\"There she is, and I balanced her myself, which you'll feel the moment you pick her up.\"",
        choices: [{ label: "Leave", next: null }]
      },

      shop: {
        text: "\"Fifteen gold for a properly made blade, and I'd say it's worth every coin of it.\"",

        // `choices` can be a FUNCTION of state too, same idea as
        // `text` — needed here because the PRICE itself changes
        // once the player's relationship with Tom is high
        // enough, not just the label text around it.
        choices: (s) => {
          const trusted = getRelationship(s, "tomBlacksmith") >= 5;
          // Base price, minus a loyalty discount, minus whatever
          // the colony's trading post shaves off. Math.max keeps
          // it from ever hitting zero or going negative.
          const discount = getBuildingEffect(s, "tradingPost", "priceDiscount");
          const price = Math.max(1, (trusted ? 10 : 15) - discount);

          return [
            {
              label: trusted
                ? `Buy Iron Sword (${price} gold — loyalty discount!)`
                : `Buy Iron Sword (${price} gold)`,

              // `effect` and `next` below both use `price` even
              // though the `choices` function that created
              // `price` already finished running by the time
              // either of them actually executes. This works
              // because of CLOSURES: a function "remembers" the
              // variables from the scope it was created in, even
              // after that outer function has returned. `price`
              // stays alive in memory as long as SOMETHING
              // (these two functions) still refers to it.
              effect: (s) => {
                s.flags.lastPurchaseSucceeded = spendResource(s, "gold", price);
                if (s.flags.lastPurchaseSucceeded) {
                  s.inventory.push("ironSword");
                  // "commerce" is the affection SOURCE — traits
                  // that care about buying vs. talking vs.
                  // gifting can treat this differently.
                  adjustRelationship(s, "tomBlacksmith", 3, "commerce");
                }
              },
              next: (s) => s.flags.lastPurchaseSucceeded ? "boughtSword" : "failedPurchase"
            },
            {
              label: "Buy Wildflowers (4 gold)",
              effect: (s) => {
                s.flags.lastPurchaseSucceeded = spendResource(s, "gold", 4);
                if (s.flags.lastPurchaseSucceeded) s.inventory.push("wildflowers");
              },
              next: (s) => s.flags.lastPurchaseSucceeded ? "shop" : "failedPurchase"
            },
            {
              label: "Buy Silver Locket (25 gold)",
              effect: (s) => {
                s.flags.lastPurchaseSucceeded = spendResource(s, "gold", 25);
                if (s.flags.lastPurchaseSucceeded) s.inventory.push("silverLocket");
              },
              next: (s) => s.flags.lastPurchaseSucceeded ? "shop" : "failedPurchase"
            },
            { label: "Never mind", next: "start" }
          ];
        }
      },

      failedPurchase: {
        text: "\"I'm sorry, but you haven't the gold for that just yet.\"",
        choices: [{ label: "Leave", next: null }]
      },

      boughtSword: {
        text: "\"Wield it well, and bring it back to me if it ever needs looking at, because a blade that's been used properly always does eventually.\"",
        choices: [{ label: "Leave", next: null }]
      }
    }
  },

  // A flavor + relationship NPC. Her building-management job
  // still lives in the separate Town Hall screen (renderTownHall
  // in game.js) — this dialogue is just what she says/does when
  // you talk to her directly.
  secretary: {
    id: "secretary",
    linkModifier: "opening",
    colour: "#c49a2f",
    // Topic lines. Cadence: a complete statement, then a clause
    // that narrows it. She revises toward precision.
    lines: [
      { when: ["atWork"], text: "\"One moment. I am in the middle of a column and I will lose it.\"" },
      { when: ["atWork"], text: "\"We have eleven days of stores. Nine, if the weather turns and nobody reaches the woodlot.\"" },
      { when: ["foodShort"], text: "\"Four days. I have checked it twice and it is four days, and I would rather you heard it from me.\"" },
      { when: ["partyHurt"], text: "\"It has been recorded. Not because it needs recording, but because doing nothing was worse.\"" },
      { when: ["raining"], text: "\"The ink runs. I have moved the ledgers twice already this morning.\"" },
      { when: ["buildingUp"], text: "\"Two days remaining on that frame, assuming nobody is pulled off it, which somebody always is.\"" },
      { when: ["settled"], text: "\"The figures are beginning to look like a town rather than an expedition. I have not said so to anyone else.\"" },

      { topic: "work", text: "\"Ledgers, chiefly. If you need a figure for anything, you shall have it within the hour.\"" },
      { topic: "work", text: "\"Everything that arrives is written down, and everything that leaves is written down, and the difference is the whole of my employment.\"" },
      { topic: "work", minRegard: 20, text: "\"It is not interesting work. It is necessary work, and I have found I prefer the second thing.\"" },

      { topic: "colony", text: "\"Solvent, barely. That is a better answer than I could have given you a month ago.\"" },
      { topic: "colony", minRegard: 20, text: "\"We are spending faster than we are producing. That is normal for a first season, and I would still like it to stop.\"" },

      { topic: "others", minRegard: 6, text: "\"Tom pretends the numbers do not interest him, which they very much do. He simply does not care to be seen reading them.\"" },
      { topic: "others", minRegard: 6, text: "\"Bram gives away more than he records. I have stopped correcting the record.\"" },

      { topic: "themselves", minRegard: 20, text: "\"Thirty-four. Good with figures and poor with mornings.\"" },
      { topic: "themselves", minRegard: 48, text: "\"Sleep is difficult. There is rather too much to account for, and I would be grateful if you did not repeat that.\"" },

      { topic: "past", minRegard: 48, text: "\"There was a merchant house. It went under in a single season, and I saw it coming and was not senior enough to be listened to.\"" },
      { topic: "past", minRegard: 95, text: "\"Watching something collapse under bad accounting once was sufficient. That is the entire reason I am standing on this beach.\"" }
    ],

    name: "Mira Callenwood",
    firstName: "Mira", lastName: "Callenwood",
    species: "human",
    pronouns: "she/her",
    presentation: "Presents plainly and practically; dresses for the work, not the room.",
    age: 34,
    birthday: { season: "Thaw", day: 22 },
    knownLikes: [],
    knownDislikes: [],
    trueLikes: ["silverLocket", "gildedAntler", "spunCloth"],
    trueDislikes: ["goblinScrap"],
    relations: [],
    face: "Sharp-featured and quick-eyed, with the particular expression of someone already three steps into a calculation you haven't finished stating.",
    build: "Slight and upright. Sleeves always rolled to precisely the same fold.",
    background: [
      { atRegard: 0, text: "Volunteered for the expedition. Nobody else wanted the paperwork end of it." },
      { atRegard: 6, text: "Ran figures for a mainland merchant house that went under in a single season." },
      { atRegard: 20, text: "She doesn't intend to watch something collapse under bad accounting twice." },
      { atRegard: 48, text: "She doesn't sleep well. Says there's too much to account for, and asks you not to repeat it." }
    ],

    recruitable: true,
    classId: "quartermaster",
    growthModifiers: { strength: 0.85, health: 0.9, defense: 1.2, dexterity: 1.0, accuracy: 1.0, willpower: 1.15 },
    talkPools: {
      Wary: [
        "\"I keep the ledgers. If you need a figure for anything, I can have it for you within the hour.\""
      ],
      Acquainted: [
        "\"I volunteered for the paperwork end of this expedition because nobody else would, and it has turned out to suit me well enough.\""
      ],
      Friendly: [
        "\"Back home I ran figures for a merchant house that went under in a season. I don't intend to let that happen twice.\"",
        "\"Tom pretends the numbers don't interest him, which they very much do. He just won't say so.\""
      ],
      Close: [
        "\"I do not sleep especially well most nights, because there is rather too much to account for, and I would be grateful if you did not repeat that to anyone.\"",
        "\"Wren asked me once what I was running from, coming here. I still don't have a good answer.\""
      ],
      Devoted: [
        "\"Whatever this colony becomes, I want it on record that you're the reason it held together.\""
      ]
    },
    appearance: "Neat in a way that looks deliberate rather than natural — sleeves always rolled to the same fold, a ledger never far from her hand. Sharp-eyed, quick to size up a room. Favors practical colors that don't show dust.",
    uniqueTrait: "ledgerMinded",
    startingTraits: ["materialistic", "warmhearted"],

    // `schedule` is what systems/schedules.js reads to decide
    // where she actually shows up. Keys must be one of the
    // TIME_PERIODS from systems/time.js; values must be a real
    // location id from data/locations.js.
    // Only WORK hours are fixed — morning and noon are her job.
    // Dusk and night are no longer hardcoded: they now come from
    // her personality via getEveningLocation (systems/schedules.js),
    // same as anyone else with no explicit entry for that period.
    schedule: {
      morning: "townHall",
      noon: "townHall"
    },

    dialogue: {
      start: {
        text: (s) => {
          if (getRelationship(s, "secretary") >= 5) {
            return "\"Always a pleasure, and do let me know if you'd like the fuller picture on our town projects.\"";
          }
          return "\"Welcome to it, and if you've got the gold, I can put it toward the town's projects — just ask to review them.\"";
        },
        choices: [
          {
            label: "Chat for a while",
            // "conversation" source — her warmhearted trait
            // boosts this, her materialistic trait dampens it.
            // The two multiply together (see
            // getAffectionMultiplier), so the net effect here is
            // 1.75 x 0.5 = 0.875, slightly under normal.
            effect: (s) => { adjustRelationship(s, "secretary", 2, "conversation"); },
            // This IS a "notated action" that spends time — one
            // full period ticks forward just from choosing this.
            advancesTime: true,
            next: null
          },
          { label: "Leave", next: null }
        ]
      }
    }
  },

  // The therapist. Her value isn't affection or combat — it's
  // INFORMATION: she's the only place the player can see how
  // traits actually work (which are permanent, how close a
  // temporary one is to hardening or fading). Without her, the
  // trait system's thresholds are invisible and its behavior
  // reads as random.
  wrenTheListener: {
    id: "wrenTheListener",
    linkModifier: "echo",
    colour: "#7a5aa8",
    // Topic lines. Cadence: an observation about the listener,
    // then a question that hands the conversation back.
    lines: [
      { topic: "work", text: "\"Listening, mostly. That is genuinely the whole of it — people sit down and talk and I happen to be here.\"" },
      { topic: "work", text: "\"Somebody has to be the person who is always in the same place. Have you noticed how much that matters out here?\"" },
      { topic: "work", minRegard: 20, text: "\"The trick is knowing which silences to leave alone. Do you find that's true of your work as well?\"" },

      { topic: "colony", text: "\"It is holding together better than the mainland ever managed, and there are six of us. What do you make of that?\"" },
      { topic: "colony", minRegard: 20, text: "\"Everybody here has told me what they think of everybody else. Nobody has asked what I think back — which is restful, in its way.\"" },

      { topic: "others", minRegard: 6, text: "\"Tom swears at that fire like it owes him money. Does he do that when you're there, or is it a private arrangement?\"" },
      { topic: "others", minRegard: 6, text: "\"Mira came in at dusk and sat for an hour without writing a single thing down, which from her is practically a confession.\"" },
      { topic: "others", minRegard: 20, text: "\"Fen described you to me once by your walk. I don't think she realised she'd said anything unusual.\"" },

      { topic: "themselves", minRegard: 20, text: "\"There is not a great deal to tell, and you are better at asking than most people who try. Where did you learn that?\"" },
      { topic: "themselves", minRegard: 48, text: "\"Nobody here has wanted anything from me yet. It has been a month. Is that normal, in a place like this?\"" },
      { topic: "themselves", minRegard: 95, text: "\"You have never once asked me what I know about the others, and I don't think you understand what that is worth.\"" },

      { topic: "past", minRegard: 48, text: "\"A confidant, in a great house. The person the family talked to, and talked in front of.\"" },
      { topic: "past", minRegard: 48, text: "\"When the house went under the debts were assigned to whoever could be made to carry them. Nobody believes a servant who knows too much.\"" },
      { topic: "past", minRegard: 95, text: "\"Being good at it is the part that sits badly. That is precisely what they used, in the end.\"" }
    ],

    name: "Wren Sable",
    firstName: "Wren", lastName: "Sable",
    species: "human",
    pronouns: "they/them",
    presentation: "Dresses carefully in clothes that have been mended more than once, and mended well.",
    age: 29,
    birthday: { season: "Long Dark", day: 3 },

    classId: "listener",
    recruitable: true,

    // --- THE FLAW IS THE POINT ---
    // Wren is genuinely good at drawing people out, and uses it
    // to avoid being drawn out themselves. They will know
    // everything about everyone in the colony within a season
    // and volunteer nothing. From outside that reads as warmth.
    // It is closer to a wall.
    face: "A face built for listening — steady, unhurried, giving back just enough to keep you talking. It takes a while to notice how little of it is about them.",
    build: "Slight, and very still. People who move that little have usually learned there was a reason to.",

    growthModifiers: { strength: 0.8, health: 0.9, defense: 1.0, dexterity: 1.1, accuracy: 1.1, willpower: 1.3 },

    trueLikes: ["spunCloth", "driedHerbs", "silverLocket"],
    trueDislikes: ["goblinScrap"],

    schedule: { morning: "tavern", noon: "tavern", dusk: "tavern" },

    // --- WHAT YOU LEARN, AND WHEN ---
    // Facts arrive before the feeling about them, which is how
    // people actually disclose. The last entry is the only place
    // Wren is seen rather than seeing.
    background: [
      { atRegard: 0, text: "Keeps the tavern end of the camp. People end up talking to them without quite deciding to." },
      { atRegard: 6, text: "Worked in a great house on the mainland. Won't say which one, and changes the subject smoothly enough that you don't notice for a while." },
      { atRegard: 20, text: "They were the house's confidant — the person the family talked to, and talked in front of. They know a great deal about people who would rather they didn't." },
      { atRegard: 48, text: "When the house went under the debts were assigned to whoever could be made to carry them. Nobody was going to believe a servant who knew too much, so the servant carried them." },
      { atRegard: 95, text: "They have never once told you a thing about themselves that you didn't go looking for. When you say so they go quiet for a while, and then say that nobody has noticed before, and that they aren't sure whether that's a relief." }
    ],

    // --- HOW THEY TALK ---
    // Warm, economical, deflects with a question. As regard
    // climbs the deflections thin out. They never become
    // effusive; the change is simply that they answer.
    // VOICE NOTE: Wren manages conversations for a living, so
    // their speech should be the smoothest in the colony —
    // connected clauses, not clipped fragments. Someone who
    // talks in two-word sentences is someone who is bad at
    // talking, which is the opposite of this character.
    // DISCLOSURE LADDER — the thing I got wrong first time.
    //
    // At WARY and ACQUAINTED the flaw is DEMONSTRATED, never
    // described. Wren simply deflects; the player should walk
    // away having learned nothing about her and not quite
    // notice why. Only at CLOSE and above does she start
    // naming what she does, and the Devoted tier is the first
    // time she volunteers anything unprompted.
    //
    // A stranger who opens with their central insecurity is
    // not a character, it is a character SHEET read aloud.
    talkPools: {
      // Pure deflection. Every line turns the attention back
      // outward. Nothing here is about her.
      Wary: [
        "\"That's a face somebody's been wearing all morning — do you want to sit down, or would you rather I pretended not to have seen it?\"",
        "\"Tell me about the water business instead, would you? I've heard two versions of that story and neither of them quite held together.\"",
        "\"There's tea of a sort, if you want it. It's mostly hot, which is the best I'll say for it.\"",
        "\"How did you find the walk up? Everyone says the same thing about that slope and I'd like to hear whether you agree.\""
      ],
      // Still deflecting, but she's started paying attention to
      // you specifically. The warmth arrives as noticing.
      Acquainted: [
        "\"Tom swears at that fire pit like it owes him money, and I've reached the point of finding the sound restful — does that strike you as a bad sign?\"",
        "\"Somebody's not been sleeping. Don't tell me about it if you'd rather not — but the corner's out of the wind, if you want it.\"",
        "\"Mira came in at dusk and sat for an hour without writing a single thing down, which from her is practically a confession.\"",
        "\"Every person on this island has told me what they think of every other person on it, and not one of them has asked what I think back. It's restful, in its way.\""
      ],
      // The first cracks. She notices her own habit but frames
      // it as observation about the colony, not confession.
      Friendly: [
        "\"I keep waiting for somebody here to want something from me, and it's been the better part of a month now, which I find more disorienting than I expected to.\"",
        "\"In the house I worked in, the whole trick was knowing which silences to leave alone — do you find that's true here as well, or is it only me?\"",
        "\"You asked me a question a week ago and I gave you an answer that wasn't one, which I noticed at the time, and I'd assume you did as well.\"",
        "\"Ask me something I can't turn back on you, would you? I'd genuinely like to find out whether I still can.\""
      ],
      // Now she can name it. This is where the earlier lines
      // were wrongly placed.
      Close: [
        "\"People talk to me, and I have never entirely worked out whether that's a skill I have or just something I learned to do so that nobody would look too closely at me.\"",
        "\"I was very good at my job, and that's the part that sits badly, because being good at it is precisely what they used when it came to it.\"",
        "\"When you first sat down across from me I catalogued you — where you'd break, what you wanted, what you'd trade to get it — and it took me the better part of a month to stop doing it.\"",
        "\"You know what I miss about any of it? Not one single thing, and I left a whole life behind, which frightens me considerably more than the debt ever did.\""
      ],
      // The only tier where she offers something without being
      // asked. That IS the payoff of the arc.
      Devoted: [
        "\"I'm going to tell you something without being asked first, and you can decide for yourself whether that counts as progress: I'm glad it was this island, and glad it was these people.\"",
        "\"If this place goes under the way the last one did, I'd like it on the record somewhere that it wasn't the same thing at all, because this time I chose to be standing in it.\"",
        "\"You have never once asked me what I know about the others, and I don't think you have any idea what that's actually worth to me.\""
      ]
    },



    // --- PLOT HOOKS ---
    // Wren is best placed to notice what the crown is doing,
    // because reading what people aren't saying is their trade.
    // These fire from story flags rather than regard.
    // NOTE: these must be NODES ({ text, choices }), not bare
    // strings keyed by flag. A bare string here crashed
    // renderDialogue and left the screen with dead buttons.
    dialogue: {
      start: {
        text: (s) => {
          // Story flags take precedence over small talk — the
          // thing just discovered is what they want to discuss.
          if (s.flags.thornwardenFelled && !s.flags.wrenSaidThornwarden) {
            s.flags.wrenSaidThornwarden = true;
            return "\"It was guarding the door. Not the hill, not the wood, the door. Nothing guards a door unless somebody told it to, once, a very long time ago.\"";
          }
          if (s.flags.sawStandingStone && !s.flags.wrenSaidStone) {
            s.flags.wrenSaidStone = true;
            return "\"You found writing down there, I hear. I'd like to see it when there's time — not because I can read it, but because whoever cut it was saying something to somebody, and I'd like to know what kind of something.\"";
          }
          return pickTalkLine(s, "wrenTheListener");
        },
        choices: [
          { label: "Talk a while", node: "talk" },
          { label: "Offer them something", node: "gift" },
          { label: "Leave them to it", node: "__leave" }
        ]
      },
      talk: {
        text: (s) => "Wren Sable: " + pickTalkLine(s, "wrenTheListener"),
        choices: [
          { label: "Keep talking", node: "talk" },
          { label: "Leave them to it", node: "__leave" }
        ]
      }
    }
  }

  // HOW TO ADD A NEW NPC:
  // 1. Add a new key at this level, e.g. `innkeeperMara: { ... }`.
  // 2. Give it `id`, `name`, and a `dialogue` object.
  // 3. Every dialogue object needs a "start" node.
  // 4. Every node needs `text` and a `choices` array.
  // 5. Every choice needs `label` and `next` (a node name, or
  //    `null` to end the chat). `effect` is optional.
  // 6. Reference the new npc's key in a location's `npcs` array
  //    (data/locations.js) so the player can actually meet them.

,
  // ===========================================================
  // BRAM OCKLEY — the Cook
  // ===========================================================
  // THE FLAW: he is generous in a way that creates debt. Bram
  // feeds everyone, constantly, and keeps a quiet tally of it.
  // He needs to be needed, and he notices — without ever saying
  // so — when somebody doesn't notice him back.
  //
  // Why that flaw and not a sadder one: it is genuinely likeable
  // on contact, it curdles slowly rather than announcing itself,
  // and it puts real friction into a found-family story without
  // making anybody a villain.
  //
  // It also caused his situation. He fed people who could not
  // pay, extended credit until there was none left, and lost the
  // place. He has not learned anything from this and is doing it
  // again here, which is the whole of his arc.
  bramTheCook: {
    id: "bramTheCook",
    linkModifier: "rebound",
    colour: "#d97b2a",
    name: "Bram Ockley",
    firstName: "Bram", lastName: "Ockley",
    species: "human",
    pronouns: "he/him",
    presentation: "Aprons over everything, sleeves shoved up past the elbow, permanently slightly burnt somewhere.",
    age: 44,
    birthday: { season: "High Sun", day: 14 },

    classId: "chef",
    recruitable: true,
    hiringCost: 45,

    face: "A wide, weathered, immediately friendly face that works very hard at being friendly and does not appear to find it tiring.",
    build: "Broad through the shoulders and going soft, with forearms that say he has carried heavy things for thirty years.",

    growthModifiers: { strength: 0.9, health: 1.15, defense: 1.0, dexterity: 0.85, accuracy: 1.0, willpower: 1.25 },

    trueLikes: ["driedHerbs", "spunCloth", "strangeFruit"],
    trueDislikes: ["boneDust"],

    // The cookfire IS the tavern location — one hearth serves
    // as both, which is why Wren and Bram share a room.
    schedule: { morning: "tavern", noon: "tavern", dusk: "tavern" },

    // Appears on the hiring list once there is a kitchen worth
    // crossing for.
    requiresDay: 6,
    requiresBuildingId: "waterSupply",
    requiresBuildingLevel: 1,

    // --- THE DISCLOSURE LADDER ---
    // 0-20: only what he does. 48: the shape of what went wrong.
    // 95: the thing he has never said out loud, which is the
    // tally, and he does not frame it as a confession even then.
    background: [
      { atRegard: 0, text: "Runs the cookfire. Has fed you at least twice already and does not appear to have registered doing it." },
      { atRegard: 6, text: "Kept a place on the mainland — an eating house near the docks, open late, known for it." },
      { atRegard: 20, text: "The eating house went under. He talks about it the way you talk about weather, which is to say constantly and without ever saying anything." },
      { atRegard: 48, text: "He fed people who could not pay. Not once or twice — as a policy, for eleven years, on credit he never collected. The debts that followed him here are other people's meals." },
      { atRegard: 95, text: "He knows exactly how many times each person in this colony has thanked him. He has never said so, he would be mortified if you knew, and he cannot stop counting." }
    ],

    // ===========================================================
    // LINES
    // ===========================================================
    // Every line has an OCCASION. Nothing here is a free-floating
    // character statement — each one is a response to where he
    // is, what's happening, or what you asked.
    //
    // That's the fix for dialogue that reads as written: when a
    // line is about the rain, or about the stew being thin, it
    // can be completely plain and still do its job, because the
    // situation carries the meaning instead of the prose.
    lines: [

      // ---- AT THE COOKFIRE, WHICH IS WHERE HE ALWAYS IS ----
      { when: ["atWork"], text: "\"Mind the handle, it's been over the fire.\"" },
      { when: ["atWork"], text: "\"Two more minutes on this. You can wait two minutes.\"" },
      { when: ["atWork"], text: "\"There's a bowl there with your name on it. Not literally. I've not got that much time.\"" },
      { when: ["atWork"], text: "\"I've been at this since before light and I'll be at it after dark, and if you ask me what I'm making I'll tell you it's stew, and if you ask me what's in the stew we'll both be here a while and neither of us will enjoy it.\"" },
      { when: ["atWork", "morning"], text: "\"Porridge. I know. I'm as sick of it as you are.\"" },
      { when: ["atWork", "night"], text: "\"Pot's off. There's bread and there's the end of the cheese, and you're welcome to both.\"" },

      // ---- THE SITUATION IN THE COLONY ----
      { when: ["foodShort"], text: "\"I'm stretching it. Don't tell anyone I said so, they'll only start watching their bowls.\"" },
      { when: ["foodShort"], text: "\"We've four days of proper meals left. After that it's cleverness, and I'm not that clever.\"" },
      { when: ["foodShort"], text: "\"I've been thinning it a bowl at a time since the week began, a little more each night so nobody could point at the evening it got worse, and I'd be grateful if you let me carry on doing that quietly.\"" },
      { when: ["partyHurt"], text: "\"Get them sitting down and I'll bring it over. Don't argue with me about it.\"" },
      { when: ["someoneSick"], text: "\"Kept a broth back for them. It's not medicine, but it's hot and it's salty and it does something.\"" },
      { when: ["raining"], text: "\"Everything tastes of rain today. Even the bread. I don't know how it gets in.\"" },
      { when: ["cold"], text: "\"Fire's earning its keep this month.\"" },
      { when: ["hot"], text: "\"Nobody wants stew in this. I made it anyway. Eat it anyway.\"" },
      { when: ["earlyDays"], text: "\"Half of what I've got is in crates and the other half's a rumour.\"" },
      { when: ["buildingUp"], text: "\"Whoever's on that frame has been at it since dawn. I'll take something down to them.\"" },
      { when: ["newArrival"], text: "\"New face. I've put an extra bowl out. You can tell them or you can let them find it.\"" },
      { when: ["theyreHurt"], text: "\"It's my arm, not my hands. I can still stir a pot with one of those.\"" },
      { when: ["wasOnExpedition"], text: "\"I've walked further today than in the last ten years put together. Sit down before I do.\"" },

      // ---- ASKED ABOUT THE WORK ----
      { topic: "work", text: "\"Two meals a day, six people, and whatever the island feels like giving up. That's the whole of it.\"" },
      { topic: "work", text: "\"I need salt. I'll keep saying it until somebody finds me some.\"" },
      { topic: "work", when: ["foodShort"], text: "\"Right now the work is making four days look like seven. Ask me something easier.\"" },
      { topic: "work", minRegard: 20, text: "\"It's not cooking, what I do here. Cooking's when you've got a choice. This is arithmetic.\"" },

      // ---- ASKED ABOUT THE COLONY ----
      { topic: "colony", text: "\"It's holding. That's more than I'd have said a fortnight ago.\"" },
      { topic: "colony", minRegard: 20, text: "\"There's a thing that happens about the third week anywhere, where people stop asking when they're going home and start complaining about the food instead, and I've always taken that as the moment a place becomes a place.\"" },
      { topic: "colony", when: ["earlyDays"], text: "\"Ask me in a month. Right now we're all just wet and pretending not to be.\"" },
      { topic: "colony", when: ["settled"], text: "\"There's a path worn between my fire and the water now. People made that with their feet. I like it more than I can account for.\"" },

      // ---- ASKED ABOUT THE OTHERS ----
      { topic: "others", minRegard: 6, text: "\"Tom eats standing up and won't be told. Mira takes exactly as much as she needs and not a spoonful over.\"" },
      { topic: "others", minRegard: 6, text: "\"Wren won't take seconds if you're watching. So I stopped watching.\"" },
      { topic: "others", minRegard: 20, text: "\"Nobody here asks anybody else how they are. I've noticed. I've not done anything about it.\"" },

      // ---- ASKED ABOUT THEMSELVES ----
      { topic: "themselves", minRegard: 20, text: "\"Not much to tell. I cook, I've always cooked, my father cooked.\"" },
      { topic: "themselves", minRegard: 20, text: "\"Forty-four. Knees gone. Otherwise no complaints worth your time.\"" },
      { topic: "themselves", minRegard: 48, text: "\"I had a place near the docks. Open late. It's not there now.\"" },
      { topic: "themselves", minRegard: 95, text: "\"You've asked me that four times now, across about two months.\" He wipes his hands. \"I counted. That's the sort of thing I do.\"" },

      // ---- ASKED WHAT BROUGHT HIM HERE ----
      { topic: "past", minRegard: 48, text: "\"I fed people who couldn't pay. For eleven years. Then one day I couldn't pay either, and it turns out that's the part they come after you for.\"" },
      { topic: "past", minRegard: 48, text: "\"My wife asked me once why I couldn't just tell a person I liked them. Instead of the plate.\" He shrugs. \"I didn't have an answer.\"" },
      { topic: "past", minRegard: 95, text: "\"I'm doing it again here. I know I am. I've thought about stopping and I'd honestly rather not find out what's left.\"" }
    ],

    dialogue: {
      // `__topics` is handled by the engine: it builds the
      // subject list from what this person will actually talk
      // about at your current standing.
      start: {
        text: (s) => {
          const line = pickContextualLine(s, "bramTheCook", "idle");
          return line ? line.text : "\"Mm.\"";
        },
        choices: [
          { label: "Talk", next: "__topics" },
          { label: "See what's in the pot", next: "shop" },
          { label: "Give a gift", next: "gift" },
          { label: "Leave him to it", next: "__leave" }
        ]
      },
      shop: {
        text: "Bram Ockley: \"It's stew. It's always stew. The question is what's in it, and the answer is best left alone.\"",
        choices: [
          { label: "Take a bowl", next: "__leave",
            effect: (s) => { addResource(s, "food", 3); } },
          { label: "Not just now", next: "start" }
        ]
      }
    }
  },

  // ===========================================================
  // FEN DARROW — the Hunter
  // ===========================================================
  // WHY SHE CAME: not money. She saw a pelt in a mainland market
  // two years ago and could not identify the animal, asked
  // everyone who might know, and nobody could tell her. She has
  // been trying to reach this island ever since. Pure, slightly
  // unreasonable curiosity.
  //
  // THE FLAW: she is interested in things, not people. She will
  // read a wolf's gait across a clearing and miss that the
  // person beside her is crying. Not coldness — genuine
  // elsewhere-ness. She has enormous attention and has never
  // once thought to aim it at a person.
  //
  // THE ARC: discovering that people are also observable, and
  // that the attention she already has is a form of care if she
  // points it anywhere.
  fenTheHunter: {
    id: "fenTheHunter",
    linkModifier: "lateBloom",
    colour: "#4f8f3e",
    name: "Fen Darrow",
    firstName: "Fen", lastName: "Darrow",
    species: "human",
    pronouns: "she/her",
    presentation: "Dressed for weather and for sitting still in it for a long time.",
    age: 31,
    birthday: { season: "Turning", day: 19 },

    classId: "hunter",
    recruitable: true,
    hiringCost: 55,

    face: "Sunburnt across the nose and nowhere else, from a lifetime of looking at things with her hat brim down.",
    build: "Wiry, and unnervingly still until she isn't.",

    growthModifiers: { strength: 1.0, health: 0.95, defense: 0.9, dexterity: 1.25, accuracy: 1.3, willpower: 1.0 },

    trueLikes: ["wolfPelt", "wolfFang", "strangeFruit"],
    trueDislikes: ["silverLocket"],

    schedule: { morning: "treeline", noon: "treeline", dusk: "townHub" },

    // She turns up once there is something worth looking at —
    // which is to say, once you have brought something back that
    // nobody can name.
    requiresDay: 8,
    requiresFlag: "foundRuinMetal",

    background: [
      { atRegard: 0, text: "Came off the boat with a bow, a roll of paper and no visible interest in where she would sleep." },
      { atRegard: 6, text: "She is drawing the animals. All of them, in a book she will not let anybody hold." },
      { atRegard: 20, text: "She saw a pelt in a mainland market two years ago and could not name the animal. Nobody could. She has been trying to get here ever since." },
      { atRegard: 48, text: "There was a post at the naturalists' hall she was expected to take. She did not take it, and by all accounts they are still holding it open out of confusion." },
      { atRegard: 95, text: "She has started drawing people in the back of the book. Badly, and without telling anyone. You are in it twice." }
    ],

    // ---- LINES ----
    // Her tell: ask her anything and she answers with an
    // observation about the physical world. That IS the flaw,
    // demonstrated, at every regard below Close.
    lines: [
      // At the treeline, which is where she is.
      { when: ["atWork"], text: "\"Don't. Nest.\" She points with two fingers. \"Go round.\"" },
      { when: ["atWork"], text: "\"Something's been through here dragging a back leg. Two days, maybe three.\"" },
      { when: ["atWork"], text: "\"You walk loud. It's not a criticism, it's just information.\"" },
      { when: ["atWork", "morning"], text: "\"Birds went quiet about an hour ago and haven't started up again.\"" },
      { when: ["atWork", "night"], text: "\"I'm not lost and I'm not stuck. I'm waiting. There's a difference and people keep not seeing it.\"" },

      // Around camp, where she is less at home.
      { when: ["offDuty"], text: "\"Someone put a bowl in front of me. Twice.\" She seems to be asking you why." },
      { when: ["offDuty", "night"], text: "\"Too many people in here. I'll be outside.\"" },

      // Situations.
      { when: ["raining"], text: "\"Good. Everything comes out after rain and the ground holds a print for once.\"" },
      { when: ["cold"], text: "\"The deer are thinner this month than they should be. Something else is eating well.\"" },
      { when: ["partyHurt"], text: "\"Which one. How big.\" She has the paper out already. \"Show me with your hands.\"" },
      { when: ["someoneSick"], text: "\"Bark for that. Grows near the seep.\" Already standing. \"Should have said sooner.\"" },
      { when: ["foodShort"], text: "\"I'll go out tonight then. It's not a favour, I'd be going anyway.\"" },
      { when: ["wasOnExpedition"], text: "\"That thing at the arch doesn't move like an animal. I've been thinking about it all the way back.\"" },
      { when: ["newArrival"], text: "\"New one came in. Walks like they've been on a boat a while.\"" },
      { when: ["settled"], text: "\"Path worn down to the water now. Three months.\" She sounds faintly impressed. \"That's what people are, I suppose.\"" },

      // ---- ASKED ABOUT THE WORK ----
      { topic: "work", text: "\"I find things and then I draw them. The rest of it is walking.\"" },
      { topic: "work", text: "\"Forty-one species so far and eleven of those aren't in any book I've read.\"" },
      { topic: "work", when: ["foodShort"], text: "\"Today the work is meat. Usually it isn't. I don't mind either way.\"" },
      { topic: "work", minRegard: 20, text: "\"I'm not a good shot because I'm steady. I'm a good shot because I've watched the thing long enough to know where it'll be.\"" },

      // ---- ASKED ABOUT THE COLONY ----
      { topic: "colony", text: "\"It's all right. Nobody's cut the big trees down yet, which I appreciate.\"" },
      { topic: "colony", minRegard: 20, text: "\"You've got more people than I expected and they mostly get on. I've been in worse camps with fewer.\"" },

      // ---- ASKED ABOUT THE OTHERS ----
      // Note she describes them the way she describes animals.
      { topic: "others", minRegard: 6, text: "\"The big one at the fire favours his left knee going up a slope. He'll want to do something about that.\"" },
      { topic: "others", minRegard: 6, text: "\"The quiet one at the tavern watches the door. Not nervous — counting.\"" },
      { topic: "others", minRegard: 48, text: "\"Gait. Posture. What they favour.\" She stops. \"That's how I'd describe a deer. Sorry.\"" },

      // ---- ASKED ABOUT HERSELF ----
      // Every answer below Close swerves to an animal.
      { topic: "themselves", minRegard: 20, text: "\"Bird out past the treeline. Can't place the call.\" A shrug. \"That's most of what's in my head today.\"" },
      { topic: "themselves", minRegard: 20, text: "\"I sleep out. It's warmer than you'd think and there's less talking.\"" },
      { topic: "themselves", minRegard: 48, text: "\"You asked about me. I answered about a bird.\" A beat. \"Sorry. Habit.\"" },
      { topic: "themselves", minRegard: 95, text: "\"There's a section at the back of the book now. People. Badly done.\" She closes it. \"You're in there twice.\"" },

      // ---- ASKED WHAT BROUGHT HER HERE ----
      { topic: "past", minRegard: 48, text: "\"A pelt. In a market, two years ago. Grey with a red undercoat and nothing in any book matches it.\"" },
      { topic: "past", minRegard: 48, text: "\"I asked everyone who'd know. Nobody knew. That was the whole of it — nobody knew, and it was still out here somewhere.\"" },
      { topic: "past", minRegard: 95, text: "\"There was a post at the naturalists' hall. Good one. Still open, I think.\" She does not seem troubled by this. \"Thirty years writing up other people's notes.\"" }
    ],

    dialogue: {
      start: {
        text: (s) => {
          const line = pickContextualLine(s, "fenTheHunter", "idle");
          return line ? line.text : "\"Mm.\"";
        },
        choices: [
          { label: "Talk", next: "__topics" },
          { label: "Give a gift", next: "gift" },
          { label: "Let her work", next: "__leave" }
        ]
      }
    }
  },

  // ===========================================================
  // ODILE HARROW — the Physician
  // ===========================================================
  // BUILT FULLY TO THE NPC SPEC. The test case.
  //
  // PREOCCUPATION: the body. Nobody else occupies it. She notices
  // who is limping, who has stopped eating, whose hands shake.
  // Where Fen reads a wolf's gait, Odile reads yours.
  //
  // WHY SHE CAME: not money. A patient of hers died of something
  // she had read about and not recognised, and she has decided
  // the cure for that is to be somewhere nobody has catalogued
  // anything. She is here to be usefully ignorant.
  //
  // FLAWS (two, contradictory, which is the point):
  //   1. She tells people the truth about their bodies when they
  //      have not asked and do not want it.
  //   2. She will not admit when she does not know, because the
  //      last time she did not know, somebody died.
  // The second directly contradicts the first, and she cannot
  // see it.
  //
  // ARC: learning that "I don't know yet" is a thing she is
  // allowed to say out loud.
  odileTheDoctor: {
    id: "odileTheDoctor",
    name: "Odile Harrow",
    firstName: "Odile", lastName: "Harrow",
    species: "human",
    pronouns: "she/her",
    presentation: "Sleeves buttoned to the wrist in any weather, and scrupulously clean hands.",
    age: 38,
    birthday: { season: "Turning", day: 2 },
    colour: "#7fa8c9",

    classId: "doctor",
    recruitable: true,
    hiringCost: 60,
    requiresDay: 10,
    requiresBuildingId: "waterSupply",
    requiresBuildingLevel: 1,

    face: "Watchful in a way that is not quite eye contact — she is looking at your colour, your breathing, the way you are holding your shoulder.",
    build: "Upright and economical. Stands the way people stand when they expect to be on their feet for nine hours.",

    // POINT BUDGET: sums to 6.00.
    // Reads as: not strong, not durable, very steady, very
    // observant. Nothing here says "doctor" — it says a
    // careful person who has never done physical work.
    growthModifiers: {
      health: 0.88, strength: 0.80, defense: 0.97,
      dexterity: 1.12, accuracy: 1.18, willpower: 1.05
    },

    preoccupation: "the body",

    schedule: {
      morning: "townHub", noon: "townHub", dusk: "tavern"
    },

    trueLikes: ["driedHerbs", "spunCloth", "silverLocket", "strangeFruit"],
    trueDislikes: ["goblinScrap", "boneDust"],

    // BOND BIASES — forms Wary easily (she withholds), resists
    // Kindred (she categorises people before she likes them),
    // and forms Mentor readily because teaching is the one way
    // she can be uncertain out loud without admitting it.
    bondBiases: {
      wary: 1.4, mentor: 1.5, steady: 1.1,
      kindred: 0.6, infatuated: 0.5, contempt: 1.2
    },

    // LINK MODIFIER — Sustain. Her contribution returns Energy to
    // her, because keeping somebody working is how she recovers.
    linkModifier: "sustain",

    // ===========================================================
    // LINES — with CYCLING. Note maxRegard: the cold answers are
    // REPLACED by the warm ones rather than sitting alongside.
    // ===========================================================
    lines: [

      // ---- SITUATIONAL: the body, always ----
      { when: ["atWork"], text: "\"Hold still. You've been favouring that side since you came in.\"" },
      { when: ["atWork"], text: "\"Sit down before you ask me anything. You're grey.\"" },
      { when: ["atWork"], text: "\"Hands.\" She waits. \"Both of them. I want to see the nails.\"" },
      { when: ["atWork", "morning"], text: "\"You slept badly. Four hours, I'd say, and not consecutively.\"" },
      { when: ["offDuty", "night"], text: "\"Not on tonight. If it's bleeding I'm on, otherwise it waits until light.\"" },
      { when: ["atTheBar"], text: "\"One. I'm counting, and not for the reason you think — it's the sleep I care about.\"" },

      { when: ["someoneSick"], text: "\"It is not spreading. I have checked every person on this island twice, once in the morning and once after dark when a fever shows itself properly, and it is not spreading.\"" },
      { when: ["someoneSick"], text: "\"Fever is down, which means considerably less than people want it to mean, because a fever coming down is the body arguing rather than the body winning.\"" },
      { when: ["partyHurt"], text: "\"Put them on the table. Not the ground — the table.\"" },
      { when: ["partyHurt"], text: "\"That will knit. It will knit badly if they work on it before it has set, and they will work on it, because everybody here works on everything, so what I am telling you is that it will knit badly.\"" },
      { when: ["foodShort"], text: "\"Three of you have stopped eating properly. I know which three. I haven't said anything to them.\"" },
      { when: ["raining"], text: "\"Everyone's joints are worse. Mine included, before you ask.\"" },
      { when: ["cold"], text: "\"Chilblains, chest complaints and one case of something I want to keep an eye on.\"" },
      { when: ["hot"], text: "\"Drink more than you think you need. All of you. I will keep saying it.\"" },
      { when: ["earlyDays"], text: "\"Nobody here has had a proper examination. I've been working from how people walk.\"" },
      { when: ["settled"], text: "\"Six months and one broken arm. That's a very good number and nobody has noticed it.\"" },
      { when: ["theyreHurt"], text: "\"Aware of it. I can see it rather better than you can, and I have decided it can wait until the others are seen to.\"" },
      { when: ["wasOnExpedition"], text: "\"Further on foot today than in the last ten years, and something in the arch of it has opinions about that.\"" },
      { when: ["newArrival"], text: "\"New one. I'd like to look at them properly before they start lifting things.\"" },
      { when: ["buildingUp"], text: "\"Whoever's on that frame will do their back in. Not might. Will.\"" },

      // ---- TOPIC: WORK — cycles as she decides to be honest ----
      { topic: "work", maxRegard: 19, text: "\"Keeping people working. That is the job as it was described to me, and it turns out to be accurate.\"" },
      { topic: "work", maxRegard: 19, text: "\"Cuts, strains, one fever. Nothing worth your time.\"" },
      { topic: "work", minRegard: 20, maxRegard: 47, text: "\"Six people, no proper supplies, and a book I've read so many times I can hear my own voice in it.\"" },
      { topic: "work", minRegard: 20, maxRegard: 47, text: "\"Most of it is telling people things they already know and would rather not hear again.\"" },
      { topic: "work", minRegard: 48, text: "\"Half of what I do is guesswork dressed as certainty, because certainty is what stops people panicking.\"" },
      { topic: "work", minRegard: 48, text: "\"There are two things on this island I cannot identify and one of them is in Tom's lungs. I'd thank you not to repeat that.\"" },
      { topic: "work", when: ["someoneSick"], text: "\"Right now the work is watching. That's most of medicine and nobody believes it.\"" },

      // ---- TOPIC: COLONY — through the body, always ----
      { topic: "colony", maxRegard: 19, text: "\"Healthier than I expected. Ask me again in the wet season.\"" },
      { topic: "colony", minRegard: 20, maxRegard: 47, text: "\"Everybody here works through things they should not work through. It's the same instinct that got you all into debt.\"" },
      { topic: "colony", minRegard: 48, text: "\"I can tell you the health of this place better than the ledgers can. Nobody's bones have started aching yet. That comes at about year three.\"" },

      // ---- TOPIC: OTHERS — she describes them as bodies ----
      { topic: "others", minRegard: 6, maxRegard: 47, text: "\"The smith has a cough he thinks nobody has noticed. The cook has a knee. The quiet one doesn't sleep.\"" },
      { topic: "others", minRegard: 6, maxRegard: 47, text: "\"Your hunter is the healthiest person on this island and it is entirely accidental.\"" },
      { topic: "others", minRegard: 48, text: "\"Bram is going to have a heart event in about eleven years. He knows. We have not discussed it and we are not going to.\"" },
      { topic: "others", minRegard: 48, text: "\"I do know their names. I just think in symptoms first.\" A pause. \"That's not a good thing about me.\"" },

      // ---- TOPIC: HERSELF — the flaw, demonstrated then named ----
      { topic: "themselves", minRegard: 20, maxRegard: 47, text: "\"Thirty-eight. Trained at a proper hospital. There isn't much else that would interest you.\"" },
      { topic: "themselves", minRegard: 20, maxRegard: 47, text: "\"Sleep is poor. That is not a complaint, it is simply a fact about me in the way the hair is a fact about me.\"" },
      { topic: "themselves", minRegard: 48, maxRegard: 94, text: "\"Four people this week have been told something about their own bodies that they did not ask to know.\" She does not look apologetic about any of it. \"They needed telling.\"" },
      { topic: "themselves", minRegard: 48, maxRegard: 94, text: "\"Let me put something on the record before I say anything else: I am very good at this, and I have needed to be.\"" },
      { topic: "themselves", minRegard: 95, text: "\"I have never once said 'I don't know' to a patient. Not because it isn't true.\"" },

      // ---- TOPIC: PAST — why she came, and it is not money ----
      { topic: "past", minRegard: 48, maxRegard: 94, text: "\"There was a woman I treated for a year. It was not what I thought it was.\"" },
      { topic: "past", minRegard: 48, maxRegard: 94, text: "\"I had read about it. That's the part. I had read about it and I did not recognise it in front of me.\"" },
      { topic: "past", minRegard: 95, text: "\"So I came somewhere nothing is catalogued, where not knowing is the honest condition rather than a failure.\" A long pause. \"I have noticed the flaw in that plan.\"" },
      { topic: "past", minRegard: 95, text: "\"Everyone assumes I'm here for the money. I let them. It's a tidier answer than the real one.\"" }
    ],

    // ===========================================================
    // CHARACTER EVENTS — scenes, not reveals
    // ===========================================================
    // Each needs MORE than a number. A reveal that fires on regard
    // alone arrives whenever the number arrives; an event that
    // needs you somewhere, at a time, after something, is a scene
    // you remember the location of.
    // ===========================================================
    events: [
      {
        id: "theList",
        minRegard: 20,
        location: "townHub",
        timeOfDay: "noon",
        text: "She is writing when you come in, and does not stop. When she finishes she turns the page toward you: every person in the colony, and beside each a short line in a hand too small to read upside down.\n\nOdile Harrow: \"It isn't a judgement. It's a baseline. I need to know what normal looks like for each of you before something stops being normal.\"\n\nShe closes the book before you can read your own."
      },
      {
        id: "theCough",
        minRegard: 48,
        requiresFlag: "foundRuinMetal",
        otherNpcRegard: { npcId: "tomBlacksmith", min: 20 },
        text: "She catches you outside the forge, and she has clearly been waiting.\n\nOdile Harrow: \"The smith. You're closer to him than I am.\" A pause she visibly does not enjoy. \"He should stop working the fire for a fortnight and he will not hear it from me.\"\n\nOdile Harrow: \"I have told him twice. Both times it came out as an instruction and both times he heard it as one.\""
      },
      {
        id: "theNightCall",
        minRegard: 48,
        timeOfDay: "night",
        location: "tavern",
        afterDay: 25,
        text: "She is at the far end with a cup she has not touched.\n\nOdile Harrow: \"Sit if you want. I'm not working.\" She turns the cup round once. \"Somebody asked me today whether they were going to be all right, and I said yes.\"\n\nOdile Harrow: \"I don't know whether they're going to be all right.\" She says it to the cup. \"That's the first time I've said that part out loud.\""
      },
      {
        id: "theBook",
        minRegard: 95,
        location: "townHub",
        requiresEvent: "theNightCall",
        text: "She hands you the book without ceremony. Every colonist, and beside each a line — and under yours, in the same small hand, considerably more than a line.\n\nOdile Harrow: \"You're the only entry I've had to add to.\"\n\nShe takes it back before you have finished reading, which you suspect was the point."
      },
      {
        id: "theAdmission",
        minRegard: 95,
        requiresEvent: "theBook",
        otherNpcRegard: { npcId: "secretary", min: 48 },
        text: "Mira has been at the table with her for an hour. When you arrive Mira leaves, and does not say anything on the way out.\n\nOdile Harrow: \"She knew me on the mainland. Neither of us mentioned it for four months.\"\n\nOdile Harrow: \"I have just told her that I don't know what's wrong with the water, and that I have never known, and that I have been saying otherwise since the week we landed.\" She looks at her hands. \"It was considerably easier than I expected and I am furious about that.\""
      }
    ],

    // AUTHORED STARTING BOND. They knew each other on the
    // mainland — both worked for houses that collapsed, in
    // different capacities — and neither enjoys the reminder.
    // Directional: Odile is wary of Mira. What Mira thinks of
    // Odile is a separate value and is deliberately warmer.
    startingBonds: [
      { toward: "secretary", type: "wary", value: 10,
        note: "Knew each other in passing on the mainland. Neither has mentioned it." }
    ],

    dialogue: {
      start: {
        text: (s) => {
          const line = pickContextualLine(s, "odileTheDoctor", "idle");
          return line ? line.text : "\"Mm.\"";
        },
        choices: [
          { label: "Talk", next: "__topics" },
          { label: "Give a gift", next: "gift" },
          { label: "Let her work", next: "__leave" }
        ]
      }
    }
  }
};
