# The 0.4.6 quay surface

This is a local retouch of the original 0.4.5 static plate, not a generated image, new scenery or camera move. In `quay-paint046.mjs`, the static reference-pixel coordinates identify strips of the existing asphalt and old edge stones. The background shader samples those strips at their native scale in the widened shoulders, joins the strips within the pavement, and transplants original foreground details beyond the farthest visible car footprint. The original photograph, water mask, Three.js objects, optics and all vehicle coordinates are unchanged. The two outer **painted frames only** have 12 shorter texture pixels on each side; their corner shapes, stroke thickness and letter keep the original scale.

The current complete projected route envelope reaches both screen edges beside and beyond the first row and down to source row 1852 of 1920. A touch-up confined to the waiting row would have left front-wall stones and flowers under later parts of those same paths. Preserve the sea and café everywhere possible; remove the obsolete two mooring ropes back to their painting so they do not end in mid-air. The other small café bollard, the old front-edge stones and iron rings, the flowers and the olive sprig remain, moved only where necessary to clear the swept area. The underlying left/right sides outside the photographic frame are not visible or auditable without changing the user-specified camera.

Run this from `postcard/` for the actual fixed-time, fixed-camera plate and game renders (set QA_CHROME to a real Chromium executable):

    QA_OUT=/tmp/046-art QA_DOWNLOAD=1 node tests/campaign046/quay-art.mjs

This creates two full-res PNGs from the actual scene material, a gameplay render and a render through an independent conservative asphalt-only source mask. `evidence/campaign046/quay-art.json` reports RGB changes against the untreated 0.4.5 plate at the same camera/time. For an independent geometric and photometric check see `sweeps-shader.json` and the associated audit. It checks the source of the paint, not whether an image simply looks grey.
