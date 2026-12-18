[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![make.fun rank](https://make.fun/badge/best-card-game-20261218-0000/emasinves0-commits/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![make.fun reward](https://make.fun/badge/best-card-game-20261218-0000/emasinves0-commits/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# REGIFTED! — every card you play is wrapped and handed to your rival, so your strongest blow arms Madame Tinsel next turn: 48 gift-cards, 16 kinds, 6 rivals, 3 modes

An open-hand card duel at the **Bramblewick Gift Exchange**. You face
**Madame Tinsel**, Head of the Exchange (or five other rivals). Both hands
are face-up, her intent banner never lies — and every card either of you
plays is wrapped, tagged, and shuffled into the other duellist's deck.
Strike with your Grand Finale and she will unwrap it against you. The core
loop creates its own problem: power is a loan, and the interest is due
next turn.

## How to play

Both duellists have **30 Cheer** (♥), **3 energy** a turn, a **24-card
deck** and a hand of 5. Click a card to play it if you can afford its cost
(the dark circle). Then it becomes hers — watch the **gift queue** and the
**gift ledger** (every exchange priced in crowns ♛).

Four suits, told apart by colour **and** shape — never by text alone:

- **★ STAR (gold)** — strike: Sparkler Jab 3, Cracker Burst 6, Roman
  Candle 10, Grand Finale 15.
- **● BAUBLE (red)** — guard: Tinsel Veil 3 block up to Gingerbread
  Fort 15.
- **▲ TREE (green)** — feast: heal and draw, Hot Cocoa to Midwinter
  Feast — plus the **CURSED Fruitcake**, which costs whoever draws it
  4 Cheer. Gift it to her.
- **■ RIBBON (violet)** — trickery: steal crowns, drain her energy,
  force discards — plus **CURSED Glitter**, which strips the drawer's
  block. Poison her deck with both.

**SUIT SURGE:** play two cards of one suit in a turn and the second
surges **+3**. **HER INTENT** (SMASH / FORTIFY / FEAST / TRICK) is
computed from her open hand and she plays to match it — read it and
counter it. She prices the inheritance too: she hoards her Grand Finale
while you are healthy, dumps curses on you early, and takes lethal when
she sees it.

**Winning:** drop her Cheer to 0 — *SHE KEEPS THE FRUITCAKE!* — with a
rating from S (flawless giving) to C (wrapped by a thread), turns,
crowns, gifts given and curses she drew. **Losing:** your Cheer hits 0
and you are *REGIFTED TO DEATH*, usually by your own best card, returned
with love.

**6 rivals:** Madame Tinsel, Baron von Bow, Auntie Myrrh, Sir Reginald
Rewrap, Pippa Parcel, The Snow Postman. **3 modes:** DUEL (30 Cheer),
BLITZ (20 Cheer, 4 energy), MARATHON (45 Cheer).

## Controls

- **Click a card** to play it · **1–5** quick-play
- **END TURN button or Space** — she unwraps your gifts
- **M** mute (WebAudio synth effects, no audio files) · **Esc** title

## Run it

Serve `game/` with any static server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
```

No build step, no libraries, no network requests. The hand-in program is
`main.ts` (Node 22, standard library only): it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/cards.js` — the 16 kinds, 4 suits, deck recipe, 6 rivals, 3 modes
- `game/src/state.js` — rules: the regift, suit surge, curses, ledger, rating
- `game/src/ai.js` — her honest intent and inheritance-pricing brain
- `game/src/render.js` — title, numbers-dense table HUD, win/loss screens
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/main.js` — screens, input, turn flow, seeded screenshot states
