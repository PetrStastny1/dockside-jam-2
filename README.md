# Dockside Jam 2 — Sunny Harbor

**Second review checkpoint: 10 playable puzzles, not the full campaign.** The original Dockside Jam repository is unchanged. The owner's first review is retained separately at the original preview URL. The remaining 470 levels/23-harbor expansion will not be developed until the owner approves the new direction.

[Play the redesigned harbor](https://petrstastny1.github.io/dockside-jam-2/review2/) | [Original first review](https://petrstastny1.github.io/dockside-jam-2/)

Tap a car that can reach the quay to send a suggested convoy. Or touch it and draw through same-colored neighboring cars to choose exactly which ones leave; drag away without linking a neighbor to send only the first car. Empty bays open new routes. Two ferry schedules and five waiting spaces create the puzzle. Match ship color, keep waiting bays available, and try to load a full ferry with one convoy.

- Immediately starts a nonlosing level 1; later puzzles reward deliberate decisions.
- Touch or mouse; use arrow keys to select a car on the keyboard, Enter/Space to dispatch, Z to undo, R to restart and Escape to pause.
- Undo, restart, pause, map, separate sound/music, reduced motion and local save; English and Czech.
- Original procedural geometry, materials and game audio, with Three.js as the engine. All visible vehicles, ferry ships, water and docks are real 3D; the original visual reference is documentation only.
- No payment or advertisement required; preview operates without SDK. Poki/CrazyGames build targets remain separate local build candidates, not approved releases.

## Develop and verify

Node ≥20.19.0, npm. Three.js and Vite pinned in the lockfile.

    npm ci --ignore-scripts --no-audit --no-fund
    npm run dev
    npm test
    DOCK_SIMULATE=1 node --test tests/rework-core.test.mjs
    npm run build
    npm run verify:preview
    npm run build:poki
    npm run build:cg-basic
    npm run build:cg-full

Serve preview with npm run preview. Relative paths support nested Pages hosting. The read-only QA observer is compiled only in development or explicit VITE_REVIEW_QA=1 QA builds, not the published preview.

## Evidence

- [Second review decisions and tests](docs/REWORK-REVIEW.md).
- [Original first review documentation](docs/README-FIRST-REVIEW.md) (retained for comparison).
- New independent browser harness: tests/rework-browser-e2e.mjs; set QA_CHROME and make Playwright available on NODE_PATH. Normal visual tests separate from full input-only replay.

Human fun, retention and physical-phone performance remain to be tested. No game has been submitted to Poki or CrazyGames. Stop at this checkpoint and obtain owner approval before adding further levels.
