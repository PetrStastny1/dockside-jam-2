/**
 * Exhaustive finite-state campaign census on the production puzzle engine.
 * No assistance, mutation, test-only teleport or seeded shortcut.
 * node tests/level-census.mjs --write  regenerates the JSON evidence file.
 */
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {LEVELS} from '../src/levels.mjs';
import {initial,move,getConvoy,getLegalMoves,hasClearRay,key,solve,validateLevel} from '../src/core.mjs';

const same = (a,b) => assert.equal(key(a),key(b));
const rounded = x => Math.round(x*1e8)/1e8;
const canonical = ids => ids.slice().sort().join('|');

function inspectCarPaths(state,result) {
  const parked = new Map(state.cars.map(c=>[`${c.x},${c.y}`,c.id]));
  const occupied = (x,y) => parked.get(`${x},${y}`);
  assert.equal(result.paths.length,result.group.length);
  assert.equal(result.paths[0].id,result.id);
  const ids = new Set(result.group);
  const pathIds = new Set();
  for (const path of result.paths) {
    assert.ok(ids.has(path.id) && !pathIds.has(path.id)); pathIds.add(path.id);
    const c=state.cars.find(c=>c.id===path.id);
    assert.deepEqual([path.cells[0].x,path.cells[0].y],[c.x,c.y]);
    for (let i=1;i<path.cells.length;i++) {
      const a=path.cells[i-1],b=path.cells[i];
      assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1,'all animation steps must be cardinal and continuous');
      const occupant=occupied(b.x,b.y);
      assert.ok(occupant===undefined || occupant===path.id,'cannot animate through any still parked car');
    }
    const end=path.cells.at(-1);
    assert.ok(end.x<0||end.x>=state.width||end.y<0||end.y>=state.height,'convoy path leaves grid');
    assert.ok(path.destination && ['boat','waiting'].includes(path.destination.type),'every convoy car allocated');
    parked.delete(`${c.x},${c.y}`);
  }
}

function auditState(state) {
  assert.ok(state.waiting.length<=state.waitingCapacity);
  for(const b of state.boats) if(b) assert.ok(b.loaded.length<b.capacity,'fully boarded ferry must have departed');
  for(const c of state.waiting) assert.ok(!state.boats.some(b=>b?.color===c.color),'waiting cars must reboard compatible ferry automatically');
  assert.equal(state.cars.length+state.waiting.length+state.delivered+state.boats.reduce((n,b)=>n+(b?.loaded.length??0),0),state.totalCars,'car conservation');
}

function census(level){
  validateLevel(level);
  const start=initial(level), memo=new Map();
  const metrics={states:0,edges:0,terminalWins:0,terminalLosses:0,fullWaitingStates:0,maxQueue:0,blockedClicks:0,fullQueueClicks:0,leadsChecked:0,opportunityStates:0,nontrivialDecisionStates:0};
  function visit(state) {
    const k=key(state);
    if(memo.has(k))return memo.get(k);
    auditState(state);
    metrics.states++; metrics.maxQueue=Math.max(metrics.maxQueue,state.waiting.length);
    if(state.waiting.length===state.waitingCapacity)metrics.fullWaitingStates++;
    const legal=getLegalMoves(state);
    assert.equal(state.status==='playing',legal.length>0,'playing iff at least one group has a legal exit');
    if(!legal.length) {
      const won=state.status==='won' ? 1:0;
      if(won){metrics.terminalWins++;assert.equal(state.delivered,state.totalCars);}
      else {metrics.terminalLosses++;assert.equal(state.status,'lost');}
      const row={p:won,g:won,c:won,path:won?[]:null,choices:[]};memo.set(k,row);return row;
    }

    // All individually tapped cars, including blocked ray / held-full clicks.
    // Distinct valid leads in one convoy have the same logical resulting state.
    const groups = new Map(legal.map(a=>[canonical(a.group),{a,leads:[]}]));
    for (const car of state.cars) {
      const before=JSON.stringify(state);
      const tapped=move(state,car.id,{detail:false});
      assert.equal(JSON.stringify(state),before,'transition must not mutate supplied state');
      if(!tapped.ok) {
        assert.strictEqual(tapped.after,state);
        assert.equal(tapped.events.length,0);
        if(tapped.reason==='waiting-full')metrics.fullQueueClicks++;
        if(tapped.reason==='blocked-ray')metrics.blockedClicks++;
        continue;
      }
      assert.ok(hasClearRay(state,car.id),'successful click has a clear forward ray');
      metrics.leadsChecked++;
      const entry=groups.get(canonical(tapped.group));
      assert.ok(entry,'every valid tapped member has a distinct-group action');
      assert.equal(canonical(getConvoy(state,car.id)),canonical(tapped.group));
      entry.leads.push(car.id);
    }

    metrics.edges+=legal.length;
    const choices=[];
    let path=null,p=0,g=0,c=0,pw=0,cw=0;
    for (const {a,leads} of groups.values()) {
      assert.ok(leads.includes(a.id));
      const result=move(state,a.id,{detail:false}),detail=move(state,a.id);
      assert.ok(result.ok&&detail.ok); same(result.after,detail.after);
      inspectCarPaths(state,detail);
      assert.equal(result.after.cars.length,state.cars.length-a.size);
      assert.equal(result.after.moves,state.moves+1);
      // Check the production detail path for every other legal lead enough
      // to prove any click on that convoy behaves as represented in the model.
      for (const id of leads) {
        if(id===a.id)continue;
        const other=move(state,id);
        assert.ok(other.ok,'detailed animation must not reject a legal convoy lead');
        same(other.after,result.after);
        inspectCarPaths(state,other);
      }
      const next=visit(result.after);
      const color=state.cars.find(x=>x.id===a.id).color;
      const active=state.boats.some(b=>b?.color===color);
      const departures=result.after.departed[0]+result.after.departed[1]-state.departed[0]-state.departed[1];
      // Cautious beginner model: favors directly served colors, departures,
      // and reduced waiting pressure, but does NOT look ahead or solve.
      const weight=Math.exp((active?0.75:0)+0.4*departures+0.38*(state.waiting.length-result.after.waiting.length));
      p+=next.p*leads.length;pw+=leads.length;
      g+=next.g; c+=next.c*weight; cw+=weight;
      if(next.path!==null&&(!path||path.length>next.path.length+1))path=[a.id,...next.path];
      choices.push({lead:a.id,color,size:a.size,clickableLeads:leads.length,completable:next.path!==null,randomWin:rounded(next.p),cautiousWin:rounded(next.c)});
    }
    if(legal.length>=2)metrics.opportunityStates++;
    if(choices.some(q=>q.completable)&&choices.some(q=>!q.completable))metrics.nontrivialDecisionStates++;
    const row={p:p/pw,g:g/legal.length,c:c/cw,path,choices};memo.set(k,row);return row;
  }
  const r=visit(start);
  assert.ok(r.path,'independent graph found no solution for '+level.id);
  const official=solve(start);
  assert.ok(official.solved&&!official.exhausted,'production solver found no solution for '+level.id);
  // Replay independent shortest witness with full animation details.
  let state=start;
  const moves=[];
  for(const id of r.path){
    const m=move(state,id);
    assert.ok(m.ok);inspectCarPaths(state,m);
    moves.push({id,group:m.group,boatsDeparted:m.events.filter(e=>e.type==='depart').map(e=>e.boatId),
      waiting:m.after.waiting.length,bonus:m.after.bonus});
    state=m.after;
  }
  assert.equal(state.status,'won'); assert.equal(state.cars.length,0);
  let officialState=start;for(const id of official.path){const m=move(officialState,id);assert.ok(m.ok);officialState=m.after;}
  assert.equal(officialState.status,'won');
  return {id:level.id,name:level.name,difficulty:level.difficulty,board:`${level.width}x${level.height}`,
    cars:start.totalCars,initialChoices:r.choices,shortestMoves:r.path.length,randomClicksWin:rounded(r.p),
    randomConvoyWin:rounded(r.g),cautiousWin:rounded(r.c),planningWin:1,...metrics,
    proof:{path:r.path,moves,bonus:state.bonus,productionSolver:official.path}};
}

const rows=LEVELS.map(census);
assert.equal(rows.length,10,'approval gate: exactly ten campaign levels');
assert.equal(new Set(LEVELS.map(x=>JSON.stringify([x.width,x.height,x.cars.map(c=>[c.color,c.x,c.y,c.dir]),x.ferries]))).size,10,'all boards and ferry programs distinct');
assert.equal(rows[0].terminalLosses,0,'first level must never be unwinnable');
assert.equal(rows[0].randomClicksWin,1);
assert.equal(rows[0].proof.bonus,2,'first level teaches full-ferry convoy bonus');
assert.ok(rows[4].nontrivialDecisionStates>0&&rows[4].randomClicksWin<.6,'first challenge must require planning');
assert.ok(rows[5].randomClicksWin>rows[4].randomClicksWin,'difficulty drop after first challenge');
assert.ok(rows[9].randomClicksWin<rows[8].randomClicksWin,'last level must be harder than its predecessor');
const evidence={method:'Exact exhaustive recursion over the production deterministic state graph; repeated invalid clicks are non-penalizing self-loops. Random-click policy picks uniformly among all individually legal car leads; random-convoy policy picks uniformly among distinct convoys; cautious policy uses physically visible active color, departures and queue pressure, no lookahead; shortest-path planner has a replayed witness. No human performance measured.',levels:rows};
const path=new URL('../evidence/level-census.json',import.meta.url);
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(evidence,null,2)+'\n');
else if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),evidence,'current rules/data differ from recorded census');
console.table(rows.map(x=>({level:x.id,cars:x.cars,moves:x.shortestMoves,first:x.initialChoices.length,states:x.states,losses:x.terminalLosses,decision:x.nontrivialDecisionStates,random:rounded(100*x.randomClicksWin),convoy:rounded(100*x.randomConvoyWin),careful:rounded(100*x.cautiousWin)})));
console.log('10/10 independent shortest and production solver witnesses replayed with actual convoy paths; all legal leads/failed clicks audited.');
