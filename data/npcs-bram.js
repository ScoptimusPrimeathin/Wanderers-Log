// =====================================================================
// BRAM OCKLEY — rewrite, loaded after data/npcs.js and data/voices.js.
// Overrides his lines, identity notes and voice. Stats, schedule,
// shop and the rest of the original entry stay. EVENTS NOT YET
// WRITTEN: beats are with Scott for approval (see BRAM-ROUND-1.md).
//
// Reference set: Scott's rough lines and his grade of a 12-line
// sample (14 Dec). The rest of this file is written unseen on
// purpose, so Scott is surprised in play.
//
// Rules from the grade:
//  - Lines are about the present: the person, the meal, the job, the
//    island. No hidden nods to his past in ordinary lines ("nobody has
//    to hide", "nobody got hurt") — that was Claude's subtext tic.
//  - He gives the reason, and it's usually the good it does someone
//    else ("you look like you need it more than me").
//  - Helga comes up often and lovingly, in ordinary moments, the way a
//    happily married man talks about his wife. Not on every slip.
//  - Slips: narration states it plainly, or he turns the locket over.
//    When he says her name in a slip, it's about how she'd handle
//    the thing that caused it.
//  - He gives effort and takes on burdens. He does NOT give away
//    gifts. (Combat idea, pinned: more likely to take a hit for an
//    ally.)
//
// Stance (pending Scott's OK): he holds himself to the kindness he
// thinks Helga expected of him, and treats every bad day as letting
// her down. Arc: at Close he admits he's afraid showing a bad day
// betrays her; at Devoted he learns that honouring her means being
// kind AND being himself.
// Carried nouns: Helga (arc), the Moonlight (texture), the Raid
// (texture, shared: a night when many places were raided; each
// character has their own theory; never resolved in a pool line).
// Objects: the locket (his tell), the lamp (Moonlight detail).
// Behaviours: always helps, even at a cost to himself, and sometimes
// resents it; turns the locket over when he slips.
// Unlock: one of the first unlockable characters, not a starter.
// =====================================================================

(function () {
  const bram = npcs.bramTheCook;
  if (!bram) return;

  bram.stance = "Holds himself to the kindness he thinks Helga expected of him, and treats every bad day as letting her down.";
  bram.carriedNouns = { helga: "arc", theMoonlight: "texture", theRaid: "texture" };
  bram.flaws = ["takes on other people's burdens even when it costs him, and sometimes resents it", "won't let anyone see a bad day"];
  bram.preoccupation = "what Helga would have wanted";
  bram.bondBiases = { steady: 1.3, mentor: 1.4, comrades: 1.3, devoted: 1.1, wary: 0.6, rivalry: 0.4, contempt: 0.2, infatuated: 0.3 };

  bram.talkPools = {};   // the old pool lines are retired
  bram.dialogue = { start: bram.dialogue && bram.dialogue.start, shop: bram.dialogue && bram.dialogue.shop };
  bram.lines = [

    // ---- GREETINGS ----
    { when: ["morning"], text: "\"Nice to see you up this early, <Player>.\"" },
    { when: ["morning"], text: "\"Morning! Have you eaten yet? Sit down, there's plenty, and you'll think better on a full stomach.\"" },
    { when: ["morning"], text: "\"Good morning! Helga used to sing first thing in the morning. Terribly, mind you. I'd give anything to hear it again.\"" },
    { when: ["morning"], text: "\"I feel like I woke up on the wrong side of the bed today. Nevertheless, Helga always did her best to remain cheerful, and so do I.\"" },
    { when: ["noon"], text: "\"Halfway through the day already! Make sure you take a break at some point. The work will still be there.\"" },
    { when: ["dusk", "night"], text: "\"Evening! Come in out of the cold. There's a seat by the fire if you want it.\"" },
    { when: ["night"], text: "\"You're up late. Can't sleep? I'll sit with you a while, if you'd like the company.\"" },

    // ---- WEATHER ----
    { when: ["raining"], text: "\"Rain again! Good day for soup. Helga always said rain was the sky telling everyone to stay in and eat together.\"" },
    { when: ["raining"], text: "\"Wipe your feet before you come in, would you? I just finished the floor. Thank you, I appreciate it.\"" },
    { when: ["hot"], text: "\"Hot one today. Drink plenty of water, all of you. I'll keep a jug out by the door.\"" },
    { when: ["cold", "night"], text: "\"Cold night. I put an extra blanket on every bunk. If anyone needs another, come find me.\"" },

    // ---- AT WORK (any job) ----
    { when: ["atWork"], text: "\"I don't mind the work. It's nice to make something that everyone gets to use.\"" },
    { when: ["atWork"], text: "\"If you've got a minute, hold this end for me? Thanks. Two pairs of hands make it go twice as fast.\"" },
    { when: ["atWork"], text: "\"I picked up a bit of Marie's job as well. She looked worn out, and I can manage both.\"" },
    { when: ["atWork"], text: "\"Helga had a rule: finish the job properly, or don't start it. I've never been able to shake it.\"" },
    { when: ["atWork", "workFirstDay"], text: "\"Starting today! I'll do it properly, don't you worry. If I need a hand, I'll ask for one.\"" },
    { when: ["atWork", "workFirstDay"], text: "\"First day on this. I'll take it slow and get it right, so nobody has to fix it later.\"" },
    { when: ["atWork", "workPartway"], text: "\"It's coming along. Slower than I'd like, but it's coming along.\"" },
    { when: ["atWork", "workPartway"], text: "\"About halfway there! Come back in a couple of days and you'll see a real difference.\"" },
    { when: ["atWork", "workLastDay"], text: "\"One more day and it's done. Come by tomorrow and I'll show you.\"" },
    { when: ["workDone"], text: "\"It's finished! Go have a look. One step closer to improving all our lives.\"" },
    { when: ["workDone"], text: "\"Done, and done properly! I hope it makes things a little easier for everyone.\"" },

    // ---- COOK ONLY ----
    { when: ["atWork"], trade: "chef", text: "\"Cooking for you all reminds me of my time in the navy... just a lot less stinky.\"" },
    { when: ["atWork"], trade: "chef", text: "\"Soup's on! Seconds for anyone who wants them, and thirds for anyone who's had a bad day.\"" },
    { when: ["atWork"], trade: "chef", text: "\"Helga always added two pinches of salt instead of one. I still do it, every time. It helps the flavours pop!\"" },
    { when: ["atWork"], trade: "chef", text: "\"In the navy we cooked for three hundred men out of one pot. Cooking for this many feels like a holiday.\"" },
    { when: ["atWork", "foodLow"], trade: "chef", text: "\"We're running low, so I'm stretching what we've got. You'll get a full bowl. I'll make do with less.\"" },

    // ---- HUNGRY (any trade) ----
    { react: "hungry", text: "\"Here, take half of mine. No, I mean it. I've gone without eating before in the navy. It wasn't fun, but I survived, and you look like you need it more than me.\"" },
    { react: "hungry", text: "\"Nobody's had enough today, and I'm sorry for that. We'll do better tomorrow, I promise you.\"" },
    { react: "hungry", text: "He turns the locket over in his fingers while everyone eats too little. \"Tomorrow. We'll fix it tomorrow.\"" },

    // ---- MUSTER ----
    { react: "mustered", text: "\"You want me to come on the expedition? Sure thing! Let's make sure we take the proper supplies, and everyone better make sure they eat before we go. Don't fight on an empty stomach.\"" },
    { react: "mustered", text: "\"Count me in! Stay close to me down there, alright? I'd like to keep an eye on everyone.\"" },
    { react: "mustered", text: "\"Of course I'll come. If anything goes wrong, get behind me. I'm bigger than all of you.\"" },
    { react: "notMustered", text: "\"I'll stay back and make sure everyone's doing alright. Be safe out there.\"" },
    { react: "notMustered", text: "\"Go on, then. There'll be a light on for you when you get back.\"" },
    { react: "notMustered", text: "\"That's alright. Just bring everyone home. That's all I ask.\"" },
    { react: "notMustered", trade: "chef", text: "\"I'll have something hot waiting. You'll be hungry when you get back, you always are.\"" },

    // ---- COMBAT ----
    { react: "ownHit", text: "\"Nice! I got them!\"" },
    { react: "ownHit", text: "\"Ha! Did you see that?\"" },
    { react: "ownHit", text: "\"There we go! That one's for all of us.\"" },
    { react: "bigHit", text: "\"Ha! Didn't know I still had that in me!\"" },
    { react: "enemyFalls", text: "\"That's one down! Everyone still standing?\"" },
    { react: "ownMiss", text: "His face sours, and you can tell he's angry with himself. Then he takes a breath. \"Next time I'll get them.\"" },
    { react: "ownMiss", text: "\"Blast it!\" He catches himself. \"Sorry. I'll get it next time.\"" },
    { react: "ownMiss", text: "\"Missed. That's alright. That's alright.\"" },
    { react: "ownMiss", text: "\"Missed! Stay sharp, everyone, it's quicker than it looks.\"" },
    { react: "allyHit", text: "\"Beautiful! Keep it up, you're doing great!\"" },
    { react: "allyHit", text: "\"That's it! I knew you had it in you.\"" },
    { react: "allyHit", text: "\"Great hit! Keep going, I'm right behind you.\"" },
    { react: "allyDowned", text: "All the warmth goes out of his face. \"Blast it! {ally} just went down.\"" },
    { react: "allyDowned", text: "\"No, no. Stay with me, {ally}. I'm coming.\"" },
    { react: "allyDowned", text: "\"I've got you. You're not going anywhere, you hear me?\"" },
    { react: "selfDowned", text: "\"I'm alright! I'm alright. Don't you stop on my account.\"" },
    { react: "selfDowned", text: "\"Better me than one of you. Keep fighting!\"" },
    { react: "selfDowned", text: "His hand goes to the locket at his neck. \"Not yet. Not yet.\"" },
    { react: "firstSeen", text: "\"I've never seen one of those before. Everyone stay together.\"" },
    { react: "firstSeen", text: "\"What on earth is that? Careful, everyone. We don't know what it can do.\"" },
    { react: "linkFired", text: "\"That's it! Together, that's how we do it!\"" },
    { react: "afterWin", text: "\"Everyone alright? Good. Good. Let's get you all home and fed.\"" },
    { react: "afterWin", text: "\"We did it! I'm proud of every one of you.\"" },
    { react: "afterWin", text: "\"Well done, all of you. Let me take a look at those cuts before we move on.\"" },
    { react: "afterLoss", text: "\"We're alive, and that's what matters today. The rest can wait until we've eaten.\"" },
    { react: "afterLoss", text: "He's quiet for a long while, turning the locket over. Then: \"Let's go home. We'll try again when we're ready.\"" },

    // ---- TOWN REACTIONS ----
    { react: "newArrival", text: "\"Someone new came in! I've set an extra place. Go say hello, would you? The first day is always the hardest.\"" },
    { react: "newArrival", text: "\"I don't know their story yet, and I don't need to. They'll eat with us tonight.\"" },
    { react: "newArrival", text: "\"The Moonlight never turned anyone away, and I'm not about to start now.\"" },
    // boatSighted fires five days before the debt is due: it is always the collectors.
    { react: "boatSighted", text: "His smile drops when he sees the collectors' boat. It comes back slower than usual. \"We'll be fine. We've done everything we can.\"" },
    { react: "boatSighted", text: "\"Collectors are on their way. Stay near me when they land, alright? Especially the new folks.\"" },
    { react: "boatSighted", text: "\"Five days until the collectors land. If there's anything I can do to help us pay, tell me and I'll do it.\"" },
    { react: "returnedHurt", text: "\"Sit down. Don't argue with me. I'll bring something hot and you can tell me what happened.\"" },
    { react: "returnedHurt", text: "\"Look at the state of you. Come here, let's get that cleaned up before anything else.\"" },
    { react: "buildingDone", text: "\"Look at that! We built that, all of us together.\"" },
    { react: "buildingDone", text: "\"Helga would have loved to see this place grow. She always said a home is something you build together.\"" },
    { react: "workDone", text: "\"Finished? Well done! Sit down and rest a minute, you've earned it.\"" },
    { react: "seasonTurn", text: "\"The season's turning. Helga loved this time of year. She'd have had us all outside to see it.\"" },

    // ---- GIFTS ----
    { react: "gifted", text: "\"A gift for me? I do appreciate it!\"" },
    { react: "gifted", text: "\"For me? You didn't have to do that. Thank you, <Player>, truly.\"" },
    { react: "gifted", text: "\"Oh, this is lovely. I'll put it somewhere I'll see it every day.\"" },
    { react: "giftedValuable", text: "\"This is too much. Helga would have loved this.\" He holds it for a long moment before he puts it away." },

    // ---- LOW REGARD ----
    { when: ["offDuty"], maxRegard: -5, text: "\"We haven't gotten off on the right foot, have we? That's alright. Some of the kids who came through the Moonlight wouldn't say a word to me for a week. Why don't we share a meal later and start over?\"" },
    { when: ["offDuty"], maxRegard: -5, text: "\"I'll be honest, I don't know what to make of you yet. But I'd like to, so I'm going to keep trying.\"" },
    { when: ["morning"], maxRegard: -5, text: "\"Morning.\" He smiles at you, and you can tell it took some effort." },
    { when: ["atWork"], maxRegard: -5, text: "\"Is there something you need? I'll see to it.\" He doesn't stop working while you talk." },

    // ---- EVERYDAY (any regard) ----
    { when: ["offDuty"], text: "\"Things might not be easy right now, but nobody is breathing down our necks every hour of the day. As long as we pay our dues, we're free to make this place our own. I try to find some peace in that.\"" },
    { when: ["offDuty"], text: "\"If you see anyone sitting by themselves today, send them my way. Nobody should have to eat alone.\"" },
    { when: ["offDuty"], text: "\"Helga used to say a full table is the best noise in the world. I didn't believe her until I heard one.\"" },
    { when: ["offDuty"], text: "\"I keep a lamp lit in the window at night. Old habit. I like knowing it's there.\"" },
    { when: ["atTheBar"], text: "\"Pull up a chair! This place reminds me of the Moonlight on a good night.\"" },
    { when: ["atTheBar", "dusk"], text: "\"Helga would've had everyone singing by now. I'm not brave enough to start it myself.\"" },

    // ---- TALK MENU ----
    { topic: "themselves", maxRegard: 19, text: "\"Not much to tell! I cooked in the navy, I ran a tavern after, and now I'm here. I like it here more than I expected to.\"" },
    { topic: "themselves", maxRegard: 19, text: "\"I used to be like a bump on a log when it came to conversation. Helga talked enough for the both of us, and somewhere along the way I started talking back. She taught me how to listen, too. So if you're having any troubles, come find me and we'll see what we can do.\"" },
    { topic: "work", text: "\"I'll do whatever needs doing. If you've got a job nobody wants, give it to me.\"" },
    { topic: "colony", text: "\"It's getting better, bit by bit. Every new face makes it feel a little more like home.\"" },
    { topic: "colony", text: "\"How are you holding up, <Player>? I mean really. You're the one in charge of this place, and that's a lot for one person to carry. If any of it gets too heavy, hand some of it to me.\"" },
    { topic: "themselves", minRegard: 20, text: "\"The night of the Raid? I don't like to talk about it. I'll tell you what I think, though. I think somebody was frightened of what people like us might do if we were left alone.\"" },

    // ---- FRIENDLY (20+) ----
    { when: ["offDuty"], minRegard: 20, text: "\"Helga would have liked you. She always liked people who keep showing up.\"" },
    { when: ["offDuty"], minRegard: 20, text: "\"Some days are harder than others, and today's one of the hard ones. It's on the hard days that it helps to be around people, so thank you for being here.\"" },
    { when: ["offDuty"], minRegard: 20, text: "\"There were always kids at the Moonlight. They'd come in quiet and leave loud. That was the best part of my week.\"" },
    { when: ["atWork"], minRegard: 20, text: "He's carrying two people's work again. \"I'm fine. Really. It's only for a few days.\" He doesn't look fine." },
    { when: ["atWork"], minRegard: 20, text: "\"I know I said I'd take this on. I'm starting to wish I hadn't.\" He turns the locket over, then gets back to it. \"Never mind me. It'll get done.\"" },
    { topic: "themselves", minRegard: 20, text: "He shows you the locket. \"Helga gave me this the day we married. I've never taken it off. Not once.\"" },

    // ---- CLOSE (48+) — the internal battle ----
    { when: ["offDuty"], minRegard: 48, text: "\"Can I tell you something? Some days I don't feel like smiling. And then I feel like I'm letting her down, because she never let a bad day beat her.\"" },
    { when: ["offDuty"], minRegard: 48, text: "\"Sorry, I don't have it in me to put on a smile today. I hope you don't mind. Since Helga, you're the only one I've felt I could be like this around.\"" },
    { when: ["offDuty"], minRegard: 48, text: "\"I've been trying to work out whether she'd be proud of me, or whether she'd tell me to sit down and let someone else do something for once.\" He laughs a little. \"Probably both.\"" },
    { when: ["morning"], minRegard: 48, text: "\"Morning. I'm alright, I just didn't sleep. You don't have to fix it. It helps that you asked.\"" },

    // ---- ABOUT OTHERS ----
    { topic: "others", about: "marie", text: "\"That girl never says no to anyone. I worry someone will take advantage of it one day, so I keep an eye out for her.\"" },
    { topic: "others", about: "tomBlacksmith", text: "\"Tom tells me he's already eaten. He hasn't. I leave a plate where he's working, and when I come back it's always empty.\"" },
    { topic: "others", about: "secretary", text: "\"Mira works straight through supper, so I bring it to her desk. She thanks me every time, and I think she means it.\"" },
    { topic: "others", about: "wrenTheListener", text: "\"Wren listens to everybody. I'm not sure anyone listens to Wren. I try to, when they'll let me.\"" }
    // Fen and Odile: held until Scott has reworked them.
  ];

  // ---- EVENTS: the standard he holds himself to, then letting it go ----
  // Beats approved by Scott 14 Dec. Helga's story is told only in the last.
  bram.events = [
    {
      id: "twoJobs",
      minRegard: 20, location: "tavern", timeOfDay: "dusk",
      text: "Bram has been doing Marie's share of the work as well as his own for three days. You can see it in how slowly he moves.\n\nSomeone asks him where the spare bowls went. He snaps at them: \"Find them yourself!\"\n\nThe room goes quiet. His hand goes to the locket at his neck.\n\nBram Ockley: \"I'm sorry. That wasn't fair of me. They're on the second shelf. I'll get them.\"\n\nHe gets them. When he comes back, he sits down next to you, which he never does while there's work left.\n\nBram Ockley: \"I'm alright. I'm just tired. Please don't tell Marie. She'd only feel bad, and none of it is her fault.\""
    },
    {
      id: "theLamp",
      minRegard: 30, location: "tavern", timeOfDay: "night", requiresEvent: "twoJobs",
      text: "Everyone else has gone to bed. Bram is trimming the wick of the lamp in the window.\n\nYou ask him why he keeps it lit all night.\n\nBram Ockley: \"At the Moonlight, we kept a lamp in the window. If it was lit, it meant anyone who needed somewhere to stay could come in, no questions asked. Helga lit it every night, even on the nights she was scared to.\"\n\nBram Ockley: \"Nobody here needs it, I know. But I like knowing that if someone did, they'd see it.\"\n\nHe sets the lamp back in the window and stays looking at it for a while."
    },
    {
      id: "tomsTurn",
      minRegard: 40, location: "tavern", timeOfDay: "dusk", requiresEvent: "theLamp",
      otherNpcRegard: { npcId: "tomBlacksmith", min: 10 },
      text: "Tom comes in, takes the ladle out of Bram's hand and puts a bowl in front of him.\n\nTom Ashgrove: \"Sit down and eat. You haven't all day. I've been watching.\"\n\nBram Ockley: \"I'm fine, Tom, really. I'll eat after everyone else has.\"\n\nTom Ashgrove: \"You always say that. Sit.\"\n\nBram sits. Tom serves the rest of the room himself, badly, and nobody complains.\n\nBram Ockley: \"He's right, you know. I don't like admitting it.\"\n\nHe eats the whole bowl. He doesn't try to be cheerful while he does it, and nobody asks him to."
    },
    {
      id: "theBadDay",
      minRegard: 48, location: "tavern", timeOfDay: "morning", requiresEvent: "tomsTurn",
      text: "Bram isn't smiling this morning. He serves breakfast, says good morning to everyone, and doesn't pretend to be happy.\n\nMarie asks him if something's wrong.\n\nBram Ockley: \"Nothing's wrong. It's just a hard day. I have them sometimes. I usually hide them from all of you, and today I'm not going to.\"\n\nNobody knows what to say at first. Then Marie pours him a cup of tea and sits down beside him, and one by one the others do the same.\n\nLater he finds you.\n\nBram Ockley: \"I thought if I let anyone see a day like that, I'd be letting her down. She was the kindest person I ever met. I'm not sure she'd have wanted me to hide.\""
    },
    {
      id: "helga",
      minRegard: 95, afterDay: 45, location: "tavern", timeOfDay: "night", requiresEvent: "theBadDay",
      text: "Bram is sitting by the window with the locket open in his hand. He holds it out so you can see. Inside is a small painted picture of a woman laughing.\n\nBram Ockley: \"This is Helga. I've never told you about her properly.\"\n\nBram Ockley: \"I met her in the war. She was a prisoner on my ship. They'd forced her to fight for her side, and she hated every day of it. I promised to keep her safe, and I hid her at the Moonlight until the war was over. Then we married, and we kept the door open for anyone else who needed somewhere safe.\"\n\nBram Ockley: \"Eleven years we had. Then the Raid. She was killed, and so were two children we were looking after.\"\n\nHe closes the locket.\n\nBram Ockley: \"Every day I miss her. I miss waking up and seeing her smile, hearing her laugh, and feeling her love for me. Despite this, I try my best to embody the things she stood for, and make sure I don't let the government take away her ideals as well.\"\n\nBram Ockley: \"I always thought that meant being cheerful every day, for everyone, no matter what. But that was never what she asked of me. She wanted people to be safe enough to be themselves. I think that has to include me, too.\"\n\nBram Ockley: \"Thank you for being someone I can be myself around.\"",
      setsFlag: "bramToldHelga"
    }
  ];

  if (typeof voiceProfiles !== "undefined") {
    voiceProfiles.bramTheCook = {
      avgSentenceWords: 11, contractionRate: 0.7, questionRate: 0.15, subordinateRate: 0.3,
      allowRepeatedOpeners: false,
      note: "Warm, friendly, a little old-fashioned, exclamation marks when happy. Gives the reason, usually the good it does someone else. Helga often and lovingly; slips shown by narration or the locket."
    };
  }
})();
