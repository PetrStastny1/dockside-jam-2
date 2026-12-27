# Dockside Jam 0.4.1: první kapitola

Tato etapa upravuje pouze úrovně **1–20** ve vydané kampani. Identifikátory a indexy všech 100 úrovní zůstávají stejné. Datové záznamy úrovní 21–100 i jejich tříhvězdičkové cíle se shodují s archivem 0.4.0. Opravené vizuální značení nebo tlačítka se jako součást společného rozhraní mohou zobrazovat i v původních dalších kapitolách.

## Jak číst tabulku
**Dockside-Jam-0.4.1-20-urovni.csv** je tabulka s oddělovačem středník a desetinnou čárkou; připojená **balance-20.json** obsahuje přesnější výsledky, úplný vítězný postup pro každý level a původní hodnoty.
- Náhodný hráč vybírá s rovnou pravděpodobností ze všech přípustných aut.
- Jednokrokový hráč vybere s rovnou pravděpodobností z aut, která mohou **právě teď sama na loď**. Jestli žádné takové auto nemá, zvolí rovnoměrně přípustný odjezd do čekárny. Není to dřívější „opatrný“ robot: nezkoumá další tah, nepoužívá uložené řešení a nepreferuje nejvíc uvolněných aut. Automatické nástupy jiných aut z čekárny nepočítá jako přímý tah hráče.
- Neúspěšné klepnutí nic nezmění. Bez časového omezení je výběr z platných aut ekvivalentní opakovanému náhodnému výběru ze všech aut až do platného tahu. Obě strategie hrají bez nápovědy, odtahu, návratu a místa navíc.
- Nejde o odhad ze vzorku. Sečteme všechny větve od každého dosažitelného stavu do výhry/prohry a podle příslušné strategie zprůměrujeme jejich výsledky. Každý platný tah odebere právě jedno auto, takže graf je konečný a neobsahuje cykly. Nezávislý bitový model propočte totéž bez volání herní logiky; absolutní tolerance shody je 0,0000000001. Procenta v CSV jsou zaokrouhlená, hranice pásem jsou kontrolovány zvlášť. Nejde o výsledky lidí.
- Počet aut je zároveň dolní mez délky řešení: jeden vstup vypraví přesně jedno. Skutečné přehrání vítězného postupu s tolika vstupy tuto mez dosahuje, takže jde o nejkratší řešení. Navíc pro každou úroveň počítáme skutečné minimum zastávek v čekárně, nikoli odhad podle počtu aut; tento samostatný cíl určuje čisté tři hvězdy.
- Výjimka pro zkoušky má přednost před běžným pásmem: 10. úroveň potřebuje alespoň 40 % jednokrokových výher, 20. mezi 15 a 30 %. Každý řádek se testuje zvlášť; průměr nemůže překrýt problematický level. Pravděpodobnost přechodu mezi dvěma po sobě jdoucími běžnými úrovněmi nesmí klesnout o víc než 25 procentních bodů. Výjimkou je pouze vstup do zkoušky. Úrovně 8–20 mají na vybrané vítězné trase alespoň dvě rozhodnutí s alternativou, po které už nelze vyhrát bez pomoci. To je jiná vlastnost než okamžitá prohra.
- Výsledky nerozhodují o vnímané obtížnosti nebo zábavnosti. Příklad: preferování okamžitého nástupu někdy přehlédne výhodné uvolnění cesty pro klíčové auto; pak může mít náhodný hráč na jednotlivém levelu lepší výsledek než jednokrokový.

## Rytmus kapitoly
Jeden výklad, pak bez nápovědy: směr 1→2, klíč se zámkem 3→4, rezervace 5→6. Úrovně s první ukázkou nemají **žádný** dosažitelný prohraný stav, a to ani při odchýlení od ukázky. Klíč předává signál až při skutečném nástupu na druhém molu, nikoli již při odjezdu z parkoviště. Rezervace je jiné pravidlo než otevření rampy. V této kapitole nekombinujeme rezervaci a zámek na jedné úrovni: naráz jsou vidět nejvýše dva druhy značek. Na konci přichází zkouška, v níž se plánuje pořadí při dvou čekacích stáních.

Míst ubývá jen dvakrát: první část má čtyři, prostřední tři a závěrečná dvě. Šrafované **zákazy parkování** mění obrys obsazeného parkoviště, nejsou to kolizní zdi: po prázdném asfaltu se smí jet. Na zakázaném stání nezačíná žádné auto; validátor odmítne obsazené nebo mimo mřížku ležící stání. Mezi úrovněmi se mění počet vozů (6 až 12), počet barev (2 až 4), tvar obsazení, směr výjezdu, umístění otvírajícího auta, rezervace a skladba obou plavebních řádů.

## Přívoz aut v další kapitole (pouze návrh; čeká na schválení)
Po schválení může mít příchozí loď na palubě auta, která zaberou **předem konkrétně označená** volná místa. Už před výběrem tahu musí být vidět barva i cílové stání příchozího auta. Příjezd tvoří deterministickou část změny stavu: ověřit bezpečnou vykládku, neblokovat loď na vodě, respektovat směr budoucího výjezdu a nekolidovat s právě najíždějícími auty. Řešitel by musel zahrnout nové auto i fázi jízdního řádu, animace by vyžadovala průběžnou kontrolu těles během pohybu. Do současných 20 úrovní ani do dat kapitol 2–5 jsme tuto změnu nezařazovali.

## Reprodukce
Ve složce postcard spusťte:
1. `node tests/campaign041/select.mjs`: pevné návrhy obrysů, témat a kapacit; deterministický průzkum směrů a jízdních řádů. Vybraná korekce kvůli ověřenému průjezdu je zapsaná v selected-repairs.json.
2. `node tests/campaign041/install.mjs`: vloží pouze první kapitolu; při odlišné pozdější kampani raději skončí s chybou.
3. `node tests/campaign041/verify.mjs`: propočet nezávislým modelem a produkčními pravidly, porovnání první kapitoly s uloženými výsledky a kontrola nezměněných dat po 20. úrovni. Pouze při **vědomé změně dat** použijte `--write` pro nové důkazy a hvězdné cíle.
