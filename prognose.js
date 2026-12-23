/* KingStats – Kachel „Marathon-Prognose“ im Reiter Training.
   Rechnung: mpkern.js (Kopie von src/js/58-marathon-kern.js, gleiche Methode wie im Laptop-Dashboard). */
function mpCard(){const st=GZ.full||C.store,plan=GZ.plan||C.plan;if(!st||!st.acts||typeof MP==="undefined")return"";
 if(!GZ.full&&typeof gzFull==="function")gzFull();
 /* nur neu rechnen, wenn sich Daten oder Tag geändert haben (Ansichtswechsel bleibt schnell) */
 const key=TODAY()+"|"+(st.synced||"")+"|"+(Array.isArray(st.acts)?st.acts.length:Object.keys(st.acts).length)+"|"+(GZ.plan?1:0)+"|"+((C.anp&&C.anp.stand)||"");
 let R=mpCard.k===key?mpCard.r:undefined;if(R===undefined){try{R=MP.calc({acts:st.acts,days:st.days||{},plan,anp:C.anp,today:TODAY()})}catch(e){return""}mpCard.k=key;mpCard.r=R}
 if(!R)return`<div class="card"><h2>Marathon-Prognose</h2><p class="s mute" style="margin:0">Keine passende harte Leistung in den letzten 180 Tagen (Lauf draußen ab 5 km mit Ø-Puls ≥ 150 oder schnellster 5-/10-km-Abschnitt).</p></div>`;
 const T=gzTime,dd=d=>new Date(d+"T12:00:00").toLocaleDateString("de-DE",{day:"numeric",month:"numeric"}),pc=x=>n1(Math.abs(x*100)).replace(/^(\d+),0$/,"$1"),sg=x=>(x<0?"−":"+")+pc(x)+" %",ex=x=>x.toFixed(2).replace(".",","),km=d=>n1(d)+" km",kg=x=>n1(x)+" kg",si=x=>(x<0?"−":"+")+Math.round(Math.abs(x*100))+" %";
 const hm=s=>{const m=Math.round(s/60);return Math.floor(m/60)+":"+String(m%60).padStart(2,"0")},pr=x=>Math.round(x*100)+" %";
 const D=R.day,n=R.now,S=D&&(D.cur||D.full),row=(l,v)=>`<div class="cmp"><span>${l}</span><b>${v}</b></div>`;
 const tn=!S||S.p4==null?null:S.p4>=.6?"g":S.p4>=.3?"y":"r",wd=!tn?"":tn==="g"?"Sub-4 wahrscheinlich":tn==="y"?"Sub-4 offen":"Sub-4 unwahrscheinlich";
 let o=`<div class="card"><h2>Marathon-Prognose<small>${D?"noch "+D.weeks+" Wochen":""}</small></h2><div class="gzks" style="grid-template-columns:1fr 1.3fr">`;
 o+=gzK("Heute",hm(n.t),"h","wenn heute Rennen wäre");
 if(D)o+=gzK("Renntag "+dd(D.race),hm(S.t),"h",D.cur?"wenn du so weitermachst":"bei vollem Plan",tn,wd);
 o+=`</div>`;
 if(D){
  /* zwei Wege nebeneinander: wie zuletzt oder voller Plan */
  const weg=(l,sub,x)=>`<tr><th>${l}<small>${sub}</small></th><td><b>${hm(x.t)}</b></td><td>${pr(x.p415)}</td><td>${pr(x.p4)}</td></tr>`;
  o+=`<table class="mpt"><thead><tr><th></th><td>Zeit</td><td>unter 4:15</td><td>unter 4:00</td></tr></thead><tbody>${D.cur?weg("Weiter wie zuletzt",`${pr(R.q)} der geplanten km`,D.cur):""}${weg("Voller Plan ab jetzt","jede Laufeinheit",D.full)}</tbody></table>`;
  /* nächster Schritt: der erste geplante Lauf der nächsten 14 Tage, der länger ist als zuletzt, mit Anpassungen */
  let nl=null;for(let k=0;k<=14;k++){const d=EK.add(TODAY(),k),p=planDay(d);if(p&&p.type!=="rest"&&+p.km>0&&planArt(p)!=="gym"&&+p.km>R.ld.L){nl={d,km:+p.km};break}}
  if(R.ld.L<28)o+=`<p class="s" style="margin:12px 0"><b>Was am meisten bringt: länger laufen.</b> Dein längster Lauf der letzten 6 Wochen war ${km(R.ld.L)}, im Schnitt waren es ${km(R.ld.V)} pro Woche.${nl?` Nächster Schritt: ${tdLong(nl.d)}, ${km(nl.km)}.`:""}</p>`}
 /* alles Weitere eingeklappt: was einfließt, Hebel, Verlauf, alle Werte */
 const mi=x=>{const m=Math.round(x/60);return m===0?"0 Min":(m<0?"−":"+")+Math.abs(m)+" Min"},klapp=(t,inner,k="")=>`<details class="more"${k}><summary>${t}${ic("chev")}</summary>${inner}</details>`;
 if(D){const Z=D.teile,H=D.hebel,z=(l,sub,v)=>`<div class="cmp"><span>${l}<small class="mute" style="display:block">${sub}</small></span><b style="white-space:nowrap">${v}</b></div>`;
  o+=klapp("Was alles einfließt",`<p class="s mute" style="margin:0 0 4px">So entsteht die ${hm(S.t)} für den Renntag:</p>`
   +z("Dein Tempo",`${km(S.ref.d)} in ${T(S.ref.t)} am ${dd(S.ref.date)}, mit perfekter Ausdauer`,hm(Z.tempo))
   +z("Lange Läufe",`bis April erreichbar: ${km(S.L)}, ideal sind 32 km`,mi(Z.lang))
   +z("Wochenumfang",`bis April erreichbar: ${km(S.V)}, ideal sind 55 km`,mi(Z.umfang))
   +(R.P.off?z("Dein letzter Marathon",`${T(R.P.m.min*60)} am ${dd(R.P.m.date)}, ${R.P.off>0?"langsamer":"schneller"} als dein Tempo erwarten ließ`,mi(Z.eigen)):"")
   +(R.wNow?z("Gewicht",`${kg(R.wNow)} jetzt${Z.wRef?`, ${kg(Z.wRef)} am ${dd(S.ref.date)}`:""}`,mi(Z.gewicht)):"")
   +`<p class="s mute" style="margin:10px 0">Für „heute“ kommen Trainingspausen, VO₂max der Uhr, Schlaf, HRV, Ruhepuls und der Pulsanstieg im langen Lauf dazu. Regelmäßigkeit und zu schnelle Steigerung ändern nur die Chancen, nicht die Zeit. Das Wetter in Hamburg ist Ende April meist kühl (um 9 °C) und passt gut zum Laufen. Ein heißer Tag würde Zeit kosten.</p>`);
  const heb=[[H.q2>H.q+.01?`Mehr vom Plan laufen`:"",`${pr(H.q2)} statt ${pr(H.q)} der geplanten km`,H.mehr],[H.kg?`${H.kg} kg leichter`:"",R.wNow?`${n1(R.wNow-H.kg)} statt ${n1(R.wNow)} kg, langsam und ohne Einbußen im Training`:"",H.leichter],[H.q2>H.q+.01&&H.kg?"Beides zusammen":"","",H.beides]].filter(x=>x[0]&&x[2]>=30);
  if(heb.length)o+=klapp("Was dich schneller macht",heb.map(x=>z(x[0],x[1],mi(-x[2]))).join("")+`<p class="s mute" style="margin:10px 0">Gerechnet gegen die ${hm(S.t)}, jeweils bis zum Renntag durchgehalten.</p>`);
  o+=klapp("Verlauf",`<div class="mpv">${mpCard.v&&mpCard.vk===key?mpCard.v:""}</div>`,` data-mpv="1"`)}
 o+=`<details class="more"><summary>Alle Werte und Rechenweg${ic("chev")}</summary>`;
 if(D){o+=row("Bei halbem Plan",hm(D.half.t));o+=row("Ankommen",D.finish);
  if(D.need10)o+=row("Sub-4 braucht im Februar-Test",`10 km in ${T(D.need10)}`)}
 /* was gerade reinspielt */
 const pause=n.G.filter(x=>x.rest>.001);
 let f=`<p class="s mute" style="margin:14px 0 2px">Was gerade reinspielt</p>`;
 f+=row("Basis",`${km(n.e.d)} in ${T(n.e.t)} · ${dd(n.e.date)}`);
 f+=row("Pausen",pause.length?sg(n.dan-1):"kein Abschlag");
 if(R.wNow&&n.wRef)f+=row("Gewicht",`${kg(R.wNow)} <small class="mute">(${dd(n.e.date)}: ${kg(n.wRef)})</small> ${sg(n.wf-1)}`);
 f+=row("VO₂max (Uhr)",R.watch?`${n1(R.watch.v)}${n.vv?` <small class="mute">(${dd(n.vv.ref.d)}: ${n1(n.vv.ref.v)})</small>`:""}`:`<small class="mute">kommt mit dem nächsten Sync</small>`);
 f+=row("Erholung 7 Tage",R.rec.flags.length?`${h(R.rec.flags.join(", "))} +${R.rec.flags.length} %`:"gut, kein Abschlag");
 f+=row("Lange Läufe",`${km(R.lr.L6)} <small class="mute">längster, 6 Wo.</small> · ${R.lr.n20}× ≥ 20 km`);
 if(R.q!=null)f+=row("Trainingsquote 4 Wochen",`${pr(R.q)} <small class="mute">(${km(R.kmI)} von ${km(R.kmP)})</small>`);
 f+=row("Konstanz",`${R.streak} ${R.streak===1?"Woche":"Wochen"} in Folge ≥ 70 % Plan`);
 f+=row("Umfang-Anstieg",`${R.ramp.risk?"zu schnell – Wade schonen":"im Rahmen"} <small class="mute">${n1(R.ramp.k7)} / Ø ${n1(R.ramp.k21)} km</small>`);
 const tr=R.trend,df=(a,b,d=0)=>a&&b?` <small class="mute">(${a-b<0?"−":"+"}${d?n1(Math.abs(a-b)):n0(Math.abs(a-b))})</small>`:"";
 if(tr.rhr||tr.hrv)f+=row("Ruhepuls · HRV (2 Wo.)",`${tr.rhr?n0(tr.rhr):"–"}${df(tr.rhr,tr.rhr0)} · ${tr.hrv?n0(tr.hrv):"–"}${df(tr.hrv,tr.hrv0)}`);
 const dl=R.drift.last;f+=row("Pulsanstieg langer Lauf",dl?`${si(dl.dec)} <small class="mute">(${km(dl.km)}, ${dd(dl.date)}${R.drift.recent?"":", älter als 60 Tage"})</small>`:`<small class="mute">kommt mit den nächsten Syncs</small>`);
 if(R.mpt)f+=row("Marathon-Tempo-Check",`${km(R.mpt.km)} in ${gzPace(R.mpt.pace/60*R.mpt.km,R.mpt.km)}/km <small class="mute">(${dd(R.mpt.date)}${R.mpt.goalPace?`, Ziel ${gzPace(R.mpt.goalPace/60,1)}`:""})</small>`);
 if(R.ec||R.tm)f+=row("Laufökonomie",[R.ec?`draußen ${si(R.ec.d)}`:"",R.tm?`Band ${si(R.tm.d)}`:""].filter(Boolean).join(" · "));
 o+=f;
 /* Erklärung mit den echten Zahlen */
 const pts=[`<b>Basis:</b> beste harte Leistung der letzten 180 Tage draußen – ${km(n.e.d)} in ${T(n.e.t)} am ${dd(n.e.date)} (${h(n.e.src)}). Laufband zählt hier nicht, weil die Distanz dort ungenau ist.`,
  `<b>Ausdauer:</b> Zeit × (42,195 km / Distanz)<sup>e</sup>. e hängt am längsten Lauf (6 Wochen, jetzt ${km(R.ld.L)}) und am Wochenumfang (4 Wochen, jetzt ${km(R.ld.V)}): 1,06 bei ≥ 32 km und ~55 km/Woche, bis 1,15. Jetzt ${ex(R.eNow)}${R.P.off?`, davon ${R.P.off>0?"+":""}${ex(R.P.off)} aus deinem Marathon am ${dd(R.P.m.date)} (${T(R.P.m.min*60)}): Der war langsamer, als deine kurzen Läufe davor erwarten ließen – halb gewichtet, weil ein Rennen stark von Wetter und Tagesform abhängt`:""}.`,
  `<b>Form seit der Basis</b> – der vorsichtigere Wert zählt: (a) Pausen nach Jack Daniels (2 Wochen ≈ 3 %, 3 Wochen ≈ 4,5 %, 4 Wochen ≈ 6,5 %; baut sich ab, je länger und mehr du wieder läufst)${pause.length?` – bei dir ${pause.map(x=>`${x.g} Tage ab ${dd(x.s)} noch +${pc(x.rest)} %`).join(", ")}`:""}, mal Gewicht (je 1 % mehr Körpergewicht ≈ 0,75 % mehr Zeit); oder (b) der Rückgang deiner VO₂max laut Uhr, die Gewicht und Form schon enthält.`,
  `<b>Erholung</b> (nur „heute“): je +1 % bei Schlaf unter 6,5 h im Schnitt, HRV unter deinem Normalbereich oder Ruhepuls 3 Schläge über deiner Basis.`];
 if(D)pts.push(`<b>Renntag:</b> gleiche Rechnung mit dem Plan-Peak (${km(D.pl.L)} langer Lauf, ca. ${km(D.pl.V)} pro Woche vor dem Taper): voll, halb und so, wie du in den letzten 4 Wochen tatsächlich trainiert hast (gelaufene km inkl. Laufband gegen die geplanten km inkl. Anpassungen). Gerechnet wird höchstens mit dem, was sich von deinem heutigen Stand aus aufbauen lässt: +2,5 km beim langen Lauf und +3 km Wochenumfang je Aufbauwoche, jede 4. Woche ist Entlastung. Das sind Annahmen. Bei vollem Plan kommst du so auf ${km(D.full.L)} und ${km(D.full.V)} pro Woche. Pausen gelten bis dahin als aufgeholt, dein Gewicht von heute bleibt drin – jedes kg weniger bis April spart rund ${Math.round(S.t*.0075/((R.wNow||80)/100)/60)} Min. Die Chancen beruhen auf einer Streuung von ±${pc(D.sd)} (wird kleiner, je näher das Rennen).`);
 if(R.watch)pts.push(`<b>Zum Vergleich die Uhr:</b> Aus VO₂max ${n1(R.watch.v)} ergäbe eine Rechnung wie bei Garmin etwa ${hm(R.watch.t)}. Das setzt voraus, dass deine Ausdauer perfekt zum Marathon passt – dafür fehlen lange Läufe und Umfang. Darum nutzt die Kachel die VO₂max nur als Formverlauf.`);
 pts.push(`<b>Konstanz</b> (Wochen in Folge mit ≥ 70 % der geplanten Lauf-km) macht die Renntag-Spanne enger, ein zu schneller <b>Belastungsanstieg</b> (7 Tage mehr als 1,5× der Schnitt davor oder langer Lauf mehr als 30 % länger als bisher) macht sie breiter – das ist das Verletzungsrisiko für Wade und Sehnen.`,
  `<b>Ruhepuls und HRV</b>: Trend der letzten 2 Wochen gegen die 4 Wochen davor, zur Einordnung. Sinkender Ruhepuls und steigende HRV sprechen für bessere Grundform.`,
  `<b>Marathon-Tempo-Check:</b> Lange Läufe ab 16 km zählen als Basis auch ohne hohen Puls, weil sie am nächsten am Marathon sind – ein langer Lauf im Zieltempo wiegt dadurch automatisch schwer. `,
  `<b>Pulsanstieg im langen Lauf</b> (aerobe Entkopplung): Der Sync holt für Läufe ab 12 km die Kilometer-Zeiten aus der Garmin-Datei. Verglichen wird Tempo pro Herzschlag in der zweiten gegen die erste Hälfte (ohne die ersten 2 km und ohne Gehpausen). Unter 5 % ist die Ausdauer stabil; darüber fällt der Puls-Tempo-Verlauf hinten ab – genau das passiert im Marathon ab km 30. Wirkt nur auf „heute“ und nur, wenn der Lauf höchstens 60 Tage alt ist: über 5 % → Exponent +0,02, über 10 % → +0,04, unter 3 % → −0,01.${R.drift.all.length>1?` Bisher: ${R.drift.all.slice(-4).map(x=>`${dd(x.date)} ${km(x.km)} ${si(x.dec)}`).join(", ")}.`:""}`);
 pts.push(`<b>Ankommen:</b> Mit ${D?D.weeks+" Wochen":"genug Zeit"} und Plan ist das Finish ${D?D.finish:"realistisch"}, wenn der lange Lauf wächst – bis Ende März sollten es mindestens 28 km sein.`,
  `<b>Laufökonomie</b> (Meter pro Herzschlag, Gehrunden ausgenommen) nur zur Kontrolle: draußen gegen die Wochen vor der Pause, Laufband nur mit Laufband verglichen.`,
  `Nicht drin: Wetter, Strecke, Verpflegung, Krankheit. Eine Schätzung, keine Garantie – der 10-km-Test im Februar macht sie deutlich genauer.`);
 o+=`<details class="more"><summary>Wie wird das berechnet?${ic("chev")}</summary><ul class="s" style="margin:6px 0 0;padding-left:18px">${pts.map(x=>`<li style="margin:4px 0">${x}</li>`).join("")}</ul></details></details></div>`;
 return o}
/* Verlauf: dieselbe Rechnung für die letzten 9 Wochen, erst beim Aufklappen (jede Rechnung kostet Zeit) */
function mpVerlauf(){const st=GZ.full||C.store,plan=GZ.plan||C.plan,L=[],hm=s=>{const m=Math.round(s/60);return Math.floor(m/60)+":"+String(m%60).padStart(2,"0")};
 for(let k=8;k>=0;k--){const d=EK.add(TODAY(),-7*k);let t=null;try{const R=MP.calc({acts:st.acts,days:st.days||{},plan,anp:C.anp,today:d});if(R&&R.day&&R.day.cur)t=R.day.cur.t}catch(e){}L.push({d,t})}
 const V=L.filter(x=>x.t);if(V.length<3)return`<p class="s mute">Noch zu wenige Wochen für einen Verlauf.</p>`;
 const N=V[V.length-1],W=V.reduce((a,x)=>x.t>a.t?x:a),B=V.reduce((a,x)=>x.t<a.t?x:a),df=Math.round(W.t/60)-Math.round(N.t/60);
 return`${df>=3?`<p class="s" style="margin:0 0 8px"><b>${df} Minuten besser</b> als am ${dm(W.d)}</p>`:""}${gzLine(L.map(x=>x.t?x.t/60:null),{h:90})}${gzAxis(L.map(x=>x.d))}
 <div class="cmp"><span>Langsamste Prognose</span><b>${hm(W.t)} <small class="mute">${dm(W.d)}</small></b></div><div class="cmp"><span>Schnellste Prognose</span><b>${hm(B.t)} <small class="mute">${dm(B.d)}</small></b></div><div class="cmp"><span>Heute</span><b>${hm(N.t)}</b></div>
 <p class="s mute" style="margin:10px 0">Renntag-Zeit, wenn du so weitermachst. Tiefer ist schneller. Alle Wochen sind mit der heutigen Rechnung nachgerechnet.</p>`}
document.addEventListener("toggle",e=>{const d=e.target;if(!d.matches||!d.matches("[data-mpv]")||!d.open)return;const b=d.querySelector(".mpv");if(b&&!b.innerHTML)b.innerHTML=mpCard.v=mpVerlauf(),mpCard.vk=mpCard.k},true);
(()=>{const s=document.createElement("style");s.textContent=`.mpt{width:100%;border-collapse:collapse;margin:14px 0 0;font-size:14px;font-variant-numeric:tabular-nums}.mpt th{text-align:left;font-weight:500;padding:9px 0}.mpt th small{display:block;font-size:12.5px;font-weight:400;color:var(--mute)}.mpt td{text-align:right;padding:9px 0 9px 8px}.mpt thead td,.mpt thead th{font-size:12.5px;color:var(--mute);padding:0 0 4px 8px}.mpt tbody tr{border-top:1px solid var(--line)}.mpt td b{font-size:16px}`;document.head.appendChild(s)})();
