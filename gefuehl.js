/* App-Gefühl: kleine Bausteine, die überall gelten (Haptik auf jedem Knopf, weich laufende Ringe und Balken,
   Tipp auf Kopfzeile = nach oben).
   Gesten selbst (Tageswechsel, Wischen zum Löschen, Ziehen zum Aktualisieren, Fenster wegwischen) liegen in index.html bzw. todos.js. */

/* ---------- Haptik auf dem iPhone (22.12.2026 neu) ----------
   Bis iOS 26.4 reichte ein per Code angeklickter, unsichtbarer Schalter (haptic() in design.js). Seit iOS 26.5 tickt ein Schalter
   nur noch, wenn der Klick wirklich vom Finger kommt. Deshalb liegt jetzt in jedem Knopf eine unsichtbare Beschriftung (label.hlb)
   mit einem eigenen Schalter (input.hsw): Der Finger trifft die Beschriftung, der Klick läuft wie immer zum Knopf hoch, und danach
   reicht WebKit den echten Klick an den Schalter weiter – der tickt. Dieser zweite Klick wird hier abgefangen, damit kein Knopf
   doppelt auslöst. Ohne echten Tipp (beim Drehen am Mengenrad, beim Wischen) gibt es auf neuem iOS keinen Tick mehr.
   Android: navigator.vibrate wie bisher, ohne Beschriftungen. Abschaltbar unter Design & Farben (localStorage ern_haptik = "0"). */
const HP_IOS=!navigator.vibrate&&("ontouchstart" in window||navigator.maxTouchPoints>0)||/[?&]haptiktest/.test(location.search);
const hpOn=()=>{try{return localStorage.getItem("ern_haptik")!=="0"}catch(e){return true}};
function hpSet(v){try{localStorage.setItem("ern_haptik",v?"1":"0")}catch(e){}document.documentElement.toggleAttribute("data-nohp",!v)}
document.documentElement.toggleAttribute("data-nohp",!hpOn());
(function(){
 const HOST="button,[role=button],[data-mopen],[data-open],.gztap";
 const is=(ev,c)=>ev.target&&ev.target.classList&&ev.target.classList.contains(c);
 if(HP_IOS){
  const T=document.createElement("label");T.className="hlb";T.setAttribute("aria-hidden","true");
  /* form="-": gehört zu keinem Formular (sonst hielte „ungespeicherte Eingaben?“ den Schalter für ein Feld); inert: bekommt nie den Fokus */
  T.innerHTML='<input class="hsw" type="checkbox" switch inert tabindex="-1" form="-">';
  const put=b=>{const l=b.lastElementChild;if(l&&l.className==="hlb")return;
   if(b.querySelector(":scope>.hlb")||b.closest("label")||b.querySelector("input:not(.hsw),select,textarea,summary"))return;
   b.setAttribute("data-hp","");b.appendChild(T.cloneNode(true))};
  const scan=n=>{if(n.nodeType!==1||n.className==="hlb")return;if(n.matches(HOST))put(n);n.querySelectorAll(HOST).forEach(put)};
  new MutationObserver(L=>{for(const m of L){for(const n of m.addedNodes)scan(n);if(m.target.nodeType===1&&m.target.matches("[data-hp]"))put(m.target)}})
   .observe(document.documentElement,{childList:true,subtree:true});
  scan(document.documentElement);
  for(const t of ["click","input","change"])addEventListener(t,ev=>{if(is(ev,"hsw"))ev.stopImmediatePropagation()},true);
  /* Speichern-Knöpfe in Formularen: Ein Klick auf eine Beschriftung schickt das Formular nicht ab – hier nachholen */
  addEventListener("click",ev=>{if(!is(ev,"hlb"))return;const b=ev.target.closest("button");if(!b||b.type!=="submit"||!b.form||b.disabled)return;
   const f=b.form;let sent=false;const seen=()=>{sent=true};f.addEventListener("submit",seen,{once:true,capture:true});
   setTimeout(()=>{f.removeEventListener("submit",seen,true);if(!sent&&!ev.defaultPrevented&&f.isConnected)f.requestSubmit(b)},0)},true)}
 /* Umschalter (Kontrollkästchen/Schalter) geben beim Umlegen einen leichten Tick (neues iOS: tickt der Schalter selbst, siehe „switch“ am Feld) */
 document.addEventListener("change",ev=>{const t=ev.target;
  if(t&&t.dataset&&t.dataset.hapt){hpSet(t.checked);return}
  if(t&&t.tagName==="INPUT"&&t.type==="checkbox"&&!HP_IOS&&typeof haptic==="function")haptic()},true);
 /* Tipp auf die Kopfzeile (nicht auf einen Knopf) rollt weich nach oben – wie in iOS-Apps */
 document.addEventListener("click",ev=>{const t=ev.target;
  if(!t.closest||!t.closest(".top")||t.closest("button,a,input,select,textarea,summary"))return;
  if(scrollY>4)scrollTo({top:0,behavior:"smooth"})});
})();

/* ---------- Weich laufende Ringe und Balken im Tagebuch (22.12.2026) ----------
   render() baut die Seite neu auf; ohne das hier springen Ring, Balken und Zahl auf den neuen Stand. flowSnap() merkt sich vor dem
   Neuzeichnen die alten Werte, flowRun() lässt danach alles vom alten zum neuen Stand gleiten (Eintragen, Löschen, Tag wechseln). */
const FLOWQ={b:"main .mac .bar i,main .wasb i",r:"main .gring",n:"main .hero svg text"};
const flowOk=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches&&!!Element.prototype.animate;
function flowSnap(){if(!flowOk())return null;const t=document.querySelectorAll(FLOWQ.n);
 return{b:[...document.querySelectorAll(FLOWQ.b)].map(x=>x.style.width),r:[...document.querySelectorAll(FLOWQ.r)].map(x=>x.getAttribute("stroke-dasharray")),
  n:t[0]&&t[0].textContent,l:t[1]&&t[1].textContent}}
/* skipHero: Der große Ring wird nach dem Eintragen schon von ringFx() bewegt */
function flowRun(s,skipHero){try{if(!s||!flowOk())return;const o={duration:620,easing:"cubic-bezier(.2,.8,.2,1)"},B=document.querySelectorAll(FLOWQ.b),G=document.querySelectorAll(FLOWQ.r);
 if(B.length===s.b.length)B.forEach((x,i)=>{if(x.style.width!==s.b[i])x.animate([{width:s.b[i]},{width:x.style.width}],o)});
 if(G.length===s.r.length)G.forEach((x,i)=>{const now=x.getAttribute("stroke-dasharray");if(now!==s.r[i]&&!(skipHero&&i===0))x.animate([{strokeDasharray:s.r[i]},{strokeDasharray:now}],o)});
 const t=document.querySelectorAll(FLOWQ.n);if(skipHero||!t[0]||!s.n||!t[1]||t[1].textContent!==s.l||t[0].textContent===s.n)return;
 const num=x=>+String(x).replace(/\D/g,""),end=t[0].textContent,a=num(s.n),b=num(end),t0=performance.now();if(!isFinite(a)||!isFinite(b))return;
 const step=()=>{if(!t[0].isConnected)return;const q=Math.min(1,(performance.now()-t0)/620),e=1-Math.pow(1-q,3);t[0].textContent=q<1?n0(a+(b-a)*e):end;if(q<1)requestAnimationFrame(step)};
 t[0].textContent=s.n;requestAnimationFrame(step)}catch(e){}}

/* ---------- Konfetti (Meilensteine) ---------- */
function confetti(){if(!flowOk())return;const w=innerWidth,H=innerHeight,cs=getComputedStyle(document.documentElement),C=["--a1","--a2","--c","--p","--f","--g"].map(k=>cs.getPropertyValue(k).trim()||"#fbbf24"),box=document.createElement("div");
 box.className="konf";document.body.appendChild(box);
 for(let i=0;i<54;i++){const e=document.createElement("i"),l=i%2,x0=l?w+10:-10,dx=(l?-1:1)*(w*(.15+Math.random()*.75)),up=H*(.3+Math.random()*.35),r=Math.random()*720-360;
  e.style.cssText=`left:${x0}px;top:${H*.62}px;background:${C[i%C.length]};width:${6+Math.random()*5}px;height:${8+Math.random()*7}px;border-radius:${i%3?2:9}px`;box.appendChild(e);
  e.animate([{transform:"none",opacity:1,easing:"cubic-bezier(.1,.7,.4,1)"},{transform:`translate(${dx*.75}px,${-up}px) rotate(${r}deg)`,opacity:1,offset:.38,easing:"cubic-bezier(.5,0,.9,.6)"},{transform:`translate(${dx}px,${H*.5}px) rotate(${r*2.4}deg)`,opacity:0}],{duration:1900+Math.random()*900,delay:Math.random()*160,fill:"both"})}
 setTimeout(()=>box.remove(),3200)}
