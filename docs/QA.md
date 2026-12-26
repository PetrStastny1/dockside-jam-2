# Dockside Jam 2 — nezávislá kontrola prvního přístavu

**Rozsah této etapy:** právě 10 úrovní, nikoli celý plán 480. Nepublikovat na komerčních portálech. Zbývajících 470 úrovní a další přístavy jsou nepovolená druhá etapa. Lidské hodnocení zábavnosti a hraní na skutečném iPhonu/Androidu nebylo provedeno. Výsledky níže jsou měření a odborný odhad nezávislé QA, nikoli schválení portálem. Produkční implementaci vykonal jiný člen týmu.

## Mechanika a řešitelnost

Vlastní vyčerpávající BFS přes každé jednotlivé kliknutí na existující auto, nikoli předem uložené řešení: všech 10 map má prokázaný nejkratší průchod. Žádné omezení vyhledávání nebylo dosaženo. Odstranění kolony přísně snižuje počet vozů; zpětná dosažitelnost výhry je proto spočitatelná ve všech třídách grafu stavů. Do kanonického grafu nejsou přidávány pomocné tahy; neřešitelnost po nevhodném rozhodnutí je zamýšlená, ale pouhé zablokované klepnutí nikdy nemění rozložení/stav. Zpět, jedno místo navíc a případné bezpečné zamíchání nabízejí opravu.

- 843 dosažitelných stavů, 2 647 přijatých jednotlivých kliknutí, 5 938 zablokovaných, 993 zamítnutých pro kapacitu.
- Na každém platném kroku ověřena neměnnost původního stavu, soulad koncového stavu bez/s animačními detaily, přesné zachování vozů a jejich barev napříč parkovištěm, řadou, loděmi a odplutím; nezávisle zkontrolovány jednotlivé souvislé trasy konvojů bez průchodu přes jiná stojící auta či překážku.
- Úroveň 1 má 4 kanonické stavy, ze všech lze vyhrát. První doporučený tap odveze tři auta, naplní trajekt a přidá bonus. Dvě kolony, 2 tahy. Úroveň 6 je oddechová, také bez neřešitelných větví. Hra nikdy nepodmíní výhru reklamou nebo použitím pomoci.
- V samostatných hraničních testech: boční sousednost L vs. diagonální; tap uvnitř kolony s blokovanou vlastní šipkou; plná fronta odmítne celý tah bez jediné změny či částečné jízdy; šesté místo je jednorázové; vrácení historie; automatické FIFO nalodění čekajících vozů po příjezdu trajektu; v naplnění více lodí jedinou kolonou správně dva bonusy; nedeterministická změna stavu se nevyskytla. Přijaté zamíchání je nový fyzicky odlišný stav se skutečně ověřeným průchodem. Pokud bezpečné zamíchání nenajde, nic nepřepíše.

### Obtížnost — 30 000 nezávislých simulací

1 000 pokusů na úroveň a každou ze tří strategií s reprodukovatelnými seedy. Čistě náhodný tap kliká rovnoměrně na kterékoli auto (i zablokované; horní hranice 250 kliknutí); random legal vybírá rovnoměrně z legálních kolon; cílený chamtivý hráč minimalizuje délku čekací řady **po** okamžitém nalodění/odplutí a nemá další plánování. Poslední není tvrzení o chování běžného začátečníka; zná přesný stav po každém možném tahu. Tabulka: úspěšnost bez pomoci/restartu.

| Úroveň | Auta | Optimum (tapy) | Random tap | Random legal | Chamtivý | Neřešitelné stavy |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 5 | 2 | 100 % | 100 % | 100 % | 0 |
| 2 | 9 | 4 | 100 % | 100 % | 100 % | 0 |
| 3 | 9 | 5 | 100 % | 100 % | 100 % | 0 |
| 4 | 13 | 7 | 74.9 % | 81.2 % | 100 % | 2 |
| 5 | 21 | 10 | 24.5 % | 41.3 % | 100 % | 24 |
| 6 | 14 | 7 | 100 % | 100 % | 100 % | 0 |
| 7 | 18 | 8 | 90.9 % | 79.9 % | 75.1 % | 5 |
| 8 | 20 | 8 | 62.6 % | 77.5 % | 100 % | 3 |
| 9 | 24 | 10 | 44.9 % | 61.0 % | 100 % | 22 |
| 10 | 30 | 12 | 21.6 % | 26.8 % | 50.0 % | 81 |

Výpočty autora úrovní (`evidence/level-census.json`) mají další, stochastickou **opatrnou** politiku založenou na viditelné barvě právě přistavené lodi, vyplnění lodi a tlaku fronty bez lookaheadu: L5 47.31 %, L10 42.19 %, běžné L4/L7/L8/L9 80.69/80.70/77.89/71.60 %. Tyto metriky odpovídají cíli zadanému pro opatrného začátečníka, nejsou to lidské úspěšnosti. L5 je v praxi pro zkušenějšího hráče, který rychle počítá frontu, záměrně snazší než pro náhodného. L7 je zajímavá výjimka: slepá optimalizace fronty může odvézt nesprávnou malou kolonu a prohrávat častěji než náhodné kliknutí. L10 nutí plánovat i hráče s jednoduchou heuristikou. Hranice maximálně 10 % náhodných výher od 20. úrovně zde není testována — tato úroveň zatím neexistuje.

Reprodukce: `node tests/qa-fixtures.mjs`, `node tests/qa-audit.mjs`, `node tests/level-census.mjs`. Záznamy ve složce `evidence/qa`, skutečný kód oddělen od renderování.

## Nezávislá grafická kontrola v iteraci

Původní skutečně renderovaný portrét 390×844 odhalil závažné vizuální chyby. Uzavřený horní plášť lodi překrýval palubu; nebylo možné vidět stání pro auta, a lodě vizuálně připomínaly jednolité barevné střechy. Vozidla byla přepálená spekulárním světlem, asfalt téměř stejně světlý jako kamenné molo. Molo končilo daleko nad spodním okrajem a část obrazovky zůstala prázdná pod hladinou. Autor grafiky následně snížil uzavřený trup pod palubu, nastavil tmavší hnědý asfalt, zeslabil světlo, upravil kameru a rozšířil dlažbu do spodní části. Kontrolní iterace potvrdila, že palubní stání jsou viditelná a hierarchie povrchů se zlepšila. Rovněž byla nahlášena příliš dlouhá animace ve slabém software rendereru a neuklizený časový plán animací po undo/restartu; kód časových limitů a resetu byl opraven. Reprodukční pozorování není přeneseno na fyzické telefony.

## Skutečné hraní v prohlížeči a regresní ověření

Nativní interakce v Chromium 159.0.8154.112 (Linux SwiftShader): v plném průchodu od prázdného uložení byla pozice vozidla pouze **čtena** z projekce kamery, kliknutí šlo přes skutečný nativní dotykový vstup prohlížeče v canvasu. Každý rezervovaný tah byl porovnán s nezávislým řešením. Výsledkové okno, tlačítko Next, odemčení, odměny a localStorage fungovaly bez nastavování výsledku. Všech deset úrovní vyhráno v 73 přijatých optimálních tazích, 30/30 hvězd, 911 mincí, jedna truhla a odemknutý Brass trim. Po plném reloadu zůstalo deset záznamů, 911 mincí a série 10 (opakovaný payout/streak byl nalezen při review a opraven). Nulové běhové/konzolové chyby a žádný externí síťový požadavek.

**Metoda a limit rychlého průchodu:** sestavení z téhož zdroje jako výchozí distribuční build, `VITE_QA=1` přidává pouze read-only pozorovatel. Kvůli extrémně pomalému sdílenému software WebGL byla u kompletní série zrychlena pouze prezentační časová osa (20× timestamp `requestAnimationFrame`, vlastní .5s cap zůstal) a vypnuta rasterizace GL* během série tapů a dosedání; logika, raycasting, fyzické rozložení 3D objektů, UI a save beze změny. Grafické překreslení bylo prověřeno samostatnými běhy a skutečnými snímky. Nejde o tvrzení, že jsme v normálním wall-time sledovali animaci všech 163 aut na fyzickém telefonu. Předchozí pokus čistě s reálným vykreslením zvládl první kliknutí i rezervaci, ale pod souběžnou CPU zátěží přesáhl limit čekání. Na aktualizovaných animacích byly první tři úrovně provedeny i při plném vykreslování (4× callback timestamp, žádné potlačení draw calls); plný 10-level QA běh následně dokončil vše. Pozorovatel a přepínání draw calls nejsou součástí produkčního ZIPu.

Další nativní Chromium UI běh, 21 skutečně vykonaných regresí: šesté místo + jedno použití; zpět obnoví kapacitu; shuffle změní rozložení a lze ho vrátit; zablokovaný dotyk nemění stav; plná kolona rezervována jedním tapem ještě během animace; rychlý duplicitní tap nic neopakuje; pauza a nastavení nepřekrývají dvě modální okna; oddělené audio volby + čeština; návrat ze settings do pauzy; syntetické skrytí dokumentu pauzuje, návrat neodpauzuje bez akce; otočení viewportu zachová stav; obnoveno skutečně rozehrané uložení a nové undo; bez SDK není reklamní tlačítko. Browser trace: `evidence/qa/controls/browser.json`. Simulovaný `visibilitychange` je pouze regresní náhrada, nikoli nasimulované výsledky iOS operačního systému.

WPE WebKit 26.5 na Linuxu, skutečný WebGL2 render + nativní pointer vstup v 390×844 a 836×470: PASS. Firefox 153 headless s dostupným SW rendererem neumožnil vytvořit WebGL2 kontext; readiness timeout na skutečném buildu. Výsledek **NEOVĚŘENO pro skutečný Firefox s WebGL2**, nikoli vykázaný PASS. Fyzický Safari/iPhone, Android a tablety nebyly k dispozici. Playwright verzi a kompatibilní grafický backend lze nastavit pomocí `QA_CHROME`, `QA_WEBKIT`, `QA_FIREFOX` env; screenshoty zůstávají skutečné obrázky plátna/HTML, nikoli překreslené návrhy.

Důkazy: `evidence/qa/full-ui/browser.json`, `evidence/qa/compat/browser.json`, `evidence/art/level-5-*`; srovnání s nezměněnou předlohou `evidence/qa/comparison-390x844.png`, `comparison-1280x720.png` (fotografie z testovacího profilu L5). Příkaz `VITE_QA=1 npx vite build --mode preview --outDir evidence/qa/build` následovaný `node tests/qa-browser.mjs --build=evidence/qa/build --engines=chromium --fast=20 --fastdraw=1 --replayonly=1`; samostatná kontrola bez akcelerace: `--fast=1 --replay=0 --controls=1`. Rozsah před fyzickým testem: pouze úsudek experta, ne výsledek od člověka. Při srovnávané grafice použijte `python tests/qa-reference.py`.

### Poslední kritika a oprava orientace

První předávací kandidát po úpravě portrétu měl sice v landscape viditelné všechny objekty, ale výrazně nesplnil záměr: hrací parkoviště zabíralo na 1280×720 pouze přibližně 290×225 px a většina obrazovky byla prázdné moře. QA požadovala novou kompozici. Autor scény změnil jedinou ortografickou kameru v režimu na šířku na azimut −78° (−60° při užším poměru), vypočítal projekční obálku obou trajektů, řady a parkoviště. Poslední **skutečně renderovaný** 1280×720 snímek již ukazuje oba trajekty na levé straně, řadu uprostřed a plné parkoviště vpravo, přibližně 590×450 px, bez převodu na plochou 2D kresbu. Při portrétu zůstává vertikální kompozice podle předlohy. Zvětšené modely, čitelné sloty na obou lodích a páté stání na palubě jsou viditelné v obou srovnávacích snímcích. Tento rozdíl je doložen reálnými obrázky, nikoli slibem.

**Odborný úsudek (nikoli data od hráčů, schválení portálem nebo přesné srovnání fotorealismu):**

| Oblast | /10 | Poslední pozorování |
|---|---:|---|
| První dojem / portrét | 8 | Jedna čitelná scéna, sytá auta, kontrastní hnědý asfalt, loď viditelně otevřená, okamžitě hratelné L1. |
| Kompozice na šířku | 8 | Upravená kamera využívá šířku; auta výrazně větší. Už při nejkratším viewportu se k sobě středy aut přibližují, vhodné prověřit na skutečném telefonu. |
| Výtvarná věrnost předloze | 7 | Kresba je vlastní stylizovaná hra s reálnými 3D modely, nikoli kopie detailní realistické ilustrace. Moře je zjednodušené pruhované, auta působí jako lesklé hračky a budovy jsou jednodušší; stále prostor pro detailní textury, stíny a animaci pobřeží. |
| Hlavní nápad a první minuta | 7 | Velká kolona vyplní loď jedním tapem, bez penalizace chybných dotyků; čekající auta jedou sama. První hra je úmyslně jednoduchá. Od L5 prokazatelná nejistota náhodných voleb. Nápad se sousedními auty ani trajektem není sám o sobě světový unikát (viz průzkum konkurence). |
| Pravidla / řešitelnost | 9 | Atomické deterministické transakce, výpočet plného grafu všech 10 map, žádná skrytá ztráta vozidel, opakovaný uložení bez dvojí odměny. |
| Komerční připravenost této etapy | 6 | Prvních 10 úrovní je vhodných pro schvalovací hru. Dlouhodobá různorodost 24 přístavů, cíle od L20, lidská zábava/retence, výkon fyzických telefonů a portálové SDK v jejich prostředí neověřeny. |

Před případným rozšířením testovat bez vysvětlování s pěti novými hráči na skutečném telefonu: čas k prvnímu úspěšnému tapu, zda chápou boční propojení kolony a výjezdovou šipku; zda správně předvídají páté čekací místo a příjezd další lodi, zvládnou L5 bez nahodilého šťouchání, chtějí pokračovat/vyřešit znovu a rozumějí bonusu. Zaznamenat náhodně trefené jiné auto, vizuálně nečitelný směr, zpětnou vazbu bez zvuku, držení jedním prstem, výkon a průběh otočení telefonu. Bez instrukcí a bez kontaktování lidí v této etapě. Lidská hodnocení nejsou k dispozici; technická funkčnost neprokazuje zábavnost.

### Poslední rozložení – všech šest požadovaných rozměrů

Skutečná scéna L5 (21 aut, náročnějšího šachovnicového rozložení) byla otevřena pomocí lokálního výhradně QA profilu. Stejná instance aplikace byla postupně změněna na všech šest rozměrů. Žádné centrum auta neleželo mimo viewport ani pod aktivním HUD tlačítkem; žádné zobrazené aktivní HUD tlačítko nebylo oříznuto nebo menší než 44×44 CSS px. Ve všech šesti byla skutečně odeslána nativní dotyková událost na zablokované auto; stav zůstal shodný. Nejmenší naměřené vzdálenosti mezi středy dvou zaparkovaných vozidel (nikoliv skutečný rozměr hitboxu):

| Viewport (CSS px) | Nejmenší vzdálenost středů |
|---|---:|
| 360×640 | 43.41 px |
| 390×844 | 53.73 px |
| 844×390 | 38.94 px |
| 836×470 | 46.92 px |
| 1280×720 | 71.88 px |
| 1920×1080 | 107.83 px |

V nejnižším landscape 844×390 může být rozpoznání těsných aut náročnější; samotná čísla neověřují ergonomii skutečného prstu. Toto je matice jedné reprezentativní úrovně, ne tvrzení o 60 jednotlivých scénách, ani měření fyzického zařízení. Skutečné snímky v `evidence/art`, repro `node tests/qa-viewport.mjs <QA build>`, detail `evidence/qa/viewport/viewport.json`.

Dodatečné ověření po poslední změně kamery: v 836×470 byla nativním dotykem spuštěna legální kolona, reálný výsledek shodný s logickým modelem (PASS). Nula konzolových/běhových chyb či externích requestů v tomto posledním scénáři. Hodnota `metrics()` ve zvoleném okamžiku L5: 182 draw calls/169 199 trojúhelníků v 390×844, 256 draw calls/178 155 trojúhelníků v 836×470 a 1280×720 při DPR1, nikoli nová měření rychlosti.

Poslední přesný produkční náhled `index.html SHA256 c5a65535520700683cfa1a52c11902bdee9fe70c5425b18b8f66bbe00d48070b` byl rozbalen a spuštěn bez QA hooku na skutečném Chromium touchscreen emulovaném 390×844; oba veřejné dotyky na auta, zobrazené lodě, Bon voyage, tři hvězdy, +91 mincí a přechod na L2 PASS. Podmínky tohoto testu softwarového WebGL (běžel v době grafické kontroly; není telefon): 4 010 ms od prvního vstupu k logické změně HUD, 14 814 ms od druhého úderu do výsledku, 41 296 ms od načtení po výsledek. Nejde proto o prokázaný cíl rychlé odezvy nebo fyzické hratelnosti do 10–20 sekund. Viz přesná metodika a časy `docs/evidence/production-native-smoke.json`; samostatné časové měření ve volnějším okně je ve výkonovém reportu platformního agenta. Funkčně se první úspěch dosahuje jediným tapem, užitná odezva na reálném telefonu musí být změřena.
