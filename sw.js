/* KingStats – Service Worker
   1) Offline-Start: Die App-Dateien (index.html, kern.js, Symbole, Manifest) werden bei jedem erfolgreichen Laden
      zwischengespeichert. Ohne Netz (Funkloch, Gym-Keller) startet die App aus diesem Speicher mit dem letzten Stand;
      Einträge landen wie gewohnt in der Warteschlange.
      Strategie „Speicher zuerst, im Hintergrund aktualisieren“: Der Start dauert nie länger als das Lesen aus dem Speicher.
      Neue Versionen erkennt die App über version.txt, lädt sie im Hintergrund vorab (Anfragen mit ?pre=… gehen am Speicher vorbei
      ins Netz) und startet erst neu, wenn alles da ist – dann sofort aus dem Speicher. Sonst wie früher: mit ?v=… frisch vom Netz (bis 10 s).
      GitHub-Anfragen (api.github.com), Open Food Facts und version.txt laufen nie über den Zwischenspeicher.
   2) Mitteilungen (Web-Push): zeigt die Meldungen an, die tools/mitteilungen.py über GitHub Actions schickt
      (Todos, Fristen, Training, Streak …). Antippen öffnet die App am passenden Ort (z. B. #todos). */
const APP="kingstats-app-v39";
const CORE=["./","index.html","kern.js","design.js","todos.js","gesund.js","einsichten.js","training.js","umplan.js","planen.js","gewichte.js","lauf.js","wetter.js","mpkern.js","prognose.js","mitteilungen.js","suche.js","gefuehl.js","erfolge.js","plus.js","nav.js","figur.js","manifest.webmanifest","icon-180.png","icon-512.png"];

self.addEventListener("install",e=>{
 e.waitUntil(caches.open(APP).then(c=>c.addAll(CORE)).catch(()=>{}).then(()=>self.skipWaiting()))});

self.addEventListener("activate",e=>{
 /* nur eigene alte App-Speicher löschen – „ern-kv“ (Lebensmitteldatenbank, Dashboard) gehört der App selbst */
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("kingstats-app-")&&k!==APP).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()))});

self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==self.location.origin||u.pathname.endsWith("version.txt")||u.pathname.startsWith("/kv/")||u.searchParams.has("pre"))return;
 const nav=r.mode==="navigate",key=nav?"index.html":r,upd=nav&&u.searchParams.has("v");
 e.respondWith((async()=>{
  const c=await caches.open(APP);
  const net=fetch(r).then(res=>{if(res&&res.ok)c.put(key,res.clone()).catch(()=>{});return res});
  /* Normalfall: sofort aus dem Speicher starten (kein schwarzer Bildschirm bei schlechtem Netz), im Hintergrund aktualisieren.
     Die neue Version kommt über die version.txt-Prüfung der App (Neuladen mit ?v=…). Dieses Neuladen selbst holt frisch vom Netz. */
  /* Update-Neuladen: erst ALLE App-Dateien frisch holen (bis 10 s), damit index.html und die Skripte zusammenpassen */
  /* Vorab geladen (16.12.2026): Hat die App die neue Version schon im Hintergrund in den Speicher gelegt (…?pre=…), sofort starten */
  if(upd){const v=u.searchParams.get("v"),have=await c.match("index.html",{ignoreSearch:true});
   if(have&&v&&(await have.clone().text()).includes('const APPV="'+v+'"'))return have}
  if(upd){await Promise.race([Promise.all(CORE.map(f=>{const url=new URL(f,self.registration.scope).href;
   return fetch(url,{cache:"reload"}).then(res=>res&&res.ok?c.put(f==="./"||f==="index.html"?new URL("index.html",self.registration.scope).href:url,res):0).catch(()=>{})})),new Promise(ok=>setTimeout(ok,10000))]);
   const fresh=await c.match("index.html",{ignoreSearch:true});if(fresh)return fresh}
  if(!upd){const hit=await c.match(key,{ignoreSearch:true});if(hit){net.catch(()=>{});return hit}}
  const timeout=new Promise(ok=>setTimeout(ok,upd?10000:3000,null));
  try{const res=await Promise.race([net,timeout]);if(res)return res}catch(err){}
  const hit=await c.match(key,{ignoreSearch:true});
  if(hit){net.catch(()=>{});return hit}
  return net})())});

/* ===== Mitteilungen ===== */
self.addEventListener("push",e=>{
 let d={};try{d=e.data?e.data.json():{}}catch(err){d={body:e.data&&e.data.text()}}
 const url=typeof d.url==="string"&&d.url.startsWith(self.registration.scope)?d.url:"./";
 e.waitUntil(self.registration.showNotification(String(d.title||"KingStats").slice(0,120),{body:String(d.body||"").slice(0,400),
  icon:"icon-180.png",badge:"icon-180.png",tag:d.tag||undefined,renotify:!!d.tag,data:{url}}))});

self.addEventListener("notificationclick",e=>{
 e.notification.close();const url=(e.notification.data&&e.notification.data.url)||"./",hash=new URL(url,self.registration.scope).hash;
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{
  for(const w of L){if("focus" in w){if(hash)w.postMessage({go:hash});return w.focus()}}return self.clients.openWindow(url)}))});
