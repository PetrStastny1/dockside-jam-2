# Nezávislá kontrola: nevznikly jen nové zákazové značky?

Porovnal jsem každý legální tah v dosažitelném grafu se **stejnou pozicí bez nových pravidel**. Za nové strategické rozhodnutí počítám pouze pozici, kde existuje vítězná volba a jiná, skutečně povolená volba následně znemožní výhru výhradně kvůli novému pravidlu. Kliknutí, které jen zatroubí a nic nezmění, se nepočítá.

| | První interní návrh | Verze po opravě |
|---|---:|---:|
| Řešitelné přepracované úrovně | 80/80 | 80/80 |
| Úrovně s aspoň jedním takovým rozhodnutím | 47/80 | **78/80** |
| Rozhodovací pozice | 193 | **365** |

V první podobě neměla kromě úvodní lekce téměř celá expresní kapitola takové rozhodnutí: rychlá auta pouze odmítala některá klepnutí, na která by pozorný hráč stejně nepomyslel. Po změně rozdělení míst v jízdních řádech má **každá z úrovní 21–40** alespoň jednu skutečnou volbu s následkem. V L21 nechá jedno další červené auto odjet s místem, které potřebuje expres; v L23 má ztráta takového rozhodnutí dvacet různých dosažitelných situací. L41 a L81 jsou dvě úvodní lekce bez *nové* pasti; běžný způsob prohry v nich zůstal.

Výsledek dokládá, že nové mechaniky mění rozhodování, nikoli že skuteční hráči zůstanou déle nebo že je něco srozumitelné do deseti sekund. Návrat další den a skutečnou lidskou zábavnost jsme neměřili.

Reprodukce: `node tests/nova-pravidla/decisions.mjs`, úplné svědecké posloupnosti v [decision-audit.json](decision-audit.json). Konfigurace nových zakázek SHA-256 `63946c7c41bf896d10104ab562aa205da41b310147d0603f16a1f0b63f8254bc`.
