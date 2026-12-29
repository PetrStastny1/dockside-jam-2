// Presentation only. Never decides whether a car can leave.
const rules={
 express:['Express crossing','Expresní přeprava','The lightning car can’t wait in P. Send it when a ferry can take it.','Auto s bleskem nesmí čekat na P. Pošli ho, až pro něj bude místo na lodi.'],
 tandem:['Chained pair','Dvojice na řetězu','Clear the way for both: send car 1, then car 2 on your very next move.','Uvolni cestu oběma: pošli auto 1 a hned v dalším tahu auto 2.'],
 deadline:['Numbered flag','Vlajka s číslem','The number says how many cars may still leave. The flagged car must be one of them.','Číslo ukazuje, kolik aut ještě smí vyjet. Auto s vlajkou musí být mezi nimi.'],
 balance:['Barrels and crates','Sudy a bedny','Take turns: neither barrels nor crates may get more than one car ahead.','Střídej je: sudy ani bedny nesmí vést o víc než jedno auto.']
};
// The first meeting with a sign: which signs to show and what they ask for. Levels 1, 3 and 5 teach the basics the same way.
const first={
 colors:[[],'Send each car to a ferry of its color. The rest wait in P.','Pošli auto na loď stejné barvy. Ostatní počkají na P.'],
 key:[['key','lock'],'Board the key car to open the locked ferry.','Až auto s klíčem nastoupí na svou loď, zamčená se otevře.'],
 ticket:[['ticket'],'That seat is for the ticket car. Others wait until it boards.','To místo patří autu s lístkem. Dokud nenastoupí, ostatní čekají.'],
 express:[['exp','nodwell'],'This car can’t wait in P. Send it when its ferry is here.','Tohle auto nesmí čekat na P. Pošli ho, až připluje jeho loď.'],
 tandem:[['link1','link2'],'Send car 1 and car 2 right after it.','Pošli jedničku a hned po ní dvojku.'],
 deadline:[['turn:3'],'The number drops with every car sent. Send the flagged car before it runs out.','Číslo klesá s každým autem. Auto s vlajkou pošli dřív, než dojde.'],
 balance:[['panL','panR'],'Take turns: a barrel, a crate, a barrel, a crate.','Střídej je: jednou sud, jednou bedna.']
};
// Why a car went to a bay although a ferry of its color stands there.
const held={
 lock:['This ferry is locked. The key car has to board first.','Tahle loď je zamčená. Nejdřív musí nastoupit auto s klíčem.'],
 ticket:['The next seat is for the ticket car. This one waits.','Další místo patří autu s lístkem. Tohle zatím čeká.'],
 early:['This ticket is for a later seat. Fill the seats before it.','Tenhle lístek platí na pozdější místo. Nejdřív zaplň ta před ním.']
};
export const heldText=(kind,lang)=>held[kind]?.[lang==='cs'?1:0]||'';
export const firstHint=(kind,lang='en')=>first[kind]?{signs:first[kind][0],text:first[kind][lang==='cs'?2:1]}:null;
export function ruleHelp(active=[],lang='en'){
 const cs=lang==='cs'?1:0;
 return Array.from(new Set(active.map(r=>r.type))).filter(k=>rules[k]).map(k=>[rules[k][cs],rules[k][2+cs]]);
}
const tap={
 express:['The express car needs a ferry seat. It can’t wait in P.','Expres potřebuje místo na lodi. Na P čekat nesmí.'],
 'tandem-first':['Send car 1 before its partner.','Nejdřív pošli auto 1, potom jeho dvojku.'],
 'tandem-next':['Car 1 is off! Send its partner next.','Jednička vyjela. Teď pošli její dvojku.'],
 deadline:['The flag says 1. Send that car now!','Na vlajce je 1. Teď musí jet auto s vlajkou!'],
 barrels:['Barrels are ahead. Send a crate first.','Sudy vedou. Nejdřív pošli auto s bednou.'],
 crates:['Crates are ahead. Send a barrel first.','Bedny vedou. Nejdřív pošli auto se sudem.']
};
export const blockedRuleText=(code,lang,issue)=>tap[code==='balance'?issue?.rule?.right?.includes(issue.carId)?'crates':'barrels':code]?.[lang==='cs'?1:0]||'';
const stop={
 express:[['The express car can’t wait,','and no ferry can take it now.'],['Expres nesmí čekat','a žádná loď ho teď nevezme.']],
 'tandem-first':[['Car 2 cannot leave yet,','because its partner must go first.'],['Dvojka teď nesmí vyjet,','protože nejdřív musí vyjet její jednička.']],
 'tandem-next':[['Car 1 has left,','but its partner can’t follow on this turn.'],['Jednička vyjela,','ale její dvojka teď nemůže za ní.']],
 deadline:[['The flagged car has to leave now,','but you can’t send it on this turn.'],['Auto s vlajkou musí vyjet hned,','ale v tomhle tahu ho už poslat nejde.']],
 balance:[['One load is ahead,','and no car with the other one can leave.'],['Jeden náklad vede','a žádné auto s druhým teď nemůže vyjet.']]
};
export const lostRuleText=(code,lang)=>stop[code]?.[lang==='cs'?1:0]||null;
