# Dockside Jam: provoz 0.4.3 vs 0.4.4

Oba sloupce pocházejí z nových běhů shodného testu. Na každé verzi 20 úrovní × dvě rychlosti vstupu, 186 akceptovaných tahů na jeden průchod. Žádné pomůcky, každá trasa vyhrála. Pro každou úroveň byl zkontrolován shodný sled vozidel. Úrovně, pravidla, volba čekacích míst a modely v obou verzích mají shodné kontrolní součty.

| Metrika | 0.4.3 | 0.4.4 | Cíl | Výsledek |
| --- | ---: | ---: | ---: | --- |
| Současně jedou aspoň dvě auta (%) | 0 | 36,781 | ≥ 30 | splněno |
| Nikdo nejede (%) | 39,788 | 33,943 | ≤ 20 | nesplněno |
| Všechna auta stojí a pohybuje se loď nebo rampa (%) | 37,403 | 32,765 |  |  |
| Nečinnost jen do posledního nalodění (%) | 34,021 | 24,293 |  |  |
| Souběh při přísnější hranici 0,5 jednotky/s (%) | 0 | 34,135 |  |  |
| Průměrná úroveň včetně odplutí (s) | 41,354 | 18,678 | ≤ 26 | splněno |
| První úroveň včetně odplutí (s) | 17,683 | 8,3 | ≤ 9 | splněno |
| Průměrná úroveň do posledního nalodění (s) | 37,739 | 16,297 |  |  |
| První úroveň do posledního nalodění (s) | 14,067 | 5,933 |  |  |
| Klepnutí → rozjezd: medián (s) | 3,7 | 0,033 | ≤ 0,5 | splněno |
| Klepnutí → rozjezd: 90. percentil (s) | 21,967 | 4,45 |  |  |
| Špička zatáčení jednotlivé cesty: medián (°/s) | 311,205 | 257,174 |  |  |
| Špička zatáčení jednotlivé cesty: 90. percentil (°/s) | 687,669 | 320 |  |  |
| Největší naměřené zatáčení (°/s) | 983,086 | 320 | ≤ 320 | splněno |
| Výměna lodě u téhož mola: medián (s) | 6,968 | 4,5 |  |  |
| Nejvyšší okamžitá rychlost (jedn./s) | 3,055 | 4,5 |  |  |
| Nejvíc současně jedoucích aut (auta) | 1 | 7 |  |  |

**Proč nebyl splněn limit nečinnosti.** Z 33,943 % všech snímků bez pohybu aut jich 32,765 procentního bodu připadá na čas, kdy loď připlouvala nebo odplouvala, včetně animace rampy. Po posledním nalodění zbývá přibližně 2,381 s na odplutí a doběhnutí scény. Ani vypuštěním celého závěru na 20 % nedojdeme: před posledním naloděním stojí všechna auta 24,293 % času. Test sleduje souběh stavů, ne příčinu každého jednotlivého zastavení.

**Metoda.** Headless Chromium 151.0.7922.34, skutečná třída HarborScene a originální modely GLB. Jde o čas herní simulace v krocích 1/60 s, nikoliv o měření FPS ani odezvy fyzického telefonu. Vstupy volají produkční pravidla a plánovač scény přímo. Test neměří zpoždění mezi fyzickým dotykem a událostí prohlížeče. Spouštíme první příkaz v čase 0 a další přesně každých 0,8 s; odezva na rozjezd se měří zvlášť při 1,5 s. Čas úrovně v hlavní tabulce končí až po doběhnutí všech animací včetně posledního odplutí. Časy rozjezdu měří vodorovný posun středu vozu na vozovce přes 0,00001 jednotky za snímek; stojící rozsvícené auto, houpání karoserie ani vůz převážený lodí se nepočítají. Souběh a nečinnost jsou vážené počtem snímků v celém průchodu, ne aritmetickým průměrem procent úrovní. Percentily metodou nejbližšího vyššího pořadí. Časy neprokazují zábavnost ani lidské reakce.

Detail po jednotlivých úrovních: [metrics-porovnani.csv](metrics-porovnani.csv). Surová měření včetně hashů, časů pohybu, pořadí aut a per-level počtů snímků: [0.4.3](metrics-043.json) / [0.4.4](metrics-044.json). Reprodukce: z adresáře postcard s nainstalovanými závislostmi, Playwright a prohlížečem spusťte `QA_CHROME=... QA_TAG=043 QA_ROOT=/cesta/k/28a8722/postcard node tests/campaign044/metrics.mjs`, poté `QA_CHROME=... QA_TAG=044 node tests/campaign044/metrics.mjs` a `node tests/campaign044/metrics-compare.mjs`.
