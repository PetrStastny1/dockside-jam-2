# The harbour ledger · 0.4

**Score is not spending money.** Score rewards real boarding, clean departures and the longest unbroken direct-boarding run. Coins are local virtual game currency. No store billing, ads, lives, energy or timer is involved. There are 24 buyable items and five chapter paint rewards. Car and ferry paints are optional secondary trims so their matching route colours remain readable.

| What the player does | Reward |
|---|---|
| First campaign clear | 12 coins + 3 per star |
| Fill a ferry without using a waiting bay | +2 per ferry, up to 3; +4 with the Cargo Dividend |
| Keep sending cars directly to ferries | Longest uninterrupted run, up to +5 |
| Complete crossing 5, 10, 15, … 100 | Additional chest; one each |
| Clear a chapter of 20 | Optional new accent paint |
| Finish three daily orders | Each order pays on completion, once per UTC day |
| Finish the daily crossing | +12 once, with an independent personal best |
| Sail on a new day | Streak bonus; skipping one day preserves the series |

Replaying never pays a second clear/chest/paint. Improving an individual high-water fare pays the difference. Repeat crossings *can* advance daily orders. Daily challenge and campaign use separate save slots. The common ten levels supply daily challenges until 2026-12-31 UTC inclusive, keeping the launch-day preview and full edition in sync; daily visits pin their chosen level. Daily challenges are deterministic selections, not 365 unique authored levels.

**Stars:** Three requires an independent clear with the fewest possible admissions into the waiting bays for that specific authored route. A free rules explanation is never penalised. A single undo or tool caps the current attempt at two stars; using two or more tools caps it at one. A clean restart begins a new attempt. The results show actual waits versus the exact target. All successful paths use one tap per car, so charging stars for move count would not measure skill. A complete acyclic search computes the minimum waits among all winners (including first-in-first-out, pilots and reserved berths). All 100 three-star witnesses are in `evidence/campaign04/star-goals.json`.

**Helpers:** Undo restores the previous board. A tow lifts one chosen car over parking traffic; it still has to fit within the receiving ferry/queue. Each crossing permits one tow, costing 8, or free with a tow pass. One extra waiting bay costs 6. The player can complete every crossing without any purchase. Using undo does not refund a tool already used. Lookout extends the preview from one to two scheduled arrivals for each berth. Upgrades and cosmetics remain in the player's save. The early flagship stripe costs 42 and is unlocked by two campaign wins.

**Migration:** The 0.3.0 profile in `dockside.jam.sunny.v1` and 0.2-era source remain untouched. Preferences and the original crossing's best score, stars and moves remain accessible. A legacy completed crossing unlocks campaign level 2. Old stored convoy move paths aren't legal under single-car/nose-forward rules and aren't replayed onto a different map. New campaigns retain separate per-level and per-day attempts. Regenerated/future incompatible level IDs safely start a fresh attempt. No cloud account is necessary.

## Reproducible checks

From the repository's `postcard/` directory, with Node:

```sh
node tests/campaign04/star-goals.mjs
node tests/campaign04/economy.mjs
```

All statistical figures below are **simulations**, not spending, retention or monetisation measurements on people. Each run starts empty, buys the cheapest available product immediately, plays the full 100 legal winning witnesses, and takes no paid assist. They use the actual rule transitions, awards, unlock gates and shop functions. The date cadence changes only the optional mission/streak rewards.

| Calendar schedule | Coin income | First buy | All 24 bought | Mean levels between purchases |
|---|---:|---:|---:|---:|
| 100 crossings in one day | 3502 | 2 | 93 | 3.96 |
| Five crossings per day | 3944 | 2 | 88 | 3.74 |
| One crossing per day | 5347 | 2 | 88 | 3.74 |

Every variant received 20 campaign chests and all five chapter accents. The full per-level cash flow is in `evidence/campaign04/economy.json`. These values do not predict individual players' actual choices. Purchase costs and in-game level gates both influence cadence.
