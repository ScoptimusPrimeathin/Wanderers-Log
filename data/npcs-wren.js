// =====================================================================
// WREN SABLE — rewrite, loaded after data/npcs.js and voices.
// Overrides lines, events, identity notes, pronouns and voice.
//
// Reference set: Scott's lines and edits in WRITING-ROUND-1.md.
// Rule from the grade: four borrowed voices and one silence. The masks
// are SMOOTH — they do the sibling well — and at Warm she tells you
// plainly that they did. Narration states the fact, sparingly. Their own
// lines are plain and short; some are silence. The masks never come
// off: at Devoted they are KNOWN and sometimes USED on purpose — tools,
// not a cure. Wren is still finding their voice and says so. They/them.
//
// Masks and their jobs (the `mask` field on a line):
//   liora   theatrical, sharp — greetings, hosting, gifts, weather
//   june    approachable fixer — pairs, arrivals, after a win
//   dimitri calculating, cold — combat planning, muster, the boat,
//           people they dislike
//   elara   gentle, hates failure — misses, the downed, after a loss
//   wren    herself — stress, Warm and up, work, silence
//
// Stance: an aristocrat's watcher, one of five, who spent so long
// studying their siblings that they never built a self; now they feel
// like a patchwork of them. Carried nouns: the Sable House (texture;
// a big backer of the war, same war as Tom's government metal), the
// four siblings (arc). Why they're here: ran after a crisis where they
// felt like nothing. Behaviours: listens; switches to a sibling under
// stress; goes quiet when comfortable, and that's fine.
// =====================================================================

(function () {
  const wren = npcs.wrenTheListener;
  if (!wren) return;

  wren.pronouns = "they/them";
  wren.stance = "A watcher who studied their siblings so long they never built a self; feels like a patchwork of them.";
  wren.carriedNouns = { theSableHouse: "texture", theSiblings: "arc" };
  wren.flaws = ["switches to a sibling under stress", "goes silent when comfortable"];
  wren.preoccupation = "whose feeling this is";
  wren.bondBiases = { steady: 1.2, student: 1.3, kindred: 1.2, comrades: 1.0, devoted: 0.9, rivalry: 0.5, contempt: 0.5, prickly: 0.7 };

  wren.talkPools = {};   // the old pool lines are retired
  wren.dialogue = { start: wren.dialogue && wren.dialogue.start, shop: wren.dialogue && wren.dialogue.shop };
  wren.lines = [

    // ---- LIORA ----
    { mask: "liora", when: ["morning"], maxRegard: 19, text: "\"Good morning <Player>. It's nice to see you this morning!\"" },
    { mask: "liora", when: ["morning"], minRegard: 20, text: "\"Good morning <Player>. It's nice to see you this morning!\" The line sounds as if it has been rehearsed." },
    { mask: "liora", when: ["morning"], text: "\"Good morning! You look like you slept. I'm envious.\"" },
    { mask: "liora", when: ["offDuty"], text: "\"Oh, you look dreadful. Sit. I'll find you something.\" The warmth they are projecting doesn't feel genuine." },
    { mask: "liora", when: ["raining"], text: "\"Rain again? Lovely! Perfect weather for something dramatic to happen today, don't you think?\"" },
    { mask: "liora", react: "gifted", text: "\"For me? You shouldn't have. You really shouldn't— oh, it's lovely.\"" },
    { mask: "liora", react: "gifted", text: "\"You're spoiling me. What did I do to deserve this?\"" },

    // ---- JUNE ----
    { mask: "june", topic: "others", text: "\"I have heard there are some gripes between people here. I can try and help get them to see eye to eye again.\"" },
    { mask: "june", when: ["atTheBar", "dusk"], text: "\"Why don't we all eat together tonight? Get to know each other a little more.\"" },
    { mask: "june", react: "afterWin", text: "\"Well done, all of you! Make sure to get all wounds treated as soon as possible.\"" },
    { mask: "june", react: "newArrival", text: "\"Someone new! Let's not let them eat alone tonight.\"" },
    { mask: "june", topic: "others", about: "tomBlacksmith", with: "secretary", text: "\"Tom and Mira aren't talking. I'll sit between them at supper and see if I can smooth things over.\"" },

    // ---- DIMITRI ----
    { mask: "dimitri", react: "ownMiss", text: "\"I will aim for the eye next time when I strike. As my brother likes to say, that which cannot see in front of them is destined to fail.\"" },
    { mask: "dimitri", react: "ownHit", text: "\"Acceptable attack. I'll aim to strike again at the same spot.\"" },
    { mask: "dimitri", react: "firstSeen", text: "\"Use caution with a new enemy. We don't know what they are capable of.\"" },
    { mask: "dimitri", react: "mustered", text: "\"Sensible. I'll watch the flanks.\"" },
    { mask: "dimitri", react: "mustered", text: "\"Who's holding the rear? ...Then I will.\"" },
    { mask: "dimitri", react: "boatSighted", text: "\"The boat is five days out. Make trade preparations now, not after they arrive.\"" },
    { mask: "dimitri", when: ["offDuty"], maxRegard: -5, text: "\"My brother Dimitri would know how best to tolerate you.\"" },

    // ---- ELARA ----
    { mask: "elara", react: "ownMiss", text: "\"Elara, if you were here I'm sure this miss would be eating you up inside.\"" },
    { mask: "elara", react: "ownMiss", text: "\"That's— no, it's fine. It's fine.\" The voice is softer than theirs." },
    { mask: "elara", react: "ownMiss", text: "\"I'm sorry. I'll do better. I'm sorry.\"" },
    { mask: "elara", react: "allyDowned", text: "\"No— stay still, I'm coming, I'm—\"" },
    { mask: "elara", react: "afterLoss", text: "\"We should have... I should have...\" They don't finish, and seem unsure how to process what happened." },
    { mask: "elara", react: "afterLoss", text: "\"We're all here. That has to count for something. It has to.\"" },

    // ---- WREN — herself ----
    { mask: "wren", react: "mustered", text: "\"Okay. I will come with you.\"" },
    { mask: "wren", react: "selfDowned", text: "\"I— I need a moment. I don't know how any of my siblings would react to this.\"" },
    { mask: "wren", react: "selfDowned", minRegard: 48, text: "\"I just need a moment to work out who'd handle this the best. I don't have confidence I would.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 20, text: "\"I don't know what I think about it yet. Nobody's asked me that before.\"" },
    { mask: "wren", when: ["atWork", "workFirstDay"], text: "\"I've started. I think I'll be alright at this one.\"" },
    { mask: "wren", when: ["atWork", "workPartway"], minRegard: 20, text: "\"I keep catching myself doing it the way June would. I need to figure out how I would do it.\"" },
    { mask: "wren", when: ["workDone"], minRegard: 20, text: "\"I finished it. It might not be perfect, but it was done my way. This feels... refreshing.\"" },
    { mask: "wren", topic: "past", minRegard: 20, text: "\"Elara, she hated the war. Every day she'd berate my father about his financial support. Me? I honestly never really gave much thought to how I felt, only my siblings.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 48, text: "\"If it's alright, I'd just like to sit and appreciate the silence together.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 48, text: "The two of you spend some time together in silence, and you can tell they appreciate it." },
    { mask: "wren", when: ["offDuty"], minRegard: 48, text: "\"I found myself emulating June again. It helps me in social settings, but I think other people can tell it's not genuine.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 48, text: "\"Dimitri wrote. He wants to know if I'm 'well,' but I don't know what to say to him.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 70, text: "\"I did Liora at the table tonight. On purpose, this time. It was useful, and I knew it was me doing it.\"" },
    { mask: "wren", when: ["offDuty"], minRegard: 70, text: "\"Everyone talks like the people they grew up with. I just know exactly who I'm borrowing from. I'm trying to decide if that's a problem.\"" },

    // ---- TOPICS ----
    { mask: "liora", topic: "themselves", maxRegard: 19, text: "\"Me? Oh, there's nothing to tell. I'm much more interested in you.\"" },
    { mask: "wren", topic: "themselves", minRegard: 20, text: "\"One of five. The one who watched. I was good at it. I'm finding out what else I'm good at.\"" },
    { mask: "dimitri", topic: "colony", maxRegard: 19, text: "\"It is defensible, barely. I would not call it safe.\"" },
    { mask: "wren", topic: "colony", minRegard: 20, text: "\"Nobody here is performing. I didn't know that was possible in a group.\"" },
    { mask: "june", topic: "work", maxRegard: 19, text: "\"It's good work! Everyone's so helpful. I'm learning a great deal.\"" },
    { mask: "wren", topic: "work", minRegard: 20, text: "\"I'm slow at it. I think that's allowed.\"" }
  ];

  // ---- EVENTS: the masks become known, not gone ----
  wren.events = [
    {
      id: "theImpression",
      minRegard: 20, location: "tavern", timeOfDay: "dusk",
      text: "Wren has the table laughing. The voice is bright and quick and lands every line, and it is not their voice.\n\nWhen the table turns away they look at you, and the brightness goes out like a lamp.\n\nWren Sable: \"That was my sister. Liora. She's better at it.\""
    },
    {
      id: "theQuiet",
      minRegard: 30, location: "tavern", timeOfDay: "night", requiresEvent: "theImpression",
      text: "Everyone else has gone. Wren hasn't, and hasn't said anything for a while.\n\nWren Sable: \"If it's alright, I'd just like to sit and appreciate the silence together.\"\n\nYou do. It goes on for some time, and it is the first time you have seen them still."
    },
    {
      id: "theLetter",
      minRegard: 48, location: "port", requiresEvent: "theQuiet",
      text: "Wren has a letter, and holds it the way you'd hold something that might be hot.\n\nWren Sable: \"Dimitri wrote. He wants to know if I'm 'well.'\"\n\nWren Sable: \"He'd know what to write back. That's the problem. I don't want to write his answer.\""
    },
    {
      id: "doneMyWay",
      minRegard: 60, requiresEvent: "theLetter", requiresFlag: "finishedWork:wrenTheListener",
      text: "Wren shows you the thing they finished. It's a little uneven.\n\nWren Sable: \"I finished it. It might not be perfect, but it was done my way.\"\n\nThey look at it for a while.\n\nWren Sable: \"This feels... refreshing.\""
    },
    {
      id: "theFirstFeeling",
      minRegard: 95, afterDay: 60, requiresEvent: "doneMyWay", location: "tavern", timeOfDay: "dusk",
      text: "Something has happened — it doesn't matter what — and Wren is laughing, and it's nobody's laugh but theirs. They hear it, and stop, and start again.\n\nWren Sable: \"This is the first feeling I can truly call my own and not a sibling's. Thank you for leading me to this.\"\n\nWren Sable: \"I'll still borrow theirs. I think everyone does. But this one's mine.\""
    }
  ];

  if (typeof voiceProfiles !== "undefined") {
    voiceProfiles.wrenTheListener = {
      avgSentenceWords: 9, contractionRate: 0.5, questionRate: 0.15, subordinateRate: 0.2,
      allowRepeatedOpeners: false,
      note: "Four smooth masks and one plain self. Narration sparing and literal. Masks known and sometimes used on purpose at Devoted. They/them."
    };
  }
})();
