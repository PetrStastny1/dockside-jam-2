# Dockside Jam 0.4: tabulka a ověření kampaně

100 úrovní, 5 kapitol po 20. Čísla jsou pravděpodobnosti z kompletního rozhodovacího stromu, nikoli odhad z malého vzorku. Při každém úspěšném tahu odjíždí právě jedno auto. Počet aut je proto dolní mez i skutečné optimum: pro každou úroveň byl projit doložený výherní sled bez pomůcek.

**Náhodný hráč** vybírá rovnoměrně mezi legálními tahy. Jestliže místo toho rovnoměrně klepe na všechna zbylá auta, neplatná klepnutí nic nemění, takže pravděpodobnost výsledku bez časového limitu je stejná. **Opatrný začátečník** vybírá v 90 % rovnoměrně mezi nejlépe vypadajícími tahy, v 10 % náhodně mezi všemi legálními. Přiděluje body za přímý nájezd na loď (+6), dokončení lodi (+3), využití konkrétní místenky (+2), zpřístupnění dalších aut (nejvýše +2); při odjezdu do fronty dává bod za barvu následující lodi. Nevidí výherní řešení. Další sloupce v CSV: čistě chamtivý robot, dvoutahový plánovač a dokonalý řešitel.

**Past** je rozcestí na konkrétní výherní trase, kde jiný legální tah nemá vůbec žádné dokončení. Musí také působit užitečně: ihned nalodí, otevře jinému autu cestu nebo odpovídá barvě příští lodi. Pasti nejsou počítány napříč nesouvisejícími větvemi; audit znovu prošel každý vítězný prefix i nesprávnou větev. Neříkáme, že na každé možné výherní trase je stejný počet pastí.

**Ověření.** Výsledky 12bitového samostatného modelu byly porovnány s pravidly skutečné hry nad 12 158 živými stavy a 28 070 legálními přechody. Porovnán byl i opatrný bot. 100 ze 100 úrovní má rozdílný rozhodovací strom i po odstranění identit, barev, směrů a pořadí ekvivalentních tahů; zároveň se neopakuje ani zrcadlená mapa obsazení a směrů. Počítají se pouze vítězství bez nápovědy, odtahu, návratu, dodatečných míst či vylepšení. Úspěch modelu začátečníka není měření skutečných lidí. Z dat neodvozujeme čas lidského řešení ani zábavnost.

**Čtení mapy.** Sloupce A–D zleva, řady 1–3 od moře směrem k hráči. „Z1←B2“ = první západní loď čeká na nalodění auta z B2 na druhém mole. U lodních barev v CSV znamená Z zelená, M modrá, Ž žlutá, Č červená. Ve špičce každý 10. přístavní úkol vyžaduje důkladné plánování, poté následuje krátký oddech.

| # | Název | Novinka / kombinace | Minimum tahů | Náhodný | Opatrný | Pasti |
|---:|---|---|---:|---:|---:|---:|
| 1 | Barevné přídě | Odjeď přímo na odpovídající loď; nemůžeš prohrát. | 6 | 100 % | 100 % | 0 |
| 2 | Zatáčka u kavárny | Otoč za volným předním polem. | 8 | 100 % | 100 % | 0 |
| 3 | Lodivod se zvonkem | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. V1←B1 | 9 | 100 % | 100 % | 0 |
| 4 | Půjčené stání | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. Z1←A1 | 10 | 100 % | 100 % | 0 |
| 5 | Boční vítr | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. V1←B1 | 8 | 100 % | 100 % | 0 |
| 6 | Tržní fronta | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. Z1←B1 | 12 | 37.5 % | 93.82 % | 4 |
| 7 | U olivovníku | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. Z1←B2 | 12 | 50 % | 97.14 % | 2 |
| 8 | Nech mezeru | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. V1←A1 | 12 | 16.99 % | 83.95 % | 4 |
| 9 | Dvě houknutí | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. V1←C1 | 12 | 33.33 % | 94.16 % | 7 |
| 10 | Zkouška zvonaře | Výjezd po směru; lodivod od 3. úrovně otevírá protější molo. Z1←B1 | 12 | 2.55 % | 66.61 % | 8 |
| 11 | Druhá plavba | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←A1, V2←D3 | 10 | 41.67 % | 85.27 % | 4 |
| 12 | Bedny citronů | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. V1←A2, V2←B2 | 12 | 29.2 % | 96.04 % | 6 |
| 13 | Za stánkem | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←D1, V2←C2 | 11 | 19.91 % | 80.97 % | 7 |
| 14 | Objížďka | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←C1, V2←A3 | 10 | 35.42 % | 91.64 % | 3 |
| 15 | Místo pro jednoho | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←B1, Z2←A1 | 12 | 27.66 % | 79.76 % | 7 |
| 16 | V závěsu | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←C3, V2←D1 | 11 | 24.31 % | 70.66 % | 2 |
| 17 | Ztracená pohlednice | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. V1←C1, V2←D1 | 10 | 34.14 % | 89.18 % | 5 |
| 18 | Za zvonkem | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←C3, Z2←C1 | 11 | 25.72 % | 90.56 % | 3 |
| 19 | Výměna stráží | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. V1←B2, V2←D2 | 11 | 15.63 % | 78.91 % | 4 |
| 20 | Poslední polední loď | Signál také pro loď v jízdním řádu, nejen pro zakotvenou. Z1←A1, Z2←D2 | 12 | 3.13 % | 42.11 % | 8 |
| 21 | Předání signálu | Opačný směr druhého předání mezi moly. Z1←D3, V2←A3 | 10 | 15.51 % | 64.43 % | 4 |
| 22 | Rozcestí na molu | Opačný směr druhého předání mezi moly. Z1←D2, V2←C1 | 10 | 6.25 % | 85.56 % | 2 |
| 23 | Zkratka přes náměstí | Opačný směr druhého předání mezi moly. Z2←B1, V1←A2 | 12 | 12.5 % | 80.5 % | 5 |
| 24 | Dva komíny | Opačný směr druhého předání mezi moly. Z2←C3, V1←B3 | 11 | 8.33 % | 77.27 % | 4 |
| 25 | Pohled doleva | Opačný směr druhého předání mezi moly. Z2←C1, V1←B1 | 12 | 14.83 % | 77.23 % | 7 |
| 26 | Ohniště | Opačný směr druhého předání mezi moly. Z1←A3, V2←B1 | 12 | 11.11 % | 87.11 % | 2 |
| 27 | Rybářská zatáčka | Opačný směr druhého předání mezi moly. Z1←D1, V2←A1 | 11 | 7.81 % | 77.88 % | 4 |
| 28 | Čekání na západ | Opačný směr druhého předání mezi moly. Z2←D3, V1←B3 | 12 | 13.19 % | 83.51 % | 3 |
| 29 | Korouhvička | Opačný směr druhého předání mezi moly. Z2←D3, V1←C2 | 10 | 10.5 % | 61.4 % | 7 |
| 30 | Strážce dvou zvonů | Opačný směr druhého předání mezi moly. Z3←C1, V1←A3 | 12 | 3.13 % | 38.35 % | 7 |
| 31 | Mosazný lístek | Jmenovitá místenka na první pozici. Z1←A1, V2←B2 | 10 | 16.67 % | 88.67 % | 2 |
| 32 | První sedadlo | Jmenovitá místenka na první pozici. Z2←D2, V1←B1 | 11 | 8.33 % | 81.1 % | 5 |
| 33 | První na palubě | Jmenovitá místenka na první pozici. Z2←A2, V1←B3 | 11 | 6.25 % | 85.56 % | 2 |
| 34 | Předčasný start | Jmenovitá místenka na první pozici. Z1←C3, V2←A1 | 11 | 12.5 % | 87.88 % | 2 |
| 35 | Krejčův balík | Jmenovitá místenka na první pozici. Z1←B1, V2←B3 | 11 | 8.68 % | 77.03 % | 5 |
| 36 | Modré okenice | Jmenovitá místenka na první pozici. Z1←A1, V2←C1 | 12 | 15.23 % | 77.39 % | 6 |
| 37 | Nosič | Jmenovitá místenka na první pozici. Z1←C1, V3←A3 | 12 | 11.34 % | 78.72 % | 6 |
| 38 | Kamelot | Jmenovitá místenka na první pozici. Z1←A1, V2←C3 | 12 | 6.84 % | 78.26 % | 6 |
| 39 | Přednost vpředu | Jmenovitá místenka na první pozici. Z2←D1, V1←B1 | 12 | 13.54 % | 77.87 % | 10 |
| 40 | První dějství | Jmenovitá místenka na první pozici. Z2←D2, V1←D1 | 12 | 2.63 % | 38.26 % | 8 |
| 41 | Pohlídej záď | Jmenovitá místenka na poslední pozici. Z2←C3, V1←A2 | 9 | 16.67 % | 87.92 % | 2 |
| 42 | Poslední citron | Jmenovitá místenka na poslední pozici. Z1←A1, V2←D1 | 11 | 12.5 % | 80.18 % | 6 |
| 43 | Počkej na pečeť | Jmenovitá místenka na poslední pozici. Z1←B2, V2←C3 | 11 | 9.79 % | 95.16 % | 5 |
| 44 | Dvůr s dlažbou | Jmenovitá místenka na poslední pozici. Z2←C3, V1←D1 | 11 | 6.78 % | 80.81 % | 7 |
| 45 | Turniket | Jmenovitá místenka na poslední pozici. Z2←A3, V1←C3 | 10 | 10.94 % | 78.36 % | 4 |
| 46 | Lucerna celnice | Jmenovitá místenka na poslední pozici. Z1←A2, V3←A3 | 12 | 8.33 % | 86.33 % | 2 |
| 47 | Zpátky kolem | Jmenovitá místenka na poslední pozici. Z2←D2, V1←D1 | 12 | 13.77 % | 79.53 % | 4 |
| 48 | Lahvová zeleň | Jmenovitá místenka na poslední pozici. Z1←D1, V3←A3 | 12 | 12.04 % | 81.89 % | 4 |
| 49 | Písař | Jmenovitá místenka na poslední pozici. Z1←A2, V2←A1 | 10 | 7.64 % | 78.21 % | 5 |
| 50 | Poslední cestující | Jmenovitá místenka na poslední pozici. Z1←C1, V2←A3 | 12 | 3.7 % | 40.69 % | 8 |
| 51 | Dva lístky | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←C3, V2←A3 | 9 | 16.15 % | 91.07 % | 2 |
| 52 | Mezi zarážkami | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←D2, V2←A2 | 11 | 6.46 % | 76.92 % | 2 |
| 53 | Boční ulička | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z2←B2, V1←A2 | 10 | 12.5 % | 83.17 % | 4 |
| 54 | Dvě stvrzenky | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z2←C2, V1←C1 | 12 | 9.68 % | 80.09 % | 4 |
| 55 | Zvonkohra | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z2←B2, V1←D2 | 10 | 4.69 % | 70.61 % | 6 |
| 56 | Měděné trezory | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←B2, V2←D1 | 12 | 11.68 % | 76.45 % | 5 |
| 57 | Stejným krokem | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z2←C1, V1←A1 | 11 | 7.83 % | 66.29 % | 3 |
| 58 | Druhé housle | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←A1, V2←B1 | 12 | 15.12 % | 84.19 % | 3 |
| 59 | Zelená markýza | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←B1, V2←C2 | 12 | 11.01 % | 87.8 % | 8 |
| 60 | Celní kniha | Přední a zadní místenka na téže lodi; čekající nesmějí předjíždět. Z1←C2, V2←D3 | 12 | 2.78 % | 38.73 % | 6 |
| 61 | Zpětný signál | Tři předání signálu v průběhu směny. Z1←A3, Z2←A3, V2←B3 | 10 | 16.71 % | 82.88 % | 5 |
| 62 | Noční hlídač | Tři předání signálu v průběhu směny. Z2←A3, V1←A2, V2←A2 | 12 | 10.59 % | 77.04 % | 5 |
| 63 | Přes střechy | Tři předání signálu v průběhu směny. Z2←C1, V1←C2, V2←D3 | 12 | 6.25 % | 85.56 % | 2 |
| 64 | Poslední světlo | Tři předání signálu v průběhu směny. Z2←B2, V1←C1, V2←C1 | 11 | 12.96 % | 80.72 % | 6 |
| 65 | Skleněný trh | Tři předání signálu v průběhu směny. Z2←D1, V1←A2, V2←C2 | 12 | 10.39 % | 79.62 % | 6 |
| 66 | Klikatá ulička | Tři předání signálu v průběhu směny. Z1←C1, Z2←C2, V3←B2 | 12 | 6.07 % | 71.25 % | 7 |
| 67 | Lucerna na potom | Tři předání signálu v průběhu směny. Z1←C1, Z2←C2, V2←A3 | 10 | 13.02 % | 83.63 % | 6 |
| 68 | Cesta stínem | Tři předání signálu v průběhu směny. Z1←B1, Z2←B1, V2←A1 | 10 | 7.81 % | 80.89 % | 5 |
| 69 | Dlouhá ozvěna | Tři předání signálu v průběhu směny. Z2←C3, V1←D1, V2←B1 | 12 | 14 % | 85.28 % | 6 |
| 70 | Půlnoční zvony | Tři předání signálu v průběhu směny. Z2←A2, V1←B1, V2←B1 | 12 | 2.7 % | 40.98 % | 6 |
| 71 | Prostřední místo | Číslovaná místenka uvnitř již nakládané lodi. Z2←C3, V1←D1, V2←D1 | 10 | 17.1 % | 77.81 % | 6 |
| 72 | Za zpěvákem | Číslovaná místenka uvnitř již nakládané lodi. Z2←D2, V1←A1, V2←A1 | 11 | 14.21 % | 58.09 % | 6 |
| 73 | Skryté nádvoří | Číslovaná místenka uvnitř již nakládané lodi. Z2←B1, V1←A1, V2←A1 | 12 | 9.52 % | 72.8 % | 7 |
| 74 | Dva různé klíče | Číslovaná místenka uvnitř již nakládané lodi. Z2←C1, V1←D1, V2←D1 | 12 | 6.96 % | 85.07 % | 6 |
| 75 | Schod u mola | Číslovaná místenka uvnitř již nakládané lodi. Z1←B2, Z2←A3, V2←D1 | 10 | 13.34 % | 78.74 % | 7 |
| 76 | Mátový čaj | Číslovaná místenka uvnitř již nakládané lodi. Z2←D2, Z3←A1, V1←D1 | 12 | 9.36 % | 73.18 % | 7 |
| 77 | Modrá hodina | Číslovaná místenka uvnitř již nakládané lodi. Z1←C2, Z2←C2, V3←D3 | 12 | 6.36 % | 85.75 % | 9 |
| 78 | Poslední tramvaj | Číslovaná místenka uvnitř již nakládané lodi. Z2←A2, V1←B3, V2←A3 | 12 | 12.24 % | 80.42 % | 6 |
| 79 | Děkovačka | Číslovaná místenka uvnitř již nakládané lodi. Z1←D2, Z2←C1, V2←C3 | 10 | 8.77 % | 78.29 % | 5 |
| 80 | Lucernový tanec | Číslovaná místenka uvnitř již nakládané lodi. Z3←D3, V1←D1, V2←D2 | 12 | 3.31 % | 42.76 % | 4 |
| 81 | Návrat stejné barvy | Stejná barva na témže mole přijíždí podruhé. Z2←C2, Z3←C1, V1←D2 | 10 | 16.95 % | 88.74 % | 6 |
| 82 | Praporek | Stejná barva na témže mole přijíždí podruhé. Z2←C1, Z3←B1, V1←C2 | 10 | 7.85 % | 82.98 % | 5 |
| 83 | Ranní ptáče | Stejná barva na témže mole přijíždí podruhé. Z2←B2, V1←A2, V2←C3 | 11 | 13.15 % | 74.98 % | 4 |
| 84 | Solný sklad | Stejná barva na témže mole přijíždí podruhé. Z3←A2, V1←D1, V2←C1 | 11 | 9.94 % | 69.77 % | 9 |
| 85 | Dva přílivy | Stejná barva na témže mole přijíždí podruhé. Z1←C1, Z3←C1, V2←C3 | 12 | 7.41 % | 81.41 % | 4 |
| 86 | Na čele | Stejná barva na témže mole přijíždí podruhé. Z1←C1, Z3←C2, V2←B3 | 12 | 14.12 % | 80.96 % | 5 |
| 87 | Stará mapa moře | Stejná barva na témže mole přijíždí podruhé. Z3←B2, V1←C1, V2←D1 | 10 | 9.27 % | 79.08 % | 6 |
| 88 | Větrná růžice | Stejná barva na témže mole přijíždí podruhé. Z1←A1, Z3←C1, V2←B2 | 11 | 9.28 % | 75.18 % | 7 |
| 89 | Rezervní kolo | Stejná barva na témže mole přijíždí podruhé. Z1←C1, Z2←C1, V2←B2 | 12 | 12.35 % | 93.53 % | 5 |
| 90 | Dvě brázdy | Stejná barva na témže mole přijíždí podruhé. Z1←A2, Z3←B1, V2←B3 | 12 | 3.13 % | 39.2 % | 4 |
| 91 | Výměna vlajek | Propletené signály a více přesných míst na palubách. Z2←A3, Z3←D3, V1←B1 | 9 | 15.12 % | 83.51 % | 2 |
| 92 | Zástupce | Propletené signály a více přesných míst na palubách. Z1←C1, Z2←A1, V2←D1 | 12 | 10.49 % | 80.18 % | 6 |
| 93 | Přístavní šifra | Propletené signály a více přesných míst na palubách. Z1←C1, Z3←C1, V2←B3 | 11 | 6.48 % | 78.83 % | 5 |
| 94 | Přes přídě | Propletené signály a více přesných míst na palubách. Z3←C3, V1←C2, V2←A2 | 11 | 14.33 % | 84.4 % | 5 |
| 95 | Mosazný sextant | Propletené signály a více přesných míst na palubách. Z1←C1, Z2←B2, V2←D1 | 11 | 10.48 % | 82.23 % | 9 |
| 96 | Poledník | Propletené signály a více přesných míst na palubách. Z3←B2, V1←D2, V2←A1 | 12 | 6.25 % | 83.48 % | 3 |
| 97 | Lodivodův slib | Propletené signály a více přesných míst na palubách. Z2←A1, V1←C1, V2←C3 | 12 | 13.3 % | 81.37 % | 9 |
| 98 | Admirálova záloha | Propletené signály a více přesných míst na palubách. Z1←B1, Z3←D2, V2←A1 | 12 | 9.02 % | 89.97 % | 7 |
| 99 | Všichni na palubu | Propletené signály a více přesných míst na palubách. Z1←A2, Z2←B1, V2←A3 | 12 | 6.08 % | 74.01 % | 4 |
| 100 | Přístavní kapitán | Propletené signály a více přesných míst na palubách. Z1←A3, Z3←A1, V2←C1 | 12 | 2.43 % | 41.69 % | 5 |
