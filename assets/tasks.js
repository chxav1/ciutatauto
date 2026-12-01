// Tareas del equipo, tipo Excel: una columna por persona y otra de promos de la semana.
(()=>{
let TASKS=[],TV=null,showDone=false,first=true,edit=null;
const COLP="promos";
const pad=n=>String(n).padStart(2,"0");
const LOC=()=>document.documentElement.lang=="ca"?"ca-ES":"es-ES";
const dayKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dayKey(new Date());
const fmtDue=d=>{if(!d)return"";const t=today(),tm=dayKey(new Date(Date.now()+864e5));if(d==t)return tr("Hoy");if(d==tm)return tr("Mañana");
 return new Date(d+"T12:00").toLocaleDateString(LOC(),{weekday:"short",day:"numeric",month:"short"})};
function weekLabel(){const n=new Date(),a=new Date(n);a.setDate(n.getDate()-((n.getDay()+6)%7));const b=new Date(a);b.setDate(a.getDate()+6);
 const L=LOC();return tr("Semana del")+" "+a.toLocaleDateString(L,{day:"numeric",month:a.getMonth()==b.getMonth()?undefined:"short"})+" "+tr("al")+" "+b.toLocaleDateString(L,{day:"numeric",month:"short"})}
async function post(op){const r=await fetch("/api/tasks",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(op)});const j=await r.json().catch(()=>({error:"Sin conexión con el servidor"}));if(!r.ok)throw new Error(j.error||"Error");take(j);return j}
function take(j){if(!j||j.same)return;TV=j.v;TASKS=j.tasks||[];badge();if(document.body.classList.contains("notesmode")&&!busy())draw()}
async function pull(){if(document.hidden&&!first)return;first=false;try{const r=await fetch("/api/tasks?t="+Date.now()+(TV?"&v="+encodeURIComponent(TV):""),{cache:"no-store"});if(r.ok)take(await r.json())}catch{}}
const busy=()=>{const a=document.activeElement;return (!!a&&$("tkBoard").contains(a)&&a.matches("input,textarea")&&!!a.value)||!!edit};
setInterval(()=>{if(!document.hidden&&!window.RT_ON)pull()},20000);setInterval(()=>{if(!document.hidden)pull()},120000);
document.addEventListener("rt",e=>{const k=e.detail;if(k=="*"||k.startsWith("tasks"))pull()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pull()});setTimeout(pull,600);

function badge(){const n=TASKS.filter(t=>!t.done&&t.col==ME).length,b=$("ntBadge");b.textContent=n||"";b.classList.toggle("hide",!n)}
const cols=()=>{const mine=PROFILES.find(p=>p.id==ME);return[{id:COLP,name:tr("Promos"),sub:weekLabel(),color:"#E5007E",promo:1},...(mine?[mine]:[]),...PROFILES.filter(p=>p.id!=ME)].map(p=>p.promo?p:{id:p.id,name:p.name,color:p.color,me:p.id==ME})};
const CHK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function card(t){const od=t.due&&!t.done&&t.due<today(),p=profOf(t.by);
 return `<div class="tk-card${t.done?" done":""}" draggable="true" data-id="${t.id}"><button type="button" class="tk-chk" aria-label="${tr(t.done?"Marcar como pendiente":"Marcar como hecha")}">${CHK}</button>
 <div class="tk-body"><div class="tk-txt">${esc(t.text).replace(/\n/g,"<br>")}</div>${t.due||(p&&t.by!=t.col)?`<div class="tk-meta">${t.due?`<span class="tk-due${od?" late":t.due==today()?" now":""}">${esc(fmtDue(t.due))}</span>`:""}${p&&t.by!=t.col?`<span class="tk-by">${tr("de")} ${esc(p.name)}</span>`:""}</div>`:""}</div></div>`}
function draw(){const q=($("tkQ").value||"").trim().toLowerCase(),C=cols();$("tkWeek").textContent="";
 $("tkBoard").innerHTML=C.map(c=>{const all=TASKS.filter(t=>t.col==c.id&&(!q||t.text.toLowerCase().includes(q))).sort((a,b)=>(a.ord||0)-(b.ord||0));
  const open=all.filter(t=>!t.done),done=all.filter(t=>t.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  return `<section class="tk-col${c.me?" mine":""}${c.promo?" promo":""}" data-col="${esc(c.id)}" style="--c:${c.color}">
  <header>${c.promo?`<span class="tk-ico">★</span>`:`<span class="av" style="--c:${c.color}">${esc(ini(c.name))}</span>`}<div><h3>${esc(c.name)}${c.me?` <em>${tr("tú")}</em>`:""}</h3>${c.sub?`<small>${esc(c.sub)}</small>`:""}</div><b>${open.length||""}</b></header>
  <div class="tk-list">${open.map(card).join("")||`<p class="tk-empty">${tr(c.promo?"Ninguna promo apuntada esta semana.":"Nada pendiente.")}</p>`}</div>
  ${done.length?`<div class="tk-donebar"><button type="button" class="lnk tk-dt">${showDone?tr("Ocultar hechas"):tr("Ver hechas")} (${done.length})</button>${showDone?`<button type="button" class="lnk tk-clr">${tr("Borrar hechas")}</button>`:""}</div>${showDone?`<div class="tk-list tk-done">${done.map(card).join("")}</div>`:""}`:""}
  <form class="tk-add" autocomplete="off"><input type="text" maxlength="600" placeholder="${tr(c.promo?"Añadir promo…":"Añadir tarea…")}" aria-label="${tr("Añadir tarea")} · ${esc(c.name)}"><button type="submit" aria-label="${tr("Añadir")}">+</button></form></section>`}).join("")}
window.onNotesTab=()=>{draw();pull();if(matchMedia("(max-width:700px)").matches){const m=$("tkBoard").querySelector(".tk-col.mine");if(m)$("tkBoard").scrollLeft=m.offsetLeft-12}};

// añadir
$("tkBoard").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,inp=f.querySelector("input"),text=inp.value.trim(),col=f.closest(".tk-col").dataset.col;if(!text)return;
 inp.value="";inp.disabled=true;try{await post({type:"add",col,text,by:ME||""});draw();const ni=$("tkBoard").querySelector(`.tk-col[data-col="${CSS.escape(col)}"] .tk-add input`);if(ni)ni.focus()}catch(err){inp.value=text;toast(err.message)}finally{inp.disabled=false}});
// marcar hecha / ver hechas / borrar hechas / editar
$("tkBoard").addEventListener("click",async e=>{const ck=e.target.closest(".tk-chk"),c=e.target.closest(".tk-card");
 if(e.target.closest(".tk-dt")){showDone=!showDone;draw();return}
 if(e.target.closest(".tk-clr")){const col=e.target.closest(".tk-col").dataset.col;if(!await askConfirm(tr("¿Borrar las tareas hechas?"),tr("Se borran de esta columna para siempre."),tr("Borrar")))return;try{await post({type:"clearDone",col});draw()}catch(err){toast(err.message)}return}
 if(ck&&c){const t=TASKS.find(x=>x.id==c.dataset.id);if(!t)return;t.done=!t.done;c.classList.add("flip");setTimeout(draw,t.done?260:0);badge();
  try{await post({type:"update",id:t.id,patch:{done:t.done}});draw()}catch(err){t.done=!t.done;draw();toast(err.message)}return}
 if(c&&!e.target.closest("a"))openEdit(c.dataset.id)});
$("tkQ").addEventListener("input",draw);

// editor (sirve también en el móvil para mover de columna)
function openEdit(id){const t=TASKS.find(x=>x.id==id);if(!t)return;edit=id;const m=$("tkEdit");
 $("tkeText").value=t.text;$("tkeDue").value=t.due||"";$("tkeCol").innerHTML=cols().map(c=>`<option value="${esc(c.id)}"${c.id==t.col?" selected":""}>${esc(c.name)}</option>`).join("");
 const p=profOf(t.by);$("tkeInfo").textContent=(p?tr("Añadida por")+" "+p.name+" · ":"")+new Date(t.at).toLocaleDateString(LOC(),{day:"numeric",month:"short"});
 m.classList.remove("hide");setTimeout(()=>{$("tkeText").focus();$("tkeText").setSelectionRange(9e9,9e9)},30)}
const closeEdit=()=>{edit=null;$("tkEdit").classList.add("hide");draw()};
$("tkeCancel").onclick=closeEdit;$("tkEdit").addEventListener("click",e=>{if(e.target.id=="tkEdit")closeEdit()});
$("tkeDel").onclick=async()=>{const id=edit;closeEdit();try{await post({type:"delete",id});draw();toast(tr("Tarea borrada"))}catch(err){toast(err.message)}};
$("tkeQuick").onclick=e=>{const b=e.target.closest("button");if(!b)return;const v=b.dataset.v;$("tkeDue").value=v=="none"?"":dayKey(new Date(Date.now()+864e5*+v))};
$("tkeForm").onsubmit=async e=>{e.preventDefault();const id=edit,t=TASKS.find(x=>x.id==id);if(!t)return closeEdit();
 const patch={text:$("tkeText").value,due:$("tkeDue").value,col:$("tkeCol").value};if(patch.col!=t.col)patch.ord=Date.now();
 try{await post({type:"update",id,patch});closeEdit()}catch(err){toast(err.message)}};
$("tkeText").addEventListener("keydown",e=>{if(e.key=="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("tkeForm").requestSubmit()}});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&edit)closeEdit()});

// arrastrar tarjetas entre columnas y para ordenar (ordenador)
let drag=null;
$("tkBoard").addEventListener("dragstart",e=>{const c=e.target.closest(".tk-card");if(!c)return;drag=c.dataset.id;c.classList.add("dragging");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",drag)}catch{}});
$("tkBoard").addEventListener("dragend",()=>{drag=null;document.querySelectorAll(".tk-card.dragging,.tk-col.over").forEach(x=>x.classList.remove("dragging","over"));document.querySelectorAll(".tk-ph").forEach(x=>x.remove())});
$("tkBoard").addEventListener("dragover",e=>{if(!drag)return;const col=e.target.closest(".tk-col");if(!col)return;e.preventDefault();
 document.querySelectorAll(".tk-col.over").forEach(x=>x!=col&&x.classList.remove("over"));col.classList.add("over");
 const list=col.querySelector(".tk-list"),after=[...list.querySelectorAll(".tk-card:not(.dragging)")].find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2});
 let ph=document.querySelector(".tk-ph");if(!ph){ph=document.createElement("div");ph.className="tk-ph"}if(after)list.insertBefore(ph,after);else list.appendChild(ph)});
$("tkBoard").addEventListener("drop",async e=>{if(!drag)return;e.preventDefault();const col=e.target.closest(".tk-col"),ph=document.querySelector(".tk-ph");if(!col||!ph)return;
 const prev=ph.previousElementSibling?.closest?.(".tk-card"),next=ph.nextElementSibling?.closest?.(".tk-card"),o=id=>TASKS.find(x=>x.id==id)?.ord||0;
 const ord=prev&&next?(o(prev.dataset.id)+o(next.dataset.id))/2:prev?o(prev.dataset.id)+1000:next?o(next.dataset.id)-1000:Date.now();
 const id=drag,t=TASKS.find(x=>x.id==id);if(!t)return;const patch={col:col.dataset.col,ord};Object.assign(t,patch);drag=null;draw();
 try{await post({type:"update",id,patch});draw()}catch(err){toast(err.message);pull()}});
})();
