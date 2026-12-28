# Foreground physics × actual painted surface (0.4.6)

This is a **ground / paint provenance test**, independent of the renderer edit, not an image-similarity metric. A human identified an inset of definitely asphalt pixels in the original 1080×1920 photograph, without labeling ambiguous masonry or foliage as asphalt. The binary source polygon is versioned. The exact production GLSL paint program then samples this black/white material-ID test texture on a real WebGL2 GPU pipeline at native resolution. White = entirely known former asphalt; black = anything unknown. We test every pixel in a conservative swept envelope. The stored float minimum is **1.0**, with **zero** unknown/obstacle pixels for all three tested wave settings.

## Evidence and bounds

* We independently decoded the owner's compressed GLB position stream (10,653 vertices, Three's meshopt decoder) and checked all accessor extrema. After the same axis swap, fit and centering as production, chassis width / length / height are 0.493599 / 1.060186 / 0.411813 world units. The envelope contains the entire horizontal projection of this bounding box, not merely wheels/centers.
* All 2,963 certified release records including direct routes, subroutes used in joins, parked cars, waiting positions, starts and finishes. 1,378,377 arc/rotation subdivisions. Projected with the unmodified 28.0725° lens and donor camera. World-y=0 is the plane where the painted surface is seen, not the height of the roof. Full footprint inflation includes acceleration/turn body tilt, near-ramp pitch, a blocked tap's .014m lurch, yaw/position binning, sampling and the motion law's ≤.000521m joint deviation. Each pixel square is conservatively rasterized, not just its center. The whole recorded path corridor is covered between samples. Time reservations alter when and not where a car drives. Joining two records can fillet their shared knot; the same fillet-error allowance applies to that knot.
* Re-enumerating legal inputs, including the game's permitted bought slot and crane, produced 435,438 logical states, 1,028,008 transitions. 202,929 direct + 5,955 joined per-level distinct obligations referenced 2,272 records. All other bank corridors were checked as well. A lifted crane rotates/translates in the air; its ground lift/lower footprints are already represented at grid/wait/berth positions. Rewind and reload snap to the same legal endpoints. Ferries and already boarded vehicles are not roadway. For a car crossing the quay to a ramp, only the part on the quay is classified as land; the separate 0.4.5 regression checks physical ramp/berth support.
* The quay edge is native row 755.64. The most landward swept pixel is row 1852. Earlier artwork left not only the outer waiting frames but some live routes on foreground wall/flowers. The independent all-bank mask includes 1,169,911 visible road pixels. In addition to the positive-material GPU test, ten clearly labeled **interior** original obstacle patches (not speculative full-object segmentation) intersect this envelope in 39,722 pixels; all showed a changed RGB after the retouch. Actual-paint overlays show former obstacle regions in red; cyan traces the envelope edge. The positive-material test, not RGB change alone, distinguishes asphalt from scenery.
* The two outer native actual paint-frame margins grew from ~9.7/9.1px to ~17.4/16.7px. The game car/parking positions do not move. Final measurements use the actual in-browser 1800px CanvasTexture of the new frames.
* **Known scope**: 281 of the 2,272 selected routes have at least one original knot whose vehicle center is outside the visible stage. Example: g300/0/d00@17, x=1167.51 at y=1652.59 (1080px plate). This pre-exists 0.4.6. There are no photograph pixels outside the frame to inspect; maintaining both routes and camera precludes bringing those excursions back on screen. Ground projection is not a claim that the roof, airborne crane, HUD or shadows never visually occlude an object in perspective. A native 1080×1920 Level-0 material test is not a physical iPhone test or a measurement of every mip/filter, every bilinear color implementation or every real GPU. The three wave settings are two extremes and neutral, not a time-by-time GPU replay across the entire campaign.
* No footprint or route data is shipped for this QA. Simulated tests are not human gameplay.

## Reproduce from postcard/

For exact old/new isolated production paint frames, capture using `tests/campaign046/quay-art.mjs` as in its file header, with QA_DOWNLOAD=1. The source plate remains unchanged on disk; the final fixed painted material is rendered at runtime. Never pass the unchanged WebP as if it were the final shader result.

```sh
mkdir -p /tmp/dj046-sw
node tests/campaign045/aid-masks.mjs 1 100 /tmp/dj046-sw/a
node tests/campaign046/sweeps-selected.mjs /tmp/dj046-sw/a
node tests/campaign046/sweeps.mjs
node tests/campaign046/sweeps.mjs --selected
python tests/campaign046/sweeps-source.py
QA_CHROME=/path/to/chromium node tests/campaign046/sweeps-shader.mjs
python tests/campaign046/sweeps-art.py public/scene3d/plate.webp <native-after.png> <native-before.png>
```

The .mjs tests require the project's Three.js / recent Node and, for the browser test, Playwright. Python diagnostic tools require Pillow + NumPy. See `evidence/campaign046/sweeps*` for raw counts, PNG binary masks and photographed-coordinate diagnostics.
