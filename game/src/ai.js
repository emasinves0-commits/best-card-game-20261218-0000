// Rival brain for REGIFTED! — readable intent, counterable choices.
// Her intent banner is honest: it is computed from her open hand, and
// she plays to match it. Because every card she plays is regifted to
// you, she also prices the inheritance: she hoards her Grand Finale
// when you are healthy, and dumps cursed gifts on you early.

import { KIND_BY_ID } from "./cards.js";

const INTENT_BY_SUIT = { star: "SMASH", bauble: "FORTIFY", tree: "FEAST", ribbon: "TRICK" };

export function readIntent(state) {
  const her = state.her;
  const affordable = her.hand.filter((c) => KIND_BY_ID[c.kind].cost <= her.maxEnergy);
  if (!affordable.length) return "WRAP";
  const counts = {};
  for (const c of affordable) {
    const suit = KIND_BY_ID[c.kind].suit;
    counts[suit] = (counts[suit] || 0) + KIND_BY_ID[c.kind].value + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  return INTENT_BY_SUIT[best];
}

function scoreCard(state, card) {
  const her = state.her, you = state.you;
  const kind = KIND_BY_ID[card.kind];
  let score = kind.value + kind.crowns * 0.4 - kind.cost * 1.6;
  if (kind.cursed) score += 14;                    // dump curses on you
  if (kind.suit === "star") {
    score += you.hp <= kind.value + you.block ? 30 : 4;  // lethal first
    if (kind.id === "grand" && you.hp > 18) score -= 9;  // don't arm you
  }
  if (kind.suit === "bauble") score += her.hp < her.maxHp * 0.5 ? 5 : 0;
  if (kind.suit === "tree") score += her.hp < her.maxHp * 0.6 ? 6 : -3;
  if (kind.suit === "ribbon") score += you.crowns >= 6 ? 4 : 0;
  const intentSuit = { SMASH: "star", FORTIFY: "bauble", FEAST: "tree", TRICK: "ribbon" }[state.intent];
  if (kind.suit === intentSuit) score += 3;        // she keeps her word
  return score;
}

// One AI decision: the uid she plays next, or null to end her turn.
export function chooseCard(state) {
  const her = state.her;
  const playable = her.hand.filter((c) => KIND_BY_ID[c.kind].cost <= her.energy);
  if (!playable.length) return null;
  playable.sort((a, b) => scoreCard(state, b) - scoreCard(state, a));
  const best = playable[0];
  // She stops when only gifts she refuses to give you remain.
  if (scoreCard(state, best) < -6 && state.you.hp > 10) return null;
  return best.uid;
}
