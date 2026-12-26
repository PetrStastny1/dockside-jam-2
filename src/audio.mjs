/* Dockside Jam 2, original "Harbor Glass" instrumental & effects.
 * No external music/recording/assets. Quiet brushed rhythm, open piano-like
 * partials, glass harbor bell, water-noise floor. All audio scheduled locally. */
export function createAudio(){
 let ac,master,fxBus,musicBus,noiseBuffer,waterSource,waterGain,waterFilter,active=false,enabled=true,musicOn=true,blocked=false,step=0,at=0,timer=0;
 const noteTime=60/78/2;
 const chords=[[50,57,62,69],[48,55,62,64],[46,53,60,65],[43,55,58,62],[50,57,64,69],[48,55,59,64],[46,53,60,69],[45,52,55,64]];
 const hz=n=>440*2**((n-69)/12);
 function connectVoice(o,bus,filter,v,t,len,delay=.012){
   const g=ac.createGain();let tail=o;if(filter){tail.connect(filter);tail=filter;}
   tail.connect(g);g.connect(bus);g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(Math.max(.00002,v),t+Math.min(delay,len*.25));g.gain.exponentialRampToValueAtTime(.00001,t+len);
   o.start(t);o.stop(t+len+.01);o.onended=()=>{o.disconnect();filter?.disconnect();g.disconnect()}
 }
 function tone(bus,t,f,len,v,type='sine',end=f){
   let o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f!==end)o.frequency.exponentialRampToValueAtTime(Math.max(15,end),t+len);
   connectVoice(o,bus,null,v,t,len)
 }
 function noise(bus,t,f,f2,len,v,type='bandpass'){
   let n=ac.createBufferSource(),filter=ac.createBiquadFilter();n.buffer=noiseBuffer;filter.type=type;filter.Q.value=type==='bandpass'?1.1:.7;filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(f2,t+len);connectVoice(n,bus,filter,v,t,len)
 }
 function blush(t,n,vol=.06){
   const f=hz(n);tone(musicBus,t,f,.92,vol,'sine');tone(musicBus,t,f*2.002,.45,vol*.23,'triangle');tone(musicBus,t,f*3.998,.18,vol*.045,'sine')
 }
 function score(){
   if(!ac||ac.state!=='running'||!active||blocked||!musicOn)return;
   const now=ac.currentTime;if(at<now-.06)at=now+.025;
   while(at<now+.12){
     const bar=Math.floor(step/8)%8,sub=step%8,c=chords[bar],t=at;
     if(sub===0||sub===5)tone(musicBus,t,hz(c[0]-12),.66,.08,'sine');
     if(sub===1||sub===4||sub===7&&bar%2)blush(t,c[1+(sub%3)],.036);
     if(sub===2&&bar%4!==3||sub===6&&bar%2){const n=c[3]+(bar%3===0?12:0);blush(t,n,.02)}
     if(sub===3||sub===7)noise(musicBus,t,3900,650,.16,.022,'bandpass');
     if(sub===0&&bar%4===0)noise(musicBus,t,1000,380,.24,.028,'lowpass');
     if(bar===7&&sub===5)blush(t,c[2]+12,.021);
     at+=noteTime;step=(step+1)%64;
   }
 }
 function update(){
   if(ac){
     const t=ac.currentTime;
     const set=(p,v,tau=.018)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,tau)};
     if(blocked){master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(0,t);}else set(master.gain,.67);
     set(fxBus.gain,enabled?1:.000001);set(musicBus.gain,musicOn&&active?.54:.000001);
     set(waterGain.gain,enabled&&active&&!blocked?.008:.000001);
   }
   if(active&&!blocked&&musicOn&&ac?.state==='running'){
     if(!timer){at=ac.currentTime+.018;score();timer=setInterval(score,45)}
   }else if(timer){clearInterval(timer);timer=0}
 }
 function unlock(){
   if(blocked||!enabled&&!musicOn)return;
   try{
    if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();
     master=ac.createGain();const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;master.gain.value=0;master.connect(comp);comp.connect(ac.destination);
     fxBus=ac.createGain();musicBus=ac.createGain();fxBus.connect(master);musicBus.connect(master);
     noiseBuffer=ac.createBuffer(1,Math.floor(ac.sampleRate*1.35),ac.sampleRate);
     const s=noiseBuffer.getChannelData(0);let r=2821;for(let i=0;i<s.length;i++){r=(Math.imul(r,1664525)+1013904223)|0;s[i]=r/2147483648}
     waterSource=ac.createBufferSource();waterSource.buffer=noiseBuffer;waterSource.loop=true;waterFilter=ac.createBiquadFilter();waterFilter.type='lowpass';waterFilter.frequency.value=400;waterGain=ac.createGain();waterGain.gain.value=0;waterSource.connect(waterFilter);waterFilter.connect(waterGain);waterGain.connect(fxBus);waterSource.start();
    }
    const p=ac.resume();p?.then?.(update,()=>{});update();
   }catch{/* Playable without WebAudio. */}
 }
 function set(opts={}){
   if('sfx'in opts)enabled=!!opts.sfx;if('sound'in opts)enabled=!!opts.sound;
   if('music'in opts)musicOn=!!opts.music;if('muted'in opts)blocked=!!opts.muted;
   if('blocked'in opts)blocked=!!opts.blocked;update();
 }
 function effect(name){
   if(!ac||ac.state!=='running'||!enabled||blocked)return;
   const t=ac.currentTime+.006;
   switch(name){
    case 'tap':tone(fxBus,t,620,.07,.08,'triangle',440);break;
    case 'blocked':tone(fxBus,t,205,.18,.11,'triangle',118);break;
    case 'car':case 'drive':tone(fxBus,t,91,.28,.06,'triangle',172);noise(fxBus,t,320,750,.23,.12);tone(fxBus,t+.15,123,.09,.028,'sine');break;
    case 'dock':case 'latch':noise(fxBus,t,3900,980,.12,.19);tone(fxBus,t,394,.14,.12,'triangle',198);tone(fxBus,t+.045,202,.13,.06,'sine',116);break;
    case 'boat':case 'depart':tone(fxBus,t,91,.52,.11,'sine',54);noise(fxBus,t,350,930,.5,.15,'lowpass');tone(fxBus,t+.06,116,.36,.065,'triangle',73);break;
    case 'water':case 'splash':noise(fxBus,t,1300,280,.66,.15,'lowpass');noise(fxBus,t+.09,530,150,.36,.06);break;
    case 'bell':tone(fxBus,t,804,.56,.14);tone(fxBus,t,1284,.38,.032,'sine');tone(fxBus,t,2011,.22,.02);break;
    case 'success':case 'win':
      [62,69,76,81].forEach((n,i)=>{tone(fxBus,t+i*.085,hz(n),.7,.09,'triangle');tone(fxBus,t+i*.085,hz(n)*2.002,.3,.03)});break;
    case 'undo':tone(fxBus,t,510,.17,.08,'sine',290);break;
    case 'fail':tone(fxBus,t,180,.33,.10,'triangle',76);break;
   }
 }
 return {
  unlock,set,effect,active(v){active=!!v;update()},
  destroy(){if(timer){clearInterval(timer);timer=0}ac?.close?.().catch?.(()=>{});ac=null}
 }
}
