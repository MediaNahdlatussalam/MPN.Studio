
/* ===== Audio: mixer 3 jalur (narasi, SFX, ambience), SFX sintetis, ambience per mood ===== */
function aud(){
  if(AU)return AU;
  const c=new (window.AudioContext||window.webkitAudioContext)(),dest=c.createMediaStreamDestination(),m=c.createGain();m.connect(c.destination);m.connect(dest);
  const mk=()=>{const g=c.createGain();g.connect(m);return g};
  AU={c,dest,m,vo:mk(),sx:mk(),am:mk(),src:new Map()};applyMix();if(c.resume)c.resume();return AU}
function route(el){const A=aud();if(!A.src.has(el)){const s=A.c.createMediaElementSource(el);s.connect(A.vo);A.src.set(el,s)}if(A.c.resume)A.c.resume()}
function mixState(){let o={};try{o=JSON.parse(LS("mix")||"{}")}catch(e){}return{vo:o.vo!==false,sx:o.sx!==false,am:o.am!==false}}
function applyMix(){if(!AU)return;const s=mixState();AU.vo.gain.value=s.vo?1:0;AU.sx.gain.value=s.sx?1:0;AU.am.gain.value=s.am?1:0}
/* ---- SFX sintetis ---- */
function noiseBuf(c,sec){const n=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*sec)),c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return n}
function tone(c,out,t,f0,f1,dur,type,vol,att){
  const o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(att||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05)}
function burst(c,out,t,dur,type,f,q,vol){
  const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf(c,dur+.05);fl.type=type;fl.frequency.value=f;fl.Q.value=q||1;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(out);s.start(t);s.stop(t+dur+.05)}
const SFXS={
  pop(c,o,t){tone(c,o,t,700,260,.12,"sine",.3)},
  notif_ding(c,o,t){tone(c,o,t,1318,1318,.5,"sine",.2);tone(c,o,t+.12,1760,1760,.6,"sine",.18)},
  whoosh(c,o,t){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf(c,.45);f.type="bandpass";f.Q.value=1.2;f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(3000,t+.3);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.35,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+.4);s.connect(f);f.connect(g);g.connect(o);s.start(t)},
  phone_ring(c,o,t){[0,1.0].forEach(k=>{[440,480].forEach(f=>{const os=c.createOscillator(),g=c.createGain(),lf=c.createOscillator(),lg=c.createGain();os.type="sine";os.frequency.value=f;lf.frequency.value=22;lg.gain.value=.35;lf.connect(lg);lg.connect(g.gain);
      g.gain.setValueAtTime(.0001,t+k);g.gain.linearRampToValueAtTime(.16,t+k+.02);g.gain.setValueAtTime(.16,t+k+.65);g.gain.linearRampToValueAtTime(.0001,t+k+.7);os.connect(g);g.connect(o);os.start(t+k);lf.start(t+k);os.stop(t+k+.75);lf.stop(t+k+.75)})})},
  door_knock(c,o,t){[0,.2,.4].forEach(k=>{tone(c,o,t+k,120,65,.14,"sine",.5);burst(c,o,t+k,.06,"bandpass",500,1,.3)})},
  dramatic_hit(c,o,t){tone(c,o,t,75,28,1.3,"sine",.7);burst(c,o,t,.7,"lowpass",320,1,.5);tone(c,o,t,220,110,.5,"sawtooth",.12)},
  footstep(c,o,t){[0,.34].forEach(k=>burst(c,o,t+k,.07,"lowpass",520,1,.35))},
  static_glitch(c,o,t){let x=0;for(let i=0;i<7;i++){const d=.03+Math.random()*.06;if(i%2===0)burst(c,o,t+x,d,"highpass",1800,.7,.22);x+=d+.02}},
  sad_chime(c,o,t){[440,349,294].forEach((f,i)=>tone(c,o,t+i*.36,f,f,1.2,"triangle",.22,.02))}
};
SFXS.ding=SFXS.notif_ding;
const SFX_LIST=["none","phone_ring","notif_ding","whoosh","pop","door_knock","dramatic_hit","footstep","static_glitch","sad_chime"];
function sfx(k){if(!AU||!SFXS[k])return;try{SFXS[k](AU.c,AU.sx,AU.c.currentTime);if(window.__sfxlog)window.__sfxlog.push(k)}catch(e){}}
/* ---- ambience / musik latar ringan per mood ---- */
const AMB={mood:null,g:null,timers:[],stops:[]};
function ambPad(c,out,freqs,type,vol,lp){freqs.forEach((f,i)=>{[0,4].forEach(dt=>{const o=c.createOscillator(),g=c.createGain(),fl=c.createBiquadFilter();o.type=type;o.frequency.value=f;o.detune.value=dt*(i+1);fl.type="lowpass";fl.frequency.value=lp||900;g.gain.value=vol;o.connect(fl);fl.connect(g);g.connect(out);o.start();AMB.stops.push(()=>{try{o.stop()}catch(e){}})})})}
function ambNotes(c,out,notes,ms,p,type,dec,vol){const iv=setInterval(()=>{if(Math.random()<p)tone(c,out,c.currentTime+.02,notes[Math.floor(Math.random()*notes.length)],0,dec,type,vol,.01)},ms);AMB.timers.push(iv)}
const AMBS={
  komedi(c,o){ambNotes(c,o,[523,587,659,784,880,1047],240,.6,"triangle",.2,.07);ambNotes(c,o,[131,147,165,196],480,.7,"square",.25,.03)},
  misteri(c,o){ambPad(c,o,[55,55.8,82.4],"sawtooth",.025,180);ambNotes(c,o,[880,1174,1480],3200,.7,"sine",1.8,.05)},
  sedih(c,o){ambPad(c,o,[110,130.8,164.8],"triangle",.04,700);ambNotes(c,o,[440,523,659,392],1400,.6,"triangle",1.3,.06)},
  tegang(c,o){ambPad(c,o,[55],"sine",.07,200);ambNotes(c,o,[55],600,1,"sine",.3,.12);ambNotes(c,o,[2400],500,.8,"square",.03,.015)},
  hangat(c,o){ambPad(c,o,[130.8,164.8,196],"sine",.04,800);ambNotes(c,o,[523,659,784,659],650,.8,"sine",.9,.05)},
  netral(c,o){ambPad(c,o,[130.8,196],"sine",.035,700)}
};
function ambStop(fade){
  if(!AMB.g||!AU)return;const g=AMB.g,c=AU.c,t=c.currentTime,st=AMB.stops,ti=AMB.timers;AMB.g=null;AMB.mood=null;AMB.stops=[];AMB.timers=[];ti.forEach(clearInterval);
  try{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+(fade||.4))}catch(e){}
  setTimeout(()=>{st.forEach(f=>f());try{g.disconnect()}catch(e){}},((fade||.4)+.1)*1000)}
function ambSet(mood){
  if(!AU)return;mood=AMBS[mood]?mood:"netral";if(AMB.mood===mood&&AMB.g)return;ambStop(.5);
  const c=AU.c,g=c.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(1,c.currentTime+1.2);g.connect(AU.am);AMB.g=g;AMB.mood=mood;AMBS[mood](c,g);if(window.__amblog)window.__amblog.push(mood)}
/* ---- SFX otomatis dari isi adegan bila AI tidak menentukan ---- */
function inferSfx(s){
  const ov=s.overlay||{},pr=(s.props||[]).map(p=>p.type),a=s.actors||[],act=a.map(x=>x.action).concat(s.action_motion||"");
  if(ov.kind==="call"||(pr.includes("phone")&&/telepon|nelpon|panggil|dering|call/i.test((s.visual_focus||"")+" "+(s.say||""))))return"phone_ring";
  if(ov.kind==="notif"||ov.kind==="msg")return"notif_ding";
  if(act.includes("knock_door"))return"door_knock";
  if(a.some(x=>x.expr==="transformed")||(s.place==="studio_tv"&&a.length===0))return"static_glitch";
  if(act.includes("run")||act.includes("walk"))return"footstep";
  if(act.includes("look_back_shocked")||a.some(x=>x.expr==="shocked"||x.expr==="scared"))return"dramatic_hit";
  if(a.some(x=>x.expr==="sad")&&s.shot==="closeup")return"sad_chime";
  if(ov.kind==="banner"||s.camera==="pan_left"||s.camera==="pan_right")return"whoosh";
  if(ov.kind==="pill"||ov.kind==="bubble")return"pop";
  return"none"}
