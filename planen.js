/* ===== KingStats – Training verschieben und krank melden (23.12.2026) =====
   Oberfläche zu umplan.js (Rechnung, dort stehen auch die Dateiformate). Das meiste läuft von selbst nach jedem Garmin-Sync;
   hier kann Jonas eine Einheit selbst verlegen, ausfallen lassen, sich krank melden und Automatisches zurücknehmen. */
"use strict";
const P_TR="data/ernaehrung/training.json";
const umJetzt=()=>{const j=new Date(),p=n=>String(n).padStart(2,"0");return`${EK.day(j)}T${p(j.getHours())}:${p(j.getMinutes())}`};
/* Änderung an training.json (aus apply() in index.html) */
function umApply(obj,op){const o={...(obj||{})},alt=EK.add(op.am,-120),L=f=>(o[f]||[]).slice();
 if(op.t==="ummove")o.moves=[...L("moves").filter(m=>m.id!==op.m.id&&m.von>=alt),op.m];
 else if(op.t==="umweg"){if(op.auto)o.nein=[...new Set([...L("nein"),op.id])].slice(-60);else o.moves=L("moves").filter(m=>m.id!==op.id)}
 else if(op.t==="umkrank")o.krank=[...L("krank").filter(k=>k.ab!==op.am&&(k.bis||"9")<op.am),{ab:op.am,bis:null}].slice(-20);
 else if(op.t==="umfit"){const g=EK.add(op.am,-1);o.krank=L("krank").map(k=>!k.bis||k.bis>g?{...k,bis:g}:k).filter(k=>k.bis>=k.ab);o.fit=[...L("fit").filter(d=>d!==op.am),op.am].slice(-20)}
 return o}

/* Plan und Anpassungen mit allen Verschiebungen, gemerkt solange sich nichts ändert */
let UMC={};
function umPlan(){const t=TODAY();if(UMC.p===C.plan&&UMC.a===C.anp&&UMC.u===C.um&&UMC.r===C.tr&&UMC.t===t)return UMC.v;let v={plan:C.plan,anp:C.anp};
 try{v=UM.apply(C.plan,C.anp,C.um,C.tr,t)}catch(e){errLog("Verschieben: "+e.message,e.stack)}UMC={p:C.plan,a:C.anp,u:C.um,r:C.tr,t,v};return v}
/* Statistik: Tage vor dem gespeicherten Ausschnitt aus dem ganzen Plan */
let UMA={};
function umTagAlt(d){if(!GZ.plan)return null;if(UMA.p!==GZ.plan||UMA.u!==C.um||UMA.r!==C.tr){let v=GZ.plan;try{v=UM.apply(GZ.plan,null,C.um,C.tr,TODAY()).plan}catch(e){}UMA={p:GZ.plan,u:C.um,r:C.tr,v}}return(UMA.v.days||{})[d]||null}

const umKrank=()=>UM.krank(C.um,C.tr).filter(k=>k.ab<=TODAY()&&(!k.bis||k.bis>=TODAY())).pop()||null;
const umKurz=t=>String(t||"").replace(/^[^A-Za-zÄÖÜ0-9]+/,"").replace(/\s*\(\d+ Min\)/,"");
const umTag=d=>new Date(d+"T12:00:00").toLocaleDateString("de-DE",{weekday:"long"});

/* Eine Zeile unter der Einheit: was verschoben wurde und warum, mit Rückgängig */
function umHinweis(d,p){const u=p&&p.um;if(!u)return"";const m=u.m,weg=m&&`<button class="umz" data-umweg="${h(m.id)}|${m.auto?1:0}">Rückgängig</button>`;let t="",k=weg||"";
 if(u.art==="krank"){t=u.k.auto?`Zwei Nächte in Folge auffällig${u.k.grund?": "+u.k.grund:""}. Darum heute kein Training.`:`Krank gemeldet seit ${umTag(u.k.ab)}. Der Plan läuft weiter, sobald deine Nächte wieder normal sind.`;
  if(d!==TODAY())return`<p class="umh"><span>${u.k.auto?"Pause wegen auffälliger Nächte":"Krank gemeldet"}</span></p>`;k=`<button class="umz" data-umfit="1">${u.k.auto?"Ich bin fit":"Wieder fit"}</button>`}
 else if(u.art==="weg")t="";
 else if(u.art==="aus")t=u.statt?`Statt ${umKurz(u.statt)}`:"";
 else if(u.art==="vor")t=u.statt?`${umKurz(u.statt)} ist damit erledigt.`:"";
 else if(u.art==="nach")t=`${m.grund}, darum heute.`.replace("heute",d===TODAY()?"heute":"hier")+(u.ersetzt?` Ersetzt ${umKurz(u.ersetzt)}.`:"")+(u.ohneBeine?" Ohne Beine, weil danach der lange Lauf kommt.":"");
 else if(u.art==="tausch")t=`Getauscht mit ${umTag(u.von)}: ${m.grund}.`;
 else if(u.art==="hand")t=`Von ${umTag(u.von)} hierher verschoben.`;
 if(u.leicht){t=(t?t+" ":"")+(planArt(p)==="gym"?"Nach der Pause: halbe Sätze, leichte Gewichte.":"Nach der Pause erst mal locker.");}
 return t||k?`<p class="umh"><span>${h(t)}</span>${k}</p>`:""}

/* Knopf unter offenen Einheiten von heute und später */
const umKnopf=(d,p,done)=>!p||done||d<TODAY()||p.type==="race"?"":p.type==="rest"?(d===TODAY()&&!umKrank()?`<button class="umv" data-umkrank="1">${ic("heart")}Ich bin krank</button>`:""):`<button class="umv" data-umv="${d}">${ic("repeat")}Verschieben</button>`;

function openUmv(d){const p=planDay(d),sh=$("sheet"),T=TODAY(),so=EK.add(EK.monday(d),6),L=[];if(!p)return;
 for(let x=T<EK.monday(d)?EK.monday(d):T;x<=so||L.length<3;x=EK.add(x,1)){if(x===d)continue;const q=planDay(x);if(!q||q.type==="race"||EK.add(d,10)<x)break;if(q.um&&q.um.art==="krank"||planActs(x,q).length)continue;L.push([x,q])}
 /* Hinweis statt Verbot: zwei harte Tage hintereinander */
 const hart=x=>UM.hart(p)&&[-1,1].some(i=>{const y=EK.add(x,i);return y!==d&&UM.hart(planDay(y))});
 sh.classList.add("on");sh.innerHTML=`<div class="top"><button class="ib" data-close="1" aria-label="Schließen">${ic("x")}</button><h1>Verschieben</h1><span style="min-width:42px"></span></div><main>
 <div class="umk"><b>${h(umKurz(p.title))}</b><small>${tdLong(d)}</small></div>
 <div class="sec">Neuer Tag</div><div class="card uml">${L.map(([x,q])=>`<button data-umzu="${d}|${x}"><span><b>${x===T?"Heute":x===EK.add(T,1)?"Morgen":umTag(x)}</b><small>${q.type==="rest"?"Frei":"Tauscht mit "+h(umKurz(q.title))}${hart(x)?" · danach oder davor ist schon ein harter Tag":""}</small></span><em>${ddm(x)}</em></button>`).join("")}</div>
 <div class="card uml"><button data-umzu="${d}|"><span><b>Fällt aus</b><small>Wird nicht nachgeholt</small></span></button>${d===T?`<button data-umkrank="1"><span><b>Ich bin krank</b><small>Pause, bis du wieder fit bist</small></span></button>`:""}</div>
 <p class="foot">Machst du eine Einheit einfach an einem anderen Tag, erkennt die App das nach dem Garmin-Sync von selbst.</p></main>`}

document.addEventListener("click",ev=>{const t=ev.target;let x;if(!t.closest)return;const am=TODAY(),neu=(op,txt)=>{const y=scrollY;change(P_TR,{am,...op});scrollTo(0,y);toast(txt)};
 if(x=t.closest("[data-umv]"))openUmv(x.dataset.umv);
 else if(x=t.closest("[data-umzu]")){const[von,nach]=x.dataset.umzu.split("|"),ts=umJetzt();closeSheet();neu({t:"ummove",m:{id:"h"+Date.now().toString(36),von,nach:nach||null,ts}},nach?`Auf ${umTag(nach)} verschoben`:"Einheit gestrichen")}
 else if(t.closest("[data-umkrank]")){closeSheet();neu({t:"umkrank"},"Gute Besserung! Der Plan pausiert.")}
 else if(t.closest("[data-umfit]"))neu({t:"umfit"},umKrank()&&umKrank().ab<am&&!umKrank().auto?"Schön! Es geht locker wieder los.":"Alles klar, der Plan läuft weiter.");
 else if(x=t.closest("[data-umweg]")){const[id,a]=x.dataset.umweg.split("|");neu({t:"umweg",id,auto:a==="1"},"Rückgängig gemacht")}});

(()=>{const s=document.createElement("style");s.textContent=`
.umh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 0;font-size:13.5px;line-height:1.4;color:var(--mute)}.umz{flex:none;min-height:44px;margin:-8px 0;padding:0 2px;border:0;background:none;color:var(--acc);font:inherit;font-weight:600}
.umv{display:flex;align-items:center;gap:6px;min-height:44px;margin:6px 0 -8px;padding:0;border:0;background:none;color:var(--acc);font:inherit;font-size:14.5px;font-weight:600}.umv .ic{width:16px;height:16px}
.umk{padding:4px 4px 10px;text-align:center}.umk b,.umk small{display:block}.umk b{font-size:18px}.umk small{color:var(--mute);margin-top:2px}
.uml{padding:0 14px}.uml button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:9px 0;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:left}.uml button:last-child{border-bottom:0}
.uml b,.uml small{display:block}.uml b{font-weight:600}.uml small{font-size:13px;color:var(--mute);margin-top:1px}.uml em{flex:none;font-style:normal;font-size:13.5px;color:var(--mute)}`;document.head.appendChild(s)})();
