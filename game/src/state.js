// Game state and rules for REGIFTED!
// The one mechanic: every card a duellist plays is wrapped and handed to
// the rival — it shuffles into the rival deck tagged with the giver's
// name. Your strongest blow arms her next turn, so each play is priced:
// strike now, inherit later. Cursed gifts invert the price.

import { buildDeck, KIND_BY_ID, SUITS } from "./cards.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function duellist(name, hp, deck) {
  return {
    name, hp, maxHp: hp, block: 0, energy: 3, maxEnergy: 3,
    crowns: 12, deck, hand: [], giftsIn: [], energyDebt: 0,
    played: 0, giftsGiven: 0, cursesSuffered: 0,
  };
}

export function newGame({ rival, mode, seed }) {
  const rng = mulberry32(seed);
  const you = duellist("You — the Regifter", mode.hp, shuffle(rng, buildDeck("you")));
  const her = duellist(rival.name, Math.round(rival.hp * mode.hp / 30), shuffle(rng, buildDeck("her")));
  you.maxEnergy = mode.energy; her.maxEnergy = mode.energy;
  const state = {
    rng, you, her, rival, mode, turn: 1, phase: "title",
    suitStreak: {}, ledger: [], log: [], lastPlayed: null,
    intent: "SMASH", winner: null, startedAt: Date.now(),
  };
  drawCards(state, you, 5);
  drawCards(state, her, 5);
  startTurn(state, you);
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 7);
}

function ledger(state, who, card, note) {
  const kind = KIND_BY_ID[card.kind];
  state.ledger.unshift({
    turn: state.turn, who, name: kind.name, crowns: kind.crowns, note,
  });
  state.ledger = state.ledger.slice(0, 6);
}

export function drawCards(state, who, n) {
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= 8) return;
    if (!who.deck.length) {
      // The gift pile becomes the deck: everything she was given returns.
      who.deck = shuffle(state.rng, who.giftsIn.splice(0));
      if (!who.deck.length) return;
      log(state, `${who.name.split(" ")[0]} reshuffles ${who.deck.length} received gifts into a deck.`);
    }
    const card = who.deck.pop();
    who.hand.push(card);
    const kind = KIND_BY_ID[card.kind];
    if (kind.cursed) {
      who.cursesSuffered++;
      if (card.kind === "fruitcake") hurt(state, who, 4, true);
      else { who.block = Math.max(0, who.block - 6); hurt(state, who, 2, true); }
      log(state, `${kind.name} springs on ${who.name.split(" ")[0]}!`);
    }
  }
}

export function hurt(state, who, amount, pierce = false) {
  let left = amount;
  if (!pierce && who.block > 0) {
    const absorbed = Math.min(who.block, left);
    who.block -= absorbed; left -= absorbed;
  }
  who.hp = Math.max(0, who.hp - left);
  return left;
}

export function startTurn(state, who) {
  who.block = 0;
  who.energy = Math.max(0, who.maxEnergy - who.energyDebt);
  who.energyDebt = 0;
  state.suitStreak = {};
  // Gifts received since last turn shuffle into the deck, tagged.
  if (who.giftsIn.length) {
    who.deck = shuffle(state.rng, who.deck.concat(who.giftsIn.splice(0)));
  }
  while (who.hand.length < 5) {
    const before = who.hand.length;
    drawCards(state, who, 1);
    if (who.hand.length === before) break;
  }
}

// Play a card from `who`'s hand. Returns an event for the renderer, or
// null if the play is illegal. The played card is then wrapped and
// handed to the rival — the regift that prices every decision.
export function playCard(state, who, uid) {
  const foe = who === state.you ? state.her : state.you;
  const idx = who.hand.findIndex((c) => c.uid === uid);
  if (idx < 0 || state.winner) return null;
  const card = who.hand[idx];
  const kind = KIND_BY_ID[card.kind];
  if (kind.cost > who.energy) return null;
  who.hand.splice(idx, 1);
  who.energy -= kind.cost;
  who.played++;

  // Suit surge: second card of a suit in one turn hits harder.
  const seen = state.suitStreak[kind.suit] || 0;
  state.suitStreak[kind.suit] = seen + 1;
  const surge = seen === 1;
  const bonus = surge ? 3 : 0;

  let dealt = 0;
  if (kind.suit === "star") dealt = hurt(state, foe, kind.value + bonus);
  else if (kind.suit === "bauble") who.block += kind.value + bonus;
  else if (kind.suit === "tree") {
    if (!kind.cursed) {
      who.hp = Math.min(who.maxHp, who.hp + kind.value + bonus);
      drawCards(state, who, kind.id === "feast" ? 2 : 1);
    }
  } else if (kind.suit === "ribbon") {
    if (!kind.cursed) {
      const stolen = Math.min(foe.crowns, kind.crowns);
      foe.crowns -= stolen; who.crowns += stolen;
      foe.energyDebt += kind.id === "receipt" ? 2 : 1;
      if (kind.id === "swap" && foe.hand.length) {
        const lost = foe.hand.splice(Math.floor(state.rng() * foe.hand.length), 1)[0];
        foe.giftsIn.push(lost);
      }
    }
  }

  // THE REGIFT: the card is wrapped and handed to the rival.
  card.giftedBy = who === state.you ? "you" : "her";
  foe.giftsIn.push(card);
  who.giftsGiven++;
  ledger(state, who === state.you ? "YOU → HER" : "HER → YOU", card,
    kind.cursed ? "cursed gift!" : surge ? "SURGE +" + bonus : SUITS[kind.suit].verb);
  log(state, `${who.name.split(" ")[0]} plays ${kind.name}${surge ? " (SURGE)" : ""} — wrapped for ${foe.name.split(" ")[0]}.`);
  state.lastPlayed = { card, by: who === state.you ? "you" : "her", dealt, surge };
  checkWinner(state);
  return state.lastPlayed;
}

export function checkWinner(state) {
  if (state.her.hp <= 0) state.winner = "you";
  else if (state.you.hp <= 0) state.winner = "her";
  if (state.winner) state.phase = "over";
  return state.winner;
}

export function rating(state) {
  const hp = state.you.hp;
  if (state.winner !== "you") return "—";
  return hp >= state.you.maxHp * 0.66 ? "S — FLAWLESS GIVING"
    : hp >= state.you.maxHp * 0.4 ? "A — GENEROUS WINNER"
    : hp >= state.you.maxHp * 0.2 ? "B — LOUD BUT LOVED"
    : "C — WRAPPED BY A THREAD";
}
