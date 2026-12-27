# The playable Three.js crossing • capture and comparison

Run from the `postcard` folder, after installing the project's dependencies. Install Playwright (locally or via NODE_PATH), Chromium/Chrome, FFmpeg and ffprobe. Use a graphical GPU when judging frame delivery; the supplied evidence identifies its actual renderer.

```sh
QA_CHROME=/path/to/chrome PROMO_OUTPUT=/tmp/dockside-take node promo/three-capture.mjs
```

This command builds the game with the opt-in read-only observer, hosts that build on loopback, and taps through a fresh game. The observer supplies target hit coordinates and reports real animated positions. The script never writes into the user's save, alters game clocks, injects visual frames, or calls the game's internal move handler. The capture preserves measured presentation times even if the source frame rate is low. The MP4's 30 fps encoding is **not** a claim of 30 unique rendered frames per second.

Audio is the game's own existing mix, mirrored from the Web Audio speaker connection to a local recorder. The original compressor and speaker remain connected. Capture begins when the game's own input handler unlocks the AudioContext. The movie contains no audio from the reference film; startup silence is timed to the real delay. The script completely decodes the final H.264/AAC MP4 and checks that audio is not silent. The JSON report includes the peak, mean, synced stream durations, actual capture density, and each tap. There is no physical-device claim.

The four paired stills use physically comparable moments, not equal absolute times: unlike the game, the owner's original is a pre-scripted sequence that starts with cars already on both decks. Once the four gameplay phase times have been verified against the actual video, run:

```sh
python3 promo/three-compare.py --reference /path/to/owner-scena.mp4 \
  --game /tmp/dockside-take/Dockside-Jam-3D-gameplay.mp4 \
  --times MOOR_SEC RAMP_SEC DEPART_SEC ARRIVE_SEC \
  --output /tmp/dockside-take/comparisons
```

That extracts the corresponding *visual stream only* at 0.00, 2.70, 5.70 and 13.80 seconds of the owner's video and the 4 measured gameplay timestamps. Both columns preserve the complete uncropped image. Each pair is saved individually and in a contact sheet, plus the time and file hashes in CSV-independent JSON.
