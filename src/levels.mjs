/**
 * Port 01: a ten-level playable vertical slice. No generated runtime content.
 * The remaining 470 levels have intentionally not been authored; content
 * expansion awaits approval of this harbor's core gameplay and art direction.
 *
 * A cell is color initial + facing (N/E/S/W); .. is an empty space.
 * Each dock has its own timetable. R3 is one red ferry carrying three cars.
 */
const COLOR = { R:'red', B:'blue', Y:'yellow', G:'green', P:'purple', O:'orange' };
const cells = rows => {
  const board = rows.map(r => r.split(' '));
  if (board.some(r => r.length !== board[0].length)) throw new Error('Uneven board rows');
  const cars = [];
  board.forEach((row,y) => row.forEach((cell,x) => {
    if (cell === '..') return;
    const color = COLOR[cell[0]], dir = cell[1];
    if (!color || !'NESW'.includes(dir) || cell.length !== 2) throw new Error('Invalid authored cell');
    cars.push({ id:`c-${x}-${y}`, color, x, y, dir });
  }));
  return { width:board[0].length, height:board.length, cars };
};
const manifest = s => s.split(' ').map(item => ({color:COLOR[item[0]], capacity:Number(item.slice(1))}));
const make = (n, en, cs, difficulty, rows, dock1, dock2, intent, extras={}) => ({
  id:`H01-${String(n).padStart(2,'0')}`, index:n-1, world:1, number:n,
  name:{en,cs}, difficulty, ...cells(rows), ferries:[manifest(dock1),manifest(dock2)],
  waitingCapacity:5, intent, ...extras,
});

export const LEVELS = [
  // 1 & 2 deliberately hand-laid, before introducing the holding lane.
  make(1,'Welcome to the harbor','Vítej v přístavu','tutorial',[
    '.. RN .. BN',
    '.. RS RE BE',
    '.. .. .. ..',
  ],'R3','B2','One tap releases three cars, loads an entire boat and earns a convoy bonus. Every legal choice wins.',
    {tutorialCar:'c-1-0'}),
  make(2,'Two convoys, one color','Dvě kolony, jedna barva','tutorial',[
    'RW .. BE ..',
    'RN RN BN ..',
    '.. BW .. RE',
    'BS BS .. ..',
  ],'R4','B5','Adjacent cars share their route; separated groups of the same color do not. Either boat may be filled first.'),
  // 3–10 originated in reproducible candidates screened for the actual
  // rule model; the explicit data below are curated, fixed layouts.
  make(3,'Make room for yellow','Místo pro žluté','tutorial',[
    'RW RS YS BE',
    '.. RE .. BW',
    'YW .. .. ..',
    'YN .. .. YW',
  ],'B2 Y4','R3','Yellow can wait for the next arrival. Clearing blue brings the yellow boat in and empties the waiting lane.'),
  make(4,'Crossing schedules','Propletené jízdní řády','normal',[
    'YW YW .. ..',
    '.. .. RS RE',
    '.. BW BN RE',
    'GW YW GN BW',
    'GN .. GN ..',
  ],'B3 G4','Y3 R3','Two timetables are coupled by physical obstructions. Filling the waiting lane without solving an active boat can lose.'),
  make(5,'Full holding lane','Plná čekací řada','hard',[
    '.. .. RN YS YS',
    'GS RN RE YS RN',
    'GW YS YE GE GS',
    'RE GE PW BS ..',
    '.. GS PW BN BS',
  ],'G3 P2 B3','Y5 G3 R5','First challenge: some attractive colors belong to future boats, and a wrong large convoy can fill all five spaces.'),
  make(6,'Breezy afternoon','Klidné odpoledne','rest',[
    '.. .. BE BN ..',
    'GN GS BN YS ..',
    'RS RE YN .. YW',
    'GN RS RW .. YW',
  ],'R4 G3','B3 Y4','Recovery after the challenge: plenty of legal exits and matching ferries; no dead-end decision sequence.'),
  make(7,'Double booking','Dvojí rezervace','normal',[
    'GN GN BN YS YW',
    'RE RW RN .. RW',
    '.. .. RN .. RN',
    'BN BN BE YE YS',
    '.. .. RS YW ..',
  ],'R3 B2 Y5','B2 G2 R4','Two blue voyages divide a convoy across the docks; selecting the useful departing color opens a follow-up trip.'),
  make(8,'The purple corner','Fialový kout','normal',[
    'GS BN BN GW GN',
    'PE RW RN RN GW',
    'PN RW BW YW YW',
    '.. BW BE .. YS',
    '.. .. .. PW PW',
  ],'Y3 B2 B3','R4 G4 P4','Purple sits at the ends of two different lanes; blocking both docks with late arrivals turns an apparently easy route into a jam.'),
  make(9,'Busy seafront','Rušné nábřeží','normal',[
    'RE .. .. BN .. ..',
    'RS RN GN GE GE PN',
    'YW RN .. YS YW PS',
    'YS BN BE RE GS YS',
    'YW BW BE RW GW ..',
  ],'B5 Y3 R3 G5','P2 R3 Y3','A larger interlocking yard. Plan simultaneous dock progress through separated red and yellow groups.'),
  make(10,'Last ferry out','Poslední trajekt','hard',[
    '.. .. PN PE GE ON',
    '.. ON ON PW GS ON',
    'YN YN .. YE GE BW',
    '.. YS ON BN BN BN',
    'RN .. ON ON RS RN',
    'OS OS BW BE RE RE',
  ],'O5 Y4 B3 P3','R5 B3 G3 O4','Final six-color challenge: large orange and blue convoys release into different schedules, and the five-space waiting limit makes ordering matter.'),
];

export const levels = LEVELS;
export const getLevel = id => typeof id === 'number' ? LEVELS[id] : LEVELS.find(l => l.id === id);
export default LEVELS;
