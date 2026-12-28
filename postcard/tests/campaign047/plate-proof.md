# Native painted-plate regression

This is an independent image test of the **visible Three.js background pass**, not a comparison of the source WebP alone. Earlier versions all use the same underlying file and the shader changes its appearance. It would be a false pass to check the WebP hash. Native-size images use top-left coordinates.

Use checkout copies of 0.4.5 (`c984cc69d9ecf6d9de63ec1cace186c020da5e6e`), 0.4.6 (`1e959da45451447e12410a27e6fd4ab77867bd71`) and 0.4.7. Each copy needs its locked node dependencies. The capture tool needs a real Chromium executable, Playwright and WebGL2; the compare needs Python with Pillow and NumPy.

From the candidate's `postcard/` directory, substitute actual checkout paths:

    QA_CHROME=/path/to/chrome node tests/campaign047/plate-native.mjs /tmp/paint-frames \
      045=/path/to/0.4.5/postcard 046=/path/to/0.4.6/postcard 047="$PWD"
    python tests/campaign047/plate-diff.py /tmp/paint-frames evidence/campaign047/plate-diff.json

The test starts each real scene separately, uses its production materials, textures and draw functions, and hides other objects solely to avoid confusing ferries, cars and the intentionally narrower P glyphs with the painted plate. Capture time is fixed immediately before reading the native 1080×1920 canvas at DPR 1. Three times are sampled (0.50, 2.25, 8.50 seconds), thus water animation is compared at corresponding phases, not between unrelated frames. Separately, the renderer-generated 1800² ground-marking canvas is compared to 0.4.6 (exact lossless PNG hashes from the same browser build).

The independent oracle uses the client's approximate sloping strip measured against the old painting, and a separate bounded polygon for the explicitly requested removal of the old right striped post's shadow. The tapering shadow on asphalt and a pale stone reaches beyond nominal row 1070 on the original. Nine explicit original-pixel regions separately protect the water, stone lip, red moorings, rope into the water, sidewalls and lower half. Four witness pixels at the original shadow on the right stone guard against merely erasing the pole but leaving the detached shadow. Full-resolution lossless change mask: unchanged = dark; changed within row = pale; changed on the extra shadow tip = orange; unexpected = red. Bounds in the JSON are inclusive and all changed-pixel counts compare raw decoded RGB channels. The same test flags the broad 0.4.6 treatment as an out-of-scope change, with over half a million background pixels outside the repair area.

A bitwise framebuffer result describes these native pixels in the recorded browser/GPU configuration. It is not a physical-device compatibility or performance result.
