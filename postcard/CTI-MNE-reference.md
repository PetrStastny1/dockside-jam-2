# Dockside Jam: 3D scéna

Spuštění: `npm install`, `npm run dev`. Stránka přehrává celý 18sekundový děj dokola, `?t=5.7` zastaví jeden okamžik. Děj je napevno daný, pravidla hry tu nejsou.

## Soubory
- `main.js`: celá scéna. Hlavní části: moře v pozadí (`back`), stíny a čáry (`flat`), lak (`tint`), auto (`car`), loď s rampou a pěnou (`ferry`), jízda (`trip`, `pose`, `height`), trasa z teček (`dots`), odplouvání (`sail`), rampa (`lift`), horní lišta (`hudDraw`).
- `public/plate.webp`: prázdný přístav, 1080 × 1920. `public/sea.png`: maska moře (bílá = voda). `public/lines.png`: čáry pro rozložení z videa.
- `public/car.glb` (10 tisíc trojúhelníků), `public/ferry.glb` (42 tisíc). Jsou stlačené (meshopt), loader proto potřebuje `MeshoptDecoder` jako v `main.js`. Modely vznikly v účtu majitele na Meshy. Jsou modré, ostatní barvy dělá `tint` v shaderu.
- Šest okamžiků z videa v jednom obrázku: https://petrstastny1.github.io/ruffo/dockside-jam/scena.jpg

## Čísla, na kterých stojí celý obraz
- Kamera: fov 28.0725° svisle, poměr 9:16, pozice (0, 15.97, 12.38885), sklon 52.1972° dolů. Je spočítaná podle perspektivy obrazu, neměň ji. Jiný poměr stran řeš ořezem celé scény, ne jinou kamerou.
- Měřítko: auto je dlouhé asi 1 jednotku a při yaw 0 míří k moři (−z). Zem je y = 0, hladina y = −0.2, hrana mola z = −1.42.
- `P(px, py)` převádí bod předlohy 900 × 1600 na zem. Kliknutí převáděj stejně, paprskem na rovinu y = 0.
- Parkoviště: x od −2.4 do 2.4, z od 0.38 do 4.1. Mřížka 4 × 3 má tedy buňku 1.2 × 1.24.
- Čekací místa: středy v předloze x = 197, 319, 470, 590, 711 a y = 744 (při umístění přičti k y 13 jako funkce `at`).
- Kotviště: `berth(334)` a `berth(668)`. Místa na palubě: `SLOTS`, čtyři na loď.
- Lak v lineárních barvách: modrá (0.012, 0.135, 0.66), žlutá (0.98, 0.55, 0.012), zelená (0.055, 0.30, 0.03), červená (0.62, 0.012, 0.016).

## Kontrola kolizí
- Auta: každou 1/30 s porovnej otočené obdélníky všech viditelných aut (šířka asi 0.45, délka asi 1.03) testem oddělujících os. Mezera nesmí být záporná.
- Nájezd: část auta mezi molem a lodí nesmí přečnívat rampu (polovina šířky 0.69).
- Lodě: obrys trupu na hladině promítni do obrazu a přečti `sea.png`. Mimo zakotvení smí ležet jen na bílé. Pravá loď proto musí nejdřív uhnout doleva kolem ostrova (křivka `OUT[1]`) a levé kotviště musí být v tu chvíli volné.

## Telefon
Stínovou mapu zmenši na 2048 a rozlišení omez na dvojnásobek CSS pixelů. Celá scéna má i se stíny asi 550 tisíc trojúhelníků na snímek. Na skutečném telefonu zatím nikdo neměřil.
