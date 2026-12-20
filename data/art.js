// ===========================================================
// ART — ASCII panels for places
// ===========================================================
// Plain ASCII only. Never box-drawing characters: iOS's
// monospace font lacks them and borrows a proportional glyph,
// which is what made the first dungeon map come out crooked.
//
// A panel is composited: a BASE (equal-width rows) with SPRITES
// placed at (x, y); spaces in a sprite are transparent. Every row
// is padded to ART_W by code, so nothing can misalign.
//
// Art depicts buildings, objects and ground. Never people. The
// words do the people.
//
// The Landing is the one that grows: each building that exists
// gets its sprite put on the field, in a fixed slot, so the camp
// visibly fills in as the game goes on.
// ===========================================================

const ART_W = 46;

// COLOUR. Two layers, neither authored by hand:
//   1. per SPRITE — artPlace tags every cell it writes with the
//      sprite's palette class (SPRITE_TINT), so a forge is iron
//      and a tent is canvas without anyone marking characters.
//   2. per GLYPH — GLYPH_TINT colours by character wherever no
//      sprite tint applies: ~ is water, ^ is leaf, ( ) is smoke.
// Row classes from the caller still win for whole rows (ground,
// shore). The grid keeps a parallel `tint` array of class names.
const SPRITE_TINT = {
  tent: "t-canvas", firepit: "t-ember", forge: "t-iron", stall: "t-awning", library: "t-wood",
  tavern: "t-wood", housing: "t-canvas", farm: "t-crop", well: "t-stone", kiln: "t-stone",
  tailor: "t-cloth", weaver: "t-cloth", alchemy: "t-glass", cottage: "t-wood", crates: "t-wood", pit: "t-stone"
};
const GLYPH_TINT = { "~": "t-water", "^": "t-leaf", "(": "t-smoke", ")": "t-smoke", ",": "t-crop", "#": "t-iron", "$": "t-gold", "o": "t-ember", "O": "t-ember" };

function artBase(lines) {
  const rows = lines.map((l) => {
    if (l.length > ART_W) throw new Error("art row too wide: " + l);
    return l.padEnd(ART_W);
  });
  rows.tint = rows.map(() => new Array(ART_W).fill(null));
  return rows;
}
function artPlace(grid, sprite, x, y, tintClass) {
  const g = grid.map((r) => r.split(""));
  const t = (grid.tint || grid.map(() => new Array(ART_W).fill(null))).map((r) => r.slice());
  const spriteKey = Object.keys(SPRITES).find((k) => SPRITES[k] === sprite);
  const cls = tintClass || (spriteKey && SPRITE_TINT[spriteKey]) || null;
  sprite.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const ch = row[dx];
      if (ch !== " " && g[y + dy] && x + dx < ART_W) { g[y + dy][x + dx] = ch; t[y + dy][x + dx] = cls; }
    }
  });
  const out = g.map((r) => r.join(""));
  out.tint = t;
  return out;
}
// Rows → HTML. Whole-row classes first; otherwise runs of cells
// sharing a tint (sprite, else glyph) become one span each.
function artHtml(rows, rowClass) {
  const esc1 = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const tint = rows.tint || rows.map(() => []);
  return rows.map((l, i) => {
    const rc = rowClass && rowClass[i];
    if (rc) return `<span class="${rc}">${esc1(l)}</span>`;
    let html = "", run = "", runCls = undefined;
    const flush = () => { if (run) html += runCls ? `<span class="${runCls}">${esc1(run)}</span>` : esc1(run); run = ""; };
    for (let x = 0; x < l.length; x++) {
      const ch = l[x];
      const cls = ch === " " ? null : (tint[i] && tint[i][x]) || GLYPH_TINT[ch] || null;
      if (cls !== runCls) { flush(); runCls = cls; }
      run += ch;
    }
    flush();
    return html;
  }).join("\n");
}

// Each sprite is 11 wide × up to 8 tall and has one tell you can
// read at a glance.
const SPRITES = {
  tent:    ["    |>     ", "    |      ", "   /^\\     ", "  / | \\    ", " /  |  \\   ", "/___|___\\  ", "|  / \\  |  ", "|_/___\\_|  "],
  firepit: ["           ", "           ", "           ", "           ", "           ", "   ) (     ", "  (   )    ", " .oOOOo.   "],
  forge:   ["   ( )     ", "  (   )    ", "   |#|     ", " __|#|__   ", "|  |#|  |  ", "|  ___  |  ", "| |===| |  ", "|_|_T_|_|  "],
  stall:   ["           ", "           ", " _________ ", "/#=#=#=#=#\\", "|  _   _  |", "| [$] [o] |", "| [=] [=] |", "|_|_|_|_|_|"],
  library: ["           ", " _________ ", "|  BOOKS  |", "|---------|", "| ||| ||| |", "| ||| ||| |", "|  _____  |", "|_|_____|_|"],
  tavern:  ["           ", "  _______  ", " /       \\ ", "/_________\\", "|  D| []  |", "| ~~| []  |", "|   | ___ |", "|___|_|_|_|"],
  housing: ["           ", "           ", "           ", "  ' _  _ ' ", " _/_\\/_\\_ ", "|_|  ||  |_", "|[]| []| []", "|__|_|_|__|"],
  farm:    ["           ", "           ", "           ", "           ", "           ", "+-+-+-+-+-+", "|,,,,,,,,,|", "|,,,,,,,,,|"],
  well:    ["           ", "           ", "           ", "   _____   ", "  /_____\\  ", "  |     |  ", "  | ~~~ |  ", "  |_____|  "],
  kiln:    ["           ", "    ( )    ", "   _|_|_   ", "  /     \\  ", " |  ___  | ", " | (   ) | ", " | |___| | ", " |_______| "],
  tailor:  ["           ", " _________ ", "| ><  ><  |", "|---------|", "|  _   _  |", "| |o| |o| |", "|  ~~~~~  |", "|_________|"],
  weaver:  ["           ", "           ", " _________ ", "|#########|", "| | | | | |", "| | | | | |", "|_|_|_|_|_|", "|_________|"],
  alchemy: ["           ", "    _      ", "   | |     ", "  _| |_    ", " | o o |   ", " |o ~ o|   ", " |_____|   ", "  |___|    "],
  cottage: ["           ", "           ", "   ___     ", "  /   \\__  ", " /       \\ ", "|  []  _  |", "|     | | |", "|_____|_|_|"],
  crates:  ["           ", "           ", "           ", "           ", "   ____    ", "  |____|   ", " |____||   ", " |____||   "],
  pit:     ["           ", "           ", "           ", "           ", "           ", "  ______   ", " /______\\  ", "|________| "],
};

// Fence along the treeline, built when the palisade exists.
const PALISADE_ROW = "|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^|^";

// Four building slots across a 46-wide field.
const SLOT_X = [1, 12, 23, 34];

// ---------- the Landing ----------
// Treeline (or palisade), eight rows of field, ground, shore.
const LANDING_BASE = artBase([
  " ^^  ^^^ ^^  ^^^^  ^^ ^^^  ^^^^ ^^  ^^^ ^^ ^^ ",
  "", "", "", "", "", "", "", "",
  " . , . ' . , . ' . , . ' . , . ' . , . ' . ,  ",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
]);

function artCopy(grid) { const g = grid.slice(); g.tint = (grid.tint || grid.map(() => new Array(ART_W).fill(null))).map((r) => r.slice()); return g; }

function landingArt(state) {
  let g = artCopy(LANDING_BASE);
  const lvl = (id) => getBuildingLevel(state, id);
  if (lvl("palisade") >= 1) g[0] = PALISADE_ROW.padEnd(ART_W);
  // Slot 0: the command tent. Slot 1: the fire pit, then the forge.
  // Slot 2: crates, then the trading post. Slot 3: open ground,
  // then the well. Housing and the rest live in their districts.
  g = artPlace(g, SPRITES.tent, SLOT_X[0], 1);
  g = artPlace(g, lvl("forge") >= 1 ? SPRITES.forge : SPRITES.firepit, SLOT_X[1], 1);
  g = artPlace(g, lvl("tradingPost") >= 1 ? SPRITES.stall : SPRITES.crates, SLOT_X[2], 1);
  if (lvl("waterSupply") >= 1) g = artPlace(g, SPRITES.well, SLOT_X[3], 1);
  return artHtml(g, { 0: lvl("palisade") >= 1 ? "art-wood" : "art-tree", 9: "art-ground", 10: "art-water" });
}

// ---------- districts ----------
const ROW_BASE = artBase(["", "", "", "", "", "", "", "", "", " ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' ' '  "]);

function artisanRowArt(state) {
  let g = artCopy(ROW_BASE);
  const lvl = (id) => getBuildingLevel(state, id);
  const order = [["library", "library"], ["tailor", "tailor"], ["weaversHut", "weaver"], ["kiln", "kiln"], ["alchemist", "alchemy"]];
  let slot = 0;
  order.forEach(([bid, spr]) => { if (lvl(bid) >= 1 && slot < 4) { g = artPlace(g, SPRITES[spr], SLOT_X[slot], 1); slot++; } });
  if (slot === 0) g = artPlace(g, SPRITES.pit, SLOT_X[1], 1); // staked-out ground, nothing up yet
  return artHtml(g, { 9: "art-ground" });
}
function residencesArt(state) {
  let g = artCopy(ROW_BASE);
  const n = Math.min(3, Math.max(1, getBuildingLevel(state, "housing")));
  for (let i = 0; i < n; i++) g = artPlace(g, SPRITES.housing, SLOT_X[i], 1);
  g = artPlace(g, SPRITES.tavern, SLOT_X[3], 1);
  return artHtml(g, { 9: "art-ground" });
}
function farmlandArt(state) {
  let g = artBase(["", "", "", "", "", "", "", "", "", " . , . ' . , . ' . , . ' . , . ' . , . ' . ,  "]);
  const n = Math.min(4, Math.max(1, getBuildingLevel(state, "farm") + 1));
  for (let i = 0; i < n; i++) g = artPlace(g, SPRITES.farm, SLOT_X[i], 1);
  if (getBuildingLevel(state, "farm") >= 2) g = artPlace(g, SPRITES.cottage, SLOT_X[3], 1);
  return artHtml(g, { 9: "art-ground" });
}

// ---------- buildings and sites (interiors / close-ups) ----------
const CLOSEUPS = {
  forge: artBase([
    "        ( )     ( )                           ",
    "       (   )   (   )                          ",
    "        |#|     |#|                           ",
    "   _____|#|_____|#|_____        ___           ",
    "  |     |#|     |#|     |      |===|  /       ",
    "  |   _________________ |      | T | /  ===   ",
    "  |  |    o o o o      ||      |_|_|/  (   )  ",
    "  |__|_________________||     ________  \\_/   ",
  ]),
  firepit: artBase([
    "                                              ",
    "                 )   (                        ",
    "                (     )                       ",
    "              . o O O o .        ___          ",
    "             (  o  O  o  )      |===|         ",
    "            ..'''''''''''..     | T |         ",
    "           ( stone   stone )    |_|_|         ",
    "            ''''''''''''''''                  ",
  ]),
  library: artBase([
    " |====| |====| |====| |====| |====| |====|    ",
    " |====| |====| |====| |====| |====| |====|    ",
    " |____| |____| |____| |____| |____| |____|    ",
    "            ________________                  ",
    "           |     a desk     |                 ",
    "           |________________|                 ",
  ]),
  tavern: artBase([
    "                                              ",
    "                  )  (   )                    ",
    "                 (  )  (                      ",
    "              ______|_|______                 ",
    "             (______________)                 ",
    "          . o O O o O O o O o .               ",
    "         ( o  stones  stones  o )             ",
    "          '''''''''''''''''''''''             ",
  ]),
  townHall: artBase([
    "                 |>                           ",
    "                 |                            ",
    "                /^\\                           ",
    "               / | \\                          ",
    "              /  |  \\                         ",
    "        _____/___|___\\_____                   ",
    "       /      |     |      \\                  ",
    "      /_______|_____|_______\\                 ",
  ]),
  port: artBase([
    "                                   |          ",
    "                                  /|          ",
    "        ___________              /_|_         ",
    " ______|___________|___________ |____|        ",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
    " ~   ~    ~    ~   ~    ~    ~   ~    ~    ~  ",
  ]),
  secretaryCottage: artBase([
    "                                              ",
    "      ___        ___        ___               ",
    "     /   \\      /   \\      /   \\              ",
    "    /     \\    /     \\    /     \\             ",
    "   |  []   |  |  []   |  |  []   |            ",
    "   |_______|  |_______|  |_______|            ",
    " . , . ' . , . ' . , . ' . , . ' . , . ' . ,  ",
  ]),
  quarry: artBase([
    "                 ______                       ",
    "        ________/      \\_____                 ",
    "       /   ___              \\___              ",
    "      /   /   \\    ____         \\             ",
    "   __/   /     \\__/    \\__   /\\  \\            ",
    "  /     |                 \\_/  \\  \\           ",
    " |   T  |     [stone]  [stone]  |  |          ",
    " |______|_______________________|__|          ",
  ]),
  woodlot: artBase([
    "    ^^^      ^^^^      ^^^     ^^^^    ^^^    ",
    "   ^^^^^    ^^^^^^    ^^^^^   ^^^^^^  ^^^^^   ",
    "    |||      ||||      |||     ||||    |||    ",
    "    |||      ||||      |||     ||||    |||    ",
    "                 _                            ",
    "       [log]    | |  [log]   [log]            ",
    "   ____________/   \\__________________        ",
    " . , . ' . , . ' . , . ' . , . ' . , . ' . ,  ",
  ]),
  ruinGate: artBase([
    "        ^^^   _____________    ^^^            ",
    "       ^^^^  /             \\  ^^^^            ",
    "        ||  /  ___________  \\  ||             ",
    "        || |  |           |  | ||             ",
    "        || |  |     .     |  | ||             ",
    "       _||_|  |    . .    |  |_||_            ",
    "      /    |  |   .   .   |  |    \\           ",
    "  ___/_____|__|___________|__|_____\\___       ",
  ]),
};

// Generated buildings: a close-up built from the same sprite,
// scaled up by placing it twice as wide (two sprites side by
// side reads as "a bigger version of the thing on the field").
function spriteCloseup(key, extraRows) {
  const spr = SPRITES[key];
  if (!spr) return null;
  let g = artBase(["", "", "", "", "", "", "", "", " . , . ' . , . ' . , . ' . , . ' . , . ' . ,  "]);
  g = artPlace(g, spr, 17, 0);
  (extraRows || []).forEach(([s, x]) => { g = artPlace(g, SPRITES[s], x, 0); });
  return artHtml(g, { 8: "art-ground" });
}

// FUNCTION: getLocationArt
// HTML for the location's panel, or null for places with none.
function getLocationArt(state, locationId) {
  switch (locationId) {
    case "townHub": return landingArt(state);
    case "artisanRow": return artisanRowArt(state);
    case "residences": return residencesArt(state);
    case "farmland": return farmlandArt(state);
    case "forge": return artHtml(getBuildingLevel(state, "forge") >= 1 ? CLOSEUPS.forge : CLOSEUPS.firepit);
    case "library": case "libShelves": case "libDesk": return artHtml(CLOSEUPS.library);
    case "townHall": case "tentMap": case "tentLedger": case "tentTally": return artHtml(CLOSEUPS.townHall);
    case "port": return artHtml(CLOSEUPS.port, { 4: "art-water", 5: "art-water" });
    case "secretaryCottage": return artHtml(CLOSEUPS.secretaryCottage, { 6: "art-ground" });
    case "quarry": return artHtml(CLOSEUPS.quarry);
    case "woodlot": return artHtml(CLOSEUPS.woodlot, { 0: "art-tree", 1: "art-tree", 7: "art-ground" });
    case "ruinGate": return artHtml(CLOSEUPS.ruinGate, { 0: "art-tree", 1: "art-tree" });
    case "tavern": return artHtml(CLOSEUPS.tavern);
    case "tradingPost": return spriteCloseup(getBuildingLevel(state, "tradingPost") >= 1 ? "stall" : "crates", [["crates", 30]]);
    case "waterSupply": return spriteCloseup("well");
    case "housing": return spriteCloseup("housing", [["housing", 5], ["housing", 29]]);
    case "tailor": return spriteCloseup("tailor");
    case "weaversHut": return spriteCloseup("weaver");
    case "kiln": return spriteCloseup("kiln");
    case "alchemist": return spriteCloseup("alchemy");
    case "farm": return spriteCloseup("farm", [["farm", 5], ["farm", 29], ["cottage", 35]]);
    default: return null;
  }
}

// Ground colour follows the season. Set on the shell so the CSS
// variable cascades to every art panel.
function artSeasonClass(state) {
  const s = typeof getSeason === "function" ? getSeason(state) : "Thaw";
  return { "Thaw": "season-thaw", "High Sun": "season-highsun", "Turning": "season-turning", "Long Dark": "season-longdark" }[s] || "season-thaw";
}
