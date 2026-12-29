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


Samostatný bitmask/flattened-seat oracle, s pomocí (odtah a extra bay v obou pořadích): 220/220 vyhratelných, 209 248 stavů, 443 861 dispatchů + 160 046 odtahů, 67 290 extra bay přechodů. Všech 603 907 pohybových payloadů identických s 0.8.1 jádrem nad odpovídající fyzickou pozicí. Všech 220 má nezávislého svědka 3 hvězd bez pomoci. 100 roundtripů profilu zachovalo mince/hvězdy. [Důkaz](evidence/nova-pravidla/independent.json).

České a anglické vysvětlení všech dosažitelných proher v pomocném logickém grafu: 166 663 stavů, 12 227 proher, 5 645 proher nových pravidel, vždy existující označené auto a ověřené pravidlo. [Důkaz](evidence/nova-pravidla/loss-states.json).

První celý `npm run test:forward` na finálních datech **neprošel**: chyběl jediný certifikát L61 (g120/0/w2, maska 9505004). Reprodukce: drive c3_0, c2_0 → lost, extra bay zůstane lost, odtah c0_1, drive c0_0, c1_2. Historický certifikátor nepokryl nákup místa následovaný odtahem z koncového stavu. Doplněna úplná closure pomůcek u L61; pouze jeho alokační policy změněna, data a obtížnost shodné. Cílená opakovaná kontrola: 2 241 stavů, 5 156 povolených přechodů, 471 extra bay, 972 odtahů, 1 568 povinností pokryto (1 558 přímých + 10 složených), chybějících 0, neplatných alokací 0. [Regrese L61](evidence/nova-pravidla/aid-closure61.json). První neúspěšný výsledek ponechán v evidenci, celý test znovu spuštěn.

**Opakovaný finální `npm run test:forward` PASS (exit 0)**: 243 673 dosažitelných stavů, 670 522 legálních hran, 161 316 odtahových možností a 58 427 extra-bay možností; 191 239 geometrických povinností (182 345 přímých + 8 894 složených), chybějících 0, neplatných alokací 0. Banka 2 963 trajektorií / 438 796 bodů, 1 074 185 časových vzorků 120 Hz, 13 421 porovnání plánovačů, shoda s původním bezeztrátovým kódem. [Certifikát](evidence/nova-pravidla/forward/route-coverage.json). Parametry pohybu, modely, banka a obrázky přístavů neměněny.

**`npm test` PASS (exit 0)**: původní testy nad přesným snapshotem 0.8.1; nový živý blok 31/31 unit tests, nezávislý a živý řešič. Po úpravě L61 samostatně prošla regrese celé jeho pomocné closure a opakovaný kompletní `test:forward`.

**Skutečné pohyby:** 2 020 seedovaných her v 100 finálních konfiguracích, 20 na úroveň (40 L61), 1 135 176 kroků 60 Hz a 13 810 povolených vstupů skutečnými GLB pick kontrolami. 0 odmítnutých, kontaktů, předčasných vjezdů na rampu nebo couvání nad 0,0001 (max 0,00004909 jednotek). 607 odtahů, 971 extra P, 456 undo, 435 restartů. Započtena jen nezměněná konfigurace a finální opakování, nikoli neúspěšný prototyp L81. [Metoda](evidence/nova-pravidla/traffic-method.md).

**Prohlížeč:** 27 výher v řadě 19–45 z čistého preview profilu při 390×844 (touch) a 1366×768 (mouse), 299 akceptovaných tahů na profil, 598 celkem, bez konzolových chyb, externích požadavků nebo zápisu do ostrého save klíče. Solverem asistovaný průchod skutečnými UI vstupy; kvůli zatížení CPU byly pro tento konkrétní test vynechány WebGL draw calls, rendering ověřen samostatně nativními snímky. [Telefon](evidence/nova-pravidla/browser/levels-19-45-390.json), [počítač](evidence/nova-pravidla/browser/levels-19-45-1366.json).

## Nezávislá kritika a její změny
- L21: jasný první tah, ale původně zákaz P klamal umístěním mezi loděmi. Nově nad skutečným P na asfaltu.
- L41: číselné označení dvojice bylo zakryté kroužkem; nové závorky jej neblokují a po odjezdu prvního trvale zvýrazní bezprostředního následníka. L42/43 mají ověřené situace s volnou dvojkou před jedničkou.
- L61: původní tečky opticky mířily na nesprávnou loď. Nově čítač u označeného auta a tečky ke skutečnému blokátoru. Při dotyku kritik pozoroval 3→2 a správnou barvu lodi.
- L81: nejvýraznější nové plánování. Značky původně vypadaly jako číslice nebo přidělení k molu. Nové dvě siluety zboží odpovídají miskám, po tahu se převáží váha a zvýrazní potřebná skupina. Kritik ověřil při skutečném dotyku. L82 a L83 obrací geografii skupin.

Kritik by pokračoval po 21, 61 a 81; L41 hodnotí slaběji, protože jednička fyzicky blokuje dvojku, a pravidlo se plně projeví až v L42/43. Nejsilnější je pro něj vyvažování nákladů. Jde o nezávislé odborné pozorování AI agenta nad reálně spuštěným prohlížečem, nikoli měření lidí, D1 nebo 10 sekund pochopení každým hráčem.

## Nasazení
Source feature branch, bez sloučení. Samostatný Github Pages náhled `docs/nova-pravidla/` v main commitu 4cc8d3c93e5172f4622c1d28a5693c7305dad640 (srovnáním potvrzeno právě 235 přidaných souborů jen v této složce). Produkční `docs/postcard/` a zdroje na main nezměněny. Build 0.9.0 235 souborů 33 583 434 B, JS 3 175 780 B (~892 kB gzip). Separátní save klíč `dockside.jam.nova-pravidla.v1`.

Neověřeno: lidské playtesty, statistická retence, první desetisekundové pochopení dětmi, fyzický iPhone/Android/Safari, reálné FPS a kontrola v portálu. Žádné zveřejnění na portálu ani smluvní schválení.

**Kontrola nasazení:** všech 235/235 veřejných souborů (33 583 434 B) staženo a porovnáno s finálním buildem po bajtech, nula neshod; HTTP 200 na index i JS. [Manifest](evidence/nova-pravidla/public-preview.json).

**Migrace a náhled:** na přesném finálním bundle 12/12 kontrol prohlížeče, zachováno 111 mincí, 60 hvězd, rekordy 20 úrovní; nekompatibilní rozpracovaná L21 bezpečně restartovala; náhled neměnil ostrý profil. [Doklad](evidence/nova-pravidla/profile-browser.json).

**Vizuální důkazy:** osm skutečných nativních screenshotů Chromium, 390×844 a 1366×768, po čtyřech novinkách. Všech osm prošlo optickou a nezávislou pixelovou kontrolou proti vlastnímu GL snímku. [Galerie](evidence/nova-pravidla/teaching/nova-pravidla-snimky.jpg), [jednotlivé snímky a metodika](evidence/nova-pravidla/teaching/).
