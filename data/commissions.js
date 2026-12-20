// ===========================================================
// JOBS (commissions)
// ===========================================================
// Work an NPC does for you over several days. The key detail:
// `daysRequired` is DAYS OF ACTUAL WORK, not a deadline. If you
// take that NPC exploring, that day doesn't count toward it —
// see systems/commissions.js for where that's enforced.
//
// Pure data, same as monsters.js / items.js / buildings.js.
// ===========================================================

const commissions = {

  // A job is done by WHOEVER holds the trade, at their bench,
  // during working hours. `requirements` are all optional and all
  // must hold to start: gold, items (consumed), buildingLevel,
  // season, minRegard. Output goes to storage when the days are
  // worked; there is no collect step.

  ironSwordCommission: {
    id: "ironSwordCommission",
    trade: "blacksmith",
    name: "Iron Sword",
    blurb: "A plain blade, honestly made.",
    cost: 20,
    daysRequired: 3,
    rewardItem: "ironSword",
    requirements: {}
  },
  quarryHammerCommission: {
    id: "quarryHammerCommission",
    trade: "blacksmith",
    name: "Quarry Hammer",
    blurb: "Heavier than it needs to be, which is the point.",
    cost: 15,
    daysRequired: 2,
    rewardItem: "quarryHammer",
    requirements: { items: { ironSeam: 1 } }
  },
  workBootsCommission: {
    id: "workBootsCommission",
    trade: "quartermaster",
    name: "Work Boots",
    blurb: "Cut from what the stores have, which is not much.",
    cost: 8,
    daysRequired: 2,
    rewardItem: "workBoots",
    requirements: { items: { wolfPelt: 1 } }
  },
  driedHerbsCommission: {
    id: "driedHerbsCommission",
    trade: "doctor",
    name: "Dried Herbs",
    blurb: "A week's gathering, hung and turned.",
    cost: 5,
    daysRequired: 2,
    rewardItem: "driedHerbs",
    requirements: {}
  },
  spunClothCommission: {
    id: "spunClothCommission",
    trade: "quartermaster",
    name: "Spun Cloth",
    blurb: "Enough for a shirt, if nobody sneezes.",
    cost: 10,
    daysRequired: 3,
    rewardItem: "spunCloth",
    requirements: { buildingLevel: { tradingPost: 1 } }
  }
};
