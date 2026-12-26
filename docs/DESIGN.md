# Dockside Jam 2 · design prvního přístavu

**Rozsah této etapy:** jediný vizuálně dokončený přístav s přesně 10 hratelnými úrovněmi pro posouzení hlavní mechanismy. Dalších 470 úrovní, jiné přístavy, kompletní reklamní integrace, denní režimy a ekonomika jsou návrh další etapy, nikoliv hotový produkt. Po předání funkčního webového náhledu a srovnávacích snímků zastavit práci a vyčkat na výslovné OK uživatele. Nepodávat hru na žádný portál ani měnit původní repozitář.

## Co hráč dělá

Jedním klepnutím vyšle dostupnou propojenou kolonu stejně barevných aut. Auta se řadí na odpovídající trajekt. Není-li k dispozici volné odpovídající místo, dočasně čekají. Dvě současně přistavené jednobarevné lodě a jen pět parkovacích míst čekárny dávají každému tahu skutečnou cenu. Cílem je vyprázdnit celé parkoviště i čekárnu; plné lodě odplouvají. Cílová dovednost je rozpoznat, které části kolony lze uvolnit, která skupina odplutím přitáhne potřebnou loď a kdy se vyplatí vyčkat s velkou skupinou.

Příjemný moment: hráč klikne na auta, která se dotýkají bokem; celá související skupina se krátce nasvítí, vozy jeden po druhém vyjedou a loď se plynule nakloní k nákladu. Pokud jedním tahem přímo naplní dosud prázdnou loď, banner **FULL FERRY! / PLNÁ LOĎ!** odmění přesné načasování. Nepoužíváme tvrzení, že jde o první hru s kolonami či trajekty; viz [konkurenční průzkum](COMPETITION.md).

## Rozhodnutí, aby hra odpovídala intuici

- Kolona = celý ortogonálně propojený komponent stejné barvy na aktuálním parkovišti. Diagonální dotyk sám nestačí.
- Klepnutí určuje vedoucí auto kolony; jeho šipka musí ukazovat na volnou výjezdovou dráhu. Ostatní členové jej postupně následují uvolněnými sousedními pozicemi uvnitř kolony, potom vyjedou stejnou trasou, nikoliv nutně podle vlastních šipek. Určené pořadí: prohledání do šířky od vedoucího, stabilní identifikátor rozhodne shodu; nikoho neprotlačit skrz dosud obsazenou pozici. Předem simulovat přijetí celé skupiny; atomické pravidlo zabrání tomu, aby část odjela, část se ztratila a hráč nevěděl proč. Lodě mají dva vlastní konečné seznamy barvy / kapacity; plná loď ihned v logice odplouvá a na jejím místě se zpřístupní další v pořadí, odpovídající čekající auta se naloďují v pořadí přijetí (FIFO). Cyklus se může v jediném tahu několikrát opakovat. Bonus plné lodi se započítá za každou loď kompletně naplněnou auty z téhož přijatého konvoje, nikoli za loď doplněnou staršími čekajícími auty.
- Pokud kolona nemůže odjet, stačí zatroubení / jemné zhoupnutí, krátké čitelné upozornění na příčinu (překážka nebo nedostatek stání). Bez snížení skóre, mincí, života či počtu tahů. Nulový dopad na stav herní logiky. Žádná blokující potvrzovací okna.
- Obsazených pět míst není samo o sobě porážka. Dokud některá kolona může na loď odjet nebo vyvolat nové volné místo, hra pokračuje. Skutečná prohra je stav bez legálního odjezdu a nedokončená úroveň.
- Kolona se zvýrazní celá, ideálně jemný odstín asfaltu pod auty a pulz nárazníků. Počet členů při dotyku ukázat nad okrajem skupiny, ne překrýt karoserie. Výjezdová šipka je vždy na asfaltu před jednotlivými auty, nikoli na střeše či nad ní.
- Pozice lodi a čekárny nesmí být během animace neurčité. Přijetí vstupu má okamžitě rezervovat destinaci ve stavu enginu, aby další klepnutí nedvojilo kapacity. Pohyb je následná fronta vizuálních událostí; animace nemá měnit výsledek simulace ani blokovat klikání na jinou dostupnou kolonu.
- Barevné trajekty a auta musejí mít velké kontrastní plochy. Bez doplňkových barevných symbolů podle výslovné žádosti. Zlepšení přístupnosti testovat pomocí volitelné varianty barevné palety (odstíny s odlišnou světlostí), nikoli přidáním střechám nevyžádaných odznaků. Neprohlašovat automaticky plnou přístupnost pro všechny poruchy barevného vidění.
- Nežádoucí dvojitý dotyk po výsledku nesmí rozjet první auto další úrovně. Tlačítka ovládání minimálně 44 × 44 CSS px, bezpečné okraje mobilu. Zpět a restart nikdy nemají zničit celý uložený postup.

### Vizuální a zvukové načasování

Nejrychlejší smysluplná interakce se odehrává v jediné pevné šikmé 3D kameře. Teplé středomořské nábřeží, hnědý asfalt a čistá plocha vody dávají sytým karoseriím prostor. Malé budovy mají charakter prostředí, ne být soupeřem dominantní lodi. Žádné samostatné ploché obrázky vozidel. Cílový feedback prvního klepnutí je <100 ms, nikoliv slib naměřeného výkonu.

| Stav | Preferovaná odezva |
|---|---|
| Dotyk auta | okamžitě zřetelná skupina a počet; pozadí zůstává čitelné |
| Přijetí | potvrzení velikosti kolony; plynulý rozjezd s rozestupem, zatočení, brzdění před rampou |
| Čekárna | přijetí každého auta viditelně zaplní příslušné stání; jemné varování na předposledním a posledním místě |
| Nalodění | krátké zhoupnutí na rampě; každé auto přidá viditelný pokles lodi |
| Plná loď | troubení, zavírání rampy, pohyb lodi a stopa na vodě, už současně může připlouvat další |
| Bonus | velký nápis mimo klikací pole, krátký lesk a mince; nemusí se číst text, aby hráč viděl odplutí a odměnu |
| Výhra | odplutí poslední lodi má vizuálně doznít, následně jediný výsledkový panel s možností ihned pokračovat |

Nastavení hudby/SFX a omezení pohybových efektů. Odplutí i zablokovaný výjezd musejí být pochopitelné bez zvuku. Zvuk má umocňovat zřetelný stav, ne jej nahrazovat.

## Prvních deset úrovní – účel, ne pevně daná mapa

Konkrétní ověřené mapy, optimální posloupnosti a simulační čísla patří samostatně k datům a QA, ne sem jako předstírané výsledky.

| Úroveň | Herní záměr a očekávaný rytmus |
|---:|---|
| 1 | Začne přímo ve hře. Jedna vyznačená ruka ukáže krátkou jasně průjezdnou skupinu a odpovídající loď. První výhra není možné prohrát žádnou posloupností legálních tahů; první odplutí během několika sekund. |
| 2 | Další krátká kolona jiného tvaru; rozpoznání skupiny celé, nejen auta pod prstem. |
| 3 | Ukázka čekání bez katastrofy: skupina se postaví do čekárny a po odplutí jiné barvy se automaticky nalodí. |
| 4 | Dvě možnosti naloďování, možnost udělat první vědomé využití volného místa a vidět bonus za plnou loď. |
| 5 | První skutečný test plánu: dvě legální odlišné volby, nevhodná zaplní čekárnu a někdy vede k neřešitelnému stavu; správná loď uvolní potřebnou barvu. Hráč si může neomezeně napravit omyl. |
| 6 | Krátká oddechová úroveň. |
| 7 | Jedna velká skupina a dvě menší, různé pořadí průjezdnosti; priorita není vždy větší kolona. |
| 8 | Méně zjevná řetězová návaznost výjezdů a čekárny. |
| 9 | Pokročilejší kombinace dvou předvídatelných lodních požadavků, přesto malá přehledná mapa. |
| 10 | První opravdová zkouška dosavadního porozumění. Odměna po dokončení uzavírá veřejně testovanou verzi. |

Měřit první akci, první odplutí, nepřijatý pokus, čekací špičku, využití plné lodi, počet tahů, návrat, správné využití obou mol a dobrovolný přechod na další úroveň. Úroveň 1 technicky prokázat nepřítomností proherních dosažitelných stavů, ne jen jedním solver průchodem. Pokud náhodný hráč pravidelně zvládá vyzrálejší úrovně stejně jako plánující, změnit mapu či rozdělení lodí před případným rozšířením. Při výběru jedné kolony s více možnými klikacími auty simulace má uvést, zda losuje jednotlivá auta nebo unikátní legální akce; jde o různé politiky.

## Odměny a ekonomika

Cíl je, aby hráč viděl dopad každého kola a chtěl zkusit další bez čekání. Jeden trumf (plná loď z jedné skupiny) nestačí pro dlouhodobý postup. **Doporučený model pro rozšíření po schválení**, který nepřidává nový trest do základní logiky:
- 1–3 hvězdy za dokončení. Jedna za výhru, druhá za kontrolu čekárny podle rozumného prahu konkrétní mapy, třetí za efektivní nezávislé řešení s ověřeným referenčním cílem. Blokované klepnutí nikdy nevstupuje do výpočtu. Pomoc měnící prostor úrovně (extra stání, zamíchání) může při přímém použití omezit maximální hodnocení, musí to předem stručně vysvětlit; normální zopakování úrovně a zdarma krok zpět neomezovat.
- Hvězdy odemykají přístavní dominantu bez utrácení a jsou odrazem nejlepšího dosaženého výsledku. Například při 3 hvězdách se rozsvítí světla mola, při 9 se objeví kavárna, při 18 maják; přesné prahy ladit podle rozložení dosažených hvězd. Malá animace změny musí být vidět už během prvních úrovní.
- Mince: výchozí návrh 25 za první výhru + 10 za nově získanou hvězdu + 5 za poprvé získaný bonus plné lodi na dané úrovni. Uložit nejlepší hvězdy, nejlepší bonus a jednorázový příznak truhly podle stabilního ID. Opakování bez zlepšení neobnovuje jednorázové bonusy, žádná těžba opakovaným klepáním.
- Kosmetiky: první jednoduchá livrej kolem 120 mincí, pozdější lodě kolem 300–600 a speciální karoserie kolem 800–1500. Všechny zachovávají odpovídající barevnou identitu; nezmění pravidla solveru ani kapacitu. Pozdější ceny doladit průchodem 20 a 100 úrovní; nejsou to výsledky aktuálně provedeného ekonomického testu.
- Truhla po každých deseti nových dokončených úrovních (mince nebo střídavě pečlivě vybraná kosmetika, nejde o sázku ani povinný nákup). Další cíl a počet zbývajících hvězd ukazovat na výsledku. Denní odměna dobrovolná, bez penalizace vynechání; série výher kosmetická a nesmí znechutit restart. Ani běžný postup, ani vlastní první místo navíc a vrácení tahu nesmí být placeným čekáním.
- Ukládání: lokální stabilní identifikátor levelu, nejlepší hodnocení, přiznané jednorázové odměny, kosmetiky a preference. Pomoc nemění schopnost dokončit nezávisle původní konfiguraci; zamíchání musí být deterministicky vygenerováno a ověřeno solverem, nejde o neprověřené náhodné přebarvení.

## Až poté, co autor schválí prototyp

Plný plán: **24 × 20 = 480** ověřených úrovní, ne rozšíření během této etapy. Každý přístav je samostatná 3D atmosféra, ne jen přebarvený dok. Obtížnost v 5., 10., 15., 20. úrovni přístavu vrcholí, prvním levelem další krátké série poklesne. Každý návrh má odlišné klíčové rozhodnutí a doložitelnou geometrickou / kapacitní situaci.

Prvních osm přístavů navržených tak, aby jedna novinka zůstala čitelná:
1. Slunečná zátoka: **kolony** (hlavní pravidlo).
2. Vinařské nábřeží: **dlouhá dodávka** skutečně zabírá dvě jednotky kapacity v přístavu i na autolodi.
3. Stará celnice: **závory** se srozumitelným stavem; otevření vázáno na jasně viditelný spínač/odplutí, nikoli čas náhodného čekání.
4. Ledový dok: **zamrzlé auto**, uvolnění po odjezdu okolních aut; led vizuálně čitelný.
5. Textilní tržiště: **plachta**, barva se odhalí před nevratným tahem; žádné slepé rozhodnutí požadované pro zlaté hodnocení.
6. Přílivová laguna: **příliv** mění dostupnost ramp podle počtu přijatých tahů, ne podle rychlosti prstu.
7. Dvojitá mola: **přesměrování** jedné předem označené rampy, vždy s predikovatelnými následky.
8. Loděnice: **přestavitelné velikosti lodí** předem viditelné na mole a jízdním řádu.
9–16: vždy dvě předchozí pravidla kombinovaná v nové mapové architektuře, např. průjezd úzkým kanálem mezi celnicí a rampami.
17–24: malé sestavy tří mechanismů, návrat k jednoduchým relaxačním mapám mezi náročnými vlnami; finále vyžaduje porozumění více možným skupinám, nikoli sledování reklam.

**Ověření plného obsahu (budoucnost)**: model stejného vstupu v čistém enginu, solver každého levelu, regrese pomoci a všech nových mechanik. Náhodný hráč od 20. levelu cíleně pod 10 %; opatrný bez dlouhého plánování 70–85 % běžné mapy, 30–50 % těžké mapy. Při změnách generátoru opakovat na stejných seedech; oddělit skutečnou první volbu od pouhého procházení všech možností. Nesmí se cíleně podvádět identifikací bota. Vhodně navrhnout případné zvětšení skupin při uvolnění příjezdu, výměnu lodí nebo rezervační plán teprve na základě prvního testu, ne automaticky přidáním komplikací.

## Testování s lidmi

Pro ověření zábavnosti požádat v době autorizovaného testování například pět nových hráčů, aby bez vysvětlení odehráli 1–10. Pravidla nesdělovat předem. Zaznamenat čas a počet pokusů k prvnímu úspěchu, zda hráči pochopili proč odjede více aut, jestli znají význam plné čekárny, co jim připadá nefér, zda odhalí první rozhodnutí v levelu 5, zda chtějí hrát úroveň 11. Nikdo nebyl kontaktován a žádné výsledky zde nejsou deklarovány. Doložená řešitelnost není důkaz zábavnosti. Před schválením nové etapy zpráva o technických výsledcích i největší UX nejistotě.

Při slabém porozumění zlepšit animací a odezvou čitelnost celého konvoje, ne přidáváním textového návodu. Pokud nejsou zábavné volby, zmenšit a ručně vyvážit první mapy; až následně případně navrhnout volitelný „kapitánův přednostní odjezd“ pro pokročilé, který změní taktiku skupin. Takové pravidlo není nyní schválené ani implementované.
