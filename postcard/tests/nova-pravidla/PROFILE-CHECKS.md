# Save compatibility and preview review

- Open `/nova-pravidla/` for the first new lesson. The preview accepts `?level=21`, `41`, `61`, or `81` (or any campaign number) and its sea chart unlocks all entries. No cleared levels, stars or coins are inserted. A deep link is consumed after opening, so reloading resumes instead of restarting the selected chapter.
- The preview alone uses `dockside.jam.nova-pravidla.v1`, including namespaced backups/legacy reads. The shipping path uses its existing v4 profile and ignores development level links. These keys apply to both local and SDK storage.
- On upgrade, the board fingerprint changes only if the underlying layout, ferry rules, or additional dispatch rules change. Invalid in-progress attempts restart visibly; the existing wallet, owned rewards, stars and records remain.
- A player gets the daily's base or its fixed advanced variant depending on how much of the campaign they have completed **the first time they enter that date's puzzle**. It cannot change mid-day, and an older already-open daily retains the unmodified board. Replays do not pay another daily bounty.
- Pause → Rules on this quay explains only the rules on the current board. The rule signs remain the primary presentation. Crane restrictions use the same test as tapping a vehicle, and a bay which cannot let any car move in a rule deadlock is not sold.

```sh
node --test tests/nova-pravidla/profile-ui.test.mjs
# For the additional real browser check: install Playwright chromium; or point QA_CHROME at a Chromium binary.
npm run build
QA_BUILD=dist node tests/nova-pravidla/profile-browser.mjs
```

The browser script serves the same release files from two paths on one local origin, seeds an old profile on the shipping path, and checks touch-driven menus, a fresh preview, deep links, reopening and live-save migration. With `QA_STORAGE_ONLY=1`, only WebGL draw calls are disabled (no fake input, no changes to game logic or saves). It is not a physical phone or frame-rate test.

Final measured result: **12/12 passed**, release `index-DRdxeTwB.js`, Chromium 151.0.7922.34, 390×844 emulated touch, `QA_STORAGE_ONLY=1`. Production remained byte-identical throughout preview play. When the game itself migrated the old test profile, all 20 level records and 111 coins survived unchanged, and the incompatible level 21 attempt restarted. Exact bundle hash, checks and output: [profile-browser.json](../../evidence/nova-pravidla/profile-browser.json). Earlier full-raster trial independently reached the EN/CS rules panels and unlocked level 81 from the preview map, but the same-tab navigation following the arrival card timed out under software rendering; it is not counted as a complete full-raster migration run.
