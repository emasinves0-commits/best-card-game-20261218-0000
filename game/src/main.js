// REGIFTED! — entry point: screens, input, turn flow, screenshot states.
// Every card you play is wrapped and handed to your rival.

import { RIVALS, MODES, KIND_BY_ID } from "./cards.js";
import { newGame, playCard, startTurn, checkWinner, log } from "./state.js";
import { readIntent, chooseCard } from "./ai.js";
import { renderTable, renderTitle, renderOver } from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const ui = { rivalIndex: 0, mode: MODES[0], busy: false, banner: "" };
let state = null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function freshState(seed) {
  state = newGame({ rival: RIVALS[ui.rivalIndex], mode: ui.mode, seed });
  state.intent = readIntent(state);
  ui.banner = "";
  ui.busy = false;
  return state;
}

function showTitle() {
  document.querySelectorAll(".over-overlay").forEach((el) => el.remove());
  state = null;
  renderTitle(ui);
  document.querySelectorAll("[data-mode]").forEach((btn) =>
    btn.addEventListener("click", () => {
      ui.mode = MODES.find((m) => m.id === btn.dataset.mode);
      sfx.deal(); showTitle();
    }));
  document.querySelectorAll("[data-rival]").forEach((btn) =>
    btn.addEventListener("click", () => {
      ui.rivalIndex = Number(btn.dataset.rival);
      sfx.deal(); showTitle();
    }));
  document.querySelector("#start-btn").addEventListener("click", () => {
    freshState((Math.random() * 1e9) | 0);
    state.phase = "play";
    sfx.gift();
    showTable();
  });
}

function showTable() {
  renderTable(state, ui);
  document.querySelectorAll(".player-hand .card").forEach((el) =>
    el.addEventListener("click", () => playerPlays(Number(el.dataset.uid))));
  const end = document.querySelector("#end-turn");
  if (end) end.addEventListener("click", endPlayerTurn);
}

function describe(event, byYou) {
  const kind = KIND_BY_ID[event.card.kind];
  const who = byYou ? "You play" : `${state.rival.name.split(" ")[0]} plays`;
  const gift = byYou ? "🎁 wrapped for her deck" : "🎁 wrapped for YOUR deck";
  return `${who} <b>${kind.name}</b>${event.surge ? " — SURGE +3!" : ""}` +
    `${event.dealt ? ` · ${event.dealt} damage lands` : ""} · ${gift}`;
}

async function playerPlays(uid) {
  if (!state || ui.busy || state.winner) return;
  const event = playCard(state, state.you, uid);
  if (!event) return;
  ui.banner = describe(event, true);
  const kind = KIND_BY_ID[event.card.kind];
  if (kind.cursed) sfx.curse();
  else if (kind.suit === "star") sfx.hit();
  else if (kind.suit === "bauble") sfx.block();
  else if (kind.suit === "tree") sfx.heal();
  else sfx.play();
  showTable();
  if (state.winner) return finish();
}

async function endPlayerTurn() {
  if (!state || ui.busy || state.winner) return;
  ui.busy = true;
  state.intent = readIntent(state);
  startTurn(state, state.her);
  ui.banner = `${state.rival.name} unwraps your gifts… intent: <b>${state.intent}</b>`;
  sfx.gift();
  showTable();
  await wait(650);
  for (let guard = 0; guard < 10; guard++) {
    const uid = chooseCard(state);
    if (uid === null || state.winner) break;
    const event = playCard(state, state.her, uid);
    if (!event) break;
    ui.banner = describe(event, false);
    const kind = KIND_BY_ID[event.card.kind];
    if (kind.cursed) sfx.curse();
    else if (kind.suit === "star") sfx.hit();
    else sfx.play();
    showTable();
    await wait(720);
  }
  if (state.winner) return finish();
  state.turn++;
  startTurn(state, state.you);
  state.intent = readIntent(state);
  ui.busy = false;
  ui.banner = `Turn ${state.turn}. Her intent: <b>${state.intent}</b> — counter it, and price every gift.`;
  sfx.deal();
  showTable();
}

function finish() {
  checkWinner(state);
  ui.busy = true;
  if (state.winner === "you") sfx.win(); else sfx.lose();
  renderOver(state, ui);
  document.querySelector("#again-btn").addEventListener("click", () => {
    document.querySelectorAll(".over-overlay").forEach((el) => el.remove());
    freshState((Math.random() * 1e9) | 0);
    state.phase = "play";
    showTable();
  });
  document.querySelector("#title-btn").addEventListener("click", showTitle);
}

document.addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") { toggleMute(); return; }
  if (e.key === "Escape") { showTitle(); return; }
  if (!state || ui.busy) return;
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); endPlayerTurn(); }
  const n = Number(e.key);
  if (n >= 1 && n <= 8 && state.you.hand[n - 1]) playerPlays(state.you.hand[n - 1].uid);
});

// Deterministic screenshot states (?shot=title|table|win|loss): real
// renders of this game's own code at a seeded mid-game position.
function shotState(kind) {
  freshState(20261218);
  state.phase = "play";
  if (kind === "title") { showTitle(); return; }
  // Play a few real turns through the rules so the table is mid-duel:
  // ledger rows, a gift queue, surge meter and tagged gifts all show.
  const playFirst = (who, suit) => {
    const card = who.hand.find((c) => KIND_BY_ID[c.kind].suit === suit && KIND_BY_ID[c.kind].cost <= who.energy)
      || who.hand.find((c) => KIND_BY_ID[c.kind].cost <= who.energy);
    if (card) playCard(state, who, card.uid);
  };
  playFirst(state.you, "star"); playFirst(state.you, "star"); playFirst(state.you, "ribbon");
  startTurn(state, state.her);
  state.intent = readIntent(state);
  playFirst(state.her, "star"); playFirst(state.her, "bauble");
  state.turn = 3;
  startTurn(state, state.you);
  state.intent = readIntent(state);
  playFirst(state.you, "tree");
  ui.banner = "Turn 3 · her intent is <b>" + state.intent + "</b> — every card you play becomes hers. Price every gift.";
  if (kind === "win") { state.her.hp = 0; state.winner = "you"; state.phase = "over"; renderOver(state, ui); return; }
  if (kind === "loss") { state.you.hp = 0; state.winner = "her"; state.phase = "over"; renderOver(state, ui); return; }
  showTable();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) shotState(shot);
else showTitle();
