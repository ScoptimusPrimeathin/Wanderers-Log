// =====================================================================
// TOM ASHGROVE — rewrite, loaded after data/npcs.js and data/voices.js.
// Overrides his lines, events, identity notes and voice. Stats,
// schedule, shop and the rest of the original entry stay.
//
// Reference set: Scott's ten lines plus his edits in
// WRITING-ROUND-1.md. Rule from the grade: Tom is PLAIN, not clipped.
// Full sentences, the reason given, warmth said outright, a little
// dialect (ya, y'all, gotta). The stoicism is in the body, not the
// word count. The one thing he cannot say is anything TO Margret;
// about her he can talk, and does, and then says "Anyway."
//
// Stance: a simple, steady man who puts the group first and wonders
// whether never finding the words has cost him the people he loved.
// Carried nouns: The Broken Sword (texture), Margret (arc),
// government metal (texture, shared with Wren's house and Mira's
// department). Why he's here: went broke running the shop and paying
// for Margret's schooling; the government waived what he owed if he
// came to support this colony. Everything he makes goes to her.
// Behaviours: eats last and lies to Bram about it; turns down
// anything with a price on it; strokes his beard before advice.
// =====================================================================

(function () {
  const tom = npcs.tomBlacksmith;
  if (!tom) return;

  tom.stance = "Puts the group first; wonders whether never finding the words cost him the people he loved.";
  tom.carriedNouns = { theBrokenSword: "texture", margret: "arc", governmentMetal: "texture" };
  tom.flaws = ["eats last and lies about it", "won't accept anything with a price on it", "can't write the letter"];
  tom.preoccupation = "what he owes";
  tom.bondBiases = { steady: 1.5, comrades: 1.3, mentor: 1.3, devoted: 0.8, rivalry: 0.6, contempt: 0.4, infatuated: 0.3 };

  tom.talkPools = {};   // the old pool lines are retired
  tom.dialogue = { start: tom.dialogue && tom.dialogue.start, shop: tom.dialogue && tom.dialogue.shop };
  tom.lines = [

    // ---- GREETINGS ----
    { when: ["morning"], text: "\"Mornin'.\"" },
    { when: ["morning"], text: "\"Mornin'. Eat something even if you don't feel like it. Last thing we need is hunger getting to ya.\"" },
    { when: ["morning"], text: "\"Mornin'. Coffee's on the stone there, if you can call it coffee.\"" },
    { when: ["dusk", "night"], text: "\"Evenin'. Fire's banked if you're cold.\"" },
    { when: ["night"], text: "\"Hm. You're up.\"" },

    // ---- AT WORK ----
    { when: ["atWork"], text: "\"Metal's thin, but I'll make it work.\"" },
    { when: ["atWork"], text: "\"Don't touch that. Needs to cool.\"" },
    { when: ["atWork"], text: "\"It'll hold. Margret never believed me, but I always made her eat those words.\"" },
    { when: ["atWork"], text: "\"Hand me that tong on your left, would ya? No, the other left.\"" },
    { when: ["atWork"], text: "\"If it rings clean, it's good. If it thuds, it's going back in the fire.\"" },
    { when: ["atWork", "workPartway"], text: "\"Halfway. Don't ask me which half.\"" },
    { when: ["atWork", "workPartway"], text: "\"Coming along. Another day or two and you won't know there was ever a hole there.\"" },
    { when: ["atWork", "workLastDay"], text: "\"Tomorrow. Unless something happens.\"" },
    { when: ["workDone"], text: "\"It's done. Go take a look.\"" },

    // ---- WEATHER ----
    { when: ["raining"], text: "\"My beard is starting to friz up. Storm's a' comin'.\"" },
    { when: ["raining"], text: "\"Rain. Coals'll sulk all day.\"" },
    { when: ["hot"], text: "\"Dry. Good for the fire, bad for everything else.\"" },
    { when: ["cold", "night"], text: "\"Cold snap tonight. Make sure Marie's got a second blanket, she won't ask for one.\"" },

    // ---- REACTIONS ----
    { react: "allyHit", text: "\"Nice, strong hit. Just like with forging, consistent and steady strikes are the key to success.\"" },
    { react: "allyHit", with: "marie", text: "\"See? Told ya you had it in you.\"" },
    { react: "ownHit", text: "\"There.\"" },
    { react: "ownHit", text: "\"That's one.\"" },
    { react: "ownHit", text: "\"That's how you do it.\"" },
    { react: "bigHit", text: "\"Felt that one in the handle.\"" },
    { react: "ownMiss", text: "\"Damn, missed.\"" },
    { react: "ownMiss", text: "\"Again.\"" },
    { react: "ownMiss", text: "\"Bad footing.\"" },
    { react: "allyDowned", text: "\"Stay down. I mean it. We'll come to you.\"" },
    { react: "allyDowned", text: "\"Get up or don't. I'll protect you either way.\"" },
    { react: "selfDowned", text: "\"Hm. Give me a minute.\"" },
    { react: "selfDowned", text: "\"Don't fuss over me. Finish it first, then we'll worry.\"" },
    { react: "firstSeen", text: "\"Haven't made anything for that yet.\"" },
    { react: "afterWin", text: "\"Everybody walking?\"" },
    { react: "afterWin", text: "\"Good. Home.\"" },
    { react: "afterWin", text: "\"Alright. Let's get everybody looked at before anyone sits down.\"" },
    { react: "mustered", text: "\"I may not be one for conversation, but I'll tag along to make sure everyone makes it home.\"" },
    { react: "mustered", text: "\"Fine. Somebody check the kit.\"" },
    { react: "notMustered", text: "\"Y'all come back in one piece.\"" },
    { react: "notMustered", text: "\"I'll keep the fire in.\"" },
    { react: "notMustered", trade: "chef", text: "\"Go on, then. I'll have supper on when y'all get back.\"" },
    { react: "boatSighted", text: "\"Boat's due. I'll have something to sell.\"" },
    { react: "linkFired", text: "\"That's the way. Same rhythm.\"" },
    { react: "gifted", text: "\"Hm. Didn't need to.\" He keeps it." },
    { react: "gifted", text: "\"I'll find a use. Thank you.\"" },
    { react: "gifted", text: "\"Well now. That's kind of you.\" He turns it over twice before putting it away." },
    { react: "giftedValuable", text: "\"I appreciate the sentiment, but I don't know if I deserve it. I'll hold onto it until you want it back.\"" },

    // ---- LOW REGARD ----
    { when: ["offDuty"], maxRegard: -5, text: "\"I don't much like dealing with you, but I will put my feelings aside as long as you don't step outa line.\"" },
    { when: ["atWork"], maxRegard: -5, text: "\"Say what you need. I've got iron cooling.\"" },

    // ---- WARM ----
    { when: ["atWork"], minRegard: 20, text: "\"You don't have to talk while I work. I appreciate your company regardless.\"" },
    { when: ["atWork"], minRegard: 20, text: "\"Margret used to sit on my right when I worked. She loved to watch the sparks.\" A pause. \"Anyway.\"" },
    { when: ["offDuty"], minRegard: 20, text: "\"That reminds me of how Margret used to behave. Boy, she would tell a god off if she felt he was wrong.\"" },
    { when: ["offDuty"], minRegard: 20, text: "\"This might hurt me a little, but as long as it's successful I don't care.\"" },
    { when: ["offDuty"], minRegard: 20, text: "\"You ever need something fixed, you bring it to me first. Don't go bothering Mira with it.\"" },

    // ---- DEVOTED ----
    { when: ["offDuty"], minRegard: 48, text: "\"You know, I don't remember feeling this comfortable with another person since Margret. Not that I'm calling you my daughter...\"" },
    { when: ["atWork"], minRegard: 48, text: "\"Everything I make here goes to her. The money, I mean. I don't know if she knows or appreciates that. I'm too afraid to reach out and see what she really thinks of me now.\"" },
    { when: ["offDuty"], minRegard: 48, text: "He strokes his beard. \"Steady. Don't force it. It'll go where it wants if you let it.\" He might be talking about the iron." },
    { when: ["offDuty"], minRegard: 48, text: "\"I've been thinking about writing her. Margret. Haven't got past the first line yet. What do I say? 'Sorry your father abandoned you?'\"" },

    // ---- ABOUT OTHERS (unlock once he knows them) ----
    { topic: "others", about: "marie", text: "\"She talks while she works. Work's fine.\"" },
    { topic: "others", about: "marie", minRegard: 20, text: "\"That girl second-guesses every swing she makes. She'll get there. Takes time to trust your hands. It takes a lifetime to trust your intuition.\"" },
    { topic: "others", about: "bramTheCook", text: "\"Man feeds me whether I'm hungry or not. I've stopped arguing.\"" },
    { topic: "others", about: "bramTheCook", text: "\"Bram's a good man. He's always there to lend a helping hand.\"" },
    { topic: "others", about: "secretary", text: "\"She keeps the numbers. Someone's gotta. She may not like it, but she's good at it.\"" },

    // ---- TOPICS ----
    { topic: "work", maxRegard: 19, text: "\"It's a fire pit and a stump. I've made worse work in better places.\"" },
    { topic: "work", minRegard: 20, text: "\"Had a shop once. Called it something stupid. Didn't pay, and then it was gone.\"" },
    { topic: "colony", maxRegard: 19, text: "\"It's standing. That's more than I expected.\"" },
    { topic: "colony", minRegard: 20, text: "\"People know where to be in the mornings now. That took a while. I didn't think it'd happen.\"" },
    { topic: "themselves", minRegard: 20, text: "\"Not much to me. I hit things until they're the right shape and I've been doing it since I was eleven.\"" },
    { topic: "themselves", minRegard: 48, text: "\"Raised a girl on my own for a while. Sent her off to school when she got to the age where I didn't know what to say to her. Thought it was the right thing.\" He does not say whether he still thinks so." },
    { topic: "past", minRegard: 48, text: "\"Made tools for the government during the war. Government metal, we called it. Thought it was for something.\"" },
    { topic: "past", minRegard: 95, text: "\"Didn't want to come out here. Not for one moment of it. Now I'd not go back if the boat came tomorrow.\"" }
  ];

  // ---- EVENTS: the arc is the letter to Margret. ----
  tom.events = [
    {
      id: "theRightSide",
      minRegard: 20, location: "forge", timeOfDay: "morning",
      text: "You pull up the crate on his right to watch him work. He stops, hammer up, and looks at the crate rather than at you.\n\nTom Ashgrove: \"Margret used to sit there.\"\n\nHe goes back to the iron. After a while:\n\nTom Ashgrove: \"Stay. It's fine. It's just a crate.\""
    },
    {
      id: "theLetter",
      minRegard: 48, location: "forge", timeOfDay: "dusk", requiresEvent: "theRightSide",
      text: "There's a sheet of paper under the anvil's foot, the corner showing. One line on it in a careful hand, and the rest blank. He sees you see it.\n\nTom Ashgrove: \"Been there a month. Haven't got past the first line.\"\n\nHe doesn't move it, and he doesn't say what the line is."
    },
    {
      id: "theBrokenSword",
      minRegard: 48, location: "tavern", timeOfDay: "dusk",
      otherNpcRegard: { npcId: "bramTheCook", min: 10 },
      text: "Bram asks him, not looking up from the pot, what the shop was called.\n\nTom Ashgrove: \"The Broken Sword.\"\n\nBram Ockley: \"Hm.\"\n\nTom Ashgrove: \"I know. I was young. Thought it sounded like something.\" He turns his cup. \"It did, for a while.\""
    },
    {
      id: "governmentMetal",
      minRegard: 70, requiresEvent: "theLetter", location: "ruinGate",
      text: "He's turning a piece of something from the ruins over in his hands, the way he turns everything.\n\nTom Ashgrove: \"Made tools for the government in the war. Good ones. Told myself the whole time they were for something.\"\n\nHe sets the piece down.\n\nTom Ashgrove: \"I don't tell myself much anymore. Easier.\""
    },
    {
      id: "theFirstLine",
      minRegard: 95, location: "forge", timeOfDay: "morning", afterDay: 60, requiresEvent: "governmentMetal",
      setsFlag: "margretLetterSent",
      text: "He holds out the letter. It's folded, and it's more than one line now.\n\nTom Ashgrove: \"For a long time, I felt like my weapons were used for a just cause. After I realized the bullshit I was feeding myself I struggled to believe in anything, until now. I believe in this community and I believe in you. Thank you.\"\n\nHe puts the letter in your hand.\n\nTom Ashgrove: \"Post it when the boat comes. Before I think better of it.\""
    }
  ];

  if (typeof voiceProfiles !== "undefined") {
    voiceProfiles.tomBlacksmith = {
      avgSentenceWords: 8, contractionRate: 0.7, questionRate: 0.08, subordinateRate: 0.2,
      allowRepeatedOpeners: false,
      note: "Plain, not clipped. Full sentences with the reason given. Warmth said outright. Can't write to Margret."
    };
  }
})();
