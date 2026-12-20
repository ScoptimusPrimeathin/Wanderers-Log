// =====================================================================
// MARIE — loaded after data/npcs.js. Written to NPC-SPEC.md.
//
// Reference set: the lines Scott wrote and kept in MARIE.md. Rule from
// the grade: she is NEVER wry about herself. The retraction is sincere
// and finished — a full sentence, not a dry fragment.
//
// Her one move: say it → take it back → bless the taking-back.
// Her arc: the retraction gets shorter with regard. At Warm it is a
// full take-back; at Devoted it shrinks to a hedge ("Maybe I am a
// little better"); at 95 it is gone. Measure LENGTH of the retraction
// per band, not presence — a crude presence regex comes out flat.
//
// THREE THINGS THE ENGINE DOESN'T HAVE YET (marked ENGINE below):
//   1. (BUILT in v107) lines with a `trade` key — anyone can hold any
//      job, so she has work-comments per trade; they play only while
//      her current classId equals `trade`.
//   2. `flawHooks.projectStall` — "fails to see things through" as a
//      mechanic in the project system (PROJECTS-SPEC.md).
//   3. `bondTraitPull` — drift toward NPCs carrying a trait, so she
//      gravitates to sturdy people without an authored starting bond.
// =====================================================================

const marie = {
  id: "marie",
  name: "Marie Pell",
  firstName: "Marie", lastName: "Pell",
  species: "human",
  pronouns: "she/her",
  presentation: "Sleeves already rolled before anyone has asked her to do anything. A smile that arrives a half-second before she does.",
  age: 24,
  birthday: { season: "Bloom", day: 11 },
  colour: "#e3a23c",

  // ENGINE: she has no fixed trade. Until the tiered-jobs pivot lands,
  // the hire flow needs a classId, so this is a PLACEHOLDER. Replace
  // with whatever the player assigns at hire.
  classId: "farmer",
  recruitable: true,
  hiringCost: 35,
  requiresDay: 6,
  requiresBuildingId: "townHall",
  requiresBuildingLevel: 1,

  face: "Open, and always already looking at you, as if she'd been checking whether you minded her being there.",
  build: "Quick and a little clumsy with it. Bumps into things on the way to help with them.",

  // POINT BUDGET: sums to 6.00. One below 0.90 (defense — she does not
  // brace, she apologises), none above 1.20.
  // Reads as: fast, healthy, nothing special in the arms, and she does
  // not stand her ground. Nothing says "a trade" because she has none.
  growthModifiers: {
    health: 1.05, strength: 0.95, defense: 0.85,
    dexterity: 1.15, accuracy: 1.00, willpower: 1.00
  },

  // WHY SHE CAME: not money. She needed to do something drastic enough
  // that her doubts would have to shut up. Nobody sent her. She left a
  // note.
  // FLAWS (behaviour, not wound):
  //   - agrees with everyone; will not hold a target or an opinion
  //   - fails to see things through — starts well, loses the thread
  //     when nobody is checking
  // The second feeds the first: every unfinished thing is evidence.
  preoccupation: "being enough",

  // PINNED (2 Nov): do not wire yet. Later in her arc the flaw turns
  // into a boon — shape TBD.
  // ENGINE: project stall. While she is the worker on a project and
  // nobody has visited her at the site today, each day has a chance
  // the project makes no progress ("Marie lost the thread."). A visit
  // resets it. The chance falls with regard and is 0 at Devoted.
  flawHooks: {
    projectStall: { chancePerDay: 0.30, clearedBy: "visitAtSite", fallsWithRegard: true, goneAtRegard: 95 }
  },

  schedule: {
    morning: "atWork", noon: "atWork", dusk: "tavern"
  },

  trueLikes: ["strangeFruit", "spunCloth", "flint"],
  trueDislikes: ["boneDust"],

  // BOND BIASES — forms Steady and Student readily (she attaches to
  // people who are consistent and lets them lead), Devoted easily,
  // and almost never Rivalry, Contempt or Mentor (she will not lead).
  bondBiases: {
    steady: 1.5, student: 1.4, devoted: 1.3, comrades: 1.1,
    mentor: 0.5, rivalry: 0.5, contempt: 0.4, prickly: 0.7
  },
  // ENGINE: she drifts faster toward anyone carrying these traits.
  bondTraitPull: { stoic: 1.5, quietlyObservant: 1.2 },
  // Knows no one. Everyone starts neutral.
  startingBonds: [],

  // LINK MODIFIER — Turnabout. Her contribution reverses something,
  // because the whole reason she is here is to turn something around.
  // CONFIRM the semantics match before wiring.
  linkModifier: "turnabout",

  // =====================================================================
  // LINES. ★ = Scott's. † = Scott-edited. Unmarked = passed the grade.
  // =====================================================================
  lines: [

    // ---- GREETINGS ----
    { when: ["morning"], text: "\"Hey hey hey! Good morning everyone!\"" },                                                   // ★
    { when: ["noon"], text: "\"Morning! Oh, is it— it's afternoon. Good afternoon! Same thing.\"" },
    { when: ["morning"], text: "\"Hi! Hello! Sorry, that was loud. Good morning!\"" },                                        // †
    { when: ["morning"], text: "\"Good morning! I hope you slept better than I did. Not that I slept badly! I slept fine.\"" },
    { when: ["dusk", "night"], text: "\"Evening! Pay me no mind, I'm just passing through.\"" },                                // †
    { when: ["offDuty"], text: "\"Oh hey! Did you need me? You don't have to need me, I just thought I'd ask!\"" },             // †

    // ---- COLONY / WORK, any trade ----
    { when: ["atWork"], text: "\"Sure, let's keep up the good work.\"" },                                                      // ★
    { when: ["atWork"], text: "\"Yep, that works! That totally works. I mean, you'd know better than me, but I think it works!\"" }, // †
    { when: ["atWork"], text: "\"I finished the thing you asked! It took me a bit longer than it should have, but it's done!\"" },
    { when: ["buildingUp"], text: "\"I had a thought about the water thing, but it's fine, Mira's thought was better. Mira's thoughts usually are.\"" },
    { when: ["buildingUp"], text: "\"I think the new fence looks great. Tom said it's crooked, so it's probably crooked. But I like it!\"" },
    { when: ["atWork"], maxRegard: 47, text: "\"I see we're just gonna ignore what I said. I'm sure that's probably for the best.\"" },   // ★
    { when: ["atWork"], text: "\"No no, you're right, do it your way! I was only— ah, never mind. Let's stick with your idea.\"" },      // †
    { when: ["settled"], minRegard: 20, text: "\"I like it here. Everyone's so busy. I just hope I live up to everyone's expectations.\"" }, // †
    { when: ["raining"], text: "\"Did you know there's a bird that only sings when it rains? I don't know what it's called. Anyway!\"" },
    { when: ["earlyDays"], text: "\"Everyone's so capable! It's a little scary. In a good way!\"" },

    // ---- WEATHER ----
    { when: ["raining"], minRegard: 20, text: "\"Ya know, I actually like the rain more than the sun. It gives me time to drown out my self doubts.\"" }, // ★
    { when: ["morning"], text: "\"It's gonna be a wonderful day, I can tell!\"" },                                              // ★
    { when: ["hot"], text: "She squints at the sky like it owes her money. \"Sunny again! Great. Great for everyone. Love it.\"" }, // †
    { when: ["raining"], text: "\"Rain! Oh good. I mean— oh no, rain. Whichever one you were hoping for.\"" },
    { when: ["raining"], text: "\"Rainy day! Everyone's inside. That's nice, right? It's nice when it's quiet.\"" },

    // ---- COMBAT ----
    { react: "allyHit", text: "\"That's a great hit! I'm sure we're one step closer to victory!\"" },                           // ★
    { react: "ownHit", text: "\"Oh! I hit it! Did everyone see— no, it's fine, you were busy.\"" },
    { react: "ownHit", text: "\"I got one! Okay, I got one. Let's not get carried away.\"" },
    { react: "ownMiss", text: "\"Missed! Haha. Haha. Okay.\"" },   // no miss mechanic yet; kept for when there is
    { react: "afterLoss", minRegard: 20, text: "\"I can't believe I messed things up again. I'm so sorry, I hope next time you'll find someone more suited to the task.\"" }, // ★
    { react: "allyHit", text: "\"You've got this! You've totally got this. I'm gonna stand over here and believe in you.\"" },
    { react: "allyDowned", text: "\"No no no, get up, please get up! I'll cover you! I'll try to cover you!\"" },
    { react: "allyHit", text: "\"Sorry! Sorry— was that your target? Take it, take it, I'll find another one.\"" },
    { react: "afterWin", text: "\"We won! See, I knew you'd— we. I knew we'd do it.\"" },

    // ---- EXPEDITION ----
    { react: "mustered", maxRegard: 47, text: "\"I don't understand why you picked me over everyone else, but I'll try not to disappoint!\"" }, // ★
    { react: "mustered", text: "\"Me? Okay! Okay okay okay. Let me get my things. Where are my things?\"" },                   // †
    { react: "notMustered", text: "\"Oh, Fen's going? Good. Good call. She's really good.\"" },
    { react: "notMustered", text: "\"Have fun! Be safe! I'll try not to cause a mess while you're out!\"" },                    // †
    { react: "notMustered", text: "\"That's okay! Someone has to hold down the fort. I'll be the fort person!\"" },

    // ---- GIFTS ----
    { react: "gifted", text: "\"For me? You didn't have to. You really didn't have to. ...Can I keep it though?\"" },
    { react: "gifted", text: "\"Oh! I'll put it somewhere nice. I don't have anywhere nice. I'll find somewhere nice.\"" },
    { react: "gifted", minRegard: 20, text: "\"You remembered I liked these? I don't think I ever said. I must have said. Thank you!\"" },

    // ---- WARM (20–47): the wrapping starts to slip ----
    { when: ["offDuty"], minRegard: 20, maxRegard: 47, text: "\"I feel like I can relax a bit more when I'm around you. You're one helluva guy/girl/etc.!\"" }, // ★
    { when: ["offDuty"], minRegard: 20, maxRegard: 47, text: "\"Can I tell you something? It's not important. Okay, it's a little important. Never mind, next time!\"" },
    { when: ["buildingUp"], minRegard: 20, maxRegard: 47, text: "\"I think the tent should go by the stream. ...Actually, let's go with your idea instead. I like it more.\"" }, // †
    { when: ["atTheBar"], minRegard: 20, maxRegard: 47, text: "\"I almost spoke my mind to Tom today! I didn't. But almost!\"" }, // †
    { when: ["atTheBar"], minRegard: 20, maxRegard: 47, text: "\"Can I sit here? You can say no. I'd understand if you said no.\"" },

    // ---- DEVOTED (48+): the retraction shrinks to a hedge ----
    { when: ["offDuty"], minRegard: 48, text: "\"You know what? Maybe I am a little better at this than I was giving myself credit for!\"" }, // ★
    { when: ["inDungeon"], minRegard: 48, text: "\"Left. We should go left.\"" },
    { when: ["atTheBar"], minRegard: 48, text: "\"I said no to Bram today. He wanted help with the stew and I said no, I'm busy. I wasn't even busy.\"" },
    { when: ["atTheBar"], minRegard: 48, text: "\"I told Mira the stall should face the water. She said no. I said it anyway, though!\"" },
    { when: ["offDuty"], minRegard: 48, text: "\"Hey. Thanks for not ignoring me. You could have. Most people do, but I appreciate that you're not like most people.\"" }, // †

    // ---- AT WORK, PER TRADE ----  ENGINE: `trade` key
    { when: ["atWork"], trade: "blacksmith", text: "\"Tom said to hit it harder. I hit it harder! I think I bent it. I'll un-bend it!\"" },
    { when: ["atWork"], trade: "blacksmith", text: "\"Is it supposed to glow that colour? It's probably fine. I'll ask. No, I'll just keep going.\"" },
    { when: ["atWork"], trade: "quartermaster", text: "\"I counted everything twice and got two different numbers. I'm going to count it a third time and go with whichever one is closest!\"" },
    { when: ["atWork"], trade: "quartermaster", text: "\"Everyone keeps asking me for things and I keep saying yes. That's the job, right? Saying yes?\"" },
    { when: ["atWork"], trade: "listener", text: "\"I'm supposed to be listening. I am listening! I just keep thinking about what I should say back.\"" },
    { when: ["atWork"], trade: "listener", text: "\"Wren makes this look easy. Wren makes everything look easy. I'm trying!\"" },
    { when: ["atWork"], trade: "miner", text: "\"It's dark down there and nobody can see me, which is nice, actually! I got a lot done.\"" },
    { when: ["atWork"], trade: "miner", text: "\"I found a shiny bit. It might be nothing. Mira says it's probably nothing. I kept it anyway.\"" },
    { when: ["atWork"], trade: "botanist", text: "\"The plants don't mind if I talk to them! I've been talking to them a lot.\"" },
    { when: ["atWork"], trade: "botanist", text: "\"I overwatered the bed again. They looked thirsty! They probably weren't thirsty.\"" },
    { when: ["atWork"], trade: "farmer", text: "\"The goats like me. I don't know why. I'll take it!\"" },
    { when: ["atWork"], trade: "farmer", text: "\"Rows are supposed to be straight. Mine wander a bit. The seeds don't seem to care!\"" },
    { when: ["atWork"], trade: "chef", text: "\"Bram said 'a pinch'. I don't know how big his pinches are. I guessed! Everyone's still alive.\"" },
    { when: ["atWork"], trade: "chef", text: "\"I made too much again. There's always too much. Take some, please take some.\"" },
    { when: ["atWork"], trade: "hunter", text: "\"I got close enough to a deer to apologise to it. Then it left. So that's where I am with hunting!\"" },
    { when: ["atWork"], trade: "hunter", text: "\"Fen says stop talking in the woods. I wasn't talking! I was humming. I'll stop humming.\"" },
    { when: ["atWork"], trade: "doctor", text: "\"Odile gave me a list. I've done three of the list. The other ones are harder, but I'll get there!\"" },
    { when: ["atWork"], trade: "doctor", text: "\"Your colour's good! I think. I'm still learning what the colours mean.\"" },
    { when: ["atWork"], trade: "emberwright", text: "\"There's a lot of fire in this one. A lot! I'm fine. Nothing's on fire that shouldn't be.\"" },
    { when: ["atWork"], trade: "emberwright", text: "\"Tom said I'd get used to the heat. I'm getting used to it! Slowly.\"" },
    { when: ["atWork"], trade: "augur", text: "\"I'm meant to notice things before they happen. I mostly notice them during. That's still noticing!\"" },
    { when: ["atWork"], trade: "augur", text: "\"I had a feeling about today. I was wrong, but I had it!\"" },
    { when: ["atWork"], trade: "wayfarer", text: "\"I know the way! I'm pretty sure I know the way. Let me look again.\"" },
    { when: ["atWork"], trade: "wayfarer", text: "\"I marked the trail with ribbons. Fen said that's cheating. Ribbons aren't cheating!\"" },
    { when: ["atWork"], trade: "hearthkeeper", text: "\"The fire's going, the pot's on, nobody's cold. That's the whole job and I did it!\"" },
    { when: ["atWork"], trade: "hearthkeeper", text: "\"Someone sat by my fire for an hour and didn't say anything. I didn't either! It was nice.\"" },
    // Tier 0 (pending the jobs pivot)
    { when: ["atWork"], trade: "warrior", text: "\"I'm the one in front now! Okay. Okay okay. Nobody look at me.\"" },
    { when: ["atWork"], trade: "warrior", text: "\"I'm holding the line. I'm holding it! It's wobbling but I'm holding it.\"" },
    { when: ["atWork"], trade: "scavenger", text: "\"I found a bucket! It has a hole in it, but it's a bucket!\"" },
    { when: ["atWork"], trade: "scavenger", text: "\"Nobody wants to do this job, so I'm doing it! Somebody has to. It might as well be me.\"" },


    // ---- more reaction variants (NPC-GUIDE step 5) ----
    { react: "ownHit", text: "\"That one was practice.\"" },
    { react: "ownHit", text: "\"I'll get the next one. Or the one after.\"" },
    { react: "ownHit", text: "\"It moved! Did it move? It moved.\"" },
    { react: "enemyFalls", text: "\"Oh. Oh, I did that. Sorry! Not sorry. A little sorry.\"" },
    { react: "enemyFalls", text: "\"It's down! Is it down? Somebody check.\"" },
    { react: "bigHit", text: "\"Where did THAT come from!\"" },
    { react: "selfDowned", text: "\"I'm fine! I'm— okay, I'm on the ground. Keep going!\"" },
    { react: "firstSeen", text: "\"What is that. What IS that. Okay. Okay okay okay.\"" },
    { react: "firstSeen", text: "\"Has anyone seen one of those before? No? Great. Great for all of us.\"" },
    { react: "linkFired", text: "\"We did a thing! Together! Did everyone see?\"" },
    { react: "newArrival", text: "\"Someone new! Hi! I'm— you'll find out. Hi!\"" },
    { react: "newArrival", aboutNew: { trade: "hunter" }, text: "\"{name} looks like they know where they're going. I bet they've never redone a fence.\"" },
    { react: "buildingDone", text: "\"Did you see what they finished? Somebody finished something!\"" },
    { react: "workDone", text: "\"It's done! Did you see? You don't have to go see.\"" },
    { react: "boatSighted", text: "\"The boat's coming. That's fine. That's a normal amount of days.\"" },
    { react: "seasonTurn", text: "\"New season! Fresh start! I say that every time and I mean it every time.\"" },
    { react: "returnedHurt", text: "\"They came back. Not all the way back. But back.\"" },

    // ---- what she's working on (NPC-GUIDE step 6) ----
    { when: ["atWork", "workFirstDay"], text: "\"First day! I've got a plan. The plan is to start.\"" },
    { when: ["atWork", "workPartway"], text: "\"It's going well! It's going. Mira came by and didn't say anything, which I'm choosing to take as good.\"" },
    { when: ["atWork", "workPartway"], text: "\"I'm about halfway! Or a third. It depends how you count the part I redid.\"" },
    { when: ["atWork", "workLastDay"], text: "\"Last day. Last day! Don't talk to me, I'll lose my place. Talk to me a little.\"" },
    { when: ["workDone"], text: "\"I finished a thing yesterday. I keep going to look at it.\"" },

    // ---- about Tom (NPC-GUIDE step 7b); unlocks once they know each other ----
    { topic: "others", about: "tomBlacksmith", text: "\"Tom doesn't say much. I think that's on purpose. I think everything Tom does is on purpose.\"" },
    { topic: "others", about: "tomBlacksmith", aboutType: "student", text: "\"I watch how Tom does things. He does them the same way every time and nobody has to check on him. I'd like to be like that.\"" },
    { topic: "others", about: "bramTheCook", text: "\"Bram keeps feeding me. I keep letting him. I'm not sure who's being nice to who!\"" },

    // ---- TOPIC: WORK — cycles ----
    { topic: "work", maxRegard: 19, text: "\"It's good! It's a lot, but it's good.\"" },
    { topic: "work", maxRegard: 19, text: "\"I'm still learning it. Everyone's been really patient! Mostly.\"" },
    { topic: "work", minRegard: 20, maxRegard: 47, text: "\"I'm trying to do something that matters. I don't know if this is it yet, but I'm trying!\"" },
    { topic: "work", minRegard: 48, text: "\"I came here to prove something. I'm still not sure what. But I haven't left, so that's something!\"" },

    // ---- TOPIC: COLONY ----
    { topic: "colony", maxRegard: 19, text: "\"It's nice! Everyone has a thing they do. I'm working on mine!\"" },
    { topic: "colony", minRegard: 20, maxRegard: 47, text: "\"I like that nobody's finished anything yet. It means I'm not the only one.\"" },
    { topic: "colony", minRegard: 48, text: "\"I think this place could be something. I think I could be something in it. That's new for me to say.\"" },

    // ---- TOPIC: OTHERS — she ends up near the steady ones ----
    { topic: "others", minRegard: 6, maxRegard: 47, text: "\"Tom's steady. Mira's steady. I keep ending up near the steady ones. I think that's on purpose.\"" },

    // ---- TOPIC: HERSELF — the flaw, demonstrated then named ----
    { topic: "themselves", minRegard: 20, maxRegard: 47, text: "\"There's not much to tell! I'm from a big family. The quiet one. Which is funny, because I'm not quiet.\"" },
    { topic: "themselves", minRegard: 20, maxRegard: 47, text: "\"I start a lot of things. I'm working on the finishing part!\"" },
    { topic: "themselves", minRegard: 48, maxRegard: 94, text: "\"I've never once said no to something I didn't want to do. Not once in my life. I'm practising.\"" },
    { topic: "themselves", minRegard: 95, text: "\"I came here to do something drastic, so my doubts would have to shut up. Turns out they come with you. But they're quieter now, and I think that's you.\"" },

    // ---- TOPIC: PAST — why she came ----
    { topic: "past", minRegard: 48, maxRegard: 94, text: "\"Back home, everyone had something they were for. I was for helping whoever was busiest. That's not a thing to be for.\"" },
    { topic: "past", minRegard: 95, text: "\"I left a note. I didn't say where I was going. I think they knew I needed to go somewhere nobody would check my work.\"" }
  ],

  // =====================================================================
  // CHARACTER EVENTS — scenes. Her arc is the retraction going away,
  // so each event is one notch of that: demonstrated, almost, with
  // help, done once, done to you.
  // =====================================================================
  events: [
    {
      id: "theHalfFence",
      minRegard: 20,
      requiresProjectStalled: true,          // ENGINE: she is the worker on a stalled project
      location: "atWorkSite",
      text: "She is sitting on the ground beside the thing she was building, and it is about half built. She stands up fast when she sees you.\n\nMarie Pell: \"I was just taking a break! A long one. It's going really well, though. Look how much is done!\"\n\nShe looks at how much is done.\n\nMarie Pell: \"I'll finish it. I will. Can you come by tomorrow? Not to check. Just to come by.\""
    },
    {
      id: "theAlmostNo",
      minRegard: 48,
      location: "tavern",
      timeOfDay: "dusk",
      otherNpcRegard: { npcId: "bramTheCook", min: 10 },
      text: "Bram leans over and asks if she'll help with the morning bread. She says yes before he has finished the sentence. He goes.\n\nShe looks at you.\n\nMarie Pell: \"I was going to say no. I had it ready. I had the whole word ready.\"\n\nMarie Pell: \"Next time. I'm going to say it next time, and I'm telling you so that you'll know I meant to.\""
    },
    {
      id: "theSteadyOne",
      minRegard: 48,
      location: "forge",
      timeOfDay: "morning",
      otherNpcRegard: { npcId: "tomBlacksmith", min: 20 },
      text: "She is standing a little too close to Tom's bench, watching him do the same thing over and over, and he has not told her to move.\n\nMarie Pell: \"How do you finish things?\"\n\nTom does not look up.\n\nTom Ashgrove: \"Don't think about it.\"\n\nMarie Pell: \"I think about it the whole time.\"\n\nTom Ashgrove: \"I know.\"\n\nShe stays. He lets her."
    },
    {
      id: "theFinished",
      minRegard: 70,
      requiresEvent: "theHalfFence",
      requiresFlag: "marieFinishedUnvisited",   // ENGINE: set when she completes a project with no stall and no visit
      text: "She finds you. She has been looking.\n\nMarie Pell: \"I finished it. Nobody came by. I finished it anyway.\"\n\nShe waits for you to say something, and before you can she says:\n\nMarie Pell: \"It's not a big deal. It's a fence.\"\n\nThen, more carefully:\n\nMarie Pell: \"It is a bit of a big deal.\""
    },
    {
      id: "theNo",
      minRegard: 95,
      afterDay: 60,
      location: "townHub",
      text: "You ask her to take on the next job. She listens to the whole thing.\n\nMarie Pell: \"No.\"\n\nShe does not add anything. She looks a little surprised at herself, and then she doesn't.\n\nMarie Pell: \"I've got something I'm in the middle of. I want to see it through. Ask me after.\""
    }
  ]
};

// Register. Her trade is a placeholder until the jobs pivot.
npcs.marie = marie;

// Voice profile: short sentences, lots of exclamation, questions
// aimed at herself, repetition allowed (the lint's repeated-opener
// check would otherwise "fix" her).
if (typeof voiceProfiles !== "undefined") {
  voiceProfiles.marie = {
    avgSentenceWords: 6, contractionRate: 0.6, questionRate: 0.25, subordinateRate: 0.1,
    exclamationRate: 0.55, allowRepeatedOpeners: true,
    note: "Never wry about herself. The retraction is sincere and a full sentence."
  };
}
