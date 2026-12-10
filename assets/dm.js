// Panel privado de mensajes en tiempo real. Se abre escribiendo "msgmsg" en cualquier sitio, solo con el perfil autorizado.
// Para todos los demás solo corre en segundo plano: publica su presencia y muestra el aviso si el mensaje es para ellos.
(()=>{
const L=(es,ca)=>typeof LANG!="undefined"&&LANG=="ca"?ca:es;
const SENDERS=["xavi"]; // quién puede abrir el panel para enviar (por nombre de perfil)
const meId=()=>typeof ME!="undefined"?ME:null;
const meName=()=>{const p=typeof me=="function"&&me();return p?p.name:""};
const canSend=()=>SENDERS.includes((meName()||"").trim().toLowerCase());
const api=async op=>{const r=await fetch("/api/rt",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(op)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Error");return j};

// ---------- presencia (¿quién está y está mirando la pantalla?) ----------
let CH=null,PRES={},focusT=null; // PRES: id -> {online, focused}
const focused=()=>document.visibilityState==="visible"&&document.hasFocus();
async function presence(){try{
 const c=await (await fetch("/api/rt",{cache:"no-store"})).json();if(!c.url||!c.key)return;
 if(!window.supabase)await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="assets/vendor/supabase.js";s.onload=ok;s.onerror=ko;document.head.append(s)});
 const sb=supabase.createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false}});
 const name=(c.topic||"ciutat")+"-dm";
 CH=sb.channel(name,{config:{presence:{key:(meId()||"anon")+"-"+Math.random().toString(36).slice(2,7)}}});
 const sync=()=>{const st=CH.presenceState(),next={};for(const k in st)for(const m of st[k]){if(!m.id)continue;const cur=next[m.id]||{online:false,focused:false};next[m.id]={online:true,focused:cur.focused||!!m.focused}}PRES=next;paintPresence()};
 CH.on("presence",{event:"sync"},sync).on("presence",{event:"join"},sync).on("presence",{event:"leave"},sync);
 CH.subscribe(async st=>{if(st==="SUBSCRIBED")await track()});
 ["visibilitychange","focus","blur"].forEach(ev=>addEventListener(ev,()=>{clearTimeout(focusT);focusT=setTimeout(track,120)}));
}catch{}}
async function track(){if(!CH)return;try{await CH.track({id:meId(),name:meName(),focused:focused(),at:Date.now()})}catch{}}

// ---------- recibir: aviso en pantalla para el destinatario ----------
let ITEMS=[],shown=new Set(),popId=null;
async function load(){const id=meId();if(!id)return;try{const j=await (await fetch("/api/rt?dm="+encodeURIComponent(id),{cache:"no-store"})).json();ITEMS=j.items||[]}catch{return}
 if(canSend()&&!$("dmPanel").classList.contains("hide"))renderLog();
 const pend=ITEMS.filter(m=>m.to==id&&m.status!="done"&&m.status!="replied");
 if(!popId&&pend.length){const m=pend.find(x=>!shown.has(x.id))||pend[0];openPop(m)}}
function openPop(m){popId=m.id;shown.add(m.id);const from=profOf(m.from);
 $("dmFromAv").textContent=ini(from&&from.name);$("dmFromAv").style.setProperty("--c",from?from.color:"#9a9da5");
 $("dmFrom").textContent=(from?from.name:"?");$("dmText").textContent=m.text;$("dmReply").value="";
 $("dmPop").classList.remove("hide");setTimeout(()=>$("dmPop").classList.add("in"),10);
 if(m.status=="sent")api({type:"seen",id:m.id,by:meId()}).catch(()=>{});}
function closePop(){$("dmPop").classList.remove("in");setTimeout(()=>$("dmPop").classList.add("hide"),180);popId=null;setTimeout(load,300)}

// ---------- enviar: panel privado (solo remitente autorizado) ----------
let TO=null;
function renderPresence(sel){const others=PROFILES.filter(p=>p.id!=meId());
 if(!TO||!others.some(p=>p.id==TO)){const emma=others.find(p=>/emma/i.test(p.name));TO=emma?emma.id:(others[0]&&others[0].id)}
 $("dmTo").innerHTML=others.map(p=>`<option value="${p.id}"${p.id==TO?" selected":""}>${esc(p.name)}</option>`).join("");}
function paintPresence(){const el=$("dmWho");if(!el)return;
 el.innerHTML=PROFILES.filter(p=>p.id!=meId()).map(p=>{const s=PRES[p.id]||{},k=s.focused?"on":s.online?"away":"off";
  return `<span class="dm-chip ${k}" title="${k=="on"?L("mirando ahora","mirant ara"):k=="away"?L("abierto, en otra pestaña","obert, en una altra pestanya"):L("desconectado","desconnectat")}"><i></i>${esc(p.name)}</span>`}).join("");}
function renderLog(){const mine=ITEMS.filter(m=>m.from==meId()).slice(-6).reverse();
 const lbl=m=>m.status=="replied"?L("respondió","ha respost"):m.status=="done"?L("visto ✓","vist ✓"):m.status=="seen"?L("leído","llegit"):L("enviado","enviat");
 $("dmLog").innerHTML=mine.length?mine.map(m=>{const t=profOf(m.to);return `<div class="dm-li"><div class="dm-lh"><b>${esc(t?t.name:"?")}</b><span class="dm-st ${m.status}">${lbl(m)}</span></div><div class="dm-lt">${esc(m.text)}</div>${m.reply?`<div class="dm-rp">↳ ${esc(m.reply)}</div>`:""}</div>`}).join(""):`<p class="dm-empty">${L("Aún no has enviado nada.","Encara no has enviat res.")}</p>`;}
function openPanel(){if(!canSend())return;OWNER=meId();$("dmPanel").classList.remove("hide");renderPresence();paintPresence();renderLog();load();setTimeout(()=>$("dmMsg").focus(),50)}
let OWNER=null;function closePanel(){$("dmPanel").classList.add("hide");OWNER=null}

// ---------- montar la interfaz (inyectada, nada visible en el HTML) ----------
function build(){
 const pop=document.createElement("div");pop.id="dmPop";pop.className="dm-pop hide";
 pop.innerHTML=`<div class="dm-card"><div class="dm-ph"><span class="av" id="dmFromAv"></span><div><small>${L("Mensaje de","Missatge de")}</small><b id="dmFrom"></b></div></div>
  <p class="dm-msg" id="dmText"></p><textarea id="dmReply" rows="2" placeholder="${L("Responder…","Respondre…")}"></textarea>
  <div class="dm-pa"><button type="button" class="btn line" id="dmOk">${L("De acuerdo","D'acord")}</button><button type="button" class="btn pri" id="dmSend2">${L("Responder","Respondre")}</button></div></div>`;
 document.body.appendChild(pop);
 const pan=document.createElement("div");pan.id="dmPanel";pan.className="dm-panel hide";
 pan.innerHTML=`<div class="dm-top"><b>${L("Mensajes","Missatges")}</b><button type="button" class="dm-x" id="dmClose" aria-label="${L("Cerrar","Tancar")}">×</button></div>
  <div class="dm-who" id="dmWho"></div>
  <label class="dm-f"><span>${L("Para","Per a")}</span><select id="dmTo"></select></label>
  <textarea id="dmMsg" rows="3" placeholder="${L("Escribe un mensaje…","Escriu un missatge…")}"></textarea>
  <button type="button" class="btn pri dm-go" id="dmGo">${L("Enviar","Enviar")}</button>
  <div class="dm-log" id="dmLog"></div>`;
 document.body.appendChild(pan);
 const reply=async()=>{const t=$("dmReply").value.trim();try{if(t)await api({type:"reply",id:popId,by:meId(),text:t});else await api({type:"ack",id:popId,by:meId()})}catch{}closePop()};
 $("dmSend2").onclick=reply;$("dmOk").onclick=async()=>{try{await api({type:"ack",id:popId,by:meId()})}catch{}closePop()};
 $("dmReply").addEventListener("keydown",e=>{if(e.key=="Enter"&&(e.metaKey||e.ctrlKey))reply()});
 $("dmClose").onclick=closePanel;$("dmTo").onchange=e=>{TO=e.target.value;renderLog()};
 const send=async()=>{const t=$("dmMsg").value.trim();if(!t||!TO)return;$("dmGo").disabled=true;
  try{await api({type:"send",from:meId(),to:TO,text:t});$("dmMsg").value="";toast(L("Enviado","Enviat"));setTimeout(load,200)}catch(e){toast(L("No se pudo enviar","No s'ha pogut enviar"))}$("dmGo").disabled=false};
 $("dmGo").onclick=send;$("dmMsg").addEventListener("keydown",e=>{if(e.key=="Enter"&&(e.metaKey||e.ctrlKey))send()});
}

function init(){build();presence();load();
 // escribir "msgmsg" en cualquier sitio abre el panel (solo con el perfil autorizado)
 let buf="";const SEQ="msgmsg";
 addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey||!e.key||e.key.length!==1){return}
  buf=(buf+e.key.toLowerCase()).slice(-SEQ.length);if(buf!==SEQ)return;buf="";
  if(!canSend())return;
  const t=e.target;if(t&&(t.tagName=="INPUT"||t.tagName=="TEXTAREA")&&t.id!="dmMsg"&&t.id!="dmReply"){e.preventDefault();setTimeout(()=>{const v=t.value||"";if(v.toLowerCase().endsWith("msgms"))t.value=v.slice(0,-5)},0)}
  else if(t&&(t.id=="dmMsg"))return;
  openPanel()},true);
 // móvil (y también ordenador): tocar el logo 5 veces seguidas abre el panel (solo con el perfil autorizado)
 let taps=[];document.addEventListener("click",e=>{if(!e.target.closest(".top .brand"))return;const n=Date.now();taps=taps.filter(t=>n-t<1800);taps.push(n);
  if(taps.length>=5){taps=[];if(canSend())openPanel()}},true);
 // si cambias de perfil o sales del perfil autorizado, el panel se cierra y deja de funcionar
 let lastMe=meId();setInterval(()=>{if(OWNER&&(meId()!==OWNER||!canSend()))closePanel();
  if(meId()!==lastMe){lastMe=meId();track();load()}},500);
 // versión nueva publicada: se recarga sola cuando la pestaña lleva 1 min en segundo plano y no hay nada a medias
 let VER0=null,hidAt=0;
 const busy=()=>["#sbProg:not(.hide)","#res:not(.hide)","#dmPop:not(.hide)"].some(s=>document.querySelector(s))||document.body.classList.contains("touring");
 const chk=async()=>{try{const c=await (await fetch("/api/rt?t="+Date.now(),{cache:"no-store"})).json();if(!c.ver)return;if(!VER0){VER0=c.ver;return}
  if(c.ver!==VER0&&document.hidden&&Date.now()-hidAt>6e4&&!busy())location.reload()}catch{}};
 document.addEventListener("visibilitychange",()=>{if(document.hidden)hidAt=Date.now()});
 chk();setInterval(chk,9e4);
 document.addEventListener("rt",e=>{const k=e.detail;if(k=="*"||/(^|\/)dm(\.json)?$/.test(k))load()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});
 setInterval(()=>{if(!document.hidden)load()},10000);
}
if(document.readyState!="loading")init();else addEventListener("DOMContentLoaded",init);
})();
