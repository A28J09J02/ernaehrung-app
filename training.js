/* ===== KingStats – Trainingsbeschreibungen lesbar machen (23.12.2026) =====
   Plan (data/plan.json) und Anpassungen (data/anpassungen.json) liefern lange Fließtexte. Hier werden sie sortiert:
   trTeile()  Beschreibung → abhakbare Übungen, Hinweise, „danach“, „zu Hause“, „abbrechen, wenn“, „weggelassen“
   trGrund()  Begründung einer Anpassung → Ampel, Nachtwerte, „Folge, weil Grund“
   Regeln: Nur echte Übungen sind abhakbar. Was zusammengehört (Klimmzüge + Negative, Rumpf-Block, Superset), ist EIN Eintrag.
   Gestrichenes und Beschreibendes wird nie zur Aufgabe. „Nacht grün → …“ entfällt hier, das steht schon in der Begründung.
   Läuft vor dem Hauptskript; greift erst beim Aufruf auf dessen Variablen zu. Test: node tools/training_test.js */
"use strict";
/* Reihenfolge der Geräte im Studio. Reihenfolge ändern = GYM_ORDER umstellen. */
const GYM_ORDER=[/beinpresse/,/rückenstreck/,/beinstreck/,/beinbeug/,/adduktor/,/abduktor/,/wade/,/bizeps/,/trizeps/,/schulterpresse/,/seitheb/,/^butterfly/,/brustpresse/,/reverse butterfly/,/rudern/,/latzug/,null,/klimmz[uü]g|dead hang/,/bauch/,/rad\b|laufband|crosstrainer|ergometer/];
const gymRank=n=>{n=n.toLowerCase();const i=GYM_ORDER.findIndex(r=>r&&r.test(n));return i<0?-1:i};

/* ---------- Text zerlegen ---------- */
const trGross=t=>t?t[0].toUpperCase()+t.slice(1):t;
const trSauber=t=>{t=String(t||"").trim().replace(/^[·,;–\s]+/,"").replace(/[;,\s]+$/,"");return/\d\.\d{1,2}\.$/.test(t)?t:t.replace(/[.;,\s]+$/,"")};
const TR_ABK=/(?:^|[\s(])(?:[Cc]a|[Mm]ax|mind|bzw|ggf|inkl|evtl|vs|usw|z|B|u|a)$/;
const TR_WEITER=/^(?:Satz|Woche|Einheit|Runde|Steigerung|Gehpause|Trab|Pause)/;
/* Klammertiefe je Zeichen; bei unvollständigen Klammern zählt keine */
function trTiefe(s){const o=[];let k=0,ok=true;for(const c of s){if(c==="(")k++;o.push(k);if(c===")"){k--;if(k<0){ok=false;k=0}}}return ok&&k===0?o:o.map(()=>0)}
function trTrenne(s,sep){const D=trTiefe(s),L=[];let a=0;for(let i=0;i<s.length;i++)if(D[i]===0&&s.startsWith(sep,i)){L.push(s.slice(a,i));i+=sep.length-1;a=i+1}L.push(s.slice(a));return L.map(x=>x.trim()).filter(Boolean)}
/* Sätze: Punkt + Leerzeichen + Großbuchstabe/Ziffer, aber nicht nach „ca.“, „max.“ oder „3. Satz“ und nicht in Klammern */
function trSaetze(s){s=String(s||"");const D=trTiefe(s),L=[];let a=0;
 for(let i=0;i<s.length-2;i++)if(/[.!?]/.test(s[i])&&D[i]===0&&/\s/.test(s[i+1])&&/[A-ZÄÖÜ0-9„]/.test(s[i+2])&&!(s[i]==="."&&(TR_ABK.test(s.slice(a,i))||(/(?:\d|Sek|Min)$/.test(s.slice(a,i))&&TR_WEITER.test(s.slice(i+2)))))){L.push(s.slice(a,i+1));a=i+2}
 L.push(s.slice(a));return L.map(x=>x.trim()).filter(Boolean)}

/* ---------- Beschreibung sortieren ---------- */
const TR_SETS=/\d+(?:–\d+)?\s*×(?:\s*\d+(?:–\d+)?)?(?:\s*(?:Sek\.?|Min\.?|s)(?![a-zäöü]))?(?:\s+je\s+Seite)?/;
const TR_CARDIO=/\b(Rad|Laufband|Crosstrainer|Ergometer)\b/;
const TR_CACHE=new Map();
function trTeile(desc,gym){const ck=(gym?"g":"l")+desc;let r=TR_CACHE.get(ck);if(!r){r=trLesen(String(desc||""),gym);if(TR_CACHE.size>80)TR_CACHE.clear();TR_CACHE.set(ck,r)}return r}
function trLesen(desc,gym){
 const R={items:[],text:[],danach:[],haus:[],stopp:[],weg:[]};let hausOffen=false,band=null;
 const uebung=(name,sets,info,rang)=>{name=trGross(trSauber(name).replace(/\s+je$/,""));const x={name,sets:trSauber(sets),info:trSauber(info),rang};R.items.push(x);return x};
 /* Ausdauer am Gerät: Name = Gerät, Dauer als Angabe, Rest als aufklappbare Info */
 const cardio=t=>{const g=t.match(TR_CARDIO)[1],m=t.match(/\d+(?:–\d+)?\s*Min\b\.?/);if(!m)return false;const start=/^Start\b/i.test(t);
  let rest=t.replace(/^Start:?\s*/i,"").replace(/^danach\s+/i,"").replace(m[0],"").replace(new RegExp("\\s*(?:auf dem\\s+)?"+g+":?"),"").replace(/^[\s:,]+/,"").replace(/:?\s{2,}/g," ").trim();
  const kurz=(rest.match(/^\(?(?:(?:sehr |ganz )?locker)/i)||[""])[0].replace("(","");if(kurz)rest=rest.slice(rest.indexOf(kurz)+kurz.length);
  const klammer=rest.match(/^\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
  const x=uebung(start?g+" zum Aufwärmen":g,trSauber(m[0])+(kurz?", "+kurz:""),klammer?klammer[1]:rest.trim().replace(/^\(([^()]*)\)[;,]?\s*/,"$1, "),start?-3:undefined);if(g==="Laufband")band=x;return true};
 /* eine Übung „Name 3×10 Zusatz“; false = keine Übung */
 const eine=t=>{t=trSauber(t).replace(/^danach\s+/i,"");if(!t)return true;
  if(TR_CARDIO.test(t)&&cardio(t))return true;
  const m=t.match(TR_SETS);if(m&&m.index>0){const name=t.slice(0,m.index).trim(),info=t.slice(m.index+m[0].length);if(name.length>45||/[%;→]|\bca\b/.test(name))return false;
   const teile=name.replace(/\s+je$/,"").split(/\s*\/\s*|,\s+/),rs=teile.map(gymRank);
   if(teile.length>1&&rs.every(r=>r>=0)&&new Set(rs).size===teile.length)teile.forEach(x=>uebung(x,m[0],info));else uebung(name,m[0],info);return true}
  if(!m&&t.length<=32&&gymRank(t)>=0&&!/→|:|^Phase|\bkein/i.test(t)){const k=t.match(/^(.*?)\s+(\d+(?:–\d+)?\s+Sätze)$/);uebung(k?k[1]:t,k?k[2]:"","");return true}
  return false};
 const segment=t=>{t=trSauber(t);if(!t)return;
  t=t.replace(/^Finisher(?::\s*|\s+)/i,"");
  let m=t.match(/^Superset\s+(.+?)\s+je\s+(.+)$/i);if(m){uebung(m[1],"Superset, je "+m[2],"");return}
  if(TR_CARDIO.test(t)&&cardio(t))return;
  m=t.match(/^([^:(]{1,45})(?:\([^)]*\))?:\s*(.+)$/);
  if(m){const L=trTrenne(m[2],", ");
   if(/^Rumpf/i.test(m[1])&&TR_SETS.test(m[2])){const x=uebung(/Rumpf/.exec(m[1])[0],"","");x.teile=L;return}
   if(/Block$|^Superset$/i.test(m[1].trim()))t=m[2];else if(!TR_SETS.test(m[2])){R.text.push(t);return}}
  const L=trTrenne(t," + ").flatMap(x=>{const k=trTrenne(x,", ");return k.length>1&&k.every(y=>TR_SETS.test(y))?k:[x]});
  const n=R.items.length;if(!L.every(eine)){R.items.length=n;R.text.push(t)}};
 let rest=desc,zus="";const z=rest.search(/(?:^| · )Zusatz: /);if(z>=0){zus=rest.slice(z).replace(/^(?: · )?Zusatz: /,"");rest=rest.slice(0,z)}
 for(let s of trSaetze(rest)){let m;
  if(m=s.match(/^Gestrichen:\s*(.+)$/i)){R.weg.push(...trTrenne(m[1],", ").map(trSauber));hausOffen=false;continue}
  if(m=s.match(/^(Abbruch|Abbrechen|Verkürzen)([^:]{0,60}):\s*(.+)$/i)){const zu=m[2].replace(/^\s*\/\s*/,"").trim();R.stopp.push(trGross(trSauber(m[3]).replace(/\s*→\s*(?:aufhören|beenden)$/,""))+(zu&&!/→/.test(m[3])?" → "+zu:""));continue}
  if(/^(?:Vorläufig:\s*)?(?:Nacht|Ampel)\s+(?:knapp\s+)?(?:grün|gelb|rot)\s*→/i.test(s))continue;
  if(/^Zwick/i.test(s)){if(band)band.info=[band.info,trSauber(s)].filter(Boolean).join(". ");else R.stopp.push(trSauber(s));continue}
  if(m=s.match(/^(?:Handstand\s+|Optional\s+)?zu Hause\b:?\s*(.+)$/i)){hausOffen=true;const k=trTrenne(m[1]," – "),kopf=k.length>1?k.shift():"";if(kopf)R.haus.push({kopf:trSauber(kopf)});
   const kl=!kopf&&m[1].match(/^([^()]+)\((.*×.*)\)\.?$/);if(kl){R.haus.push({kopf:trSauber(kl[1])},...kl[2].split(/, | · /).map(trSauber));continue}trTrenne(k.join(" – ")," · ").forEach(x=>R.haus.push(trSauber(x)));continue}
  if(hausOffen&&(m=s.match(/^Danach Calisthenics:\s*(.+)$/i))){R.haus.push(trSauber(m[1]));continue}
  hausOffen=false;
  if(!gym){if((m=s.match(/^Danach\s+(.+)$/i))&&TR_SETS.test(m[1]))trTrenne(m[1]," + ").forEach(x=>R.danach.push(trSauber(x)));else R.text.push(trSauber(s.replace(/^Vorläufig:\s*/i,"")));continue}
  s=s.replace(/^Vorläufig:\s*/i,"");trTrenne(s," · ").forEach(segment)}
 if(zus){if(gym&&TR_CARDIO.test(zus)){const n=trSaetze(zus);if(!cardio(trSauber(n[0])))R.text.push(trSauber(n[0]));else if(n.length>1){const x=R.items[R.items.length-1];x.info=[x.info,...n.slice(1).map(trSauber)].filter(Boolean).join(". ")}}else R.danach.push(trSauber(zus))}
 /* Klimmzüge, Negative und Test sind eine Station; ein zweites Laufband (Plan + Zusatz) wird zusammengelegt */
 const K=R.items.filter(x=>/^klimmz/i.test(x.name));
 if(K.length>1){const g={...K[0],name:"Klimmzüge",sets:"",info:"",teile:K.map(x=>[x.name.replace(/^Klimmzug-/i,""),x.sets,x.info&&`(${x.info.replace(/^\((.*)\)$/,"$1")})`].filter(Boolean).join(" "))};
  R.items.splice(R.items.indexOf(K[0]),1,g);R.items=R.items.filter(x=>x===g||!K.includes(x))}
 const U=R.items.filter(x=>!x.teile&&/^(?:bird dog|dead bug|seitstütz|plank|hollow hold|glute bridge)/i.test(x.name));
 if(U.length>1){const g={...U[0],name:"Rumpf",sets:"",info:"",teile:U.map(x=>[x.name,x.sets,x.info].filter(Boolean).join(" "))};R.items.splice(R.items.indexOf(U[0]),1,g);R.items=R.items.filter(x=>x===g||!U.includes(x))}
 const nul=GYM_ORDER.indexOf(null),seen=new Set();
 R.items=R.items.filter(x=>{x.key=x.name.toLowerCase().replace(/\s+/g," ");if(seen.has(x.key))return false;seen.add(x.key);return true});
 R.items.forEach((x,i)=>{x.i=i;x.info=x.info.replace(/^\(([^()]*)\)$/,"$1");const r=gymRank(x.name),frueh=/zu Beginn|\bfrisch\b/i.test(x.info+(x.teile||[]).join(" "));x.r=x.rang!=null?x.rang:frueh?-2:r<0?nul:r});
 R.items.sort((a,b)=>a.r-b.r||a.i-b.i);R.text=R.text.map(trGross);return R}
/* Einheit an flexiblen Tagen: Der Plan sagt „flex“, die Anpassung schlägt aber Gym oder Lauf vor */
/* Titel ohne Symbol und ohne „(30 Min)“, das steht schon in der Zeile darunter */
const trTitel=p=>{const t=String(p.title||"").replace(/^\S+\s/,"");return p.dur?t.replace(new RegExp(`\\s*\\(${p.dur} Min\\)`),""):t};
const planArt=p=>!p?"":p.type!=="flex"?p.type:/\bGym\b|Kraft/i.test(p.title||"")?"gym":"flex";

/* ---------- Darstellung ---------- */
const trListe=L=>`<ul class="trl">${L.map(x=>x&&x.kopf?`<li class="k">${h(x.kopf)}</li>`:`<li>${h(x)}</li>`).join("")}</ul>`;
const trBlock=(t,L)=>L.length?`<p class="trt">${t}</p>${trListe(L)}`:"";
const trKlapp=(t,inner,open)=>inner?`<details class="more"${open?" open":""}><summary>${t}${ic("chev")}</summary><div class="trb">${inner}</div></details>`:"";
const gymDone=d=>new Set((C.gym||{})[d]||[]);
const TR_AUF=new Set();
/* Lange Listen starten zugeklappt (Wunsch von Jonas, 28.12.2026). Aufgeklapptes bleibt offen, auch wenn die Seite nach dem Abhaken neu gezeichnet wird. */
const TR_OFFEN=new Set();
const trListKlapp=(k,t,inner)=>inner?`<details class="more" data-trl="${h(k)}"${TR_OFFEN.has(k)?" open":""}><summary><span>${t}</span>${ic("chev")}</summary><div class="trb">${inner}</div></details>`:"";
/* Anzahl erledigter Übungen, nur echte Übungen */
function gymStand(d,desc){const D=gymDone(d),L=trTeile(desc,true).items;return{n:L.filter(x=>D.has(x.key)).length,g:L.length}}
function gymCheck(d,desc){const T=trTeile(desc,true),{items}=T;if(!items.length)return"";const D=gymDone(d),{n}=gymStand(d,desc);
 return trListKlapp("ueb|"+d,`Übungen <small class="mute">${!n&&d!==TODAY()?items.length:(n===items.length?"alle":n+" von "+items.length)+" erledigt"}</small>`,`<div class="gprog" aria-hidden="true"><i style="width:${Math.round(n/items.length*100)}%"></i></div>
 <div class="gl">${items.map(x=>{const on=D.has(x.key),k=d+"|"+x.key,auf=TR_AUF.has(k),info=gwKeys(x.name).length?gwOhneKg(x.info):x.info,sub=x.teile?x.teile.join(" · "):x.sets;
  return`<div class="gxr"><button class="gx${on?" on":""}" data-gym="${h(k)}"><i>${on?ic("check"):""}</i><span><b>${h(x.name)}</b>${sub?`<small>${h(sub)}</small>`:""}</span></button>${gwChip(d,x,desc)}${info?`<button class="gxi${auf?" on":""}" data-gxi="${h(k)}" aria-expanded="${auf}" aria-label="Hinweis zu ${h(x.name)}">${ic("chev")}</button><p class="gxt"${auf?"":" hidden"}>${h(trGross(info))}</p>`:""}${gwFeld(d,x,desc)}</div>`}).join("")}</div>`)+trHinweise(T)}
function trHinweise(T){const a=trBlock("So geht’s",T.text)+trBlock("Danach",T.danach)+trBlock("Abbrechen, wenn",T.stopp)+trBlock("Heute weggelassen",T.weg);
 const kopf=T.haus.find(x=>x&&x.kopf),min=kopf&&(kopf.kopf.match(/\d+\s*Min/)||[])[0];return trKlapp("Hinweise",a)+trKlapp("Zu Hause"+(min?` <small class="mute">${min}</small>`:""),T.haus.length?trListe(T.haus):"")}
/* Inhalt einer Einheit: Gym als Checkliste, alles andere kurz mit aufklappbaren Hinweisen */
function trInhalt(d,p){if(!p||!p.desc)return"";if(planArt(p)==="gym"&&trTeile(p.desc,true).items.length)return gymCheck(d,p.desc);
 const T=trTeile(p.desc,false),[erst,...rest]=T.text;return(erst?`<p class="tre">${h(erst)}.</p>`:"")+trHinweise({...T,text:rest})}

/* ---------- Begründung einer Anpassung ---------- */
const TR_WERT=/^(?:nur |aber )?(?:HRV|Ruhepuls|Schlafpuls|Schlaf-HF|Schlaf\b|Body Battery|Score|Einschlafen|7-Tage-Schnitt)/;
function trGrund(txt){const R={ampel:null,werte:[],paare:[]};let s=String(txt||"").trim();
 const a=s.match(/(?:Ampel|Nacht)\s+(?:knapp\s+)?(grün|gelb|rot)|^Knapp (grün)|→ Ampel (grün|gelb|rot)/i);if(a)R.ampel={"grün":"g",gelb:"y",rot:"r"}[(a[1]||a[2]||a[3]).toLowerCase()];
 for(const satz of trSaetze(s))for(let t of trTrenne(satz,"; ")){
  t=trSauber(t);const w=[];
  /* „Ampel grün (Werte)“ / „Ampel rot: Werte …“ → Ampel raus, Werte einsammeln */
  t=t.replace(/^(?:Ampel|Nacht)\s+(?:knapp\s+)?(?:grün|gelb|rot)\s*(?:\(([^()]*(?:\([^()]*\)[^()]*)*)\))?\s*[:.,]?\s*/i,(m,k)=>{if(k)w.push(...trTrenne(k,"; ").flatMap(y=>trTrenne(y,", ")));return""}).replace(/^Knapp grün:\s*/i,"");
  /* „60 → 55 Min“ ist eine Änderung, keine Folge */
  t=t.replace(/(\d+) → (?=\d+\s*(?:Min|km)\b)/g,"von $1 auf ");const p=trTrenne(t," → "),folge=p.length>1?p.pop():"",grund=[];
  trTrenne(p.join(" → "),", ").forEach(x=>(TR_WERT.test(x)?w:grund).push(x));
  R.werte.push(...w.map(trSauber));
  const g=trSauber(grund.join(", ")).replace(/^(?:→|aber)\s*/i,""),f=trSauber(folge).replace(/^Ampel (?:grün|gelb|rot),?\s*/i,"");
  if(f)R.paare.push({f:trGross(f),g:trGross(g)});else if(g)R.paare.push({f:"",g:trGross(g)})}
 return R}
const TR_AMPEL={g:"Erholung gut",y:"Erholung mittel",r:"Erholung schlecht"};
/* Nachtwerte aus den Garmin-Daten gegen den eigenen Schnitt (28 Tage), immer gleich aufgebaut */
function trNacht(d){const r=gzDay(d),z=[],b=f=>gzBaseAt(f,d);
 const add=(l,v,base,a,f)=>{if(v!=null)z.push(`<div class="${a}"><span>${l}</span><b>${f(v)}</b>${base!=null?`<small>sonst ${f(base)}</small>`:""}</div>`)};
 const rel=(v,base,s)=>base==null?"":(v-base)/base*s;let x,q;
 if((x=r.sleep_s)!=null)add("Schlaf",x,b("sleep_s"),x>=7*3600?"g":x>=6*3600?"y":"r",v=>gzHm(v));
 if((x=r.rhr)!=null){q=b("rhr");add("Ruhepuls",x,q,q==null?"":x-q<2.5?"g":x-q<3.5?"y":"r",v=>n0(v))}
 if((x=r.hrv)!=null){q=rel(x,b("hrv"),1);add("HRV",x,b("hrv"),q===""?"":q>=-.1?"g":q>=-.2?"y":"r",v=>n0(v))}
 if((x=r.bb_sleep_gain)!=null){q=rel(x,b("bb_sleep_gain"),1);add("Batterie",x,b("bb_sleep_gain"),q===""?"":q>=-.15?"g":q>=-.35?"y":"r",v=>"+"+n0(v))}
 return z.length?`<div class="trn">${z.join("")}</div>`:""}
const trPaare=L=>L.length?`<ul class="trp">${L.map(x=>`<li>${x.f?`<b>${h(x.f)}</b>${x.g?`<small>${h(x.g)}</small>`:""}`:h(x.g)}</li>`).join("")}</ul>`:"";
const trWeg=t=>h(String(t||"").replace(/^[^A-Za-zÄÖÜ0-9]+/,""));
/* Kasten „Angepasst“: Ampel, was vorher geplant war, Gründe aufklappbar. nacht = Nachtwerte dieses Tages dazu */
function trAnpassung(d,o={}){const A=umPlan().anp,x=((A&&A.items)||[]).filter(y=>y.date===d).pop();if(!x)return"";
 const G=trGrund(x.grund),v=x.vorher||{},gleich=v.title&&x.jetzt&&v.title===x.jetzt.title;
 return`<div class="tra"><div class="trk"><b>${ic("repeat")}${x.vorlaeufig?"Vorläufig angepasst":"Angepasst"}</b>${!x.vorlaeufig&&G.ampel?tone(G.ampel,TR_AMPEL[G.ampel]):""}</div>
 ${v.title&&!gleich?`<p class="trv">Geplant war: ${trWeg(v.title)}</p>`:""}${o.nacht&&!x.vorlaeufig?trNacht(d):""}
 ${trKlapp("Warum?",trPaare(G.paare)+(G.werte.length?`<p class="trt">Werte der Nacht</p>${trListe(G.werte)}`:""))}</div>`}
/* Karte „Einschätzung“: Fazit der täglichen Prüfung mit Nachtwerten */
function trFazit(){const A=C.anp||{};if(!A.fazit)return"";const G=trGrund(A.fazit),m=String(A.stand||"").match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{1,2}:\d{2}))?/),d=m?`${m[3]}-${m[2]}-${m[1]}`:TODAY();
 return`<div class="card"><h2>Einschätzung<small>${m?`${d===TODAY()?"heute":dm(d)}${m[4]?", "+m[4]+" Uhr":""}`:h(A.stand||"")}</small></h2>${G.ampel?tone(G.ampel,TR_AMPEL[G.ampel]):""}${trNacht(d)}${trPaare(G.paare)}
 ${trKlapp("Mehr dazu",(G.werte.length?`<p class="trt">Werte aus der Prüfung</p>${trListe(G.werte)}`:"")+`<p class="s mute" style="margin:8px 0 0">Der Plan wird jeden Mittag (Mo–Fr 12:00, Sa/So 11:00) an Schlaf, HRV, Ruhepuls und Body Battery angepasst. Die Art der Einheit bleibt gleich, Freitag bleibt Ruhetag, Samstag ist flexibel.</p>`)}</div>`}

document.addEventListener("toggle",ev=>{const x=ev.target,k=x.dataset&&x.dataset.trl;if(k){if(x.open)TR_OFFEN.add(k);else TR_OFFEN.delete(k)}},true);
/* Hinweis auf- und zuklappen, ohne die Seite neu zu zeichnen */
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-gxi]");if(!b)return;const k=b.dataset.gxi,auf=!TR_AUF.has(k),t=b.parentElement.querySelector(".gxt");
 if(auf)TR_AUF.add(k);else TR_AUF.delete(k);b.classList.toggle("on",auf);b.setAttribute("aria-expanded",auf);if(t)t.hidden=!auf});

(()=>{const s=document.createElement("style");s.textContent=`
.gxr{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center}.gxr .gx{grid-column:1/-1;grid-row:1}.gxr .gxi{grid-column:3;grid-row:1;z-index:1;width:44px;height:44px;margin-right:4px;border:0;background:none;color:var(--mute);display:grid;place-items:center;padding:0}
.gxr:has(.gxi) .gx{padding-right:52px}.gxr:has(.gwc) .gx{padding-right:92px}.gxr:has(.gwc):has(.gxi) .gx{padding-right:132px}.gxr .gwc{grid-column:2}.gxr:not(:has(.gxi)) .gwc{grid-column:2/4}.gxi .ic{width:16px;height:16px;transition:transform .2s}.gxi.on .ic{transform:rotate(90deg)}.gxt{grid-column:1/-1;margin:2px 12px 8px 50px;font-size:13.5px;line-height:1.45;color:var(--mute)}
.trb{padding-bottom:10px}.trb .gprog{height:6px;margin:0 0 8px}summary small{font-weight:400;font-size:13px;margin-left:4px}.trt{margin:10px 0 4px;font-size:13px;font-weight:600;color:var(--mute)}.trb>.trt:first-child{margin-top:0}
.trl{margin:0;padding-left:18px;display:grid;gap:4px;font-size:14px;line-height:1.45}.trl .k{list-style:none;margin-left:-18px;color:var(--mute)}.tre{margin:10px 0;font-size:15px;line-height:1.45}
.tra{margin-top:12px;padding:12px 14px 0;border-radius:14px;background:var(--fill,var(--grid))}.trk{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.trk b{display:inline-flex;align-items:center;gap:6px;font-size:14.5px;font-weight:600}.trk .ic{width:16px;height:16px}.trv{margin:6px 0 0;font-size:13.5px;color:var(--mute)}
.tra>:last-child:not(details){padding-bottom:12px}.tra details.more{margin-top:10px!important}
.trn{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.trn div{border-top:3px solid var(--line);padding-top:6px;min-width:0}.trn .g{border-color:var(--g)}.trn .y{border-color:var(--y)}.trn .r{border-color:var(--r)}.trn span,.trn small{display:block;font-size:12px;color:var(--mute);white-space:nowrap}.trn b{font-size:17px;font-weight:700;font-variant-numeric:tabular-nums}
.trp{list-style:none;margin:10px 0;padding:0;display:grid;gap:10px;font-size:14px;line-height:1.4}.trp b{display:block;font-weight:600}.trp small{display:block;font-size:13px;color:var(--mute);margin-top:1px}
.trf{margin:8px 0 0;font-size:13px;color:var(--mute)}`;document.head.appendChild(s)})();
