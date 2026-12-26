# Dockside Jam 2 — konkurenční průzkum před prototypem

Ověřeno 26. 12. 2026 v aktuálně dostupných veřejných popisech od vývojářů / provozovatelů. Posuzujeme popsaná pravidla a jejich vhodnost pro náš návrh; netestovali jsme instalace nativních aplikací, neznáme jejich interní fyziku, grafické assety, retenci, příjmy ani přesná pravidla všech pozdějších úrovní.

## Je nápad s kolonami nový?

**Ne jako samostatný mechanismus.** Vývojář Jingranmei Network Technology u hry [Car Park Jam](https://play.google.com/store/apps/details?id=com.play.carparkjam.game) výslovně popisuje jedním klepnutím spouštěný společný přesun sousedních aut stejné barvy, čtyřmístné barevné parkovací pozice a obnovení pozice po naplnění. Tento popis byl aktualizován v dubnu 2026. Nerozlišuje přesně všechny případy sousednosti, průjezdnosti ani rozdělování kolon; nelze z něj tvrdit shodu implementací ve všech situacích.

**Trajekty, barevné fronty ani souběžná mola samy o sobě také nové nejsou.** Nejbližší koncepty:

| Přímý zdroj | Ověřené společné prvky | Důsledek pro Dockside Jam 2 |
|---|---|---|
| [Carousel Lot — Giochiland](https://play.google.com/store/apps/details?id=giochiland.carousellot) | Barevné trajekty, jízdní řády, omezený čekací okruh, automatický řetězec nalodění a odplutí, další mola, vedlejší mechanismy, růst přístavu, kosmetika, denní výzvy, bezplatné vrácení tahu. Popis: výjezd jednotlivého auta. | Nejbližší systémový konkurent. Na trajektech nebo opravě přístavu nestavět tvrzení o unikátnosti. Vyniknout geometricky proměnlivými kolonami a výtvarnou scénou. |
| [Car Ferry Game: Harbor Jam — Skylines Games](https://play.google.com/store/apps/details?id=com.SkylinesGames.HarborJam) | Barevné lodě, průjezdný výjezd, veřejně viditelné budoucí požadavky, omezená čekací místa, 3D působící nízkopolygonální auta a slunné město. Popisuje jednotlivé auto. | Slunný přístav není sám o sobě odlišení; zřetelně ukaž propojení celé kolony a přechod pod jednou 3D kamerou až k lodi. |
| [Ferry Jam: Car Parking Puzzle — Switas](https://play.google.com/store/apps/details?gl=us&id=com.ferryjam) | Čekající auta se naloďují podle barev. Lodě různých kapacit, nákladní vozidla, zakrytá auta. Aktualizace z 30. 11. 2026 uvádí možnost klepat během pohybu dalších aut. | Neprezentovat plynulý souběžný vstup ani trajekt s více místy jako průlom; je to standard, který musíme provést dobře. |
| [Ferry Queue — Pluvoo Studios](https://play.google.com/store/apps/details?id=com.pluvoo.ferryqueue) | Barevné trajekty a omezená řada; pro pokročilé úrovně limit tahů. | Pečlivé plánování pořadí už je obvyklé. U nás skutečnou cenu tahu mění velikost jedním klepnutím uvolněné kolony. |
| [Honk Out — Parasite Games](https://play.google.com/store/apps/details?id=com.parasitegames.honkout) | Předem označené konvoje jedoucí podle směru, barevná parkoviště a čekací garáž. Popis uvádí ztrátu života za blokovaný konvoj. | Ještě důležitější rozlišit přirozeně vzniklé skupiny a předem viditelný dopad tahu. Neúspěšné klepnutí u nás neodebírá život, měnu, hvězdu ani tah. |
| [Car OUT! — CrazyGames](https://www.crazygames.com/game/car-out-jam-parking-puzzle) | Volba auta, které obsluhuje stejně zbarvené cestující, a řízení volných čekacích stání. | Klasický referenční vzor. Naší jednotkou tahu je propojená kolona, nikoliv autobus čekající na jednotlivé cestující. |
| [Pixel Jam Bus Puzzle — CrazyGames](https://www.crazygames.com/game/pixel-jam-bus-puzzle) | Převoz shodných barev, omezené kapacity, skládání pixelového obrazu z cestujících. | Připomínka, že kvalitní výtvarná identita může běžnou mechanismu odlišit. Nepřebírat jeho obsah. |
| [Car Parking Jam — Poki](https://poki.com/en/g/car-parking-jam) | Vyprošťování jednotlivých aut tahem vpřed nebo vzad z přeplněného parkoviště, včetně vyhýbání kolizím. | Rychlé pochopení vyproštění je žánrový standard, ne náš unikátní prvek. Dockside je jedním klepnutím řízený plánovací hlavolam, nikoliv ruční posouvání aut. |
| [Bus Jam — Sanket Narola / Playgama](https://playgama.com/game/bus-jam) | Barevná fronta cestujících, směrové výjezdy, omezené naloďovací pozice, naplněná vozidla odjíždějí. Blokovaný výjezd podle popisu nic nestojí. | Pokus o blokované auto bez trestu také existuje. Jednotka tahu a prostorová skladebnost v naší hře musejí být odlišné. |

Další [Bus Jam: Pick up them all](https://playgama.com/game/bus-jam-pick-up-them-all) a [Bus Jam Party](https://playgama.com/game/bus-jam-party) potvrzují, že odemykání výjezdů s řízením barev a omezených stání je zavedený žánr.

## Rozhodnutí před prototypováním

**Zachovat hráčem zadanou kombinaci pro 10 úrovní, zkoumat nikoli tvrdit originalitu.** Nezjistili jsme výslovně celou kombinaci dynamické ortogonální skupiny, dvou současně dostupných samostatných barevných trajektů, přesně pěti čekacích míst a odměny za přímé zaplnění celé lodi jediným klepnutím. Není to důkaz, že ji žádná hra nemá. Nejbližší je kombinace Car Park Jam s Carousel Lot. Vyvarovat se kopírování jejich map, obrázků, textů a kódu.

Co může hráče v našem prototypu přesvědčit:
1. Jediným klepnutím celý propojený blok aut vyjede, jednotlivé vozy fyzicky zatáčejí a natěsno zaplní správný trajekt; viditelná změna přes celou 3D scénu, řada i dok zůstávají čitelné.
2. Velikost skupiny je současně odměnou i rizikem. Například 3 auta zelené kolony potřebují při chybějící zelené lodi tři z pěti čekacích míst; kolona dvou červených možná dokončí čekající loď a uvolní další barvu. Nejde pouze o výběr největší skupiny.
3. Dvě možnosti lodních tras nutí přemýšlet o výjezdu, barvě i velikosti nárazově zatížené čekací řady. Veřejný přehled následujících lodí, je-li použit, má být kompaktní a nikoli druhý administrativní displej.

Výsledek první minuty a kvalitu rozhodnutí ověříme na reprezentativních úrovních a automatizaci. Vnímání originality, zábavnost, další pokusy, retenci i komerční potenciál nelze odvodit z nalezených popisů. Následuje lidské ověření, až bude hratelná desetilevelová verze. **Nespouštět hromadnou výrobu 480 úrovní před výslovným souhlasem autora.**
