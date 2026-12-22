/* ===== KingStats – Yazio-Gefühl (22.12.2026) =====
   Tagesgruß mit einem passenden Satz · „Wie gestern“ mit einem Tipp · Vorschläge nach Uhrzeit · mehrere Lebensmittel
   nacheinander eintragen · Wasser · Meilensteine mit Konfetti. Nutzt die Bausteine aus index.html (C, EK, entries, change …). */

/* ---------- Tagesgruß: ein Satz, der zur Uhrzeit passt (nur heute) ---------- */
function dayLine(i){const H=new Date().getHours(),left=Math.round(i.t.kcal-i.s.kcal),pm=Math.round(i.m.p-i.s.p),hi=H<5?"Noch wach?":H<11?"Guten Morgen":H<17?"Guten Tag":H<22?"Guten Abend":"Gute Nacht";
 const pd=planDay(TODAY()),pt=pd?(pd.type==="rest"?"Ruhetag":String(pd.title||"").replace(/[\p{Extended_Pictographic}\uFE0F]/gu,"").trim()+(pd.km&&!/km/.test(pd.title||"")?` · ${n1(pd.km)} km`:"")):"";
 let t,go="ideen";
 if(!i.has){t=pt&&H<17?`Heute: <b>${h(pt)}</b>`:`Noch nichts eingetragen. Heute sind <b>${n0(i.t.kcal)} kcal</b> drin.`;if(pt&&H<17)go="meintag"}
 else if(left<-50)t=`<b>${n0(-left)} kcal</b> über dem Ziel.${ausOn()?" Der Ausgleich verteilt das von selbst.":""}`;
 else if(left<=50)t=`Punktlandung. ${pm>15?`Beim Protein fehlen noch ${n0(pm)} g.`:"Für heute passt alles."}`;
 else if(pm>15)t=`Noch <b>${n0(left)} kcal</b> frei, <b>${n0(pm)} g</b> Protein fehlen.`;
 else t=`Noch <b>${n0(left)} kcal</b> frei, dein Protein sitzt.`;
 return`<button class="dgr" data-go="${go}"><span><b class="dgh">${hi}</b><span>${t}</span></span>${ic("chev")}</button>`}

/* ---------- „Wie gestern“: leere Mahlzeit von heute, deren Zeit schon da ist, mit 1 Tipp füllen ---------- */
function againRow(k){if(cur!==TODAY())return"";const O=["fr","mi","ab"],now={fr:0,mi:1,sn:1,ab:2}[mealNow()],H=new Date().getHours();if(!O.includes(k)||O.indexOf(k)>(H>=21?2:H<5?-1:now))return"";
 if(mealOf(cur,k).length)return"";const p=prevMeal(k);if(!p||p.d<EK.add(cur,-7))return"";
 return`<button class="agn" data-cpfrom="${p.d}|${k}">${ic("repeat")}<span>Wie ${relDay(p.d)}<small>${h(p.e.slice(0,3).map(x=>String(x.name||"").split(/[,(]/)[0].trim()).join(", "))}</small></span><b>${n0(EK.sum(p.e).kcal)} kcal</b></button>`}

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
function waterCard(d){if((C.profil||{}).wasser===false||d>TODAY())return"";const n=wasN(d),cells=Math.min(16,Math.max(WZIEL,n+(n>=WZIEL?1:0)));
 return`<div class="card was"><h2>Wasser <small><b>${n1(n*WGL/1000)}</b> / ${n1(WZIEL*WGL/1000)} Liter</small></h2><div class="wgl"${cells===9||cells===10?` style="grid-template-columns:repeat(${cells},1fr)"`:""}>${Array.from({length:cells},(_,k)=>
  `<button class="${k<n?"on":""}${k===n?" nx":""}" data-was="${k+1}" aria-label="${k<n?"Glas "+(k+1)+" getrunken":"Glas "+(k+1)+" eintragen"}">${GLAS}${k===n?"<i>+</i>":""}</button>`).join("")}</div>
  <div class="bar wasb"><i style="width:${Math.min(100,n/WZIEL*100)}%"></i></div></div>`}
/* Glas antippen = bis hierher getrunken; das letzte volle Glas noch einmal antippen nimmt es zurück */
function waterTap(k){const n=wasN(cur),v=k===n?n-1:k;change(P_WAS,{t:"wasser",d:cur,n:v});if(v>n){const b=document.querySelectorAll(".wgl button");for(let j=n;j<v;j++)if(b[j]){b[j].style.setProperty("--dl",(j-n)*50+"ms");b[j].classList.add("fil")}
  if(v>=WZIEL&&n<WZIEL)toast("Wasserziel geschafft",2200)}}

/* ---------- Meilensteine ----------
   Werden aus den Daten berechnet; was einmal erreicht ist, bleibt auf dem Gerät gemerkt (ern_erf {id: Datum}).
   Beim allerersten Mal gilt alles bisher Erreichte als bekannt – gefeiert wird nur, was neu dazukommt. */
const ERF=[...[7,14,30,50,100,200,365].map(n=>({id:"s"+n,g:"streak",v:n,ic:"flame",t:n+" Tage Streak",p:`${n} Tage am Stück eingetragen. Stark drangeblieben.`})),
 ...[50,100,250,500].map(n=>({id:"d"+n,g:"tage",v:n,ic:"book",t:n+" Tage erfasst",p:`Schon ${n} Tage in deinem Tagebuch.`})),
 ...[1,2,4,6,8].map(n=>({id:"k"+n,g:"kg",v:n,ic:"scale",t:`−${n} kg`,p:`Dein 7-Tage-Schnitt liegt ${n} kg unter dem Startgewicht.`})),{id:"kz",g:"ziel",v:1,ic:"target",t:"Zielgewicht",p:"Du hast dein Zielgewicht erreicht."},
 {id:"w1",g:"woche",v:1,ic:"check",t:"Grüne Woche",p:"Montag bis Sonntag komplett im Ziel."},
 ...[10,15,21.1,30].map(n=>({id:"l"+n,g:"lauf",v:n,ic:"run",t:n===21.1?"Halbmarathon":n+" km Lauf",p:n===21.1?"21,1 km am Stück gelaufen.":`${n} km am Stück gelaufen.`})),
 {id:"wz",g:"wasser",v:1,ic:"drop",t:"2 Liter Wasser",p:"Zum ersten Mal das Wasserziel geschafft."}];
function erfWerte(){const T=TODAY(),sk=render.sk||streaks(),out={streak:sk.best,tage:sk.days||0,kg:0,ziel:0,woche:0,lauf:0,wasser:Object.values(C.wasser||{}).some(n=>n>=WZIEL)?1:0};
 try{const pts=wPoints(59),z=zielStart(pts),goal=C.profil&&C.profil.zielGewicht;
  /* 7-Tage-Schnitt mit mindestens 4 Messungen, damit ein einzelner leichter Tag nicht zählt */
  if(z&&z.w)for(const[d]of pts){if(d<z.d)continue;const L=pts.filter(([x])=>x<=d&&dDiff(x,d)<7);if(L.length<4)continue;const a=L.reduce((s,x)=>s+x[1],0)/L.length;out.kg=Math.max(out.kg,z.w-a);if(goal&&a<=goal)out.ziel=1}}catch(e){}
 try{for(let w=1;w<=8&&!out.woche;w++){const mo=EK.add(EK.monday(T),-7*w);let ok=true;for(let k=0;k<7&&ok;k++){const i=info(EK.add(mo,k));ok=i.full&&(i.grade==="g"||i.grade==="n")}if(ok)out.woche=1}}catch(e){}
 out.lauf=Math.max(0,...((C.store&&C.store.acts)||[]).filter(a=>isRunA(a)&&a.km).map(a=>a.km+.05));return out}
function erfCheck(){clearTimeout(erfCheck.t);erfCheck.t=setTimeout(()=>{try{if(!C.store||!C.profil||!Object.keys(C.months).length||status==="lädt"||erfCheck.rev===REV)return;
  if($("sheet").classList.contains("on")||$("drawer").classList.contains("on")||$("feier")||document.hidden)return void erfCheckLater();
  erfCheck.rev=REV;const have=LS.get("erf",null),W=erfWerte(),neu=ERF.filter(x=>W[x.g]>=x.v&&!(have&&x.id in have));if(!neu.length&&have)return;
  const o={...(have||{})};for(const x of neu)o[x.id]=have?TODAY():"";if(!LS.set("erf",o))return;
  if(have&&neu.length<=3){const best=neu[neu.length-1];feiern(best,neu.length-1)}}catch(e){errLog("Meilensteine: "+e.message,e.stack)}},1500)}
function erfCheckLater(){clearTimeout(erfCheck.t);erfCheck.t=setTimeout(erfCheck,4000)}
function feiern(x,mehr){const f=document.createElement("div");f.id="feier";f.innerHTML=`<div class="fcd" role="dialog" aria-label="Meilenstein"><i>${ic(x.ic)}</i><small>Meilenstein</small><b>${h(x.t)}</b><p>${h(x.p)}${mehr?` Dazu ${mehr} weitere${mehr>1?"":"r"}.`:""}</p><button class="btn p w" data-feierx="1">Weiter so</button></div>`;
 document.body.appendChild(f);requestAnimationFrame(()=>f.classList.add("on"));setTimeout(confetti,180)}
function erfCard(){const H=LS.get("erf",{})||{},W=erfWerte(),n=ERF.filter(x=>H[x.id]!==undefined).length;
 const nx=ERF.find(x=>x.g==="streak"&&H[x.id]===undefined);
 return`<div class="card"><h2>Meilensteine <small>${n} von ${ERF.length}</small></h2>${nx&&W.streak<nx.v?`<p class="s mute p6">Nächste Streak-Marke: ${nx.v} Tage. Dein Rekord steht bei ${W.streak}.</p>`:""}<div class="erg">${ERF.filter(x=>H[x.id]!==undefined||ERF.find(y=>y.g===x.g&&H[y.id]===undefined)===x).map(x=>{const o=H[x.id]!==undefined;
  return`<div class="${o?"on":""}"><i>${ic(x.ic)}</i><b>${h(x.t)}</b><small>${o?H[x.id]?dm(H[x.id]):"geschafft":"offen"}</small></div>`}).join("")}</div></div>`}

document.addEventListener("click",ev=>{const t=ev.target;let x;if(!t.closest)return;
 if(x=t.closest("[data-was]"))waterTap(+x.dataset.was);
 else if(t.closest("[data-feierx]")||t.id==="feier"){const f=$("feier");if(f){f.classList.remove("on");setTimeout(()=>f.remove(),260)}}});
