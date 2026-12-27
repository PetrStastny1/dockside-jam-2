# Sound mix audit

The game synthesizes its own existing *Harbor Glass* score in Web Audio. No new or external music file, audio sample, commercial recording, or decoder dependency was added. The sound module changes the envelope, source balance and dynamics **before the browser's speaker output**, not the gain of a trailer. The ferry's pitched core, reed-like upper tones and the engine's accelerating harmonics occupy the midrange. The horn cosmetics change the instrument itself. A guarded `navigator.audioSession.type='playback'` is attempted on unlock where supported.

## Reproduction
From `postcard/` with Playwright, Chromium and ffmpeg available:

```sh
export QA_CHROME=/path/to/chrome-headless-shell
node tests/campaign04/audio-lifecycle.mjs /tmp/dock-audio/lifecycle.json
git show a35eaa0:postcard/audio.mjs > /tmp/old-harbor.mjs
node tests/campaign04/measure-audio.mjs --source=/tmp/old-harbor.mjs --out=/tmp/v03-mix
node tests/campaign04/measure-audio.mjs --out=/tmp/v04-mix
ffmpeg -i /tmp/v04-mix/speaker.wav -af loudnorm=print_format=json -f null -
```

- Prior **real game** 91.69-second 0.3.0 AAC recording: **−44.06 LUFS-I, −17.87 dBTP** (original `Dockside-Jam-3D-gameplay.mp4`).
- Controlled fixture: same 28-second sequence of actual game sounds and music in real Chromium. A lossless AudioWorklet mirror captures the mono graph, duplicated to stereo as in the actual game. Compare `prior-scripted-mix.json` and `revised-scripted-mix.json`. The scripted mix is deliberately not mislabeled as gameplay footage. We use `input_i` and `input_tp`, not the normalized output of ffmpeg. Playing style and the browser/device volume control change the result. The phone-band reading is a two-filter check for audible midrange, not a physical loudspeaker test.
- `native-lifecycle.json`: browser did not autoplay; true touchend and mouse click each unlocked sound; hard mute and explicit audio context suspension followed by foreground restoration passed. Headless Chromium did not expose AudioSession; Safari interruptions, hardware volume, silent switch and physical speaker response are **not verified**.
- The isolated cue check ran with music and water off. The strongest 300–2500 Hz FFT bin was above −40 dBFS for the car and all six ferry horns (including the stock horn), with space below clipping. No listening test on a physical iPhone has been performed.

| Same scripted sequence | Integrated | True peak | Approx 300 Hz–4.5 kHz integrated |
| --- | ---: | ---: | ---: |
| 0.3.0 | -39.25 LUFS | -17.68 dBTP | -41.24 LUFS |
| 0.4 | -16.44 LUFS | -4.33 dBTP | -21.17 LUFS |

The full first-level pilot revealed a quieter balance than the fixture. The final in-game trim was raised by 0.51 dB and the controlled fixture rerun. No exported recording is loudness-normalized.

## Actual gameplay recording

The final 0.4 real-time capture (L1, L50, L100 and shop, stereo AAC; no post-gain): **-16.85 LUFS-I, -4.17 dBTP**, 66.62 seconds. Native emitter-to-output end-to-end, including silence. See `../media/capture-report.json` and source/build fingerprints. The original 0.3.0 full first-level recording and the edited multi-chapter 0.4 run are not identical action sequences; the paired scripted fixture above controls for that.
