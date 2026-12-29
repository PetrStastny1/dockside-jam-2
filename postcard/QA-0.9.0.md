# Dockside Jam 0.9.0 – nová pravidla (náhled, nesloučený PR)

Výchozí stav: main 80636c9 (0.8.1), původní 0.8.0 zadání. Změny jsou oddělené, první 20 úrovní mají identická data. Žádné nové modely, hudba, externí assety či placené služby; nové značky jsou původní vektorové kresby v kódu.

## Mechaniky
- 21: **Expres**: označené auto nesmí do P, čeká na dostupné místo na správném trajektu.
- 41: **Dvojice**: po prvním musí v bezprostředně dalším tahu odjet druhé. Uvolni cestu oběma předem.
- 61: **Přílivové okno**: poslední bóje rezervuje tah pro auto s vlajkou; nepočítá se skutečný čas.
- 81: **Rovnováha**: počet vyslaných aut ze dvou skupin se smí lišit nejvýš o jedno.
Každá novinka má názornou první desku, dvě procvičení, pak kombinace a zkoušky. Zakázaný tah nic nestojí. Pravidla jsou čisté filtry stávajících fyzických přechodů; nemění dráhy, velikosti karoserií ani čas trajektů.

## Naměřená přesná obtížnost
| Úrovně | Náhodné výhry | Pozorný model |
|---|---:|---:|
| 21–40 | 17,09 % | 86,60 % |
| 41–60 | 9,82 % | 83,18 % |
| 61–80 | 5,81 % | 80,71 % |
| 81–100 | 3,30 % | 76,84 % |

Náhodná strategie volí jednotně z legálních tahů; pozorná využívá viditelné informace a omezený dvoutahový pohled dopředu, nikoli uložené řešení. Čísla jsou přesné pravděpodobnosti přes rozhodovací graf, ne lidská měření. Úvodní 21/41/61/81: 25,00/11,46/9,11/4,17 %. Zkoušky 40/60/80/100: 11,11/5,21/4,38/1,97 %. Po těžké desce následuje lehčí v šesti ze sedmi přechodů i pro náhodný model; L80→81 je o 0,22 p.b. těžší pro náhodného, ale 73,35→82,02 % pro pozorného.

Při prvním QA nebyl expres na L22–40 skutečným rozhodnutím. Následně jsme změnili jízdní řády a znovu vystavěli tyto desky. Finální nezávislá kontrafaktuální kontrola: 365 skutečných strategických pastí v 78/80 nových deskách. Bez nové pasti jsou jen bezpečné úvody L41 a L81. Všech 80 zadání unikátních, sousední desky se liší v souhrnu počtu aut/lodí/P a mechanik. [Tabulka 21–100](evidence/nova-pravidla/urovne-21-100.md), [CSV](evidence/nova-pravidla/urovne-21-100.csv), [důkaz pastí](evidence/nova-pravidla/decision-audit.json).

## Ověření
Finální přesný živý řešič: 100 kampaň + 60 běžných denních + 60 pokročilých denních variant = 220. 13 852 stavů, 28 494 hran. Pro pokročilé daily je novinka dostupná až po výuce; pravidlo je připnuté na daný den/pokus. Stávající hvězdy a mince zůstávají. Náhled má samostatný klíč postupu a lze přímo zvolit `?level=N`. Ostrá verze parametr ignoruje.

Další výsledky technické kontroly se doplní po ukončení běhů na finálním sestavení. Nevydávat za ověření dříve, než jsou skutečně hotové.

Samostatný bitmask/flattened-seat oracle, s pomocí (odtah a extra bay v obou pořadích): 220/220 vyhratelných, 209 248 stavů, 443 861 dispatchů + 160 046 odtahů, 67 290 extra bay přechodů. Všech 603 907 pohybových payloadů identických s 0.8.1 jádrem nad odpovídající fyzickou pozicí. Všech 220 má nezávislého svědka 3 hvězd bez pomoci. 100 roundtripů profilu zachovalo mince/hvězdy. [Důkaz](evidence/nova-pravidla/independent.json).

České a anglické vysvětlení všech dosažitelných proher v pomocném logickém grafu: 166 663 stavů, 12 227 proher, 5 645 proher nových pravidel, vždy existující označené auto a ověřené pravidlo. [Důkaz](evidence/nova-pravidla/loss-states.json).

První celý `npm run test:forward` na finálních datech **neprošel**: chyběl jediný certifikát L61 (g120/0/w2, maska 9505004). Reprodukce: drive c3_0, c2_0 → lost, extra bay zůstane lost, odtah c0_1, drive c0_0, c1_2. Historický certifikátor nepokryl nákup místa následovaný odtahem z koncového stavu. Doplněna úplná closure pomůcek u L61; pouze jeho alokační policy změněna, data a obtížnost shodné. Cílená opakovaná kontrola: 2 241 stavů, 5 156 povolených přechodů, 471 extra bay, 972 odtahů, 1 568 povinností pokryto (1 558 přímých + 10 složených), chybějících 0, neplatných alokací 0. [Regrese L61](evidence/nova-pravidla/aid-closure61.json). První neúspěšný výsledek ponechán v evidenci, celý test znovu spuštěn.
