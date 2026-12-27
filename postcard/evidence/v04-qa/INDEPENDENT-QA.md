# Nezávislá kontrola Dockside Jam 0.4

**Rozhodnutí:** Milník s deseti úrovněmi je hratelný; všech 100 konečných úrovní jsme také dohráli bez pomůcek. Technické měření není test zábavnosti. Před obchodním podáním bych dal hru pěti novým hráčům a testoval na fyzickém iPhonu se Safari.

## Co jsme opravdu hráli

- Chromium 159.0.8154.112, původní 3D modely, shodná kamera. Čistý nový profil bez rekordů a peněz. Během úplného průchodu jsme neposouvali úrovně přímo, nenastavovali výhry a nevolali funkci pro provedení tahu. Body na obrazovce jsme vybírali nativními událostmi myši a po výsledku klikali na Další. Řešení od ověřeného solveru reprezentuje ideální pořadí, nikoli chování člověka.
- **1 109 kliknutí na auta, 100 po sobě jdoucích výher, 300/300 hvězd.** Opravdu se načetlo finále a profil měl záznam každé úrovně. Každý zvolený tah má skutečný výjezd čumákem, ostatní auta nezmizí. Nikde se nepoužil náhradní teleport po selhání plánovače. V tomto průchodu jsme nenakupovali. Konečný zůstatek 3 465 mincí není totéž jako výsledkové skóre.
- Měření fyziky používá pevné kroky herních hodin 1/30 sekundy, což umožňuje prověřit i pohyb mezi kliknutími. Nevypovídá o skutečných FPS, době přemýšlení ani o tom, zda hráči dobrovolně pokračují. Zvlášť jsme hráli s běžnými nepozměněnými hodinami na veřejně určeném sestavení bez vývojářských funkcí.
- První 10 úrovní samostatně: 101 nativních dotykových akcí, 11 929 vzorkovaných kroků, 302 367 dvojic aut. Nejmenší rezerva mezi obálkami celých aut byla 0,0320 jednotky světa; mezi obálkou auta a okrajem rampy 0,01075. Využití dvou rychlých klepnutí, nákup prvního laku po 2. výhře i návštěva denních misí skutečně prošly. U auta s blokovaným čumákem byl identifikován reálný blokující soused a počet tahů i peněženka zůstaly stejné.
- Prostřední a poslední zkouška dostaly navíc podrobnou kontrolu skutečnými dotyky a měřením geometrie. Tentokrát byla úroveň otevřena přímo; tento průchod se **nezapočítává** do počtu 100 postupných výher. L50 a L100: 2 948 vzorků, 101 188 dvojic, žádný překryv ani předčasně připsané auto. Nejmenší rezerva aut 0,01485; rampy 0,02691.
- Samostatný test vody u prvního přístavu: každý relevantní pixel obálky skutečného trupu ve vodní hladině proti původní masce moře. 10 695 218 pixelů, žádný zásah do tmavé pevniny, žádné protnutí trupů.
- Šest požadovaných rozlišení: na přesném **desetiúrovňovém produkčním** balíčku na normálních herních hodinách ověřena dostupnost ovládání, dvě po sobě jdoucí rezervace, návrat tahu, restart, pauza, čeština a návrat uložené pozice. Dvě dřívější kontroly aktivního reloadu ve SwiftShaderu přesáhly 30s limit testovacího ovladače. Se softwarovým Mesa Chromium byl ověřen nový pokus uprostřed jízdy: oba uložené tahy se po obnovení načetly po 8,15 s na sdíleném testovacím stroji. Není to typická doba načtení na telefonu.

## Nezávislá kontrola obtížnosti a voleb

Původní 0.3.0: přesným rozborem 183 stavů vyšlo **58,1146 %** úspěšných náhodných her. Nezávislý průchod skutečnými pravidly 0.4 proti datovému modelu autora úrovní prošel 13 660 mezistavů, 30 770 přijatých hran a 40 668 bezplatně odmítnutých klepnutí. Modely souhlasí do zaokrouhlení výstupu: rozdíl pod 0,000051 procentního bodu. Každá vítězná cesta je optimální v počtu tahů: jeden tah vypraví přesně jedno zaparkované auto a všechna musí odjet.

| Skupina | Průměr náhodného | Nejlepší náhodná šance v úrovni | Opatrný bot, průměr |
|---|---:|---:|---:|
| 1–5 | 100 % | 100 % | 100 % |
| 6–20 | 26,48 % | 50,00 % | 82,72 % |
| 21–100 | 10,05 % | 17,10 % | 76,18 % |

Každá desátá zkouška je po zaokrouhlení nejvýše na 3,70 % náhodných výher. Od 8. úrovně má každá mapa minimálně dvě doložená rozhodnutí na jedné vítězné cestě, kde též existoval svůdný, ale prokazatelně prohrávající tah. Smyslem návnady je okamžité nalodění, skutečně otevřená cesta jinému autu nebo barva příští lodi; pouhé množství zablokovaných klepnutí jsme nepočítali.

## Kritické výhrady

1. **Přístav vypadá jako stejná původní scéna, ne jako nově navržené menu.** To je úmysl. Ve velmi širokém okně zůstává hra úzkým portrétním výřezem; na 844×390 tedy detaily poznám hůř než při hraní na výšku. Vytvořená úroveň není sázka na efektnější grafiku, ale na odlišné rozhodování.
2. **L3 má opravdovou spojitost mezi moly**, ale test s botem neprokáže, že hráč bez vysvětlení sám pochopí, proč značka právě otevřela protější loď. Při lidském testu bych hlavně sledoval jeho první volbu těsně po změně signálu. U pozdějších lodních lístků totéž platí pro pořadí konkrétních sedadel.
3. **Pozdní hra dokáže být rychlejší než požadovaná minuta.** Posledních 80 úrovní při téměř souběžném odeslání nejlepších známých tahů: 29,23–69,63 s herních hodin do dojetí všech plaveb; medián 51,53 s. Prvních pět: 11,23–32,13 s, medián 24,03 s. Jde o čas pohybu při ideálním řízení, ne změřenou délku živého hraní. Uměle čekat na odjezd dalšího trajektu by nedělalo hru lepší.
4. **Jízda a pomocníci:** neasistovaná kampaň má všechny vybrané trasy vozovkou dopředu. Ze 30 693 různých přípustných geometrických situací běžných vozů nevybrala ani jedna couvání v parkovišti. U koupeného dodatečného stání se takový manévr po úvodním skutečném výjezdu použil v 1 212 z 64 097 různých geometrických situací (1,89 %); nejde o otočku na místě ani o pravděpodobnost jednotlivého tahu. Z 202 824 možností odtahu nebylo možné bezpečně naplánovat 77, a proto nejsou nabídnuty ani zpoplatněny. Viz přesný výstup testu výběru fyzických tras místo extrapolace z běžného průchodu.
5. **Neověřeno:** skutečný iPhone/Safari, srozumitelnost houkačky z jeho reproduktoru, plynulost na fyzickém telefonu, lidská zábavnost/retence a schválení portálem. Přesná data EBU R128 patří k samotnému nahranému zvuku, nikoli k hlasitosti fyzického telefonu.

## Ověřitelné soubory

- `phase1/native-touch.json`, `phase1/hulls.json`, `phase1/active-reload/report.json`, `phase1/final-mesa/report.json`.
- `final/core-independent.json` (100 úplných svědků a lákavé pasti), `final/native100/report.json` (100 nativních výher), `final/geometry/report.json` (detailní snímkový dohled).
- Testy v `postcard/tests/v04-qa-{rules,browser,tour,production}.mjs`. Produkční sestavení neobsahuje jejich diagnostické rozhraní. Snímky z čistého produkčního balíčku nejsou výtvarný návrh.

## Závěrečná zkouška všeho ve zveřejňovaném balíčku

Přesný distribuční JavaScript `index-b6guGejp.js`, SHA-256 `c32ae8d16fe25fb6bebdf3694ca39b366d2db80e2126aa177e8260a2ba964ee1`, CSS `index-BKTB8fMc.css`. Celkem **18/18 černoskříňkových kontrol prošlo**, žádná chyba v konzoli ani externí zdroj. Žádné diagnostické rozhraní v globálních objektech hry. Prohlížeč Chromium 159, softwarový vykreslovač Mesa, normální čas. Všechny přístupné ovladače byly ve všech šesti zadaných rozměrech dosažitelné a jejich plochy měly nejméně 44 × 44 CSS px. Skutečné klepnutí, myš, Esc, pauza, restart, krok zpět, samostatné nastavení a přepnutí jazyka prošly. U skutečných dat se neprováděla žádná změna: do prázdného samostatného testovacího profilu byl vložen příklad 0.3.0 se 3 hvězdami, 1140 body a 7 tahy. Přes opakované načtení zůstaly originál, historický rekord, nastavení i odemčený přístup k druhé úrovni zachované. Neplatnou rozpracovanou kolonu nová hra nespustila. Surová měření a hash sestavení: `final/production/report.json`; portrét a obraz na šířku ve stejném adresáři.

Další nezávislá kontrola výběru mechaniky spočítala průměry přímo ze 144 zaznamenaných zkoušek pravidlových variant. Na shodné množině 32 ze 48 desek, která šla vyřešit ve všech třech verzích, byly náhodné výsledky 63,71 % (fronta), 63,02 % (jmenovitá místa) a 57,42 % (signál pro protější molo); opatrný bot dosáhl 91,06 %, 93,65 %, resp. 84,81 %. Nejde o porovnání lidské zábavnosti.
