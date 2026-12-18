/* ===== Pengaturan, cek kesiapan, undangan ===== */
document.querySelectorAll("[data-ls]").forEach(e=>{const v=LS(e.id);if(v)e.value=v;const sv=()=>LS(e.id,e.value);e.addEventListener("change",sv);e.addEventListener("input",sv)});
document.querySelectorAll("[data-lsc]").forEach(e=>{e.checked=LS(e.id)!=="0";e.addEventListener("change",()=>LS(e.id,e.checked?"1":"0"))});
$("#mq").addEventListener("change",()=>{LS("gtq","");if(MODELS.gt.length)pickModels()});
usageUI();
$("#gs").onclick=async()=>{
  freshAB();["gk","ork","grk","px","pc"].forEach(k=>LS(k,$("#"+k).value.trim()));const s=$("#gst"),out=[];s.textContent="Mengecek koneksi\u2026";
  if(gkeys().length||LS("px")){try{await loadModels();out.push((LS("px")?"Server bersama OK":"Gemini OK ("+gkeys().length+" key)")+", model teks: "+(LS("gt")||"-")+(MODELS.gv.length?", suara: "+(LS("gv")||"-"):", model suara tidak ditemukan"))}catch(e){out.push("Gemini gagal: "+errMsg(e))}}
  out.push(...await loadProviderModels());if(!out.length)out.push("Belum ada key. Isi minimal satu penyedia.");s.textContent=out.join(" | ");usageUI()};
$("#kreset").onclick=()=>{kReset();toast("Cooldown semua key Gemini direset.")};
$("#inv").onclick=async()=>{
  if(!LS("px")||!LS("pc"))return toast("Isi Alamat server dan Kode akses dulu, lalu klik Simpan dan cek.","bad");
  const u=location.href.split("#")[0]+"#join="+btoa(unescape(encodeURIComponent(JSON.stringify({p:LS("px"),c:LS("pc")}))));
  try{await navigator.clipboard.writeText(u);toast("Link undangan disalin. Kirim hanya ke orang yang kamu percaya.")}catch(e){prompt("Salin link undangan ini:",u)}};
$("#dg").onclick=async()=>{
  freshAB();const out=$("#dgo");out.textContent="";const add=(ok,t)=>{const li=document.createElement("li");li.className=ok===null?"":ok?"ok":"bad";li.textContent=(ok===null?"\u2139 ":ok?"\u2713 ":"\u2715 ")+t;out.appendChild(li)};
  add(!!window.MediaRecorder&&!!HTMLCanvasElement.prototype.captureStream,"Perekam video di browser ("+(recMime(LS("fmt"))||"tidak ada format")+")");
  add(!!(window.AudioContext||window.webkitAudioContext),"Pemrosesan audio, SFX, dan ambience");
  add((()=>{try{localStorage.setItem("ms_t","1");localStorage.removeItem("ms_t");return true}catch(e){return false}})(),"Penyimpanan pengaturan di browser");
  add(null,"WebGPU untuk Whisper: "+(navigator.gpu?"tersedia":"tidak ada (Whisper tetap jalan, lebih lambat)"));
  if(!AIK()){add(false,"Belum ada key atau server. Isi di atas lalu klik Simpan dan cek koneksi. Contoh episode offline tetap bisa dipakai.");return}
  for(const k of gkeys()){try{const r=await fetchT(gbase()+"models?pageSize=1",{headers:{"x-goog-api-key":k}},15000),cd=KP.st[k]&&KP.st[k].cool>Date.now();add(r.ok&&!cd,"Gemini key "+kMask(k)+": "+(r.ok?(cd?"cooldown ("+kWaitSec()+" dtk)":"valid"):"ditolak ("+r.status+")"))}catch(e){add(false,"Gemini key "+kMask(k)+": "+errMsg(e))}}
  if(LS("px")){try{await loadModels();add(true,"Server bersama terhubung")}catch(e){add(false,"Server bersama: "+errMsg(e))}}
  for(const p of provOrder()){try{const r=p==="gemini"?await geminiJson('Balas JSON {"ok":true}'):await oaiJson(p,'Balas JSON {"ok":true}',{ms:60000});add(!!(r&&r.ok),PROV[p]+": tes JSON "+(r&&r.ok?"berhasil":"tidak sesuai"))}catch(e){add(false,PROV[p]+": "+errMsg(e))}}
  if((LS("vp")||"gemini")!=="none"&&(gkeys().length||LS("px")||LS("ek"))){try{const b=await voiceFor("Halo, ini tes suara.");add(true,"Tes suara berhasil ("+b.duration.toFixed(1)+" detik)")}catch(e){add(false,"Tes suara gagal: "+errMsg(e))}}
  usageUI()};
try{const d=LS("draft");if(d&&!$("#sj").value){try{const th=JSON.parse(LS("theme")||"null");if(th)TH.ai=makeTheme(th)}catch(e){}$("#sj").value=d;TL=build();if(TL){tvDraw(.9);st3("Draf scene terakhir dipulihkan.");qeRender()}}}catch(e){}
if(gkeys().length||LS("px"))loadModels().catch(()=>{});
/* ===== PWA: bisa dipasang di layar utama dan dibuka offline ===== */
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register("sw.js").then(r=>{r.addEventListener("updatefound",()=>{const n=r.installing;if(n)n.addEventListener("statechange",()=>{if(n.state==="installed"&&navigator.serviceWorker.controller)toast("Versi baru siap. Muat ulang halaman untuk memakainya.")})})}).catch(()=>{});
}
