// ===========================================================
// DISTRICTS
// ===========================================================
// A district is a WING of the colony: a location, a set of
// buildings, and a description that reacts to how developed
// those buildings are.
//
// HOW THE DESCRIPTION IS BUILT (see systems/districts.js):
//   1. Average the levels of every building in the district.
//   2. Pick the `tiers` entry matching that average — this is
//      the overall impression of the place.
//   3. Fill the SLOTS in that tier's text. A slot is a token in
//      curly braces, replaced at display time:
//        {buildingId} — that building's `shorts` phrase for its
//                       CURRENT level, e.g. {forge} becomes
//                       "a fire pit ringed with stones".
//        {standout}   — the most developed building, called out
//                       only if it's clearly ahead of the rest.
//        {lacking}    — the least developed, same idea.
//   4. Standout/lacking sentences are appended automatically if
//      their tokens weren't used inline.
//
// This is why an excellent forge and a terrible trading post
// both get mentioned: the tier text sets the tone, and the
// slots report the actual spread.
// ===========================================================

const districts = {

  landing: {
    id: "landing",
    name: "The Landing",
    // Which location this district's description belongs to.
    locationId: "townHub",
    // The starting district — already yours, nothing to found.
    foundingCost: 0,
    unlockedFromStart: true,

    // `minAverage` is the LOWEST average building level at which
    // this tier applies. Listed low to high; the last matching
    // one wins.
    tiers: [
      {
        minAverage: 0,
        text: "This is barely a settlement — a scatter of canvas and salvaged ship timber above the tideline. Everything here is temporary because nobody has had time to make it otherwise. Behind the camp, {palisade}; water comes from {waterSupply}."
      },
      {
        minAverage: 0.75,
        text: "The camp has started to look deliberate. Paths have worn themselves between the tents, and there's an order to where things go. {palisade} marks the edge of it, and supplies live in {tradingPost}."
      },
      {
        minAverage: 1.75,
        text: "This reads as a settlement now, not a landing site. Timber has replaced canvas in most places, and the sound of work carries all day. {forge} runs near the center, with {tradingPost} beside it."
      },
      {
        minAverage: 2.6,
        text: "The Landing has become a town in everything but name. Behind {palisade}, the streets are laid out with intention, and ships put in here because it's worth the stop rather than because they have to."
      }
    ]
  },

  farmland: {
    id: "farmland",
    name: "The Farmland",
    locationId: "farmland",
    foundingCost: 50,
    unlockedFromStart: false,
    tiers: [
      { minAverage: 0, text: "Cleared ground south of the camp, sloping toward the water. Good soil, going unused." },
      { minAverage: 0.75, text: "Something is actually growing here now. {farm} keeps the pot from running empty." },
      { minAverage: 1.75, text: "Worked fields in proper rows. The colony feeds itself most weeks." },
      { minAverage: 2.6, text: "Terraces running down to the shoreline, heavy with crop. Nobody here is hungry, and that is not nothing." }
    ]
  },

  residential: {
    id: "residential",
    name: "The Residences",
    locationId: "residences",
    foundingCost: 70,
    unlockedFromStart: false,
    tiers: [
      { minAverage: 0, text: "Rows of proper houses, freshly framed. Better than the barracks by a wide margin, even half-finished." },
      { minAverage: 0.75, text: "A real neighborhood now — {housing} gives the colony somewhere to actually call home." },
      { minAverage: 1.75, text: "Warm windows at night, gardens started between the houses. Nobody sleeps in the barracks anymore who doesn't want to." },
      { minAverage: 2.6, text: "This could be mistaken for a town that's stood for generations, not one built from a shipwreck." }
    ]
  },

  artisanRow: {
    id: "artisanRow",
    name: "Artisan Row",
    locationId: "artisanRow",
    // Locked at the start. Founding it costs gold and opens a
    // whole new location plus its buildings.
    foundingCost: 60,
    unlockedFromStart: false,

    tiers: [
      {
        minAverage: 0,
        text: "A strip of cleared ground east of the camp, staked out for craftwork and not much else yet. There are {weaversHut} at one end and {kiln} at the other, and neither is doing much."
      },
      {
        minAverage: 0.75,
        text: "Craftwork has taken hold here. The ground is packed hard from use and there's a smell of woodsmoke and wet clay. {kiln} does steady work now."
      },
      {
        minAverage: 1.75,
        text: "Artisan Row has become the colony's productive heart. Goods stack up faster than they can be used, and people come here to trade rather than to beg favors. {weaversHut} anchors the street."
      },
      {
        minAverage: 2.6,
        text: "This street would not look out of place in a mainland city. {weaversHut} and {kiln} both run at full capacity, and what leaves here pays for everything else the colony does."
      }
    ]
  }

  // HOW TO ADD A NEW DISTRICT (e.g. a military quarter):
  // 1. Add an entry here with id / name / locationId /
  //    foundingCost / unlockedFromStart: false.
  // 2. Write `tiers` — at least one, ideally four, each with a
  //    `minAverage` and `text` using whatever slots you want.
  // 3. Add its buildings in data/buildings.js with
  //    `district: "<yourId>"` and a `shorts` array.
  // 4. Add its location in data/locations.js, with
  //    description: (s) => describeDistrict(s, "<yourId>").
  // 5. Add an exit to it from somewhere, with
  //    condition: (s) => isDistrictUnlocked(s, "<yourId>").
  // No engine changes required for any of it.

};
