# Release atlas (0.4.6)

The source of truth is the unmodified c984cc6 certificate bank. Before this
release the game shipped both full atlases and the obsolete reversing search
even though gameplay always requests forward-only routes. The live entry now
references a forward-only view. Archive and authoring tools retain the old source.

- No route is removed, added, reordered or re-fitted. Each of the 422 cross-bank
  references is resolved offline. The previous base64 payload was x/z/yaw (three
  signed 16-bit integers) and direction (always +1). Second differences of the
  same signed integers now use zigzag variable-length integers, per record.
- Each certificate keeps its 0.4.5 hex mask and priority. The per-world cache
  stores at most 48 cooked profiles; exact endpoint/orientation floats (including
  signed zero) and ramp boundary participate in its keys. Dynamic reservations,
  car identity, time, events and dispatch are **never** cached in a profile.
- The curvature / speed law is unmodified. The supplementary narrow-phase
  accessor evaluates the existing distance and arc functions, not a resampling.

Run in `postcard/`:

    node tests/campaign046/pack-forward.mjs --check
    node tests/campaign046/verify-packed.mjs
    node tests/campaign045/aid-masks.mjs 1 100 /tmp/dj046-atlas
    node tests/campaign046/verify-live-routes.mjs /tmp/dj046-atlas
    npm run build

The first command only checks freshness; omit `--check` deliberately after editing
the canonical authoring bank. The dated regression test pins the 0.4.5 sources
and the entire timing function except the opt-in geometry-only accessor. A future
intentional physics change should be validated as such rather than silently
updating those hashes. All output in `evidence/campaign046/atlas-*.json` is CPU
verification, not physical-device measurements.
