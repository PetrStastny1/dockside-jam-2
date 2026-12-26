# Dockside Jam 2 — první přístav, schvalovací verze

**Rozsah:** 10 úrovní, záměrné zastavení před dalšími 470 úrovněmi. Nové samostatné veřejné repo PetrStastny1/dockside-jam-2. Původní repo, větev release/dockside-jam-v1.4, zůstala na stejném commitu 2374453f6097d74ef74d966b3a5e25ccfa7f180c. Nebyly provedeny žádné změny ve starém repu, žádný upload na herní portál, platba ani smlouva.

## Co bylo rozhodnuto

Původní koncept sousedících stejně barevných aut není sám o sobě první na trhu (Car Park Jam); Carousel Lot má mimo jiné několik trajektových jízdních řádů a automatické nalodění. Podrobný průzkum: COMPETITION.md. Vlastní charakter této verze je celá bočně propojená kolona, reálné následování zvoleného vedoucího vozidla, současné rozhodování mezi dvěma jízdními řády, atomická kapacita čekací řady a bonus za naplnění celé lodi jedinou kolonou. Průchod kolony je deterministický. Zablokované kliknutí nemění stav ani skóre. Interpretace, pravidla a budoucí obsah jsou v DESIGN.md.

## Finální stav

- Jeden skutečný 3D svět v Three.js, žádné obrázky jako náhrada aut ani lodí. Autorská procedurální geometrie a textury, originální audio.
- Dvě nezávislé trajektové řady po manifestu, 5 čekacích stání, automatický přestup, bonus, plynulé naložení a odjezd, input i během animace. Pomocné akce undo, bezpečné zamíchání, přídavné šesté místo, nastavení, pauza, zvuk, EN/CS, lokální postavení přístavu, mince a kosmetika.
- První mapa je neprohratelná (2 tahy); nejdelší referenční řešení 12 tahů. Úrovně 5 a 10 těžší, 6 oddechová.
- Vyčerpávající analýza 843 tříd stavů, 2 647 přijatých jednotlivých kliknutí, 7 200 odmítnutých bez změny stavu v celém core testu (včetně terminálních stavů). Všechny solverové postupy jsou konkrétně přehrány.
- Navíc 30 000 nezávislých simulací obtížnosti. Přesná eventualita náhodného klikání: L5 23,33 %, L10 20,99 %. Opatrná stochastická strategie 47,31 % / 42,19 %; běžné L4/L7/L8/L9 80,69 % / 80,70 % / 77,89 % / 71,60 %. Nejde o skutečné lidi.
- Nezávislý prohlížečový průchod z čistého uložení: 10/10 výher, 73 tahů, 30/30 hvězd, 911 mincí, jedna truhla. Skutečné dotyky a rozhraní, pouze prezentační časová osa zrychlena a rasterizace potlačena během dlouhého automatizovaného průchodu, žádná změna pravidel nebo výsledků. Samostatný finální produkční nativní test prvního levelu bez zrychlení či QA observeru: obě kolony, 3 hvězdy, +91 mincí, další level, žádné chyby.
- Všech 6 požadovaných rozlišení: real WebGL kontrola hustého 21-autového levelu 5, žádný střed auta mimo obraz / pod aktivním HUD, bez nechtěných tahů; 836×470 legální dotyk ověřen. Po kritice landscape kamera rotuje jednu skutečnou 3D scénu; parkoviště zabírá šířku, ne malý ostrov uprostřed moře.
- Chromium a Linux WPE WebKit skutečné prohlížeče; Firefox v dostupném headless prostředí bez WebGL2 kontextu, tudíž kompatibilita Firefoxu neověřena.
- 19 automatizovaných regresních testů, samostatný level census a všechny čtyři varianty sestavení prošly. Preview SDK-free, Poki/CG Basic/Full pouze lokální RC, žádný upload portálu. Finální preview surové soubory 625 357 B, HTTP přenos 625 176 B; oba pod 8 MB.

## Finální měření / omezení

SHA-256 preview index c5a65535520700683cfa1a52c11902bdee9fe70c5425b18b8f66bbe00d48070b, JS 54ca9bbfcf7e6e9281b8ef25b428df47cf8283241fff9837b894ad8f6bcf5142. Souborový manifest v docs/evidence/preview-manifest.json.

Headless Linux Chromium se software WebGL (SwiftShader), nikoli fyzický telefon: 390×844, skutečné DPR 1,30, studený start 4,562 s na simulovaných 4 Mb/s; 836×470 DPR1 3,353 s. Počítání callbacků a skutečných WebGL submission snímků vykázalo velmi nízký výkon na software GPU (390×844 steady 12,48 rAF/s a 4,49 submission/s, 836×470 9,92 / 3,47; pohyb ještě pomalejší). Cíl 60 FPS tedy **nebyl potvrzen**. Nejde o předpověď hardwarového telefonu. Finální skutečný nativní první level v rozbaleném preview ZIPu zaznamenal logické naplnění první lodi po 4,010 s a výsledkové okno po 14,814 s od prvního dotyku za dané software zátěže; nulové runtime a síťové chyby. Kompletní měření: docs/evidence/performance.json a production-native-smoke.json.

Styl je výrazná vlastní 3D miniatura, nikoli fotorealistický render předlohy. Skutečné snímky stejného levelu 5 (lokální QA fixture s dokončenými prvními 4) na 390×844 a 1280×720 vedle původní předlohy jsou v evidence/qa/comparison-*.png. Nezávislá kritika v QA.md označuje výtvarnou věrnost za 7/10, portrét a opravenou kompozici na šířku za 8/10. Nejsou to výsledky lidského playtestu.

**Další krok až po OK:** fyzický telefon, reálné hráčské posouzení prvních deseti úrovní, profilování výkonu a vizuálního dojmu; následné rozšíření na 24×20 jen po výslovném schválení. Cíl ≤10 % náhodných výher od L20 zatím nelze ověřit, protože L20 záměrně neexistuje.

6 interních vývojových/QA agentů GPT-6.2 Astra Ultra pracovalo souběžně na této etapě. Žádné separátní Work/Codex úlohy.
