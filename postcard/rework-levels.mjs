/**
 * The Riviera postcard • one authored summer crossing.
 *
 * The 4 × 3 arrangement leaves room for the quays, ferries and street; every
 * parked vehicle has a reserved seat. The blue pair introduces a perfect
 * ferry load immediately. The yellow cars are separated at opposite ends of
 * the olive grove: an early red ticket can be useful, but a long green
 * convoy can consume the bays needed to uncover the second yellow car.
 *
 * The west shuttle is short and independent. The busy east berth rotates
 * from yellow to red to green; queued cars board their own ship in order.
 */
const swatch={B:'blue',R:'red',G:'green',Y:'yellow'};
const rows=['BGGY','BGRG','RGRY'];
// Heading is visual flavor; valid paths, not facing, determine departures.
const facing=['NEEN','NENW','EWEN'];
const cars=rows.flatMap((row,y)=>[...row].map((c,x)=>({
  id:'c'+x+'_'+y,color:swatch[c],x,y,dir:facing[y][x]
})));
const ferry=s=>s.split(' ').map(v=>({color:swatch[v[0]],capacity:Number(v.slice(1))}));
export const levels=[{
  id:'showcase-riviera-01',
  index:0, number:1,
  name:{en:'Summer crossing',cs:'Letní plavba'},
  width:4,height:3,cars,
  ferries:[ferry('B2'),ferry('Y2 R3 G2 G3')],
  waitingCapacity:5,
  tutorialCar:'c0_0',
  par:7,
  difficulty:'normal',
  intent:'Send the blue pair, uncover the second yellow car, and save enough waiting space to reach the red tickets. Five queued green cars board two successive ferries, two then three.'
}];
export const LEVELS=levels;
export default levels;
