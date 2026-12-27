# Dockside Jam 0.3.0 — authentic Three.js scene review

27 December 2026. One level only. Source ZIP verified CRC and SHA256 `0c5337ec97d757b01f5cf607f6bab43b6093ea749abbb52c79d9181963e709c5`; exact donor `npm install` and `npm run dev`, genuine Chromium 159 WebGL render, no console errors. Original source vs the published reference frames: downsampled mean absolute channel difference 2.10–2.23/255. The models and nine donor public files in `public/scene3d/` are byte identical. Photograph is deliberately the donor background, not a fully modeled town; all vehicles are real 3D meshes, constant world scale. No new generated images or model services.

## Gameplay, engine and save
Unchanged source for deterministic `rework-core.mjs` and `audio.mjs`; one 4×3 car lot, B2 left and Y2/R3/G2/G3 right. Optimum 7 both general and tap-only. All 2,315 original rule states can be replayed under the new manifests; same local storage key, older scores/settings preserved. 11/11 Node unit and app-contract tests, 8,477 logical graph edges and 9,000 seeded policy simulations. Three app/renderer double tests verify point accounting only on physical boarding, undo/restart/restore and atomic no-penalty physical-path failure. No physical hardware claim.

## Independent geometric testing
Actual native touchscreen actions on an instrumented **browser** build, exact frozen source. Advance the genuine Three.js animation in fixed 1/30-second increments; read all true mesh transforms every step. Draw a control WebGL frame every 30th step by default, not all steps to the framebuffer. Independently test rotated actual-size 0.493599 × 1.060186 car bounding rectangles, ramp support ±0.69, Unity scale; use real decoded GLB triangles sliced at the waterline, actual projection camera and original sea mask to check footprint and vessel separation. No injected game state or win flags.

| Route | Fixed 30Hz steps | Car pairs | Ramp tests | Min true car gap | Min ramp gap | Sea mask pixels |
|---|---:|---:|---:|---:|---:|---:|
| Owner-style seven-click | 2,491 | 68,438 | 335 | .00825 | .01422 | 59,436,016 |
| Green-first seven-click | 2,851 | 80,013 | 438 | .00727 | .00829 | 59,377,271 |
| Right-berth-first (temporary west shunt) | 2,311 | 75,436 | 317 | .01285 | .00629 | 71,849,814 |

All three won with 12 true landings, all cars at scale1, no detected car collisions, ramp overhang, land overlap or ship contact, no console errors/unexpected network. Original right departure path goes around island; when needed, the western boat yields the shared channel then returns. Historical failure/retest files are retained. The final owner and green runs use identical QA bundle SHA256 `be9f6d906f132661e4b3dd9958b988d77a651d821925e8be0528ac553d6ab00f`; right-first regression ran the final movement geometry before path-cache freeze. Owner gzip raw pose/matrix traces and per-run summaries included.

Additional independent CPU route stress on frozen path module: 77 sessions (2 deliberate solutions +75 deterministic legal-tap seeds, 46 wins and 31 normal puzzle losses), 1,054 drives, 132,497 sampled poses; no failed road plan, overlapping car or ramp contact in these samples. Minimum nominal separation .0284042; maximum yaw change 17.16 degrees per step. Reused source curved speed law and axle poses, repaired hard corners with steering manoeuvres. Pre-certified route cache still revalidates physical layout; CPU planner p95 1.71 ms in this specific run, worst planner+QA combined 142ms. Not exhaustive of every physical sequence or mobile FPS; rare unseen configurations can invoke slower search. User can retry a blocked physical route without consuming a move.

## Runtime scope
Original camera 9:16; centered whole field with blurred extensions to preserve all cars at other aspect ratios, no aspect distortion. DPR <=2, 2048 shadow. Real browser UI smoke on both orientations, 4 layouts, Czech/English, pause, reload/restore, undo, keyboard, mouse, touch, restart; no errors. Actual phone performance, Safari/iOS, retention, portal submission/acceptance remain unverified. Only a one-scene review. No store, map, campaign or portals.

Production JS SHA256 `79fc24789d607cd23c57654b72052fca2e10f02ff2369a5298a53f716378da9e`. No QA hooks in production. Reproduction: see evidence/three-qa/README.md, tests/three-paths.mjs, tests/three-smoke.mjs and promo/THREE-CAPTURE.md.
