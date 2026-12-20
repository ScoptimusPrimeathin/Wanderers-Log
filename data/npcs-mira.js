// =====================================================================
// MIRA CALLENWOOD — rewrite, loaded after data/npcs.js and voices.
// Overrides lines, events, identity notes and voice. Stats, schedule,
// shop and the rest of the original entry stay.
//
// Reference set: Scott's lines and edits in WRITING-ROUND-1.md.
// Rule from the grade: Mira is LEGIBLE. Narration states the fact,
// never a metaphor; on at most one line in three. Lines say what they
// mean. Cold at the start, with no softening tells; the thaw is earned
// at Warm. At Devoted she can ask for help, which is the arc's end.
//
// Stance: a former loud activist who went numb and complicit inside
// the Department of Finance, hates herself for it, and wants to be
// the version of herself she used to be.
// Carried nouns: the Department (texture), Varley (arc — her former
// boss, the government's face; rename freely), and one from before
// she went quiet (TBD — a placard, a song).
// Why she's here: fired, no other option. Starts disliking anyone in
// charge. Behaviours: rarely smiles and you can tell when it's real;
// hates being alone with her thoughts.
//
// The backstory is said ONCE, in event "theLedger", in three
// sentences, and nowhere else.
// =====================================================================

(function () {
  const mira = npcs.secretary;
  if (!mira) return;

  mira.stance = "Went numb and complicit inside the Department; hates herself for it; wants to be who she was before.";
  mira.carriedNouns = { theDepartment: "texture", varley: "arc" };
  mira.flaws = ["rarely smiles, and it shows when she does", "cannot stand being alone with her thoughts"];
  mira.preoccupation = "complicity";
  mira.startingRegard = -10;
  mira.bondBiases = { wary: 1.4, prickly: 1.3, steady: 1.1, comrades: 1.0, devoted: 0.7, mentor: 0.8, rivalry: 1.1, infatuated: 0.2 };

  mira.talkPools = {};   // the old pool lines are retired
  mira.dialogue = { start: mira.dialogue && mira.dialogue.start, shop: mira.dialogue && mira.dialogue.shop };
  mira.lines = [

    // ---- WARY: greetings ----
    { when: ["morning"], maxRegard: 19, text: "\"Good morning, <Player>. I hope you have a great day.\" You can tell her words are not genuine." },
    { when: ["morning"], maxRegard: 19, text: "\"Good morning.\" She does not stop walking." },
    { when: ["morning"], maxRegard: 19, text: "\"You're up early. How industrious.\" She turns back to her ledger without waiting for a reply." },
    { when: ["noon"], maxRegard: 19, text: "\"Is there something you need, or are you checking that I am working?\"" },
    { when: ["dusk", "night"], maxRegard: 19, text: "\"Good evening. Is there something you require?\" She is already looking past you." },

    // ---- WARY: work ----
    { when: ["atWork"], maxRegard: 19, text: "\"I will spend some time taking stock of the community's provisions and have a report in your hands as soon as possible.\"" },
    { when: ["atWork"], maxRegard: 19, text: "\"The count is done and complete. Whether you appreciate the findings is not for me to decide.\"" },
    { when: ["atWork", "foodLow"], maxRegard: 47, text: (s) => `"The provisions will last ${getFoodDays(s)} day${getFoodDays(s) === 1 ? "" : "s"} at current use. I would suggest we look into other methods of acquiring more food."` },
    { when: ["atWork", "workFirstDay"], maxRegard: 47, text: "\"I have just started. There is nothing to report yet, so please let me continue in peace.\"" },
    { when: ["atWork", "workPartway"], maxRegard: 47, text: "\"It is in progress. I will let you know when there is something of note.\"" },
    { when: ["atWork", "workLastDay"], maxRegard: 47, text: "\"I still have one more day. Let me use it.\"" },
    { when: ["workDone"], maxRegard: 47, text: "\"It is finished. You may inspect it if you doubt me.\" She drops it in your hands before you can reply. \"Anything else before I leave?\"" },

    // ---- WARY: weather, expeditions, gifts ----
    { when: ["hot"], maxRegard: 19, text: "\"Another sunny day? Not like the weather will stop us from doing our jobs, so I suppose it doesn't matter.\"" },
    { when: ["raining"], maxRegard: 19, text: "\"Oh, great, it's raining. I'll budget more time to accommodate the weather.\"" },
    { react: "mustered", maxRegard: 19, text: "\"I am unsure if my skillset is suited to an expedition, but I will do what I can.\"" },
    { react: "mustered", maxRegard: 19, text: "\"Very well.\" Her monotone conveys how little she cares." },
    { react: "notMustered", maxRegard: 19, text: "\"I will manage the stores. Someone must.\"" },
    { react: "notMustered", maxRegard: 19, text: "\"I will be here. I am always here.\"" },
    { react: "newArrival", maxRegard: 19, text: "\"Another mouth. I will adjust the count.\"" },
    { react: "gifted", maxRegard: 19, text: "\"Thank you. That is generous.\" She does not look at it." },

    // ---- WARY: combat ----
    { react: "ownHit", maxRegard: 19, text: "\"Poor pitiful creature. I will circle back around to finishing you off soon.\"" },
    { react: "ownHit", maxRegard: 19, text: "\"That will do.\"" },
    { react: "bigHit", maxRegard: 19, text: "\"Hm. I did not expect that to work.\"" },
    { react: "enemyFalls", maxRegard: 19, text: "\"There. One less thing.\"" },
    { react: "ownMiss", maxRegard: 19, text: "\"I missed. How disappointing.\"" },
    { react: "ownMiss", maxRegard: 19, text: "\"Again. Noted.\"" },
    { react: "allyDowned", maxRegard: 19, text: "\"Get up. We are not carrying you.\"" },
    { react: "selfDowned", maxRegard: 19, text: "\"...Fine.\"" },
    { react: "selfDowned", maxRegard: 19, text: "\"Of course.\"" },
    { react: "firstSeen", maxRegard: 19, text: "\"I do not know what that is and I do not intend to learn.\"" },
    { react: "firstSeen", maxRegard: 19, text: "\"Another thing that wants something from us.\"" },

    // ---- HOSTILE (actively disliked) ----
    { when: ["offDuty"], maxRegard: -5, text: "\"What do you want from me? Make it quick. I am very much not in the mood to deal with the likes of you right now.\"" },
    { when: ["atWork"], maxRegard: -5, text: "\"Is this an order? Then say so and I will do it. Otherwise, let me be.\"" },

    // ---- TOPICS, Wary ----
    { topic: "others", maxRegard: 19, text: "\"The others? They all have something to do with their hands. I have a ledger. Make of that what you will.\"" },
    { topic: "others", about: "tomBlacksmith", maxRegard: 47, text: "\"Tom does not think highly of me. Varley spoke highly of him, and anyone Varley likes must be an issue.\"" },
    { topic: "work", maxRegard: 19, text: "\"It is not interesting work. It is necessary work. I have found I prefer the second thing.\"" },
    { topic: "colony", maxRegard: 19, text: "\"It is standing. I have counted what it is standing on. I would not build higher yet.\"" },
    { topic: "themselves", maxRegard: 19, text: "\"Thirty-four. Good with figures. There is nothing else that would interest you.\"" },
    { topic: "past", maxRegard: 19, text: "\"I worked for the Department of Finance. I was let go. That is the whole of it.\"" },

    // ---- WARM: the narration changes sides ----
    { when: ["morning"], minRegard: 20, maxRegard: 47, text: "\"Hey <Player>!\" Unlike usual, there is a distinct lack of disdain in her greeting." },
    { when: ["morning"], minRegard: 20, maxRegard: 47, text: "\"How are you doing this fine morning?\" She has a genuine smile this time." },
    { when: ["atWork"], minRegard: 20, text: (s) => `"We have ${getFoodDays(s)} day${getFoodDays(s) === 1 ? "" : "s"} of provisions, but I think we can stretch it out further, if you want to hear my proposal?"` },
    { when: ["offDuty"], minRegard: 20, maxRegard: 47, text: "\"Please, let's talk about something. I can't stand the silence. It can be the weather for all I care.\"" },
    { when: ["offDuty"], minRegard: 20, maxRegard: 47, text: "\"Do you know what I used to be? Loud. I was loud about things. I made my opinion heard. Now I take stock and keep my mouth shut. Funny how that happens.\"" },
    { when: ["offDuty"], minRegard: 20, maxRegard: 47, text: "\"I used to be vocal about my issues. Then I started working for the government and was shocked at how quickly I chose to shut up. Younger me would be quite disappointed.\"" },
    { react: "enemyFalls", minRegard: 20, text: "\"Nothing personal. Someone's a giver and someone's a taker, whether they like it or not.\"" },
    { react: "afterWin", minRegard: 20, text: "\"I finally feel like I am making some contribution to changing the world.\"" },
    { react: "afterWin", minRegard: 20, text: "\"Well done, all of you. I mean that.\"" },
    { react: "selfDowned", minRegard: 20, text: "\"Don't— I'm fine. Keep going. I'll be fine.\"" },
    { react: "gifted", minRegard: 20, text: "\"Oh. Thank you.\" She seems skeptical rather than dismissive." },
    { react: "boatSighted", minRegard: 20, text: "\"If a man named Varley ever comes off that boat, please let me know. I don't know if I have the strength to face him again.\"" },
    { react: "mustered", minRegard: 20, text: "\"Alright. I'll get my things. Don't let me slow you down.\"" },

    // ---- DEVOTED: she can ask ----
    { when: ["morning"], minRegard: 48, text: "\"Good morning!\" There is genuine interest in her eyes." },
    { when: ["morning"], minRegard: 48, text: "\"Good morning. I brought the count myself. I wanted to.\"" },
    { react: "allyDowned", minRegard: 48, text: "\"Get up, please! We need your strength!\"" },
    { when: ["offDuty"], minRegard: 48, text: "\"If he comes, I'm not sure I have the strength to be around him. Promise me you'll help me?\"" },
    { topic: "themselves", minRegard: 48, text: "\"I was loud once. I am working on being loud again. It is slower than I would like.\"" }
  ];

  // ---- EVENTS: numb → the proposal → the ledger → the apology → the thank-you ----
  mira.events = [
    {
      id: "theProposal",
      minRegard: 20, location: "tentMap",
      setsFlag: "rationingProposed",
      text: "She has a sheet ready before you've sat down. Columns, a total, and a second total underneath it, smaller.\n\nMira Callenwood: \"Standard portions, stretched a quarter further. Nobody is quite full and nobody complains, much. I have done the sums three times.\"\n\nShe waits.\n\nMira Callenwood: \"It is the first thing I have proposed in two years. You may say no.\"\n\n(Mira's Plan is now available under Governance.)"
    },
    {
      id: "theSilence",
      minRegard: 30, location: "tavern", timeOfDay: "dusk",
      text: "She's sitting alone, which is not unusual, and not doing anything, which is. The ledger is closed.\n\nMira Callenwood: \"Sit. Please. Say something. Anything.\"\n\nYou sit.\n\nMira Callenwood: \"Thank you. I don't do well with quiet. I think too much in it, and none of it is new.\""
    },
    {
      id: "theLedger",
      minRegard: 48, location: "tentLedger", timeOfDay: "dusk", requiresEvent: "theSilence",
      text: "She doesn't look up from the column.\n\nMira Callenwood: \"He put a hand where he shouldn't. I let him, because I feared what would happen if I didn't. The next morning he fired me anyway.\"\n\nShe goes back to the column. That is the whole of it."
    },
    {
      id: "theApology",
      minRegard: 60, location: "townHub", requiresEvent: "theLedger",
      text: "She finds you. She has clearly rehearsed this and is clearly annoyed at herself for rehearsing it.\n\nMira Callenwood: \"I'm sorry for how cold I have been. I had some bad experience with my former boss, and you were the nearest person in charge. If it's alright with you, I'd like to start over.\"\n\nShe does not add 'and be a little nicer.' She would never say that. She just waits."
    },
    {
      id: "theThankYou",
      minRegard: 95, location: "port", afterDay: 60, requiresEvent: "theApology",
      text: "The boat is a smudge on the water. She's watching it, and she isn't afraid of it, and she notices that herself.\n\nMira Callenwood: \"Thank you for letting me be a part of this community. For the first time ever, I feel like I am finally living up to my younger vision of myself.\"\n\nMira Callenwood: \"If he's on it, I'll be at the dock. You'll be beside me. That's the whole plan.\""
    }
  ];

  if (typeof voiceProfiles !== "undefined") {
    voiceProfiles.secretary = {
      avgSentenceWords: 9, contractionRate: 0.15, questionRate: 0.1, subordinateRate: 0.25,
      allowRepeatedOpeners: false,
      note: "Legible. Narration states the fact, one line in three at most. Few contractions early; more as she warms."
    };
  }
})();
