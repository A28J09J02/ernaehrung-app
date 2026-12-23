/* ===== KingStats – kleine Figur (23.12.2026) =====
   Steht nirgends dauerhaft, sondern taucht in passenden Momenten kurz auf:
   · von oben mit Sprechblase: ein Mini-Update am Tag (gespart, noch offen, nächste Stufe, heutiger Lauf)
   · bei echten Erfolgen: Meilenstein (im Fenster aus erfolge.js), mehr Gewicht im Gym, Lauf geschafft
   · schläft nachts und döst ein, wenn länger nichts passiert
   · ohne Worte: isst manchmal beim Eintragen mit, guckt von der Seite, von oben oder unten herein, läuft über die untere Leiste
   Regeln: Sie schimpft nie übers Essen, zeigt bei „zu viel“ kein trauriges Gesicht und sagt keinen Tagesgruß (am 22.12. entfernt).
   Zubehör wird über Meilenstein-Stufen freigeschaltet. Auswahl und Schalter: Mehr → App → Figur. */
const KF={g:null,gt:0,v:""},KF_PAUSE=240000,KF_MAX=5; /* Hereingucken: Mindestabstand, höchstens so oft am Tag */
const kfOn=()=>LS.get("figur",true)!==false,kfRm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Zeichnung ----------
   Alle Figuren haben dieselben beweglichen Teile, deshalb gelten alle Haltungen (CSS unten) für jede:
   kall Sprung/Stauchen · ksa Drehung (Salto) · kbo Körper · kko Kopf · kal/kar Arme · kfl/kfr Füße · kwl/kwr Ohren, Kiemen, Schopf ·
   kau Augen (ka1/ka2 einzeln) · kzu lachende, kzs schlafende Augen · kmu Mund zu, kma Mund offen · kst Stirnband · kek Keks */
/* flauschiger Umriss: Kreis aus kleinen Bögen */
const kfFell=(cx,cy,rx,ry,n,b)=>{const p=k=>{const a=k/n*2*Math.PI-Math.PI/2;return[cx+rx*Math.cos(a),cy+ry*Math.sin(a)]},f=x=>x.toFixed(1);let o="M"+p(0).map(f);
 for(let k=0;k<n;k++){const a=(k+.5)/n*2*Math.PI-Math.PI/2,q=p(k+1);o+=`Q${f(cx+(rx+b)*Math.cos(a))},${f(cy+(ry+b)*Math.sin(a))} ${q.map(f)}`}return o+"Z"};
const KF_BAND=(w,y)=>`<g class="kst"><path d="M${50-w} ${y}q${w}-12 ${2*w} 0l1.2 7q-${w+1.2}-12-${2*w+2.4} 0z"/><path d="M${49+w} ${y+1}l10-5-2 7 6 4-13 1z"/></g>`;
/* Gesicht: x Augenabstand zur Mitte, y Augenhöhe, r Augengröße, my Mundhöhe, w Mundbreite, wx/wy Wangen; schnabel ersetzt den Mund */
function kfGesicht({x,y,r,my,w=5.5,wx,wy,schnabel}){const L=50-x,R=50+x,auge=(cx,k)=>`<g class="${k}"><ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r*1.2}"/><circle class="kgl" cx="${cx+r*.34}" cy="${y-r*.46}" r="${r*.4}"/><circle class="kgl" cx="${cx-r*.36}" cy="${y+r*.46}" r="${r*.2}"/></g>`,
  bog=(cx,d)=>`M${cx-r-.6} ${y+(d>0?-1:1.5)}q${r+.6} ${d*r*1.25} ${2*r+1.2} 0`;
 return`<ellipse class="kwa" cx="${50-wx}" cy="${wy}" rx="4.8" ry="3"/><ellipse class="kwa" cx="${50+wx}" cy="${wy}" rx="4.8" ry="3"/><g class="kau">${auge(L,"ka1")}${auge(R,"ka2")}</g><path class="kzz" d="${bog(R,-1)}"/><path class="kzu" d="${bog(L,-1)+bog(R,-1)}"/><path class="kzs" d="${bog(L,1)+bog(R,1)}"/>
${schnabel?`<path class="kma" d="M44 ${my}h12q-1.5 9-6 9t-6-9z"/><path class="ksn" d="M43 ${my}q7-6 14 0-3 5-7 5t-7-5z"/>`:`<path class="kmu" d="M${50-w} ${my}q${w} ${w*1.1} ${2*w} 0"/><path class="kma" d="M${48.5-w} ${my-1}h${2*w+3}q-1 ${w*1.7}-${w+1.5} ${w*1.7}t-${w+1.5}-${w*1.7}z"/>`}`}
/* Arme: s Größe, x Schulter-Abstand zur Mitte, y Schulterhöhe */
const kfArme=(s,x,y,hand)=>`<g transform="translate(${50-x-24*s} ${y-70*s}) scale(${s})"><g class="kal"><path class="ka" d="M23 67C12 69 6 77 8 83c2 6 10 5 14-1l7-9z"/>${hand?'<circle class="kh" cx="12" cy="82" r="6"/>':""}</g></g><g transform="translate(${50+x-76*s} ${y-70*s}) scale(${s})"><g class="kar"><path class="ka" d="M77 67c11 2 17 10 15 16-2 6-10 5-14-1l-7-9z"/>${hand?'<circle class="kh" cx="88" cy="82" r="6"/>':""}</g></g>`;
const kfFuss=(x,rx=9.5,ry=5.5)=>`<g class="kfl"><ellipse class="kf0" cx="${50-x}" cy="101" rx="${rx}" ry="${ry}"/></g><g class="kfr"><ellipse class="kf0" cx="${50+x}" cy="101" rx="${rx}" ry="${ry}"/></g>`;
const kfKrone=(y,q)=>`<g class="kkr"><g transform="translate(50 ${y}) scale(${q}) translate(-50 -37)"><path d="M35 36l-3.5-17 9.5 7L50 12l9 14 9.5-7L65 36q-15-4.5-30 0z"/><circle cx="32" cy="18" r="2.6"/><circle cx="50" cy="11" r="3"/><circle cx="68" cy="18" r="2.6"/></g></g>`;
/* frei:{id,l} = erst ab dieser Meilenstein-Stufe wählbar · krone = trägt schon eine */
const KF_ART={
 knuffel:{krone:1,z:{k:[38,20],a:[12.5,62,5.8],h:78},n:"Knuffel",s:"flauschig, mit Krone",css:"--k:color-mix(in srgb,var(--a1) 62%,#fff);--kf:color-mix(in srgb,var(--a1) 88%,#fff)",
  fuss:kfFuss(12),koerper:`<path class="kk" d="${kfFell(50,66,32,31,15,7.5)}"/><ellipse class="kt" cx="50" cy="83" rx="18" ry="13"/>`,arme:kfArme(1,26,70),
  kopf:kfGesicht({x:12.5,y:62,r:5.8,my:71.5,wx:22,wy:72})+KF_BAND(29.5,50)+kfKrone(38,1),kek:90},
 lauscher:{krone:1,z:{k:[29,18],a:[13,49,6.8],h:72},n:"Lauscher",s:"hört alles, trägt Krone",css:"--k:#ecc9a0;--kf:#c99b6d;--ka:color-mix(in srgb,var(--a1) 78%,#fff);--kh:#ecc9a0",
  fuss:kfFuss(10,8,4.5),koerper:`<path fill="color-mix(in srgb,var(--a1) 78%,#fff)" d="M50 64C35 65 25 82 22 99q28 9 56 0C75 82 65 65 50 64z"/><path fill="#f7ead6" d="M50 72l-8 30q8 1.5 16 0z"/>`,arme:kfArme(.78,19,79,1),
  kopf:`<g class="kwl"><path class="kk" d="M31 38C17 23 2 17-9 20-6 37 7 53 29 57z"/><path fill="#f0958c" d="M28 43C18 32 7 25-2 25 2 38 12 48 27 52z"/></g><g class="kwr"><path class="kk" d="M69 38c14-15 29-21 40-18-3 17-16 33-38 37z"/><path fill="#f0958c" d="M72 43c10-11 21-18 30-18-4 13-14 23-29 27z"/></g>
<path fill="color-mix(in srgb,var(--a1) 60%,#fff)" d="M31 67q19 11 38 0l3 6q-22 13-44 0z"/><path fill="#f5c04a" d="M50 70l1.9 3.8 4.2.6-3 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3-3 4.2-.6z"/>
<path class="kk" d="M50 25C33 25 22 36 22 49c0 14 12 22 28 22s28-8 28-22C78 36 67 25 50 25z"/><ellipse fill="#fff" opacity=".35" cx="50" cy="61" rx="13" ry="8"/><path fill="#8a5a44" d="M47.5 56.5h5q-1 3-2.5 3t-2.5-3z"/>`+kfGesicht({x:13,y:49,r:6.8,my:62,w:4.5,wx:21,wy:59})+KF_BAND(25,36)+kfKrone(29,.74),kek:80},
 weiser:{z:{k:[32,17],a:[13.5,51,7.4],h:72},n:"Mini-Meister",s:"klein, grün, weise",css:"--k:#a8cc8c;--kf:#8aae70;--ka:#b8946a;--kh:#a8cc8c",
  fuss:kfFuss(9,7,4),koerper:`<path fill="#b8946a" d="M50 62C33 64 23 82 20 100q30 9 60 0C77 82 67 64 50 62z"/><path fill="#9c7a54" d="M50 70l-5 33q5 .8 10 0z"/><path fill="none" stroke="#7d6040" stroke-width="3" d="M27 89q23 7 46 0"/><rect x="46" y="88" width="8" height="7" rx="2" fill="#f5c04a"/>`,arme:kfArme(.8,20,79,1),
  kopf:`<g class="kwl"><path class="kk" d="M31 43C14 33-6 30-20 37-12 50 8 60 29 60z"/><path fill="#e3a79a" d="M28 47C14 40-2 37-12 40-5 49 11 55 27 55z"/></g><g class="kwr"><path class="kk" d="M69 43c17-10 37-13 51-6-8 13-28 23-49 23z"/><path fill="#e3a79a" d="M72 47c14-7 30-10 40-7-7 9-23 15-39 15z"/></g>
<path fill="#dcc29b" d="M27 66q23 13 46 0l5 9q-28 15-56 0z"/><path fill="#c9ad84" d="M50 73l5 9-5 5-5-5z"/><path class="kk" d="M50 29C32 29 21 39 21 51c0 13 13 21 29 21s29-8 29-21C79 39 68 29 50 29z"/>
<g fill="none" stroke="#f4f7ee" stroke-width="1.6" stroke-linecap="round"><path d="M44 30q-2-5-6-6M50 29q0-6-2-9M56 30q2-5 6-5"/></g><g fill="none" stroke="#86a86d" stroke-width="1.6" stroke-linecap="round"><path d="M43 36.5q7-2 14 0M45.5 40q4.5-1.3 9 0"/></g><ellipse fill="#8fb475" cx="50" cy="59" rx="3" ry="1.9"/>`+kfGesicht({x:13.5,y:51,r:7.4,my:64,w:4.5,wx:22.5,wy:61})+KF_BAND(26,40),kek:82},
 fuchs:{z:{k:[30,18],a:[12,50,5.8],h:72},n:"Fuchs",s:"flink auf langen Läufen",css:"--k:#f0893e;--kf:#5b3a2e;--ka:#f0893e;--kh:#5b3a2e",
  fuss:kfFuss(10,8,4.5),koerper:`<g class="ksz"><path class="kk" d="M60 96c20 8 41-6 38-34-2-9-11-10-13-2-3 13-9 20-25 22z"/><path fill="#fff" d="M98 64c-1-11-11-13-13-4-1 5-2 8-4 11q9 3 17-7z"/></g><path class="kk" d="M50 62c-14 0-21 12-21 24 0 12 9 16 21 16s21-4 21-16c0-12-7-24-21-24z"/><path fill="#fff" d="M50 68c-8 0-12 9-12 18 0 10 5 14 12 14s12-4 12-14c0-9-4-18-12-18z"/>`,arme:kfArme(.74,18,79,1),
  kopf:`<g class="kwl"><path class="kk" d="M24 46C18 32 19 17 23 9q15 7 24 22z"/><path fill="#5b3a2e" d="M27 34q-2-10 0-17 8 5 13 12z"/></g><g class="kwr"><path class="kk" d="M76 46c6-14 5-29 1-37Q62 16 53 31z"/><path fill="#5b3a2e" d="M73 34q2-10 0-17-8 5-13 12z"/></g>
<path fill="var(--a1)" d="M32 68q18 11 36 0l3 7q-21 12-42 0z"/><path class="kk" d="M50 27C31 27 19 40 17 55c8 10 20 17 33 17s25-7 33-17C81 40 69 27 50 27z"/><path fill="#fff" d="M17 55c9-1 18 1 24 3 4 1 6-3 9-3s5 4 9 3c6-2 15-4 24-3-8 10-20 17-33 17S25 65 17 55z"/><path fill="#2a2024" d="M46.5 56h7q-1 4-3.5 4t-3.5-4z"/>`+kfGesicht({x:14,y:48.5,r:5.7,my:62.5,w:4.5,wx:23,wy:59})+KF_BAND(27,38),kek:80},
 axolotl:{z:{k:[30,22],a:[17.5,49,5.6],h:72},n:"Axolotl",s:"grinst immer",css:"--k:#f9b4c4;--kf:#ee8fa6;--ka:#f9b4c4",
  fuss:kfFuss(11,8,4.5),koerper:`<g class="ksz"><path fill="#ee8fa6" d="M60 92c14 10 32 4 35-16-8 6-20 5-30 3z"/><path class="kk" d="M60 92c11 6 23 2 28-9-8 3-15 1-23-1z"/></g><path class="kk" d="M50 62c-14 0-21 11-21 23 0 12 9 17 21 17s21-5 21-17c0-12-7-23-21-23z"/><ellipse class="kt" cx="50" cy="87" rx="13" ry="12"/>`,arme:kfArme(.72,18,79),
  kopf:`${[["kwl",1],["kwr",-1]].map(([c,d])=>`<g class="${c}">${[[24,38,8,24],[19,48,0,42],[22,59,5,61]].map(([a,b,e,f])=>{const X=v=>d>0?v:100-v;return`<path fill="none" stroke="#e8607f" stroke-width="7" stroke-linecap="round" d="M${X(a)} ${b}L${X(e)} ${f}"/>${[.4,.7,1].map(t=>`<circle cx="${(X(a)+(X(e)-X(a))*t).toFixed(1)}" cy="${(b+(f-b)*t).toFixed(1)}" r="${(6.4-t*1.6).toFixed(1)}" fill="#e8607f"/>`).join("")}<path fill="none" stroke="#f58ba3" stroke-width="2.6" stroke-linecap="round" d="M${X(a)} ${b}L${X(e+1.5)} ${f+(b-f)*.1}"/>`}).join("")}</g>`).join("")}
<path fill="var(--a1)" d="M33 69q17 9 34 0l2 5q-9 5-15 5l-4 8-4-8q-6 0-15-5z"/><path class="kk" d="M50 27C30 27 17 37 17 51c0 14 14 21 33 21s33-7 33-21C83 37 70 27 50 27z"/><g fill="#ee8fa6" opacity=".7"><circle cx="41" cy="34" r="1.8"/><circle cx="47" cy="32" r="1.3"/><circle cx="60" cy="35" r="1.8"/></g>`+kfGesicht({x:17.5,y:49,r:5.6,my:56.5,w:8,wx:25,wy:58})+KF_BAND(27,37),kek:78},
 pinguin:{z:{k:[27,17],a:[11,50,5.8],h:72},n:"Pinguin",s:"mit Schal, immer startklar",css:"--k:#6c8fcb;--kf:#f7a63b;--ka:#5a7dba",
  fuss:kfFuss(11,10,5),koerper:`<path class="kk" d="M50 22C71 22 81 46 81 70c0 23-12 33-31 33S19 93 19 70C19 46 29 22 50 22z"/><path class="kk" d="M44 25c-2-7 0-11 3-14 0 4 1 5 2 6 2-4 5-5 8-5-3 4-3 8-1 13z"/><ellipse fill="#fff" cx="50" cy="83" rx="21" ry="18"/>`,arme:kfArme(.95,27,68),
  kopf:`<path fill="#fff" d="M50 41c-5-6-13-6-18 0-6 8-2 21 7 24 7 2 15 2 22 0 9-3 13-16 7-24-5-6-13-6-18 0z"/>`+kfGesicht({x:11,y:50,r:5.8,my:58.5,wx:19,wy:59,schnabel:1})+`<path fill="var(--a1)" d="M22 66q28 12 56 0l2 8q-30 13-60 0z"/><path fill="color-mix(in srgb,var(--a1) 80%,#000)" d="M60 75l11-3 4 17-10 3z"/>`+KF_BAND(27,37),kek:84},
 baer:{frei:{id:"rad",l:2},z:{k:[17,17],a:[10.5,47,5.4],h:76},n:"Astrobär",s:"träumt vom Mond",css:"--k:#c48f5f;--kf:#dfe5ec;--ka:#eef2f6;--kh:var(--a1)",
  fuss:kfFuss(11,10,5.5),koerper:`<rect x="25" y="70" width="50" height="26" rx="9" fill="#aab4c0"/><path fill="#eef2f6" d="M50 66c-15 0-23 11-23 22 0 11 9 14 23 14s23-3 23-14c0-11-8-22-23-22z"/><rect x="39" y="82" width="22" height="12" rx="4" fill="#cfd7e0"/><circle cx="45" cy="88" r="2.4" fill="#f2685f"/><circle cx="51" cy="88" r="2.4" fill="#f5c04a"/><circle cx="57" cy="88" r="2.4" fill="#3ccf8e"/>`,arme:kfArme(.86,21,80,1),
  kopf:`<circle cx="50" cy="46" r="32" fill="#8fb6e8" opacity=".25"/><circle class="kk" cx="33" cy="30" r="8"/><circle class="kk" cx="67" cy="30" r="8"/><circle cx="33" cy="30" r="4.2" fill="#e9b98d"/><circle cx="67" cy="30" r="4.2" fill="#e9b98d"/><path class="kk" d="M50 25C35 25 26 35 26 48c0 13 11 20 24 20s24-7 24-20C74 35 65 25 50 25z"/><ellipse cx="50" cy="58" rx="11" ry="8" fill="#f0d3b2"/><ellipse cx="50" cy="54" rx="3.6" ry="2.5" fill="#4a2f22"/>`+kfGesicht({x:11.5,y:46,r:5.4,my:59,w:4.2,wx:18,wy:55})+KF_BAND(23,36)+`<circle cx="50" cy="46" r="32" fill="none" stroke="#eef2f6" stroke-width="4"/><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7" d="M25 38q4-11 14-16"/><path fill="var(--a1)" d="M31 73q19 9 38 0l1 5q-20 9-40 0z"/>`,kek:84},
 drache:{frei:{id:"km",l:2},z:{k:[30,18],a:[13,49,6],h:73},n:"Drache",s:"gibt immer Vollgas",css:"--k:#9d84e8;--kf:#7f66cc;--ka:#9d84e8",
  fuss:kfFuss(11,9,5),koerper:`<g class="kwl"><path fill="#f5a35c" d="M32 78C22 62 8 56-4 58q4 7 2 13 7-1 9 6 7-2 10 5 6-2 13 3z"/></g><g class="kwr"><path fill="#f5a35c" d="M68 78c10-16 24-22 36-20q-4 7-2 13-7-1-9 6-7-2-10 5-6-2-13 3z"/></g><g class="ksz"><path class="kk" d="M62 92c14 9 27 5 32-7l5 3-1-13-12 4 4 3c-5 6-14 6-25 0z"/></g><path class="kk" d="M50 61c-15 0-23 13-23 25 0 12 9 16 23 16s23-4 23-16c0-12-8-25-23-25z"/><path fill="#fbe3a6" d="M50 68c-9 0-13 9-13 18 0 11 5 14 13 14s13-3 13-14c0-9-4-18-13-18z"/><path fill="none" stroke="#ecc779" stroke-width="2" stroke-linecap="round" d="M40 81h20M39 88h22M41 95h18"/>`,arme:kfArme(.74,19,79),
  kopf:`<path fill="#fbe3a6" d="M31 35q-9-8-8-20 10 4 15 14zM69 35q9-8 8-20-10 4-15 14z"/><path fill="#7f66cc" d="M43 28l2-9 5 5 5-5 2 9z"/><path class="kk" d="M50 26C32 26 22 37 22 50c0 9 6 14 11 17 5 4 11 5 17 5s12-1 17-5c5-3 11-8 11-17C78 37 68 26 50 26z"/><ellipse cx="50" cy="61" rx="17" ry="9.5" fill="#b7a3f2"/><circle cx="45.5" cy="56.5" r="1.4" fill="#5f49a8"/><circle cx="54.5" cy="56.5" r="1.4" fill="#5f49a8"/>`+kfGesicht({x:13.5,y:47.5,r:6,my:61.5,w:6,wx:23,wy:58})+`<path class="kfeuer" fill="#ffb02e" d="M50 71c-7 6-8 13-3 19 0-4 2-5 3-7 1 2 3 3 3 7 5-6 4-13-3-19z"/>`+KF_BAND(26,37),kek:82}};
/* Stufe schon erreicht? (Stände aus erfolge.js) */
const kfHat=f=>{const H=LS.get("erf",{})||{};return[0,1,2,3,4].some(i=>i>=f.l&&H[f.id+"-"+i]!==undefined)};
const kfArtFrei=k=>!KF_ART[k].frei||kfHat(KF_ART[k].frei);
const kfArt=()=>{const k=LS.get("figur_art","knuffel");return KF_ART[k]&&kfArtFrei(k)?k:"knuffel"};
/* ---------- Zubehör ---------- id/l = Thema und Stufe aus erfolge.js, ab der es frei ist */
const kfKopf=(z,b,g)=>`<g class="khut" transform="translate(50 ${z.k[0]}) scale(${z.k[1]/b})">${g}</g>`;
const kfMuetze=(f,b)=>z=>kfKopf(z,20,`<path fill="${f}" d="M-19 5Q-14-20 6-19 27-18 31 4 24-8 17-3L19 5Q0-3-19 5z"/><path fill="${b}" d="M-21 3Q0-7 21 3l1 6Q0-1-22 9z"/><circle cx="31" cy="7" r="5" fill="${b}"/>`);
const KF_ZUB={
 krone:{n:"Krone",immer:1,z:z=>kfKrone(z.k[0],z.k[1]/24)},
 brille:{n:"Sonnenbrille",id:"streak",l:1,z:z=>{const[x,y,r]=z.a,w=r*1.65,q=X=>`M${X-w} ${y-r*1.1}h${2*w}q1 ${r*2.7}-${w} ${r*2.7}t-${w}-${r*2.7}z`;return`<g><path fill="#15181c" d="${q(50-x)}${q(50+x)}M${50-x} ${y-r*1.1}h${2*x}v2.6h-${2*x}z"/><path fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55" d="M${50-x-w*.5} ${y+r*.5}l${r*.7}-${r}M${50+x-w*.5} ${y+r*.5}l${r*.7}-${r}"/></g>`}},
 party:{n:"Partyhut",id:"tage",l:1,z:z=>kfKopf(z,20,'<path fill="#6d74ff" d="M-14 5L1-30 15 4Q0 10-14 5z"/><path fill="#fbbf24" d="M-9.5-6L-4.5-17 9.5-10 12-3z"/><circle cx="1" cy="-31" r="5" fill="#f472b6"/>')},
 umhang:{n:"Umhang",id:"woche",l:1,hinten:1,z:z=>`<path fill="#e5484d" d="M30 ${z.h-6}Q8 88 9 106q14-5 27 0 14-5 28 0 13-5 27 0 1-18-21-${112-z.h}z"/><path fill="#b93238" d="M30 ${z.h-6}Q17 90 18 104l6-1Q24 88 36 ${z.h}z"/>`,vorn:z=>`<path fill="#e5484d" d="M28 ${z.h-5}q22 9 44 0l1 5q-23 10-46 0z"/><circle cx="50" cy="${z.h+2}" r="3.6" fill="#f5c04a"/>`},
 medaille:{n:"Goldmedaille",id:"lauf",l:2,z:z=>`<path fill="none" stroke="#3d8bff" stroke-width="4" d="M36 ${z.h-5}L50 ${z.h+8} 64 ${z.h-5}"/><circle cx="50" cy="${z.h+12}" r="8" fill="#f5c04a"/><circle cx="50" cy="${z.h+12}" r="5.4" fill="#e0a52e"/><path fill="#fff3cf" d="M49 ${z.h+9}l2.4-1v8h-2.2v-5.4l-1.2.5z"/>`},
 hantel:{n:"Hantel",id:"gym",l:1,arm:1,z:()=>'<g transform="translate(89 82) rotate(-12) scale(1.35)"><path stroke="#c8ced6" stroke-width="3" d="M-11 0h22"/><rect x="-15" y="-8" width="6" height="16" rx="2.5" fill="#59616c"/><rect x="9" y="-8" width="6" height="16" rx="2.5" fill="#59616c"/></g>'},
 muetze:{n:"Schlafmütze",id:"schlaf",l:1,z:kfMuetze("#6d74ff","#fff")},
 kranz:{n:"Siegerkranz",id:"tm",l:2,z:z=>kfKopf(z,20,[-1,1].map(d=>[0,1,2,3,4].map(i=>{const a=(i*17+6)*Math.PI/180,x=d*21*Math.sin(a),y=-1+15*(1-Math.cos(a))*1.2-1;return`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.2" ry="2.7" fill="${i%2?"#e0a52e":"#f5c04a"}" transform="rotate(${d*(i*17-30)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}).join("")).join(""))},
 /* kommt von selbst im Advent, steht nicht in der Auswahl */
 weihnacht:{n:"Weihnachtsmütze",still:1,z:kfMuetze("#e5383b","#fff")}};
const kfZubDa=()=>Object.keys(KF_ZUB).filter(k=>!KF_ZUB[k].still&&!(k==="krone"&&KF_ART[kfArt()].krone)),kfFreiZub=()=>kfZubDa().filter(k=>KF_ZUB[k].immer||kfHat(KF_ZUB[k]));
const kfZub=()=>{const k=LS.get("figur_zub","");return KF_ZUB[k]&&kfFreiZub().includes(k)?k:""};
const kfNacht=()=>{const x=new Date().getHours();return x>=23||x<6};
/* Was sie gerade trägt: nachts immer die Schlafmütze; ohne eigene Wahl im Dezember bis zum 26. Weihnachtsmütze, an Silvester und Neujahr Partyhut */
const kfTracht=()=>{const d=TODAY().slice(5);return kfNacht()?"muetze":kfZub()||(kfArt()==="lauscher"?"":d>="12-01"&&d<="12-26"?"weihnacht":d==="12-31"||d==="01-01"?"party":"")};

const kfSvg=(k=kfArt(),zub=kfTracht())=>{const a=KF_ART[k],Z=KF_ZUB[zub],g=Z?Z.z(a.z):"",kopf=Z&&!Z.hinten&&!Z.arm&&zub!=="medaille";
 return`<svg viewBox="0 0 100 112" aria-hidden="true" class="${Z&&/khut|kkr/.test(g)?"hut":""}" style="${a.css}"><ellipse class="ksh" cx="50" cy="106" rx="27" ry="3.6"/><g class="kall"><g class="ksa">${Z&&Z.hinten?g:""}${a.fuss}<g class="kbo">${a.koerper}<g class="kko">${a.kopf}${kopf?`<g class="kneu">${g}</g>`:""}</g>${zub==="medaille"?g:""}${Z&&Z.vorn?Z.vorn(a.z):""}${Z&&Z.arm?a.arme.replace(/<\/g><\/g>$/,g+"</g></g>"):a.arme}<g class="kek" transform="translate(0 ${a.kek-86})"><g class="kkb"><circle cx="50" cy="86" r="8.5" fill="#d9a05b"/><circle cx="47" cy="83.5" r="1.7" fill="#6b4226"/><circle cx="53.5" cy="85" r="1.7" fill="#6b4226"/><circle cx="48.5" cy="89.5" r="1.7" fill="#6b4226"/></g></g></g></g></g><g class="kz"><text x="78" y="30" font-size="13">z</text><text x="88" y="16" font-size="17">z</text></g></svg>`};
const kfBild=(m,o={})=>`<span class="kf k-${m}">${kfSvg(o.art,o.zub)}</span>`;
/* Haltung eines Elements wechseln, auch dieselbe noch einmal von vorn */
function kfPose(e,m){if(!e||!e.isConnected)return;e.className="kf";void e.offsetWidth;e.className="kf k-"+m}
/* Ablauf: [[Haltung, ms], …] */
function kfFolge(e,L){if(!e)return;(e.kft||[]).forEach(clearTimeout);e.kft=[];let t=0;for(const[m,ms]of L){if(t)e.kft.push(setTimeout(()=>kfPose(e,m),t));else kfPose(e,m);t+=ms}}

/* ---------- Merker des Tages ---------- */
const kfTag=()=>{const s=LS.get("figur_tag",null);return s&&s.d===TODAY()?s:{d:TODAY()}},kfNeu=k=>{const s=kfTag();if(s[k])return false;s[k]=1;LS.set("figur_tag",s);return true};
const kfTippt=()=>/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"");
const kfFrei=()=>!document.hidden&&!KF.g&&!KF.b&&!$("sheet").classList.contains("on")&&!$("drawer").classList.contains("on")&&!$("feier")&&!$("toast").classList.contains("on");
/* heutiger Lauf: p offener geplanter Lauf oder null, a heute gelaufene km oder null */
function kfLauf(){const T=TODAY(),p=planDay(T),a=(C.store&&C.store.acts||[]).filter(x=>x.date===T&&isRunA(x));
 return{p:p&&(p.type==="run"||p.type==="race")&&!planActs(T,p).length?p:null,a:a.length?a.reduce((s,x)=>s+(x.km||0),0):null}}

/* ---------- Bote: kommt von oben mit Sprechblase ---------- */
function kfBoteWeg(){const b=KF.b;if(!b)return;KF.b=null;clearTimeout(KF.bt);b.classList.remove("on");setTimeout(()=>b.remove(),380)}
function kfBote({t,s="",m="wink",ziel="",ms=6000}){kfBoteWeg();kfGastWeg();const b=document.createElement("div");b.className="kfb";b.setAttribute("role","status");
 b.innerHTML=`<button data-kfb="${h(ziel)}">${kfBild(m)}<span class="kfs"><b>${h(t)}</b>${s?`<small>${h(s)}</small>`:""}</span></button>`;document.body.appendChild(b);KF.b=b;void b.offsetWidth;b.classList.add("on");
 const e=b.querySelector(".kf");kfFolge(e,m==="salto"?[["guck",450],["salto",1300],["freu",2400],["wink",9e3]]:m==="lauf"?[["lauf",3600],["zwink",9e3]]:[["wink",2200],["zwink",1500],["ruhe",9e3]]);KF.bt=setTimeout(kfBoteWeg,ms)}

/* ---------- Mini-Update: eins am Tag ----------
   Oben das, was gut lief, darunter der nächste Schritt. Lief gestern nichts Besonderes, zählt etwas anderes – nie eine Rüge. */
function kfUpdate(){const T=TODAY(),g=EK.add(T,-1),L=kfLauf(),i=info(g),cr=(AUSR.credits||{})[g],P=ausOn()?potSum(T):{sum:0},sk=render.sk||streaks(),A=[],heute=planDay(T);
 if(L.p&&L.p.type==="race")return{t:"Heute ist dein Rennen!",s:"Du hast dafür trainiert. Ruhig loslaufen, dann genießen.",m:"lauf",ziel:"meintag"};
 /* Gespartes nur loben, wenn der Tag vollständig und nicht zu wenig gegessen war */
 if(cr&&cr.saved>=50&&i.full&&i.s.kcal>=.75*i.t.kcal)A.push([`Gestern ${n0(cr.saved)} kcal gespart`,3]);
 else if(i.full&&(i.grade==="g"||i.grade==="n"))A.push(["Gestern im Ziel geblieben",3]);
 const y=(C.store&&C.store.acts||[]).filter(a=>a.date===g&&isRunA(a)&&a.km>=1);if(y.length)A.push([`Gestern ${n1(y.reduce((s,a)=>s+a.km,0))} km gelaufen`,2]);
 const near=erfListe().filter(s=>s.l<4&&s.q>=.8&&s.v!=null&&!s.x.inv&&!["schritte","schlaf"].includes(s.x.id)).sort((a,b)=>b.q-a.q)[0];
 if(near)A.push([`${near.x.t}: ${erfRest(near).replace(/^Noch/,"noch")}`,1]);
 if(sk.n>=3)A.push([`${sk.n} Tage in Folge eingetragen`,1]);
 if(!A.length&&!L.p)return null;
 const top=Math.max(0,...A.map(a=>a[1])),B=A.filter(a=>a[1]===top||a[1]===1&&top<3),t=B.length?B[new Date(T+"T12:00:00").getDate()%B.length][0]:"Heute wird gelaufen";
 return{t,s:L.p?`Heute ${L.p.km?`stehen ${n1(L.p.km)} km an`:"steht dein Lauf an"}. Du schaffst das!`:heute&&heute.type==="rest"&&heute.hasAdj?"Heute ist Pause. Erholung macht dich schneller.":P.sum>=50?`Noch ${n0(P.sum)} kcal offen${(AUSR.share||{})[T]>=50?`, heute ${n0(AUSR.share[T])} davon`:""}. Du schaffst das!`:"Weiter so!",m:L.p?"lauf":"wink",ziel:L.p?"meintag":""}}

/* ---------- Erfolge ---------- */
/* Fenster „Meilenstein“ (erfolge.js): Die Figur steht oben auf der Kante, Neues trägt sie gleich */
const kfNeuIn=(O,n)=>n.i<0?null:Object.keys(O).find(k=>{const f=O===KF_ART?O[k].frei:O[k];return f&&f.id===n.x.id&&f.l===n.i});
function kfFeier(n){kfBoteWeg();kfGastWeg();if(!kfOn())return"";const z=kfNeuIn(KF_ZUB,n),art=kfNeuIn(KF_ART,n)||kfArt();if(z)LS.set("figur_zub",z);
 setTimeout(()=>{const e=document.querySelector("#feier .kf");kfFolge(e,[["salto",1300],["freu",1700],["salto",1300],["tanz",3200],["wink",2600],["freu",9e4]])},420);return`<span class="kfj">${kfBild("ruhe",{art})}</span>`}
const kfNeuText=n=>{if(!kfOn())return"";const z=kfNeuIn(KF_ZUB,n),a=kfNeuIn(KF_ART,n);return a||z?`<p class="kfn">${a?`Neue Figur: <b>${KF_ART[a].n}</b>`:`Neu für deine Figur: <b>${KF_ZUB[z].n}</b>`}</p>`:""};
/* mehr Gewicht als je zuvor an dieser Übung (nur heute, nicht beim allerersten Eintrag) – x = {d, k, kg}, vor dem Speichern aufrufen */
function kfKraft(x){if(!kfOn()||x.d!==TODAY()||!x.kg)return;const L=((C.gewichte||{})[x.k]||[]).filter(e=>e.d<x.d),max=Math.max(0,...L.map(e=>e.kg));if(!max||x.kg<=max)return;
 const name=x.k.charAt(0).toUpperCase()+x.k.slice(1);clearTimeout(kfKraft.t);kfKraft.t=setTimeout(()=>{if(!document.hidden&&!$("feier")&&kfNeu("kg-"+x.k))kfBote({t:`${name}: ${gwFmt(x.kg)} kg`,s:`${gwFmt(Math.round((x.kg-max)*4)/4)} kg mehr als bisher. Stark!`,m:"salto"})},500)}

/* ---------- Hereingucken, ohne Worte ----------
   li/re Bildschirmrand · ob unter der Kopfzeile, kopfüber · un über der unteren Leiste · es steht dort und isst · geht läuft über die untere Leiste */
function kfGastWeg(){if(!KF.g)return;clearTimeout(KF.gx);const g=KF.g;KF.g=null;if(g.classList.contains("lang")){g.style.transition="transform .4s ease-in,opacity .4s";g.style.transform="translateY(60px)";g.style.opacity=0;setTimeout(()=>g.remove(),420)}else g.remove()}
function kfGast(ort,L,dauer){kfGastWeg();const top=document.querySelector("#app>.top"),tabs=document.querySelector("#app .tabs"),W=innerWidth,g=document.createElement("div");
 const y0=top?Math.max(0,top.getBoundingClientRect().bottom):0,y1=tabs?tabs.getBoundingClientRect().top:innerHeight,q=.2+Math.random()*.6,ms=dauer||(ort==="geht"?8200:4300);
 g.className="kfg g-"+ort;g.style.cssText=ort==="ob"?`top:${y0}px;left:${q*(W-96)}px`:ort==="un"?`top:${y1-90}px;left:${q*(W-96)}px`:ort==="es"?`top:${y1-108}px;left:${dauer?q*(W-96):(W-96)/2}px`:ort==="geht"?`top:${y1-78}px;left:0;right:0`:`top:${y0+(y1-y0-110)*q}px;${ort==="li"?"left":"right"}:0`;
 g.innerHTML=`<button data-kfg="1" aria-label="Figur antippen">${kfBild("guck")}</button>`;if(dauer)g.style.setProperty("--d",dauer/1000+"s");document.body.appendChild(g);KF.g=g;KF.gt=Date.now();
 kfFolge(g.querySelector(".kf"),L||(ort==="geht"?[["geh",3000],["guck",900],[Math.random()<.5?"salto":"wink",1400],["geh",9e3]]:[["guck",1500],[["wink","zwink","tanz","freu"][Math.floor(Math.random()*4)],9e3]]));KF.gx=setTimeout(kfGastWeg,ms)}
/* Schläft über der unteren Leiste: nachts beim Öffnen, tagsüber, wenn 25 Sekunden lang nichts passiert (höchstens 2-mal am Tag).
   Berührt er den Bildschirm, wacht sie auf, zwinkert und geht; ein Tipp auf sie selbst: sie winkt verschlafen und schläft nachts weiter. */
function kfSchlaf(ms){kfGast("es",[["schlaf",9e5]],ms);if(KF.g){KF.g.dataset.zz=1;KF.g.classList.add("lang")}}
function kfWach(){const g=KF.g;if(!g||!g.dataset.zz)return;delete g.dataset.zz;kfFolge(g.querySelector(".kf"),[["guck",700],["zwink",9e3]]);clearTimeout(KF.gx);KF.gx=setTimeout(kfGastWeg,2300)}
const KF_ORT=["li","re","ob","un","geht"];
function kfVielleicht(){if(!kfOn()||kfRm()||!kfFrei()||kfTippt()||!TABORD.includes(view)||Date.now()-KF.gt<KF_PAUSE)return;if(kfNacht())return kfSchlaf(12000);
 const s=kfTag();if((s.g||0)>=KF_MAX||Math.random()<.4)return;s.g=(s.g||0)+1;LS.set("figur_tag",s);
 const O=KF_ORT.filter(o=>o!==KF.lo);KF.lo=O[Math.floor(Math.random()*O.length)];kfGast(KF.lo)}
/* Essen eingetragen: isst ab und zu mit (jedes dritte Mal, höchstens 2-mal am Tag) – egal wie viel es war */
function kfMampf(){if(!kfOn()||kfRm())return;const s=kfTag();s.e=(s.e||0)+1;const ja=s.e%3===1&&(s.m||0)<2;if(ja)s.m=(s.m||0)+1;LS.set("figur_tag",s);if(ja)setTimeout(()=>{if(kfFrei())kfGast("es",[["mampf",3000],["zwink",9e3]])},700)}

/* ---------- Wann? Nach jedem Zeichnen und bei der Rückkehr in die App ---------- */
function kfCheck(){if(!kfOn())return;if(KF.v!==view){KF.v=view;kfGastWeg();clearTimeout(KF.wt);KF.wt=setTimeout(kfVielleicht,5000)}
 clearTimeout(KF.ct);KF.ct=setTimeout(()=>{try{if(document.hidden||!TABORD.includes(view))return;
  /* gerade etwas anderes im Weg (Laden, Fenster, Hinweis, Tastatur): etwas später noch einmal */
  if(!C.store||!C.profil||status==="lädt"||!kfFrei()||kfTippt())return void(KF.ct=setTimeout(kfCheck,3000));
  const L=kfLauf(),s=kfTag();
  if(L.a>=1&&kfNeu("lauf"))return kfBote({t:`${n1(L.a)} km gelaufen`,s:"Stark! Genieß die Pause.",m:"salto"});
  if(view==="tag"&&cur===TODAY()&&!s.up&&!kfNacht()){const u=kfUpdate();if(u&&kfNeu("up"))kfBote(u)}}catch(e){errLog("Figur: "+e.message,e.stack)}},1800)}
(function blinzel(){setTimeout(()=>{if(!document.hidden&&!kfRm())document.querySelectorAll(".kfb .kf,.kfg .kf,.kfa .kf,.kfh .kf").forEach(e=>{if(Math.random()<.5){e.classList.add("bl");setTimeout(()=>e.classList.remove("bl"),140)}});blinzel()},1800+Math.random()*1800)})();
KF.tp=Date.now();for(const e of ["pointerdown","scroll"])addEventListener(e,ev=>{KF.tp=Date.now();if(KF.g&&KF.g.dataset.zz&&!kfNacht()&&!KF.g.contains(ev.target))kfWach()},{passive:true,capture:true});
(function doesen(){setTimeout(()=>{if(Date.now()-KF.tp>25000&&kfOn()&&!kfRm()&&!kfNacht()&&kfFrei()&&!kfTippt()&&TABORD.includes(view)&&Date.now()-KF.gt>60000){const s=kfTag();if((s.z||0)<2){s.z=(s.z||0)+1;LS.set("figur_tag",s);kfSchlaf(120000)}}doesen()},5000)})();
(function laune(){setTimeout(()=>{kfVielleicht();laune()},45000+Math.random()*45000)})();

/* ---------- Auswahl (Mehr → App → Figur) ---------- */
function kfWahlHtml(){const on=kfOn(),a=kfArt(),z=kfZub(),F=kfFreiZub(),S=erfListe(),D=kfZubDa(),
  zu=f=>{const st=S.find(s=>s.x.id===f.id),t=ERF.find(e=>e.id===f.id),q=st&&st.v!=null?Math.max(0,Math.min(1,t.inv?t.lv[f.l]/st.v:st.v/t.lv[f.l])):0;return`<small>${h(t.t+": "+t.s(t.lv[f.l]))}</small><span class="bar"><i style="width:${Math.round(q*100)}%"></i></span>`};
 return`<div class="card"><button class="kfon" role="switch" aria-checked="${on}" data-kfon="1"><span>Figur anzeigen<small>Taucht nur ab und zu kurz auf, mit höchstens einem Update am Tag. Erfolge feiert sie immer mit.</small></span><i class="mtg"></i></button></div>
 <div class="kfwahl${on?"":" aus"}"><div class="kfh">${kfBild("ruhe")}</div><div class="sec">Figur</div><div class="kfa">${Object.entries(KF_ART).map(([k,x])=>{const frei=kfArtFrei(k);return`<button data-kfart="${k}" class="${k===a?"on":""}${frei?"":" zu"}" aria-pressed="${k===a}" ${frei?"":"disabled"}>${kfBild("ruhe",{art:k,zub:""})}<b>${x.n}</b>${frei?`<small>${x.s}</small>`:zu(x.frei)}</button>`}).join("")}</div>
 <div class="sec">Zubehör</div><p class="s mute kfp">Gibt es für Meilensteine. ${F.length} von ${D.length} freigeschaltet.${z?" Nochmal antippen zieht es wieder aus.":""}</p><div class="kfa z">${D.map(k=>{const x=KF_ZUB[k],frei=F.includes(k);return`<button data-kfzub="${k}" class="${k===z?"on":""}${frei?"":" zu"}" aria-pressed="${k===z}" ${frei?"":"disabled"}>${kfBild("ruhe",{zub:k})}<b>${x.n}</b>${frei?`<small>${x.immer?"für alle":"freigeschaltet"}</small>`:zu(x)}</button>`}).join("")}</div></div>`}
function kfWahl(){closeDrawer();const sh=$("sheet");sh.classList.add("on");
 sh.innerHTML=`<div class="top"><button class="ib" data-close="1" aria-label="Schließen">${ic("x")}</button><h1>Figur</h1><span style="min-width:44px"></span></div><main>${kfWahlHtml()}</main>`}
function kfWahlNeu(m){const w=document.querySelector(".kfwahl");if(!w)return;w.parentNode.innerHTML=kfWahlHtml();if(m)kfFolge(document.querySelector(".kfh .kf"),[[m,1300],["wink",2300],["ruhe",1]])}
document.addEventListener("click",ev=>{const t=ev.target;if(!t.closest)return;let x;
 if(x=t.closest("[data-kfb]")){const z=x.dataset.kfb;kfBoteWeg();if(z)go(z)}
 else if(x=t.closest("[data-kfg]")){const e=x.querySelector(".kf");if(KF.g&&KF.g.dataset.zz){if(kfNacht())kfFolge(e,[["guck",900],["wink",2300],["schlaf",9e5]]);else kfWach()}
  else{const m=["salto","tanz","zwink"][KF.n=((KF.n||0)+1)%3];kfFolge(e,[[m,m==="tanz"?1700:1300],["freu",9e3]])}}
 else if(t.closest("[data-kfmenu]"))kfWahl();
 else if(t.closest("[data-kfon]")){LS.set("figur",!kfOn());kfGastWeg();kfBoteWeg();kfWahlNeu(kfOn()?"wink":"")}
 else if(x=t.closest("[data-kfart]")){LS.set("figur_art",x.dataset.kfart);LS.set("figur",true);kfWahlNeu("salto")}
 else if(x=t.closest("[data-kfzub]")){LS.set("figur_zub",kfZub()===x.dataset.kfzub?"":x.dataset.kfzub);kfWahlNeu("freu")}});
/* Bote nach oben wegwischen */
document.addEventListener("touchstart",ev=>{KF.ty=ev.target.closest&&ev.target.closest(".kfb")?ev.touches[0].clientY:null},{passive:true});
document.addEventListener("touchmove",ev=>{if(KF.ty!=null&&ev.touches[0].clientY<KF.ty-18){KF.ty=null;kfBoteWeg()}},{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden){kfGastWeg();kfBoteWeg()}else if(CFG.token){kfCheck();clearTimeout(KF.wt);KF.wt=setTimeout(kfVielleicht,5000)}});

document.head.appendChild(document.createElement("style")).textContent=`
.kf{display:block;width:58px;height:65px;padding:0;margin:0;border:0;background:none;-webkit-tap-highlight-color:transparent}.kf svg{width:100%;height:100%;display:block;overflow:visible}
.kf .kk{fill:var(--k)}.kf .ka{fill:var(--ka,var(--k))}.kf .kh{fill:var(--kh)}.kf .kf0{fill:var(--kf)}.kf .kt{fill:#fff;opacity:.38}.kf .ksh{fill:#000;opacity:.2;transform-origin:50px 106px}
.kf .kkr{fill:#f5c04a}.kf .kst{fill:#f2685f}.kf .kau{fill:#1c2126}.kf .kgl{fill:#fff}.kf .kwa{fill:#ff8a8a;opacity:.6}.kf .ksn{fill:#f7a63b}.kf .kma{fill:#7a2f36}.kf .kz{fill:var(--mute);font-weight:700}
.kf :is(.kzu,.kzs,.kzz,.kmu){fill:none;stroke:#1c2126;stroke-width:2.8;stroke-linecap:round}.kf :is(.kst,.kzu,.kzs,.kzz,.kma,.kz,.kek){display:none}
.kf g{transform-box:view-box}.kf :is(.kall,.kal,.kar,.kko,.kau,.kwl,.kwr){transition:transform .22s ease-out}
.kf .kal{transform-origin:24px 70px}.kf .kar{transform-origin:76px 70px}.kf .kall{transform-origin:50px 104px}.kf .ksa{transform-origin:50px 62px}.kf .kbo{transform-origin:50px 98px}.kf .kko{transform-origin:50px 80px}.kf .kkr{transform-origin:50px 36px;transform:rotate(-5deg)}.kf .kfl{transform-origin:38px 96px}.kf .kfr{transform-origin:62px 96px}.kf .kwl{transform-origin:28px 48px}.kf .kwr{transform-origin:72px 48px}.kf .ksz{transform-origin:62px 88px}
.kf :is(.kau,.ka1,.ka2,.kkb){transform-box:fill-box;transform-origin:50% 50%}.kf .kma{transform-box:fill-box;transform-origin:50% 0}
.kf.bl :is(.ka1,.ka2){transform:scaleY(.08)}
:is(.k-ruhe,.k-guck,.k-wink,.k-zwink) .kbo{animation:kat 3.2s ease-in-out infinite}:is(.k-ruhe,.k-guck,.k-wink) .kwl{animation:kw1 5.2s ease-in-out infinite}:is(.k-ruhe,.k-guck,.k-wink) .kwr{animation:kw2 5.2s ease-in-out infinite}.kf .ksz{animation:ksz 1.8s ease-in-out infinite alternate}
.k-lauf .kst{display:block}.k-lauf :is(.kkr,.khut),.hut .kkr{display:none}.hut .kneu .kkr{display:block}.k-lauf .kneu .kkr{display:none}
.kf .kfeuer{display:none;transform-box:fill-box;transform-origin:50% 0}.k-freu .kfeuer{display:block;animation:kma .16s ease-in-out infinite alternate}
.k-guck .kau{animation:kgu 2.6s ease-in-out infinite}.k-guck .kko{animation:kgk 2.6s ease-in-out infinite}
.k-wink .kar{animation:kwi .46s ease-in-out infinite alternate}.k-wink .kko{transform:rotate(-6deg)}
.k-zwink .kko{animation:kzk 1.4s cubic-bezier(.3,1.3,.5,1)}.k-zwink .ka2{animation:kz1 1.4s steps(1)}.k-zwink .kzz{display:block;animation:kz2 1.4s steps(1) both}
:is(.k-freu,.k-tanz,.k-mampf) :is(.kau,.kmu),.k-lauf .kmu,.k-salto .kmu{display:none}:is(.k-freu,.k-tanz,.k-mampf) .kzu,:is(.k-freu,.k-tanz,.k-lauf,.k-mampf,.k-salto) .kma{display:block}:is(.k-freu,.k-tanz,.k-lauf,.k-mampf,.k-salto) .ksn{transform:translateY(-1px)}
.k-freu .kal{transform:translate(-5px,-6px) rotate(96deg)}.k-freu .kar{transform:translate(5px,-6px) rotate(-96deg)}.k-freu .kall{animation:khu .56s infinite}:is(.k-freu,.k-tanz,.k-lauf) .kwl{animation:kw3 .28s ease-in-out infinite alternate}:is(.k-freu,.k-tanz,.k-lauf) .kwr{animation:kw4 .28s ease-in-out infinite alternate}
.k-salto .kall{animation:ks1 1.3s both}.k-salto .ksa{animation:ks2 1.3s both}.k-salto .ksh{animation:ks3 1.3s both}.k-salto .kal{animation:ks4 1.3s both}.k-salto .kar{animation:ks5 1.3s both}
.k-tanz .kall{animation:kta .8s ease-in-out infinite}.k-tanz .kal{animation:kt1 .8s ease-in-out infinite}.k-tanz .kar{animation:kt2 .8s ease-in-out infinite}.k-tanz .kfl{animation:kfu .8s infinite}.k-tanz .kfr{animation:kfu .8s -.4s infinite}.k-tanz .kko{animation:kgk .8s ease-in-out infinite}
.k-mampf .kma{animation:kma .3s ease-in-out infinite alternate}.k-mampf .kek{display:block}.k-mampf .kkb{animation:kke 2.8s steps(1) both}.k-mampf .kal{transform:translate(4px,5px) rotate(-84deg)}.k-mampf .kar{transform:translate(-4px,5px) rotate(84deg)}.k-mampf .kbo{animation:kat .6s ease-in-out infinite}
.k-geh .kbo{animation:kge .5s ease-in-out infinite alternate}.k-geh .kfl{animation:kfu .5s infinite}.k-geh .kfr{animation:kfu .5s -.25s infinite}.k-geh .kal{animation:kja .5s ease-in-out infinite alternate}.k-geh .kar{animation:kjb .5s ease-in-out infinite alternate}.k-geh .kau{transform:translateX(2px)}
.k-lauf .kbo{animation:kjo .34s ease-in-out infinite alternate}.k-lauf .kfl{animation:kfu .68s infinite}.k-lauf .kfr{animation:kfu .68s -.34s infinite}.k-lauf .kal{animation:kja .34s ease-in-out infinite alternate}.k-lauf .kar{animation:kjb .34s ease-in-out infinite alternate}
.k-schlaf .kau{display:none}.k-schlaf .kzs{display:block}.k-schlaf .kbo{transform:translateY(5px) scale(1.05,.92);animation:ksc 4.4s ease-in-out infinite}.k-schlaf .kwl{transform:rotate(-16deg)}.k-schlaf .kwr{transform:rotate(16deg)}.k-schlaf .kz{display:block}.k-schlaf .kz text{animation:kzz 4.4s ease-in-out infinite}.k-schlaf .kz text+text{animation-delay:.6s}
@keyframes kat{50%{transform:scale(1.02,.972)}}@keyframes ksz{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
@keyframes kw1{0%,78%,86%,100%{transform:none}82%{transform:rotate(9deg)}90%{transform:rotate(6deg)}}@keyframes kw2{0%,40%,48%,100%{transform:none}44%{transform:rotate(-9deg)}}@keyframes kw3{from{transform:rotate(-8deg)}to{transform:rotate(9deg)}}@keyframes kw4{from{transform:rotate(8deg)}to{transform:rotate(-9deg)}}
@keyframes kgu{0%,12%,100%{transform:none}22%,46%{transform:translateX(-2.6px)}58%,84%{transform:translateX(2.6px)}}@keyframes kgk{0%,100%{transform:rotate(0)}30%{transform:rotate(-5deg)}70%{transform:rotate(5deg)}}
@keyframes kwi{from{transform:translate(5px,-5px) rotate(-58deg)}to{transform:translate(5px,-8px) rotate(-116deg)}}
@keyframes kzk{0%,100%{transform:none}25%,70%{transform:rotate(8deg) translateY(1px)}}@keyframes kz1{0%,100%{opacity:1}18%{opacity:0}66%{opacity:1}}@keyframes kz2{0%,100%{opacity:0}18%{opacity:1}66%{opacity:0}}
@keyframes khu{0%,100%{transform:scale(1.07,.92);animation-timing-function:cubic-bezier(.2,.7,.4,1)}50%{transform:translateY(-12px) scale(.96,1.05);animation-timing-function:cubic-bezier(.6,0,.8,.3)}}
@keyframes ks1{0%,100%{transform:none}14%{transform:scale(1.14,.78);animation-timing-function:cubic-bezier(.2,.8,.4,1)}42%{transform:translateY(-34px) scale(.95,1.06);animation-timing-function:cubic-bezier(.6,0,.85,.4)}70%{transform:scale(1.15,.8);animation-timing-function:ease-out}84%{transform:translateY(-3px) scale(.97,1.03)}}
@keyframes ks2{0%,15%{transform:none;animation-timing-function:cubic-bezier(.4,.1,.6,.95)}66%,100%{transform:rotate(-360deg)}}@keyframes ks3{0%,14%,70%,100%{transform:none}42%{transform:scale(.55);opacity:.1}}
@keyframes ks4{0%,100%{transform:none}14%{transform:rotate(-20deg)}30%,58%{transform:translate(-5px,-6px) rotate(96deg)}72%{transform:rotate(40deg)}}@keyframes ks5{0%,100%{transform:none}14%{transform:rotate(20deg)}30%,58%{transform:translate(5px,-6px) rotate(-96deg)}72%{transform:rotate(-40deg)}}
@keyframes kta{0%,100%{transform:rotate(-8deg) translateX(-3px)}25%,75%{transform:translateY(-4px)}50%{transform:rotate(8deg) translateX(3px)}}
@keyframes kt1{0%,100%{transform:translate(-5px,-5px) rotate(90deg)}50%{transform:translate(-2px,0) rotate(10deg)}}@keyframes kt2{0%,100%{transform:translate(2px,0) rotate(-10deg)}50%{transform:translate(5px,-5px) rotate(-90deg)}}
@keyframes kfu{0%,50%,100%{transform:none}25%{transform:translateY(-7px)}}@keyframes kma{from{transform:scaleY(.25)}to{transform:scaleY(1)}}@keyframes kke{0%{transform:none}34%{transform:translateY(-2px) scale(.8)}60%{transform:translateY(-4px) scale(.55)}84%,100%{transform:translateY(-6px) scale(0)}}
@keyframes kge{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}@keyframes kjo{from{transform:translateY(1px) rotate(4deg)}to{transform:translateY(-5px) rotate(4deg)}}@keyframes kja{from{transform:rotate(50deg)}to{transform:rotate(-10deg)}}@keyframes kjb{from{transform:rotate(10deg)}to{transform:rotate(-50deg)}}
@keyframes ksc{0%,100%{transform:translateY(5px) scale(1.05,.92)}50%{transform:translateY(4px) scale(1.03,.96)}}@keyframes kzz{0%{opacity:0;transform:translateY(5px)}40%,70%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}
/* Bote: weicher Verlauf dahinter, damit er über der Kopfzeile lesbar ist; Sprechblase mit Spitze unten, die zur Figur zeigt */
.kfb{position:fixed;left:0;right:0;top:0;z-index:31;padding:calc(env(safe-area-inset-top) + 10px) 14px 46px;pointer-events:none;opacity:0;transition:opacity .3s;background:linear-gradient(var(--bg) 62%,transparent)}.kfb.on{opacity:1}
.kfb button{display:flex;align-items:flex-start;gap:14px;width:100%;max-width:440px;margin:0 auto;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.kfb .kf{flex:none;width:88px;height:98px;margin-top:10px;transform:translateY(-150%);transition:transform .4s cubic-bezier(.5,0,.8,.4)}.kfb.on .kf{transform:none;transition:transform .62s cubic-bezier(.25,1.5,.45,1)}
.kfs{position:relative;margin-top:14px;padding:11px 15px 12px;border-radius:18px;background:#fff;color:#17191c;filter:drop-shadow(0 4px 12px rgba(0,0,0,.25));transform:scale(0);transform-origin:0 100%;transition:transform .2s}.kfb.on .kfs{transform:none;transition:transform .34s .3s cubic-bezier(.3,1.5,.5,1)}
.kfs b{display:block;font-size:16px;font-weight:650;line-height:1.25;letter-spacing:-.01em}.kfs small{display:block;font-size:14px;line-height:1.35;color:#565d66;margin-top:2px}
.kfs::after{content:"";position:absolute;left:0;bottom:-12px;width:26px;height:20px;background:#fff;clip-path:path("M9 0C8 9 5 15 0 20C12 19 21 13 26 5Z")}
/* Meilenstein-Fenster */
.fcd:has(.kfj){position:relative;padding-top:66px}.kfj{position:absolute;left:50%;top:-74px;margin-left:-62px}.kfj .kf{width:124px;height:139px}.kfn{margin:-10px 0 18px!important;padding:9px 12px;border-radius:12px;background:var(--fill,rgba(127,127,127,.15));color:var(--ink)!important}
/* Hereingucken */
.kfg{position:fixed;width:96px;height:112px;z-index:4;overflow:hidden;pointer-events:none}.kfg.g-ob,.kfg.g-un{height:90px}.kfg button{display:block;width:92px;height:103px;margin:4px 2px;padding:0;border:0;background:none;pointer-events:auto;-webkit-tap-highlight-color:transparent;animation:4.3s both}.kfg .kf{width:100%;height:100%}.kfg .ksh{display:none}
.g-li button{animation-name:gli}.g-re button{animation-name:gre}.g-ob button{animation-name:gob}.g-un button{animation-name:gun}.g-es button{animation-name:ges}.kfg.lang button{animation-duration:.7s,.5s;animation-name:gwa,gwb;animation-delay:0s,calc(var(--d) - .5s);animation-fill-mode:backwards,forwards}
@keyframes gli{0%,100%{transform:translateX(-110%) rotate(6deg)}11%{transform:translateX(-22%) rotate(20deg)}16%,88%{transform:translateX(-32%) rotate(16deg)}}
@keyframes gre{0%,100%{transform:translateX(110%) rotate(-6deg) scaleX(-1)}11%{transform:translateX(22%) rotate(-20deg) scaleX(-1)}16%,88%{transform:translateX(32%) rotate(-16deg) scaleX(-1)}}
@keyframes gob{0%,100%{transform:translateY(-112%) rotate(180deg)}11%{transform:translateY(-20%) rotate(184deg)}16%,88%{transform:translateY(-30%) rotate(180deg)}}
@keyframes gwa{0%{transform:translateY(112%)}70%{transform:translateY(-4%)}100%{transform:none}}@keyframes gwb{to{transform:translateY(112%)}}
@keyframes ges{0%,100%{transform:translateY(112%)}10%{transform:translateY(-5%)}15%,90%{transform:none}}
@keyframes gun{0%,100%{transform:translateY(100%)}11%{transform:translateY(4%)}16%,88%{transform:translateY(12%)}}
.kfg.g-geht{width:auto;height:92px}.g-geht button{width:66px;height:74px;animation:ggh 8.2s linear both}
@keyframes ggh{0%{transform:translateX(-80px)}36%,65%{transform:translateX(calc(50vw - 35px))}100%{transform:translateX(calc(100vw + 20px))}}
/* Auswahl */
.kfon{display:flex;align-items:center;gap:14px;width:100%;padding:0;border:0;background:none;color:var(--ink);font:inherit;font-weight:550;text-align:left}.kfon small{display:block;font-weight:400;font-size:13px;color:var(--mute);margin-top:3px}.kfon .mtg{flex:none}
.kfwahl{transition:opacity .2s}.kfwahl.aus{opacity:.45}.kfh{display:grid;place-items:center;padding:44px 0 6px}.kfh .kf{width:150px;height:168px}.kfp{margin:-4px 2px 10px}.kfa{display:grid;grid-template-columns:1fr 1fr;gap:12px;}.kfa>button{display:flex;flex-direction:column;align-items:center;padding:34px 8px 14px;border:2px solid transparent;border-radius:18px;background:var(--card);color:var(--ink);font:inherit;text-align:center}.kfa>button.on{border-color:var(--acc)}.kfa .kf{width:104px;height:116px;margin-bottom:10px}.kfa button:disabled{opacity:1}.kfa .zu .kf{opacity:.4;filter:grayscale(.7)}.kfa .bar{display:block;width:70%;height:4px;margin-top:8px}.kfa .bar i{display:block;height:100%;background:var(--acc)}.kfa b{font-size:16px;font-weight:600}.kfa small{font-size:12.5px;color:var(--mute);margin-top:2px}
@media(prefers-reduced-motion:reduce){.kf *,.kfb,.kfb *{animation:none!important;transition:none!important}.k-zwink .ka2{opacity:0}}`;
