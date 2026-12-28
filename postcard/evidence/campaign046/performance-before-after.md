# Dockside Jam 0.4.6 — měření výpočtu trasy a pohybu

Chromium headless 151.0.7922.34, viewport 390 × 844, 1× DPR, emulovaný dotyk, CDP `Emulation.setCPUThrottlingRate(4)`. Dvě po sobě jdoucí spuštění stejného skriptu nad izolovanými verzemi; každý prohlížeč startoval s čistým profilem. Pro každou ze 100 úrovní stejná posloupnost vítězných tahů bez pomůcek. Časovač `performance.now()` měří od vstupu do produkčního `scene.animate(result)` po návrat; nezahrnuje vykreslení, vstupní událost nativního zařízení ani rozhodování řešiče. Oba běhy použily stejné kadence 0,8 a 0,4 s, v tomto pořadí, se shodnými 60Hz kroky scény. Jde o čas CPU úlohy v tomto sdíleném prostředí, nikoli end-to-end odezvu telefonu. Přípravu, která proběhne před ťuknutím, tato metrika nezahrnuje.

| Úrovně / odstup | Ťuknutí | Medián před → po | P95 před → po | Maximum před → po | Přes 40 ms před → po |
|---|---:|---:|---:|---:|---:|
| 1–100 / obě | 2168 | 5.70 → 4.40 ms | 70.00 → 19.50 ms | 642.20 → 126.60 ms | 227 → 21 |
| 1–100 / 0.8 s | 1084 | 4.40 → 4.00 ms | 58.90 → 18.50 ms | 264.90 → 121.40 ms | 76 → 9 |
| 1–100 / 0.4 s | 1084 | 7.50 → 4.90 ms | 86.60 → 20.40 ms | 642.20 → 126.60 ms | 151 → 12 |
| 1–20 / obě | 372 | 4.70 → 3.60 ms | 54.20 → 18.70 ms | 165.90 → 77.00 ms | 31 → 3 |
| 1–20 / 0.8 s | 186 | 4.70 → 3.60 ms | 46.20 → 18.10 ms | 90.30 → 26.80 ms | 11 → 0 |
| 1–20 / 0.4 s | 186 | 4.60 → 3.50 ms | 56.30 → 19.90 ms | 165.90 → 77.00 ms | 20 → 3 |
| 21–100 / obě | 1796 | 5.90 → 4.50 ms | 76.40 → 19.70 ms | 642.20 → 126.60 ms | 196 → 18 |
| 21–100 / 0.8 s | 898 | 4.30 → 4.00 ms | 61.30 → 18.70 ms | 264.90 → 121.40 ms | 65 → 9 |
| 21–100 / 0.4 s | 898 | 7.90 → 5.20 ms | 95.90 → 20.40 ms | 642.20 → 126.60 ms | 131 → 9 |

| Úrovně | Odstup | Průměrná délka před → po (s) | Nejede nikdo před → po (%) | Jedou ≥2 před → po (%) | Čekání >3 s před → po (%) |
|---|---:|---:|---:|---:|---:|
| 1-20 | 0.8 | 15.29 → 15.29 | 17.57 → 17.57 | 58.58 → 58.58 | 0.54 → 0.54 |
| 1-20 | 0.4 | 13.69 → 13.69 | 20.79 → 20.79 | 57.08 → 57.08 | 4.84 → 4.84 |
| 21-100 | 0.8 | 16.80 → 16.80 | 13.55 → 13.55 | 69.60 → 69.60 | 4.45 → 4.45 |
| 21-100 | 0.4 | 15.45 → 15.45 | 17.08 → 17.08 | 67.44 → 67.44 | 9.13 → 9.13 |
| 1-100 | 0.8 | 16.50 → 16.50 | 14.30 → 14.30 | 67.56 → 67.56 | 3.78 → 3.78 |
| 1-100 | 0.4 | 15.10 → 15.10 | 17.75 → 17.75 | 65.56 → 65.56 | 8.39 → 8.39 |

Srovnání: bez rozdílu v žádném sledovaném údaji 200 párovaných průchodů, včetně délek, časů zahájení pohybů, vratných posunů, tras a výměn lodí.

Otisk pohybu: průběžný FNV nad identifikátory a stavy všech viditelných modelů aut/lodí a nad bity IEEE754 jejich pozic a rotací (včetně náklonu karoserie a houpání lodí) po každém kroku. Je to kontrola regrese pro tyto průchody, ne důkaz všech možných stavů ani kontrola kolizí. SHA-256 seřazených otisků 0.4.5 / 0.4.6: `c9617cffde79a956fa75c3e43fb718b9ddc0aa4abd016000c6f034e436b6fbaf` / `c9617cffde79a956fa75c3e43fb718b9ddc0aa4abd016000c6f034e436b6fbaf`.

Nebylo měřeno na fyzickém iPhonu, skutečném mobilním GPU ani v iOS Safari. Rozdíly maxim závisí i na zátěži hostitele, garbage collectoru a JIT; žádný vzorek nebyl vyřazen.
