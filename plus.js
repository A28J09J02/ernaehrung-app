/* ===== KingStats – Yazio-Gefühl (22.12.2026) =====
   Tagesgruß mit einem passenden Satz · „Wie gestern“ mit einem Tipp · Vorschläge nach Uhrzeit · mehrere Lebensmittel
   nacheinander eintragen · Wasser · Meilensteine mit Konfetti. Nutzt die Bausteine aus index.html (C, EK, entries, change …). */

/* ---------- „Wie gestern“: leere Mahlzeit von heute, deren Zeit schon da ist, mit 1 Tipp füllen ---------- */
function againRow(){const k=S.meal;if(S.mode!=="log"||mealOf(cur,k).length)return"";const p=prevMeal(k);if(!p||p.d<EK.add(cur,-7))return"";
 return`<button class="agn" data-cpfrom="${p.d}|${k}">${ic("repeat")}<span>Wie ${relDay(p.d)}<small>${h(p.e.map(x=>String(x.name||"").split(/[,(]/)[0].trim()).join(", "))}</small></span><b>${n0(EK.sum(p.e).kcal)} kcal</b></button>`}

/* ---------- Vorschläge nach Uhrzeit: was in dieser Mahlzeit in den letzten 60 Tagen oft vorkam (gleicher Wochentagstyp zählt mehr) ---------- */
function suggest(meal){const M=new Map(),T=cur,we=d=>[0,6].includes(new Date(d+"T12:00:00").getDay()),w0=we(T),have=new Set(mealOf(T,meal).map(e=>e.src+"|"+e.name));
 for(let k=1;k<=60;k++){const d=EK.add(T,-k),seen=new Set();for(const e of mealOf(d,meal)){const key=e.src+"|"+e.name;if(have.has(key)||seen.has(key)||!e.n||!(e.n.kcal>0))continue;seen.add(key);
   const x=M.get(key)||{e,n:0,s:0};x.n++;x.s+=(we(d)===w0?1.5:.7)*(k<=14?1.6:k<=30?1.1:.8);M.set(key,x)}}
 const nm=new Set(); /* gleiches Produkt aus zwei Quellen nur einmal zeigen */
 return[...M.values()].filter(x=>x.n>=2).sort((a,b)=>b.s-a.s).filter(x=>{const k=EK.norm(String(x.e.name).split("(")[0]);return!nm.has(k)&&nm.add(k)}).slice(0,8).map(x=>x.e)}
function suggestRow(){if(S.mode==="recipe")return"";const L=suggest(S.meal);if(L.length<2)return"";const l=EK.MEALS.find(m=>m[0]===S.meal)[1];
 return`<div class="sec">${S.meal==="sn"?"Oft als Snack":"Oft zum "+l}</div><div class="sgs">${L.map(e=>`<button class="sgc" data-again="${AGAIN.push(e)-1}"><b>${h(String(e.name).split("(")[0].trim())}</b><small>${h(unitText(e))}</small><span>${n0(e.n.kcal)} kcal<i>+</i></span></button>`).join("")}</div>`}

/* ---------- Mehrere Lebensmittel nacheinander: Die Suche bleibt nach dem 1-Tipp-Eintrag offen, unten zählt „Fertig“ mit ---------- */
let BASKET=null; /* {d, from: kcal vorher, ids} */
function basketAdd(d,e){if(!BASKET||BASKET.d!==d)BASKET={d,from:EK.sum(entries(d)).kcal,ids:[]};BASKET.ids.push(e.id);change(pMonth(d),{t:"add",d,e},true)}
const basketItems=()=>BASKET?entries(BASKET.d).filter(e=>BASKET.ids.includes(e.id)):[];
function basketBar(){const sh=$("sheet");let b=$("bask");const L=basketItems();if(!L.length||!sh.classList.contains("on")||!$("rl")){if(b)b.remove();return}
 if(!b){b=document.createElement("div");b.id="bask";b.className="mgo";sh.appendChild(b)}
 b.innerHTML=`<button class="btn p w" data-close="1">Fertig · ${L.length} ${L.length>1?"Einträge":"Eintrag"} · ${n0(EK.sum(L).kcal)} kcal</button>`}
/* beim Schließen des Fensters: Tagebuch zeichnen, Ring läuft vom Stand davor auf den neuen */
function basketDone(){const b=BASKET;BASKET=null;if(!b)return;const now=EK.sum(entries(b.d)).kcal;if(now>b.from)FX={d:b.d,from:b.from,add:now-b.from,t:Date.now()};render()}

/* ---------- Wasser (Glas = 250 ml, Ziel 2 Liter) – data/ernaehrung/wasser.json {"JJJJ-MM-TT": Gläser} ---------- */
const P_WAS="data/ernaehrung/wasser.json",WGL=250,WZIEL=8,wasN=d=>Math.max(0,+(C.wasser||{})[d]||0);
const GLAS='<svg viewBox="0 0 24 30" aria-hidden="true"><path class="wf" d="M4.6 9h14.8l-1.5 17.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8z"/><path class="wo" d="M3.2 3h17.6l-2.1 23.4A2.3 2.3 0 0 1 16.4 28.5H7.6A2.3 2.3 0 0 1 5.3 26.4z"/></svg>';
function waterCard(d){if((C.profil||{}).wasser!==true||d>TODAY())return"";const n=wasN(d),cells=Math.min(16,Math.max(WZIEL,n+(n>=WZIEL?1:0)));
 return`<div class="card was"><h2>Wasser <small><b>${n1(n*WGL/1000)}</b> / ${n1(WZIEL*WGL/1000)} Liter</small></h2><div class="wgl"${cells===9||cells===10?` style="grid-template-columns:repeat(${cells},1fr)"`:""}>${Array.from({length:cells},(_,k)=>
  `<button class="${k<n?"on":""}${k===n?" nx":""}" data-was="${k+1}" aria-label="${k<n?"Glas "+(k+1)+" getrunken":"Glas "+(k+1)+" eintragen"}">${GLAS}${k===n?"<i>+</i>":""}</button>`).join("")}</div>
  <div class="bar wasb"><i style="width:${Math.min(100,n/WZIEL*100)}%"></i></div></div>`}
/* Glas antippen = bis hierher getrunken; das letzte volle Glas noch einmal antippen nimmt es zurück */
function waterTap(k){const n=wasN(cur),v=k===n?n-1:k;change(P_WAS,{t:"wasser",d:cur,n:v});if(v>n){const b=document.querySelectorAll(".wgl button");for(let j=n;j<v;j++)if(b[j]){b[j].style.setProperty("--dl",(j-n)*50+"ms");b[j].classList.add("fil")}
  if(v>=WZIEL&&n<WZIEL)toast("Wasserziel geschafft",2200)}}

document.addEventListener("click",ev=>{const t=ev.target;let x;if(!t.closest)return;
 if(x=t.closest("[data-was]"))waterTap(+x.dataset.was);});
