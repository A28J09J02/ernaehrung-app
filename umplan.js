/* ===== KingStats – Training verschieben (23.12.2026) =====
   Gemeinsamer Kern für App (Kopie: ernaehrung-app/umplan.js), Dashboard und tools/umplan.js. data/plan.json bleibt unverändert.
   Zwei Dateien, jede hat genau einen Schreiber:
     data/ernaehrung/training.json (App)   {moves:[{id,von,nach|null,ts}], krank:[{ab,bis|null}], nein:[id], fit:[Tag]}
     data/umplan.json (nach jedem Garmin-Sync)  {stand, moves:[{id,von,nach,ts,art,grund}], krank:[{ab,bis|null,grund}], ende:{ab:bis}}
   art: "tausch" = an einem anderen Tag gemacht · "vor" = schon an einem anderen Tag gemacht, der Tag wird frei · "nach" = verpasst, neuer Termin
   UM.apply() liefert Plan und Anpassungen so umgebaut, dass alle bisherigen Regeln (planDay usw.) unverändert darauf laufen.
   Test: node tools/umplan_test.js */
const UM=(()=>{
const add=(d,n)=>{const t=new Date(d+"T12:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const wd=d=>(new Date(d+"T12:00:00Z").getUTCDay()+6)%7,mon=d=>add(d,-wd(d));
const WT=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const art=p=>!p||!p.type?"":p.type!=="flex"?p.type:/\bGym\b|Kraft/i.test(p.title||"")?"gym":/lauf|run\b/i.test(p.title||"")&&(+p.km>0||+p.dur>0)?"run":"flex";
const lauf=a=>/running/.test(a.type||""),gym=a=>/strength|fitness_equipment|hiit|indoor_cardio/.test(a.type||"");
const sport=a=>lauf(a)||gym(a)||(!/cycling|e_bike|walking|motorcycl/.test(a.type||"")&&a.min>=20)||(/cycling/.test(a.type||"")&&a.min>=30);
const passt=(p,a)=>{const k=art(p);return k==="run"||k==="race"?lauf(a):k==="gym"?gym(a):sport(a)};
const zaehlt=(p,a)=>p.type==="flex"||(wd(a.date)===5&&p.type!=="race")?sport(a):passt(p,a);
/* Uhrzeit einer Anpassung: „stand“, wenn sie vom selben Tag ist, sonst mittags */
const stand=anp=>{const m=/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec((anp&&anp.stand)||"");return m?{d:`${m[3]}-${m[2]}-${m[1]}`,z:(m[4]||"12").padStart(2,"0")+":"+(m[5]||"00")}:null};
const zeitVon=(x,s)=>(x.erstellt||x.date)+"T"+(s&&s.d===x.erstellt?s.z:"12:00");
const frei=(title,um)=>({type:"rest",title,dur:null,km:null,desc:"",um});

/* Gym am Tag vor dem langen Lauf: Beinübungen aus der Beschreibung nehmen, der Rest bleibt */
const BEIN="(?:Beinpresse|Beinstreck|Beinbeug|Wadenheb|Adduktor|Abduktor|Kniebeug|Ausfallschritt|Kreuzheb)";
function ohneBeine(t){t=String(t||"").replace(/ mit Beinfokus/g,"").replace(/ \(morgen [^)]*\)/g,"");const re=new RegExp("^((?:.*?[.:] )?)"+BEIN+"[^.]*?(?:\\.\\s+(.*))?\\.?$","s");let weg=false;
 const L=String(t||"").split(" · ").map(x=>{const m=re.exec(x);if(!m)return x;weg=true;return(m[1]+(m[2]||"")).trim()});if(!weg)return null;
 let o="";for(const x of L)if(x)o+=o?(/[.:]$/.test(o)?" ":" · ")+x:x;return o}

/* Tag mit Anpassungen, gleiche Regeln wie planDay() in der App */
function tag(U,d){const p=U.plan&&U.plan.days&&U.plan.days[d];if(!p)return null;const n={...p};
 for(const x of(U.anp&&U.anp.items)||[]){if(x.date!==d)continue;const j=x.jetzt||{};if(j.type&&j.type!==p.type&&j.type!=="rest")continue;
  for(const f of["title","dur","km","desc"])if(j[f]!==undefined)n[f]=j[f];if(j.type==="rest")n.type="rest";n.coach=true}
 return n}

/* Alle geltenden Verschiebungen in zeitlicher Folge; was Jonas zurückgenommen hat, fällt raus */
function moves(um,tr){const nein=new Set((tr&&tr.nein)||[]);
 return[...((um&&um.moves)||[]).filter(m=>!nein.has(m.id)).map(m=>({...m,auto:true})),...((tr&&tr.moves)||[])].filter(m=>m&&m.von&&m.von!==m.nach).sort((a,b)=>(a.ts||"")<(b.ts||"")?-1:1)}
/* Krankheitszeiten: von Hand und erkannt; ein eigenes „wieder fit“ geht vor */
function krank(um,tr){const E=(um&&um.ende)||{},H=((tr&&tr.krank)||[]).map(k=>({...k,bis:k.bis||E[k.ab]||null})),fit=(tr&&tr.fit)||[];
 const A=((um&&um.krank)||[]).filter(k=>!H.some(h=>h.ab<=k.ab&&(!h.bis||h.bis>=k.ab))).map(k=>{const f=fit.filter(d=>d>=k.ab&&(!k.bis||d<=k.bis)).sort()[0];return{...k,auto:true,bis:f?add(f,-1):k.bis||null}});
 return[...H,...A].filter(k=>k.ab&&(!k.bis||k.bis>=k.ab)).sort((a,b)=>a.ab<b.ab?-1:1)}

/* Feste Tage (plan.json: "fest":true, z. B. Urlaub, 28.12.2026): Die tägliche Anpassung und „Schonen“ ändern sie nicht,
   ohne Aktivität gelten sie nicht als verpasst. Nur Jonas selbst kann sie verschieben oder sich krank melden. */
function festeTage(plan,anp){const P=plan&&plan.days,I=anp&&anp.items;if(!P||!I||!I.some(x=>x&&P[x.date]&&P[x.date].fest))return anp;
 return{...anp,items:I.filter(x=>!(x&&P[x.date]&&P[x.date].fest))}}

function apply(plan,anp,um,tr,heute){anp=festeTage(plan,anp);
 const M=moves(um,tr),K=krank(um,tr);if(!plan||!plan.days||(!M.length&&!K.length))return{plan,anp};
 const D={...plan.days},s=stand(anp);let I=((anp&&anp.items)||[]).filter(x=>x&&x.date).map(x=>({...x}));
 const U={plan:{...plan,days:D},anp:{...(anp||{}),items:I}};
 for(const m of M){const a=m.von,b=m.nach,pa=D[a],pb=b&&D[b];if(!pa||(b&&!pb))continue;
  /* Anpassungen von vor dem Verschieben gehören zur Einheit und wandern mit. Spätere gelten für den Kalendertag,
     außer sie beschreiben erkennbar die Einheit, die jetzt woanders liegt. */
  const alt=I.filter(x=>(x.date===a||x.date===b)&&zeitVon(x,s)<=(m.ts||"")),neu=I.filter(x=>(x.date===a||x.date===b)&&!alt.includes(x));
  U.anp.items=I=I.filter(x=>!neu.includes(x));const ua=tag(U,a),ub=b?tag(U,b):null,ka=art(ua),kb=art(ub);
  if(!b||m.art==="vor"){D[a]=frei(m.art==="vor"?`✅ Schon am ${WT[wd(b)]} gemacht`:"😴 Fällt aus",{art:m.art==="vor"?"vor":"aus",am:b,m,statt:ua.title});
   U.anp.items=I=[...I.filter(x=>x.date!==a),...neu.filter(x=>x.date!==a)];continue}
  const lege=(p,ziel,von)=>{const z=D0[ziel],n={...p};if(z.start)n.start=z.start;if(wd(ziel)!==1&&/Gruppenlauf/.test(n.title||""))n.title=n.title.replace("Gruppenlauf","Lauf");
   if(p.type!=="rest")n.um={art:m.art||"hand",von,m};else delete n.um;return n},D0={[a]:pa,[b]:pb};
  D[b]=lege(pa,b,a);
  /* Von einem vergangenen Tag geholt: Die verdrängte Einheit fällt weg, sie kann ja nicht mehr stattfinden */
  if(m.art==="nach"){const ersetzt=ub.type==="rest"?null:ub.title;D[b].um.ersetzt=ersetzt;D[a]=frei(`↪️ Verschoben auf ${WT[wd(b)]}`,{art:"weg",nach:b,m});
   I=[...I.filter(x=>x.date!==a&&x.date!==b),...I.filter(x=>x.date===a).map(x=>({...x,date:b}))]}
  else{D[a]=pb.type==="rest"?frei(`↪️ Verschoben auf ${WT[wd(b)]}`,{art:"weg",nach:b,m}):lege(pb,a,b);
   if(m.art==="tausch"){const g=x=>x.um&&(x.um.getauscht=true);g(D[a]);g(D[b])}
   I=I.map(x=>x.date===a?{...x,date:b}:x.date===b&&pb.type!=="rest"?{...x,date:a}:x).filter(x=>!(x.date===a&&D[a].type==="rest"))}
  if(m.art==="nach"&&ka==="gym"&&lang(tag({plan:U.plan,anp:{items:I}},add(b,1)))){const o=t=>({...t,desc:ohneBeine(t.desc)}),n=ohneBeine(D[b].desc);
   if(n){D[b].desc=n;D[b].title=D[b].title.replace(/,?\s*Beinfokus/,"");D[b].um.ohneBeine=true}
   I=I.map(x=>x.date===b&&x.jetzt&&x.jetzt.desc&&ohneBeine(x.jetzt.desc)?{...x,jetzt:o(x.jetzt)}:x)}
  for(const x of neu){const k=art(x.jetzt),n={...x};
   if(k&&k!=="rest"&&k!=="flex"&&ka!==kb&&ka!=="rest"){const ziel=k===ka?b:k===kb&&D[a].um&&D[a].um.art!=="weg"?a:null;if(ziel)n.date=ziel;else if(k===kb)continue}
   if(n.jetzt&&n.jetzt.type&&n.jetzt.type!=="rest"&&D[n.date].type!=="rest"&&art(n.jetzt)===art(D[n.date]))n.jetzt={...n.jetzt,type:D[n.date].type};
   if(D[n.date].type==="rest"&&D[n.date].um)continue;I=I.filter(y=>y.date!==n.date).concat(n)}
  U.anp.items=I}
 for(const k of K){const bis=k.bis||add(heute,1);
  for(let d=k.ab;d<=bis;d=add(d,1)){const p=D[d];if(!p||p.type==="race"||(p.fest&&k.auto))continue;const t=tag(U,d);if(t.type==="rest"&&!k.auto&&!p.um&&d>heute)continue;
   D[d]=frei(k.auto?"😴 Schonen":"🤒 Krank, kein Training",{art:"krank",k,statt:t.type==="rest"?null:t.title});U.anp.items=I=I.filter(x=>x.date!==d)}
  /* Die ersten Tage danach leicht, solange die tägliche Prüfung noch nichts Neueres sagt */
  if(k.bis)for(let i=1;i<=3;i++){const d=add(k.bis,i),p=D[d],t=p&&tag(U,d);if(!p||p.type==="race"||p.fest||t.type==="rest"||I.some(x=>x.date===d&&zeitVon(x,s)>k.bis+"T23:59"))continue;
   const g=art(t)==="gym",n={...t,um:{...(p.um||{}),leicht:true}};delete n.coach;
   if(!g){n.dur=Math.min(t.dur||30,30);n.km=null;n.title=`🏃 Locker wieder rein (${n.dur} Min)`;n.desc="Ganz locker, Puls bis ca. 140, Gehpausen sind ok. Abbruch: Du fühlst dich schlapp oder der Puls ist ungewohnt hoch → nach Hause."}
   D[d]=n;U.anp.items=I=I.filter(x=>x.date!==d)}}
 return U}

/* ---------- Nacht auffällig? Ruhepuls, HRV und Schlafpuls gegen den Median der 35 Tage davor ---------- */
const med=L=>{L=L.slice().sort((a,b)=>a-b);const n=L.length;return n?(L[(n-1)>>1]+L[n>>1])/2:null};
function nacht(days,d){const x=days[d];if(!x)return null;const b=f=>{const L=[];for(let i=1;i<=35;i++){const y=days[add(d,-i)];if(y&&y[f]!=null)L.push(y[f])}return L.length>=10?med(L):null},z=[];let n=0;
 const p=(f,t)=>{const m=b(f);if(x[f]==null||m==null)return;n++;t(x[f],m)};
 p("rhr",(v,m)=>v-m>=3&&z.push(`Ruhepuls ${v} statt ${Math.round(m)}`));p("hrv",(v,m)=>v<=m*.82&&z.push(`HRV ${v} statt ${Math.round(m)}`));p("sleep_hr",(v,m)=>v-m>=4&&z.push(`Schlafpuls ${Math.round(v)} statt ${Math.round(m)}`));
 return n>=2?{n:z.length,z}:null}
const hart=p=>!!p&&(art(p)==="race"||(art(p)==="run"&&((+p.km>=9)||/Long Run|Intervall|Schwelle|Tempo|Test/i.test(p.title||""))));
const lang=p=>!!p&&art(p)==="run"&&(/Long Run/i.test(p.title||"")||+p.km>=12);

/* ---------- Automatik, läuft nach jedem Garmin-Sync ----------
   x: {plan, anp, um, tr, days, acts, heute, stunde, ts, alk(d)}  → neuer Inhalt von data/umplan.json
   Vorsichtig: nur in derselben Woche, eine verpasste Einheit je Woche, Freitag bleibt frei, nie zwei harte Tage hintereinander. */
function auto(x){const{plan,anp,tr,days,heute,stunde,ts}=x,acts=x.acts.filter(sport),alk=x.alk||(()=>false);
 const um={moves:[...((x.um&&x.um.moves)||[])],krank:((x.um&&x.um.krank)||[]).map(k=>({...k})),ende:{...((x.um&&x.um.ende)||{})}},nein=new Set((tr&&tr.nein)||[]);
 um.moves=um.moves.filter(m=>m.von>=add(heute,-60)&&m.ts);
 /* Abends nach dem späten Sync ist heute abgeschlossen. Ein Tag gilt nur als verpasst, wenn die Uhr danach noch Werte geliefert hat. */
 const zu=d=>d<heute||(d===heute&&stunde>=22),gesehen=d=>{const n=days[add(d,1)];return!!n&&(n.sleep_s!=null||n.rhr!=null)};
 /* Nachträglich aufgetaucht: Die verpasste Einheit war doch gemacht → Verschiebung zurücknehmen */
 um.moves=um.moves.filter(m=>m.art!=="nach"||!acts.some(a=>a.date===m.von&&passt(plan.days[m.von],a)));
 /* 1. Krank? Zwei auffällige Nächte in Folge, die Alkohol nicht erklärt */
 const N=d=>nacht(days,d),schlecht=d=>{const n=N(d);return!!n&&n.n>=2},ok=d=>{const n=N(d);return!!n&&n.n===0};
 const offen=krank(um,tr).find(k=>!k.bis);
 if(offen){if(add(offen.ab,offen.auto?1:3)<=heute&&ok(heute)&&ok(add(heute,-1))){const e=um.krank.find(k=>k.ab===offen.ab);if(offen.auto&&e)e.bis=add(heute,-1);else um.ende[offen.ab]=add(heute,-1)}}
 else{const fit=((tr&&tr.fit)||[]).concat(((tr&&tr.krank)||[]).map(k=>k.bis||um.ende[k.ab]).filter(Boolean)).some(d=>d>=add(heute,-5)),g=add(heute,-1);
  if(!fit&&!um.krank.some(k=>k.ab===heute)&&schlecht(heute)&&schlecht(g)&&!alk(g)&&!alk(add(g,-1))&&!acts.some(a=>a.date===heute))um.krank.push({ab:heute,bis:null,grund:N(heute).z.join(", ")})}
 um.krank=um.krank.filter(k=>k.ab>=add(heute,-60));
 const U=()=>apply(plan,anp,um,tr,heute),mo=mon(heute),so=add(mo,6),kr=krank(um,tr),istKrank=d=>kr.some(k=>d>=k.ab&&(!k.bis||d<=k.bis));
 const neu=(von,nach,a,grund)=>{const id=`${von}>${nach}:${a}`;if(nein.has(id)||um.moves.some(m=>m.id===id))return false;um.moves.push({id,von,nach,ts,art:a,grund});return true};
 const am=d=>acts.filter(a=>a.date===d),fertig=(p,d)=>!p||p.type==="rest"||am(d).some(a=>zaehlt(p,a)),fest=p=>!p||p.type==="flex"||p.type==="race"||p.type==="rest"||!!p.um;
 /* genug, um eine andere Einheit zu ersetzen? Das Laufband nach dem Gym reicht nicht. */
 const reicht=(p,a)=>{if(!passt(p,a))return false;if(art(p)==="gym")return a.min>=30;if(+p.km>0)return a.km>=p.km*.7;return a.min>=Math.max(30,(p.dur||0)*.7)};
 /* 2. An einem anderen Tag gemacht */
 for(let a=mo;a<=so&&a<=heute;a=add(a,1)){if(!zu(a))continue;let u=U();const p=tag(u,a);if(!p||p.type==="flex"||p.type==="race"||(p.um&&p.um.art!=="krank"))continue;
  /* Jede Aktivität erledigt nur eine Einheit: Was ein früherer Lauf schon verrechnet hat (auch wenn Jonas es zurückgenommen hat), zählt nicht noch einmal */
  const L=am(a),roh=plan.days[a];for(const m of um.moves)if(m.nach===a&&(m.art==="vor"||m.art==="tausch")){const q=plan.days[m.von];let i=L.findIndex(y=>reicht(q,y));if(i<0)i=L.findIndex(y=>passt(q,y));if(i>=0)L.splice(i,1)}
  /* Gym trotz „heute lieber Pause“ ist die Einheit dieses Tages und ersetzt keine andere */
  if(p.type==="rest"&&roh.type!=="rest"&&!p.um&&L.some(y=>passt(roh,y)))continue;
  const eigen=L.some(y=>passt(p,y)),genutzt=p.type==="rest"?[]:eigen?L.filter(y=>passt(p,y)):wd(a)===5?L.slice(0,1):[];
  for(const y of L.filter(y=>!genutzt.includes(y))){const T=[];for(let d=mo;d<=so;d=add(d,1)){const q=tag(u,d);if(d===a||fest(q)||istKrank(d)||fertig(q,d)||!reicht(q,y))continue;
    /* ein lockerer Lauf ersetzt keine kommenden Intervalle */
    if(!zu(d)&&hart(q)&&!lang(q)&&(eigen||p.type==="rest"))continue;T.push(d)}
   /* zuerst Verpasstes, dann das nächste Kommende */
   const z=T.filter(d=>zu(d)).pop()||T.filter(d=>!zu(d))[0];if(!z)continue;const was=art(tag(u,z))==="gym"?"Gym":"Lauf";
   if(!eigen&&p.type!=="rest"&&wd(a)!==5){if(neu(z,a,"tausch",`${was} am ${WT[wd(a)]} gemacht`))break}
   else if(neu(z,a,"vor",`${was} am ${WT[wd(a)]} gemacht`))break}}
 /* 3. Verpasst → neuer Termin, nur wenn er passt. Lange Läufe werden nie nachgeholt (Regel „Laufaufbau“). */
 const heuteOk=!schlecht(heute),ab=stunde<14?heute:add(heute,1),woche=um.moves.some(m=>m.art==="nach"&&m.von>=mo&&!nein.has(m.id));
 if(!woche&&!kr.some(k=>!k.bis||k.bis>=add(heute,-3))&&heuteOk){const u=U(),w=p=>hart(p)?2:art(p)==="gym"?1:0,K=[];
  for(let d=mo;d<heute;d=add(d,1)){const p=tag(u,d);if(!p||!gesehen(d)||p.type==="flex"||p.type==="race"||lang(p)||fertig(p,d)||p.um)continue;if(w(p))K.push([d,p])}
  K.sort((a,b)=>w(b[1])-w(a[1]));
  suche:for(const[d,p]of K)for(let t=ab;t<=so;t=add(t,1)){const z=tag(u,t);if(wd(t)===4||fest(z)||fertig(z,t)&&am(t).length||z.type==="rest"||w(z)>=w(p)||lang(z))continue;
   if(hart(p)&&(hart(tag(u,add(t,-1)))||hart(tag(u,add(t,1)))||lang(tag(u,add(t,1)))))continue;
   if(art(p)==="gym"&&[-1,1].some(i=>{const n=tag(u,add(t,i));return n&&art(n)==="gym"&&(i>0||fertig(n,add(t,i)))}))continue;
   if(neu(d,t,"nach",`${art(p)==="gym"?"Gym":"Lauf"} am ${WT[wd(d)]} ausgefallen`))break suche}}
 return um}
return{apply,auto,tag,moves,krank,nacht,art,add,wd,mon,WT,hart,lang}})();
