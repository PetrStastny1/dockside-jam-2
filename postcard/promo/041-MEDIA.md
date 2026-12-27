# 0.4.1: natáčení úrovní 3, 6 a 10

Natáčí se **nezměněný distribuční adresář** hry (včetně výsledného JS a CSS), nikoli rekonstruovaná animace. Nic se nestahuje z herních portálů. Zásah do herního zdroje, času, kvality grafiky ani výsledku není k natáčení potřeba.

Po `npm ci` v adresáři `postcard` zpřístupněte Playwright (`require('playwright')`), Chromium s WebGL2/Mesa, Python 3, FFmpeg s libx264/AAC a ffprobe. Pro vykreslování na skutečném telefonním GPU se tato zkouška nepoužívá.

```sh
QA_CHROME=/cesta/k/chromiu node tests/campaign041/audio-native.mjs
QA_CHROME=/cesta/k/chromiu PROMO_BUILD=/cesta/k/finalnimu/postcard \
  PROMO_OUTPUT=/tmp/dockside-041-film PROMO_LANGUAGE=cs \
  node promo/campaign041-capture.mjs
python3 promo/campaign041-highlights.py /tmp/dockside-041-film
```

- Každá úroveň začíná s prázdným pokusem. Před spuštěním se založí lokální postup pro zpřístupnění daného čísla; samotné tahy jsou nativní dotyky na auta. Skript v Node najde platné řešení, ale nemůže přepisovat herní stav v již běžící hře. Po posledním klepnutí čeká na skutečné nakládání a výsledkovou kartu. Počet tahů na kartě a záznam v úložišti se ověřují.
- Prohlížeč vydává pouze skutečně zobrazené snímky. MP4 má časovou základnu 30 snímků/s; do dalšího předloženého snímku se drží předchozí obraz. Přenosová frekvence snímků při softwarovém vykreslení není snímkovou frekvencí fyzického telefonu. Animace se neurychluje a mezisnímky se nedopočítávají.
- Chromium rozvětví již hotový výstup hry do nahrávky MediaRecorder (Opus). Míchání zůstává stejné jako při hraní. Zvuk se převede na AAC bez normalizace hlasitosti. Reproduktor ani mikrofon telefonu není zdrojem měření.
- Celý záznam všech tří vítězství: `Dockside-Jam-041-full.mp4`. Kratší verze stejných scén s časovými střihy: `Dockside-Jam-041-levels-3-6-10.mp4`. Soubor `highlights.json` uvádí zdrojové intervaly, kontrolní součet videa, LUFS-I, skutečnou špičku dBTP a naměřenou rychlost přijímaných snímků.
- `capture-report.json` obsahuje kontrolní součty všech natočených distribučních souborů, zdrojových modulů a plných záběrů. `contact-3-6-10.jpg` tvoří skutečně dekódované snímky ze začátku, středu a konce každého střihu. Nahrávací a testovací nástroje nepatří do publikované aplikace.
