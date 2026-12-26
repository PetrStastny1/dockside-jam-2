/**
 * Dockside Jam • One-level showcase
 *
 * An authored 4 × 4 summer waterfront, with sixteen cars and five sailings:
 * blue, green, red from the west quay; yellow and violet from the east.
 * The five waiting bays are valuable: violet fills them exactly, but its
 * ferry is waiting on the hidden yellow pair. Clearing the first blue column
 * is immediate; the remaining turns reward watching both boats and forming
 * multi-car routes. All 16 seats correspond to actual parked vehicles.
 */
const swatch={B:'blue',R:'red',G:'green',Y:'yellow',P:'purple'};
const rows=[
  'BRRG',
  'BPPR',
  'BPRG',
  'PPYY'
];
const facing=[
  'NEEN',
  'NWNN',
  'NENN',
  'EWEE'
];
const cars=rows.flatMap((row,y)=>[...row].map((c,x)=>({
  id:'c'+x+'_'+y,color:swatch[c],x,y,dir:facing[y][x]
})));
const ferry=s=>s.split(' ').map(v=>({color:swatch[v[0]],capacity:Number(v.slice(1))}));
export const levels=[{
  id:'showcase-01',
  index:0, number:1,
  name:{en:'Summer crossing',cs:'Letní plavba'},
  width:4,height:4,cars,
  ferries:[ferry('B3 G2 R4'),ferry('Y2 P5')],
  waitingCapacity:5,
  tutorialCar:'c0_0',
  par:8,
  difficulty:'normal',
  intent:'Guide an immediate blue motorcade, then use the five holding bays to free yellow and automatically fill the arriving violet boat. Unblock green before the final red ferry sails.'
}];
export const LEVELS=levels;
export default levels;
