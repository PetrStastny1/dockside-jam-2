# Dockside Jam — 0.4.1 First Chapter Review

A playable 100-level, single-car ferry puzzle built from the owner-provided authentic Three.js harbour scene. This 0.4.1 review updates only the first twenty levels; chapter 2–5 data remain from the published 0.4 release pending approval. This is not a portal-approved product.

## Play
Tap one car facing a clear forward cell and a route to the quay. A matching ferry receives it; otherwise it waits for the correct arrival. A locked ferry has its ramp raised until its key-marked car actually boards the other ferry. The ticket symbol represents reserved seats, not a lock. Next-ship miniatures show each berth’s schedule. Blocked requests cost nothing. Choose campaign, daily crossing, garage, pause, EN/CS, undo and optional help. Save progress locally; the old profile stays backed up.

## Build and verification
Node 20.19+; npm ci --ignore-scripts --no-audit --no-fund; npm run build. Serve dist/ via a local HTTP server. The game has no external runtime dependencies, tracking or advertising. This is the ordinary HTML5 playtest edition; Poki/CrazyGames integrations and actual portal QA are not part of this one-level milestone.

## Visual direction / asset provenance — v0.3.0
The supplied original Three.js scene (`dockside-scena-3d.zip`, SHA256 `0c5337ec97d757b01f5cf607f6bab43b6093ea749abbb52c79d9181963e709c5`) is the source of the renderer and all scenic assets. The painting itself remains the supplied stationary background with its original animated water shader; all moving cars and ships, shadows, hulls, cabins, decks, hinged ramps and wake are rendered in real 3D using the two supplied GLB meshes. Original camera, lights, paint shader, sea mask and physical scale are preserved. No new generative image, model or soundtrack. The supplied note attributes the two models to the owner's Meshy account; commercial licensing remains for the owner to confirm. The original source guidance is retained in [CTI-MNE-reference.md](CTI-MNE-reference.md). Earlier sprite editions are in Git history, not in this runtime distribution.

## v0.3.0 — original Three.js review
The same 4×3 puzzle; right berth now serves Y2 R3 G2 G3 and the west berth B2. The logical core and audio source are byte-identical to 0.2.3. Boarding credit, visual route planning and shared sailing-channel reservations are separated from deterministic game rules. The same save namespace and records remain. The scene uses the authored 9:16 camera on phones and desktops, with blurred outer area to preserve the entire playfield at other aspect ratios.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
# Fixed-step geometry audit; native browser baseline separate
VITE_REVIEW_QA=1 npm run build -- --outDir dist-review
QA_BUILD=dist-review node tests/three-browser.mjs
node tests/three-paths.mjs 75
# Real-time gameplay recording and source-vs-game visual comparison
# See promo/THREE-CAPTURE.md
```

[QA-3D.md](QA-3D.md) explains the independent tests and limitations. This is only the one-scene review, not a portal-approved product or a new campaign.

## Historical versions (prior sprite renderer; not current tests)

## 0.2.1 — Riviera video-reference polish
The owner preferred the 18-second scene at <https://petrstastny1.github.io/ruffo/dockside-jam/scena.mp4>. This revision uses that visual direction while retaining the real convoy rules: 12 cars on 4×3, four scheduled ships, larger clear lane markings, contextual dotted routes, ramp/wake and shared road movement, and a quieter title/score HUD. New save namespace imports only the older language and settings; the old 16-car level remains in Git history. See [QA-POLISH.md](QA-POLISH.md) for measurements and known limits.

## 0.2.2 — navigation correction
Visual-only fix requested after the 0.2.1 playtest: cars point in their legal arrow direction, and both ferry approach/departure paths remain in water rather than passing over the rocky island/lighthouse. Same puzzle and save key. See [QA-NAVIGATION.md](QA-NAVIGATION.md) for validation.

## 0.2.3 — consistent vehicle and ferry scale
Visual correction following the owner's mobile screenshot. The ferry must be sized for actual cargo, and boarding a ship must not cause a car to suddenly shrink. The existing Riviera puzzle and saved progress remain unchanged. See [QA-SCALE.md](QA-SCALE.md) for measurements and verification.

## 0.4.0 — first 10 levels
Active campaign is ten crossings. Single-tap fixed-facing rules, cross-berth relay at level 3, wallet/shop/daily missions, help controls, new actual boarding-based score and star goals. See QA-0.4-FIRST10.md. The complete 100-level expansion follows separately; the earlier 3D assets and historical tests remain.

## 0.4.0 — full 100 campaign
First ten preview now superseded by full 100 playable crossings, five chapters of 20, deterministic validated relay, manifests and queue challenges, shop, goals and native sound. Original Three.js scene unchanged. See QA-0.4-FINAL.md and evidence/campaign04/Dockside-Jam-0.4-100-urovni.csv. Install locked dependencies and run `npm test && npm run build`; detailed reproducible campaigns and QA in tests/campaign04/README.md.

## 0.4.1 – first chapter review
Only levels 1–20 have new calibrated direct-first difficulty, no-parking notches, raised physical lock ramps with matching key and ticket teaching, and spaced waiting capacity. The original 21–100 content and saved progress remain. Settings/audio via pause, mini ferry forecast, actual model shop thumbnails and horn previews, two additional early upgrades and five-win daily missions. See QA-0.4.1.md and evidence/campaign041/BALANCE.md, PROGRESSION-041.md, CSV. Chapters 2–5 redesign and separate sunset concept await approval.

## 0.4.2 – independent sailings
Owner-provided relocated island background and water mask; ferries have separate straight lanes and no unnecessary west-berth detour. The same berth is exclusive through a replacement; the opposite berth can sail simultaneously. Pause moved alongside wallet, empty parking cells subtly hatched, Czech quay permit label clarified. All 100 level definitions and game rules are unchanged. Further chapter redesign awaits human playtesting. See QA-0.4.2.md.

## 0.4.3 — forward-only traffic
First 20 levels only: timetable-aware side bays, exact saved slot replay, certified forward-only car paths and sequential road reservations with immediate input. Side-capacity edits maintain prior difficulty bands. Levels 21–100 and independent ferry navigation are preserved. See QA-0.4.3.md and evidence/campaign043. Further chapter redesign awaits human playtesting.

## 0.4.4 — lively traffic
First 20 crossings: continuously checked concurrent road reservations, safe anticipatory approach, smooth bounded angular rate, immediate accepted-tap feedback and independent 4.5-second replacements. Level data, rules, balance, slot assignments, art and sounds untouched. See QA-0.4.4.md and evidence/campaign044 for matched timings and remaining idle limitation.

## 0.4.5 — united traffic across all 100 crossings
One forward-only traffic engine for the entire campaign, including the two paid assists and restoration/undo. Original waiting glyphs are moved to staggered physical bays; level data, rules, prices, rewards and scene style remain unchanged. Safe simultaneous ship passage, real anticipatory driving/coasting and bounded forward staging. See [QA-0.4.5.md](QA-0.4.5.md) and [matched comparison](evidence/campaign045/metrics-comparison.md) for all measured targets and the terminal-berth exception.

## 0.4.6 — painted quay and lossless route acceleration

A narrowly scoped follow-up to 0.4.5: the original painting supplies the asphalt under the existing outer waiting bays and reachable swept routes. The forward-only runtime uses a lossless certificate bank and exact geometry scheduling optimizations. No changes to the campaign, rules, car/ship assets, camera or intended traffic. See [QA-0.4.6.md](QA-0.4.6.md) for measurements and limitations.

## 0.4.7 — original painted harbour restored

The 0.4.5 source painting is restored outside the narrow P-bay strip. Only the original painted obstructions and shadow inside the strip are removed, with natural irregular boundaries; original shore stones, moorings, side walls and foreground ornament remain. The narrower P frames and exact 0.4.6 forward-only planner, assets, rules, timing and traffic are retained. The previous fully asphalt-covered swept-footprint aesthetic requirement is explicitly superseded. See [QA-0.4.7.md](QA-0.4.7.md).

## 0.5.0 — 25 harbours, one waiting rule, daily puzzles

The 24 painted harbours of the first project return, four levels each. All levels use one waiting rule (38 rebalanced), a loss names its reason and marks the car, 60 daily puzzles stand outside the campaign. Traffic, rules, prices and saves are unchanged. See [QA-0.5.0.md](QA-0.5.0.md).

## 0.5.1 — two clearer loss sentences

"Both waiting bays are taken" instead of "All 2 …", and "Another yellow car is in its way" when the stuck car has the same colour as the one blocking it. Text only; everything measured for 0.5.0 still holds. See [QA-0.5.0.md](QA-0.5.0.md).

## 0.5.2 — a way to the menu after a win or a loss

A cross (and Esc) on both cards leads to the harbour office. The postcard of a new harbour also appears when the player gets there from the menu or the sea chart. The chest bar looks the same in Safari as elsewhere (found on a real iPhone).

## 0.6.0 — a lower camera

The owner found the ferries flat and in the way of the towns. The camera is lower (36° instead of 52°): ferries stand in the water, the whole town stays visible and a ferry sails to the painted horizon until it is a dot. Paintings, sea masks and desktop sides are rebuilt for the new view (`tools/harbours/build.py`). The planned courses, times, routes and rules are unchanged; only what is drawn is (`seenVoyage` in `voyage044.mjs`, checked by `tests/campaign060/voyage.test.mjs`).

## 0.7.0 — lessons that show, levels that matter from the third on

Answers to an independent review of 0.5.2:

- Levels 3–9, 11, 12 and 14 are new: a player who taps at random now loses some of them (won at random 100 → 85 % in level 3, 100 → 66 % in level 7), a careful player still wins 90 % and more. Before and after for each level: `evidence/campaign060/levels-changed.json`.
- The first key (level 3) and the first ticket (level 5) are shown by a dotted path from the car to the ferry, a travelling sign and a ring on the car to tap. The small ferry that waits its turn carries its lock and ticket too.
- The limit for the third star is on screen during play (★ P 1/2: one car has waited, two may).
- 158 of 160 boards keep the same open waiting bays from the first car to the last (`open-bays060.json`), so an extra bay can be opened in every level. A tool that cannot be used is grey and says why.
- The first quay continues on wide screens as one painting: one house, one lighthouse, open sea beyond.
- Pause leads to the harbour office and switches music; P pauses and Esc only closes windows, because Esc leaves the portal's full screen.

Rules, routes and saves are unchanged. The generators of the new levels are in `tests/campaign070/made-with/`.

## 0.7.1 — one panorama on computers

In a window wider than the game the town is one panorama over the whole width, and sea and quay go on left and right without a visible edge (`<id>-wide.webp`, `-side.webp`, `-side2.webp`, all from `tools/harbours/build.py`). Phones load and show the same pictures as before.

0.7.2: no text on screen is smaller than 11 px in an 800×450 window (portal rule) and page text cannot be selected by accident.

## 0.7.3 — a real first harbour on computers

The owner saw at once that the first quay was mirrored on a wide screen. It has its own wide picture now: open sea to the horizon, a quiet coast, the lighthouse out at sea and asphalt without an edge around the game (`home-wide.webp`). Sea and quay of all 25 harbours are laid from unmirrored pieces cut where they differ least. Phones are unchanged.

## 0.8.0 — a bigger quay and the whole queue of ferries

Answers to the second independent review (0.7.2):

- On computers (window wider than 5:4) the quay is 28 % bigger; undo, restart, menu and tools stand beside the cars, name and coins in the corners.
- Every waiting ferry of both berths is on screen for free, with its seats, lock and reserved seats. "Lookout" left the shop; whoever bought it gets the 72 coins back.
- Keys and tickets sit on the roof of their own car and have its colour. Two of a kind and colour differ by the dots under the picture.
- After a loss one button goes back to the last position that can still be won.
- An extra bay costs 10 coins (6 with the permit), the daily puzzle pays 20. The chest counts 0–5, the sea chart opens at the current level, the name in the game is the one from the covers, a tap leaves a ring.

## 0.8.1 — houses at both sides of a wide window

The owner missed the houses of the original paintings on computers. In a window of 3:2 or wider the houses, cafés, lamps and flower pots from both edges of each harbour's portrait painting stand at the edges of the window (`<id>-left.webp`, `<id>-right.webp`, cut out by `tools/harbours/frames.py`). Phones neither load nor show them.

## 0.9.0 — nová pravidla / New dispatch rules (separate preview; not merged)

Four layers introduce new decisions in chapters starting with 21, 41, 61
and 81: express (direct ferry only), tandem (consecutive ordered departures),
move-budget cargo and alternating cargo groups. These are deterministic
filters on standard dispatch, not new physical roads or real-time waits.
The first twenty crossings, original houses, harbours, camera and pricing
are preserved. The alternate preview opens at L21 and uses its own
local/SDK ledger; `?level=N` selects a crossing for a playtest only.
See [NOVA-PRAVIDLA.md](NOVA-PRAVIDLA.md), the reproducible tables in
`evidence/nova-pravidla/` and [PROGRESS.md](PROGRESS.md). The historic test
suite retains an exact 0.8.1 fixture; new live rules, solvers and forward
geometry checks run in addition. This is not a portal-approved product.
