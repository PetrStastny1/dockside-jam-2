# Dockside Jam 2 — First Harbor Review

## Latest: Riviera Postcard Showcase (v0.2.2)

[Play the one-level photographic showcase](https://petrstastny1.github.io/dockside-jam-2/postcard/) · [Gameplay promo](https://petrstastny1.github.io/dockside-jam-2/postcard/media/Dockside-Jam-Promo.mp4) · [Source and validation](postcard/README.md).

The 12-car, four-sailing showcase includes the visual refinements inspired by the owner's scene video. The showcase is a separate 2.5D variant; the original Three.js first-harbor review below remains available. No commercial-portal submission has been made.

**Checkpoint only: 10 playable puzzles.** This project is a new, independent repository inspired by the owner's Dockside Jam v1.4 (release/dockside-jam-v1.4, commit 2374453f6097d74ef74d966b3a5e25ccfa7f180c). The old repository is unchanged. The remaining 470 levels/23-harbor expansion will not be developed until the owner approves this first harbor.

[Play on GitHub Pages](https://petrstastny1.github.io/dockside-jam-2/)

## Play

Select a car with a clear path forward. All orthogonally connected cars of the same color form a convoy and follow the selected leader. Cars of a matching color board a ferry automatically; other cars wait in the five-place holding lane. Work out the two ferry schedules and avoid trapping the remaining convoys. A full ferry loaded exclusively by one convoy awards a bonus. Invalid selections never consume a move, lives or currency. First-time players are placed straight into the first nonlosing puzzle.

- Touch or click: highlight a group and release to dispatch.
- Keyboard: arrow keys or WASD cycle cars; Enter/Space dispatch, Z undo, Escape pause.
- Pause, undo, fair shuffle, extra place, settings, sound, harbor map, local progress.
- English default, Czech selectable in settings. All gameplay uses one Three.js 3D camera; HUD is layered separately. No external runtime art or hosted fonts.
- No payment or ad is required. Preview operates without SDK. Poki and CrazyGames Basic/Full editions are separate local integration candidates, not approved releases.

## Develop and verify

Node ≥20.19.0 (Vite supported), npm. The npm lockfile pins Three.js and Vite.

    npm ci --ignore-scripts --no-audit --no-fund
    npm run dev
    npm test
    node tests/level-census.mjs --check
    npm run build
    npm run verify:preview
    npm run build:poki
    npm run build:cg-basic
    npm run build:cg-full

Serve the preview build using npm run preview; the relative asset paths support Pages and local iframe hosting. A QA-only read observer is compiled only in Vite development or explicit VITE_QA=1; it is excluded from publication. Build variants and testing instructions: [PLATFORM.md](docs/PLATFORM.md).

## Evidence and decisions

- [Competition and originality caveats](docs/COMPETITION.md)
- [Design decisions and future campaign plan](docs/DESIGN.md)
- [All 10 puzzles, exact solver proofs, measured policy outcomes](docs/LEVELS.md)
- [Independent QA](docs/QA.md)
- [Asset provenance](docs/ASSETS.md)
- Original mood reference is only documentation, not a game asset. The actual environment, cars and ferries are original procedural 3D meshes.

Human fun, retention and physical-phone performance remain to be validated. No game has been submitted to Poki or CrazyGames. Stop at this checkpoint and obtain owner approval before adding further levels.
