/* KingStats – Meilensteine mit Stufen (23.12.2026)
   Je Thema fünf Stufen (Bronze, Silber, Gold, Platin, Diamant) statt vieler einzelner Marken. Gemerkt wird auf dem Gerät in ern_erf:
   {"<Thema>-<Stufe 0…4>": Datum, "pb-<Thema>": Bestwert, _v: 2}. Eine erreichte Stufe bleibt, auch wenn der Wert später sinkt.
   Lauf-Bestwerte kommen aus dem vollständigen Garmin-Bestand (400 Tage); trimStore() legt sie als C.store.best ab, weil die App
   selbst nur 110 Tage behält. */
const STF=["Bronze","Silber","Gold","Platin","Diamant"];

/* ---------- Bestwerte aus dem vollen Bestand: {id:[Wert, Datum]} ---------- */
function bestOf(st){const B={},A=Object.values(st.acts||{}),lo=(k,v,d)=>{if(v>0&&(!B[k]||v<B[k][0]))B[k]=[v,d]},hi=(k,v,d)=>{if(v>0&&(!B[k]||v>B[k][0]))B[k]=[v,d]};
 let km=0,gym=0,rad=0;const gymT=new Set();
 for(const a of A){const t=a.type||"";
  if(/running/.test(t)&&a.km){km+=a.km;hi("lauf",a.km,a.date);
   /* Laufband-Zeiten sind geschätzt und zählen nicht als Bestzeit */
   if(!/treadmill|indoor/.test(t)){lo("t1",a.f1k,a.date);lo("t5",a.f5k,a.date);lo("t10",a.f10k,a.date);
    const s=(a.sp||[]).map(x=>x&&x[0]),f=(n,k)=>{const g=Math.floor(n),r=n-g;for(let i=0;i+g<=s.length;i++){const w=s.slice(i,i+g);if(w.every(x=>x>0)){const q=w.reduce((x,y)=>x+y,0);lo(k,q+r*(q/g),a.date)}}},z=(a.tot||a.min)*60;
    f(21.0975,"th");if(a.km>=21&&a.km<22.5)lo("th",z*Math.min(1,21.0975/a.km),a.date);if(a.km>=42.1)lo("tm",z*Math.min(1,42.195/a.km),a.date)}}
  else if(/strength|hiit/.test(t))gymT.add(a.date);
  else if(/cycling/.test(t)&&!/motor|indoor|virtual/.test(t))rad++}
 gym=gymT.size;if(km)B.km=[km,""];if(gym)B.gym=[gym,""];if(rad)B.rad=[rad,""];
 for(const d in st.days||{}){const x=st.days[d];hi("schritte",x.steps,d);hi("schlaf",x.sleep_score,d)}return B}

/* ---------- Themen ---------- */
const erfT=s=>{s=Math.round(s);const H=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,"0");return H?`${H}:${String(m).padStart(2,"0")}:${x}`:`${m}:${x}`},
 erfMin=m=>m*60,erfZ=(id,t,lv)=>({id,g:"Laufen",ic:"clock",t,lv:lv.map(erfMin),inv:1,f:erfT,u:lv[0]>=60?"Std.":"Min.",s:v=>`unter ${erfT(v).replace(/^(\d+:\d\d):00$/,"$1")}`});
const ERF=[
 {id:"streak",g:"Ernährung",ic:"flame",t:"Streak",lv:[7,30,100,200,365],u:"Tage",s:v=>`${v} Tage am Stück`},
 {id:"tage",g:"Ernährung",ic:"book",t:"Tagebuch",lv:[50,100,250,500,1000],u:"Tage",s:v=>`${n0(v)} Tage erfasst`},
 {id:"woche",g:"Ernährung",ic:"check",t:"Grüne Wochen",lv:[1,4,10,25,52],u:"Wochen",s:v=>v===1?"1 Woche komplett im Ziel":v+" Wochen komplett im Ziel"},
 {id:"kg",g:"Ernährung",ic:"scale",t:"Abgenommen",lv:[1,2,4,6,8],u:"kg",f:v=>n1(v),s:v=>`${v} kg unter Startgewicht`},
 {id:"wasser",g:"Ernährung",ic:"drop",t:"Wasserziel",lv:[1,7,30,100,200],u:"Tage",s:v=>v===1?"1 Tag mit 2 Litern":v+" Tage mit 2 Litern"},
 {id:"lauf",g:"Laufen",ic:"run",t:"Längster Lauf",lv:[10,15,21,30,42.1],u:"km",f:v=>n1(v),s:v=>v===21?"Halbmarathon":v>42?"Marathon":v+" km"},
 {id:"km",g:"Laufen",ic:"shoe",t:"Laufkilometer",lv:[100,250,500,1000,2000],u:"km",s:v=>`${n0(v)} km zusammen`},
 erfZ("t1","1 km",[6,5,4.5,4,3.5]),erfZ("t5","5 km",[30,27.5,25,22.5,20]),erfZ("t10","10 km",[65,60,55,50,45]),erfZ("th","Halbmarathon",[150,135,120,110,100]),erfZ("tm","Marathon",[300,270,240,225,210]),
 {id:"gym",g:"Alltag",ic:"gym",t:"Krafttraining",lv:[5,25,50,100,200],u:"Einheiten",s:v=>v+" Einheiten"},
 {id:"rad",g:"Alltag",ic:"bike",t:"Radfahrten",lv:[10,50,100,250,500],u:"Fahrten",s:v=>v+" Fahrten"},
 {id:"schritte",g:"Alltag",ic:"steps",t:"Schritte am Tag",lv:[10000,15000,20000,30000,40000],u:"Schritte",s:v=>`${n0(v)} an einem Tag`},
 {id:"schlaf",g:"Alltag",ic:"moon",t:"Schlafwert",lv:[80,85,90,95,98],u:"Punkte",s:v=>`${v} von 100 Punkten`}];
const erfF=(x,v)=>(x.f||n0)(v),erfHit=(x,v,i)=>v!=null&&v>0&&(x.inv?v<=x.lv[i]:v>=x.lv[i]-1e-6);

/* Werte je Thema: {id:[Wert, Datum]} – je Datenstand nur einmal gerechnet */
function erfWerte(){const T=TODAY();if(erfWerte.c&&erfWerte.rev===REV&&erfWerte.day===T)return erfWerte.c;
 const sk=render.sk||streaks(),W={...((C.store&&C.store.best)||{})};W.streak=[sk.best,""];W.tage=[sk.days||0,""];
 const w=Object.values(C.wasser||{}).filter(n=>n>=WZIEL).length;if(w)W.wasser=[w,""];
 try{const pts=wPoints(59),z=zielStart(pts);let kg=0,at="";
  /* 7-Tage-Schnitt mit mindestens 4 Messungen, damit ein einzelner leichter Tag nicht zählt */
  if(z&&z.w)for(const[d]of pts){if(d<z.d)continue;const L=pts.filter(([x])=>x<=d&&dDiff(x,d)<7);if(L.length<4)continue;const a=z.w-L.reduce((s,x)=>s+x[1],0)/L.length;if(a>kg){kg=a;at=d}}
  if(kg>0)W.kg=[kg,at]}catch(e){}
 /* Grüne Wochen: die letzten 8 lassen sich sicher bewerten, ältere bleiben gemerkt */
 try{const S=new Set(LS.get("erf_w",[])||[]),n=S.size;for(let k=1;k<=8;k++){const mo=EK.add(EK.monday(T),-7*k);let ok=true;for(let j=0;j<7&&ok;j++){const i=info(EK.add(mo,j));ok=i.full&&(i.grade==="g"||i.grade==="n")}if(ok)S.add(mo)}
  if(S.size>n)LS.set("erf_w",[...S]);if(S.size)W.woche=[S.size,""]}catch(e){}
 erfWerte.rev=REV;erfWerte.day=T;return erfWerte.c=W}

/* Stand eines Themas: Stufe −1…4, Wert, Fortschritt zur nächsten Stufe */
function erfStand(x,H,W){const w=W[x.id],v=w?w[0]:null;let l=-1;for(let i=0;i<5;i++)if(erfHit(x,v,i)||H[x.id+"-"+i]!==undefined)l=i;
 const nx=l<4?x.lv[l+1]:null,a=l>=0?x.lv[l]:x.inv?x.lv[0]*1.25:0,q=nx==null?1:v==null?0:Math.max(0,Math.min(1,(v-a)/(nx-a)));
 return{x,l,v,d:w?w[1]:"",nx,q}}
const erfListe=()=>{const H=LS.get("erf",{})||{},W=erfWerte();return ERF.filter(x=>x.id!=="wasser"||(C.profil||{}).wasser===true).map(x=>erfStand(x,H,W))};
function erfRest(s){if(s.nx==null)return"Höchste Stufe erreicht";const x=s.x,z=STF[s.l+1];if(s.v==null)return`${z}: ${x.s(s.nx)}`;
 return x.inv?`Noch ${erfT(s.v-s.nx)} schneller bis ${z}`:x.id==="kg"||x.id==="lauf"?`Noch ${n1(Math.max(.1,s.nx-s.v))} ${x.u} bis ${z}`:x.id==="schritte"||x.id==="schlaf"?`${z} ab ${n0(s.nx)}`:`Noch ${n0(Math.ceil(s.nx-s.v))} bis ${z}`}
const erfVal=s=>s.v==null?"offen":`${erfF(s.x,s.v)} ${s.x.u}`;

/* ---------- Prüfen und feiern ---------- */
function erfCheckLater(){clearTimeout(erfCheck.t);erfCheck.t=setTimeout(erfCheck,4000)}
function erfCheck(){clearTimeout(erfCheck.t);erfCheck.t=setTimeout(()=>{try{if(!C.store||!C.store.best||!C.profil||!Object.keys(C.months).length||status==="lädt"||erfCheck.rev===REV)return;
  if($("sheet").classList.contains("on")||$("drawer").classList.contains("on")||$("feier")||document.hidden)return void erfCheckLater();
  erfCheck.rev=REV;const have=LS.get("erf",null),still=!have||have._v!==2,W=erfWerte(),o=still?{_v:2}:{...have},neu=[];let ch=still;
  for(const x of ERF){const w=W[x.id];if(!w)continue;let best=-1;
   for(let i=0;i<5;i++)if(erfHit(x,w[0],i)&&o[x.id+"-"+i]===undefined){o[x.id+"-"+i]=still?w[1]||"":w[1]||TODAY();best=i;ch=true}
   const pb="pb-"+x.id,alt=o[pb],besser=x.inv&&(alt===undefined||w[0]<alt-.5);if(besser){o[pb]=w[0];ch=true}
   if(best>=0)neu.push({x,i:best,v:w[0]});else if(besser&&alt!==undefined)neu.push({x,i:-1,v:w[0],alt})}
  if(!ch||!LS.set("erf",o))return;
  /* Beim ersten Mal gilt alles Bisherige als bekannt; viele auf einmal (neue Daten geladen) werden still übernommen */
  if(!still&&neu.length&&neu.length<=3){neu.sort((a,b)=>a.i-b.i);feiern(neu[neu.length-1],neu.length-1)}}catch(e){errLog("Meilensteine: "+e.message,e.stack)}},1500)}
function feiern(n,mehr){const x=n.x,pb=n.i<0,f=document.createElement("div");f.id="feier";
 f.innerHTML=`<div class="fcd" role="dialog" aria-label="Meilenstein">${kfFeier(n)}${medal(x,pb?4:n.i,"big")}<small>${pb?"Neue Bestzeit":STF[n.i]}</small><b>${h(x.t)}</b><p>${pb?`${erfF(x,n.v)} ${x.u}, das sind ${erfT(n.alt-n.v)} schneller als bisher.`:`${x.inv?`Geschafft in ${erfF(x,n.v)}, das ist ${h(x.s(x.lv[n.i]))}`:h(x.s(x.lv[n.i]))+" geschafft"}.`}${mehr?` Dazu ${mehr} weitere${mehr>1?"":"r"}.`:""}</p>${kfNeuText(n)}<button class="btn p w" data-feierx="1">Weiter so</button></div>`;
 document.body.appendChild(f);requestAnimationFrame(()=>f.classList.add("on"));setTimeout(confetti,180)}

/* ---------- Anzeige ---------- */
const medal=(x,l,c)=>`<i class="md m${l}${c?" "+c:""}">${ic(x.ic)}</i>`;
/* Im Kalender: die sechs wichtigsten Themen, der Rest im Fenster */
function erfCard(){const L=erfListe(),n=L.reduce((a,s)=>a+s.l+1,0),K=["streak","tage","kg","lauf","t5","tm"];
 return`<div class="card"><h2>Meilensteine <small>${n} von ${L.length*5} Stufen</small></h2><div class="erg">${K.map(k=>L.find(s=>s.x.id===k)).filter(Boolean).map(s=>
  `<button data-erf="${s.x.id}">${medal(s.x,s.l)}<b>${h(s.x.t)}</b><small>${s.l>=0?STF[s.l]:"offen"}</small></button>`).join("")}</div><button class="btn w mt10" data-erfall="1">Alle ${L.length} ansehen</button></div>`}
const erfTop=(t,back)=>`<div class="top"><button class="ib" ${back?'data-back="erf"':'data-close="1"'} aria-label="${back?"Zurück":"Schließen"}">${back?"‹":ic("x")}</button><h1>${h(t)}</h1><span style="min-width:42px"></span></div>`;
function openErf(){const L=erfListe(),sh=$("sheet");sh.classList.add("on");
 sh.innerHTML=`${erfTop("Meilensteine")}<main>${[...new Set(L.map(s=>s.x.g))].map(g=>`<div class="sec">${g}</div><div class="card erl">${L.filter(s=>s.x.g===g).map(s=>
  `<button data-erf="${s.x.id}">${medal(s.x,s.l)}<span><b>${h(s.x.t)}</b><small>${erfRest(s)}</small></span><em>${s.v==null?"–":erfF(s.x,s.v)}<small>${s.v==null?"":s.x.u}</small></em></button>`).join("")}</div>`).join("")}
 <p class="foot">Läufe, Schritte und Schlaf kommen von Garmin (letzte 400 Tage). Laufband-Zeiten zählen nicht als Bestzeit.</p></main>`}
function openErf1(id,back){const H=LS.get("erf",{})||{},x=ERF.find(e=>e.id===id),s=erfListe().find(e=>e.x.id===id),sh=$("sheet");if(!s)return;sh.classList.add("on");
 sh.innerHTML=`${erfTop(x.t,back)}<main><div class="erh">${medal(x,s.l,"big")}<b>${erfVal(s)}</b><p>${s.l>=0?STF[s.l]:"Noch keine Stufe"}${s.d?" · "+new Date(s.d+"T12:00:00").toLocaleDateString("de-DE",{day:"numeric",month:"long",year:"numeric"}):""}</p>
 ${s.nx!=null?`<div class="bar erb"><i class="m${s.l+1}" style="width:${Math.max(3,s.q*100)}%"></i></div><small>${erfRest(s)}</small>`:`<small>Höchste Stufe erreicht</small>`}</div>
 <div class="card erl st">${STF.map((n,i)=>{const o=i<=s.l,d=H[x.id+"-"+i];return`<div class="${o?"":"no"}">${medal(x,o?i:-1)}<span><b>${n}</b><small>${h(x.s(x.lv[i]))}</small></span><em>${o?ic("check"):""}${o&&d&&!x.inv&&i===s.l?`<small>${dm(d)}</small>`:""}</em></div>`}).join("")}</div></main>`}

document.addEventListener("click",ev=>{const t=ev.target;let x;if(!t.closest)return;
 if(x=t.closest("[data-erf]"))openErf1(x.dataset.erf,$("sheet").contains(x));
 else if(t.closest("[data-erfall]"))openErf();
 else if(t.closest("[data-feierx]")||t.id==="feier"){const f=$("feier");if(f){f.classList.remove("on");setTimeout(()=>f.remove(),260)}}});
