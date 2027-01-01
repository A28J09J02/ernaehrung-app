/* ===== Marathon-Prognose – Rechenkern (Dashboard UND iPhone-App) =====
   build.py kopiert diese Datei nach ernaehrung-app/mpkern.js. Nur hier ändern.
   Ehrliche Schätzung aus echten Garmin-Werten, nichts erfunden. Bausteine:
   1) Tempo-Basis: beste harte Leistung der letzten 180 Tage draußen (schnellste 5-/10-km-Abschnitte, ganze Läufe ab 5 km
      mit Ø-Puls ≥ 150, echte Marathons). Laufband zählt hier nicht (Distanz ungenau), aber als Umfang und Formsignal.
   2) Ausdauer: T = t × (42,195 / d)^e, lange Leistungen vorher um die damalige Ausdauer bereinigt (siehe hoch()); e 1,06 (langer Lauf ≥ 32 km, ~55 km/Woche) bis 1,15 (kaum Umfang), plus halbe
      persönliche Korrektur aus dem letzten echten Marathon.
   3) Form seit der Basis-Leistung – der vorsichtigere von zwei Werten zählt:
      a) Pausen (Daniels-Tabelle, baut sich mit Wiedereinstieg ab) × Gewicht (0,75 % Zeit je 1 % Körpergewicht),
      b) Rückgang der VO2max laut Uhr (enthält Gewicht und Form schon, darum nicht zusätzlich).
   4) Nur für „heute“: Pulsanstieg im letzten langen Lauf (≤ 60 Tage; > 5 % → e +0,02, > 10 % → +0,04, < 3 % → −0,01) und Erholung der letzten 7 Tage (Schlaf < 6,5 h, HRV unter Normalbereich, Ruhepuls ≥ 3 über Basis: je +1 %).
   5) Renntag: Plan-Peak (langer Lauf, Umfang vor dem Taper) – voll, halb und so, wie du in den letzten 4 Wochen
      tatsächlich trainiert hast (Trainingsquote), aber höchstens so viel, wie sich vom heutigen Stand aus aufbauen lässt. Wahrscheinlichkeit über eine Streuung von 4 % + 0,2 % je Restwoche.
   Prüfen: node tools/prognose_test.js */
const MP=(()=>{
const M=42.195,DAY=864e5;
const di=d=>Date.parse(d+"T12:00:00Z")/DAY,add=(d,n)=>new Date((di(d)+n)*DAY).toISOString().slice(0,10);
const isRun=a=>/running/.test(a.type||""),tread=a=>/treadmill|indoor/.test(a.type||""),outdoor=a=>isRun(a)&&!tread(a);
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x)),avg=v=>v.length?v.reduce((s,x)=>s+x,0)/v.length:null;
const median=v=>{if(!v.length)return null;const s=[...v].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
const Phi=z=>{const t=1/(1+.2316419*Math.abs(z)),p=.3989423*Math.exp(-z*z/2)*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
/* Daniels: Anteil der Form nach x Tagen ohne Lauftraining */
const DT=[[5,1],[7,.993],[10,.983],[14,.973],[21,.955],[28,.935],[35,.915],[42,.895],[56,.865],[72,.8]];
function keep(g){if(g<=DT[0][0])return 1;for(let i=1;i<DT.length;i++)if(g<=DT[i][0]){const[a,fa]=DT[i-1],[b,fb]=DT[i];return fa+(fb-fa)*(g-a)/(b-a)}return .8}
function expo(L,V,D=M){const c=(x,lo,hi)=>clamp(1-(x-lo)/(hi-lo));return 1.06+.09*(c(L,.35*D,.76*D)+c(V,.5*D,1.3*D))/2}
/* Daniels-VDOT: Marathonzeit (s), die eine Uhr aus einer VO2max ableiten würde */
function vdotTime(v,D=M){const f=t=>{const s=D*1000/t;return(-4.6+.182258*s+.000104*s*s)/(.8+.1894393*Math.exp(-.012778*t)+.2989558*Math.exp(-.1932605*t))};
 let lo=60,hi=900;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(f(m)>v)lo=m;else hi=m}return lo*60}
function load(runs,upto){const L=Math.max(0,...runs.filter(a=>a.date<=upto&&a.date>add(upto,-42)).map(a=>a.km||0)),
 V=runs.filter(a=>a.date<=upto&&a.date>add(upto,-28)).reduce((s,a)=>s+(a.km||0),0)/4;return{L,V}}
function efforts(runs,from,upto){const out=[];
 runs.filter(a=>outdoor(a)&&a.date>=from&&a.date<=upto).forEach(a=>{
  const s5=a.f5k||a.bs5k,s10=a.f10k||a.bs10k;
  if(s5>0)out.push({d:5,t:s5,date:a.date,src:"schnellste 5 km"});
  if(s10>0)out.push({d:10,t:s10,date:a.date,src:"schnellste 10 km"});
  if(a.km>=3&&a.min>0&&(a.hr>=150||a.km>=16))out.push({d:a.km,t:a.min*60,date:a.date,src:a.km>=41?"Marathon":a.km>=16&&!(a.hr>=150)?"langer Lauf":"ganzer Lauf, Ø-Puls "+Math.round(a.hr)})});
 return out.filter(e=>e.d>=4.9)}
/* Lauflücken ≥ 6 Tage nach einem Datum; Rest-Abschlag sinkt mit Dauer und Umfang seit dem Wiedereinstieg */
function gaps(runs,after,today){const ds=[...new Set(runs.map(a=>a.date))].filter(d=>d>=after&&d<=today).sort();if(!ds.length)return[];
 const G=[];for(let i=1;i<=ds.length;i++){const s=ds[i-1],t=i<ds.length?ds[i]:today,g=di(t)-di(s)-1;if(g>=6)G.push({s,t,g,open:i===ds.length})}
 return G.map(x=>{const back=Math.max(0,di(today)-di(x.t)),loss=1-keep(x.g);
  const vRef=runs.filter(a=>a.date<=x.s&&a.date>add(x.s,-42)).reduce((s,a)=>s+(a.km||0),0)/6;
  const wd=Math.max(7,Math.min(28,back)),vNow=runs.filter(a=>a.date>add(today,-wd)&&a.date<=today&&a.date>=x.t).reduce((s,a)=>s+(a.km||0),0)/(wd/7);
  const rec=x.open?0:clamp(back/(2*x.g))*(vRef>0?clamp(vNow/(.7*vRef)):1);
  return{...x,loss,rec,rest:loss*(1-rec),vRef,vNow,back}})}
function personal(runs,today){const m=runs.filter(a=>outdoor(a)&&a.km>=41&&a.km<=45&&a.date>add(today,-365)).sort((a,b)=>a.date<b.date?1:-1)[0];if(!m)return{off:0};
 const E=efforts(runs,add(m.date,-42),add(m.date,-1)).filter(e=>e.d<=25);if(!E.length)return{off:0,m};
 let best=null;E.forEach(e=>{const x=Math.log(m.min*60/e.t)/Math.log(m.km/e.d);if(!best||x>best.x)best={x,e}});
 const ld=load(runs,add(m.date,-1)),eg=expo(ld.L,ld.V);return{m,ePers:best.x,eGen:eg,ref:best.e,off:clamp((best.x-eg)/2,-.03,.06)}}
/* Plan-Tag inkl. Anpassungen (gleiche Regeln wie in der App, ohne „Alten Plan machen“) */
function planDayOf(plan,anp){const P=(plan&&plan.days)||{},A=(anp&&anp.items)||[];
 return d=>{const p=P[d];if(!p)return null;const n={...p};if(p.fest)return n;A.filter(x=>x.date===d).forEach(x=>{const j=x.jetzt||{};if(j.type&&j.type!==p.type&&j.type!=="rest")return;
  ["title","dur","km"].forEach(f=>{if(j[f]!==undefined)n[f]=j[f]});if(j.type==="rest")n.type="rest"});return n}}
/* geplante Lauf-km eines Tages: km-Vorgabe oder Minuten / 6,5; Laufband-Finisher am Gym-Tag („+ 20 Min Laufband“) zählt mit */
function planKm(p){if(!p||p.type==="rest")return 0;if(p.type==="run"||p.type==="race")return+(p.km_max||p.km)||(p.dur?p.dur/6.5:0);
 /* flexible Tage: Die Anpassung schlägt oft einen Lauf mit km vor – der zählt mit, sonst sieht die Quote zu gut aus (23.12.2026) */
 if(p.type==="flex"&&+p.km>0&&/lauf|run\b/i.test(p.title||"")&&!/\bGym\b/i.test(p.title||""))return+p.km;
 const m=/\+\s*(\d+)\s*Min\s*Laufband/i.exec(p.title||"");return m?+m[1]/6.5:0}
function planLoad(plan,race,taper){const P=(plan&&plan.days)||{},end=taper||add(race,-14),R=Object.entries(P).filter(([d,p])=>d<race&&(p.type==="run"||p.type==="race"));
 const L=Math.max(0,...R.filter(([d])=>d>add(race,-42)).map(([,p])=>planKm(p))),V=R.filter(([d])=>d<end&&d>=add(end,-28)).reduce((s,[,p])=>s+planKm(p),0)/4;return{L,V}}
/* höchstens sinnvoller Zuwachs je Aufbauwoche (km): langer Lauf, Wochenumfang */
const BAU_L=2.5,BAU_V=3;
/* Laufökonomie: Meter pro Herzschlag (≥ 2 km, Ø-Puls 115–165, Tempo ≥ 6 km/h – reine Gehrunden fallen raus) */
const econ=a=>{const m=a.mov||a.min;if(!(a.km>=2&&a.hr>=115&&a.hr<=165&&m>0&&a.km/m*60>=6))return null;return a.km*1000/m/a.hr};
const near=(S,d,w)=>{let b=null;S.forEach(x=>{const k=Math.abs(di(x.d)-di(d));if(k<=w&&(!b||k<b.k))b={...x,k}});return b};

function calc(o){const{acts,days={},plan,anp,today}=o;
 const runs=(Array.isArray(acts)?acts:Object.values(acts||{})).filter(isRun).sort((a,b)=>a.date<b.date?-1:1);
 const E=efforts(runs,add(today,-180),today);if(!E.length)return null;
 const meta=(plan&&plan.meta)||{},race=meta.race&&meta.race.date||null,goal=(()=>{const m=/(\d+):(\d{2})/.exec(meta.race&&meta.race.goal||"");return m?+m[1]*3600+ +m[2]*60:null})();
 const P=personal(runs,today),ld=load(runs,today),eNow=expo(ld.L,ld.V)+P.off;
 /* Hochrechnung (01.01.2027): erst mit der Ausdauer von DAMALS auf 5 km zurück, dann mit Exponent ex auf den Marathon. Für 5 km ist das die
    alte Formel. Vorher blieb ein alter Marathon als Basis unverändert, auch wenn die Ausdauer seitdem weg ist, und war dann zu schnell. */
 const hoch=(x,ex)=>{if(x.e0==null){const l=load(runs,add(x.date,-1));x.e0=expo(l.L,l.V)+P.off}return x.t*Math.pow(5/x.d,x.e0)*Math.pow(M/5,ex)};
 /* Gewicht (Mittel ±7 Tage) */
 const W=Object.entries(days).filter(([,v])=>v&&v.weight>0).map(([d,v])=>({d,v:v.weight}));
 const wAt=d=>{const v=W.filter(x=>Math.abs(di(x.d)-di(d))<=7).map(x=>x.v);if(v.length)return avg(v);const n=near(W,d,30);return n?n.v:null};
 const wNow=(()=>{const v=W.filter(x=>x.d<=today&&x.d>add(today,-7)).map(x=>x.v);return v.length?avg(v):(near(W,today,30)||{}).v||null})();
 const wF=(d,w=wNow)=>{const r=wAt(d);return w&&r?1+clamp(.75*(w/r-1),-.08,.08):1};
 /* VO2max laut Uhr (aus Läufen, sonst Tageswerte) */
 const V2=[...runs.filter(a=>a.vo2>0).map(a=>({d:a.date,v:a.vo2})),...Object.entries(days).filter(([,x])=>x&&x.vo2max>0).map(([d,x])=>({d,v:x.vo2max}))].sort((a,b)=>a.d<b.d?-1:1);
 const v2Now=(()=>{const L=V2.filter(x=>x.d<=today&&x.d>add(today,-45));return L.length?L[L.length-1]:null})();
 const v2F=d=>{const r=near(V2,d,21);return v2Now&&r&&r.d<v2Now.d?{f:r.v/v2Now.v,ref:r}:null};
 /* Erholung der letzten 7 Tage (nur „heute“) */
 const L7=[...Array(7)].map((_,k)=>days[add(today,-k)]||{}),B=[...Array(28)].map((_,k)=>days[add(today,-8-k)]||{});
 const sl=avg(L7.map(x=>x.sleep_s).filter(x=>x>0))/3600||null,hv=avg(L7.map(x=>x.hrv).filter(x=>x>0)),hlo=(L7.find(x=>x.hrv_lo)||{}).hrv_lo||null;
 const rh=avg(L7.map(x=>x.rhr).filter(x=>x>0)),rb=avg(B.map(x=>x.rhr).filter(x=>x>0));
 const flags=[];if(sl&&sl<6.5)flags.push("Schlaf Ø "+sl.toFixed(1).replace(".",",")+" h");if(hv&&hlo&&hv<hlo)flags.push("HRV unter Normalbereich");if(rh&&rb&&rh>=rb+3)flags.push("Ruhepuls erhöht");
 const rec={sl,hv,hlo,rh,rb,flags,f:1+.01*flags.length};
 /* heute */
 let now=null;E.forEach(e=>{const G=gaps(runs,e.date,today),dan=G.reduce((x,g)=>x*(1+g.rest),1),wf=wF(e.date),vv=v2F(e.date),a=dan*wf,f=vv&&vv.f>a?vv.f:a;
  const t=hoch(e,eNow)*f*rec.f;if(!now||t<now.t)now={t,e,G,dan,wf,vv,f,src:vv&&vv.f>a?"vo2":"pause",wRef:wAt(e.date)}});
 /* Trainingsquote: gelaufene km (auch Laufband) gegen geplante km der letzten 4 Wochen */
 const pd=planDayOf(plan,anp);let kmP=0,kmI=0;for(let k=1;k<=28;k++){const d=add(today,-k);kmP+=planKm(pd(d));kmI+=runs.filter(a=>a.date===d).reduce((s,a)=>s+(a.km||0),0)}
 const q=kmP>5?clamp(kmI/kmP):null;
 /* lange Läufe */
 const lr={L6:ld.L,n20:runs.filter(a=>a.km>=20&&a.date>add(today,-56)).length,planL14:Math.max(0,...[...Array(14)].map((_,k)=>planKm(pd(add(today,-k-1))))),
  next:(()=>{const P=(plan&&plan.days)||{};return[16,21,25,28].map(x=>{const k=Object.keys(P).sort().find(d=>d>today&&d<race&&planKm(pd(d))>=x&&(P[d].type==="run"));return k?{km:x,date:k,plan:planKm(pd(k))}:null}).filter(Boolean).filter(c=>c.km>ld.L)})()};
 /* Renntag */
 let day=null;
 if(race&&race>today){const taper=((meta.phases||[]).find(p=>/taper/i.test(p.name))||{}).from,pl=planLoad(plan,race,taper),weeks=Math.ceil((di(race)-di(today))/7),sd=.04+.002*weeks;
  /* Aufbau-Grenze (23.12.2026): Der Peak muss vom heutigen Stand aus erreichbar sein – je Aufbauwoche höchstens +2,5 km beim langen Lauf
     und +3 km im Wochenumfang, jede 4. Woche ist Entlastung. Sonst steigt die Prognose, nur weil der Plan gekürzt wurde. */
  const bw=Math.max(0,(di(taper||add(race,-14))-di(today))/7*.75);
  const sc=(qv,w=wNow)=>{const L=Math.min(pl.L*Math.min(1,.4+.6*qv),ld.L+BAU_L*bw*qv),V=Math.min(pl.V*qv,ld.V+BAU_V*bw*qv),e=expo(L,V)+P.off;let b=null;E.forEach(x=>{const t=hoch(x,e)*wF(x.date,w);if(!b||t<b.t)b={t,e:x}});
   const pr=s=>Phi(Math.log(s/b.t)/sd);return{q:qv,L,V,e,t:b.t,ref:b.e,p4:goal?pr(goal):null,p415:pr(4.25*3600),p430:pr(4.5*3600)}};
  day={race,weeks,sd,goal,pl,full:sc(1),half:sc(.5),cur:q!=null?sc(Math.max(q,.05)):null};
  /* Was einfließt (23.12.2026): Renntag-Zeit in Schritte zerlegt; die Summe ergibt genau die Prognose */
  { const S=day.cur||day.full,x=S.ref,p=ex=>hoch(x,ex),a=p(1.06),b=p(expo(S.L,1e3)),c=p(expo(S.L,S.V)),d=p(S.e);
   day.teile={tempo:a,lang:b-a,umfang:c-b,eigen:d-c,gewicht:S.t-d,wRef:wAt(x.date)};
   /* Hebel: je eine Sache ändern, Rest bleibt; Minuten gegenüber der jetzigen Prognose */
   const q2=Math.min(1,S.q+.25),kg=wNow?3:0;day.hebel={q:S.q,q2,mehr:S.t-sc(q2).t,kg,leichter:kg?S.t-sc(S.q,wNow-kg).t:0,beides:kg?S.t-sc(q2,wNow-kg).t:0}}
  day.need10=goal?goal/Math.pow(M/10,day.full.e):null;
  day.finish=weeks>=12?(ld.L>=10||q>=.3?"realistisch":"machbar mit Aufbau"):weeks>=6?(ld.L>=18?"realistisch":"knapp – langer Lauf fehlt"):(ld.L>=25?"realistisch":"gefährdet")}
 /* Laufökonomie: draußen jetzt gegen vor der letzten Pause ≥ 14 Tage; Laufband nur mit sich selbst verglichen */
 const lastGap=gaps(runs,add(today,-365),today).filter(g=>g.g>=14).pop();
 const before=runs.filter(a=>outdoor(a)&&(lastGap?(a.date<=lastGap.s&&a.date>add(lastGap.s,-56)):(a.date<=add(today,-28)&&a.date>add(today,-84)))).map(econ).filter(Boolean);
 const recent=runs.filter(a=>outdoor(a)&&a.date>add(today,-28)).map(econ).filter(Boolean);
 const ec=before.length&&recent.length?{now:median(recent),before:median(before),n:recent.length,d:median(recent)/median(before)-1}:null;
 const tr=runs.filter(a=>tread(a)&&a.date>add(today,-42)).map(a=>({d:a.date,v:econ(a),a})).filter(x=>x.v);
 const tm=tr.length>=2?{first:tr[0],last:tr[tr.length-1],d:tr[tr.length-1].v/tr[0].v-1,n:tr.length}:null;
 /* Pulsanstieg (aerobe Entkopplung) im letzten langen Lauf: Tempo pro Herzschlag 2. gegen 1. Hälfte, ohne die ersten 2 km
    und ohne Gehpausen-/Stopp-Kilometer. Unter 5 % gilt die Ausdauer als stabil. */
 const drift=a=>{const S=(a.sp||[]).slice(2).filter(x=>x&&x[0]>0&&x[1]>0);if(S.length<8)return null;const md=median(S.map(x=>x[0])),K=S.filter(x=>x[0]<=1.4*md);if(K.length<8)return null;
  const h=Math.floor(K.length/2),ef=L=>avg(L.map(x=>1000/x[0]/x[1]));return{date:a.date,km:a.km,dec:1-ef(K.slice(h))/ef(K.slice(0,h)),n:K.length}};
 const dr=runs.filter(a=>outdoor(a)&&a.km>=12&&a.sp&&a.date>add(today,-365)).map(drift).filter(Boolean);
 const pd2=dr.length?dr[dr.length-1]:null,pdRecent=pd2&&pd2.date>add(today,-60)?pd2:null;
 const dE=pdRecent?(pdRecent.dec>.1?.04:pdRecent.dec>.05?.02:pdRecent.dec<.03?-.01:0):0;
 if(dE&&now){now.t*=Math.pow(M/5,dE);now.dE=dE}
 /* Konstanz: Wochen in Folge (vor dieser) mit ≥ 70 % der geplanten Lauf-km */
 const mon=d=>add(d,-((new Date(d+"T12:00:00Z").getUTCDay()+6)%7)),wk0=mon(today);let streak=0;
 for(let w=1;w<=26;w++){const m=add(wk0,-7*w);let p=0,i=0;for(let k=0;k<7;k++){const d=add(m,k);p+=planKm(pd(d));i+=runs.filter(a=>a.date===d).reduce((s,a)=>s+(a.km||0),0)}if(p<3)continue;if(i>=.7*p)streak++;else break}
 /* Belastungsanstieg (Verletzungsrisiko Wade/Sehnen): letzte 7 Tage gegen Ø der 3 Wochen davor, und längster Lauf gegen bisher */
 const k7=runs.filter(a=>a.date>add(today,-7)&&a.date<=today).reduce((s,a)=>s+(a.km||0),0),k21=runs.filter(a=>a.date>add(today,-28)&&a.date<=add(today,-7)).reduce((s,a)=>s+(a.km||0),0)/3;
 const l7=Math.max(0,...runs.filter(a=>a.date>add(today,-7)&&a.date<=today).map(a=>a.km||0)),l28=Math.max(0,...runs.filter(a=>a.date>add(today,-35)&&a.date<=add(today,-7)).map(a=>a.km||0));
 const ramp={k7,k21,ratio:k21>0?k7/k21:null,jump:l28>0?l7/l28:null};
 ramp.risk=(ramp.ratio!=null&&ramp.ratio>1.5&&k7>=10)||(ramp.jump!=null&&ramp.jump>1.3&&l7-l28>=3);
 if(day){day.sd=Math.max(.035,day.sd-.003*Math.min(streak,8)+(ramp.risk?.01:0));const re=x=>{const z=v=>Phi(Math.log(v/x.t)/day.sd);x.p4=day.goal?z(day.goal):null;x.p415=z(4.25*3600);x.p430=z(4.5*3600)};[day.full,day.half,day.cur].filter(Boolean).forEach(re)}
 /* Ruhepuls-/HRV-Trend: letzte 14 Tage gegen die 4 Wochen davor */
 const seg=(a,b,f)=>avg([...Array(b-a)].map((_,k)=>(days[add(today,-a-k)]||{})[f]).filter(x=>x>0));
 const trend={rhr:seg(0,14,"rhr"),rhr0:seg(14,42,"rhr"),hrv:seg(0,14,"hrv"),hrv0:seg(14,42,"hrv")};
 /* Marathon-Tempo-Check: bester langer Lauf (≥ 16 km, 180 Tage) gegen das Zieltempo */
 const lrs=runs.filter(a=>outdoor(a)&&a.km>=16&&a.km<41&&a.date>add(today,-180)).map(a=>({a,p:a.min*60/a.km})).sort((x,y)=>x.p-y.p)[0];
 const mpt=lrs?{date:lrs.a.date,km:lrs.a.km,pace:lrs.p,goalPace:goal?goal/M:null,hr:lrs.a.hr}:null;
 const watch=v2Now?{v:v2Now.v,d:v2Now.d,t:vdotTime(v2Now.v)}:null;
 return{now,eNow,ld,P,day,ec,tm,lastGap,rec,q,kmP,kmI,lr,watch,wNow,streak,ramp,trend,mpt,drift:{last:pd2,recent:pdRecent,all:dr,dE}}}
return{calc,keep,expo,gaps,efforts,personal,planLoad,planKm,vdotTime}})();
