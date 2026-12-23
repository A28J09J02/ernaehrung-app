/* ===== KingStats – Gewichte im Gym (23.12.2026) =====
   Merkt sich je Übung das Gewicht und schlägt es beim nächsten Mal vor. Eintragen ist freiwillig: Abhaken geht immer mit
   einem Tipp und übernimmt das angezeigte Gewicht von selbst.
   Datei data/ernaehrung/gewichte.json: {"brustpresse":[{"d":"2026-12-24","kg":50,"p":0.8}, …]}
     d = Tag, kg = Gewicht an dem Tag, p = Anteil laut Plan (0.8 = „80 % der Gewichte“, fehlt = volles Gewicht),
     a = 1, wenn es nur durch Abhaken übernommen wurde; s = 1, Startwert aus dem Chat, nicht an dem Tag trainiert
   Vorschlag: 1. Kilo aus dem Plantext („Brustpresse 2×10 mit 50 kg“), 2. letztes Gewicht, bei „80 %“ umgerechnet.
   Von selbst wird nie mehr vorgeschlagen, als er schon bewegt hat. Test: node tools/gewichte_test.js */
"use strict";
const P_GEW="data/ernaehrung/gewichte.json";
/* Übungen mit Gewicht; gleiche Geräte bekommen trotz anderer Schreibweise denselben Schlüssel. „Beinpresse leicht“ ist ein eigener Wert. */
const GW_KEYS=[[/^beinpresse.*leicht/,"beinpresse leicht"],[/^beinpresse/,"beinpresse"],[/^rückenstreck/,"rückenstrecker"],[/^beinstreck/,"beinstrecker"],[/^beinbeug/,"beinbeuger"],[/^adduktor/,"adduktoren"],[/^abduktor/,"abduktoren"],[/^wade/,"wadenheben"],[/^bizeps/,"bizeps"],[/^trizeps/,"trizeps"],[/^schulterpresse/,"schulterpresse"],[/^seitheb/,"seitheben"],[/^reverse butterfly/,"reverse butterfly"],[/^butterfly/,"butterfly"],[/^brustpresse/,"brustpresse"],[/^rudern/,"rudern"],[/^latzug/,"latzug"],[/^bauchmaschine/,"bauchmaschine"]];
/* „Brustpresse + Latzug“ (Superset) → beide Geräte */
const gwKeys=name=>String(name||"").toLowerCase().split(/\s+\+\s+/).map(n=>(GW_KEYS.find(([r])=>r.test(n))||[])[1]).filter(Boolean);
const gwNum=s=>{const n=parseFloat(String(s==null?"":s).replace(",","."));return isFinite(n)&&n>0&&n<=500?Math.round(n*4)/4:null};
const gwFmt=n=>String(n).replace(".",",");
/* Schritte: bis 12 kg in 1-kg-, darüber in 2,5-kg-Schritten */
const gwRund=v=>v<=12?Math.max(1,Math.round(v)):Math.round(v/2.5)*2.5;
const gwPlus=v=>v<12?Math.floor(v)+1:(Math.floor(v/2.5)+1)*2.5;
const gwMinus=v=>v<=12?Math.max(1,Math.ceil(v)-1):(Math.ceil(v/2.5)-1)*2.5;
/* „Ca. 80–85 % der Gewichte“ / „80 % vom 09.11.“ → 0,825 / 0,8; nicht „Volumen −30 %“ oder „1 % Steigung“ */
function gwAnteil(desc){const m=String(desc||"").match(/(\d{2})(?:\s*[–-]\s*(\d{2}))?\s*%\s*(?:der\s+(?:\S+\s+)?Gewichte|des\s+(?:\S+\s+)?Gewichts|vom\s+\d)/i);
 if(!m)return 1;const v=(+m[1]+ +(m[2]||m[1]))/200;return v>=.3&&v<1?v:1}
/* Kilo, die der Plan selbst nennt */
const gwText=info=>{const m=String(info||"").match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);return m?gwNum(m[1]):null};
const gwOhneKg=info=>String(info||"").replace(/\(?\s*(?:mit\s+|à\s+|@\s*)?(?:ca\.?\s*)?\d+(?:[.,]\d+)?\s*kg\b\s*\)?/i,"").replace(/^[\s,;:]+|[\s,;]+$/g,"");
const gwTage=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
/* {kg, heute: an diesem Tag gespeichert, plan: Kilo aus dem Plantext, last: letzter Eintrag davor} */
function gwWert(list,d,p,plan){const L=(list||[]).filter(x=>x.d<=d).sort((a,b)=>a.d<b.d?-1:1),h=L.find(x=>x.d===d),V=L.filter(x=>x.d<d),last=V[V.length-1]||null;
 if(h)return{kg:h.kg,heute:true,plan,last};if(plan)return{kg:plan,plan,last};if(!last)return{kg:null,last};
 /* Vergleich: jüngstes Training der letzten 3 Wochen mit mindestens diesem Anteil, damit ein leichter Tag das volle Gewicht nicht überschreibt */
 const b=V.filter(x=>(x.p||1)>=p-.001&&gwTage(x.d,d)<=21).pop()||last,q=Math.min(1,p/(b.p||1));
 return{kg:q>.99?b.kg:Math.min(b.kg,gwRund(b.kg*q)),last}}
/* Änderung an der Datei (aus apply() in index.html): kg null = Eintrag des Tages löschen */
function gwApply(obj,op){const o={...(obj||{})},L=(o[op.k]||[]).filter(x=>x.d!==op.d),kg=gwNum(op.kg);
 if(kg){const e={d:op.d,kg};if(op.p<1)e.p=op.p;if(op.a)e.a=1;L.push(e)}
 L.sort((a,b)=>a.d<b.d?-1:1);if(L.length)o[op.k]=L.slice(-80);else delete o[op.k];return o}

/* ---------- Anzeige in der Gym-Liste ---------- */
const GW_AUF=new Set(),GW_NEU=new Map(); /* aufgeklappte Zeilen; noch nicht gespeicherte Werte beim Tippen auf + und − */
const gwPlanInfo=(d,k,desc,info)=>gwWert((C.gewichte||{})[k],d,gwAnteil(desc),gwText(info));
function gwJetzt(d,k,desc,info){const w=gwPlanInfo(d,k,desc,info),n=GW_NEU.get(d+"|"+k);return n?{...w,kg:n.kg,heute:true}:w}
const gwLabel=W=>W.some(w=>w.kg)?W.map(w=>w.kg?gwFmt(w.kg):"–").join(" / ")+" kg":"+ kg";
function gwChip(d,x,desc){const K=gwKeys(x.name);if(!K.length)return"";const W=K.map(k=>gwJetzt(d,k,desc,x.info)),k=d+"|"+x.key,auf=GW_AUF.has(k);
 return`<button class="gwc${W.some(w=>w.kg)?"":" leer"}${auf?" on":""}" data-gwc="${h(k)}" aria-expanded="${auf}" aria-label="Gewicht ${h(x.name)}"><span>${gwLabel(W)}</span></button>`}
function gwVerlauf(V){const L=V.filter(e=>!e.s),s=V.find(e=>e.s);
 return L.length?`<small>Zuletzt ${L.map(e=>`${gwFmt(e.kg)} kg am ${dm(e.d)}`).join(", ")}</small>`:s?`<small>Startwert ${gwFmt(s.kg)} kg</small>`:""}
/* „Beinpresse leicht“ ohne eigenen Wert: das normale Gewicht nur als Anhaltspunkt zeigen */
const gwNormal=d=>{const e=((C.gewichte||{}).beinpresse||[]).filter(x=>x.d<=d).pop();return e?`<small>Beinpresse normal: ${gwFmt(e.kg)} kg</small>`:""};
function gwFeld(d,x,desc){const K=gwKeys(x.name);if(!K.length)return"";const p=gwAnteil(desc),namen=x.name.split(/\s+\+\s+/);
 return`<div class="gwe"${GW_AUF.has(d+"|"+x.key)?"":" hidden"}>${K.map((k,i)=>{const w=gwJetzt(d,k,desc,x.info),V=((C.gewichte||{})[k]||[]).filter(e=>e.d<d).slice(-3).reverse();
  return`<div class="gwr" data-gwk="${h(d+"|"+k)}" data-p="${p}">${K.length>1?`<b>${h(namen[i]||k)}</b>`:""}<div class="gws"><button data-gws="-1" aria-label="Weniger">−</button><label><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="6" placeholder="0" value="${w.kg?gwFmt(w.kg):""}" aria-label="Gewicht in kg"><span>kg</span></label><button data-gws="1" aria-label="Mehr">+</button></div>
  ${gwVerlauf(V)}${k==="beinpresse leicht"&&!V.length?gwNormal(d):""}${p<1&&!w.plan&&!w.heute&&w.last?`<small>Heute leichter, laut Plan ca. ${Math.round(p*100)} %</small>`:""}</div>`}).join("")}</div>`}

/* ---------- Speichern ---------- */
function gwSichern(){clearTimeout(gwSichern.t);const L=[...GW_NEU.values()];GW_NEU.clear();for(const x of L)kfKraft(x),change(P_GEW,{t:"kg",d:x.d,k:x.k,kg:x.kg,p:x.p},true)}
function gwSetzen(row,kg){const[d,k]=row.dataset.gwk.split("|");GW_NEU.set(d+"|"+k,{d,k,kg,p:+row.dataset.p});
 const inp=row.querySelector("input"),box=row.closest(".gxr"),chip=box&&box.querySelector(".gwc");inp.value=kg?gwFmt(kg):"";
 if(chip){const W=[...box.querySelectorAll(".gwr input")].map(i=>({kg:gwNum(i.value)}));chip.querySelector("span").textContent=gwLabel(W);chip.classList.toggle("leer",!W.some(w=>w.kg))}
 clearTimeout(gwSichern.t);gwSichern.t=setTimeout(gwSichern,1200)}
/* Beim Abhaken das angezeigte Gewicht übernehmen (nur wenn es vom letzten Mal abweicht), beim Zurücknehmen wieder entfernen */
function gwHaken(d,key,an){gwSichern();const p=planDay(d);if(!p)return;const x=trTeile(p.desc,true).items.find(y=>y.key===key);if(!x)return;
 for(const k of gwKeys(x.name)){const L=(C.gewichte||{})[k]||[],e=L.find(y=>y.d===d);
  if(!an){if(e&&e.a)change(P_GEW,{t:"kg",d,k,kg:null},true);continue}
  const w=gwPlanInfo(d,k,p.desc,x.info);if(!e&&w.kg&&(!w.last||w.last.kg!==w.kg))kfKraft({d,k,kg:w.kg}),change(P_GEW,{t:"kg",d,k,kg:w.kg,p:gwAnteil(p.desc),a:1},true)}}

document.addEventListener("click",ev=>{const t=ev.target;if(!t.closest)return;let b;
 if(b=t.closest("[data-gwc]")){const k=b.dataset.gwc,auf=!GW_AUF.has(k),f=b.closest(".gxr").querySelector(".gwe");if(auf)GW_AUF.add(k);else GW_AUF.delete(k);
  b.classList.toggle("on",auf);b.setAttribute("aria-expanded",auf);f.hidden=!auf;const i=f.querySelector("input");if(auf&&i&&!i.value)i.focus();return}
 if(b=t.closest("[data-gws]")){const row=b.closest(".gwr"),i=row.querySelector("input"),v=gwNum(i.value);if(!v){i.focus();return}gwSetzen(row,+b.dataset.gws>0?Math.min(500,gwPlus(v)):gwMinus(v))}});
document.addEventListener("change",ev=>{const i=ev.target,row=i&&i.closest&&i.closest(".gwr");if(!row)return;
 /* leer = Eintrag löschen; Unlesbares ändert nichts */
 const v=gwNum(i.value);if(v||!i.value.trim())gwSetzen(row,v);else{const[d,k]=row.dataset.gwk.split("|"),e=((C.gewichte||{})[k]||[]).filter(x=>x.d<=d).pop();i.value=e?gwFmt(e.kg):""}});
document.addEventListener("keydown",ev=>{if(ev.key==="Enter"&&ev.target.closest&&ev.target.closest(".gwr"))ev.target.blur()});
document.addEventListener("focusin",ev=>{const i=ev.target;if(i.matches&&i.matches(".gwr input"))setTimeout(()=>{try{i.select()}catch(e){}},0)});
/* App wird verlassen: offene Werte sofort sichern, auch in den Zwischenstand */
const gwEnde=()=>{if(!GW_NEU.size)return;gwSichern();saveCNow()};
addEventListener("pagehide",gwEnde);document.addEventListener("visibilitychange",()=>{if(document.hidden)gwEnde()});

(()=>{const s=document.createElement("style");s.textContent=`
.gwc{grid-row:1;z-index:1;height:44px;min-width:52px;margin-right:4px;padding:0 6px;border:0;background:none;color:var(--ink);font:inherit;font-size:14.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.gwc>span{display:inline-block;padding:5px 9px;border-radius:9px;background:var(--fill,var(--grid))}.gwc.leer{color:var(--mute);font-weight:500}.gwc.leer>span{background:none}.gwc.on>span{box-shadow:inset 0 0 0 1.5px var(--acc)}
.gwe{grid-column:1/-1;padding:8px 12px 10px 50px;display:grid;gap:12px}.gwe[hidden]{display:none}.gwr{display:grid;gap:6px}.gwr b{font-size:14px}.gwr small{font-size:13px;color:var(--mute)}
.gws{display:grid;grid-template-columns:48px minmax(0,130px) 48px;gap:8px}.gws button{height:44px;border:0;border-radius:12px;background:var(--fill,var(--grid));color:var(--ink);font:inherit;font-size:22px;line-height:1}
.gws label{display:flex;align-items:center;justify-content:center;gap:5px;height:44px;border-radius:12px;background:var(--fill,var(--grid));color:var(--mute)}.gws input{width:62px;border:0;background:none;color:var(--ink);font:inherit;font-size:18px;font-weight:700;text-align:right;padding:0;outline:0;font-variant-numeric:tabular-nums}`;document.head.appendChild(s)})();
