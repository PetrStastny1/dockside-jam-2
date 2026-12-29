// 25 real harbours, four levels each. Pictures: public/harbours (built by tools/harbours/build.py from the owner's paintings).
// 'home' is the original painted quay in public/scene3d and must look exactly as before.
export const LEVELS_PER_HARBOUR=4;
export const harbours=[{"id":"home","name":{"en":"Saffron Quay","cs":"Šafránové nábřeží"},"country":{"en":"Dockside","cs":"Dockside"}},
 {"id":"rovinj","name":{"en":"Rovinj","cs":"Rovinj"},"country":{"en":"Croatia","cs":"Chorvatsko"}},
 {"id":"split","name":{"en":"Split","cs":"Split"},"country":{"en":"Croatia","cs":"Chorvatsko"}},
 {"id":"kotor","name":{"en":"Kotor","cs":"Kotor"},"country":{"en":"Montenegro","cs":"Černá Hora"}},
 {"id":"venice","name":{"en":"Venice","cs":"Benátky"},"country":{"en":"Italy","cs":"Itálie"}},
 {"id":"athinios","name":{"en":"Santorini","cs":"Santorini"},"country":{"en":"Greece","cs":"Řecko"}},
 {"id":"istanbul","name":{"en":"Istanbul","cs":"Istanbul"},"country":{"en":"Turkey","cs":"Turecko"}},
 {"id":"geiranger","name":{"en":"Geiranger","cs":"Geiranger"},"country":{"en":"Norway","cs":"Norsko"}},
 {"id":"hamburg","name":{"en":"Hamburg","cs":"Hamburk"},"country":{"en":"Germany","cs":"Německo"}},
 {"id":"copenhagen","name":{"en":"Copenhagen","cs":"Kodaň"},"country":{"en":"Denmark","cs":"Dánsko"}},
 {"id":"stockholm","name":{"en":"Stockholm","cs":"Stockholm"},"country":{"en":"Sweden","cs":"Švédsko"}},
 {"id":"helsinki","name":{"en":"Helsinki","cs":"Helsinky"},"country":{"en":"Finland","cs":"Finsko"}},
 {"id":"tallinn","name":{"en":"Tallinn","cs":"Tallinn"},"country":{"en":"Estonia","cs":"Estonsko"}},
 {"id":"gdansk","name":{"en":"Gdańsk","cs":"Gdaňsk"},"country":{"en":"Poland","cs":"Polsko"}},
 {"id":"amsterdam","name":{"en":"Amsterdam","cs":"Amsterdam"},"country":{"en":"Netherlands","cs":"Nizozemsko"}},
 {"id":"dover","name":{"en":"Dover","cs":"Dover"},"country":{"en":"United Kingdom","cs":"Velká Británie"}},
 {"id":"dublin","name":{"en":"Dublin","cs":"Dublin"},"country":{"en":"Ireland","cs":"Irsko"}},
 {"id":"honfleur","name":{"en":"Honfleur","cs":"Honfleur"},"country":{"en":"France","cs":"Francie"}},
 {"id":"porto","name":{"en":"Porto","cs":"Porto"},"country":{"en":"Portugal","cs":"Portugalsko"}},
 {"id":"lisbon","name":{"en":"Lisbon","cs":"Lisabon"},"country":{"en":"Portugal","cs":"Portugalsko"}},
 {"id":"gibraltar","name":{"en":"Gibraltar","cs":"Gibraltar"},"country":{"en":"British territory","cs":"Britské území"}},
 {"id":"barcelona","name":{"en":"Barcelona","cs":"Barcelona"},"country":{"en":"Spain","cs":"Španělsko"}},
 {"id":"marseille","name":{"en":"Marseille","cs":"Marseille"},"country":{"en":"France","cs":"Francie"}},
 {"id":"naples","name":{"en":"Naples","cs":"Neapol"},"country":{"en":"Italy","cs":"Itálie"}},
 {"id":"valletta","name":{"en":"Valletta","cs":"Valletta"},"country":{"en":"Malta","cs":"Malta"}}];
export const seas=[["Adriatic Sea","Jaderské moře"],["From the Aegean to the North","Z Egejského moře na sever"],["Baltic and North Sea","Balt a Severní moře"],["Channel and Atlantic","Kanál a Atlantik"],["Western Mediterranean","Západní Středomoří"]];
export const harbourIndex=number=>Math.min(harbours.length-1,Math.max(0,Math.floor((number-1)/LEVELS_PER_HARBOUR)));
export const harbourOf=number=>harbours[harbourIndex(number)];
/** A new harbour begins with levels 5, 9, 13 … */
export const opensHarbour=number=>number>1&&number<=harbours.length*LEVELS_PER_HARBOUR&&(number-1)%LEVELS_PER_HARBOUR===0;
/** Daily puzzles visit another harbour every day; 7 and 25 share no factor, so all 25 come before one repeats. */
export const harbourOfDay=epochDay=>harbours[(((epochDay*7)%harbours.length)+harbours.length)%harbours.length];

/** Row of the painted waterline in the 1080x1920 game picture (printed by tools/harbours/build.py). The first quay has open sea. */
export const HORIZON={'home+wide':226,amsterdam:246,athinios:283,barcelona:267,copenhagen:224,dover:223,dublin:242,gdansk:327,geiranger:246,gibraltar:172,hamburg:241,helsinki:234,honfleur:181,istanbul:242,kotor:221,lisbon:221,marseille:268,naples:222,porto:258,rovinj:275,split:186,stockholm:233,tallinn:290,valletta:262,venice:197};
