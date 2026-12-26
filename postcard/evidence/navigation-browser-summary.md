# Independent browser navigation regression
Chromium 159.0.8154.112, software/headless rendering, native touchscreen events. The sprite-crop source and world-space Canvas2D drawImage transforms were observed, with no replaced time or gameplay state. An independently traced island/quay mask excludes purposeful ramp contact. Dynamic legal-facing was compared to the game's deterministic route preview. Source asset labels were visually confirmed from navigation-car-atlas.png.

| Viewport (CSS px) | Board states inspected | Legal parked car/arrow orientations | Rendered vessel-pose observations | Hull alpha samples evaluated | Obstacle overlap |
|---|---:|---:|---:|---:|---:|
| 390×844 | 9 | 29 | 277 | 328407 | 0 |
| 844×390 | 8 | 22 | 275 | 325745 | 0 |
| 1280×720 | 8 | 22 | 273 | 323387 | 0 |

All 39 assertions passed. Every viewport reached a seven-tap full win and showed all six sailing events (four departures, two arrivals), with no measured overlap, console errors or external requests. The alternative initial tap on the portrait device specifically revealed an east-facing car. Photos and sample observations are in navigation-browser.json. Independent denser mathematical geometric sweep is reported separately; the browser method verifies actual rendered coordinates in sampled real frames, not all mathematical time instants. Physical iPhone/Android tests and human playtests were not performed. Concurrent convoy spacing/performance are outside the scope of this particular regression.

Exact production no-observer replay report: navigation-release.json.
