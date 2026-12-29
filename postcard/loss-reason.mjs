/** Why a crossing was lost, in terms the player can see on the quay. Pure: reads a lost state, changes nothing.
 * Returns {full, kind, plain (a car without a ticket is needed, a reserved one may not go first), dock, ferry, carId, carColor, blockerId, blockerColor}; ids are cars to point at, or null. */
import {preview,ruleIssue} from './rework-core.mjs';
import {lostRuleText} from './rule-copy.mjs';
export function lossReason(s){
 const full=s.waiting.length>=s.waitingCapacity,cars=new Map(s.cars.map(c=>[c.id,c])),found=[];
 const issue=s.rules?.length?ruleIssue(s):null;
 if(issue){
  // Mark the vehicle the player needs to free, even if the car they last tapped
  // is a different colour. Never attribute a rule-gated move to a traffic jam.
  const target=cars.get(issue.blockingCarId)||cars.get(issue.carId),other=cars.get(issue.carId);
  const dock=Number.isInteger(issue.dock)&&issue.dock>=0?issue.dock:null;
  return {full,kind:issue.code,ruleIssue:issue,ruleMarkId:target?.id??null,
   plain:false,dock,ferry:s.boats[dock]?.color??target?.color??s.boats.find(Boolean)?.color,
   carId:other?.id??target?.id??null,carColor:other?.color??target?.color,
   blockerId:target&&other&&target.id!==other.id?target.id:null,blockerColor:target?.color??null};
 }
 for(const b of s.boats){
  if(!b)continue;
  const pilot=b.releaseBy&&!s.relays.includes(b.releaseBy)?b.releaseBy:null,seat=b.manifest?.[b.loaded];
  const kind=pilot?'key':seat?'ticket':'color',need=pilot?[pilot]:seat?[seat]:s.cars.filter(c=>c.color===b.color&&!s.tickets.includes(c.id)).map(c=>c.id);
  for(const id of need){
   const car=cars.get(id),waits=!car&&s.waiting.some(c=>c.id===id);
   if(!car&&!waits)continue;
   const p=car?preview({...s,status:'playing',waitingCapacity:99,rules:[]},id):null,blocker=p&&!p.ok?cars.get(p.blockerId):null;
   // Best explanation first: a named car held back by another car, then a plain colour, then a pilot stuck in a bay.
   const rank=(blocker?0:waits?4:6)+(kind==='color'?1:0);
   found.push({rank,full,kind,plain:kind==='color'&&!!b.manifest?.slice(b.loaded).some(Boolean),dock:b.dock,ferry:b.color,carId:id,carColor:car?.color??b.color,waits,blockerId:blocker?.id??null,blockerColor:blocker?.color??null});
  }
 }
 found.sort((a,b)=>a.rank-b.rank||a.dock-b.dock);
 return found[0]??{full,kind:null,plain:false,dock:null,ferry:null,carId:null,carColor:null,waits:false,blockerId:null,blockerColor:null};
}
const EN={red:'red',blue:'blue',yellow:'yellow',green:'green'},FERRY={red:'Červený',blue:'Modrý',yellow:'Žlutý',green:'Zelený'},ON={red:'červeném',blue:'modrém',yellow:'žlutém',green:'zeleném'},CAR={red:'červené',blue:'modré',yellow:'žluté',green:'zelené'};
/** Two short sentences: what is full, and which car the ferry is missing. */
export function lossText(r,s,lang='en'){
 if(r.ruleIssue)return lostRuleText(r.ruleIssue.code,lang);
 const cs=lang==='cs',n=s.waitingCapacity,first=r.full?(cs?(n===1?'Jediné čekací místo je obsazené.':n===2?'Obě čekací místa jsou obsazená.':`Všechna čekací místa jsou obsazená (${n} z ${n}).`):(n===1?'The only waiting bay is taken.':n===2?'Both waiting bays are taken.':`All ${n} waiting bays are taken.`)):(cs?'Žádné auto už nemůže vyjet.':'No car can get out any more.');
 let second='',stuck=!!r.full&&s.boats.some(b=>b?.releaseBy&&!s.relays.includes(b.releaseBy)&&s.waiting.some(c=>c.id===b.releaseBy));
 // Two cars of one colour: say that it is the other one.
 const twin=r.blockerColor===r.carColor,way=r.blockerId?(cs?` V cestě mu stojí ${twin?'jiné ':''}${CAR[r.blockerColor]} auto.`:twin?` Another ${EN[r.blockerColor]} car is in its way.`:` The ${EN[r.blockerColor]} car is in its way.`):'';
 if(r.kind==='key')second=r.waits?(cs?`Auto s klíčem od lodi samo čeká na svůj trajekt.`:`The car with the key is itself waiting for its own ferry.`):(cs?`${FERRY[r.ferry]} trajekt je zamčený a auto s klíčem ještě nenastoupilo.${way}`:`The ${EN[r.ferry]} ferry is locked and the car with its key has not boarded.${way}`);
 else if(r.kind==='ticket')second=cs?`Další místo na ${ON[r.ferry]} trajektu je rezervované pro auto s lístkem.${way}`:`The next seat on the ${EN[r.ferry]} ferry is reserved for the car with the ticket.${way}`;
 else if(r.plain)second=cs?`${FERRY[r.ferry]} trajekt teď potřebuje ${CAR[r.ferry]} auto bez lístku.${way}`:`The ${EN[r.ferry]} ferry now needs a ${EN[r.ferry]} car without a ticket.${way}`;
 else if(r.kind==='color')second=cs?`${FERRY[r.ferry]} trajekt čeká na ${CAR[r.ferry]} auto.${way}`:`The ${EN[r.ferry]} ferry needs a ${EN[r.ferry]} car.${way}`;
 // The key is lost in the queue: worth saying even when another car is the one in the way.
 if(stuck&&r.kind!=='key')return [cs?'Čekací místa jsou plná a uvízlo tam i auto s klíčem.':'The waiting bays are full and the key car is stuck in one.',second];
 return [first,second];
}
