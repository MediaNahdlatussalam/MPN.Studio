
/* ===== Penyedia AI gratis: pool key Gemini, OpenRouter, Groq; cache lokal; catatan pemakaian ===== */
const KP={st:{},rr:0},tsc=()=>window.__tscale||1;
const gkeys=()=>(LS("gk")||"").split(/[\s,;]+/).map(s=>s.trim()).filter(k=>k.length>10);
try{KP.st=JSON.parse(LS("kcool")||"{}")}catch(e){KP.st={}}
const kSave=()=>LS("kcool",JSON.stringify(KP.st)),kMask=k=>"\u2026"+String(k).slice(-4);
function kAvail(){const now=Date.now();return gkeys().filter(k=>!(KP.st[k]&&KP.st[k].cool>now))}
function kPick(){const a=kAvail();if(!a.length)return null;return a[(KP.rr++)%a.length]}
function kCool(k,ms,why){if(!k)return;KP.st[k]={cool:Date.now()+ms*tsc(),why:why||""};kSave()}
function kWaitSec(){const ks=gkeys(),now=Date.now();let m=Infinity;ks.forEach(k=>{m=Math.min(m,Math.max(0,((KP.st[k]&&KP.st[k].cool)||0)-now))});return m===Infinity?0:Math.ceil(m/1000/tsc())}
function kReset(){KP.st={};KP.rr=0;kSave()}
const PROV={gemini:"Gemini",openrouter:"OpenRouter",groq:"Groq"};
function provOrder(){const o=[];if((gkeys().length||LS("px"))&&LS("use_g")!=="0")o.push("gemini");if(LS("ork")&&LS("use_or")!=="0")o.push("openrouter");if(LS("grk")&&LS("use_gr")!=="0")o.push("groq");return o}
const AIK=()=>provOrder().length>0;
/* ---- catatan pemakaian lokal per hari ---- */
function usageGet(){let u={};try{u=JSON.parse(LS("usage")||"{}")}catch(e){u={}}const d=new Date().toISOString().slice(0,10);if(u.d!==d)u={d,g:0,or:0,gr:0,tts:0,err:0,keys:{}};if(!u.keys)u.keys={};return u}
function usage(p,key){const u=usageGet();u[p]=(u[p]||0)+1;if(key)u.keys[kMask(key)]=(u.keys[kMask(key)]||0)+1;LS("usage",JSON.stringify(u));usageUI()}
function usageErr(){const u=usageGet();u.err++;LS("usage",JSON.stringify(u));usageUI()}
function usageUI(){const el=document.getElementById("usg");if(!el)return;const u=usageGet(),ks=Object.entries(u.keys).map(([k,v])=>k+": "+v).join(", ");el.textContent="Pemakaian hari ini (dicatat lokal): Gemini "+u.g+", OpenRouter "+u.or+", Groq "+u.gr+", suara "+u.tts+", error "+u.err+(ks?" | per key: "+ks:"")}
/* ---- cache lokal ---- */
function hashStr(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)+s.length.toString(36)}
function cacheAll(){try{return JSON.parse(LS("cache2")||"{}")}catch(e){return{}}}
function cacheGet(k){const c=cacheAll();return c[k]?c[k].v:null}
function cacheSet(k,v){const c=cacheAll();c[k]={t:Date.now(),v};let ks=Object.keys(c).sort((a,b)=>c[a].t-c[b].t);while(ks.length>12)delete c[ks.shift()];let s=JSON.stringify(c);while(s.length>1.6e6&&ks.length>1){delete c[ks.shift()];s=JSON.stringify(c)}LS("cache2",s)}
/* ---- OpenRouter dan Groq (kompatibel OpenAI) ---- */
function parseLoose(tx){tx=String(tx).replace(/^\s*```(?:json)?/i,"").replace(/```\s*$/,"").trim();try{return JSON.parse(tx)}catch(e){const m=tx.match(/[\[{][\s\S]*[\]}]/);if(m){try{return JSON.parse(m[0])}catch(e2){}}const sv=salvage(tx);if(sv)return sv;throw new Error("Balasan AI bukan JSON valid.")}}
async function oaiJson(p,user,o){
  const orr=p==="openrouter",cfg=orr?{url:"https://openrouter.ai/api/v1/chat/completions",key:LS("ork"),model:LS("orm")||"openrouter/free",label:"OpenRouter",ex:{"HTTP-Referer":location.origin&&location.origin!=="null"?location.origin:"https://mpn.studio","X-Title":"MPN.studio"}}:{url:"https://api.groq.com/openai/v1/chat/completions",key:LS("grk"),model:LS("grm")||"llama-3.3-70b-versatile",label:"Groq",ex:{}};
  const sys=(o.system||"")+(o.hint?"\n\n"+o.hint:"\n\nKeluarkan hanya satu JSON valid.");
  const mk=json=>({model:cfg.model,messages:[{role:"system",content:sys},{role:"user",content:user}],temperature:.7,max_tokens:o.maxTokens||8000,...(json?{response_format:{type:"json_object"}}:{})});
  let r,j;
  for(const json of [true,false]){
    r=await fetchT(cfg.url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+cfg.key,...cfg.ex},body:JSON.stringify(mk(json))},o.ms||180000);
    j=await r.json().catch(()=>({}));if(r.ok)break;
    const m=String((j.error&&(j.error.message||j.error))||"");if(json&&r.status===400&&/response_format|json/i.test(m))continue;break}
  usage(orr?"or":"gr");
  if(!r.ok){usageErr();throw new Error(r.status+" "+String((j.error&&(j.error.message||j.error))||"permintaan gagal").slice(0,160))}
  const tx=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||"";if(!tx)throw new Error("Respons "+cfg.label+" kosong.");
  return parseLoose(tx)}
/* ---- satu pintu: coba provider berurutan sampai ada yang berhasil ---- */
async function llmJson(user,o){
  o=o||{};const order=provOrder();if(!order.length)throw new Error(NOKEY);
  const ck=o.cache===false||LS("cache")==="0"?null:"llm|"+hashStr([o.system||"",user,LS("mq"),LS("pace"),order.join()].join("\n"));
  if(ck){const c=cacheGet(ck);if(c){NOTE("Memakai hasil tersimpan (cache lokal), tanpa request baru");if(window.__cachehit)window.__cachehit++;return c}}
  let err;
  for(let i=0;i<order.length;i++){const p=order[i];
    try{let r;if(p==="gemini")r=await geminiJson(user,[],o.ms,{system:o.system,schema:o.schema,temp:o.temp});else r=await oaiJson(p,user,o);
      if(o.validate&&!o.validate(r))throw new Error("Hasil "+PROV[p]+" tidak sesuai format");
      if(ck)cacheSet(ck,r);return r}
    catch(e){err=e;if(/Dibatalkan/.test(e.message)||/^401\b.*kode akses/i.test(e.message))throw e;if(i<order.length-1){NOTE(PROV[p]+" gagal ("+String(e.message).slice(0,40)+"), pindah ke "+PROV[order[i+1]]+"\u2026");await sleep(600)}}}
  throw err}
async function loadProviderModels(){
  const out=[];
  if(LS("ork")){try{const r=await fetchT("https://openrouter.ai/api/v1/models",{headers:{Authorization:"Bearer "+LS("ork")}},30000),j=await r.json();const fr=(j.data||[]).map(m=>m.id).filter(id=>/:free$/.test(id)).sort();const ids=["openrouter/free",...fr];const s=document.getElementById("orm"),c=LS("orm");s.textContent="";ids.forEach(n=>s.add(new Option(n,n)));s.value=ids.includes(c)?c:"openrouter/free";LS("orm",s.value);out.push("OpenRouter: "+(ids.length-1)+" model gratis")}catch(e){out.push("OpenRouter gagal: "+errMsg(e).slice(0,60))}}
  if(LS("grk")){try{const r=await fetchT("https://api.groq.com/openai/v1/models",{headers:{Authorization:"Bearer "+LS("grk")}},30000),j=await r.json();if(!r.ok)throw new Error(r.status+" "+((j.error&&j.error.message)||"ditolak"));const ms=(j.data||[]).filter(m=>m.active!==false&&!/whisper|tts|guard|embed|playai/i.test(m.id)).map(m=>m.id),pref=["llama-3.3-70b-versatile","openai/gpt-oss-120b","llama-3.1-8b-instant"],ids=[...pref.filter(x=>ms.includes(x)),...ms.filter(x=>!pref.includes(x))];const s=document.getElementById("grm"),c=LS("grm");s.textContent="";ids.forEach(n=>s.add(new Option(n,n)));s.value=ids.includes(c)?c:(ids[0]||"");LS("grm",s.value);out.push("Groq: "+ids.length+" model")}catch(e){out.push("Groq gagal: "+errMsg(e).slice(0,60))}}
  return out}
