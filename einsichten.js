/* ===== KingStats – Einsichten (23.12.2026) =====
   Zwei Auswertungen aus den eigenen Daten, beide im Reiter Gesundheit:
   1) Echter Verbrauch: gegessen minus das, was laut Waage im Körper geblieben ist – als Gegenprobe zur Uhr.
   2) Was deinen Schlaf stört: Nächte mit und ohne Alkohol, viel Essen am Abend, spätem Sport, spätem Zubettgehen im Vergleich.
   EIN = reine Rechnung ohne Oberfläche (Test: node tools/einsichten_test.js). Nur Zusammenhänge, keine Beweise und keine Diagnose. */
const EIN=(()=>{
 const avg=a=>a.reduce((s,x)=>s+x,0)/a.length,vari=a=>{const m=avg(a);return a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)};
 const med=a=>{const v=[...a].sort((x,y)=>x-y),m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
 /* ---- 1) Verbrauch = Ø gegessen − Gewichtstrend × 7.700 kcal/kg ----
    Gewogen wird morgens: Das Gewicht von Tag i zeigt, was bis Tag i−1 gegessen wurde. Deshalb zählt auch das Gewicht am Morgen nach dem Fenster.
    Die Spanne (±) ist der 90-%-Bereich der Trendlinie, vergrößert, weil Wasser mehrere Tage nacheinander in dieselbe Richtung schiebt. */
 const VB={N:28,FULL:23,WEIGHT:14,KG:7700,BACK:10};
 function verbrauchAt(end,day,weight,add){
  const eat=[],uhr=[],W=[];
  for(let i=0;i<=VB.N;i++){const d=add(end,i-VB.N+1),w=weight(d);if(w>0)W.push([i,+w]);if(i===VB.N)break;
   const x=day(d);if(x&&x.full){eat.push(x.kcal);if(x.uhr>1200)uhr.push(x.uhr)}}
  const miss={full:Math.max(0,VB.FULL-eat.length),weight:Math.max(0,VB.WEIGHT-W.length)};
  if(miss.full||miss.weight)return{ok:false,miss,end};
  const mx=avg(W.map(p=>p[0])),my=avg(W.map(p=>p[1])),sxx=W.reduce((s,p)=>s+(p[0]-mx)**2,0);
  if(W[W.length-1][0]-W[0][0]<VB.N*.7||!sxx)return{ok:false,miss:{full:0,weight:1},end};
  const b=W.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/sxx,res=W.map(p=>p[1]-my-b*(p[0]-mx)),ss=res.reduce((s,r)=>s+r*r,0);
  let r1=0;if(ss>0){for(let i=1;i<res.length;i++)r1+=res[i]*res[i-1];r1=Math.min(.6,Math.max(0,r1/ss))}
  const se=Math.sqrt(ss/(W.length-2)/sxx)*Math.sqrt((1+r1)/(1-r1)),store=b*VB.KG,eaten=avg(eat),v=eaten-store,pm=Math.max(100,Math.round(1.645*se*VB.KG/50)*50);
  const u=uhr.length>=VB.FULL?avg(uhr):null;
  return{ok:true,end,from:add(end,1-VB.N),v,pm,lo:v-pm,hi:v+pm,eaten,store,perWeek:b*7,uhr:u,diff:u==null?null:v-u,
   urteil:u==null?null:Math.abs(v-u)<=pm?"passt":v>u?"mehr":"weniger",full:eat.length,weights:W.length}}
 /* jüngstes Fenster mit genug Daten; nach Tagen ohne Einträge bleibt der letzte Stand bis zu 10 Tage stehen */
 function verbrauch(today,day,weight,add){let first=null;
  for(let k=1;k<=VB.BACK;k++){const r=verbrauchAt(add(today,-k),day,weight,add);if(r.ok)return r;first=first||r}return first}

 /* Korrektur fürs Tagesziel: Passt die Uhr, gilt Garmin (0). Sonst geht das Ziel in Schritten von höchstens 100 kcal pro Woche auf den
    eigenen Wert zu, insgesamt höchstens ±250. Fehlen Daten, geht es genauso zurück zu Garmin. Gibt die neue Liste zurück oder null (nichts zu ändern). */
 const KO={MAX:250,STEP:100,TAGE:7};
 function korrNeu(V,list,today,add){const L=Array.isArray(list)?list:[],last=L[L.length-1]||{k:0};if(last.ab&&today<add(last.ab,KO.TAGE-1))return null;
  const cl=(x,m)=>Math.max(-m,Math.min(m,x)),ziel=V&&V.ok&&V.urteil&&V.urteil!=="passt"?cl(Math.round(V.diff/10)*10,KO.MAX):0,k=last.k+cl(ziel-last.k,KO.STEP);
  return k===last.k?null:[...L,{ab:add(today,1),k}].slice(-16)}

 /* ---- 2) Schlaf ---- */
 const L="a-zäöüß",ALK=new RegExp(`(^|[^${L}])(bier|biere|pils|pilsner|pilsener|weizenbier|weißbier|weissbier|hefeweizen|helles bier|kölsch|altbier|radler|glühwein|wein|rotwein|weißwein|weisswein|weinschorle|sekt|prosecco|champagner|aperol|spritz|hugo|vodka|wodka|gin|rum|whisky|whiskey|likör|jägermeister|doppelkorn|schnaps|tequila|cocktail|mojito|caipirinha|krombacher|becks|beck's|veltins|warsteiner|heineken)($|[^${L}])`,"i"),
  KEIN=/alkoholfrei|ohne alkohol|0[,.]0|essig|soße|sauce|kugel|kuchen|schoko|tomate|trauben|gulasch|braten|malz/i;
 const istAlk=e=>+e.alk>0||(ALK.test(String(e.name||""))&&!KEIN.test(String(e.name||""))&&((e.n&&+e.n.kcal)||0)>=20);
 /* Minuten um Mitternacht: 23:30 → −30, 00:30 → 30 (Garmin-Zeit ist schon Ortszeit) */
 const bettMin=ms=>{const d=new Date(ms),m=d.getUTCHours()*60+d.getUTCMinutes();return m>=720?m-1440:m};
 const NMIN=5,WERTE=[["score",r=>r.sleep_score],["hrv",r=>r.hrv],["dauer",r=>r.sleep_s>0?r.sleep_s/60:null]];
 function vergleich(ja,nein){const o={};for(const[k,f]of WERTE){const a=ja.map(f).filter(x=>x!=null&&isFinite(x)),b=nein.map(f).filter(x=>x!=null&&isFinite(x));
   if(a.length<NMIN||b.length<NMIN)continue;const d=avg(a)-avg(b),se=Math.sqrt(vari(a)/a.length+vari(b)/b.length);o[k]={ja:avg(a),nein:avg(b),d,t:se>0?d/se:0}}return o}
 /* nights: Tage mit Garmin-Schlaf (Datum = Morgen). kontext(Vortag) → {full, alk, abend(kcal), sport(Ende in Min. seit 0 Uhr oder null)} */
 function schlaf(nights,rows,kontext,add){
  const N=nights.map(d=>({d,r:rows(d),k:kontext(add(d,-1))})).filter(x=>x.r&&x.r.sleep_s>0&&x.r.sleep_score!=null);
  const voll=N.filter(x=>x.k.full),nuechtern=N.filter(x=>!x.k.alk),ess=voll.filter(x=>!x.k.alk),bett=nuechtern.filter(x=>x.r.sleep_start);
  const abG=ess.length?Math.round(med(ess.map(x=>x.k.abend))/100)*100:null,bG=bett.length?Math.ceil((med(bett.map(x=>bettMin(x.r.sleep_start)))+30)/30)*30:null;
  const F=[["alkohol",voll,x=>x.k.alk,null],["abend",ess,x=>x.k.abend>abG,abG],["sport",nuechtern,x=>x.k.sport!=null&&x.k.sport>=1230,1230],["bett",bett,x=>bettMin(x.r.sleep_start)>=bG,bG]];
  return{n:N.length,faktoren:F.map(([id,P,f,grenze])=>{const ja=P.filter(f),nein=P.filter(x=>!f(x)),w=vergleich(ja.map(x=>x.r),nein.map(x=>x.r));
   const fehlt=Math.max(0,NMIN-ja.length,NMIN-nein.length),t=Math.min(w.score?w.score.t:0,w.hrv?w.hrv.t:0);
   return{id,grenze,ja:ja.length,nein:nein.length,w,fehlt,t,stufe:fehlt||!w.score?"wenig":t<=-2.3?"klar":t<=-1.5?"leicht":"nein"}})
   .sort((a,b)=>{const R={klar:0,leicht:1,nein:2,wenig:3};return R[a.stufe]-R[b.stufe]||a.t-b.t})}}
 return{VB,NMIN,KO,korrNeu,verbrauch,verbrauchAt,schlaf,istAlk,bettMin}})();
if(typeof module!=="undefined")module.exports=EIN;

/* ===================== Oberfläche ===================== */
const einK=v=>n0(Math.round(v/10)*10),einS=(v,f=n0)=>(v<0?"−":"+")+f(Math.abs(v));
function einVerbrauch(){const D=C.store&&C.store.days||{},w=(C.waage&&C.waage.tage)||{};
 return EIN.verbrauch(TODAY(),d=>{const i=info(d);return{full:i.full,kcal:i.s.kcal,uhr:i.gk}},d=>w[d]||(D[d]||{}).weight,EK.add)}
/* nach dem Laden: höchstens einmal pro Woche nachstellen, gilt ab morgen */
function einKorrSave(){const p=C.profil;if(!p||p.src!=="garmin"||p.verbrauchAuto===false||!C.store)return;const K=EIN.korrNeu(einVerbrauch(),p.korr,TODAY(),EK.add);
 if(K)change(P_PROF,{t:"profil",v:{...p,korr:K}},true)}
const einKorr=()=>{const L=(C.profil||{}).korr;return Array.isArray(L)&&L.length?+L[L.length-1].k||0:0};
const einUrt=V=>V.urteil==="passt"?["g","Uhr passt dazu"]:V.urteil==="mehr"?["y","Uhr misst zu wenig"]:V.urteil==="weniger"?["y","Uhr misst zu viel"]:null;
function einVbCard(){if(!C.store)return"";let V=null;try{V=einVerbrauch()}catch(e){errLog(e.message,e.stack);return""}if(!V)return"";
 const u=V.ok&&einUrt(V);
 return`<button class="card mcard gztap" data-ein="verbrauch" style="--amc:#ff9f0a"><span class="mch"><span class="ct">${ic("flame")}Echter Verbrauch</span><small>${V.ok?"Ø 4 Wochen":""} ${ic("chev")}</small></span>
 <span class="mcb"><span><b>${V.ok?`≈ ${einK(V.v)}<small>kcal/Tag</small>`:"–"}</b>${V.ok?u?tone(u[0],u[1]):"":`<span class="tone t-n">${einMiss(V)}</span>`}</span></span></button>`}
const einMiss=V=>V.miss.full?`noch ${V.miss.full} ${V.miss.full===1?"voller Tag":"volle Tage"} nötig`:`noch ${V.miss.weight}× wiegen`;
function einTop(t){return`<div class="top"><button class="ib" data-close="1" aria-label="Schließen">${ic("x")}</button><h1>${t}</h1><span style="min-width:44px"></span></div>`}
function einVbSheet(){const V=einVerbrauch(),sh=$("sheet");if(!V)return;sh.classList.add("on");let o=einTop("Echter Verbrauch")+"<main>";
 if(!V.ok)o+=`<div class="card"><p style="margin:0">Dafür brauche ich in den letzten 4 Wochen ${EIN.VB.FULL} vollständig eingetragene Tage und ${EIN.VB.WEIGHT} Gewichte. Es fehlt: ${einMiss(V)}.</p></div>`;
 else{const lo=Math.min(V.lo,V.uhr||V.lo)-150,hi=Math.max(V.hi,V.uhr||V.hi)+150,X=v=>((v-lo)/(hi-lo)*100).toFixed(1);
  const kg=Math.abs(V.perWeek)<.05?"Dein Gewicht blieb etwa gleich":`Dein Gewicht ging im Schnitt ${n1(Math.abs(V.perWeek))} kg pro Woche ${V.perWeek>0?"hoch":"runter"}`;
  o+=`<div class="mdh"><div><span>${dm(V.from)}–${dm(V.end)}</span><b>≈ ${einK(V.v)}<small>kcal am Tag</small></b></div></div>
  <div class="card"><div class="einr"><i style="left:${X(V.lo)}%;width:${(X(V.hi)-X(V.lo)).toFixed(1)}%"></i><b style="left:${X(V.v)}%"></b>${V.uhr!=null?`<u style="left:${X(V.uhr)}%"></u>`:""}</div>
  <div class="gzleg"><span><i style="background:var(--acc)"></i>aus Essen und Waage: ${einK(V.lo)}–${einK(V.hi)}</span>${V.uhr!=null?`<span><i style="background:var(--ink)"></i>Uhr: ${einK(V.uhr)}</span>`:""}</div>
  ${V.uhr!=null?`<div class="cmp" style="margin-top:12px"><span>Abweichung zur Uhr</span><b>${einS(V.diff/V.uhr*100)} %</b></div><div class="cmp"><span>Normal sind bis zu</span><b>± ${n0(V.pm/V.uhr*100)} %</b></div><p class="s" style="margin:8px 0 0">${V.urteil==="passt"?`Das passt. Dein Tagesziel rechnet mit Garmin.`:V.urteil==="mehr"?`Du verbrauchst wohl mehr, als die Uhr misst (etwa ${einK(V.diff)} kcal am Tag).`:`Du verbrauchst wohl weniger, als die Uhr misst (etwa ${einK(-V.diff)} kcal am Tag). Oder es fehlen Sachen im Tagebuch.`}</p>`:""}</div>
  <div class="sec">So kommt es zustande</div><div class="card"><div class="cmp" style="border-top:0"><span>Gegessen im Schnitt</span><b>${einK(V.eaten)} kcal</b></div>
  <div class="cmp"><span>${V.store>=0?"Davon im Gewicht gelandet":"Dazu aus deinen Reserven"}</span><b>${V.store>=0?"−":"+"}${einK(Math.abs(V.store))} kcal</b></div>
  <div class="cmp"><span><b>Verbraucht</b></span><b>≈ ${einK(V.v)} kcal</b></div><p class="s mute" style="margin:10px 0 0">${kg} (${V.weights} Messungen, ${V.full} volle Tage).</p></div>`}
 const an=(C.profil||{}).verbrauchAuto!==false,k=einKorr(),eff=an&&k?EK.target(prof(),G(),EK.add(TODAY(),1)).korr:0;
 if((C.profil||{}).src==="garmin")o+=`<div class="sec">Tagesziel</div><div class="card"><div class="tg"><span>Automatisch anpassen<br><small class="mute">Passt die Uhr, gilt Garmin. Sonst nähert sich dein Ziel deinem eigenen Wert an, höchstens ${EIN.KO.STEP} kcal pro Woche und ${EIN.KO.MAX} insgesamt.</small></span><input type="checkbox" switch data-einauto="1" ${an?"checked":""}></div>
  <div class="cmp"><span>Anpassung</span><b>${eff?einS(eff)+" kcal":"keine"}</b></div>${an&&k&&Math.abs(eff)<Math.abs(k)?`<p class="s mute" style="margin:8px 0 0">Berechnet sind ${einS(k)} kcal. Dein Ziel liegt aber schon an der Untergrenze (Grundumsatz), deshalb kommt davon ${eff?"nur ein Teil":"nichts"} an.</p>`:""}</div>`;
 o+=`<div class="sec">Gut zu wissen</div><div class="card about"><p>Nimmst du zu, hast du mehr gegessen als verbraucht, nimmst du ab, weniger. 1 kg entspricht rund 7.700 kcal. Weil Wasser das Gewicht stark schwanken lässt, ist nur eine Spanne möglich. Was nicht im Tagebuch steht, macht den Wert zu niedrig.</p></div></main>`;
 sh.innerHTML=o}

/* ---- Erholung auf einen Blick (23.12.2026): letzte 7 Tage, Farben wie auf den Detailseiten (gzRate); Zeile antippen = Detailseite.
   Vorlage: „Die letzten 7 Tage im Überblick“ im Laptop-Dashboard (hMatrix). ---- */
function einWoche(){const L=gzRange(7),D=gzDaysAll(),wd=d=>["So","Mo","Di","Mi","Do","Fr","Sa"][new Date(d+"T12:00:00").getDay()],TX={g:"gut",y:"mittel",r:"ungünstig"};
 const Z=[["score","Schlaf"],["hrv","HRV"],["rhr","Ruhepuls"]].map(([k,t])=>[k,t,gzSer(k,L)]);if(!Z.some(z=>z[2].some(v=>v!=null)))return"";
 return`<div class="einw"><div class="einwr"><span></span>${L.map((d,i)=>`<small class="${i===6?"on":""}">${wd(d)}</small>`).join("")}</div>${Z.map(([k,t,V])=>`<button class="einwr" data-gzm="${k}"><span>${t}</span>${V.map((v,i)=>{const r=v==null?null:gzRate(k,v,L[i],D[L[i]]||{}),c=r&&TX[r[0]]?r[0]:"";
  return`<i class="${c}" aria-label="${wd(L[i])}: ${v==null?"kein Wert":n0(v)+(c?", "+TX[c]:"")}">${v==null?"–":n0(v)}</i>`}).join("")}</button>`).join("")}</div>`}

/* ---- Schlaf ---- */
const einBett=m=>{const x=(m+1440)%1440;return String(Math.floor(x/60)).padStart(2,"0")+":"+String(x%60).padStart(2,"0")};
const EINF={alkohol:{t:"Alkohol am Abend",i:"drop",s:()=>"laut Tagebuch",j:"mit",n:"ohne"},abend:{t:"Viel gegessen am Abend",i:"flame",s:g=>`über ${n0(g)} kcal bei Abendessen und Snacks`,j:"viel",n:"weniger"},
 sport:{t:"Sport bis nach 20:30",i:"run",s:()=>"Ende der letzten Einheit",j:"spät",n:"sonst"},bett:{t:"Spät eingeschlafen",i:"moon",s:g=>`ab ${einBett(g)} Uhr`,j:"spät",n:"früher"}};
const EINT={klar:["r","deutlich schlechter"],leicht:["y","etwas schlechter"],nein:["g","kein klarer Unterschied"],wenig:["n",""]};
function einSchlaf(){const D=gzDaysAll(),T=TODAY(),all=(GZ.full||C.store).acts,A=Array.isArray(all)?all:Object.values(all||{}),end={};
 for(const a of A){if(!a.t0||!isSportA(a))continue;const[h0,m0]=a.t0.split(":").map(Number),e=h0*60+m0+(a.tot||a.min||0);if(!(end[a.date]>=e))end[a.date]=e}
 /* 90 Nächte: länger zurück vergleicht man Jahreszeiten und Trainingsform statt Abende */
 const L=[];for(let k=89;k>=0;k--){const d=EK.add(T,-k);if((D[d]||{}).sleep_s)L.push(d)}
 return EIN.schlaf(L,d=>D[d],d=>{const e=entries(d);return{full:e.length>0&&info(d).full,alk:e.some(EIN.istAlk),abend:EK.sum(e.filter(x=>x.meal==="ab"||x.meal==="sn")).kcal,sport:end[d]??null}},EK.add)}
/* die vollständigen Garmin-Tage liegen im Gerätespeicher; erst damit rechnen, sonst springt die Karte */
let EINL=0;
function einLaden(){if(GZ.full||EINL>=2)return true;if(!EINL){EINL=1;KV.get("store_full").then(s=>{if(s&&!GZ.full)GZ.full=JSON.parse(s)}).catch(()=>{}).then(()=>{EINL=2;if(view==="gesund"&&!$("sheet").classList.contains("on"))render()})}return false}
function einSlCard(){if(!C.store)return"";let top="",sub="wird berechnet …";
 if(einLaden()){let S;try{S=einSchlaf()}catch(e){errLog(e.message,e.stack);return""}const f=S.faktoren.filter(x=>x.stufe==="klar"||x.stufe==="leicht");
  if(f.length){top=EINF[f[0].id].t;sub=einZahl(f[0])+(f[1]?` · auch: ${EINF[f[1].id].t}`:"")}
  else if(S.faktoren.some(x=>x.stufe==="nein")){top="Nichts Auffälliges";sub="Kein klarer Zusammenhang in deinen Nächten"}else{top="Noch zu wenig Nächte";sub="Je mehr du einträgst, desto eher zeigt sich etwas"}}
 return`<button class="card mcard gztap" data-ein="schlaf" style="--amc:#646dff"><span class="mch"><span class="ct">${ic("moon")}Was deinen Schlaf stört</span><small>${ic("chev")}</small></span>
 <span class="mcb"><span><b class="eint">${top||"&nbsp;"}</b><small class="mute">${sub}</small></span></span></button>`}
const einZahl=f=>{const s=f.w.score,v=f.w.hrv;return[s&&`Schlafqualität ${n0(s.ja)} statt ${n0(s.nein)}`,v&&`HRV ${n0(v.ja)} statt ${n0(v.nein)}`].filter(Boolean).join(", ")};
function einSlSheet(){const S=einSchlaf(),sh=$("sheet");sh.classList.add("on");
 const wert=(t,x,f,bad)=>x?`<div class="einv"><span>${t}</span><span>${f(x.nein)}</span><b>${f(x.ja)}</b><em class="${Math.abs(x.d)<bad||Math.abs(x.t)<1.5?"":x.d<0?"ein-r":"ein-g"}">${Math.abs(x.d)<bad?"gleich":einS(x.d,f)}</em></div>`:"";
 sh.innerHTML=einTop("Was deinen Schlaf stört")+`<main><p class="s mute einp" style="margin-bottom:14px">Vergleich deiner letzten ${S.n} Nächte: War der Schlaf anders, wenn es am Abend davor so war?</p>`+
 S.faktoren.map(f=>{const F=EINF[f.id],E=EINT[f.stufe];return`<div class="card"><div class="einh"><span class="ct">${ic(F.i)}</span><div><b>${F.t}</b><small>${F.s(f.grenze)}</small></div></div>${f.stufe==="wenig"?"":`<div style="margin-top:10px">${tone(E[0],E[1])}</div>`}
  ${f.stufe==="wenig"?`<p class="s mute" style="margin:10px 0 0">Noch zu wenige Nächte zum Vergleichen (${f.ja} ${F.j}, ${f.nein} ${F.n}). Nötig sind je ${EIN.NMIN}.</p>`:
  `<div class="einv einhd"><span>Schnitt</span><span>${F.n} (${f.nein})</span><span>${F.j} (${f.ja})</span><em></em></div>${wert("Schlafqualität",f.w.score,n0,2)}${wert("HRV",f.w.hrv,n0,2)}${wert("Schlafdauer",f.w.dauer,v=>gzHm(v*60),10)}`}</div>`}).join("")+
 `<div class="sec">Gut zu wissen</div><div class="card about"><p>Das zeigt Zusammenhänge, keine Beweise. Oft kommt mehreres zusammen, zum Beispiel wird es an Abenden mit Alkohol auch später. Nächte nach Alkohol zählen deshalb nur beim Alkohol mit, nicht bei den anderen Punkten.</p><p style="margin-top:8px">In Klammern steht die Zahl der Nächte. Alkohol erkennt die App am Namen im Tagebuch. Wann genau du gegessen hast, weiß sie nicht, nur wie viel am Abend.</p></div></main>`}
if(typeof document!=="undefined"){
 document.addEventListener("click",ev=>{const x=ev.target.closest("[data-ein]");if(!x)return;if(x.dataset.ein==="schlaf"){if(einLaden())einSlSheet();else return}else einVbSheet();$("sheet").scrollTop=0});
 document.addEventListener("change",ev=>{const x=ev.target.closest("[data-einauto]");if(!x)return;const p={...(C.profil||{})};if(x.checked)delete p.verbrauchAuto;else p.verbrauchAuto=false;
  change(P_PROF,{t:"profil",v:p},true);if(x.checked)einKorrSave();render();einVbSheet()});
 const s=document.createElement("style");s.textContent=`.gzsum:has(.einw){flex-wrap:wrap}.gzsum:has(.einw)>div:nth-child(2){flex:1;min-width:0}.gzsum>.einw{flex:0 0 100%;gap:4px;margin-top:4px}
.einwr{display:grid;grid-template-columns:66px repeat(7,1fr);gap:4px;align-items:center;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left}.einwr>span{font-size:13px;color:var(--mute)}
.gzsum .einwr small{font-size:12px;text-align:center;margin:0;color:var(--mute);opacity:1}.gzsum .einwr small.on{color:var(--ink);font-weight:700}.einwr i{--c0:var(--mute);font-style:normal;font-size:13px;font-weight:650;font-variant-numeric:tabular-nums;text-align:center;padding:9px 0;border-radius:8px;background:color-mix(in srgb,var(--c0) 16%,transparent)}
.einwr i.g{--c0:var(--g)}.einwr i.y{--c0:var(--y)}.einwr i.r{--c0:var(--r)}.einwr i:is(.g,.y,.r){background:color-mix(in srgb,var(--c0) 26%,transparent)}
#sheet main>.mdh:first-child,#sheet main>.einp:first-child{margin-top:12px}.einr{position:relative;height:34px;margin:4px 0 12px;border-radius:10px;background:var(--grid)}.einr i{position:absolute;top:0;bottom:0;border-radius:10px;background:var(--acc);opacity:.35}.einr b,.einr u{position:absolute;top:4px;bottom:4px;width:4px;margin-left:-2px;border-radius:2px;background:var(--acc)}.einr u{top:-4px;bottom:-4px;background:var(--ink)}
.mcb b.eint{font-size:21px;line-height:1.2;letter-spacing:-.02em}.mcb .eint+small{font-size:13.5px;line-height:1.35}
.einh{display:flex;align-items:center;gap:10px}.einh>div{flex:1;min-width:0}.einh b{display:block;font-size:16px;line-height:1.25}.einh small{color:var(--mute);font-size:12.5px}
.einv{display:grid;grid-template-columns:1.5fr 1fr 1fr .9fr;gap:6px;padding:8px 0;border-top:1px solid var(--line);font-size:14px;font-variant-numeric:tabular-nums}.einv>*{text-align:right}.einv>:first-child{text-align:left}.einv em{font-style:normal;color:var(--mute)}.einv em.ein-r{color:var(--r)}.einv em.ein-g{color:var(--g)}.einv.einhd>*{white-space:nowrap}.einv.einhd{border-top:0;margin-top:8px;padding-bottom:4px;font-size:12px;color:var(--mute)}`;
 document.head.appendChild(s)}
