# Independent release QA: Dockside Jam 2, 0.4.5

**Verdict:** no car-motion, accepted-action or rule regression found in the frozen release candidate under the tests below. The stronger requirement that a boat must always be alongside when cars are waiting is **not fully met**. This report does not certify performance on a physical phone.

| Test | Ordinary | With helpers |
|---|---:|---:|
| Seeded games across all 100 levels | 400 | 300 |
| Actual scene frames inspected, fixed 60 Hz | 195,947 | 173,498 |
| Legal dispatches / matching ray picks on the 3D car | 2,545 / 2,545 | 2,617 / 2,617 |
| Permitted taps refused / wrong picking | 0 / 0 | 0 / 0 |
| Contact (oriented box or banked GLB hull) | 0 | 0 |
| Unsupported shore/ramp footprint / entered before ready | 0 / 0 | 0 / 0 |
| Backward strokes exceeding 0.0001 units | 0 | 0 |
| Largest cumulative negative signed stroke measured | 0.00004860 units | 0.00004835 units |
| Maximum rendered driving yaw rate (°/s) | 319.99994 | 319.99994 |
| Extra waiting bays / crane lifts / undos / restarts | – | 188 / 200 / 199 / 85 |
| Physically queued + neither berth moored (frames) | 4,273 | 3,913 |
| Same, neither hull within 0.15 units of a berth | 3,647 | 3,321 |
| Longest uninterrupted unmoored interval with queue | 2.50 s | 2.4834 s |

- All 8,186 unmoored frames with waiters involved a berth's **last scheduled ship** already gone (4,650 frames) or leaving (3,536). No ordinary replacement/replacement pairing left both berths unmoored with a physically waiting car. This does not turn a terminal gap into a pass. A hull underway toward a berth is not a moored hull.
- 974 projected crane/body overlaps were genuinely separated in height using transformed mesh vertices. None of the transported cars moved horizontally against their nose while airborne. Undo, restart and restore rebuild positions without playing a reverse animation. A car parked aboard a travelling ferry is cargo, not a backwards drive.
- All 100 solutions and the full branching of every reachable **unaided** logical decision matched 0.4.4: 21,120 paired states, 43,581 legal transitions with identical events, same 20,225 bay and 67,269 crane opportunities. All public assets byte-identical; the five original waiting glyphs are recentered at their physical bays. A separate actual-material audit found no duplicate/missing area or alpha differences in the 990,000-pixel top strip. The outer bays visually approach the painted decorative objects on the sides.
- Negative control: the same independent car-motion audit reproduced baseline reverse in all user-named levels (21, 24, 80, 90, 100), peak strokes 2.39–4.95 world units. Independent testing also discovered a provisional crane/next-tap scheduling defect and absent assisted-lane certificates. Both were fixed and tested on the final bank. See `qa-crane-regression.json` for pre-release evidence.
- `qa-random.json`, `qa-aids.json`, `qa-scope.json`, `qa-markings.json` and `qa-baseline-reverse.csv` include raw per-level evidence or hashes. The 60 Hz tests use actual Chromium 151 Three.js transforms/geometry, with rasterization skipped for throughput; they do not imply device 60 fps. All allowed test dispatches also checked the actual scene ray pick at the car center. A separate unmodified minified release smoke uses native Chromium touch, real RAF, audio unlocked by touch, a seeded previously-unlocked profile and no review hooks. See its own output when complete.
- Not exhaustive over every timing, save history, rapid physical gesture or possible sub-frame coincidence. Separate path/berth certifications provide additional coverage. No real iPhone, Android, Safari or human enjoyment/performance measurements, portal upload or portal approval.
