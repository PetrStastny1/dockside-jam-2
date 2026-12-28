# Dockside Jam: srovnání provozu 0.4.4 a 0.4.5

Chromium 151.0.7922.34, skutečná třída HarborScene a modely GLB. Jde o čas herní simulace v přesných krocích 1/60 s, nikoliv o rychlost zařízení. Tapy volají stejná pravidla a plánovač jako hra. U obou verzí se přehrává po jedné vyhrávající trase řešiče na každou úroveň, se dvěma kadencemi bez pomůcek. Doba úrovně zahrnuje i závěrečné odplutí. Aktivní auto znamená vodorovný posun na vozovce >0,00001 jednotky za snímek; stojící rozsvícená auta nebo auta na lodi nejsou započtena. Podíly souběhu a nečinnosti jsou vážené snímky; průměrná délka vážená stejně každou úrovní. U rychlého klepání se udává podíl přes všechny vozy, nikoli průměr z procent jednotlivých úrovní. Nepočítá se doba přenosu skutečného dotyku.

Všech 100 porovnávaných tras má v obou verzích i při obou kadencích naprosto shodné pořadí aut.

Výchozí 0.4.4: commit `b448dcbefd2799ac3970401900decdb635d80a55`. Kontrolní otisky vstupů a herních modulů obou sestavení jsou v přiložených surových protokolech. SHA-256 prvních 100 vítězných sekvencí: `56a6231413f9486248fcbec78e71d53fd653e8cd2c6b781e7909de48f4b1e622` (0.4.4), `56a6231413f9486248fcbec78e71d53fd653e8cd2c6b781e7909de48f4b1e622` (0.4.5). Níže jsou rychlosti v herním čase a procenta, nikoli odhady.

| Úrovně | Metrika | 0.4.4 | 0.4.5 | Cíl | Výsledek |
|---|---|---:|---:|---:|---|
| 1-20 | Nejede žádné auto (%) | 33,94 | 17,57 | ≤ 20 | splněno |
| 1-20 | Jedou alespoň dvě auta (%) | 36,78 | 58,58 | ≥ 30 | splněno |
| 1-20 | Průměrná úroveň (s) | 18,68 | 15,29 | ≤ 20 | splněno |
| 1-20 | Čekání přes 3 s, rychlé klepání (%) | 33,33 | 4,84 | ≤ 10 | splněno |
| 21-100 | Nejede žádné auto (%) | 42,09 | 13,55 | ≤ 20 | splněno |
| 21-100 | Jedou alespoň dvě auta (%) | 20,7 | 69,6 | ≥ 30 | splněno |
| 21-100 | Průměrná úroveň (s) | 38,93 | 16,8 | ≤ 28 | splněno |
| 21-100 | Čekání přes 3 s, rychlé klepání (%) | 69,82 | 9,13 | ≤ 10 | splněno |
| 1-100 | Nejede žádné auto (%) | 41,22 | 14,3 | ≤ 20 | splněno |
| 1-100 | Jedou alespoň dvě auta (%) | 22,42 | 67,56 | ≥ 30 | splněno |
| 1-100 | Průměrná úroveň (s) | 34,88 | 16,5 | – | – |
| 1-100 | Čekání přes 3 s, rychlé klepání (%) | 63,56 | 8,39 | ≤ 10 | splněno |

Jde o předem určené výherní trasy. Zamítnutý povolený tah je vždy hlášen v samostatném sloupci a daný průchod nemá vykázaný čas výhry. Při neúplném pokrytí jsou agregáty pouze z dokončených úrovní. Bezpečnost včetně náhodných průchodů, jeřábu, kroku zpět a zakoupeného místa se testuje samostatně. Diagnostika obou prázdných mol počítá snímky s fyzicky stojícím čekajícím autem bez ani jedné plně zakotvené lodi; nezaměňujte s částečně připlouvající lodí ani se samotnou příčinou čekání.

**Výměny lodí při fyzické frontě.** Součet přes všech 100 her při 0,8 s: dvě mola současně bez plně zakotvené lodi 63,32 s. Z toho 0 s v době, kdy z ani jednoho mola ještě nevyplula poslední loď; 63,32 s po zahájení posledního odplutí na jednom z mol. Druhá část je přiznané omezení, ne odečtení od naměřené nečinnosti.

Při rychlém klepání čekalo přes 3 s celkem 91 aut. Z toho 70 mělo v momentu ťuknutí přiřazený trajekt, do jehož zakotvení zbývaly ještě >3 s, a 34 mělo >3 s do otevření uzamčené rampy (příčiny se překrývají). Ostatní musí i při tomto měření respektovat bezpečné rozestupy a pořadí aut na rampě.

**Co nebylo změřeno na telefonu.** Samotné naplánování povoleného tahu v testovacím headless Chromiu mělo medián 1,8 ms, p95 30,8 ms, nejdéle 161,2 ms. Jde o čas prohlížeče při lokální práci na sdíleném stroji, ne o odhad fyzické odezvy nebo snímkové frekvence iPhonu.
