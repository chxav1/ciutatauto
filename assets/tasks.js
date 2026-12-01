// Tareas del equipo, tipo Excel: una columna por persona y otra de promos de la semana.
// Una tarea puede ser de varias personas: sale en la columna de cada una y cada una marca su parte.
(()=>{
let TASKS=[],TV=null,showDone=false,first=true,edit=null,sel=[];
const COLP="promos";
const pad=n=>String(n).padStart(2,"0");
const LOC=()=>document.documentElement.lang=="ca"?"ca-ES":"es-ES";
const dayKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dayKey(new Date());
const fmtDue=d=>{if(!d)return"";const t=today(),tm=dayKey(new Date(Date.now()+864e5));if(d==t)return tr("Hoy");if(d==tm)return tr("Mañana");
 return new Date(d+"T12:00").toLocaleDateString(LOC(),{weekday:"short",day:"numeric",month:"short"})};
function weekLabel(){const n=new Date(),a=new Date(n);a.setDate(n.getDate()-((n.getDay()+6)%7));const b=new Date(a);b.setDate(a.getDate()+6);
 const L=LOC();return tr("Semana del")+" "+a.toLocaleDateString(L,{day:"numeric",month:a.getMonth()==b.getMonth()?undefined:"short"})+" "+tr("al")+" "+b.toLocaleDateString(L,{day:"numeric",month:"short"})}
const norm=t=>{if(!Array.isArray(t.cols))t.cols=t.col?[t.col]:[];if(!t.doneBy)t.doneBy={};return t};
async function post(op){const r=await fetch("/api/tasks",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(op)});const j=await r.json().catch(()=>({error:"Sin conexión con el servidor"}));if(!r.ok)throw new Error(j.error||"Error");take(j);return j}
function take(j){if(!j||j.same)return;TV=j.v;TASKS=(j.tasks||[]).map(norm);badge();if(document.body.classList.contains("notesmode")&&!busy())draw()}
async function pull(){if(document.hidden&&!first)return;first=false;try{const r=await fetch("/api/tasks?t="+Date.now()+(TV?"&v="+encodeURIComponent(TV):""),{cache:"no-store"});if(r.ok)take(await r.json())}catch{}}
const busy=()=>{const a=document.activeElement;return (!!a&&$("tkBoard").contains(a)&&a.matches("input,textarea")&&!!a.value)||!!edit};
setInterval(()=>{if(!document.hidden&&!window.RT_ON)pull()},20000);setInterval(()=>{if(!document.hidden)pull()},120000);
document.addEventListener("rt",e=>{const k=e.detail;if(k=="*"||k.startsWith("tasks"))pull()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pull()});setTimeout(pull,600);

const isDone=(t,c)=>!!t.doneBy[c];
function badge(){const n=TASKS.filter(t=>t.cols.includes(ME)&&!isDone(t,ME)).length,b=$("ntBadge");b.textContent=n||"";b.classList.toggle("hide",!n)}
const cols=()=>{const mine=PROFILES.find(p=>p.id==ME);return[{id:COLP,name:tr("Promos"),sub:weekLabel(),color:"#E5007E",promo:1},...(mine?[mine]:[]),...PROFILES.filter(p=>p.id!=ME)].map(p=>p.promo?p:{id:p.id,name:p.name,color:p.color,me:p.id==ME})};
const colOf=id=>cols().find(c=>c.id==id);
const CHK='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const mini=c=>c.promo?`<span class="av tk-pav" title="${esc(c.name)}">★</span>`:`<span class="av" style="--c:${c.color}" title="${esc(c.name)}">${esc(ini(c.name))}</span>`;
function card(t,col){const d=isDone(t,col),od=t.due&&!d&&t.due<today(),p=profOf(t.by),others=t.cols.filter(x=>x!=col).map(colOf).filter(Boolean);
 const meta=[t.due?`<span class="tk-due${od?" late":t.due==today()?" now":""}">${esc(fmtDue(t.due))}</span>`:"",
  others.length?`<span class="tk-also" title="${esc(tr("También")+": "+others.map(c=>c.name).join(", "))}"><span class="avs">${others.map(mini).join("")}</span>${others.length==1?esc(tr("con")+" "+others[0].name):esc(tr("con")+" "+others.length+" "+tr("más"))}</span>`:"",
  p&&!t.cols.includes(t.by)?`<span class="tk-by">${tr("de")} ${esc(p.name)}</span>`:""].filter(Boolean).join("");
 return `<div class="tk-card${d?" done":""}" draggable="true" data-id="${t.id}"><button type="button" class="tk-chk" aria-label="${tr(d?"Marcar como pendiente":"Marcar como hecha")}">${CHK}</button>
 <div class="tk-body"><div class="tk-txt">${esc(t.text).replace(/\n/g,"<br>")}</div>${meta?`<div class="tk-meta">${meta}</div>`:""}</div></div>`}
function draw(){const q=($("tkQ").value||"").trim().toLowerCase(),C=cols();
 $("tkBoard").innerHTML=C.map(c=>{const all=TASKS.filter(t=>t.cols.includes(c.id)&&(!q||t.text.toLowerCase().includes(q))).sort((a,b)=>(a.ord||0)-(b.ord||0));
  const open=all.filter(t=>!isDone(t,c.id)),done=all.filter(t=>isDone(t,c.id)).sort((a,b)=>(b.doneBy[c.id]||0)-(a.doneBy[c.id]||0));
  return `<section class="tk-col${c.me?" mine":""}${c.promo?" promo":""}" data-col="${esc(c.id)}" style="--c:${c.color}">
  <header>${c.promo?`<span class="tk-ico">★</span>`:`<span class="av" style="--c:${c.color}">${esc(ini(c.name))}</span>`}<div><h3>${esc(c.name)}${c.me?` <em>${tr("tú")}</em>`:""}</h3>${c.sub?`<small>${esc(c.sub)}</small>`:""}</div><b>${open.length||""}</b></header>
  <div class="tk-list">${open.map(t=>card(t,c.id)).join("")||`<p class="tk-empty">${tr(c.promo?"Ninguna promo apuntada esta semana.":"Nada pendiente.")}</p>`}</div>
  ${done.length?`<div class="tk-donebar"><button type="button" class="lnk tk-dt">${showDone?tr("Ocultar hechas"):tr("Ver hechas")} (${done.length})</button>${showDone?`<button type="button" class="lnk tk-clr">${tr("Borrar hechas")}</button>`:""}</div>${showDone?`<div class="tk-list tk-done">${done.map(t=>card(t,c.id)).join("")}</div>`:""}`:""}
  <form class="tk-add" autocomplete="off"><input type="text" maxlength="600" placeholder="${tr(c.promo?"Añadir promo…":"Añadir tarea…")}" aria-label="${tr("Añadir tarea")} · ${esc(c.name)}"><button type="submit" aria-label="${tr("Añadir")}">+</button></form></section>`}).join("")}
window.onNotesTab=()=>{draw();pull();if(matchMedia("(max-width:700px)").matches){const m=$("tkBoard").querySelector(".tk-col.mine");if(m)$("tkBoard").scrollLeft=m.offsetLeft-12}};

// añadir rápido en una columna
$("tkBoard").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,inp=f.querySelector("input"),text=inp.value.trim(),col=f.closest(".tk-col").dataset.col;if(!text)return;
 inp.value="";inp.disabled=true;try{await post({type:"add",cols:[col],text,by:ME||""});draw();const ni=$("tkBoard").querySelector(`.tk-col[data-col="${CSS.escape(col)}"] .tk-add input`);if(ni)ni.focus()}catch(err){inp.value=text;toast(err.message)}finally{inp.disabled=false}});
// marcar hecha (cada persona su parte) / ver hechas / borrar hechas / editar
$("tkBoard").addEventListener("click",async e=>{const ck=e.target.closest(".tk-chk"),c=e.target.closest(".tk-card");
 if(e.target.closest(".tk-dt")){showDone=!showDone;draw();return}
 if(e.target.closest(".tk-clr")){const col=e.target.closest(".tk-col").dataset.col;if(!await askConfirm(tr("¿Borrar las tareas hechas?"),tr("Se quitan de esta columna para siempre."),tr("Borrar")))return;try{await post({type:"clearDone",col});draw()}catch(err){toast(err.message)}return}
 if(ck&&c){const col=c.closest(".tk-col").dataset.col,t=TASKS.find(x=>x.id==c.dataset.id);if(!t)return;const on=!isDone(t,col);
  if(on)t.doneBy[col]=Date.now();else delete t.doneBy[col];c.classList.add("flip");setTimeout(draw,on?260:0);badge();
  try{await post({type:"toggle",id:t.id,col,done:on});draw()}catch(err){if(on)delete t.doneBy[col];else t.doneBy[col]=1;draw();toast(err.message)}return}
 if(c&&!e.target.closest("a"))openEdit(c.dataset.id)});
$("tkQ").addEventListener("input",draw);
$("tkNew").onclick=()=>openEdit(null);

// editor: crear o editar, con varias personas a la vez
function chips(){$("tkeWho").innerHTML=cols().map(c=>`<button type="button" class="tk-chip${sel.includes(c.id)?" on":""}" data-v="${esc(c.id)}" style="--c:${c.color}" aria-pressed="${sel.includes(c.id)}">${mini(c)}<span>${esc(c.name)}</span></button>`).join("")}
$("tkeWho").onclick=e=>{const b=e.target.closest(".tk-chip");if(!b)return;const v=b.dataset.v;sel=sel.includes(v)?sel.filter(x=>x!=v):[...sel,v];chips()};
$("tkeAll").onclick=()=>{const ppl=cols().filter(c=>!c.promo).map(c=>c.id);sel=ppl.every(x=>sel.includes(x))?sel.filter(x=>!ppl.includes(x)):[...new Set([...sel,...ppl])];chips()};
function openEdit(id,preset){const t=id?TASKS.find(x=>x.id==id):null;if(id&&!t)return;edit=id||"new";
 $("tkeT").textContent=tr(t?"Editar tarea":"Nueva tarea");$("tkeSave").textContent=tr(t?"Guardar":"Añadir tarea");$("tkeDel").classList.toggle("hide",!t);
 $("tkeText").value=t?t.text:"";$("tkeDue").value=t?t.due||"":"";sel=t?[...t.cols]:(preset||(ME?[ME]:[]));chips();
 const p=t&&profOf(t.by);$("tkeInfo").textContent=t?(p?tr("Añadida por")+" "+p.name+" · ":"")+new Date(t.at).toLocaleDateString(LOC(),{day:"numeric",month:"short"}):tr("Puedes elegir varias personas: les saldrá a todas y cada una marca su parte.");
 $("tkEdit").classList.remove("hide");setTimeout(()=>{$("tkeText").focus();$("tkeText").setSelectionRange(9e9,9e9)},30)}
const closeEdit=()=>{edit=null;$("tkEdit").classList.add("hide");draw()};
$("tkeCancel").onclick=closeEdit;$("tkEdit").addEventListener("click",e=>{if(e.target.id=="tkEdit")closeEdit()});
$("tkeDel").onclick=async()=>{const id=edit;closeEdit();try{await post({type:"delete",id});draw();toast(tr("Tarea borrada"))}catch(err){toast(err.message)}};
$("tkeQuick").onclick=e=>{const b=e.target.closest("button");if(!b)return;const v=b.dataset.v;$("tkeDue").value=v=="none"?"":dayKey(new Date(Date.now()+864e5*+v))};
$("tkeForm").onsubmit=async e=>{e.preventDefault();if(!sel.length){toast(tr("Elige al menos una persona"));return}
 const id=edit,text=$("tkeText").value.trim();if(!text){$("tkeText").focus();return}
 try{if(id=="new")await post({type:"add",cols:sel,text,due:$("tkeDue").value,by:ME||""});
  else{if(!TASKS.find(x=>x.id==id))return closeEdit();await post({type:"update",id,patch:{text,due:$("tkeDue").value,cols:sel}})}
  const n=sel.length;closeEdit();if(id=="new")toast(n>1?tr("Tarea añadida a")+" "+n+" "+tr("columnas"):tr("Tarea añadida"))}catch(err){toast(err.message)}};
$("tkeText").addEventListener("keydown",e=>{if(e.key=="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("tkeForm").requestSubmit()}});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&edit)closeEdit()});

// arrastrar tarjetas entre columnas y para ordenar (ordenador)
let drag=null,from=null;
$("tkBoard").addEventListener("dragstart",e=>{const c=e.target.closest(".tk-card");if(!c)return;drag=c.dataset.id;from=c.closest(".tk-col").dataset.col;c.classList.add("dragging");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",drag)}catch{}});
$("tkBoard").addEventListener("dragend",()=>{drag=null;document.querySelectorAll(".tk-card.dragging,.tk-col.over").forEach(x=>x.classList.remove("dragging","over"));document.querySelectorAll(".tk-ph").forEach(x=>x.remove())});
$("tkBoard").addEventListener("dragover",e=>{if(!drag)return;const col=e.target.closest(".tk-col");if(!col)return;e.preventDefault();
 document.querySelectorAll(".tk-col.over").forEach(x=>x!=col&&x.classList.remove("over"));col.classList.add("over");
 const list=col.querySelector(".tk-list"),after=[...list.querySelectorAll(".tk-card:not(.dragging)")].find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2});
 let ph=document.querySelector(".tk-ph");if(!ph){ph=document.createElement("div");ph.className="tk-ph"}if(after)list.insertBefore(ph,after);else list.appendChild(ph)});
$("tkBoard").addEventListener("drop",async e=>{if(!drag)return;e.preventDefault();const col=e.target.closest(".tk-col"),ph=document.querySelector(".tk-ph");if(!col||!ph)return;
 const prev=ph.previousElementSibling?.closest?.(".tk-card"),next=ph.nextElementSibling?.closest?.(".tk-card"),o=id=>TASKS.find(x=>x.id==id)?.ord||0;
 const ord=prev&&next?(o(prev.dataset.id)+o(next.dataset.id))/2:prev?o(prev.dataset.id)+1000:next?o(next.dataset.id)-1000:Date.now();
 const id=drag,to=col.dataset.col,f=from,t=TASKS.find(x=>x.id==id);if(!t)return;drag=null;
 if(f!=to){t.cols=t.cols.filter(x=>x!=f);if(!t.cols.includes(to))t.cols.push(to);if(t.doneBy[f]){t.doneBy[to]=t.doneBy[f];delete t.doneBy[f]}}t.ord=ord;draw();
 try{await post({type:"move",id,from:f,to,ord});draw()}catch(err){toast(err.message);pull()}});
window.Tasks={openEdit};
})();
