// ===========================================================
// ORDINANCES
// ===========================================================
// How the colony is RUN, as opposed to what's been built. Each
// category has a few options with real tradeoffs — nothing is
// strictly better, or there'd be no decision at all.
// ===========================================================

const ordinances = {

  foodDistribution: {
    id: "foodDistribution",
    name: "Food Distribution",
    options: {
      meager: {
        id: "meager", name: "Meager Rations",
        description: "Bare minimum, and everyone knows it. Cheaper to sustain, but goodwill suffers.",
        foodPerPerson: 1,
        relationshipMultiplier: 0.85
      },
      standard: {
        id: "standard", name: "Standard Rations",
        description: "Nobody goes hungry, nobody feels spoiled.",
        foodPerPerson: 2,
        relationshipMultiplier: 1.0
      },
      generous: {
        id: "generous", name: "Generous Rations",
        description: "Costly to keep up, but a full stomach buys real loyalty.",
        foodPerPerson: 3,
        relationshipMultiplier: 1.2
      },
      // Unlocked by Mira's proposal (her event "theProposal").
      // Standard portions, stretched: she has a way of making the
      // same food go further without anyone calling it meager.
      mirasPlan: {
        id: "mirasPlan", name: "Mira's Plan",
        description: "Standard rations, stretched a quarter further by someone who has done the sums. Nobody is quite full and nobody complains, much.",
        foodPerPerson: 2,
        stretch: 0.75,
        relationshipMultiplier: 0.95,
        requiresFlag: "rationingProposed"
      }
    }
  }

  // HOW TO ADD A NEW ORDINANCE CATEGORY:
  // 1. Add a key with id / name / options.
  // 2. Each option needs a description and whatever effect
  //    fields matter — read them wherever they apply via
  //    getOrdinanceOption(state, "<category>").<fieldName>.
  // 3. Set a default in systems/ordinances.js's state.ordinances.

};
