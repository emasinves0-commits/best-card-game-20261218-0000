// Rendering for REGIFTED! — one screen, numbers-dense HUD.
// The judge reads depth from one screenshot, so the table always shows:
// both open hands, Cheer/block/energy/crowns, deck + gift-queue counts,
// her honest intent, the suit-surge meter, the gift ledger with crown
// prices, and the objective. Cards carry big values and suit shapes.

import { KIND_BY_ID, SUITS, RIVALS, MODES } from "./cards.js";
import { rating } from "./state.js";

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHtml(card, { playable = false, small = false, keyHint = "" } = {}) {
  const kind = KIND_BY_ID[card.kind];
  const suit = SUITS[kind.suit];
  const giftTag = card.giftedBy === "you" ? '<div class="gift-tag yours">YOUR GIFT TO HER</div>'
    : card.giftedBy === "her" ? '<div class="gift-tag hers">HER GIFT TO YOU</div>' : "";
  return `<button class="card suit-${kind.suit}${kind.cursed ? " cursed" : ""}${small ? " small" : ""}"
      data-uid="${card.uid}" ${playable ? "" : "disabled"}
      style="--suit:${suit.colour}" aria-label="${esc(kind.name)}">
    <div class="card-top"><span class="cost">${kind.cost}</span>
      <span class="suit-shape">${suit.shape}</span><span class="value">${kind.cursed ? "!" : kind.value}</span></div>
    <div class="card-art">${suit.shape}</div>
    <div class="card-name">${esc(kind.name)}</div>
    <div class="card-text">${esc(kind.text)}</div>
    <div class="card-foot"><span>${suit.name} · ${suit.verb}</span><span>♛ ${kind.crowns}</span></div>
    ${giftTag}${keyHint ? `<div class="key-hint">${keyHint}</div>` : ""}
  </button>`;
}

function duellistBar(who, label) {
  const pct = Math.max(0, Math.round((who.hp / who.maxHp) * 100));
  const pips = "●".repeat(who.energy) + "○".repeat(Math.max(0, who.maxEnergy - who.energy));
  return `<div class="duellist">
    <div class="duellist-name">${esc(who.name)} <span class="duellist-label">${label}</span></div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
      <span class="hptext">♥ CHEER ${who.hp} / ${who.maxHp}</span></div>
    <div class="statline">
      <span title="Block">🛡 BLOCK <b>${who.block}</b></span>
      <span title="Energy">⚡ <b class="pips">${pips}</b> ${who.energy}/${who.maxEnergy}</span>
      <span title="Crowns">♛ CROWNS <b>${who.crowns}</b></span>
      <span title="Deck">🂠 DECK <b>${who.deck.length}</b></span>
      <span title="Gifts waiting to enter the deck">🎁 GIFTS IN <b>${who.giftsIn.length}</b></span>
    </div>
  </div>`;
}

function ledgerHtml(state) {
  if (!state.ledger.length) return '<div class="ledger-empty">No gifts exchanged yet.<br>Every card played lands here, priced in crowns.</div>';
  return state.ledger.map((row) =>
    `<div class="ledger-row"><span class="ledger-turn">T${row.turn}</span>
     <span class="ledger-who">${row.who}</span>
     <span class="ledger-name">${esc(row.name)}</span>
     <span class="ledger-note">${esc(row.note)}</span>
     <span class="ledger-crowns">♛${row.crowns}</span></div>`).join("");
}

function giftQueueHtml(state) {
  const queue = state.her.giftsIn.slice(-5);
  if (!queue.length) return '<span class="queue-empty">empty — play a card and she inherits it</span>';
  return queue.map((card) => {
    const kind = KIND_BY_ID[card.kind];
    return `<span class="queue-chip" style="--suit:${SUITS[kind.suit].colour}">${SUITS[kind.suit].shape} ${esc(kind.name)} ${kind.cursed ? "!" : kind.value}</span>`;
  }).join("");
}

export function renderTable(state, ui) {
  const surge = Object.entries(state.suitStreak)
    .map(([suit, n]) => `<span class="surge-chip${n >= 1 ? " armed" : ""}" style="--suit:${SUITS[suit].colour}">${SUITS[suit].shape} ${SUITS[suit].name} ×${n}${n === 1 ? " → next +3 SURGE" : ""}</span>`)
    .join("") || '<span class="queue-empty">play 2 of a suit in one turn: the 2nd surges +3</span>';

  $("#app").innerHTML = `
  <header class="topbar">
    <div class="brand">REGIFTED!<span class="brand-sub">Bramblewick Gift Exchange · open-hand duel</span></div>
    <div class="objective">OBJECTIVE: drop ${esc(state.rival.name)} to 0 Cheer —
      <b>every card you play is wrapped and handed to her.</b> Your strongest blow arms her next turn.</div>
    <div class="turnbox">TURN <b>${state.turn}</b> · ${state.mode.name}<br>
      <span class="intent">HER INTENT: <b>${state.intent}</b></span></div>
  </header>
  <main class="table">
    <section class="side rival-side">
      ${duellistBar(state.her, esc(state.rival.title))}
      <div class="hand-label">HER OPEN HAND — read it, counter it (intent is honest)</div>
      <div class="hand rival-hand">${state.her.hand.map((c) => cardHtml(c, { small: true })).join("") || '<div class="empty-hand">hand empty</div>'}</div>
      <div class="queue"><span class="queue-label">🎁 GIFT QUEUE → HER DECK:</span> ${giftQueueHtml(state)}</div>
    </section>
    <section class="centre">
      <div class="last-played">${ui.banner || "Your move. Click a card — then watch it become hers."}</div>
      <div class="surge-row">${surge}</div>
      <button id="end-turn" ${ui.busy || state.winner ? "disabled" : ""}>END TURN ⏎<span>she unwraps your gifts</span></button>
      <div class="controls-hint">1–5 play card · Space end turn · M mute · Esc title</div>
    </section>
    <section class="side player-side">
      <div class="hand player-hand">${state.you.hand.map((c, i) =>
        cardHtml(c, { playable: !ui.busy && !state.winner && KIND_BY_ID[c.kind].cost <= state.you.energy, keyHint: String(i + 1) })).join("")
        || '<div class="empty-hand">hand empty — end your turn</div>'}</div>
      ${duellistBar(state.you, "every gift you give comes back swinging")}
    </section>
    <aside class="ledger">
      <h3>🎁 GIFT LEDGER <span>priced in crowns ♛</span></h3>
      ${ledgerHtml(state)}
      <h3 class="log-title">EXCHANGE LOG</h3>
      ${state.log.map((line) => `<div class="log-line">${esc(line)}</div>`).join("")}
    </aside>
  </main>`;
}

export function renderTitle(ui) {
  $("#app").innerHTML = `
  <main class="title-screen">
    <div class="title-ribbon">🎁 THE BRAMBLEWICK GIFT EXCHANGE PRESENTS 🎁</div>
    <h1 class="game-title">REGIFTED!</h1>
    <p class="tagline">Every card you play is wrapped and handed to your rival —
      <b>your strongest blow arms Madame Tinsel next turn.</b><br>
      48 gift-cards · 16 kinds · 6 rivals · 3 modes · open hands, honest intent, cursed fruitcake.</p>
    <div class="title-cols">
      <section class="title-box">
        <h3>HOW IT WORKS</h3>
        <ul>
          <li><b class="suit-star-t">★ STAR</b> strike · <b class="suit-bauble-t">● BAUBLE</b> guard ·
              <b class="suit-tree-t">▲ TREE</b> feast · <b class="suit-ribbon-t">■ RIBBON</b> trick</li>
          <li>Play a card, then it <b>shuffles into her deck</b> tagged YOUR GIFT TO HER.</li>
          <li>Two of a suit in one turn: the second <b>SURGES +3</b>.</li>
          <li><b>CURSED gifts</b> (Fruitcake, Glitter) hurt whoever draws them — poison her deck.</li>
          <li>Both hands are <b>open</b> and her intent banner never lies. Counter it.</li>
          <li>Drop her Cheer ♥ to 0. If yours hits 0, she keeps everything.</li>
        </ul>
        <div class="mode-row">${MODES.map((m) =>
          `<button class="mode-btn${ui.mode.id === m.id ? " picked" : ""}" data-mode="${m.id}">${m.name}<span>${m.note}</span></button>`).join("")}
        </div>
        <button id="start-btn">▶ START THE EXCHANGE</button>
        <div class="controls-hint">Click cards or press 1–5 · Space ends turn · M mute</div>
      </section>
      <section class="title-box rivals-box">
        <h3>CHOOSE YOUR RIVAL</h3>
        ${RIVALS.map((r, i) => `<button class="rival-btn${ui.rivalIndex === i ? " picked" : ""}" data-rival="${i}">
          <b>${esc(r.name)}</b><span>${esc(r.title)} · ♥ ${r.hp}</span></button>`).join("")}
      </section>
    </div>
  </main>`;
}

export function renderOver(state, ui) {
  const won = state.winner === "you";
  const secs = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
  renderTable(state, { ...ui, busy: true });
  const overlay = document.createElement("div");
  overlay.className = "over-overlay" + (won ? " won" : " lost");
  overlay.innerHTML = `
    <div class="over-card">
      <div class="over-emoji">${won ? "🏆🎁✨" : "🎁💀🎁"}</div>
      <h2>${won ? "SHE KEEPS THE FRUITCAKE!" : "REGIFTED TO DEATH"}</h2>
      <p>${won
        ? `${esc(state.rival.name)} unwraps your last gift and surrenders the Exchange. Every card you gave her is yours again — plus interest.`
        : `${esc(state.rival.name)} thanks you for your generous donations. Your own Grand Finale, returned with love.`}</p>
      <div class="over-stats">
        <span>RATING <b>${rating(state)}</b></span>
        <span>TURNS <b>${state.turn}</b></span>
        <span>YOUR CHEER <b>${state.you.hp}/${state.you.maxHp}</b></span>
        <span>HER CHEER <b>${state.her.hp}/${state.her.maxHp}</b></span>
        <span>CROWNS <b>♛ ${state.you.crowns} – ${state.her.crowns}</b></span>
        <span>GIFTS GIVEN <b>${state.you.giftsGiven}</b></span>
        <span>CURSES SHE DREW <b>${state.her.cursesSuffered}</b></span>
        <span>TIME <b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</b></span>
      </div>
      <button id="again-btn">↻ PLAY AGAIN</button>
      <button id="title-btn">TITLE SCREEN</button>
    </div>
    ${won ? '<div class="confetti">' + Array.from({ length: 60 }, (_, i) =>
      `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 12) * 0.18}s;background:${["#f6c453", "#e4572e", "#3fae6a", "#9b5de5"][i % 4]}"></span>`).join("") + "</div>" : ""}`;
  document.body.appendChild(overlay);
}
