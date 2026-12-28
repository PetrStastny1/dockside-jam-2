# Production screenshots (0.4.7)

The capture page is served by an ephemeral loopback HTTP server from the unmodified distribution. No scene/debug API or game-source injection is used. Browser viewport remains at device pixel ratio 1. Playwright installs a virtual animation clock; the initial board is photographed after WebGL initialization and 64 ms of clock advancement, with zero player input. A seeded local save opens the desired board in English without playing through unrelated levels. The optional P1/P5 image restores the existing, valid level 80 replay from the 0.4.6 witness; it is not used in the cross-version comparison.

From `postcard/`, with Playwright, a Chromium WebGL-capable executable, Python and Pillow available:

```sh
QA_BUILD=/path/to/0.4.5/docs/postcard QA_CHROME=/path/to/chrome node tests/campaign047/gallery.mjs 045
QA_BUILD=/path/to/0.4.6/docs/postcard QA_CHROME=/path/to/chrome node tests/campaign047/gallery.mjs 046
QA_BUILD=/path/to/0.4.7/docs/postcard QA_CHROME=/path/to/chrome node tests/campaign047/gallery.mjs 047
python3 tests/campaign047/gallery-package.py /path/to/private-delivery
```

To rerun only a matched comparison frame without replacing the viewport set, prefix each of the three Node commands with `GALLERY_MATCHED=1`. The packager uses the matching sets when all three are present. It checks all 129,600 RGB pixels in the top 540×240 of the game scene, including the moving water and ferry structures, are identical across all three versions.

The three game panels in the comparison are identical to the native screenshot pixels, without scaling, cropping or retouching. The packaging test reads each panel back and compares it to its original PNG. Final PNGs at 390×844, 375×667 and 1280×720 are captured from levels 1, 10 and 80; the gallery includes the supplemental P1/P5 image, checksum and HUD manifests. This checks rendered appearance in Chromium/SwiftShader, not performance or physical Safari.
