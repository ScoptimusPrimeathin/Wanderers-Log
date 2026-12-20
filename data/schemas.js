// ===========================================================
// CONTENT SCHEMAS
// ===========================================================
// Describes each editable content type so the editor can build
// a form for it. There is no per-type editor code — adding a
// field here makes it appear in the editor.
//
// FIELD TYPES
//   text / longtext  — live-bound inputs
//   number           — typed directly, with steppers
//   bool             — toggle
//   select           — fixed options
//   ref / multiref   — pick from another content type, via a
//                      searchable picker
//   list             — repeating group; sub-fields are fully
//                      editable
//
// FIELD OPTIONS
//   group   — fields sharing a group render under one heading
//   cols    — how many per row (2 or 3 packs stats tightly)
//   help    — small text under the field saying what it does
//   showIf  — { key, equals } to hide irrelevant fields
// ===========================================================

const contentSchemas = {

  creatures: {
    id: "creatures", target: "monsters",
    label: "Creatures", singular: "creature", icon: "warning",
    // What the list groups itself by, so a long list stays navigable.
    groupBy: (entry) => entry.isRare ? "Rare quarry" : "Common",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, group: "Identity" },

      { key: "health", label: "Health", type: "number", min: 1, default: 12, cols: 2,
        group: "Statistics", help: "Damage it absorbs before falling." },
      { key: "strength", label: "Strength", type: "number", min: 0, default: 3, cols: 2,
        group: "Statistics", help: "Base damage it deals." },
      { key: "defense", label: "Defense", type: "number", min: 0, default: 1, cols: 2,
        group: "Statistics", help: "Subtracted from incoming damage." },
      { key: "dexterity", label: "Dexterity", type: "number", min: 1, default: 5, cols: 2,
        group: "Statistics", help: "Determines turn order." },
      { key: "accuracy", label: "Accuracy", type: "number", min: 0, default: 5, cols: 2,
        group: "Statistics", help: "Narrows damage spread upward." },
      { key: "willpower", label: "Willpower", type: "number", min: 0, default: 4, cols: 2,
        group: "Statistics", help: "Shortens debuffs landed on it." },

      { key: "threat", label: "Threat cost", type: "number", min: 1, default: 8, cols: 2,
        group: "Encounters", help: "Spent from an encounter's budget. Higher means rarer in groups." },
      { key: "isRare", label: "Rare quarry", type: "bool", default: false, cols: 2,
        group: "Encounters", help: "Appears seldom and flees over time." },
      { key: "fleeChancePerRound", label: "Flee chance", type: "number", min: 0, max: 1, step: 0.05,
        default: 0.25, group: "Encounters", showIf: { key: "isRare", equals: true },
        help: "Odds per round it escapes." },

      { key: "skills", label: "Attacks it uses", type: "multiref", ref: "skills",
        group: "Behaviour", filter: { key: "side", equals: "enemy" },
        help: "One is picked at random each round and telegraphed." },

      // BEHAVIOUR RULES. The condition list and each condition's
      // extra field come from data/behaviours.js, so adding a
      // condition there makes it appear here with no editor
      // changes at all.
      { key: "behaviour", label: "Behaviour rules", type: "list", group: "Behaviour",
        help: "Checked top to bottom; the first match wins, so put the most specific rule first.",
        summarize: (rule) => describeBehaviourRule(rule),
        of: [
          { key: "id", label: "Name this rule", type: "text",
            help: "For your own reference only." },
          { key: "when", label: "When", type: "ref", ref: "behaviourConditions" },
          { key: "value", label: "Amount", type: "number", min: 0, max: 20, step: 0.05, cols: 2,
            help: "Only some conditions use this." },
          { key: "skills", label: "Then it uses", type: "multiref", ref: "skills",
            filter: { key: "side", equals: "enemy" },
            help: "Leave empty to keep its usual attacks." },
          { key: "targeting", label: "Against", type: "ref", ref: "behaviourTargeting" },
          { key: "say", label: "Says once, the first time", type: "text",
            help: "Appears in the combat log. Optional." }
        ]
      },

      { key: "goldChance", label: "Chance of gold", type: "number", min: 0, max: 1, step: 0.05,
        default: 0.2, cols: 2, group: "Drops" },
      { key: "lootTable", label: "Materials it drops", type: "list", group: "Drops", of: [
        { key: "item", label: "Item", type: "ref", ref: "items" },
        { key: "chance", label: "Chance", type: "number", min: 0, max: 1, step: 0.05, default: 0.5, cols: 2 },
        { key: "amountMin", label: "Least", type: "number", min: 1, default: 1, cols: 2 },
        { key: "amountMax", label: "Most", type: "number", min: 1, default: 1, cols: 2 }
      ]}
    ]
  },

  items: {
    id: "items", target: "items",
    label: "Items", singular: "item", icon: "pack",
    // Subcategories keep a long item list navigable.
    groupBy: (entry) => {
      const slots = entry.slots || (entry.slot ? [entry.slot] : []);
      if (slots.indexOf("weapon") !== -1) return "Weapons";
      if (slots.length > 1) return "Oversized armour";
      if (slots.indexOf("accessory") !== -1) return "Accessories";
      if (slots.length === 1) return "Armour";
      if (entry.type === "material") return "Materials & drops";
      if (entry.type === "gift") return "Gifts";
      if (entry.type === "consumable") return "Consumables";
      return "Other";
    },
    fields: [
      { key: "name", label: "Name", type: "text", required: true, group: "Identity" },
      { key: "type", label: "Kind", type: "select", group: "Identity",
        options: ["material", "clothing", "weapon", "gift", "consumable", "accessory"] },
      // MULTI-SELECT: a piece can claim several slots. An
      // oversized coat taking both outer layers is authored by
      // ticking both here.
      { key: "slots", label: "Slots it occupies", type: "multiref", ref: "equipSlots",
        group: "Identity", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] },
        help: "Pick more than one for oversized pieces. It fills every slot chosen." },
      { key: "value", label: "Worth", type: "number", min: 0, default: 5, cols: 2, group: "Identity",
        help: "Also sets how much it lands as a gift." },
      { key: "element", label: "Element", type: "ref", ref: "elements", group: "Identity",
        showIfAny: { key: "type", in: ["weapon"] },
        help: "Every plain attack made with this weapon lands as this element." },

      { key: "strengthBonus", label: "Strength", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },
      { key: "defenseBonus", label: "Defense", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },
      { key: "dexterityBonus", label: "Dexterity", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },
      { key: "accuracyBonus", label: "Accuracy", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },
      { key: "willpowerBonus", label: "Willpower", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },
      { key: "healthBonus", label: "Health", type: "number", min: 0, default: 0, cols: 3,
        group: "Worn bonuses", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] } },

      { key: "heal", label: "Restores health", type: "number", min: 0, default: 0, group: "Use",
        showIfAny: { key: "type", in: ["consumable"] },
        help: "How much HP using it restores." },
      { key: "grantsSkill", label: "Grants an ability while worn", type: "ref", ref: "skills",
        group: "Use", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] },
        filter: { key: "side", equals: "ally" },
        help: "The wearer can use this in combat." },
      { key: "armourSkills", label: "Passive effects while worn", type: "multiref", ref: "armourSkills",
        group: "Use", showIfAny: { key: "type", in: ["clothing", "weapon", "accessory"] },
        help: "A separate pool from skill trees. These stack across everything worn." },
      { key: "setId", label: "Part of a set", type: "text", group: "Use",
        help: "Items sharing a set name grant a bonus when worn together." }
    ]
  },

  skills: {
    id: "skills", target: "skills",
    label: "Abilities", singular: "ability", icon: "sword",
    groupBy: (entry) => entry.side === "enemy" ? "Creature attacks" : "Companion abilities",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, group: "Identity" },
      { key: "description", label: "What it does", type: "longtext", required: true, group: "Identity" },
      { key: "side", label: "Used by", type: "select", options: ["ally", "enemy"], required: true,
        group: "Identity",
        help: "Companion abilities go in skill trees; creature attacks are picked by monsters." },
      { key: "target", label: "Targets", type: "select", required: true, group: "Identity",
        options: ["enemy", "allEnemies", "ally", "allAllies", "self"] },

      // Effects LAYER — a skill can damage, heal from that damage,
      // and debuff, all in one. Order matters: lifesteal reads
      // what the damage entries above it did.
      { key: "effects", label: "Effects, applied in order", type: "list", group: "Effects", of: [
        { key: "kind", label: "Effect", type: "select",
          options: ["damage", "heal", "drain", "burn", "buff", "debuff", "revealIntent"] },
        { key: "scalesFrom", label: "Scales from", type: "select", cols: 2,
          options: ["strength", "defense", "dexterity", "accuracy", "willpower", "health"] },
        { key: "scaling", label: "Multiplier", type: "number", min: 0, max: 5, step: 0.05,
          default: 1, cols: 2, help: "1.1 means 110% of that stat." },
        { key: "stat", label: "Stat affected", type: "select", cols: 2,
          options: ["strength", "defense", "dexterity", "accuracy", "willpower", "sluggish"] },
        { key: "amount", label: "Amount", type: "number", min: 0, default: 2, cols: 2 },
        { key: "duration", label: "Rounds", type: "number", min: 1, default: 2, cols: 2 },
        { key: "fraction", label: "Share taken back", type: "number", min: 0, max: 1, step: 0.05,
          default: 0.3, cols: 2,
          help: "Drain only. The share of damage this skill dealt that comes back to you — 0.4 means 40%." },
        { key: "into", label: "Comes back as", type: "ref", ref: "combatResourcesPlusHealth",
          help: "Drain only. If the wielder can't hold it, this effect does nothing and the rest of the skill still fires." },
        { key: "from", label: "Strips", type: "ref", ref: "combatResourcesPlusHealth",
          help: "Burn only. Taken from the target, if they have it." }
      ]},

      { key: "costs", label: "Resources it consumes", type: "list", group: "Resources", of: [
        { key: "resource", label: "Resource", type: "ref", ref: "combatResources" },
        { key: "amount", label: "Amount", type: "number", min: 1, default: 3, cols: 2 }
      ]},
      { key: "generates", label: "Resources it builds", type: "list", group: "Resources", of: [
        { key: "resource", label: "Resource", type: "ref", ref: "combatResources" },
        { key: "amount", label: "Amount", type: "number", min: 1, default: 2, cols: 2 }
      ]},

      { key: "log", label: "Message when it lands", type: "text", required: true, group: "Text",
        help: "Use {actor} and {target} for names." },
      { key: "telegraph", label: "Warning beforehand", type: "text", group: "Text",
        showIf: { key: "side", equals: "enemy" }, help: "Use {target}." }
    ]
  },

  people: {
    id: "people", target: "npcs",
    label: "People", singular: "person", icon: "person",
    groupBy: (entry) => entry.classId && classes[entry.classId]
      ? classes[entry.classId].name : "No trade",
    fields: [
      { key: "firstName", label: "First name", type: "text", required: true, cols: 2, group: "Identity" },
      { key: "lastName", label: "Last name", type: "text", cols: 2, group: "Identity" },
      { key: "classId", label: "Trade", type: "ref", ref: "classes", group: "Identity",
        help: "Sets their combat role, stats and skill tree." },
      { key: "pronouns", label: "Pronouns", type: "select", default: "they/them", group: "Identity",
        options: ["she/her", "he/him", "they/them", "it/its"],
        help: "Used to generate text about them, not just displayed." },
      { key: "age", label: "Age", type: "number", min: 1, default: 30, cols: 2, group: "Identity" },
      { key: "recruitable", label: "Can join expeditions", type: "bool", default: true, group: "Identity" },

      { key: "face", label: "Face", type: "longtext", group: "Appearance" },
      { key: "build", label: "Build", type: "longtext", group: "Appearance" },
      { key: "presentation", label: "How they present", type: "longtext", group: "Appearance" },

      // Taste is authored by CATEGORY rather than by hunting
      // through every item — see resolveTasteGroups in
      // systems/content.js, which expands these at load.
      { key: "likeGroups", label: "Kinds of thing they like", type: "multiref", ref: "itemGroups",
        group: "Taste", help: "Broad categories. Specific items are drawn from these." },
      { key: "likeCount", label: "How many from those kinds", type: "number", min: 1, default: 3,
        cols: 2, group: "Taste" },
      { key: "trueLikes", label: "Specific things they like", type: "multiref", ref: "items",
        group: "Taste", help: "Optional. Added on top of the categories above." },
      { key: "dislikeGroups", label: "Kinds of thing they dislike", type: "multiref", ref: "itemGroups",
        group: "Taste" },
      { key: "dislikeCount", label: "How many from those kinds", type: "number", min: 1, default: 2,
        cols: 2, group: "Taste",
        help: "Nothing can be both liked and disliked; collisions are re-rolled." },
      { key: "trueDislikes", label: "Specific things they dislike", type: "multiref", ref: "items",
        group: "Taste" },

      // Arrival conditions — what has to be true before this
      // person can turn up at the port at all.
      { key: "arrivalChance", label: "Daily chance of arriving", type: "number", min: 0.01, max: 1,
        step: 0.05, default: 0.25, cols: 2, group: "Arrival",
        help: "Rolled each day once the conditions below are met." },
      { key: "requiresDay", label: "Not before day", type: "number", min: 0, default: 0, cols: 2,
        group: "Arrival" },
      { key: "requiresDistrict", label: "Needs a district founded", type: "select", group: "Arrival",
        options: ["", "artisanRow", "residential", "farmland"] },
      { key: "requiresBuildingId", label: "Needs a building", type: "select", group: "Arrival",
        options: ["", "library", "tailor", "alchemist", "forge", "farm", "quarrySite", "woodlotSite"] },
      { key: "requiresBuildingLevel", label: "At level", type: "number", min: 1, max: 3, default: 1,
        cols: 2, group: "Arrival" },
      { key: "requiresFlag", label: "Needs a story flag", type: "text", group: "Arrival",
        help: "Leave blank for none." },

      { key: "background", label: "What you learn as you know them", type: "list", group: "History", of: [
        { key: "atRegard", label: "Revealed at regard", type: "number", min: 0, max: 100, default: 0, cols: 2,
          help: "0 known immediately. 6 Acquainted, 20 Friendly, 48 Close, 95 Devoted." },
        { key: "text", label: "What you learn", type: "longtext" }
      ]}
    ]
  }

};

// ===========================================================
// RESOURCES
// ===========================================================
// Built from the class definitions so the picker never drifts
// out of step with what classes actually carry. Each says which
// class owns it, which is what lets the editor warn when a skill
// references a resource its wielder can't hold.
// ===========================================================

const combatResources = (() => {
  const out = {};
  Object.keys(classes).forEach((classId) => {
    const r = classes[classId].resource;
    if (!r) return;
    out[r.id] = {
      id: r.id,
      name: r.name,
      description: `Carried by the ${classes[classId].name}. Maximum ${r.max}.`,
      classId: classId
    };
  });
  return out;
})();

// ===========================================================
// ITEM GROUPS
// ===========================================================
// Broad categories used for authoring taste without picking
// through every item individually. Membership is computed, so a
// newly created item joins its group automatically.
// ===========================================================

// Same list with health prepended, for effects that can move
// either a resource or plain health.
const combatResourcesPlusHealth = (() => {
  const out = { health: { id: "health", name: "Health", description: "Everyone has this." } };
  Object.keys(combatResources).forEach((id) => { out[id] = combatResources[id]; });
  return out;
})();

// Slots offered to the item editor, as a pickable registry.
const equipSlots = {
  weapon:     { id: "weapon", name: "Weapon", description: "What they fight with." },
  head:       { id: "head", name: "Head", description: "Hats, hoods, helms." },
  upperOuter: { id: "upperOuter", name: "Upper Outer", description: "Coats and cloaks." },
  upperInner: { id: "upperInner", name: "Upper Inner", description: "Shirts and underlayers." },
  lowerOuter: { id: "lowerOuter", name: "Lower Outer", description: "Trousers, skirts, greaves." },
  lowerInner: { id: "lowerInner", name: "Lower Inner", description: "Leggings and underlayers." },
  feet:       { id: "feet", name: "Feet", description: "Boots and shoes." },
  accessory:  { id: "accessory", name: "Accessory", description: "Charms and trinkets." }
};

const itemGroups = {
  meleeWeapons: { id: "meleeWeapons", name: "Melee weapons", test: (i) => i.slot === "weapon" },
  headwear:     { id: "headwear", name: "Headwear", test: (i) => i.slot === "head" },
  outerwear:    { id: "outerwear", name: "Outerwear", test: (i) => i.slot === "upperOuter" },
  underlayers:  { id: "underlayers", name: "Under-layers", test: (i) => i.slot === "upperInner" },
  legwear:      { id: "legwear", name: "Legwear", test: (i) => i.slot === "lower" },
  footwear:     { id: "footwear", name: "Footwear", test: (i) => i.slot === "shoes" },
  jewellery:    { id: "jewellery", name: "Jewellery & charms", test: (i) => i.slot === "accessory" },
  materials:    { id: "materials", name: "Raw materials", test: (i) => i.type === "material" },
  flowers:      { id: "flowers", name: "Flowers & foraged", test: (i) => i.type === "gift" && i.value <= 10 },
  finery:       { id: "finery", name: "Finery", test: (i) => i.type === "gift" && i.value > 10 },
  remedies:     { id: "remedies", name: "Remedies", test: (i) => i.type === "consumable" }
};
