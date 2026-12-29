## Rychlé klepání, skutečný průjezd modelů a pomůcky
**2 020 měřených her** na výsledných logických a fyzických konfiguracích. U každé úrovně bylo 10 sérií bez pomoci a 10 s pomůckami; v úrovni 61 po opravě navíc celkem 20 + 20. Shodné nebo nahrazené pokusy nebyly započítány dvakrát.

13 810 povolených vstupů prošlo výběrem skutečného modelu auta a naplánováním trasy. V 1 135 176 krocích po 1/60 s nebylo odmítnutí, překrytí modelů, špatné vybrané auto ani předčasný vjezd na rampu. Maximální integrovaná odchylka proti směru čumáku byla 0,00004909 jednotky; ani jedna odchylka nepřekročila ověřovaný práh 0,0001. Užití: 607 odtahů, 971 míst navíc, 456 kroků zpět, 435 restartů. Průsečíky stínů letícího auta nebyly zaměněny za skutečnou kolizi.

V dřívějším prototypu skutečně došlo ke dvěma odmítnutím po restartu v L81. Po nahrazení desky a korekci přidělování míst prošly též přesně stejné seedy. Při důslednější kontrole v L61 byla opravena trasa po získání místa a odtahu; znovu bylo odehráno 40 her pouze na opraveném rozložení.

[Řádky po úrovních a identita konfigurací](traffic-2000.json) · [Komprimované zdrojové výsledky vybraných reálných běhů](raw-traffic/). Geometrie, časování, dráhy, modely a úrovně s mapami míst byly pro započítané dvojice shodné. Pozdější změny ve vykreslení učebních značek nemění měřený pohyb. Test neprochází všechny možné okamžiky klepnutí mezi dvěma snímky a není měřením FPS či testem telefonu.

Reprodukce v `postcard/`: nainstalujte npm závislosti a Playwright Chromium. Postupně spusťte `QA_CHROME=/cesta/k/chromiu QA_GAMES=10 QA_OUT=traffic.json node tests/campaign045/qa-motion.mjs` a podruhé se stejnými proměnnými s `QA_AIDS=1 QA_OUT=aids.json`. Pro dodatečnou citlivou kontrolu omezenou na L61 nastavte v obou bězích `QA_IDS=61 QA_GAMES=20`. Test používá seedy podle čísla úrovně a směs intervalů od jednoho simulačního snímku po 0,8 s.
