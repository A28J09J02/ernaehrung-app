/* ---------- Ernährung: Rechenkern ----------
   Gemeinsam für das Dashboard und die iPhone-App (ernaehrung-app/kern.js ist eine Kopie dieser Datei –
   nach Änderungen beide gleich halten, test_ernaehrung.py prüft das).
   Keine Abhängigkeit von anderen Modulen.

   Daten (im Repo unter data/ernaehrung/):
     profil.json       Profil und Ziele (siehe EK.PROFIL)
     lebensmittel.json eigene Lebensmittel und Favoriten {items:[{id,name,marke,src,n:{kcal,p,c,f,fib,sug,salt}/100 g,portion:{g,label}?,fav}]}
     JJJJ-MM.json      Tagebuch {"JJJJ-MM-TT":[{id,meal,name,src,g,n:{…} für die gegessene Menge,ts}]}

   Verbrauch / Tagesziel:
     Grundumsatz  Mifflin-St Jeor: 10·kg + 6,25·cm − 5·Jahre + 5 (Mann) bzw. − 161 (Frau)
     Alltag       Grundumsatz · Alltagsfaktor (PAL ohne Sport, DGE): sitzend 1,4 · gemischt 1,6 · stehend/gehend 1,8 · körperlich schwer 2,0
     Garmin-Basis Median der letzten 14 vollständigen Tage: Garmin-Ruheverbrauch = Tagesverbrauch − Aktivkalorien (mind. 5 Tage)
     Yazio        dein eingetragener Yazio-Kalorienwert (dort ist das Ziel schon eingerechnet, ohne Aktivitäten)
     Tagesziel    Basis (gewählte Quelle) + Zielanpassung (nicht bei Yazio) + Bonus des Tages (wenn eingeschaltet):
                  bei Garmin-Basis alle Aktivkalorien der Uhr (Alltag + Training), sonst nur die Trainingskalorien –
                  so wird nichts doppelt gezählt. Künftige Tage: kein Bonus (kommt erst, wenn du dich bewegt hast).
   Makros: Protein g/kg Körpergewicht, Fett % der Kalorien, Kohlenhydrate = Rest – oder feste Grammwerte (z. B. aus Yazio).
   Ampel: Kalorien ±10 % grün, ±20 % orange, sonst rot. Protein/Ballaststoffe ab 90 % grün, ab 75 % orange.
   Kohlenhydrate/Fett ±15 % grün, ±30 % orange. Zucker/Salz bis zur Grenze grün, bis +20 % orange.
   Ausgleich (Cheat Day): siehe ausgleich() – Überschuss wird auf die Folgetage verteilt und senkt dort das Tagesziel;
   abschaltbar (Profil: ausgleich=false, je Tag: ausTage), mehrere Cheat Days hintereinander zählen als Block (cheat). */
const EK=(()=>{
 const pad=n=>String(n).padStart(2,"0"),day=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
 /* Datumsrechnung wird sehr oft mit denselben Werten aufgerufen (Streak, Ausgleich, Ziele je Tag) – Ergebnis merken (07.12.2026) */
 const ADDM=new Map();
 const add=(s,n)=>{const k=s+"|"+n;let v=ADDM.get(k);if(v!==undefined)return v;
  const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);v=day(d);if(ADDM.size>20000)ADDM.clear();ADDM.set(k,v);return v};
 /* Montag der Woche (Mo–So) zu einem Datum JJJJ-MM-TT */
 const monday=s=>add(s,-((new Date(s+"T12:00:00").getDay()+6)%7));
 const MEALS=[["fr","Frühstück"],["mi","Mittagessen"],["ab","Abendessen"],["sn","Snacks"]];
 const NUTR=[["kcal","Kalorien","kcal"],["p","Protein","g"],["c","Kohlenhydrate","g"],["f","Fett","g"],
  ["fib","Ballaststoffe","g"],["sug","Zucker","g"],["salt","Salz","g"]];
 const JOBS=[["sitzend",1.4,"Sitzend – Schule, Büro, wenig Wege"],["gemischt",1.6,"Gemischt – teils sitzend, teils stehend/gehend"],
  ["stehend",1.8,"Überwiegend stehend/gehend"],["schwer",2.0,"Körperlich schwere Arbeit"]];
 const GOALS=[["abnehmen",-400,"Abnehmen (−400 kcal)"],["langsam",-250,"Langsam abnehmen (−250 kcal)"],["halten",0,"Gewicht halten"],["zunehmen",250,"Zunehmen (+250 kcal)"]];
 /* Tempo in kg pro Woche (negativ = abnehmen); 1 kg Körperfett ≈ 7.700 kcal → pro Tag kg·1.100 kcal */
 const RATES=[[-1,"1 kg pro Woche abnehmen (sehr ehrgeizig)"],[-0.75,"0,75 kg pro Woche abnehmen"],[-0.5,"0,5 kg pro Woche abnehmen (empfohlen)"],[-0.25,"0,25 kg pro Woche abnehmen (sanft)"],
  [0,"Gewicht halten"],[0.25,"0,25 kg pro Woche zunehmen"],[0.5,"0,5 kg pro Woche zunehmen"]];
 const SRC=[["formel","Formel (Grundumsatz × Alltag)"],["yazio","Yazio-Wert"],["garmin","Garmin (gemessen)"]];
 const PROFIL={sex:"m",age:21,height:180,weight:79,job:"sitzend",goal:"halten",rate:null,adj:null,src:"formel",yazio:null,train:true,
  protKg:1.8,fatPct:28,fix:null,fib:30,sugMax:50,saltMax:6,zielGewicht:null};
 const prof=p=>({...PROFIL,...(p||{})});
 const r=(v,d=0)=>v==null||!isFinite(v)?null:Math.round(v*10**d)/10**d;
 /* Vitamine, Mineralstoffe, Fettsäuren: [Kurzname, Name, Einheit, Richtwert Männer, Richtwert Frauen, "min"=mindestens / "max"=höchstens]
    Richtwerte: DGE-Referenzwerte für Erwachsene 19–24 Jahre, gerundet (Orientierung, keine Diagnose). */
 const MICRO=[["vita","Vitamin A","µg",850,700,"min"],["vitd","Vitamin D","µg",20,20,"min"],["vite","Vitamin E","mg",15,12,"min"],["vitk","Vitamin K","µg",70,60,"min"],
  ["b1","Vitamin B1","mg",1.3,1.0,"min"],["b2","Vitamin B2","mg",1.4,1.1,"min"],["b3","Niacin","mg",16,13,"min"],["b6","Vitamin B6","mg",1.6,1.4,"min"],
  ["b9","Folat","µg",300,300,"min"],["b12","Vitamin B12","µg",4,4,"min"],["vitc","Vitamin C","mg",110,95,"min"],
  ["k","Kalium","mg",4000,4000,"min"],["ca","Calcium","mg",1000,1000,"min"],["mg","Magnesium","mg",400,310,"min"],["fe","Eisen","mg",11,16,"min"],
  ["zn","Zink","mg",14,8,"min"],["jod","Jod","µg",200,200,"min"],["ph","Phosphor","mg",550,550,"min"],["na","Natrium","mg",1500,1500,"max"],
  ["fasat","Gesättigte Fettsäuren","g",null,null,"max"],["fams","Einfach ungesättigte Fettsäuren","g",null,null,"info"],["fapu","Mehrfach ungesättigte Fettsäuren","g",null,null,"info"],["chol","Cholesterin","mg",300,300,"max"]];

 const bmr=p=>10*p.weight+6.25*p.height-5*p.age+(p.sex==="w"?-161:5);
 const pal=p=>(JOBS.find(j=>j[0]===p.job)||JOBS[0])[1];
 /* Phasenplan (29.12.2026, Jonas' Wunsch): profil.phasen = [{ab,bis,rate,max,maxHart,name}, …] – in diesen Zeiträumen gilt das Tempo der Phase
    (rate, kg/Woche) statt profil.rate. Außerhalb, mit phasenAus=true oder mit eigener Zielanpassung (adj) gilt alles wie ohne Phasen. */
 const phaseAt=(p,date)=>date&&Array.isArray(p.phasen)&&p.phasenAus!==true&&!(p.adj!=null&&p.adj!=="")?p.phasen.find(x=>x&&x.ab<=date&&date<=x.bis)||null:null;
 /* harter Lauftag: langer Lauf ab 14 km, Intervalle, Schwelle, Marathontempo, Test, Wettkampf */
 const hart=pd=>!!pd&&(pd.type==="race"||(pd.type==="run"&&(+pd.km>=LX.KM||/interval|schwelle|marathon-pace|-test\b/i.test(pd.title||""))));
 /* Höchster Ausgleich eines Tages im Phasenplan: max bzw. maxHart (harte Lauftage) ist das GESAMTE Defizit des Tages. Der Ausgleich füllt nur auf,
    was die Zielanpassung (wegen der Untergrenze Grundumsatz) davon offen lässt, er kommt nicht obendrauf. Nie über AUS.PHCAP.
    undefined = kein Phasenplan an diesem Tag → AUS.CAP. */
 function ausCap(p,date,pd,t){const f=phaseAt(p,date);if(!f)return undefined;
  return Math.max(0,Math.min(AUS.PHCAP,Math.round((+(hart(pd)?f.maxHart:f.max)||0)+Math.min(0,t.adj||0))))}
 /* Solange ein Phasenplan läuft, verfällt der Ausgleich aus profil.phasenAusgleich {ab,bis} nicht nach 90 Tagen, sondern erst nach bis –
    er steckt in der Rechnung fürs Zielgewicht. ausVon: erster Tag, ab dem der Ausgleich gerechnet wird (sonst 100 Tage zurück, höchstens AUS.BACK). */
 const phPot=p=>p&&Array.isArray(p.phasen)&&p.phasenAus!==true&&!(p.adj!=null&&p.adj!=="")&&p.phasenAusgleich||null;
 const ausVon=(p,today)=>{const z=phPot(p),a=add(today,-100),b=add(today,-AUS.BACK);return z&&z.ab<a?(z.ab>b?z.ab:b):a};
 const goalAdj=(p,date)=>p.adj!=null&&p.adj!==""?+p.adj:phaseAt(p,date)?Math.round((+phaseAt(p,date).rate||0)*1100):p.rate!=null&&p.rate!==""?Math.round(+p.rate*1100):(GOALS.find(g=>g[0]===p.goal)||GOALS[2])[1];
 /* aktive Trainingskalorien: Aktivitäts-kcal minus darin enthaltener Grundumsatz */
 const trainKcal=(acts,date)=>(acts||[]).filter(a=>a.date===date).reduce((s,a)=>s+Math.max(0,(a.kcal||0)-(a.bmr||0)),0);
 /* geschätzte Trainingskalorien einer Plan-Einheit (für künftige Tage): Laufen ≈ 0,8 kcal je kg und km, Gym ≈ 4,5 kcal/min */
 function planKcal(pd,w){if(!pd||pd.type==="rest")return 0;if((pd.type==="run"||pd.type==="race")&&pd.km)return 0.8*w*pd.km;
  if(pd.type==="gym")return 4.5*(pd.dur||60);if(pd.dur)return 5*pd.dur;return 0}
 function garminBase(days,acts,today){
  const v=[];for(let i=1;i<=14;i++){const d=add(today,-i),x=days&&days[d];if(x&&x.kcal>1200)v.push(x.kcal-(x.kcal_active!=null?x.kcal_active:trainKcal(acts,d)))}
  return med(v)}
 const med=v=>{if(v.length<5)return null;v=v.slice().sort((a,b)=>a-b);const m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
 /* typische Aktivkalorien pro Tag (Median 14 Tage) – nur zur Einordnung */
 function activeMed(days,today){const v=[];for(let i=1;i<=14;i++){const x=days&&days[add(today,-i)];if(x&&x.kcal>1200&&x.kcal_active!=null)v.push(x.kcal_active)}return med(v)}
 /* alle drei Basiswerte (ohne Training) */
 /* hängt nicht vom Datum ab → je Garmin-Datenstand (days-Objekt) und Profil nur einmal rechnen (07.12.2026: Streak rief das für jeden Tag neu auf) */
 const BASEM=new WeakMap(),BASE0=new Map();
 function bases(p,g){p=prof(p);const key=JSON.stringify(p)+"|"+(g?g.today:""),M=g&&g.days?(BASEM.get(g.days)||(BASEM.set(g.days,new Map()),BASEM.get(g.days))):BASE0;
  let r=M.get(key);if(r&&(!g||r.acts===g.acts))return r.v;
  if(M.size>50)M.clear();
  const v={formel:bmr(p)*pal(p),yazio:p.yazio?+p.yazio:null,
  garmin:g?garminBase(g.days,g.acts,g.today):null,aktiv:g?activeMed(g.days,g.today):null,bmr:bmr(p),pal:pal(p)};
  M.set(key,{v,acts:g&&g.acts});return v}
 /* Verbrauchs-Korrektur (23.12.2026, Jonas' Wunsch): kcal/Tag, um die der aus Essen und Waage gerechnete Verbrauch von der Uhr abweicht.
    profil.korr = [{ab:Datum, k:kcal}, …] schreibt die App (einsichten.js, höchstens wöchentlich); 0 = die Uhr passt.
    Gilt immer erst ab dem Datum, frühere Tage behalten ihr Ziel. Nur bei Quelle Garmin; aus mit verbrauchAuto=false. */
 const korrAt=(p,date)=>{if(p.verbrauchAuto===false||!Array.isArray(p.korr))return 0;let k=0;for(const x of p.korr)if(x&&x.ab<=date)k=+x.k||0;return Math.max(-250,Math.min(250,k))};
 /* Tagesziel; g = {days, acts, today, plan?} aus den Garmin-Daten (darf fehlen).
    Künftige Tage: Trainingskalorien aus dem Plan geschätzt. Untergrenze: nie unter dem Grundumsatz. */
 function target(p,g,date){
  p=prof(p);const b=bases(p,g);let src=p.src,base=b[src];
  if(base==null){src="formel";base=b.formel}
  const base0=base;let kx=src==="garmin"?korrAt(p,date):0;base+=kx;
  let adj=src==="yazio"?0:goalAdj(p,date),floored=false;
  if(base+adj<b.bmr){adj=Math.round(b.bmr-base);floored=true}
  if(kx)kx=Math.round(base+adj-Math.max(base0+goalAdj(p,date),b.bmr)); /* was nach der Untergrenze wirklich ankommt */
  let tr=0;const all=src==="garmin";
  if(p.train&&g&&date<=g.today){const x=g.days&&g.days[date];tr=all?(x&&x.kcal_active!=null?Math.max(x.kcal_active,trainKcal(g.acts,date)):trainKcal(g.acts,date)):trainKcal(g.acts,date)}
  const lx=p.laufExtra===false?0:laufExtra(g&&g.plan,date);
  /* Zusatz-Verbrauch (17.12.2026, Jonas' Wunsch): von Hand eingetragene kcal + „Rad zur Arbeit“-Fahrten, die Garmin ohne Workout kaum zählt */
  const zx=g&&typeof g.zus==="function"?Math.max(0,Math.round(+g.zus(date)||0)):0;
  return{kcal:Math.round(base+adj+tr+lx+zx),base:Math.round(base),adj,korr:kx,train:Math.round(tr),lauf:lx,zus:zx,bonusAll:all,floored,src,wanted:p.src,bases:b}}
 /* Lauf-Extra (16.12.2026, Jonas' Wunsch): An Tagen mit langem Lauf im Plan (ab 14 km) etwas mehr essen dürfen – schon morgens,
    bevor die Uhr die Aktivkalorien liefert (Energie für den Lauf). Bewusst klein: 100 kcal bei 14 km, +15 kcal je weiterem km,
    höchstens 250 kcal. Er will abnehmen – deshalb wird dasselbe an den übrigen Tagen derselben Woche (Mo–So, nur Tage mit Plan)
    gleichmäßig wieder abgezogen: die Woche bleibt kalorienneutral. Abschaltbar im Profil (laufExtra=false).
    Wirkt über das Tagesziel, der Ausgleich (ausgleich()) rechnet damit wie mit jedem anderen Ziel. */
 const LX={KM:14,MIN:100,PER:15,MAX:250};
 function runExtra(pd){if(!pd||(pd.type!=="run"&&pd.type!=="race")||!(+pd.km>=LX.KM))return 0;
  return Math.min(LX.MAX,Math.round((LX.MIN+(+pd.km-LX.KM)*LX.PER)/10)*10)}
 const LXM=new WeakMap();
 function laufExtra(plan,date){if(!plan||!plan[date])return 0;let M=LXM.get(plan);if(!M){M=new Map();LXM.set(plan,M)}
  if(M.has(date))return M.get(date);
  const mo=monday(date);let tot=0,pay=0,own=0;
  for(let k=0;k<7;k++){const d=add(mo,k),x=runExtra(plan[d]);if(x){tot+=x;if(d===date)own=x}else if(plan[d])pay++}
  const v=own||(tot&&pay?-Math.round(tot/pay):0);M.set(date,v);return v}
 function macros(p,kcal){
  p=prof(p);
  if(p.fix&&p.fix.p)return{p:+p.fix.p,c:+p.fix.c||0,f:+p.fix.f||0,fib:p.fib,sug:p.sugMax,salt:p.saltMax,fixed:true};
  const pr=p.protKg*p.weight,f=kcal*p.fatPct/100/9,c=Math.max(0,(kcal-4*pr-9*f)/4);
  return{p:Math.round(pr),c:Math.round(c),f:Math.round(f),fib:p.fib,sug:p.sugMax,salt:p.saltMax,fixed:false}}
 /* Summe aller Nährwerte; cov[k] = Anteil der Einträge, die für k einen Wert haben (Mikronährstoffe sind oft unvollständig) */
 function sum(list){const s={kcal:0,p:0,c:0,f:0,fib:0,sug:0,salt:0},cnt={};
  for(const e of list||[])for(const k in (e.n||{})){const v=e.n[k];if(v==null||v==="")continue;s[k]=(s[k]||0)+(+v||0);cnt[k]=(cnt[k]||0)+1}
  const n=(list||[]).length;Object.defineProperty(s,"cov",{value:Object.fromEntries(Object.keys(cnt).map(k=>[k,n?cnt[k]/n:0])),enumerable:false});return s}
 const scale=(n100,g)=>{const o={};for(const k of new Set([...NUTR.map(x=>x[0]),...Object.keys(n100||{})]))o[k]=n100&&n100[k]!=null?r(n100[k]*g/100,k==="kcal"?0:2):null;return o};
 /* Ampel: "g" grün, "y" orange, "r" rot, null = nichts zu bewerten */
 function ampel(k,v,goal){
  if(v==null||!goal)return null;const q=v/goal;
  if(k==="kcal")return Math.abs(q-1)<=.1?"g":Math.abs(q-1)<=.2?"y":"r";
  if(k==="p"||k==="fib")return q>=.9?"g":q>=.75?"y":"r";
  if(k==="c"||k==="f")return Math.abs(q-1)<=.15?"g":Math.abs(q-1)<=.3?"y":"r";
  if(k==="sug"||k==="salt")return q<=1?"g":q<=1.2?"y":"r";return null}
 /* Gesamtbewertung eines abgeschlossenen Tages */
 function dayGrade(s,t,m){const a=[ampel("kcal",s.kcal,t.kcal),ampel("p",s.p,m.p)].filter(Boolean);
  return a.includes("r")?"r":a.includes("y")?"y":a.length?"g":null}
 /* Ausgleich (Cheat Day): Was an einem abgeschlossenen Tag über dem (angepassten) Ziel liegt, wird auf die
    in kleinen Schritten auf die Folgetage verteilt (Richtwert: Überschuss ÷ 14 Tage, mindestens 3 Tage) und senkt dort das Ziel. Tage mit mehr
    Training (Plan: Lauf-km, Gym) tragen mehr. Pro Tag höchstens 20 % des Ziels bzw. 250 kcal; reicht das nicht, wird auf bis zu 31 Tage (seit 08.12.2026, vorher 21;
    31 × 250 ≈ 7.700 kcal Platz) verlängert. Was dann noch übrig ist, kommt in den Rest-Topf (seit 10.12.2026): Spar-Bonus baut ihn zuerst ab,
    sonst rückt er auf die Tage nach, die am Ende des Zeitraums frei werden – höchstens 90 Tage nach dem Überschuss-Tag, danach verfällt der Rest
    (c.left) und der Tag bleibt rot (state "part"), nie „ausgeglichen“. Zurückgezahltes wird dem ÄLTESTEN Cheat Day zuerst gutgeschrieben (c.credit/c.open).
    Liegt ein Ausgleichstag selbst wieder drüber, wird dessen Überschuss ebenso weiterverteilt – es geht nichts verloren.
    Liegt ein Tag UNTER seinem angepassten Ziel, senkt das den noch offenen Ausgleich der Folgetage (siehe saving()); was darüber
    hinausgeht (bzw. über 350 kcal/Tag), ist Bonus und wird nicht übertragen. opt.live=true: der laufende Tag wird schon als Einsparung mitgerechnet (Vorschau).
    Mehrere Cheat Days hintereinander zählen als Block: Ein Cheat Day trägt selbst nie einen Ausgleich (sein Ziel wird
    nicht gesenkt) – verteilt wird erst auf die Tage NACH dem letzten Cheat Day. Cheat Day ist ein abgeschlossener Tag,
    der über seinem eigenen (ungesenkten) Ziel liegt (außerhalb ±10 %), oder ein im Profil markierter Tag (auch heute/künftig).
    days = [{d, has, eaten, target, w, cap}] für Vergangenheit UND Zukunft (w = Gewichtung aus dem Plan, cap = eigener Tages-Deckel im Phasenplan, siehe ausCap).
    set  = ausSet(profil): {on, tage, cheat} – on=false: nichts verteilen; tage[Datum]=true/false: Ausnahme für diesen Tag;
           cheat: Menge markierter Cheat Days. Nicht verteilte Überschüsse bekommen state "off". */
 /* Vollständig eingetragen: ab 50 % des Kalorienziels des Tages. Darunter zählt der Tag wie „nicht eingetragen“
    (Streak, Kalender, Tage im Ziel, Ausgleich, Durchschnitte, Erinnerungen) – die Einträge selbst bleiben sichtbar. */
 const VOLL=.5;
 function voll(eaten,target){return target>0?(+eaten||0)>=VOLL*target:(+eaten||0)>0}
 /* POT: Rest-Topf (10.12.2026, Jonas' Wunsch): Was nicht mehr in die 31 Tage passt, verfällt nicht sofort, sondern wartet im Rest-Topf –
    höchstens 90 Tage ab dem Überschuss-Tag, danach verfällt der Rest. WIN: Gutschrift-Fenster (wie bisher die 45 Tage, die die App rechnet). */
 const AUS={DAYS:3,TARGET:14,MAXDAYS:31,CAP:250,PCT:.2,MINRATE:60,SAVE:350,POT:90,WIN:45,PHCAP:350,BACK:160};
 function weight(pd){if(!pd)return 1;if(pd.type==="rest")return .6;if((pd.type==="run"||pd.type==="race")&&pd.km)return Math.min(3,1+pd.km/10);
  if(pd.type==="gym")return 1.5;if(pd.type==="flex")return 1.2;return 1}
 const ausSet=p=>({on:!(p&&p.ausgleich===false),tage:(p&&p.ausTage)||{},cheat:new Set((p&&p.cheat)||[]),pot:phPot(p)});
 function ausgleich(days,today,set,opt){
  set=set||{};opt=opt||{};const on=set.on!==false,tage=set.tage||{},mark=set.cheat||new Set();
  const L=days.slice().sort((a,b)=>a.d<b.d?-1:1),idx=Object.fromEntries(L.map((x,i)=>[x.d,i])),share={},cheats={},carry={},credits={},eased={},shifts={};
  /* Rest-Topf: [[Überschuss-Tag, kcal]], ältester zuerst. c.pot = davon noch im Topf, c.potIn = je hineingelegt, c.left = verfallen (älter als 90 Tage). */
  const pot=[],verfall=k=>{const e=add(k,AUS.POT),z=set.pot;return z&&k>=z.ab&&k<=z.bis&&z.bis>e?z.bis:e};
  function toPot(c,k,amt){if(!(amt>10))return;c.pot=(c.pot||0)+amt;c.potIn=(c.potIn||0)+amt;const e=pot.find(z=>z[0]===k);if(e)e[1]+=amt;else{pot.push([k,amt]);pot.sort((a,b)=>a[0]<b[0]?-1:1)}}
  function potTake(k,amt){const e=pot.find(z=>z[0]===k);if(!e)return;e[1]-=amt;cheats[k].pot=Math.max(0,(cheats[k].pot||0)-amt);if(e[1]<1){cheats[k].pot=0;pot.splice(pot.indexOf(e),1)}}
  const isCheat=x=>mark.has(x.d)||(x.d<today&&x.has&&x.eaten>x.target&&ampel("kcal",x.eaten,x.target)!=="g");
  /* Eingespart: Liegt ein vollständig eingetragener Tag UNTER seinem (angepassten) Ziel, senkt das den noch offenen Ausgleich
     der Folgetage – im Verhältnis zu dem, was dort noch offen ist (dort darfst du entsprechend mehr essen). Höchstens so viel wie
     offen ist, pro Tag höchstens AUS.SAVE (350 kcal, seit 07.12.2026; vorher wie die Verteil-Grenze 250 kcal bzw. 20 %). Der Rest ist „Bonus“: wird NICHT auf andere
     Tage übertragen (du willst abnehmen), zählt aber in der Wochenbilanz. credits[Tag]={saved,used,bonus,to:[[Tag,kcal]]},
     eased[Tag]=[[Spartag,kcal]] = um wie viel der Ausgleich dieses Tages dadurch kleiner wurde. */
  function saving(i){const x=L[i],adjT=x.target-(share[x.d]||0);
   if(!x.has||mark.has(x.d)||!(x.eaten<adjT))return;
   const saved=Math.round(adjT-x.eaten);if(saved<1)return;
   const ys=L.slice(i+1).filter(y=>(share[y.d]||0)>0),tot=ys.reduce((a,y)=>a+share[y.d],0),use=Math.max(0,Math.min(saved,AUS.SAVE,tot)),to=[];
   if(use>0)for(const y of ys){const old=share[y.d],cut=use*old/tot,f=(old-cut)/old;
    share[y.d]=old-cut;
    for(const z of carry[y.d]||[])z[1]*=f;
    for(const s of new Set((carry[y.d]||[]).map(z=>z[0]))){const c=cheats[s],e=c&&c.carriers.find(q=>q[0]===y.d);if(e){const a=e[1];e[1]=a*f;c.paid=(c.paid||0)+a-e[1]}}
    (eased[y.d]=eased[y.d]||[]).push([x.d,cut]);to.push([y.d,cut])}
   /* Spar-Bonus baut zuerst den Rest-Topf ab (ältester Überschuss zuerst) – zählt als zurückgezahlt */
   let bonus=saved-Math.round(use),fromPot=0;
   for(const[k,a]of pot.slice()){if(bonus<1)break;const t=Math.min(a,bonus);potTake(k,t);cheats[k].paid=(cheats[k].paid||0)+t;bonus-=t;fromPot+=t}
   credits[x.d]={saved,used:Math.round(use),bonus:Math.round(bonus),pot:Math.round(fromPot),to}}
  /* Verteilt rest kcal des Überschuss-Tages k (Eintrag c) auf die Tage nach L[i]; span0 = Start-Zeitraum, reicht der Deckel nicht, bis 31 Tage verlängert. Gibt den Rest zurück. */
  function place(c,k,rest,i,span0,until){const after=L.slice(i+1).filter(y=>y.target>0&&!isCheat(y)&&(!until||y.d<=until));
   for(let span=Math.max(1,span0);span<=AUS.MAXDAYS&&rest>0;span++){
    const cand=after.slice(0,span);if(!cand.length)break;
    const room=y=>Math.max(0,Math.min(y.cap!=null?y.cap:AUS.CAP,y.target*AUS.PCT)-(share[y.d]||0));
    const W=cand.reduce((a,y)=>a+(room(y)>0?y.w||1:0),0);if(!W){continue}
    let given=0;for(const y of cand){const r0=room(y);if(r0<=0)continue;const amt=Math.min(r0,Math.round(rest*(y.w||1)/W));if(amt<=0)continue;
     share[y.d]=(share[y.d]||0)+amt;given+=amt;const ex=c.carriers.find(z=>z[0]===y.d);if(ex)ex[1]+=amt;else c.carriers.push([y.d,amt]);
     (carry[y.d]=carry[y.d]||[]).push([k,amt])}
    rest-=given;if(given===0)continue}
   return rest}
  /* Ausgleich nicht ganz geschafft, aber normales Ziel gehalten (08.12.2026, Jonas' Wunsch): Liegt ein Ausgleichstag über seinem
     gesenkten Ziel, aber höchstens bei seinem NORMALEN Ziel, ist er kein Cheat Day, sondern ein normaler Tag, an dem der Ausgleich
     nur zum Teil geklappt hat. Der nicht geschaffte Teil (moved = gegessen − gesenktes Ziel) bleibt beim ursprünglichen Überschuss-Tag offen
     und rutscht nach hinten (gleiche Regeln: max. 250 kcal/Tag, bis 31 Tage nach diesem Tag); was unter dem normalen Ziel blieb
     (paid = normales Ziel − gegessen), zählt als zurückgezahlt und senkt den offenen Ausgleich. Der Tag trägt danach nur noch paid → grün.
     shifts[Tag]={aus,moved,paid,to:[[Tag,kcal]]}; mit opt.live für heute nur als Vorschau (preview:true, nichts verschoben). */
  const shiftable=x=>{const sh=share[x.d]||0,adjT=x.target-sh;
   return x.has&&sh>=1&&!mark.has(x.d)&&x.eaten>adjT&&x.eaten<=x.target&&ampel("kcal",x.eaten,adjT)!=="g"};
  function shiftBack(i){const x=L[i],old=share[x.d],moved=Math.round(x.eaten-(x.target-old)),f=(old-moved)/old,by={},to={};
   share[x.d]=old-moved;
   for(const z of carry[x.d]||[]){by[z[0]]=(by[z[0]]||0)+z[1]*(1-f);z[1]*=f}
   for(const k in by){const c=cheats[k];if(!c)continue;const e=c.carriers.find(q=>q[0]===x.d);if(e)e[1]*=f;
    const s0=Object.fromEntries(Object.keys(share).map(d=>[d,share[d]]));
    const n=c.carriers.filter(([d])=>d>x.d).length,rest=place(c,k,Math.round(by[k]),i,n);toPot(c,k,rest);
    for(const d in share)if(d>x.d&&share[d]-(s0[d]||0)>=1)to[d]=(to[d]||0)+share[d]-(s0[d]||0)}
   shifts[x.d]={aus:Math.round(old),moved,paid:Math.round(old-moved),to:Object.entries(to).sort().map(([d,a])=>[d,Math.round(a)])}}
  /* Rest-Topf leeren: nach jedem Tag i wird verteilt, was in die 31 Tage nach i noch passt (frei gewordene Tage am Ende des Zeitraums),
     höchstens bis 90 Tage nach dem Überschuss-Tag. past: Tag ist abgeschlossen – was dann älter als 90 Tage ist, verfällt (c.left). */
  function drain(i,past){if(!pot.length)return;const x=L[i];
   for(const[k,a]of pot.slice()){const c=cheats[k],until=verfall(k);
    if(past&&x.d>=until){potTake(k,a);c.left=(c.left||0)+a;continue}
    const rest=place(c,k,Math.round(a),i,AUS.MAXDAYS,until);if(a-rest>=1)potTake(k,a-rest)}}
  for(let i=0;i<L.length;i++){const x=L[i];if(x.d>=today)break;
   if(i>0)drain(i-1,true);
   saving(i);
   if(shiftable(x)){shiftBack(i);continue}
   const adjT=x.target-(share[x.d]||0);
   if(!x.has||!(x.eaten>adjT)||ampel("kcal",x.eaten,adjT)==="g")continue;
   let rest=Math.round(x.eaten-adjT);const c={need:rest,carriers:[],left:0,paid:0};cheats[x.d]=c;
   /* verteilen? Ausnahme des Tages geht vor; ein Tag, der selbst einen Ausgleich trägt, reicht seinen Rest immer weiter */
   const dist=tage[x.d]!=null?!!tage[x.d]:(on||(share[x.d]||0)>0);
   if(!dist){c.state="off";c.until=x.d;continue}
   /* Richtwert: Überschuss ÷ 14 Tage, mindestens 60 kcal/Tag (kleine Beträge gehen schneller weg), höchstens 3 Tage Mindestlaufzeit; reicht der Deckel nicht, wird bis 31 Tage verlängert */
   rest=place(c,x.d,rest,i,Math.min(AUS.TARGET,Math.max(AUS.DAYS,Math.ceil(rest/AUS.MINRATE))));
   toPot(c,x.d,rest)}
  {const t=L.findIndex(y=>y.d>=today);if((t<0?L.length:t)>0)drain((t<0?L.length:t)-1,true)}
  /* laufender Tag (nur Vorschau „Stand jetzt“): zählt nur als Einsparung, nie als neuer Überschuss – der wird erst am Tagesende verteilt */
  if(opt.live&&idx[today]!=null){const x=L[idx[today]];saving(idx[today]);
   if(shiftable(x)){const sh=share[x.d],moved=Math.round(x.eaten-(x.target-sh));shifts[x.d]={aus:Math.round(sh),moved,paid:Math.round(sh-moved),to:[],preview:true}}}
  /* Vorschau: was im Rest-Topf liegt, rückt auf die Tage nach, die am Ende des 31-Tage-Zeitraums frei werden (ab heute) */
  {const t=L.findIndex(y=>y.d>=today);if(t>=0)for(let i=t;i<L.length;i++)drain(i,false)}
  /* Zustand erst jetzt: Einsparungen können spätere Beträge verkleinern oder ganz auflösen (dann „Ausgeglichen“) */
  for(const k in cheats){const c=cheats[k];if(c.state==="off")continue;
   c.carriers=c.carriers.filter(z=>z[1]>=1).sort((a,b)=>a[0]<b[0]?-1:1);
   const done=c.carriers.filter(([d])=>d<today),logged=done.filter(([d])=>L[idx[d]]&&L[idx[d]].has);
   c.state=c.left>0?"part":(c.pot||0)>=1||done.length<c.carriers.length?"run":logged.length===done.length?"full":"part";
   c.until=c.carriers.length?c.carriers[c.carriers.length-1][0]:k}
  /* Gutschrift: Alles, was schon zurückgezahlt ist (Einsparungen + eingehaltene Ausgleichstage), geht zuerst an den ÄLTESTEN Cheat Day,
     dann an den danach – so wird der am weitesten zurückliegende rote Tag als Erster wieder grün, und zwar nach und nach (c.credit, c.open = noch offen).
     Ein Ausgleichstag zählt nur so weit, wie er sein gesenktes Ziel eingehalten hat (liegt er selbst drüber, bleibt der Rest offen und wandert
     als neuer Überschuss weiter). Was nach 31 Tagen nicht mehr untergebracht werden konnte (c.left), verfällt und zählt nicht mehr. */
  /* nur Überschüsse der letzten 45 Tage (wie bisher) – plus solche, die den Rest-Topf benutzt haben (bis 90 Tage) */
  const win=add(today,-AUS.WIN),ck=Object.keys(cheats).filter(k=>cheats[k].state!=="off"&&(k>=win||cheats[k].potIn)).sort();let pool=0;
  for(const k of ck){const c=cheats[k];pool+=c.paid||0;
   for(const[d,a]of c.carriers){const y=L[idx[d]];if(d>=today||!y||!y.has)continue;
    const sh=share[d]||0,o=cheats[d]?Math.max(0,y.eaten-(y.target-sh)):0;pool+=sh>0&&o>0?a*Math.max(0,sh-o)/sh:a}}
  /* Reihenfolge: zuerst die Cheat Days der letzten 31 Tage (ältester zuerst), erst danach ältere – die sind längst verfallen und dürfen dem aktuellen Tag nichts wegnehmen */
  const cut=add(today,-AUS.MAXDAYS),order=[...ck.filter(k=>k>=cut),...ck.filter(k=>k<cut)];
  for(const k of order){const c=cheats[k],want=Math.max(0,c.need-(c.left||0)),cr=Math.min(pool,want);pool-=cr;
   c.credit=Math.round(cr);c.open=Math.max(0,Math.round(want-cr));
   /* Verfallenes (c.left) ist nie zurückgezahlt: so ein Tag ist nicht „ausgeglichen“ (08.12.2026 – vorher galt ein komplett
      unverteilbarer Überschuss als ausgeglichen, weil want=0 → open=0) */
   if(c.left>0)c.state="part";else if(c.open<1&&!((c.pot||0)>=1))c.state="full";else if(c.state==="full")c.state="run"}
  /* carry: zusammengefasst je Tag & Überschuss-Tag; Reste unter 1 kcal fallen weg */
  for(const k in carry){const m={};for(const[d,a]of carry[k])m[d]=(m[d]||0)+a;carry[k]=Object.entries(m).filter(([,a])=>a>=1);if(!(share[k]>=1)||!carry[k].length){delete carry[k];delete share[k]}}
  return{share,cheats,carry,credits,eased,shifts,pot:pot.map(([k,a])=>[k,Math.round(a),verfall(k)])}}
 /* Lebensmittel-Bewertung (eigene, einfache Punkteregel – keine Wissenschaft, nur Orientierung). Grundlage: Nährwerte je 100 g.
    Punkte: Protein-Anteil an den kcal ≥ 30 % +2, ≥ 20 % +1, < 8 % −1 · leicht (≤ 100 kcal) +1, sehr kaloriendicht (≥ 400 kcal) −1 ·
    Ballaststoffe ≥ 3 g je 100 kcal oder ≥ 6 g +1 · Zucker > 22,5 g −2, > 12,5 g −1 (Ampelgrenzen der britischen Lebensmittelbehörde FSA);
    zusätzlich ohne Ballaststoffe (< 1 g, ab 5 g Zucker, z. B. Getränke): Zuckeranteil an den kcal > 50 % −2, > 30 % −1 ·
    Salz > 1,5 g −1 · gesättigte Fettsäuren > 5 g −1 (nur wenn bekannt).
    Ergebnis: ≥ 2 Punkte „Top“ (grün), 0–1 „Okay“ (orange), ≤ −1 „Sparsam“ (rot). Ohne kcal, Protein, KH und Fett (oder unter 5 kcal) keine Bewertung. */
 function bewertung(n){
  if(!n||n.kcal==null||n.p==null||n.c==null||n.f==null||!(+n.kcal>=5))return null;
  const k=+n.kcal,ps=4*(+n.p||0)/k,ss=n.sug!=null?4*(+n.sug||0)/k:null,fib=n.fib!=null?+n.fib:null,why=[];let pt=0;
  if(ps>=.3){pt+=2;why.push(["💪 Proteinreich","g"])}else if(ps>=.2){pt+=1;why.push(["💪 Gute Proteinquelle","g"])}else if(ps<.08&&k>40)pt-=1;
  if(k<=100){pt+=1;why.push(["🪶 Leicht","g"])}else if(k>=400){pt-=1;why.push(["⚡ Kaloriendicht","r"])}
  if(fib!=null&&(fib/k*100>=3||fib>=6)){pt+=1;why.push(["🌾 Ballaststoffreich","g"])}
  if(ss!=null){const sg=+n.sug||0,arm=(fib||0)<1&&sg>=5,m=sg>22.5||(arm&&ss>.5)?-2:sg>12.5||(arm&&ss>.3)?-1:0;if(m){pt+=m;why.push(["🍬 Viel Zucker","r"])}}
  if(n.salt!=null&&+n.salt>1.5){pt-=1;why.push(["🧂 Salzig","r"])}
  if(n.fasat!=null&&+n.fasat>5){pt-=1;why.push(["🧈 Viel gesättigtes Fett","r"])}
  const a=pt>=2?"g":pt>=0?"y":"r";
  return{a,pt,label:{g:"Top",y:"Okay",r:"Sparsam"}[a],why}}
 const norm=s=>String(s||"").toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9 ]+/g," ");
 const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 return{LX,runExtra,laufExtra,VOLL,voll,MEALS,NUTR,MICRO,JOBS,GOALS,RATES,SRC,PROFIL,prof,bmr,pal,goalAdj,phaseAt,hart,ausCap,ausVon,trainKcal,planKcal,garminBase,bases,target,macros,sum,scale,ampel,dayGrade,weight,ausgleich,ausSet,AUS,bewertung,norm,uid,day,add,monday,r}
})();
