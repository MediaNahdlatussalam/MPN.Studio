
/* ===== Studio episode: cast, editor cepat, tulis ulang 1 adegan, riwayat/remix, contoh offline, mixer, safe zone ===== */
let CAST=[],HIST=[];
try{CAST=JSON.parse(LS("cast")||"[]")}catch(e){CAST=[]}try{HIST=JSON.parse(LS("hist")||"[]")}catch(e){HIST=[]}
const castSave=()=>LS("cast",JSON.stringify(CAST)),slug=s=>String(s||"t").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,12)||"t";
EP_HAIR.forEach(v=>$("#chs").add(new Option(v,v)));EP_ACC.forEach(v=>$("#cac").add(new Option(v==="none"?"tanpa aksesori":v,v)));EP_BUILD.forEach(v=>$("#cbd").add(new Option(v,v)));
function mkBtn(txt,fn,cls){const b=document.createElement("button");b.type="button";b.className="btn "+(cls||"alt sm");b.textContent=txt;b.onclick=fn;return b}
function castRender(){
  const b=$("#castl");b.textContent="";if(!CAST.length){b.textContent="Belum ada tokoh tersimpan.";return}
  CAST.forEach((c,i)=>{const r=document.createElement("div");r.className="crow";const n=document.createElement("b");n.textContent=c.name+(c.role?" ("+c.role+")":"");r.append(n);
    [c.look.skin,c.look.hair,c.look.shirt,c.look.pants].forEach(x=>{const s=document.createElement("i");s.className="swc";s.style.background=x;r.append(s)});
    const m=document.createElement("small");m.textContent=c.look.hairStyle+(c.look.acc!=="none"?", "+c.look.acc:"")+", "+c.look.build;r.append(m);r.append(mkBtn("Hapus",()=>{CAST.splice(i,1);castSave();castRender()}));b.append(r)})}
function castPrompt(){
  if(!$("#usecast").checked||!CAST.length)return"";
  return"TOKOH TERSIMPAN (wajib dipakai persis dengan nama, peran, dan tampilan ini; tambah tokoh baru hanya jika perlu): "+JSON.stringify(CAST.map(c=>({id:c.id,name:c.name,role:c.role,look:{skin:c.look.skin,hair:c.look.hair,hairStyle:c.look.hairStyle,shirt:c.look.shirt,pants:c.look.pants,accessory:c.look.acc,build:c.look.build}})))}
function applyCast(meta){
  if(!$("#usecast").checked||!CAST.length)return;
  meta.characters=meta.characters.map(c=>{const m=CAST.find(k=>k.name&&c.name&&k.name.toLowerCase()===c.name.toLowerCase());return m?{...c,role:m.role||c.role,look:{...m.look}}:c})}
$("#cadd").onclick=()=>{const name=$("#cn").value.trim();if(!name)return toast("Isi nama tokoh dulu.","bad");
  CAST.push({id:slug(name)+Math.floor(Math.random()*99),name:name.slice(0,16),role:$("#cr").value.trim().slice(0,40),look:normLook({skin:$("#cks").value,hair:$("#chr").value,hairStyle:$("#chs").value,shirt:$("#csh").value,pants:$("#cpn").value,accessory:$("#cac").value,build:$("#cbd").value})});
  castSave();castRender();$("#cn").value="";$("#cr").value="";toast("Tokoh ditambahkan ke cast.")};
$("#csave").onclick=()=>{if(!SC.length||!EPI.characters.length)return toast("Belum ada episode.","bad");let n=0;
  EPI.characters.forEach(c=>{if(c.name&&!CAST.some(k=>k.name.toLowerCase()===c.name.toLowerCase())){CAST.push({id:c.id,name:c.name,role:c.role||"",look:{...c.look}});n++}});
  castSave();castRender();toast(n?n+" tokoh disimpan ke cast.":"Semua tokoh episode ini sudah ada di cast.")};
/* ---- riwayat, duplikat, remix ---- */
function histSave(){let s=JSON.stringify(HIST);while(s.length>1.8e6&&HIST.length>1){HIST.pop();s=JSON.stringify(HIST)}LS("hist",s)}
function histAdd(meta,scenes,title){
  const id="h"+Date.now().toString(36)+Math.floor(Math.random()*999);HIST.unshift({id,ts:Date.now(),title:title||meta.title,part:meta.part,preset:meta.preset,n:scenes.length,data:{episode:JSON.parse(JSON.stringify(meta)),scenes:JSON.parse(JSON.stringify(scenes))}});
  HIST=HIST.slice(0,20);histSave();histRender()}
function loadEpisode(data){
  const r=normEp(data,{});EPI=r.meta;SER={type:"episode",title:r.meta.title,summary:r.meta.logline,ep:r.meta,parts:[{part:r.meta.part}]};LS("series",JSON.stringify(SER));
  $("#as").value="episode";setSC(r.scenes,null,r.meta);serUI();$("#res3").textContent=""}
function histRender(){
  const b=$("#histl");b.textContent="";if(!HIST.length){b.textContent="Belum ada riwayat. Episode yang berhasil dibuat tersimpan otomatis di sini.";return}
  HIST.forEach((h,i)=>{const r=document.createElement("div");r.className="hrow";const n=document.createElement("b");n.textContent=h.title+" (Part "+h.part+")";const m=document.createElement("small");m.textContent=(EP_PRESETS[h.preset]?EP_PRESETS[h.preset].n:h.preset)+" \u00B7 "+h.n+" adegan \u00B7 "+new Date(h.ts).toLocaleString("id-ID");
    const bt=document.createElement("div");bt.className="qbtn";
    bt.append(mkBtn("Buka",()=>{loadEpisode(h.data);toast("Episode dibuka di editor.")}),mkBtn("Duplikat",()=>{histAdd(h.data.episode,h.data.scenes,h.title+" (salinan)");toast("Episode diduplikat.")}),
      mkBtn("Remix (AI)",()=>doRemix(h.data.episode)),mkBtn("Lanjut dari sini",()=>{loadEpisode(h.data);$("#win").focus();toast("Tulis arah cerita, lalu klik Lanjut Part "+(h.part+1)+".")}),
      mkBtn("Hapus",()=>{HIST.splice(i,1);histSave();histRender()}));r.append(n,m,bt);b.append(r)})}
function doRemix(meta){
  if(!needAI())return;const go=()=>run(PV,[ST3.scene,ST3.voice,ST3.rec,ST3.save],async P=>{await makeScenes(P,{remix:meta});await ensureVoice(P);await renderT2V(P,"mpn-remix")},"Remix selesai dan tersimpan.",go);go()}
$("#dup").onclick=()=>{if(!SC.length||!SC.some(s=>s.kind==="ep"))return toast("Belum ada episode untuk diduplikat.","bad");histAdd(EPI,SC,EPI.title+" (salinan)");toast("Episode diduplikat ke riwayat.")};
$("#rmx").onclick=()=>{if(!SC.some(s=>s.kind==="ep"))return toast("Buat atau buka episode dulu.","bad");doRemix(EPI)};
/* ---- contoh offline ---- */
SAMPLES.forEach((s,i)=>$("#smp").add(new Option(s.name,String(i))));
$("#smpb").onclick=()=>{const s=SAMPLES[+$("#smp").value];if(!s)return;loadEpisode(JSON.parse(JSON.stringify(s.data)));toast("Contoh dimuat. Klik Putar atau Ekspor video (tanpa AI; suara butuh key atau pilih Tanpa suara).")};
/* ---- editor cepat per adegan ---- */
function commitSC(keepVB){
  const isEp=SC.some(s=>s.kind==="ep"),vb=VB;$("#sj").value=JSON.stringify(isEp?{episode:EPI,scenes:SC}:SC,null,1);LS("draft",$("#sj").value);VB=keepVB?vb:[];TL=build();qeRender()}
function lab(txt,el){const l=document.createElement("label");l.textContent=txt;l.append(el);return l}
function qeRender(){
  const box=$("#qel");if(!box)return;box.textContent="";if(!SC.length){box.textContent="Belum ada adegan.";return}
  SC.forEach((s,i)=>{const r=document.createElement("div");r.className="qrow";const h=document.createElement("b");h.textContent="Adegan "+(i+1)+" \u00B7 "+(s.kind==="ep"?s.place.replace("_"," "):s.kind);r.append(h);
    const ta=document.createElement("textarea");ta.rows=2;ta.value=s.say||"";ta.setAttribute("aria-label","Narasi adegan "+(i+1));ta.onchange=()=>{SC[i].say=ta.value.slice(0,220);commitSC(false)};r.append(ta);
    if(s.kind==="ep"){const row=document.createElement("div");row.className="qctl";
      const cs=document.createElement("select");EP_CSHOT.forEach(v=>cs.add(new Option(v,v)));cs.value=s.camera_shot;cs.onchange=()=>{SC[i]=normEpScene({...SC[i],camera_shot:cs.value,shot:"",camera:""},EPI.characters,EPI.preset,i);commitSC(true)};
      const sf=document.createElement("select");SFX_LIST.forEach(v=>sf.add(new Option(v,v)));sf.value=s.sfx;sf.onchange=()=>{SC[i].sfx=sf.value;commitSC(true)};
      const du=document.createElement("input");du.type="number";du.min=3;du.max=14;du.step=.5;du.value=s.dur;du.onchange=()=>{SC[i].dur=clamp(+du.value||6,3,14);commitSC(true)};
      row.append(lab("Kamera",cs),lab("SFX",sf),lab("Durasi (dtk)",du));r.append(row)}
    const bt=document.createElement("div");bt.className="qbtn";
    bt.append(mkBtn("Pratinjau",()=>{if(!TL)return;const o=TL.tl[i];tvDraw(o.a+Math.min(2.6,o.d*.6))}),mkBtn("Putar adegan",()=>tvPlayScene(i)));
    if(s.kind==="ep")bt.append(mkBtn("Tulis ulang (AI)",()=>{if(!needAI())return;const go=()=>run(PV,[{id:"regen",t:"AI menulis ulang adegan "+(i+1),w:100}],async P=>{const stop=P.creep("regen",10,"AI menulis ulang (perkiraan)");try{await regenScene(i)}finally{stop()}P.fin("regen")},"Adegan "+(i+1)+" diperbarui. Buat suara lagi bila narasinya berubah.",go);go()}));
    r.append(bt);box.append(r)})}
function tvPlayScene(i){
  const full=build();if(!full||!full.tl[i])return;const o=full.tl[i],pre={tl:[{...o,a:0}],T:o.d,Ws:full.Ws.filter(w=>w.g.startsWith(i+"-")).map(w=>({...w,s:w.s-o.a,e:w.e-o.a}))};
  tvPlay(pre,{end:()=>{TL=build();st3("Pratinjau adegan selesai.")}})}
async function regenScene(i){
  const s=SC[i];if(!s||s.kind!=="ep")throw new Error("Tulis ulang satu adegan hanya untuk jenis Episode kartun.");
  const ctx=SC.map((x,k)=>(k+1)+". "+(x.say||"")).join("\n"),note=($("#win").value||"").trim();
  const msg=`Tulis ulang HANYA adegan nomor ${i+1} dari episode berikut agar lebih hidup, visual, dan spesifik, tetap nyambung dengan adegan sebelum dan sesudahnya. Episode: ${EPI.title}. Ringkasan: ${EPI.logline}. Tokoh (id=nama): ${EPI.characters.map(c=>c.id+"="+c.name).join(", ")}. Narasi semua adegan:\n${ctx}\n\nAdegan ${i+1} saat ini: ${JSON.stringify({say:s.say,visual_focus:s.visual_focus,camera_shot:s.camera_shot})}. Arahan pengguna: ${note||"perbaiki supaya lebih visual dan menarik"}. Balas HANYA satu objek JSON adegan (bukan array) dengan semua field adegan.`;
  const x=await aiRetry(()=>llmJson(msg,{system:EP_SYSTEM,schema:EP_SCENE_SCHEMA,hint:EP_HINT,cache:false,ms:180000}),2,"AI");
  const raw=Array.isArray(x)?x[0]:(x&&x.scenes?x.scenes[0]:x);if(!raw||typeof raw!=="object")throw new Error("AI tidak membalas adegan yang valid.");
  SC[i]=normEpScene(raw,EPI.characters,EPI.preset,i);commitSC(false);const o=TL&&TL.tl[i];if(o)tvDraw(o.a+Math.min(2.6,o.d*.6))}
/* ---- mixer dan safe zone ---- */
document.querySelectorAll("[data-mix]").forEach(c=>{const s=mixState();c.checked=s[{mvo:"vo",msx:"sx",mam:"am"}[c.id]];
  c.addEventListener("change",()=>{const o={vo:$("#mvo").checked,sx:$("#msx").checked,am:$("#mam").checked};LS("mix",JSON.stringify(o));applyMix()})});
$("#sz").onchange=e=>document.body.classList.toggle("szon",e.target.checked);
castRender();histRender();qeRender();
