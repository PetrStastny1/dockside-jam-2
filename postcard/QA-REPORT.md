# Dockside Jam — Postcard Showcase QA (2026-12-26)

**Scope:** one complete representative puzzle, not a finished campaign or a portal submission. All rendered elements are independently interactive 2.5D sprites over generated environment plates. A prior 3D version did not match the reference and is kept separate. The owner supplied the visual reference; confirmation of its commercial rights remains required.

## Exact level verification
`npm test`: 7/7 test groups passed. One authored 4×4 board, 16 unique cars, 5 scheduled ferries. All inventory is accounted for and the exact optimum is 8 actions. Reachable-state census: 21,110 canonical classes, 108,562 legal distinct transitions, 20,956 solvable classes and 154 insoluble classes (49 terminal deadlocks; these are possible planning consequences, not bugs). Invalid input leaves state unchanged. Undo and restart offer fair recovery. A controlled two-car manual drag prevents a true trap created by the automatic three-car convoy after two other actions.

Fixed-seed simulations (3,000 each): uniformly random legal taps 2,016 wins (67.2%), matching-first cautious 2,350 (78.33%), guided first move and cautious 2,442 (81.4%). Zero losses in first 3 accepted moves among these 9,000 trials. This is intentionally a first approachable showcase rather than the campaign's difficulty target. These simulations do not measure human enjoyment.

## Native browser checks
Chromium 159.0.8154.112, cloud Linux, not a physical phone. Native touchscreen and mouse input, real Canvas2D rendering and ordinary browser time. Independent QA tested game entry, legal and invalid tap, manual convoy drag and meaningful branch, keyboard/UI regression checks, pause/resume, inside-gesture clicks, undo, restart, EN/CS, separate toggles, save and replay, full 8-action win, all 16 delivered, 3★, clean record 1,900, saved on reload. Prior renderer revision had 27/27 action checks and 10/10 exact no-debug release checks. The final renderer preserves those game rules.

Eight viewport center and control clipping checks included 360×640, 390×844, 844×390, 836×470, 768×1024, 1024×768, 1280×720, 1920×1080. The independent UI subset also checked 70 resolution/screen/locale combinations and eight pointer regressions. Early stress found a transparent canvas after rapid viewport resizing. Fixed: ordinary non-desynchronized Canvas2D, explicit backing store release, no redundant resize and context restoration from immutable state. After fix, independent stress 3/3 rounds (27 rapid resize transitions), native mouse move and native touch undo after each, visible sampled pixels and no JS error. No context lost event occurred in those tests, so hardware context-restoration behavior not claimed as exercised.

## Promo video
A real 23.5 second uninterrupted playthrough recorded from the final source at native 540×960 CSS resolution, DPR1. 533 compositor frames (~22.67 average capture fps) resampled at original wall-clock timing to H.264 portrait 720×1280, 30fps. Actual native drag and seven taps, five ferries depart, win UI visible at 20.084s with 16/16, 8 moves, 3★, 1,900 points and two perfect-load bonuses. No simulated clock, fabricated graphics, cuts, or speed changes; video is silent. QA-only observer determines coordinates and checks state only; it is absent from production. Source build under 8 MB, no external requests/SDK. Final build hash and test JSON in evidence/.

## Limits
No human retention/usability study, actual iPhone/Android FPS or test in signed-in portal SDK, or portal acceptance. The player can overlap commands as cars keep moving; busy ramp lanes may visually overlap briefly in perspective. A true real-time 3D engine is not used. No new campaign levels or portal submission are authorized by this milestone.
Final source also passed a complete 9-transition DPR 3 stress sequence (11 visually sampled frames including actions), with no errors; this is emulation only.

Final no-observer release (index-_unMvYRN.js SHA256 487fb80e1c457a80105498db45a58e681c524622ce8c237088934a237e38b920) tested at nested static subdirectory: 10/10 checks successful, real native eight taps clear all sixteen cars, 3★, 1,900, clean replays and landscape resize, zero errors and zero external requests. See evidence/showcase-browser-release.json. Game files total roughly 2.14 MB, video served separately (not loaded by the game).
