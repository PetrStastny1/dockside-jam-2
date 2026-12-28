# Dockside Jam 2 0.4.7: shoda pohybu s 0.4.6

PROŠLO: 200 porovnaných průchodů, 189568 kroků při 60 Hz a 2168 vstupů na každou verzi. Všechny úrovně 1–100 dvakrát, kadence 0,8 a 0,4 s, vždy stejná trasa bez pomůcek. Porovnání zahrnuje archiv 0.4.6, nově spuštěnou 0.4.6 a finální 0.4.7. Rozdílné průchody mimo čas CPU: 0. Při těchto průchodech 0 případů couvání nad prahem testu.

| Úrovně | Klepnutí po (s) | Délka úrovně (s) před → po | Žádné jedoucí auto (%) před → po | Alespoň dvě jedoucí auta (%) před → po | Odmítnuté povolené tahy před → po |
|---|---:|---:|---:|---:|---:|
| 1-20 | 0.8 | 15.29 → 15.29 | 17.57 → 17.57 | 58.58 → 58.58 | 0 → 0 |
| 1-20 | 0.4 | 13.69 → 13.69 | 20.79 → 20.79 | 57.08 → 57.08 | 0 → 0 |
| 21-100 | 0.8 | 16.80 → 16.80 | 13.55 → 13.55 | 69.60 → 69.60 | 0 → 0 |
| 21-100 | 0.4 | 15.45 → 15.45 | 17.08 → 17.08 | 67.44 → 67.44 | 0 → 0 |
| 1-100 | 0.8 | 16.50 → 16.50 | 14.30 → 14.30 | 67.56 → 67.56 | 0 → 0 |
| 1-100 | 0.4 | 15.10 → 15.10 | 17.75 → 17.75 | 65.56 → 65.56 | 0 → 0 |

SHA-256 200 uspořádaných průběžných otisků scén pro všechny tři běhy: `c9617cffde79a956fa75c3e43fb718b9ddc0aa4abd016000c6f034e436b6fbaf`. Otisk FNV po každém kroku zahrnuje pozice, rotace a stavy aut i trajektů. Vedle otisků se nezávisle porovnaly všechny netimingové položky v jednotlivých jízdách (tahy, časové průběhy, výměny lodí atd.).

| Výpočet trasy, Chromium 151.0.7922.34, CDP 4× | Medián (ms) | P95 (ms) | P99 (ms) | Max (ms) | Nad 40 ms |
|---|---:|---:|---:|---:|---:|
| archived046 | 4.40 | 19.50 | 38.60 | 126.60 | 21/2168 |
| fresh046 | 4.00 | 20.90 | 44.10 | 182.80 | 27/2168 |
| candidate047 | 4.00 | 20.30 | 42.90 | 161.60 | 24/2168 |

Čas změřen synchronně ve `scene.animate`, bez ořezávání vzorků. Absolutní milisekundy na sdíleném hostiteli ovlivní i JIT, GC a ostatní úlohy. Nejde o FPS ani o odezvu telefonu. Neověřovali jsme fyzický iPhone, všechny kombinace pomůcek nebo každé možné pořadí tahů; obrazový překryv občasné trasy s dekorací není podle tohoto zadání důvodem k odmítnutí. Rozsah skutečných změn dokládají také `motion-source-scope.json` a `motion-bundle.json`.
