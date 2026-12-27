/* Dockside Jam 2, original "Harbor Glass" instrumental & effects.
 * No external music/recording/assets. Quiet brushed rhythm, open piano-like
 * partials, glass harbor bell, water-noise floor. All audio scheduled locally. */
export function createAudio(){
 let ac,master,fxBus,musicBus,noiseBuffer,waterSource,waterGain,waterFilter,active=false,enabled=true,musicOn=true,blocked=false,step=0,at=0,timer=0;
 let horn='stock',destroyed=false;
 const listeners=[];
 const listen=(target,type,fn,opts)=>{if(target?.addEventListener){target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts))}};
 const visible=()=>typeof document==='undefined'||!document.hidden;
 const setSession=()=>{try{if(globalThis.navigator?.audioSession)navigator.audioSession.type='playback'}catch{/* old WebKit or restricted iframe */}};
 const noteTime=60/78/2;
 const chords=[[50,57,62,69],[48,55,62,64],[46,53,60,65],[43,55,58,62],[50,57,64,69],[48,55,59,64],[46,53,60,69],[45,52,55,64]];
 const hz=n=>440*2**((n-69)/12);
 function connectVoice(o,bus,filter,v,t,len,delay=.012){
   const g=ac.createGain();let tail=o;if(filter){tail.connect(filter);tail=filter;}
   tail.connect(g);g.connect(bus);g.gain.setValueAtTime(.00001,t);
   const a=t+Math.min(delay,len*.2);g.gain.exponentialRampToValueAtTime(Math.max(.00002,v),a);
   g.gain.exponentialRampToValueAtTime(v*.43,t+len*.34);g.gain.exponentialRampToValueAtTime(Math.max(.00002,v*.012),t+len*.93);g.gain.linearRampToValueAtTime(0,t+len);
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
     if(blocked||!visible()){master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(0,t);}else set(master.gain,1);
     set(fxBus.gain,enabled?3.4:0);set(musicBus.gain,musicOn&&active?4.7:0);
     set(waterGain.gain,enabled&&active&&!blocked?.015:0);
   }
   if(active&&!blocked&&visible()&&musicOn&&ac?.state==='running'){
     if(!timer){at=ac.currentTime+.018;score();timer=setInterval(score,45)}
   }else if(timer){clearInterval(timer);timer=0}
 }
 function unlock(){
   if(destroyed||blocked||!visible()||(!enabled&&!musicOn))return;
   setSession();
   try{
    if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C({latencyHint:'interactive'});
     master=ac.createGain();const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=9;comp.ratio.value=8;comp.attack.value=.002;comp.release.value=.14;master.gain.value=0;master.connect(comp);const trim=ac.createGain();trim.gain.value=.759;comp.connect(trim);trim.connect(ac.destination);
     fxBus=ac.createGain();musicBus=ac.createGain();fxBus.connect(master);musicBus.connect(master);
     noiseBuffer=ac.createBuffer(1,Math.floor(ac.sampleRate*1.35),ac.sampleRate);
     const s=noiseBuffer.getChannelData(0);let r=2821;for(let i=0;i<s.length;i++){r=(Math.imul(r,1664525)+1013904223)|0;s[i]=r/2147483648}
     waterSource=ac.createBufferSource();waterSource.buffer=noiseBuffer;waterSource.loop=true;waterFilter=ac.createBiquadFilter();waterFilter.type='lowpass';waterFilter.frequency.value=400;waterGain=ac.createGain();waterGain.gain.value=0;waterSource.connect(waterFilter);waterFilter.connect(waterGain);waterGain.connect(fxBus);waterSource.start();
    }
    if(ac.state!=='running'){const p=ac.resume();p?.then?.(update,()=>{})}update();
   }catch{/* Playable without WebAudio. */}
 }
 function set(opts={}){
   if('sfx'in opts)enabled=!!opts.sfx;if('sound'in opts)enabled=!!opts.sound;
   if('music'in opts)musicOn=!!opts.music;if('muted'in opts)blocked=!!opts.muted;
   if('blocked'in opts)blocked=!!opts.blocked;
   if('horn'in opts)horn=['harbor','steam','reed','brass','echo'].includes(opts.horn)?opts.horn:'stock';
   update();if(ac&&!blocked&&visible()&&(ac.state==='suspended'||ac.state==='interrupted'))unlock();
 }
 // A boat whistle with a voiced core + two upper partials: presence at 350–1050 Hz survives phone speakers.
 function shipHorn(t,style=horn){
   const [f,third,bite,shape]=({stock:[178,1.50,.036,'triangle'],harbor:[213,1.25,.04,'triangle'],steam:[205,1.34,.04,'sine'],reed:[235,1.50,.04,'triangle'],brass:[157,1.25,.04,'triangle'],echo:[190,1.50,.031,'sine']})[style];
   tone(fxBus,t,f,.59,.12,shape,f*.972);tone(fxBus,t+.012,f*third,.54,.080,'sine',f*third*.977);
   tone(fxBus,t+.018,f*2,.52,.082,'triangle',f*1.95);tone(fxBus,t+.022,f*4,.43,bite,'sine',f*3.93);
   if(style==='steam')noise(fxBus,t,1150,480,.30,.037);if(style==='echo')tone(fxBus,t+.32,f*2,.32,.034,'triangle',f*1.94);
 }
 // Audition from a trusted shop tap without equipping the item or touching the save.
 // A delayed resume never plays a previously queued preview after hiding the page.
 let audition=0;
 function previewHorn(request){
   if(!enabled||blocked||!visible()||destroyed)return false;
   const style=String(request||'').replace(/^horn-/,'');
   if(!['stock','harbor','steam','reed','brass','echo'].includes(style))return false;
   const ticket=++audition;unlock();if(!ac)return false;
   const play=()=>{if(!destroyed&&ticket===audition&&enabled&&!blocked&&visible()&&ac?.state==='running')shipHorn(ac.currentTime+.006,style)};
   if(ac.state==='running')play();else ac.resume().then(play,()=>{});
   return true;
 }
 function effect(name){
   if(!ac||ac.state!=='running'||!enabled||blocked)return;
   const t=ac.currentTime+.006;
   switch(name){
    case 'tap':tone(fxBus,t,620,.07,.08,'triangle',440);break;
    case 'blocked':tone(fxBus,t,382,.14,.115,'triangle',340);tone(fxBus,t+.065,532,.155,.09,'triangle',485);break;
    case 'car':case 'drive':tone(fxBus,t,104,.48,.12,'triangle',166);tone(fxBus,t,207,.48,.08,'triangle',331);tone(fxBus,t+.018,413,.42,.055,'triangle',658);tone(fxBus,t+.027,622,.35,.027,'sine',970);noise(fxBus,t,460,990,.28,.10);break;
    case 'dock':case 'latch':noise(fxBus,t,3900,980,.12,.19);tone(fxBus,t,394,.14,.12,'triangle',198);tone(fxBus,t+.045,202,.13,.06,'sine',116);break;
    case 'boat':case 'depart':case 'horn':shipHorn(t);break;
    case 'water':case 'splash':noise(fxBus,t,1300,280,.66,.15,'lowpass');noise(fxBus,t+.09,530,150,.36,.06);break;
    // Two short, inharmonic brass strikes; deliberately different from a horn,
    // a cash reward, or the single boarding bell. Called by physical boarding.
    case 'unlock':case 'unlockBell':
      for(const [delay,f] of [[0,739],[.17,987]]){
        tone(fxBus,t+delay,f,.42,.106,'sine');tone(fxBus,t+delay,f*2.39,.18,.036,'sine');
        tone(fxBus,t+delay,f*3.13,.09,.013,'triangle');
      }break;
    case 'bell':tone(fxBus,t,804,.56,.14);tone(fxBus,t,1284,.38,.032,'sine');tone(fxBus,t,2011,.22,.02);break;
    case 'success':case 'win':
      [62,69,76,81].forEach((n,i)=>{tone(fxBus,t+i*.085,hz(n),.7,.09,'triangle');tone(fxBus,t+i*.085,hz(n)*2.002,.3,.03)});break;
    case 'coin':tone(fxBus,t,880,.19,.075);tone(fxBus,t+.028,1320,.21,.048);break;
    case 'purchase':tone(fxBus,t,588,.19,.08,'triangle');tone(fxBus,t+.07,784,.33,.10);break;
    case 'chest':noise(fxBus,t,390,110,.12,.17);[523,659,784].forEach((f,i)=>tone(fxBus,t+.08+i*.063,f,.4,.085,'triangle'));break;
    case 'undo':tone(fxBus,t,510,.17,.08,'sine',290);break;
    case 'fail':tone(fxBus,t,180,.33,.10,'triangle',76);break;
   }
 }
 // Install on the document itself, not just the canvas. iOS unlock requires a trusted
 // gesture; resuming on focus/visibility is best-effort, with the next gesture as fallback.
 const restore=()=>{if(!ac)return;if(visible()&&!blocked)unlock();else update()};
 if(typeof document!=='undefined'){
   listen(document,'touchend',unlock,{capture:true,passive:true});listen(document,'click',unlock,true);
   listen(document,'visibilitychange',restore);listen(globalThis.window,'pageshow',restore);
 }
 return {
  unlock,set,effect,previewHorn,active(v){active=!!v;update()},
  destroy(){destroyed=true;listeners.splice(0).forEach(off=>off());if(timer){clearInterval(timer);timer=0}ac?.close?.().catch?.(()=>{});ac=null}
 }
}
