/* KingStats – Seitenwechsel wie in einer iPhone-App (23.12.2026)
   1. Fenster (Mahlzeit → Suche → Menge …): Beim Weitergehen schiebt sich die neue Seite von rechts herein, beim Zurückgehen liegt die
      vorherige sichtbar darunter – auch während des Zurückwischens. Dafür merkt sich NV je Schritt ein Standbild (DOM-Kopie) und die Rollhöhe.
   2. Unterseiten (Kalender, Profil, Gerichte …): Zurück-Pfeil oben links und Zurückwischen zur vorherigen Seite (VS = Verlauf).
   Nutzt die Bausteine aus index.html (view, go, render, fingerV, MRET, S). */
const NVE="cubic-bezier(.22,.8,.3,1)",NVMS=320,nvOk=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches&&!!Element.prototype.animate;

/* ---------- 1. Fenster ---------- */
const NV={st:[],key:null,cand:null,swiped:false,un:null};
/* Kennung einer Fensterseite: Art des Zurück-Knopfs + Titel (Mahlzeit und Suche heißen beide „Mittagessen“) */
function nvKey(sh){if(!sh.classList.contains("on"))return null;const b=sheetBack(sh),t=sh.querySelector(".top h1");if(!b||!t)return null;
 return(b.hasAttribute("data-mclose")?"m":b.hasAttribute("data-close")?"c":"b")+"|"+t.textContent}
function nvStill(el){const c=el.cloneNode(true);c.removeAttribute("id");c.querySelectorAll("[id]").forEach(e=>e.removeAttribute("id"));
 const a=el.querySelectorAll("input,textarea"),b=c.querySelectorAll("input,textarea");a.forEach((x,i)=>{if(b[i]&&x.type!=="file")b[i].value=x.value});
 c.inert=true;c.setAttribute("aria-hidden","true");return c}
/* Standbild unter bzw. über das echte Fenster legen */
function nvPut(s,over){const sh=$("sheet"),el=s.el;el.className="sheet on quiet still"+(over?" over":"");el.style.cssText="";sh.before(el);el.scrollTop=s.y;return el}
const nvSlide=(el,a,b)=>el.animate([{transform:`translate3d(${a}%,0,0)`},{transform:`translate3d(${b}%,0,0)`}],{duration:NVMS,easing:NVE});
function nvCheck(){const sh=$("sheet"),k=nvKey(sh),prev=NV.key;
 /* kurz leer (Fenster schließt und öffnet die Mahlzeit wieder): einen Moment abwarten */
 if(k===null){clearTimeout(NV.t);NV.t=setTimeout(()=>{if(nvKey($("sheet"))===null){NV.key=null;NV.st=[];NV.cand=null}},40);return}
 if(k===prev)return;NV.key=k;const c=NV.cand&&NV.cand.k===prev?NV.cand:null,sw=NV.swiped;NV.cand=null;NV.swiped=false;if(prev===null)return;
 let i=-1;NV.st.forEach((s,j)=>{if(s.k===k)i=j});
 if(i>=0){const s=NV.st[i];NV.st.length=i;sh.scrollTop=s.y;
  if(!sw&&c&&nvOk()){const top=nvPut(c,true);nvSlide(sh,-28,0);nvSlide(top,0,100).onfinish=()=>top.remove()}}
 else{NV.st.push(c||{k:prev,el:null,y:0});sh.scrollTop=0;
  if(c&&nvOk()){const un=nvPut(c,false);nvSlide(un,0,-28).onfinish=()=>{if(NV.un!==un)un.remove()};nvSlide(sh,100,0)}}}
new MutationObserver(nvCheck).observe(document.getElementById("sheet"),{childList:true});
/* vor jedem Tipp im Fenster: Standbild für den Fall, dass er die Seite wechselt */
document.addEventListener("click",ev=>{const sh=$("sheet");if(!sh.classList.contains("on")||!sh.contains(ev.target)||!ev.target.closest("button,[role=button],[data-pick]"))return;
 const k=nvKey(sh);if(k)NV.cand={k,el:nvStill(sh),y:sh.scrollTop}},true);
/* Zurückwischen: liegt die vorherige Seite bereit, kommt sie unter dem Finger zum Vorschein */
function nvUnder(ver){const s=NV.st[NV.st.length-1],b=sheetBack($("sheet"));if(!s||!s.el||!b||b.hasAttribute("data-rclose"))return null;
 const kind=s.k[0],to=b.hasAttribute("data-back")&&b.dataset.back!=="close"?"c":MRET?"m":null;NV.ver=!!ver;NV.un=kind===to?nvPut(s,false):null;if(NV.un){const e=$("nvd");e.style.display="block";e.style.top=$("sheet").offsetTop+"px";nvMove(0)}return NV.un}
function nvMove(q,ms){if(!NV.un)return;const e=$("nvd");e.style.transition=ms?`opacity ${ms}ms linear`:"none";e.style.opacity=String(.45*(1-q));
 /* beim Runterziehen liegt sie schon an ihrem Platz, beim Wischen nach rechts zieht sie von links nach */
 NV.un.style.transition=ms?`transform ${ms}ms ${NVE}`:"none";NV.un.style.transform=NV.ver?"translate3d(0,0,0)":`translate3d(${-28*(1-q)}%,0,0)`}
function nvDrop(ms){const u=NV.un;NV.un=null;if(u)setTimeout(()=>{u.remove();if(!NV.un)$("nvd").style.display="none"},ms||0)}
/* Abdunkelung hinter dem Fenster folgt beim Runterziehen dem Finger */
function shbTo(q){const e=$("shb");e.style.transition=q==null?"":"none";e.style.opacity=q==null?"":String(q)}

/* ---------- Tastatur: Höhe als --kb (untere Knöpfe bleiben sichtbar); Rollen in der Trefferliste schließt sie wie in iOS ---------- */
(function(){const vv=window.visualViewport;if(!vv)return;let r=0;
 const f=()=>{r=0;const a=document.activeElement,ed=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&vv.scale<1.02,k=ed?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0;
  document.documentElement.style.setProperty("--kb",(k>80?k:0)+"px")},q=()=>{if(!r)r=requestAnimationFrame(f)};
 vv.addEventListener("resize",q);vv.addEventListener("scroll",q);addEventListener("focusout",()=>setTimeout(q,60))})();
document.addEventListener("keydown",ev=>{if(ev.key==="Enter"&&ev.target.id==="q")ev.target.blur()});

/* ---------- 2. Unterseiten ---------- */
let VS=[],VP=null;
const isTab=v=>TABORD.includes(v);
/* von go() vor dem Zeichnen aufgerufen */
function vsGo(v,pv){if(v===pv)return;if(isTab(v)){VS=[];return}
 if(VS.length&&VS[VS.length-1].v===v){VS.pop();return}
 const m=document.querySelector("#app>main");VS.push({v:pv,y:scrollY,el:m?nvStill(m):null});if(VS.length>5)VS.shift()}
function goBack(){const s=VS[VS.length-1]||{v:"tag",y:0};go(s.v);scrollTo(0,s.y)}
const vpMay=t=>!isTab(view)&&!t.closest("input,select,textarea,.ich,.units,.sgs,.seg,iframe,video,.swc");
function vpStart(){const m=document.querySelector("#app>main"),s=VS[VS.length-1];if(!m)return;VP={m,W:innerWidth,x:0,n:null};$("app").classList.add("pgr");
 if(s&&s.el){const n=s.el;n.className="pgn "+[...s.el.classList].filter(c=>/^v-/.test(c)).join(" ");n.style.cssText="";n.style.top=m.offsetTop+scrollY-s.y+"px";$("app").appendChild(n);VP.n=n}
 vpPos(0)}
function vpPos(x,ms){const p=VP;p.x=x;[[p.m,x],[p.n,x-p.W]].forEach(([e,v])=>{if(e){e.style.transition=ms?`transform ${ms}ms ${NVE}`:"none";e.style.transform=`translate3d(${v}px,0,0)`}})}
function vpEnd(done){const p=VP;if(!p||p.fin)return;const v=fingerV().x,go=done&&(Math.abs(v)>.3?v>0:p.x>p.W/3),end=go?p.W:0,
  ms=Math.round(Math.max(170,Math.min(340,Math.abs(end-p.x)/Math.max(Math.abs(v),.9)*1.3)));void p.m.offsetWidth;vpPos(end,ms);p.fin=true;
 setTimeout(()=>{VP=null;$("app").classList.remove("pgr");if(p.n)p.n.remove();p.m.style.transition=p.m.style.transform="";if(go){render.noflow=true;goBack();render.noflow=false}},ms+20)}
