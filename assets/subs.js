// Subtítulos en catalán para CapCut: subes un vídeo o audio y te devuelve el .srt.
// El navegador saca el audio (16 kHz mono), lo trocea y lo manda a /api/subs (Whisper en Groq).
(()=>{
const L=(es,ca)=>typeof LANG!="undefined"&&LANG=="ca"?ca:es;
const v=()=>$("subsv");
let built="",FILE=null,URLV=null,WORDS=[],CUES=[],edited=false,busy=false,GL=[],READY=true,raf=0,CUR=null,NAME="",DUR=0,FAKE=-1,svT=0;
const OPT={cpl:32,lines:2,noDot:true,upper:false};
try{Object.assign(OPT,JSON.parse(localStorage.getItem("cs_subsopt")||"{}"))}catch{}
const saveOpt=()=>{try{localStorage.setItem("cs_subsopt",JSON.stringify(OPT))}catch{}};

const ts=(t,sep=",")=>{t=Math.max(0,t);const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=Math.floor(t%60),ms=Math.round((t-Math.floor(t))*1000);
 return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}${sep}${String(Math.min(ms,999)).padStart(3,"0")}`};
const short=t=>{const m=Math.floor(t/60),s=(t%60).toFixed(1);return `${m}:${s.padStart(4,"0")}`};

function build(){if(built==LANG&&v().firstChild)return;built=LANG;
 v().innerHTML=`<div class="sb-gl hide" id="sbGl"><p class="hint">${L("Nombres y palabras que deben salir bien escritos (pueblos, personas, marcas…). Una por línea.","Noms i paraules que han de sortir ben escrits (pobles, persones, marques…). Una per línia.")}</p>
  <textarea id="sbGlT" rows="5" spellcheck="false"></textarea><div class="sb-glb"><span class="hint" id="sbGlN"></span><button type="button" class="btn pri" id="sbGlSave">${L("Guardar","Desar")}</button></div></div>
 <div id="sbNoKey" class="sb-warn hide">${L("Falta conectar el servicio de transcripción. Avisa a Xavi.","Falta connectar el servei de transcripció. Avisa en Xavi.")}</div>
 <div class="sb-drop" id="sbDrop"><label class="sb-hero"><input type="file" id="sbFile" accept="video/*,audio/*" hidden>
  <span class="sb-stage" aria-hidden="true"><span class="sb-phone"><span class="sb-blob"></span><span class="sb-say" id="sbSay"></span></span></span>
  <span class="sb-hc"><h2>${L("Subtítulos en catalán, sin salir de aquí","Subtítols en català, sense sortir d'aquí")}</h2>
   <span class="sb-lead">${L("Sube el vídeo, repasa el texto y descarga el .srt para CapCut.","Puja el vídeo, repassa el text i descarrega el .srt per a CapCut.")}</span>
   <span class="btn pri sb-cta"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>${L("Elegir vídeo o audio","Triar vídeo o àudio")}</span>
   <small class="sb-fmt">${L("o arrástralo aquí · MP4, MOV, MP3, WAV, M4A…","o arrossega'l aquí · MP4, MOV, MP3, WAV, M4A…")}</small>
   <ol class="sb-steps"><li><i>1</i>${L("Sube","Puja")}</li><li><i>2</i>${L("Repasa","Repassa")}</li><li><i>3</i>${L("Descarga el .srt","Descarrega el .srt")}</li></ol></span></label>
  <button type="button" class="sb-glb2" id="sbGlBtn"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z"/><path d="M8 7h7"/></svg>${L("Palabras del equipo","Paraules de l'equip")}</button></div>
 <div class="sb-hist" id="sbHist"></div>
 <div class="sb-prog hide" id="sbProg"><div class="sb-wave" aria-hidden="true">${"<i></i>".repeat(32)}</div><div class="sb-pl"><b id="sbStep"></b><span id="sbFn"></span></div><div class="sb-bar2"><i id="sbBarI"></i></div></div>
 <div class="sb-res hide" id="sbRes">
 <div class="sb-top"><button type="button" class="sb-back" id="sbBack"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>${L("Historial","Historial")}</button><b class="sb-name" id="sbName"></b></div>
  <div class="sb-left"><div class="sb-vid" id="sbVidW"><div class="sb-pvl"><span>${L("Vista previa","Previsualització")}</span><button type="button" class="lnk" id="sbAddVid">${L("Cambiar vídeo","Canviar vídeo")}</button></div>
   <div class="sb-frame"><video id="sbVid" playsinline controls></video><div class="sb-nov" id="sbNoVid"><p>${L("Este archivo viene del historial. Añade el vídeo para verlo con los subtítulos.","Aquest fitxer ve de l'historial. Afegeix el vídeo per veure'l amb els subtítols.")}</p><button type="button" class="btn line" id="sbAddVid2">${L("Añadir el vídeo","Afegir el vídeo")}</button></div><div class="sb-cap" id="sbCap"></div></div>
   <input type="file" id="sbVidFile" accept="video/*,audio/*" hidden></div>
   <div class="sb-opts">
    <div class="sb-set"><div class="sb-setl"><b>${L("Máximo de caracteres por línea","Màxim de caràcters per línia")}</b><span>${L("Cuando se pasa, salta de línea","Quan es passa, salta de línia")}</span></div>
     <div class="sb-num" data-k="cpl" data-min="12" data-max="60"><button type="button" data-d="-1" aria-label="${L("Menos","Menys")}">−</button><output></output><button type="button" data-d="1" aria-label="${L("Más","Més")}">+</button></div></div>
    <input type="range" class="sb-rng" id="sbCpl" min="12" max="60" step="1" aria-label="${L("Máximo de caracteres por línea","Màxim de caràcters per línia")}">
    <div class="sb-set"><div class="sb-setl"><b>${L("Máximo de líneas por subtítulo","Màxim de línies per subtítol")}</b><span>${L("Líneas que se ven a la vez","Línies que es veuen alhora")}</span></div>
     <div class="sb-num" data-k="lines" data-min="1" data-max="3"><button type="button" data-d="-1" aria-label="${L("Menos","Menys")}">−</button><output></output><button type="button" data-d="1" aria-label="${L("Más","Més")}">+</button></div></div>
    <div class="sb-demo" id="sbDemo" aria-hidden="true"></div>
    <label class="tg"><span>${L("Sin punto final","Sense punt final")}</span><span class="sw"><input type="checkbox" id="sbNoDot"><i></i></span></label>
    <label class="tg"><span>${L("Todo en mayúsculas","Tot en majúscules")}</span><span class="sw"><input type="checkbox" id="sbUp"><i></i></span></label>
   </div></div>
  <div class="sb-right"><div class="sb-rh"><b id="sbCount"></b><div class="sb-acts"><button type="button" class="btn line" id="sbNew">${L("Otro archivo","Un altre fitxer")}</button><button type="button" class="btn line" id="sbCopy">${L("Copiar texto","Copiar text")}</button><button type="button" class="btn pri" id="sbDl">${L("Descargar .srt","Descarregar .srt")}</button></div></div>
   <p class="hint">${L("Repasa el texto: puedes corregir cualquier frase. Pulsa la hora para ir a ese momento.","Repassa el text: pots corregir qualsevol frase. Clica l'hora per anar a aquell moment.")}</p>
   <div class="sb-list" id="sbList"></div></div></div>`;
 wire();loadGloss();syncOpt()}

function syncOpt(){document.querySelectorAll(".sb-num").forEach(n=>n.querySelector("output").textContent=OPT[n.dataset.k]);$("sbCpl").value=OPT.cpl;$("sbNoDot").checked=OPT.noDot;$("sbUp").checked=OPT.upper;demo()}
// ejemplo en vivo de cómo quedan las líneas
function demo(){const t=CUES[0]?fmt(CUES[0].text):fmt(L("Así se verán los subtítulos en el vídeo con esta configuración","Així es veuran els subtítols al vídeo amb aquesta configuració"));$("sbDemo").textContent=t}
let rbT=0;function setOpt(k,v){const n=document.querySelector(`.sb-num[data-k="${k}"]`);v=Math.max(+n.dataset.min,Math.min(+n.dataset.max,v));if(v==OPT[k])return;
 if(edited&&WORDS.length&&!confirmRebuild()){syncOpt();return}OPT[k]=v;saveOpt();syncOpt();clearTimeout(rbT);rbT=setTimeout(()=>{if(WORDS.length)rebuildAndSave()},120)}
async function loadGloss(){try{const j=await (await fetch("/api/subs",{cache:"no-store"})).json();GL=j.words||[];READY=j.ready!==false;$("sbNoKey").classList.toggle("hide",READY);$("sbGlT").value=GL.join("\n");$("sbGlN").textContent=GL.length?GL.length+" "+L("palabras","paraules"):""}catch{}}

function wire(){
 $("sbGlBtn").onclick=()=>$("sbGl").classList.toggle("hide");
 $("sbGlSave").onclick=async()=>{const words=$("sbGlT").value.split(/[\n,]+/).map(s=>s.trim()).filter(Boolean);
  try{const r=await fetch("/api/subs",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({words})});const j=await r.json();if(!r.ok)throw new Error(j.error);GL=j.words;$("sbGlT").value=GL.join("\n");$("sbGlN").textContent=GL.length+" "+L("palabras","paraules");toast(L("Palabras guardadas","Paraules desades"))}catch(e){toast(e.message)}};
 const drop=$("sbDrop");
 $("sbFile").onchange=e=>{const f=e.target.files[0];if(f)run(f);e.target.value=""};
 ["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("over")}));
 ["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("over")}));
 drop.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)run(f)});
 v().querySelectorAll(".sb-num").forEach(n=>n.onclick=e=>{const b=e.target.closest("button");if(b)setOpt(n.dataset.k,OPT[n.dataset.k]+ +b.dataset.d)});
 $("sbCpl").oninput=e=>setOpt("cpl",+e.target.value);
 $("sbNoDot").onchange=e=>{OPT.noDot=e.target.checked;saveOpt();drawList();demo()};
 $("sbUp").onchange=e=>{OPT.upper=e.target.checked;saveOpt();drawList();demo()};
 $("sbNew").onclick=()=>{flush();reset();$("sbFile").click()};
 $("sbBack").onclick=()=>{flush();reset();scrollTo({top:0,behavior:"smooth"})};
 $("sbDl").onclick=download;
 $("sbCopy").onclick=()=>{navigator.clipboard.writeText(CUES.map(c=>c.text).join(" ").replace(/\s+/g," ").trim()).then(()=>toast(L("Texto copiado","Text copiat")),()=>{})};
 $("sbList").addEventListener("input",e=>{const i=e.target.closest("[data-i]");if(!i)return;CUES[+i.dataset.i].text=e.target.value;edited=true;saveSoon()});
 $("sbList").addEventListener("click",e=>{const t=e.target.closest(".sb-t");if(t){const c=CUES[+t.closest("[data-i]").dataset.i];const V=$("sbVid");if(FILE){V.currentTime=c.s+.01;V.play().catch(()=>{})}else FAKE=c.s+.01;return}
  const d=e.target.closest(".sb-del");if(d){CUES.splice(+d.closest("[data-i]").dataset.i,1);edited=true;drawList();saveSoon()}});
 const pick=()=>$("sbVidFile").click();$("sbAddVid").onclick=pick;$("sbAddVid2").onclick=pick;
 $("sbVidFile").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;FILE=f;show()};
 $("sbHist").addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.matches("[data-hid]"))e.target.click()});
 $("sbHist").addEventListener("click",async e=>{const del=e.target.closest(".sb-hdel"),it=e.target.closest("[data-hid]");if(!it)return;
  if(del){if(!await askConfirm(L("¿Borrar del historial?","Esborrar de l'historial?"),it.dataset.name,L("Borrar","Esborrar")))return;try{await hpost({type:"delete",id:it.dataset.hid});loadHist()}catch(err){toast(err.message)}return}
  openHist(it.dataset.hid)});
}
const confirmRebuild=()=>confirm(L("Al cambiar las líneas se rehacen los subtítulos y se pierden las correcciones que has hecho. ¿Seguir?","En canviar les línies es refan els subtítols i es perden les correccions que has fet. Continuar?"));
function reset(){FILE=null;WORDS=[];CUES=[];edited=false;CUR=null;NAME="";FAKE=-1;if(URLV)URL.revokeObjectURL(URLV);URLV=null;cancelAnimationFrame(raf);const V=$("sbVid");V.removeAttribute("src");V.load();
 $("sbRes").classList.add("hide");$("sbProg").classList.add("hide");$("sbDrop").classList.remove("hide");$("sbHist").classList.remove("hide");loadHist()}

// --- historial (3 días, compartido por el equipo) ---
async function hpost(op){const r=await fetch("/api/subshist",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(op)});const j=await r.json().catch(()=>({error:"Error"}));if(!r.ok)throw new Error(j.error||"Error");return j}
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);if(m<1)return L("ahora","ara");if(m<60)return L(`hace ${m} min`,`fa ${m} min`);const h=Math.round(m/60);if(h<24)return L(`hace ${h} h`,`fa ${h} h`);const d=Math.round(h/24);return L(`hace ${d} d`,`fa ${d} d`)};
const left=t=>{const h=Math.max(1,Math.ceil((t+864e5-Date.now())/36e5));return L(`se borra en ${h} h`,`s'esborra en ${h} h`)};
const mmss=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,"0")}`;
async function loadHist(){try{const j=await (await fetch("/api/subshist",{cache:"no-store"})).json();const it=j.items||[];
 $("sbHist").innerHTML=it.length?`<div class="sb-hh"><h3>${L("Historial","Historial")}</h3><span>${L("Se guarda 24 h y luego se borra solo","Es guarda 24 h i després s'esborra sol")}</span></div><div class="sb-hg">${it.map(x=>{const p=profOf(x.by);
  return `<div class="sb-hi" data-hid="${esc(x.id)}" data-name="${esc(x.name)}" role="button" tabindex="0"><span class="sb-hth"><span class="sb-hcap">${esc(x.first||"…")}</span><button type="button" class="sb-hdel" aria-label="${L("Borrar","Esborrar")}">×</button><span class="sb-hdur">${mmss(x.dur||0)}</span></span>
  <span class="sb-hn"><b>${esc(x.name)}</b><small>${p?esc(p.name)+" · ":""}${ago(x.at)} · ${x.n} ${L("frases","frases")}</small></span><span class="sb-hleft"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${left(x.at)}</span></div>`}).join("")}</div>`:""}catch{}}
async function openHist(id){try{const r=await fetch("/api/subshist?id="+encodeURIComponent(id),{cache:"no-store"});const j=await r.json();if(!r.ok)throw new Error(j.error);
 reset();CUR=j.id;NAME=j.name;DUR=j.dur;WORDS=j.words||[];if(j.opt&&j.opt.cpl){OPT.cpl=j.opt.cpl;OPT.lines=j.opt.lines||OPT.lines;syncOpt()}
 if(j.cues&&j.cues.length){CUES=j.cues;edited=true;drawList();demo()}else rebuild();$("sbDrop").classList.add("hide");$("sbHist").classList.add("hide");show()}catch(e){toast(e.message)}}
let svF=null;function saveSoon(){if(!CUR)return;clearTimeout(svT);const op={type:"update",id:CUR,cues:CUES,opt:{cpl:OPT.cpl,lines:OPT.lines}};svF=()=>{svF=null;return hpost(op).catch(()=>{})};svT=setTimeout(svF,900)}
function flush(){clearTimeout(svT);if(svF)svF()}
const step=(t,p)=>{$("sbStep").textContent=t;$("sbBarI").style.width=Math.round(p*100)+"%"};

// --- audio: decodificar, pasar a 16 kHz mono y trocear por silencios (máx. ~2 min por trozo) ---
async function pcmOf(file){const buf=await file.arrayBuffer();const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
 let dec;try{dec=await ac.decodeAudioData(buf)}finally{try{ac.close()}catch{}}
 const n=Math.ceil(dec.duration*16000),oac=new OfflineAudioContext(1,n,16000),src=oac.createBufferSource();src.buffer=dec;src.connect(oac.destination);src.start();
 return (await oac.startRendering()).getChannelData(0)}
function cuts(pcm){const R=16000,MAX=115*R,MIN=85*R,out=[];let a=0;
 while(pcm.length-a>MAX){let best=a+MAX,bv=1e9;const win=R*.3|0;
  for(let i=a+MIN;i<a+MAX-win;i+=R*.05|0){let s=0;for(let k=i;k<i+win;k+=8)s+=Math.abs(pcm[k]);if(s<bv){bv=s;best=i+win/2|0}}
  out.push([a,best]);a=best}
 out.push([a,pcm.length]);return out}
function wav(pcm,a,b){const n=b-a,buf=new ArrayBuffer(44+n*2),d=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)d.setUint8(o+i,s.charCodeAt(i))};
 w(0,"RIFF");d.setUint32(4,36+n*2,true);w(8,"WAVE");w(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);w(36,"data");d.setUint32(40,n*2,true);
 for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,pcm[a+i]));d.setInt16(44+i*2,x<0?x*32768:x*32767,true)}return buf}

const FN=/^(de|del|dels|la|les|el|els|l'|d'|i|a|al|als|en|amb|per|que|un|una|uns|unes|us|ens|es|se|s'|hi|ho|o|ni|com|si|no|més|molt|tot|seu|seva|aquest|aquesta)$/i;
const HALLU=/amara\.org|subt[ií]tols? (realitzats|fets)|subtitulad[oa]s? por|www\.|\.com\b/i;
async function run(file){if(busy)return;if(!READY){toast(L("Falta conectar el servicio de transcripción","Falta connectar el servei de transcripció"));return}
 busy=true;reset();FILE=file;$("sbDrop").classList.add("hide");$("sbHist").classList.add("hide");$("sbGl").classList.add("hide");$("sbProg").classList.remove("hide");$("sbFn").textContent=file.name;
 try{step(L("Sacando el audio…","Traient l'àudio…"),.04);
  let pcm;try{pcm=await pcmOf(file)}catch{throw new Error(L("No he podido leer el audio de este archivo. Prueba con MP4, MOV o MP3.","No he pogut llegir l'àudio d'aquest fitxer. Prova amb MP4, MOV o MP3."))}
  if(pcm.length<16000*.5)throw new Error(L("El audio es demasiado corto","L'àudio és massa curt"));
  const parts=cuts(pcm),words=[];
  for(let k=0;k<parts.length;k++){const [a,b]=parts[k],off=a/16000;
   step(parts.length>1?L(`Transcribiendo… (parte ${k+1} de ${parts.length})`,`Transcrivint… (part ${k+1} de ${parts.length})`):L("Transcribiendo…","Transcrivint…"),.1+.85*k/parts.length);
   const r=await fetch("/api/subs",{method:"POST",headers:{"content-type":"audio/wav"},body:wav(pcm,a,b)});const j=await r.json().catch(()=>({error:"Error "+r.status}));
   if(!r.ok)throw new Error(j.error||"Error");words.push(...align(j,off))}
  step(L("Listo","Fet"),1);
  WORDS=words;if(!WORDS.length)throw new Error(L("No he oído a nadie hablar en este archivo.","No he sentit ningú parlant en aquest fitxer."));
  NAME=file.name.replace(/\.[^.]+$/,"");DUR=pcm.length/16000;rebuild();show();
  try{const j=await hpost({type:"add",name:NAME,by:ME||"",dur:DUR,words:WORDS,cues:CUES,opt:{cpl:OPT.cpl,lines:OPT.lines}});CUR=j.id}catch{}}
 catch(e){toast(e.message);reset()}finally{busy=false}}

// palabras con su puntuación: Whisper da tiempos por palabra (sin puntuación) y el texto por frases (con puntuación)
function align(j,off){const segs=(j.segments||[]).filter(s=>!(s.ns>.6&&s.t.trim().split(/\s+/).length<8)&&!HALLU.test(s.t));
 const ws=(j.words||[]).map(w=>({t:String(w.w).trim(),s:w.s,e:w.e})).filter(w=>w.t),out=[];
 if(ws.length&&!segs.length)return ws.filter(w=>!HALLU.test(w.t)).map(w=>({t:w.t,s:off+w.s,e:off+w.e}));
 if(!ws.length){segs.forEach(s=>{const tk=s.t.trim().split(/\s+/),d=(s.e-s.s)/Math.max(1,tk.length);tk.forEach((t,i)=>out.push({t,s:off+s.s+i*d,e:off+s.s+(i+1)*d}))});return out}
 const used=new Set();
 for(const s of segs){const sw=ws.filter((w,i)=>!used.has(i)&&w.s>=s.s-.25&&w.s<s.e+.05),idx=sw.map(w=>ws.indexOf(w));idx.forEach(i=>used.add(i));
  const tk=s.t.trim().split(/\s+/).filter(Boolean);
  if(tk.length==sw.length)sw.forEach((w,i)=>out.push({t:tk[i],s:off+w.s,e:off+w.e}));
  else sw.forEach(w=>out.push({t:w.t,s:off+w.s,e:off+w.e}))}
 return out}

// agrupar palabras en frases cortas (estilo CapCut)
// Whisper a veces repite palabras («de de la Rambla», «i i a vegades»): se quitan las repeticiones seguidas
const nrm=t=>String(t).toLocaleLowerCase("ca").replace(/[^\p{L}\p{N}'’·]/gu,"");
function dedupe(ws){const out=[],P=/[.,;:!?…]$/;
 for(const w of ws){const a=out[out.length-1],n=nrm(w.t);if(!n){if(a)a.t+=w.t.trim();continue}
  if(a&&!P.test(a.t)&&n==nrm(a.t)&&w.s-a.e<1.2){if(P.test(w.t))a.t=w.t;a.e=Math.max(a.e,w.e);continue}
  out.push({...w});const L=out.length;
  // pares repetidos: «de la de la»
  if(L>=4){const[p1,p2,p3,p4]=out.slice(-4);if(!P.test(p2.t)&&nrm(p1.t)==nrm(p3.t)&&nrm(p2.t)==nrm(p4.t)&&p3.s-p2.e<1.2){p2.t=p4.t;p2.e=p4.e;out.splice(L-2,2)}}}
 return out}
function rebuildAndSave(){rebuild();saveSoon()}
function rebuild(){WORDS=dedupe(WORDS);const MAXC=OPT.cpl*OPT.lines-(OPT.lines>1?2:0),MAXD=1.3+1.35*OPT.lines+OPT.cpl/40,cues=[];let cur=null;
 const end=()=>{if(cur){cues.push(cur);cur=null}};
 for(const w of WORDS){if(cur){const gap=w.s-cur.e,len=wrapN((cur.text+" "+w.t).split(" "),OPT.cpl).length>OPT.lines?1e9:0,prev=cur.text.slice(-1);
   if(gap>.7||len>MAXC||w.e-cur.s>MAXD||(/[.?!…]/.test(prev)&&cur.n>1)||(/[,;:]/.test(prev)&&cur.text.length>MAXC*.55)){
    // no dejar al final de una frase palabras como «de», «la», «i»…: pasan a la siguiente
    const mv=[];while(cur.n>2&&mv.length<2&&gap<.35){const lw=cur.ws[cur.ws.length-1];if(/[.?!…,;:]$/.test(lw.t)||!FN.test(lw.t))break;cur.ws.pop();mv.unshift(lw);cur.n--}
    if(mv.length){cur.text=cur.ws.map(x=>x.t).join(" ");cur.e=cur.ws[cur.ws.length-1].e;end();cur={s:mv[0].s,e:mv[mv.length-1].e,text:mv.map(x=>x.t).join(" "),n:mv.length,ws:mv}}
    else end()}}
  if(!cur)cur={s:w.s,e:w.e,text:w.t,n:1,ws:[w]};else{cur.text+=" "+w.t;cur.e=w.e;cur.n++;cur.ws.push(w)}}
 end();
 for(let i=0;i<cues.length;i++){const c=cues[i],nx=cues[i+1];c.e=Math.max(c.e+.12,c.s+.6);if(nx&&c.e>nx.s-.02)c.e=Math.max(c.s+.2,nx.s-.02)}
 CUES=cues.map(c=>({s:c.s,e:c.e,text:c.text}));edited=false;drawList();demo()}
// partir en líneas de como mucho «cpl» caracteres, equilibradas (sin una línea larga y otra con una palabra)
function wrapN(words,w){const out=[];let cur="";for(const x of words){if(cur&&(cur+" "+x).length>w){out.push(cur);cur=x}else cur=cur?cur+" "+x:x}if(cur)out.push(cur);return out}
function lines(x){const w=x.split(/\s+/).filter(Boolean),c=OPT.cpl;if(x.length<=c)return[x];const n=wrapN(w,c).length;let lo=Math.ceil(x.length/n),best=wrapN(w,c);
 for(let k=lo;k<c;k++){const t=wrapN(w,k);if(t.length==n){best=t;break}}return best}
function fmt(t){let x=t.trim().replace(/\s+/g," ");if(OPT.noDot)x=x.replace(/[.]+$/,"").replace(/\s*[,;:]$/,"");if(OPT.upper)x=x.toLocaleUpperCase("ca");return lines(x).join("\n")}
function drawList(){$("sbCount").textContent=CUES.length+" "+L("frases","frases");
 $("sbList").innerHTML=CUES.map((c,i)=>`<div class="sb-row" data-i="${i}"><button type="button" class="sb-t" title="${L("Ir a este momento","Anar a aquest moment")}">${short(c.s)}</button><input type="text" value="${esc(c.text)}" aria-label="${L("Frase","Frase")} ${i+1}"><button type="button" class="sb-del" aria-label="${L("Quitar","Treure")}">×</button></div>`).join("")}
function show(){$("sbProg").classList.add("hide");$("sbGl").classList.add("hide");$("sbName").textContent=NAME;$("sbRes").classList.remove("hide");$("sbDrop").classList.add("hide");$("sbHist").classList.add("hide");const V=$("sbVid");
 const isV=FILE&&(/^video\//.test(FILE.type)||/\.(mp4|mov|m4v|webm)$/i.test(FILE.name));$("sbVidW").classList.toggle("aud",!!FILE&&!isV);$("sbVidW").classList.toggle("novid",!FILE);
 if(FILE){if(URLV)URL.revokeObjectURL(URLV);URLV=URL.createObjectURL(FILE);V.src=URLV}
 const tick=()=>{const t=FILE?V.currentTime:FAKE,c=CUES.find(c=>t>=c.s&&t<=c.e);$("sbCap").textContent=c?fmt(c.text):"";$("sbCap").classList.toggle("on",!!c);
  const i=c?CUES.indexOf(c):-1;document.querySelectorAll(".sb-row.now").forEach(r=>{if(+r.dataset.i!=i)r.classList.remove("now")});if(i>=0){const r=$("sbList").querySelector(`[data-i="${i}"]`);if(r&&!r.classList.contains("now")){r.classList.add("now");if(FILE&&!V.paused)r.scrollIntoView({block:"nearest"})}}
  raf=requestAnimationFrame(tick)};cancelAnimationFrame(raf);tick()}
function download(){if(!CUES.length)return;const srt=CUES.filter(c=>c.text.trim()).map((c,i)=>`${i+1}\n${ts(c.s)} --> ${ts(c.e)}\n${fmt(c.text)}\n`).join("\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([srt],{type:"application/x-subrip"}));a.download=(NAME||"subtitols")+".srt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 toast(L("Subtítulos descargados","Subtítols descarregats"))}

const SAY=["Bon dia, Tarragona.","qüestionar les coses.","El mercat obre\naquest dissabte.","Ens veiem a la Rambla."];let sayT=0;
function say(k=0){clearTimeout(sayT);const el=$("sbSay");if(!el||!el.isConnected)return;if(el.offsetParent===null||document.hidden){sayT=setTimeout(()=>say(k),1200);return}
 const ws=SAY[k%SAY.length].split(" ");if(matchMedia("(prefers-reduced-motion: reduce)").matches){el.textContent=ws.join(" ");sayT=setTimeout(()=>say(k+1),2600);return}
 el.innerHTML=ws.map(w=>`<span>${esc(w).replace("\n","<br>")} </span>`).join("");const sp=[...el.children];
 sp.forEach((x,j)=>setTimeout(()=>x.classList.add("in"),120+j*170));sayT=setTimeout(()=>{el.classList.add("out");setTimeout(()=>{el.classList.remove("out");say(k+1)},280)},120+ws.length*170+1700)}
window.onSubsTab=()=>{build();say();if(!$("sbDrop").classList.contains("hide"))loadHist()};
})();
