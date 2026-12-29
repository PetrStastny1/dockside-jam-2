// Four small, hand-laid lessons. Rows are listed looking inland from the water;
// blanks have no parked vehicle. These replace busy key/manifest boards, not
// the certified geometry of a road: all use the same grid and forward atlas.
const data={
 21:{rows:['R.RY','GYG.','..B.'],ships:[['R1','G2','R1'],['B1','Y2']],wait:2,
     rules:[{type:'express',car:'c0_0'}],demoCar:'c0_0',name:['Nonstop to the red ferry','Bez zastávky na červený trajekt']},
 41:{rows:['GBRY','GYRG','BBR.'],ships:[['G2','Y1'],['B3','G1','R3','Y1']],wait:1,
     rules:[{type:'tandem',first:'c0_0',second:'c0_1'}],demoCar:'c0_0',name:['Two at a time','Dvojice na cestě']},
 61:{rows:['YRBB','G.YR','.RGB'],ships:[['Y2','B2'],['G2','B1','R3']],wait:2,
     rules:[{type:'deadline',car:'c0_1',by:3}],demoCar:'c0_0',name:['Flag number three','Vlajka se trojkou']},
 81:{rows:['GBRY','BBY.','R.RG'],ships:[['G2','B3'],['R3','Y2']],wait:1,
     rules:[{type:'balance',left:['c0_0','c0_1'],right:['c2_0','c2_1']}],demoCar:'c0_0',name:['Level the quay','Vyvaž molo']}
};
const color={R:'red',B:'blue',G:'green',Y:'yellow'};
export function lesson(l){
 const d=data[l.number];if(!d)return null;const cars=[],closedCells=[];d.rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.')closedCells.push(4*y+x);else cars.push({id:'c'+x+'_'+y,x,y,color:color[ch],dir:'N'})}));
 return {...l,name:{en:d.name[0],cs:d.name[1]},cars,closedCells,ferries:d.ships.map(b=>b.map(s=>({color:color[s[0]],capacity:+s[1]}))),par:cars.length,waitingCapacity:d.wait,waitingPolicy:'eligible',
 relayCount:0,ticketCount:0,rules:d.rules,demoRule:d.rules[0].type,demoCar:d.demoCar,tutorialCar:d.demoCar,difficulty:'tutorial',intent:'A single visually guided introduction to '+d.rules[0].type+'.'};
}
