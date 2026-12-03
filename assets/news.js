/* «Novedades»: guía corta de lo nuevo. Sale una vez a cada perfil al entrar, y se puede volver a ver desde el botón «?». */
(()=>{
const VER="2026-12c";   // última versión; cada novedad lleva la suya (v) y a cada uno solo se le enseñan las que no ha visto
const L=(es,ca)=>typeof LANG!="undefined"&&LANG=="ca"?ca:es;
const q=s=>document.querySelector(s),vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!="hidden";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const el=h=>{const d=document.createElement("div");d.innerHTML=h.trim();return d.firstChild};
const tab=t=>{const b=q(`#tabs [data-tab="${t}"]`);if(b&&!b.classList.contains("on"))b.click()};
async function openArticle(){tab("studio");const res=q("#res");if(res&&!res.classList.contains("hide"))return;const it=q("#feed .it:not(.fhide)");if(!it)return;it.click();
 for(let i=0;i<30&&res.classList.contains("hide");i++)await sleep(100);await sleep(300)}

const ITEMS0=[
 {ic:"img",t:".insp #small",up:".tg",pre:openArticle,h:["Foto pequeña","Foto petita"],p:["La foto arriba y un color de fondo debajo. El color sale solo, pero lo puedes cambiar.","La foto a dalt i un color de fons a sota. El color surt sol, però el pots canviar."]},
 {ic:"type",t:"#tsz",up:".fld",pre:openArticle,h:["Tamaño del titular","Mida del titular"],p:["Si un titular queda pequeño, súbelo con esta barra.","Si un titular queda petit, apuja'l amb aquesta barra."]},
 {ic:"pin",t:"#copy",pre:openArticle,h:["Ubicación en el copy","Ubicació al copy"],p:["Ahora el copy lleva el 📍 delante de los hashtags.","Ara el copy porta el 📍 davant dels hashtags."]},
 {ic:"archive",t:"#fPend",pre:async()=>tab("studio"),h:["Descartadas","Descartats"],p:["Con la ✕ de cada noticia la mandas a «Descartadas». Todo el equipo lo ve.","Amb la ✕ de cada notícia l'envies a «Descartats». Tot l'equip ho veu."]},
 {ic:"badge",t:"#acc",up:".fld",pre:openArticle,h:["Logos","Logos"],p:["Amposta ya tiene su logo, y los pueblos del Baix Camp salen con el de Reus.","Amposta ja té el seu logo, i els pobles del Baix Camp surten amb el de Reus."]},
 {ic:"table",t:"#lgReg",pre:async()=>{tab("log");await sleep(350)},h:["Dos registros","Dos registres"],p:["Noticias por un lado y TikTok y Twitter por otro. Hay formatos nuevos (Reel, Carrusel…) y puedes poner varias personas en cada fila.","Notícies per una banda i TikTok i Twitter per l'altra. Hi ha formats nous (Reel, Carrusel…) i pots posar diverses persones a cada fila."]},
 {ic:"check",t:"#tkBoard",pre:async()=>{tab("notes");await sleep(400)},h:["Tareas","Tasques"],p:["Notas ahora es Tareas: una columna para cada persona y otra para las promos de la semana.","Notes ara és Tasques: una columna per a cada persona i una altra per a les promos de la setmana."]},
 {ic:"cc",v:"2026-12c",t:"#subsv .sb-hero",pre:async()=>{tab("subs");await sleep(350)},h:["¡Se acabó Softcatalà!","S'ha acabat el Softcatalà!"],p:["Los subtítulos en catalán ya se hacen aquí: sube el vídeo, repasa el texto y descarga el .srt para CapCut. Sin copiar y pegar, sin ir de web en web.","Els subtítols en català ara es fan aquí: puja el vídeo, repassa el text i descarrega el .srt per a CapCut. Sense copiar i enganxar ni anar de web en web."]},
 {ic:"users",t:"#tkNew",pre:async()=>{tab("notes");await sleep(200)},h:["Tareas para varios","Tasques per a diversos"],p:["Una tarea puede ser de varias personas: le sale a cada una y cada una marca su parte.","Una tasca pot ser de diverses persones: li surt a cadascuna i cadascuna marca la seva part."]}
];

ITEMS0.forEach(x=>x.v=x.v||"2026-12");
// las novedades de antes ya las ha visto todo el equipo: solo se enseña la última tanda
ITEMS0.splice(0,ITEMS0.length,...ITEMS0.filter(x=>x.v>="2026-12b"));
const seenVer=()=>{try{const id=typeof ME!="undefined"&&ME;if(!id)return"";return localStorage.getItem("cs_newv_"+id)||(localStorage.getItem("cs_new_2026-12_"+id)?"2026-12":"")}catch{return""}};
let ITEMS=ITEMS0;
const SV=p=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC={img:SV('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 13h18"/><circle cx="8.5" cy="8" r="1.5"/>'),
 type:SV('<path d="M4 7V5h11v2M9.5 5v14M7 19h5"/><path d="M15 13v-1h6v1M18 12v7M16.5 19h3"/>'),
 pin:SV('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
 archive:SV('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><path d="m10 13 4 4M14 13l-4 4"/>'),
 badge:SV('<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2a3.5 3.5 0 1 0 0 5.6"/><path d="M17 8v5"/><circle cx="17" cy="15.6" r=".6" fill="currentColor"/>'),
 table:SV('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
 check:SV('<rect x="3" y="3" width="7" height="18" rx="2"/><rect x="14" y="3" width="7" height="11" rx="2"/><path d="m5 8 1.3 1.3L8.5 7"/>'),
 cc:SV('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/>'),
 users:SV('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 4.8a3.2 3.2 0 0 1 0 6.4M18 15.3c1.7.6 2.7 2.1 3 4.7"/>')};
const LOGO='<svg viewBox="0 0 59 56" width="30" height="28" aria-hidden="true"><path d="M58.4 28C58.4 43.5 45.8 56 30.2 56 14.6 56 2 43.5 2 28 2 12.5 14.6 0 30.2 0 45.8 0 58.4 12.5 58.4 28Z" fill="#fff"/><path d="M7.1 27.9c0-9.9 7.6-16.7 16.6-16.7 9.6 0 13.9 6.2 14.9 10.8l-6.7 2.1c-.5-2.2-2.5-5.9-8.1-5.9-4.3 0-9.2 3-9.2 9.8 0 6 4.5 9.4 9.2 9.4 5.6 0 7.8-3.7 8.4-6l6.8 2c-1 4.4-5.3 11.2-15.2 11.2C14.5 44.4 7.1 37.8 7.1 27.9Z" fill="#E5007E"/><path d="M45.4 44.4c-1.3 0-2.4-.4-3.2-1.3-.9-.9-1.3-1.8-1.3-3 0-1.2.4-2.2 1.3-3 .9-.8 1.9-1.2 3.2-1.2 1.3 0 2.4.4 3.3 1.2.8.8 1.3 1.8 1.3 3s-.4 2.2-1.3 3c-.9.9-2 1.3-3.3 1.3Zm-2.9-11.7-1.5-21.5h8.8l-1.4 21.5h-5.9Z" fill="#E5007E"/></svg>';
const ui=el(`<div class="nw" hidden><div class="nw-veil"></div><div class="nw-spot"></div>
<div class="nw-card" role="dialog" aria-modal="true" aria-labelledby="nwH"><div class="nw-hero">${LOGO}<div><small class="nw-kick"></small><b class="nw-ht"></b></div></div>
<div class="nw-in"><div class="nw-head"><span class="nw-ico"></span><div><div class="nw-pill"></div><h3 id="nwH"></h3></div></div><p class="nw-p"></p><ul class="nw-list"></ul>
<div class="nw-steps"></div><div class="nw-btns"><button type="button" class="lnk nw-skip"></button><button type="button" class="btn pri nw-next"></button></div></div></div></div>`);
document.body.append(ui);
const spot=ui.querySelector(".nw-spot"),card=ui.querySelector(".nw-card");let i=-2,busy=false;

function target(s){if(!s.t)return null;let e=q(s.t);if(e&&s.up)e=e.closest(s.up)||e;return vis(e)?e:null}
function place(){const s=ITEMS[i],vw=innerWidth,vh=innerHeight;const e=s&&target(s);card.classList.toggle("intro",i<0);ui.classList.toggle("has",!!e);
 if(e){const r=e.getBoundingClientRect(),p=10;Object.assign(spot.style,{left:r.left-p+"px",top:r.top-p+"px",width:r.width+2*p+"px",height:r.height+2*p+"px"});spot.classList.add("on")}
 else{spot.classList.remove("on");Object.assign(spot.style,{left:vw/2+"px",top:vh/2+"px",width:"0px",height:"0px"})}
 const cw=card.offsetWidth,ch=card.offsetHeight;let x=(vw-cw)/2,y=(vh-ch)/2;
 if(e&&vw>=640){const r=e.getBoundingClientRect();
  if(r.right+24+cw<vw)x=r.right+24,y=r.top+r.height/2-ch/2;else if(r.left-24-cw>0)x=r.left-24-cw,y=r.top+r.height/2-ch/2;else if(r.bottom+20+ch<vh)y=r.bottom+20,x=r.left+r.width/2-cw/2;else y=Math.max(12,r.top-20-ch),x=r.left+r.width/2-cw/2}
 else if(e){const r=e.getBoundingClientRect();x=12;y=(r.top+r.bottom)/2>vh/2?12:vh-ch-12}
 card.style.left=Math.max(12,Math.min(vw-cw-12,x))+"px";card.style.top=Math.max(12,Math.min(vh-ch-12,y))+"px"}
function fill(){const intro=i<0,s=ITEMS[i],n=ITEMS.length;
 ui.querySelector(".nw-kick").textContent=L("Ciutat Studio · novedades","Ciutat Studio · novetats");
 ui.querySelector(".nw-ht").textContent=L("Qué hay de nuevo","Què hi ha de nou");
 ui.querySelector(".nw-ico").innerHTML=intro?"":IC[s.ic]||"";
 ui.querySelector(".nw-pill").textContent=intro?"":L(`Novedad ${i+1} de ${n}`,`Novetat ${i+1} de ${n}`);
 ui.querySelector("h3").textContent=intro?"":L(...s.h);
 ui.querySelector(".nw-p").textContent=intro?(n>1?L(`Hay ${n} cambios. Te los enseño en un minuto, uno a uno.`,`Hi ha ${n} canvis. Te'ls ensenyo en un minut, un per un.`):L("Hay un cambio nuevo. Te lo enseño en un momento.","Hi ha un canvi nou. Te l'ensenyo en un moment.")):L(...s.p);
 ui.querySelector(".nw-list").innerHTML=intro?ITEMS.map(x=>`<li><span>${IC[x.ic]||""}</span>${esc(L(...x.h))}</li>`).join(""):"";
 ui.querySelector(".nw-steps").innerHTML=intro?"":ITEMS.map((_,k)=>`<i class="${k<i?"done":k==i?"on":""}"></i>`).join("");
 ui.querySelector(".nw-skip").textContent=intro?L("Ahora no","Ara no"):i?L("Atrás","Enrere"):L("Saltar","Saltar");
 ui.querySelector(".nw-next").textContent=intro?L("Ver los cambios","Veure els canvis"):i==n-1?L("Terminar","Acabar"):L("Siguiente","Següent")}
async function go(k){if(busy)return;if(k>=ITEMS.length)return close(true);busy=true;card.classList.add("swap");
 if(k>=0){const s=ITEMS[k];if(s.pre)await s.pre();const e=target(s);if(!e&&k!=i){busy=false;return go(k+(k>i?1:-1))}
  if(e){const r=e.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-20){e.scrollIntoView({block:"center",behavior:"smooth"});await sleep(380)}}}
 i=k;fill();place();await sleep(30);card.classList.remove("swap");busy=false;ui.querySelector(".nw-next").focus({preventScroll:true})}
function seen(){try{if(typeof ME!="undefined"&&ME)localStorage.setItem("cs_newv_"+ME,VER)}catch{}}
function open(all){if(!ui.hidden)return;const sv=seenVer();ITEMS=all===true||!sv?ITEMS0:ITEMS0.filter(x=>x.v>sv);if(!ITEMS.length)ITEMS=ITEMS0;seen();i=-2;ui.hidden=false;document.body.classList.add("touring");requestAnimationFrame(()=>{ui.classList.add("on");go(-1)})}
function close(done){ui.classList.remove("on");document.body.classList.remove("touring");spot.classList.remove("on");setTimeout(()=>ui.hidden=true,300);
 if(done){tab("studio");if(typeof toast=="function")toast(L("Ya está","Ja està"))}}
ui.querySelector(".nw-next").onclick=()=>go(i+1);
ui.querySelector(".nw-skip").onclick=()=>{if(i<=0)close(false);else go(i-1)};
ui.querySelector(".nw-veil").onclick=()=>{if(i<0)close(false)};
addEventListener("resize",()=>{if(!ui.hidden)place()});addEventListener("scroll",()=>{if(!ui.hidden)place()},true);
addEventListener("keydown",e=>{if(ui.hidden)return;e.stopImmediatePropagation();
 if(e.key=="ArrowRight"||e.key=="Enter"){e.preventDefault();go(i+1)}else if(e.key=="ArrowLeft"&&i>0)go(i-1);else if(e.key=="Escape")close(false)},true);

// sale sola una vez por perfil al entrar (los perfiles nuevos ya tienen su tutorial)
const _cw=closeWho;closeWho=function(pick){const r=_cw.apply(this,arguments);
 setTimeout(()=>{const s=seenVer()>=VER;
  if(!pick){seen();return}   // perfil recién creado
  if(!s&&ME&&!document.body.classList.contains("touring")&&q("#who").classList.contains("hide"))open()},1100);return r};

// botón «?»: tutorial o novedades
const hb=q("#helpBtn");if(hb){const menu=el(`<div class="tr-menu hide" role="menu"><button type="button" role="menuitem" data-a="t"></button><button type="button" role="menuitem" data-a="n"></button></div>`);document.body.append(menu);
 const shut=()=>{menu.classList.add("hide");hb.setAttribute("aria-expanded","false")};
 hb.onclick=e=>{e.stopPropagation();if(!menu.classList.contains("hide"))return shut();const[t,n]=menu.children;
  t.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16M4 12h10M4 19h7"/></svg>'+L("Ver tutorial","Veure el tutorial");
  n.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'+L("Qué hay de nuevo","Què hi ha de nou");
  const b=hb.getBoundingClientRect();menu.classList.remove("hide");menu.style.top=b.bottom+8+"px";menu.style.left=Math.max(12,Math.min(innerWidth-menu.offsetWidth-12,b.right-menu.offsetWidth))+"px";hb.setAttribute("aria-expanded","true")};
 menu.onclick=e=>{const a=e.target.closest("button")?.dataset.a;shut();if(a=="t"&&window.Tour)Tour.start();if(a=="n")open(true)};
 document.addEventListener("click",e=>{if(!menu.contains(e.target)&&e.target!=hb)shut()});
 hb.title=hb.ariaLabel=L("Ayuda y novedades","Ajuda i novetats")}
window.News={open,VER};
})();
