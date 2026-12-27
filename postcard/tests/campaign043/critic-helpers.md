# Optional help: what 0.4.3 certifies

From `postcard/`, after `npm ci`:

```sh
node tests/campaign043/critic-extra-atlas.mjs
VERIFY_HELPERS=1 node tests/campaign043/critic-helpers.mjs
```

The first command rebuilds a small reference index, not new trajectory bytes.
Only paths beginning or ending at the purchased central P3 are considered.
The continuous chassis sweep checks asphalt, ramp, deck, cabin and stationary
cars with snapped playback endpoints. No path that moves another parked car
is included. A bought bay does not waive the forward-only rule elsewhere.

The second command regenerates the policy in memory, rejects a byte-different
release table, and records the totals and source hashes in
`evidence/campaign043/helper-closure.json`. To intentionally update the table
after editing a timetable, parking policy or the path banks, run it without
`VERIFY_HELPERS`. It enumerates distinct reachable physical arrangements for
both helper orders, considering the one-tow limit and restore variants.
An assist is offered only if it and **all** later ordinary choices have a
certified physical route. It need not make all subsequent *puzzle* choices
win. The logical-key allow/deny mask is conservative across physical variants.
Declined choices do not charge. This audit is additional to the 60 Hz
unaided campaign test: helper counts are graph checks, not video frame counts
or distinct human play sessions. The separate replay audit is
`node tests/campaign043/slots-replay.mjs --permitted` (see script flags).
