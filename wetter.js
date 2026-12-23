/* ===== KingStats – Laufwetter (23.12.2026) =====
   Sagt an Lauftagen, wann draußen die beste Zeit ist. Regeln und Grenzwerte kommen aus dem Trainingsassistenten im
   Desktop-Dashboard (src/js/40-trainingsassistent.js: assess/runWin), hier für die nächsten 7 Tage statt nur für heute.
   Unterschiede: Kälte ist nur ein Hinweis (Jonas läuft auch im Winter draußen), Glätte richtet sich nach der Lufttemperatur
   statt nach der gefühlten, und bei mehreren guten Zeiten gewinnt die angenehmste statt der ersten.
   Der Kern (WTK) braucht keine Oberfläche. Test: node tools/wetter_test.js
   Vorhersage: Open-Meteo (CC BY 4.0). Dorthin gehen nur die auf ca. 1 km gerundeten Koordinaten des gewählten Orts.
   Ort: data/ernaehrung/profil.json → laufOrt {name,lat,lon}. Vorhersage nur auf dem Gerät (ern_wetter). */
"use strict";
const WTK=(()=>{
const G={pp:40,mm:.5,mmStark:5,wind:30,boe:70,warm:25,heiss:30,eisig:-10,puffer:15,frueh:8*60,spaet:21*60+30,flex:45,vor:180};
const SCHNEE=[71,73,75,77,85,86],EIS=[56,57,66,67];
const min=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||"");return m?+m[1]*60+ +m[2]:null};
const uhr=m=>String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(Math.round(m)%60).padStart(2,"0");
const r0=v=>{const x=Math.round(v);return String(x===0?0:x).replace("-","−")};
/* Antwort von Open-Meteo → Stunden je Tag. Regen gilt bei Open-Meteo immer für die Stunde davor. */
function lesen(j){const H=j.hourly,D={};
 H.time.forEach((t,i)=>{if(H.temperature_2m[i]==null)return;(D[t.slice(0,10)]=D[t.slice(0,10)]||{h:{}}).h[+t.slice(11,13)]={T:H.temperature_2m[i],A:H.apparent_temperature[i]??H.temperature_2m[i],pp:H.precipitation_probability[i]||0,mm:H.precipitation[i]||0,code:H.weather_code[i]||0,w:H.wind_speed_10m[i]||0,g:H.wind_gusts_10m[i]||0}});
 j.daily.time.forEach((t,i)=>{if(D[t]){D[t].auf=min((j.daily.sunrise[i]||"").slice(11));D[t].unter=min((j.daily.sunset[i]||"").slice(11))}});
 return D}
/* Zeitraum s bis s+dauer (+Puffer) bewerten: lv 0 gut, 1 mäßig, 2 draußen nicht. fl = Gründe [Stufe, kurz, lang] */
function bewerte(tag,s,dauer){
 const e=s+dauer,a=Math.floor(s/60),z=Math.ceil((e+G.puffer)/60),A=[],P=[];
 for(let i=a;i<=z;i++){const r=tag.h[i];if(!r){if(i<24)return null;continue}A.push(r);if(i>a)P.push(r)}
 if(!A.length)return null;
 const mx=(L,f)=>Math.max(0,...L.map(f)),T=Math.min(...A.map(r=>r.T)),Af=Math.min(...A.map(r=>r.A)),Ax=Math.max(...A.map(r=>r.A)),pp=mx(P,r=>r.pp),mm=P.reduce((q,r)=>q+r.mm,0),w=mx(A,r=>r.w),g=mx(A,r=>r.g),fl=[],add=(l,k,t)=>fl.push([l,k,t]);
 if(A.some(r=>r.code>=95))add(2,"Gewitter","Gewitter möglich");
 if(A.some(r=>SCHNEE.includes(r.code)))add(2,"Schnee","Schnee angesagt");
 else if(A.some(r=>EIS.includes(r.code))||(T<=1&&mm>.1))add(2,"Glätte","Glätte möglich, es ist um null Grad und nass");
 if(Af<G.eisig)add(2,"eisig",`Gefühlt ${r0(Af)}°`);
 if(mm>=G.mmStark)add(2,"viel Regen",`Viel Regen, etwa ${r0(mm)} mm`);
 else if(pp>=G.pp||mm>=G.mm)add(1,"Regen",`Regen möglich, bis ${r0(pp)} %`);
 if(g>=G.boe)add(2,"Sturm",`Sturmböen bis ${r0(g)} km/h`);
 else if(w>=G.wind)add(1,"viel Wind",`Wind ${r0(w)} km/h, Böen ${r0(g)} km/h`);
 if(Ax>=G.heiss)add(2,"Hitze",`Gefühlt bis ${r0(Ax)}°`);
 else if(Ax>=G.warm)add(1,"warm",`Gefühlt bis ${r0(Ax)}°, ruhiger laufen und trinken`);
 const dunkel=(tag.unter!=null&&e>tag.unter)||(tag.auf!=null&&s<tag.auf);
 const last=pp*.05+mm*4+Math.max(0,w-15)*.06+Math.max(0,g-40)*.05+Math.max(0,5-Af)*.15+Math.max(0,Ax-20)*.3+(dunkel?1:0);
 const mitte=tag.h[Math.min(23,Math.round((s+dauer/2)/60))]||A[0];
 return{s,e,lv:Math.max(0,...fl.map(f=>f[0])),fl,T:mitte.T,A:mitte.A,Af,Ax,pp,mm,w,g,dunkel,last,code:Math.max(...A.map(r=>r.code))}}
/* Beste Startzeit. o: start (Minuten oder null), dauer, fest (Gruppenlauf), jetzt (Minuten, nur heute), werktag */
function fenster(tag,o){
 const d=o.dauer||G.flex,ps=o.start,ab=o.jetzt!=null?o.jetzt+10:0;
 const plan=ps!=null&&ps>=ab-10?bewerte(tag,ps,d):null;
 if(o.fest)return plan?{pick:plan,plan,fest:true}:null;
 /* Werktags höchstens 3 Stunden vor der geplanten Zeit, davor ist Arbeit oder Schule */
 const von=Math.max(ab,o.werktag&&ps!=null?Math.max(G.frueh,ps-G.vor):G.frueh),L=[];
 for(let s=Math.ceil(von/30)*30;s+d<=G.spaet;s+=30){const a=bewerte(tag,s,d);if(a)L.push(a)}
 if(plan&&!L.some(a=>a.s===plan.s))L.push(plan);
 if(!L.length)return null;
 const k=a=>a.last+(ps!=null?Math.abs(a.s-ps)/60*.35:0),lv=Math.min(...L.map(a=>a.lv));
 let pick=L.filter(a=>a.lv===lv).reduce((b,a)=>k(a)<k(b)?a:b);
 /* Bei fast gleich gutem Wetter bleibt es bei der geplanten Zeit */
 if(plan&&plan.lv===lv&&k(plan)-k(pick)<1.2)pick=plan;
 return{pick,plan}}
/* Ergebnis in Worte fassen */
function text(F){const p=F.pick,q=F.plan,gr=a=>a.fl.filter(f=>f[0]===a.lv).map(f=>f[1]).join(", ");
 const wie=[`gefühlt ${r0(p.A)}°`,p.fl.some(f=>/Regen|Schnee|Glätte|Gewitter/.test(f[1]))?"":p.pp>=20?"kaum Regen":"trocken",p.dunkel?"dunkel":""].filter(Boolean).join(", ");
 if(p.lv===2)return{ton:"r",kopf:"Besser aufs Laufband",sub:`Draußen: ${gr(p)}`};
 if(p.lv===1)return{ton:"y",kopf:p===q?`${uhr(p.s)} geht, aber nicht ideal`:`Am ehesten um ${uhr(p.s)}`,sub:`${gr(p)}, gefühlt ${r0(p.A)}°`};
 if(p===q)return{ton:"g",kopf:`${uhr(p.s)} passt`,sub:wie};
 return{ton:"g",kopf:`${q?"Besser":"Am besten"} um ${uhr(p.s)}`,sub:q&&q.lv?`${wie} (${uhr(q.s)}: ${gr(q)})`:wie}}
return{G,lesen,bewerte,fenster,text,uhr,min,r0}})();
if(typeof module!=="undefined")module.exports=WTK;

/* ---------------- Oberfläche (nur in der App) ---------------- */
const WT={d:null,busy:false,fehl:0,auf:new Set(),wahl:false,treffer:null,msg:""};
const WT_SYM={sonne:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',mond:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
 wolke:'<path d="M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.5 1.6A3.8 3.8 0 0 1 17.5 18.5z"/>',regen:'<path d="M7 14.5a4 4 0 0 1-.3-8 5.6 5.6 0 0 1 10.8 1.5 3.4 3.4 0 0 1 0 6.5z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
 schnee:'<path d="M7 14.5a4 4 0 0 1-.3-8 5.6 5.6 0 0 1 10.8 1.5 3.4 3.4 0 0 1 0 6.5z"/><path d="M8 19h.01M12 18h.01M16 19h.01M10 21.5h.01M14 21.5h.01"/>',blitz:'<path d="M7 14.5a4 4 0 0 1-.3-8 5.6 5.6 0 0 1 10.8 1.5 3.4 3.4 0 0 1 0 6.5"/><path d="M12.5 11.5l-2.5 5h4l-2.5 5"/>',nebel:'<path d="M4 8h16M6 12h12M4 16h16M8 20h8"/>'};
const WT_NAME={sonne:"klar",mond:"klar",wolke:"bewölkt",regen:"Regen",schnee:"Schnee",blitz:"Gewitter",nebel:"Nebel"};
const wtArt=(c,nacht)=>c>=95?"blitz":[71,73,75,77,85,86].includes(c)?"schnee":c>=51?"regen":c>=45?"nebel":c>=2?"wolke":nacht?"mond":"sonne";
const wtSym=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${WT_NAME[k]}">${WT_SYM[k]}</svg>`;
const wtOrt=()=>{const o=(C.profil||{}).laufOrt;return o&&isFinite(o.lat)&&isFinite(o.lon)?o:null};
const wtDaten=()=>{const o=wtOrt();if(!o)return null;if(!WT.d)WT.d=LS.get("wetter",null);const w=WT.d;return w&&w.tage&&w.lat===o.lat&&w.lon===o.lon&&Date.now()-w.ts<864e5?w:null};
const wtMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
/* Für welche Tage gibt es eine Zeile? Geplante Läufe der nächsten 7 Tage, auch die an flexiblen Tagen vorgeschlagenen (type bleibt dort „flex“);
   an flexiblen Tagen ohne Vorgabe nur heute und morgen */
function wtTag(d){const T=TODAY(),p=planDay(d);if(!p||d<T||d>EK.add(T,6))return null;
 const a=planArt(p),lauf=a==="run"||a==="race"||(a==="flex"&&p.hasAdj&&/lauf|run\b/i.test(p.title||"")&&!/laufband/i.test(p.title||"")),flex=!lauf&&a==="flex";if(!lauf&&!(flex&&d<=EK.add(T,1)))return null;
 if(planActs(d,p).length||(C.store&&C.store.acts||[]).some(a=>a.date===d&&isRunA(a)&&a.min>=15))return null;
 const wt=new Date(d+"T12:00:00").getDay();
 return{flex,start:WTK.min(p.start),dauer:+p.dur||(p.km?Math.round(p.km*7):0)||WTK.G.flex,fest:p.type==="race"||/gruppenlauf/i.test(p.title||""),werktag:wt>=1&&wt<=5,jetzt:d===T?wtMin():null}}
function wtInnen(d){const o=wtTag(d);if(!o)return"";const W=wtDaten(),tag=W&&W.tage[d],F=tag&&WTK.fenster(tag,o);if(!F)return"";
 const p=F.pick,t=WTK.text(F),nacht=m=>(tag.unter!=null&&m>tag.unter)||(tag.auf!=null&&m<tag.auf),fern=d>EK.add(TODAY(),2);
 const h0=Math.max(0,Math.floor(Math.min(p.s,F.plan?F.plan.s:p.s)/60)-1),h1=Math.min(23,Math.max(Math.ceil(p.e/60)+1,h0+6));let st="";
 for(let i=h0;i<=h1;i++){const r=tag.h[i];if(r)st+=`<div class="${i*60+30>p.s&&i*60<p.e?"on":""}"><span>${i}</span>${wtSym(wtArt(r.code,nacht(i*60)))}<b>${WTK.r0(r.T)}°</b><small>${r.pp>=10?n0(r.pp)+" %":"&nbsp;"}</small></div>`}
 const L=p.fl.map(f=>f[2]);if(p.lv<2){if(p.Af<3&&!L.some(x=>/^Gefühlt/.test(x)))L.push("Kalt, das Laufband ist eine gute Alternative");if(p.w>=20&&p.w<WTK.G.wind)L.push(`Wind bis ${n0(p.w)} km/h`);if(p.dunkel)L.push(`Dunkel, Licht mitnehmen (Sonne ${WTK.uhr(tag.auf)} bis ${WTK.uhr(tag.unter)})`)}
 if(o.flex)L.push(`Gerechnet mit ${o.dauer} Min`);if(F.fest)L.push("Feste Startzeit");if(fern)L.push("Noch ein paar Tage hin, das kann sich ändern");
 return`<details class="lw" data-wtd="${d}"${WT.auf.has(d)?" open":""}><summary><span class="lwi ${t.ton}">${wtSym(wtArt(p.code,nacht((p.s+p.e)/2)))}</span><span class="lwx"><b>${o.flex?"Falls du läufst: "+t.kopf.replace(/^(Am|Besser)/,x=>x.toLowerCase()):t.kopf}</b><small>${h(t.sub)}</small></span><b class="lwt">${WTK.r0(p.T)}°</b>${ic("chev")}</summary>
 <div class="lwb"><div class="lwh">${st}</div>${L.length?`<ul class="trl">${L.map(x=>`<li>${h(x)}</li>`).join("")}</ul>`:""}
 <p class="lwf"><span>${h(wtOrt().name)}, Stand ${new Date(W.ts).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})} · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></span><button class="btn sm" data-wtort="1">Ort ändern</button></p></div></details>`}
/* Ort wählen. Vorschlag: der Ort, den Garmin am häufigsten in die Namen deiner Läufe schreibt */
function wtVorschlag(){const N={};for(const a of(C.store&&C.store.acts||[])){const m=/^(.+?) (?:Laufen|Running)$/.exec(a.name||"");if(m&&isRunA(a))N[m[1]]=(N[m[1]]||0)+1}return(Object.entries(N).sort((a,b)=>b[1]-a[1])[0]||[""])[0]}
function wtFormular(){const o=wtOrt();return`<div class="lww"><b>Laufwetter</b><small>Wo läufst du meistens?</small><form data-wtform="1"><input class="inp" name="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="Ort" placeholder="Ort" value="${h(WT.q??(o?o.name:wtVorschlag()))}"><button class="btn p">Suchen</button></form>
 ${WT.msg?`<p class="s mute">${h(WT.msg)}</p>`:""}${(WT.treffer||[]).map((r,i)=>`<button class="btn w lwr" data-wtnimm="${i}"><b>${h(r.name)}</b><small>${h([r.admin1,r.country].filter(Boolean).join(", "))}</small></button>`).join("")}${o?`<button class="btn w" data-wtort="0">Abbrechen</button>`:""}</div>`}
/* Platzhalter im Plan. Gefüllt wird im selben Zug und nach jedem Laden, ohne die Seite neu zu zeichnen */
function wtSlot(d){if(!wtTag(d))return"";queueMicrotask(wtFuellen);return`<div class="lws" data-wt="${d}">${wtInnen(d)}</div>`}
function wtFuellen(){const S=[...document.querySelectorAll("main [data-wt]")];if(!S.length)return;const frage=!wtOrt()||WT.wahl;
 S.forEach((s,i)=>{const x=frage?(i?"":wtFormular()):wtInnen(s.dataset.wt);if(s.__x!==x){if(frage&&s.contains(document.activeElement)&&document.activeElement.tagName==="INPUT")WT.q=document.activeElement.value;s.innerHTML=x;s.__x=x}});
 if(!frage)wtLaden()}
async function wtHole(u){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{signal:c.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(t)}}
/* Vorhersage höchstens stündlich laden, nach einem Fehler erst nach 5 Minuten wieder. Ohne Netz gilt der letzte Stand (bis 24 h) */
async function wtLaden(){const o=wtOrt(),w=wtDaten();if(!o||WT.busy||(w&&Date.now()-w.ts<36e5)||Date.now()-WT.fehl<3e5)return;WT.busy=true;
 try{const j=await wtHole(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&daily=sunrise,sunset&timezone=auto&forecast_days=7&wind_speed_unit=kmh`);
  WT.d={lat:o.lat,lon:o.lon,ts:Date.now(),tage:WTK.lesen(j)};WT.fehl=0;LS.set("wetter",WT.d)}catch(e){WT.fehl=Date.now()}
 WT.busy=false;wtFuellen()}
async function wtSuche(q){WT.q=q;WT.treffer=null;WT.msg="Suche …";wtFuellen();
 try{const j=await wtHole("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(q)+"&count=4&language=de&format=json");WT.treffer=j.results||[];WT.msg=WT.treffer.length?"":"Kein Ort gefunden."}catch(e){WT.msg="Ortssuche klappt gerade nicht. Bist du online?"}
 wtFuellen()}
document.addEventListener("submit",ev=>{if(!ev.target.matches||!ev.target.matches("[data-wtform]"))return;ev.preventDefault();const i=ev.target.elements.q,q=i.value.trim();i.blur();if(q.length>1)wtSuche(q)});
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-wtort],[data-wtnimm]");if(!t)return;
 if(t.dataset.wtort!=null){WT.wahl=t.dataset.wtort==="1";WT.q=null;WT.treffer=null;WT.msg="";wtFuellen();const f=WT.wahl&&document.querySelector(".lww");if(f)f.scrollIntoView({block:"center",behavior:"smooth"});return}
 const r=(WT.treffer||[])[+t.dataset.wtnimm];if(!r)return;const g=v=>Math.round(v*100)/100;WT.wahl=false;WT.q=null;WT.treffer=null;WT.fehl=0;WT.d=null;
 change(P_PROF,{t:"profil",v:{...(C.profil||{}),laufOrt:{name:r.name,lat:g(r.latitude),lon:g(r.longitude)}}},true);wtFuellen()});
document.addEventListener("toggle",ev=>{const d=ev.target.dataset&&ev.target.dataset.wtd;if(d)WT.auf[ev.target.open?"add":"delete"](d)},true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")wtFuellen()});
(()=>{if(typeof document==="undefined"||!document.head)return;const s=document.createElement("style");s.textContent=`
.lws:empty{display:none}.lws{margin-top:12px}.lw{border-radius:14px;background:var(--fill,var(--grid))}.lw>summary{display:flex;align-items:center;gap:10px;padding:10px 12px;list-style:none;cursor:pointer;min-height:44px}.lw>summary::-webkit-details-marker{display:none}
.lwi{flex:none;display:grid}.lwi .ic{width:24px;height:24px}.lwi.g{color:var(--g)}.lwi.y{color:var(--y)}.lwi.r{color:var(--r)}.lwx{flex:1;min-width:0}.lwx b{display:block;font-size:15px;font-weight:600;line-height:1.3}.lwx small{display:block;font-size:13px;color:var(--mute);line-height:1.35}.lwt{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}
.lw>summary>.ic{width:16px;height:16px;color:var(--mute);transition:transform .2s}.lw[open]>summary>.ic{transform:rotate(90deg)}.lwb{padding:0 12px 12px}
.lwh{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;margin:2px 0 10px}.lwh::-webkit-scrollbar{display:none}.lwh div{flex:1 0 40px;display:grid;justify-items:center;gap:3px;padding:7px 0;border-radius:10px;font-variant-numeric:tabular-nums}.lwh .on{background:color-mix(in srgb,var(--acc) 16%,transparent)}.lwh span,.lwh small{font-size:12px;color:var(--mute)}.lwh .ic{width:19px;height:19px}.lwh b{font-size:14px;font-weight:600}
.lwf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 0;font-size:12.5px;color:var(--mute)}.lwf a{color:inherit;white-space:nowrap}.lwf .btn{flex:none}
.lww{border-radius:14px;background:var(--fill,var(--grid));padding:12px;display:grid;gap:8px}.lww>small{color:var(--mute);font-size:13px;margin-top:-6px}.lww form{display:flex;gap:8px}.lww .inp.inp{flex:1;min-width:0;background:var(--card)}.lww p{margin:0}.lww .btn.lwr.lwr{display:flex;background:var(--card)!important;justify-content:space-between;align-items:baseline;gap:8px;text-align:left}.lwr small{color:var(--mute);font-weight:400}`;document.head.appendChild(s)})();
