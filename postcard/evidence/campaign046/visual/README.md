# Dockside Jam: kontrola krajních stání
Podkladová verze 0.4.5: commit c984cc69d9ecf6d9de63ec1cace186c020da5e6e. Čísla P1 až P5 jdou zleva doprava.

## Co je skutečná hra a co testovací aranžmá
- **L1:** Všechny možnosti běžné hry mají prázdné čekání (27 různých dosažitelných ustálených stavů, včetně koncových; s jedním jeřábem, jedním místem navíc a všemi povolenými kombinacemi 160). Žádný tah nepošle auto na P1 ani P5.
- **L10:** Lze zaplnit P1 klepnutím na c1_0. P5 není k dispozici; koupě přidává prostřední místo, ne P5. Z 276 stavů bez pomůcek a 2 011 s pomůckami nemá žádný auto na P5.
- **L80:** Bez pomůcek je dosažitelných 108 ustálených stavů; P1 a P5 lze obsadit po jednom, ne zároveň. Existuje skutečná hra s oběma obsazenými: c3_0, c3_1, c3_2, c2_0, koupit místo, c1_0. Koncová rozestavení: P1 c1_0, P4 c3_2, P5 c2_0. Žádný jeřáb, změna pravidel ani přesun čekacího místa. Přepočet s povolenými pomůckami: 984 stavů s obsazeným P1 a P5 z celkem 4 825.
- Uvedená čísla nejsou počty všech různých posloupností ťuknutí: různé historie v totožném ustáleném stavu řešič sloučí. Stav rozlišuje i skutečná čekací místa. Po Zpět se běžná hra vrací do dříve dosažitelného stavu.
- **GAME:** zachycený obraz skutečné hry při obnovení platné uložené partie. Profil má pro test odemčenou zvolenou úroveň. Herní kód sám přehraje uvedené příkazy a určí místo aut.
- **QA-STAGED:** doplňková kontrolní scéna. Pouze pro obrázek byly jeden nebo dva herní modely přesunuty z běžné startovní plochy na jinak nedostupná krajní místa. Neslouží jako důkaz povoleného tahu nebo změněné obtížnosti.
- Mobilní rozměry jsou velikosti viewportu prohlížeče v CSS pixelech při DPR 1. Nejde o fotografii ani měření fyzického iPhonu.

## Reprodukce
`node tests/campaign046/visual-witness.mjs`: úplný průchod ustálenými stavy zvolených úrovní. Výsledek `witnesses.json` obsahuje příkazy i obsazená místa.
`QA_ROOT=<kořen-postcard> QA_TAG=before|after QA_CHROME=<chromium> node tests/campaign046/visual-capture.mjs`: shodný fotoaparát, modely, dev režim reálného herního rendereru, pozastavená animační fáze 1,25 sekundy. Každý snímek 390×844, 375×667 nebo 1280×720. Úroveň 1 a 80 navíc 900×1600 pro detail. `L*-GAME` bez přidaných aut, `L*-QA-STAGED` je odlišeno názvem. Nezaměňovat pozastavený render za měření FPS.
`QA_BUILD=<vydané-soubory> QA_CHROME=<chromium> node tests/campaign046/visual-native.mjs`: nativní snímky přímo z nezměněných minifikovaných souborů (bez scénových háčků), reálný animační čas, stejná uložená partie včetně povolené historie. Matice ve složce shipping.
`QA_CHROME=<chromium> node tests/campaign046/visual-compare.mjs`: složí nezvětšené výřezy ze shodné dvojice renderů. Tabulky v audit.json obsahují viewport, název, skutečné souřadnice stání a jejich obsazení.
