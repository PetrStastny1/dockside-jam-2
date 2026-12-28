# Doplňková kontrola skutečných dotykových událostí

Chromium headless 151.0.7922.34, viewport 360 × 640, DPR 1, CDP zpomalení CPU 4×. Playwright posílal nativní dotyky do plátna beze změny zdrojového kódu distribuce. Každá verze přijala stejných 42/42 vybraných vstupů (celé řešitelské sekvence úrovní 1, 10, 37, 80). Na každém tahu ověřen zapsaný příkaz. Čistý kontext pro každou úroveň, české rozhraní, krok herní kamery 0,1 s. Žádné vypnuté kreslení ve 3D scéně. Nejde o prst na fyzickém iPhonu, latenci do vykreslení na displeji ani měření FPS.

Zde se měří délka celého posluchače události na canvasu, nikoli izolovaný výpočet trasy v hlavním benchmarku. Dotyk zahrnuje i detekci zásahu, odemčení zvuku, vykreslení UI a ukládání. Síla souběžné zátěže není v tomto doplňkovém měření mezi verzemi vyrovnaná: kandidátní běh probíhal souběžně s nezávislými testy. Čísla proto uvádíme samostatně, nikoli jako srovnatelnou změnu výkonu nebo náhradu hlavních výsledků.

| Verze | Událost | Počet | Medián (ms) | P95 (ms) | Nejdelší (ms) |
|---|---|---:|---:|---:|---:|
| 0.4.5 | pointerdown | 42 | 12.8 | 115.3 | 213.3 |
| 0.4.5 | pointerup | 42 | 34.2 | 69.7 | 99.8 |
| 0.4.6 | pointerdown | 42 | 13.5 | 61.2 | 99.1 |
| 0.4.6 | pointerup | 42 | 28.2 | 95.2 | 163.2 |

SHA-256 skutečně použitých distribučních JS: 0.4.5 `6498add28ec0a227e494f13bac50978f4567e756b737285ab2cbaf8b55965ac8`; 0.4.6 `17dd1cb57d681b1ffe8fa65814167f9c0e70e267be4c777cf21b5ddac9866951`.
