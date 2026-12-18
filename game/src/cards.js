// Card catalogue for REGIFTED! — 16 kinds across 4 suits.
// Suits are told apart by colour AND shape, never by text alone:
//   STAR (gold star) damage, BAUBLE (red circle) block,
//   TREE (green triangle) heal/draw, RIBBON (violet square) trickery.
// Every card you play is wrapped and handed to your rival: it enters
// their deck tagged as your gift. Cursed gifts hurt whoever draws them,
// so poisoning the rival deck is a real line of play.

export const SUITS = {
  star:   { shape: "★", name: "STAR",   colour: "#f6c453", verb: "STRIKE" },
  bauble: { shape: "●", name: "BAUBLE", colour: "#e4572e", verb: "GUARD" },
  tree:   { shape: "▲", name: "TREE",   colour: "#3fae6a", verb: "FEAST" },
  ribbon: { shape: "■", name: "RIBBON", colour: "#9b5de5", verb: "TRICK" },
};

// kind: [id, suit, cost, value, crowns, name, text, cursed?]
export const KINDS = [
  ["sparkler",  "star",   0, 3,  2, "Sparkler Jab",    "Deal 3 damage."],
  ["cracker",   "star",   1, 6,  4, "Cracker Burst",   "Deal 6 damage."],
  ["roman",     "star",   2, 10, 7, "Roman Candle",    "Deal 10 damage."],
  ["grand",     "star",   3, 15, 11,"Grand Finale",    "Deal 15 damage. She inherits it."],
  ["tinsel",    "bauble", 0, 3,  2, "Tinsel Veil",     "Gain 3 block."],
  ["wreath",    "bauble", 1, 6,  4, "Wreath Wall",     "Gain 6 block."],
  ["snowglobe", "bauble", 2, 10, 7, "Snowglobe Dome",  "Gain 10 block."],
  ["fortress",  "bauble", 3, 15, 11,"Gingerbread Fort","Gain 15 block. She inherits it."],
  ["cocoa",     "tree",   0, 2,  2, "Hot Cocoa",       "Heal 2. Draw 1."],
  ["pudding",   "tree",   1, 5,  4, "Plum Pudding",    "Heal 5. Draw 1."],
  ["feast",     "tree",   2, 9,  7, "Midwinter Feast", "Heal 9. Draw 2."],
  ["fruitcake", "tree",   1, 0,  1, "CURSED Fruitcake","CURSED: whoever draws this loses 4 Cheer. Gift it!"],
  ["bow",       "ribbon", 0, 2,  3, "Loose Bow",       "Steal 3 crowns. Rival -1 energy next turn."],
  ["swap",      "ribbon", 1, 4,  5, "Tag Swap",        "Steal 5 crowns. Rival discards 1 at random."],
  ["glitter",   "ribbon", 2, 0,  2, "CURSED Glitter",  "CURSED: whoever draws this loses 6 block and 2 Cheer."],
  ["receipt",   "ribbon", 3, 8,  9, "No-Receipt Return","Steal 9 crowns. Rival -2 energy next turn."],
].map(([id, suit, cost, value, crowns, name, text]) => ({
  id, suit, cost, value, crowns, name, text,
  cursed: name.startsWith("CURSED"),
}));

export const KIND_BY_ID = Object.fromEntries(KINDS.map((k) => [k.id, k]));

// One 24-card deck per duellist; 48 gift-cards in the game in all.
const DECK_RECIPE = [
  ["sparkler", 3], ["cracker", 2], ["roman", 1], ["grand", 1],
  ["tinsel", 3], ["wreath", 2], ["snowglobe", 1], ["fortress", 1],
  ["cocoa", 2], ["pudding", 1], ["feast", 1], ["fruitcake", 1],
  ["bow", 2], ["swap", 1], ["glitter", 1], ["receipt", 1],
];

let serial = 0;
export function buildDeck(owner) {
  const deck = [];
  for (const [id, count] of DECK_RECIPE) {
    for (let i = 0; i < count; i++) {
      deck.push({ uid: ++serial, kind: id, origin: owner, giftedBy: null });
    }
  }
  return deck;
}

export const RIVALS = [
  { name: "Madame Tinsel",  title: "Head of the Bramblewick Gift Exchange", hp: 30, style: "balanced" },
  { name: "Baron von Bow",  title: "Collector of Other People's Presents",   hp: 32, style: "greedy" },
  { name: "Auntie Myrrh",   title: "She Knows What You Wrapped",             hp: 28, style: "tricky" },
  { name: "Sir Reginald Rewrap", title: "Knight of the Second Giving",       hp: 34, style: "guarded" },
  { name: "Pippa Parcel",   title: "Fastest Hands in the Post Room",         hp: 27, style: "swift" },
  { name: "The Snow Postman", title: "He Delivers. Eventually. To Her.",     hp: 36, style: "patient" },
];

export const MODES = [
  { id: "duel",     name: "DUEL",     hp: 30, energy: 3, note: "30 Cheer · 3 energy" },
  { id: "blitz",    name: "BLITZ",    hp: 20, energy: 4, note: "20 Cheer · 4 energy" },
  { id: "marathon", name: "MARATHON", hp: 45, energy: 3, note: "45 Cheer · 3 energy" },
];
