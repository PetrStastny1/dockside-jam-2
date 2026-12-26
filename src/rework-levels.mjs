/**
 * Postcard harbor / 10 bespoke shifts, never generated at runtime. Each
 * timetable seat corresponds to one real car. Direction affects the parked
 * model, not escape legality: steering follows the illuminated road.
 */
// Exact shortest routes, independently certified by IDA* and checked in CI.
const PAR=[2,4,4,8,10,4,9,9,10,11];
const swatch={R:'red',B:'blue',Y:'yellow',G:'green',P:'purple',O:'orange'};
const ferry=s=>s.split(' ').map(v=>({color:swatch[v[0]],capacity:Number(v.slice(1))}));
function shift(number,en,cs,rows,left,right,hero,intent,difficulty='normal'){
 const id='hb-'+String(number).padStart(2,'0'),w=rows[0].length,cars=[];
 for(let y=0;y<rows.length;y++){
  if(rows[y].length!==w)throw Error('uneven shift '+id);
  for(let x=0;x<w;x++){
   const ch=rows[y][x];if(ch==='.')continue;
   if(!swatch[ch])throw Error('bad paint');
   // Neighboring cars look neatly parked in contiguous lanes, with a handful
   // of side-facing models where the authored row naturally permits them.
   const dir=y===0?'N':(x+2*y)%5===0?'W':(2*x+y)%5===1?'E':'N';
   cars.push({id:'c'+x+'_'+y,color:swatch[ch],x,y,dir});
  }
 }
 return {id,index:number-1,number,par:PAR[number-1],name:{en,cs},width:w,height:rows.length,cars,ferries:[ferry(left),ferry(right)],waitingCapacity:5,tutorialCar:hero,intent,difficulty};
}
export const levels=[
 shift(1,'First crossing','První plavba',[
  'R..B','RR.B','...B'
 ],'R3','B3','c0_0','A pair of separate three-car dispatches. Learn by touching; neither can spoil the other.','tutorial'),
 shift(2,'The hairpin','Vlásenka',[
  'YR..','YRY.','YYR.','..R.'
 ],'Y5','R4','c0_0','A U-shaped yellow motorcade; the car behind the inner lane cannot cross another car. A top red clears the shortcut.','tutorial'),
 shift(3,'Market day','Trh u mola',[
  'YYRB','GYRB','G.RB','G..B'
 ],'R3 G3','B4 Y3','c2_0','Yellow and green may wait for a later ferry. Open the red alley and see the waiting tickets board on arrival.','tutorial'),
 shift(4,'Two alleyways','Dvě uličky',[
  'YYYY','RRGG','RGRB','BBY.'
 ],'G3 R4','B3 Y5','c1_0','A four-car yellow promenade conceals the quay behind it. Taking just part of the row can preserve the last open holding space.'),
 shift(5,'Flower market','Květinový trh',[
  'YY.P','PGGP','RBYY','RBGB','.BGR'
 ],'R3 Y4 G4','B4 P3','c0_0','A break in the market frontage tempts the player to queue purple. Draw a shorter violet line to leave room for the narrow back alleys.','hard'),
 shift(6,'Afternoon swim','Odpoledne u moře',[
  'B..R','BBRR','G..Y','GGYY'
 ],'B3 G3','R3 Y3','c0_0','A scenic breather: four tidy curved convoys, four perfect load celebrations.','rest'),
 shift(7,'Lemon grove','Citronový háj',[
  'BBYR','RYYG','GGYR','.GBB'
 ],'B4 Y4','R3 G4','c1_0','The whitewashed frontage splits lemon tickets between red and blue entries. Opening one lane can rescue a rear green ticket.'),
 shift(8,'The violet arch','Fialová brána',[
  'BYYP','PBBP','RGGP','RRBG'
 ],'R3 P4','B4 Y2 G3','c0_0','The violet three-car arch overlooks the lowered red and blue decks. Taking only two from the arch can save a space for a hidden target.'),
 shift(9,'The double bill','Dvojí jízdenka',[
  'GYYR','GRYR','PBGB','PPGR','..B.'
 ],'P3 G4 Y3','B3 R4','c3_0','Green tickets are split between street corners. Blue can open red while the smaller violet shift opens green.'),
 shift(10,'Last boats home','Poslední lodě domů',[
  'PGYY','PPBR','YGGY','RGBP','RRBB'
 ],'R4 Y4 P4','B4 G4','c0_0','The harbor finale: two opposing arrival waves, a five-space quay and a pair of parked four-car keys.','hard')
];
export const LEVELS=levels;
export default levels;
