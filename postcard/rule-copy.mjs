// Presentation only. Never decides whether a car can leave.
const rules={
 express:['Express crossing','Expresní přeprava','The double-arrow car skips parking. Send it when a ferry can take it.','Auto s dvojitou šipkou nesmí čekat. Pošli ho, až pro něj bude místo na lodi.'],
 tandem:['Linked pair','Spřažená dvojice','Clear the way for both: send car 1, then car 2 on your very next move.','Uvolni cestu oběma: pošli auto 1 a hned v dalším tahu auto 2.'],
 deadline:['Tide window','Přílivové okno','Send the flagged car before its last buoy goes dark. One car sent uses one turn.','Pošli auto s vlajkou, než zhasne poslední bóje. Každé vyslané auto spotřebuje jeden tah.'],
 balance:['Balanced loads','Vyvážený náklad','Send cars from both sides of the scale. Neither group can be more than one car ahead.','Posílej auta z obou stran vah. Žádná skupina nesmí vést o víc než jedno auto.']
};
export function ruleHelp(active=[],lang='en'){
 const cs=lang==='cs'?1:0;
 return Array.from(new Set(active.map(r=>r.type))).filter(k=>rules[k]).map(k=>[rules[k][cs],rules[k][2+cs]]);
}
const tap={
 express:['The express car needs a ferry seat. It can’t wait in P.','Expres potřebuje místo na lodi. Na P čekat nesmí.'],
 'tandem-first':['Send car 1 before its partner.','Nejdřív pošli auto 1, potom jeho dvojku.'],
 'tandem-next':['Car 1 is off! Send its partner next.','Jednička vyjela. Teď pošli její dvojku.'],
 deadline:['Last buoy! Send the flagged car now.','Poslední bóje! Teď pošli auto s vlajkou.'],
 balance:['This side is ahead. Send a car from the other side of the scale first.','Tahle strana vede. Nejdřív pošli auto z druhé strany vah.']
};
export const blockedRuleText=(code,lang)=>tap[code]?.[lang==='cs'?1:0]||'';
const stop={
 express:[['The express car can’t wait,','and no ferry can take it now.'],['Expres nesmí čekat','a žádná loď ho teď nevezme.']],
 'tandem-first':[['Car 2 cannot leave yet,','because its partner must go first.'],['Dvojka teď nesmí vyjet,','protože nejdřív musí vyjet její jednička.']],
 'tandem-next':[['Car 1 has left,','but its partner can’t follow on this turn.'],['Jednička vyjela,','ale její dvojka teď nemůže za ní.']],
 deadline:[['The flagged car has to leave now,','but you can’t send it on this turn.'],['Auto s vlajkou musí vyjet hned,','ale v tomhle tahu ho už poslat nejde.']],
 balance:[['One side of the scale is ahead,','and none of the other side’s cars can leave.'],['Jedna strana vah už vede','a z druhé teď nemůže vyjet žádné auto.']]
};
export const lostRuleText=(code,lang)=>stop[code]?.[lang==='cs'?1:0]||null;
