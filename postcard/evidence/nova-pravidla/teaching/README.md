# Výuka ve skutečném prohlížeči

Snímky obrazovky jsou z lokálního spuštění přesného produkčního sestavení pro samostatný náhled /nova-pravidla/, nikoliv kreslené ukázky. Použitá verze JavaScriptu má SHA-256 `93f13109446528f1c534e0b9aa7c36df29f08075dd3a27360f79f416431b7f93`. `captures.json` uvádí skutečně pořízené viewporty, úrovně, přístavy a rozměry. Bez vyhraných či předvyplněných záznamů, pouze veřejné ovládání náhledu; bez úprav ostrého uložení.

Použit byl Chromium 151 a softwarový WebGL. Na každé zachycení se nechal vykreslit úplný původní snímek hry včetně všech draw calls a stínů, poté se pozastavil další requestAnimationFrame. Z původního okna, bez překreslení či náhrady uživatelského rozhraní, jej zachytil Chrome DevTools Protocol `Page.captureScreenshot`. Nejde o záznam na fyzickém telefonu, měření FPS ani lidský test. Montáž pouze zmenšuje a skládá skutečné přiložené snímky.

Reprodukce během jednoho lokálního běhu (z adresáře postcard; pro kontrolu pixelů je potřeba Python s Pillow):

```sh
QA_BUILD=/absolutni/cesta/k/hotovemu/buildu QA_OUT=/tmp/dockside-teaching QA_CHROME=/cesta/k/chrome QA_RAW=1 node tests/nova-pravidla/capture-signs.mjs
python tests/nova-pravidla/check-screenshots.py /tmp/dockside-teaching
```

Porovnání původního viewportu s nezávisle přečteným WebGL framebufferem téže chvíle dává `frame-check.json`; rozdíl zahrnuje zlomkové CSS souřadnice, vyhlazení a kompresi JPEG. Špatné kontrolní snímky z pokusů s odděleným kompozitorem nejsou součástí důkazů.
