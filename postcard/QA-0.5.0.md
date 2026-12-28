# Dockside Jam 2 — 0.5.0

Base: `40af9b0` (0.4.7). Fixes the points of the second critic round and brings back the 24 painted harbours.

## What changed

- **One waiting rule.** Every level uses "whoever can board, boards". The 38 levels of 51–100 that still used first-in-first-out were rebalanced; the other 62 boards and their star goals are byte-identical.
- **A loss says why.** Two sentences (what is full, which car the ferry needs, who stands in its way), a red sign on that car, and the card sits over the sea so the quay stays visible.
- **Reservations.** All reserved seats of a ferry are visible from the moment it moors. A car with a key and a ticket shows both.
- **60 daily puzzles** outside the campaign, no repeat for 60 days, another harbour every day, open after level 5. At most one key and one ticket.
- **25 harbours**, four levels each. Levels 1–4 keep the original painted quay. Pictures are built by `tools/harbours/build.py`; only the current and the next harbour are loaded. Wide screens show the harbour on both sides. The sea chart lists all 25; a new harbour is announced by a postcard that any tap, Enter or Esc skips.
- **Small things.** Smallest text 11 px at 800×450; "Ship chandler" is "Shop"; the tools button is a lifebuoy; "Cars that had to wait"; dates in words; a blocked car nudges and returns; the arrow lies on top when a car stands right ahead; the chest opens; without the portal script progress is kept in the browser.
- The game rules (`rework-core.mjs`), the route bank, the traffic planner, the models, prices and saves are untouched.

## Verified

- `npm test` and `npm run test:forward`: exit 0. New `tests/campaign050/verify.mjs` proves all 100 + 60 boards solvable, star goals exact, the 38-level scope, 60 days without a repeat from any of 400 starting days, all harbour files, and a concrete reason for each of the 9,028 lost positions in both languages.
- Route proof now covers the 60 daily puzzles too: 230 thousand reachable states, no uncovered route.
- Real scene, random legal games without tools: 9,840 games, 4,351,504 frames on 160 boards: refused legal taps 0, contacts 0, reversing over 0.0001 units 0. With tow, extra bay, undo and restart: 6,400 games: 0 / 0 / 0.
- The first version of level 97 did refuse two legal taps during fast play; it was replaced and passed 500 games of its own.
- Traffic on the 62 unchanged levels: 124 of 124 runs identical to 0.4.7.
- A save made by playing the published 0.4.7: coins, stars and purchases kept, an unfinished game of an unchanged level resumed, one of a rebalanced level restarted with a notice.
- Production build played from level 1 to 9 as a new player with real taps; all 25 harbours looked at in 390×693 and 1280×720; English and Czech screens; 800×450, 1024×768, 2560×1080.

## Not verified

- No physical iPhone, Android phone or Safari; no sound check by ear; frame rate only on a computer without a graphics card.
- No real player has tried the rebalanced levels or the daily puzzles. The percentages describe two simple computer players, not people.
- New store pictures and the CrazyGames upload are not part of this version.

## Changed levels, before → after

Random = share of wins when tapping at random. Careful = wins of a simple player who avoids obvious mistakes. Average: random 10.1 → 10.3 %, careful 75.0 → 75.0 %, traps 5.5 → 5.0.

| Level | Name | Bays | Random % | Careful % | Traps | Waiting cars for 3★ | Edit |
|--:|:--|:-:|:-:|:-:|:-:|:-:|:--|
| 51 | Ticket for two | 2 → 3 | 16.1 → 14.8 | 91.1 → 97 | 2 → 2 | 1 → 2 | c2_1 N→E |
| 52 | Between bookends | 3 → 3 | 6.5 → 8.1 | 76.9 → 81.4 | 2 → 3 | 2 → 3 | swap c1_2/c1_0 |
| 53 | Side street | 2 → 2 | 12.5 → 12.5 | 83.2 → 80.3 | 4 → 4 | 2 → 2 | swap c1_1/c1_2; swap c2_0/c0_2 |
| 54 | Twin receipts | 3 → 2 | 9.7 → 10.2 | 80.1 → 80 | 4 → 4 | 2 → 2 | swap c2_1/c0_0 |
| 55 | Wind chimes | 3 → 2 | 4.7 → 4.1 | 70.6 → 73.7 | 6 → 5 | 3 → 2 | swap c3_0/c0_0; swap c2_2/c1_2; c2_1 S→E; swap c3_0/c2_0; c2_1 E→S |
| 56 | Copper safes | 2 → 2 | 11.7 → 11.1 | 76.5 → 79.3 | 5 → 5 | 2 → 2 | swap c2_2/c1_0; key car c0_1; swap c2_1/c1_1; c3_2 N→W |
| 57 | Lockstep | 3 → 2 | 7.8 → 8.6 | 66.3 → 65.9 | 3 → 4 | 2 → 2 | key car c0_2; c2_0 W→E; swap c3_0/c2_0 |
| 58 | Second fiddle | 3 → 2 | 15.1 → 13.2 | 84.2 → 83.5 | 3 → 2 | 2 → 2 | bays only |
| 59 | The green awning | 3 → 2 | 11 → 10.2 | 87.8 → 82.9 | 8 → 7 | 2 → 2 | swap c2_2/c3_0; swap c3_1/c1_2 |
| 60 | Customs ledger | 2 → 1 | 2.8 → 2.8 | 38.7 → 37.3 | 6 → 6 | 1 → 1 | c3_0 N→S |
| 61 | Return signal | 3 → 2 | 16.7 → 16.7 | 82.9 → 81.4 | 5 → 5 | 2 → 2 | c0_0 E→S; c3_1 N→S; swap c0_2/c0_0 |
| 62 | Night watchman | 2 → 2 | 10.6 → 11.7 | 77 → 74.4 | 5 → 3 | 2 → 2 | swap c3_0/c1_1; swap c2_2/c3_0; c1_0 E→W |
| 64 | One light left | 2 → 2 | 13 → 15 | 80.7 → 81.6 | 6 → 7 | 2 → 2 | swap c0_1/c0_0 |
| 65 | Glass market | 3 → 2 | 10.4 → 9.7 | 79.6 → 77.2 | 6 → 7 | 1 → 2 | swap c1_1/c3_1; c3_0 W→N; swap c1_0/c3_1 |
| 67 | A lamp for later | 3 → 3 | 13 → 17.6 | 83.6 → 84.7 | 6 → 6 | 3 → 3 | swap c0_0/c0_1 |
| 68 | Shadow crossing | 2 → 2 | 7.8 → 7.4 | 80.9 → 78.7 | 5 → 4 | 4 → 3 | swap c0_0/c1_1; c0_0 N→E; swap c3_1/c2_2 |
| 70 | Midnight bells | 2 → 2 | 2.7 → 2.7 | 41 → 44.3 | 6 → 6 | 3 → 3 | c1_2 N→E |
| 71 | The middle seat | 2 → 1 | 17.1 → 16.7 | 77.8 → 80.7 | 6 → 5 | 1 → 1 | swap c3_1/c2_0; c2_0 N→E; c1_2 N→E |
| 72 | After the singer | 3 → 3 | 14.2 → 12.8 | 58.1 → 59.2 | 6 → 6 | 2 → 2 | swap c3_2/c3_0; swap c1_0/c2_0; c0_2 E→N; swap c2_2/c3_1 |
| 74 | Two different keys | 2 → 1 | 7 → 7.2 | 85.1 → 80.8 | 6 → 4 | 1 → 1 | swap c0_0/c2_2; swap c3_2/c2_2 |
| 75 | Watch the stair | 2 → 1 | 13.3 → 14.8 | 78.7 → 78.5 | 7 → 7 | 1 → 1 | key car c1_0 |
| 77 | Blue hour | 3 → 2 | 6.4 → 5.9 | 85.8 → 87.1 | 9 → 6 | 1 → 1 | swap c0_0/c3_1 |
| 78 | Last tram | 2 → 2 | 12.2 → 10.9 | 80.4 → 82 | 6 → 6 | 1 → 2 | swap c3_2/c3_1 |
| 80 | The lantern dance | 2 → 1 | 3.3 → 3.7 | 42.8 → 42.1 | 4 → 3 | 2 → 2 | c1_0 N→S |
| 81 | Paint returns | 3 → 1 | 17 → 16.9 | 88.7 → 86.6 | 6 → 5 | 1 → 1 | swap c3_2/c2_1; swap c3_2/c0_1 |
| 82 | The pennant | 2 → 2 | 7.8 → 7.6 | 83 → 85.2 | 5 → 4 | 2 → 2 | swap c0_2/c3_0 |
| 84 | Salt warehouse | 3 → 1 | 9.9 → 10.2 | 69.8 → 71.7 | 9 → 8 | 1 → 2 | swap c3_2/c1_2 |
| 85 | Two tides | 2 → 1 | 7.4 → 8.6 | 81.4 → 81.7 | 4 → 4 | 1 → 1 | key car c0_0 |
| 87 | Old sea chart | 3 → 1 | 9.3 → 8.3 | 79.1 → 79.1 | 6 → 4 | 1 → 1 | bays only |
| 88 | Compass rose | 2 → 1 | 9.3 → 10.6 | 75.2 → 77.6 | 7 → 7 | 1 → 2 | swap c0_0/c3_0 |
| 90 | Twin wakes | 2 → 2 | 3.1 → 4 | 39.2 → 41.1 | 4 → 5 | 3 → 3 | swap c3_1/c0_2 |
| 91 | Exchange of flags | 3 → 1 | 15.1 → 16.7 | 83.5 → 88.7 | 2 → 2 | 2 → 2 | bays only |
| 92 | The deputy | 2 → 2 | 10.5 → 9.7 | 80.2 → 81.5 | 6 → 5 | 2 → 2 | swap c0_2/c2_1 |
| 94 | Across the bows | 2 → 2 | 14.3 → 13.5 | 84.4 → 80.6 | 5 → 6 | 1 → 2 | swap c0_1/c0_2 |
| 95 | Brass sextant | 3 → 1 | 10.5 → 10.8 | 82.2 → 75 | 9 → 8 | 2 → 2 | c3_0 W→N |
| 97 | Pilot’s promise | 3 → 2 | 13.3 → 15.5 | 81.4 → 81.1 | 9 → 7 | 2 → 2 | swap c2_1/c1_1 |
| 98 | Admiral’s reserve | 3 → 1 | 9 → 8.6 | 90 → 86.5 | 7 → 5 | 1 → 1 | bays only |
| 100 | Master of the harbour | 2 → 2 | 2.4 → 2.8 | 41.7 → 39.7 | 5 → 4 | 2 → 3 | swap c1_1/c2_0; c1_0 W→N; swap c0_2/c2_1 |
