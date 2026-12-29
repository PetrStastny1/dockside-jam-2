# Dockside Jam 0.9.0 – čtyři nová pravidla

Pravidla navrhl a naprogramoval DOT (PR #17). Po kontrole náhledu dostaly úrovně 42–100 méně značek a pravidla nové obrázky.

## Pravidla
- 21 **Expres** (blesk, přeškrtnuté P): auto nesmí čekat na P.
- 41 **Dvojice na řetězu** (čísla 1 a 2, mezi auty řetěz): po jedničce musí hned v dalším tahu vyjet dvojka.
- 61 **Vlajka s číslem**: číslo na vlajce klesá s každým vyslaným autem, auto s vlajkou musí vyjet dřív, než dojde. Žádný skutečný čas.
- 81 **Sudy a bedny**: žádný náklad nesmí vést o víc než jedno auto, váhy mezi trajekty ukazují stav.

Zakázaný tah nic nestojí a hra řekne proč. Při prvním setkání s pravidlem se nahoře ukáže jeho značka a jedna věta, zmizí po prvním tahu. Pravidlo je „poznané“, jakmile s ním hráč vyhraje (`rulesMet` v uloženém postupu).

## Co se změnilo proti náhledu
- Úrovně 82–100 měly 10–15 značek a až šest druhů pravidel. Teď má každá úroveň od 42 nejvýš tři druhy (zkoušky 50, 60 … 100 nejvýš čtyři), nejvýš sedm značek celkem a nejvýš dvě na jednom autě. Hlídá to test ve `visual.test.mjs`, výběr dělá `simplify.mjs`.
- Plovoucí počítadlo u auta zmizelo, číslo je přímo na vlajce. Trojúhelník a čtverec nahradily sud a bedna.

## Obtížnost (přesné pravděpodobnosti, ne lidé)
| Úrovně | Náhodné tahy vyhrají | Pozorný model vyhraje |
|---|---:|---:|
| 21–40 | 17,1 % | 86,6 % |
| 41–60 | 14,3 % | 87,0 % |
| 61–80 | 11,0 % | 84,7 % |
| 81–100 | 8,4 % | 81,3 % |

V 78 z 80 úrovní pravidlo přidává skutečnou past (povolený tah, po kterém už nejde vyhrát). Výjimkou jsou ukázky 41 a 81. Řádky po úrovních: `evidence/nova-pravidla/urovne-21-100.md`.

## Ověřeno
- `npm test` a `npm run test:forward`: 100 úrovní a 120 denních variant řešitelných, přesné cíle hvězd, každá cesta předem doložená, žádné couvání.
- 4 200 náhodných her s pohybem skutečných modelů (`evidence/nova-pravidla/traffic.json`): 0 odmítnutých tahů, 0 dotyků, 0 couvání.
- Skutečná klepnutí na telefonu i počítači, česky i anglicky: zakázaný tah, prohra s vysvětlením, vrácení, výhra.

Neověřeno: fyzický telefon, zábavnost a návratnost u lidí.

# 0.9.1 – po nezávislém kritikovi
Kritik (hrál 0.9.0): šance 75–80 %, dva závažné nálezy. Opraveno:
- Tlačítko ✕ při odtahu zakrývalo na širokých oknech auto vlevo dole. Teď stojí na místě tlačítka pomůcek.
- Když auto musí čekat, i když jeho loď stojí u mola, hra řekne proč (zamčená loď, místo pro auto s lístkem, lístek na pozdější místo) a tečkami spojí značku na lodi s autem, kterému patří.

Menší: zablokované auto ukáže červenou cestu k překážce, text u klíče i lístku je přesnější, prohra v úrovni 3 zmíní uvízlý klíč, expres má blesk místo šipky, odtah má lano až nahoru a žádný useknutý stín, Split nemá zbytky vody u domu, klepnutí na „★ P“ vysvětlí třetí hvězdu, denní zakázky jsou zhruba dvojnásobné (i odměny), první vzhledy v obchodě jsou levnější a dřív, angličtina je všude americká.

1 600 her s odtahem a místem navíc po úpravě jeřábu: 0 odmítnutých tahů, 0 dotyků.

# 0.9.2 – po druhém kole
Tentýž kritik znovu odehrál 0.9.1: oba závažné nálezy opravené, verdikt ODESLAT, šance asi 85 %. Podle jeho drobností: hlášky mají 13–18 px a zmizí při dalším tahu i při zrušení odtahu, věta o třetí hvězdě správně skloňuje, vrácený odtah nebo místo navíc vrátí mince (a odtah jde použít znovu).

# 0.9.3 – rychlejší auta (přání majitele)
Auta mají o 30 % vyšší rychlost (`TEMPO` v `motion044.mjs`) a 1,7× větší zrychlení, mez natáčení zůstala na 320°/s, aby se netočila na místě. Výměna trajektů je o 18 % kratší (`FERRY_TEMPO` ve `voyage044.mjs`), jinak by auta u mola jen déle čekala. Průměrná jízda trvá 2,78 s místo 3,59 s, volná cesta na loď 1,4 s místo 1,8 s, celá úroveň při klepání po 0,55 s je o 16 % kratší.
3 840 náhodných her (100 úrovní a 60 denních, bez pomůcek i s nimi): 0 odmítnutých tahů, 0 dotyků, 0 couvání.
