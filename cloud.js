/* Google Drive appDataFolder integration. Access tokens stay in memory only. */
(()=>{'use strict';
const M=window.LeonidaMerge,JKEY='leonida-cloud-journal-v4',CKEY='leonida-cloud-config-v4',PREF='leonida-v4-',SCOPE='https://www.googleapis.com/auth/drive.appdata';
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
const id=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let conf=read(CKEY,{}),j=read(JKEY,null),device=j?.device||id(),records=M.merge(j?.records||(!j&&loaded?M.seed(S,device):{})),clock=Math.max(0,...Object.values(records).map(r=>r.t)),dirty=!!j?.dirty||(!j&&loaded),revision=0,baseline=M.flatten(S),token='',expires=0,busy=false,timer,loginBusy=false,status='Nicht verbunden – lokale Speicherung aktiv.',lastSync='',lastError='',autoMG=!!conf.autoMG,autoSignature='',autoMGLastRead=0,autoMGLastSend=0,autoMGReadOK=false,autoMGBusy=false,gisPromise;
const nativeDrive480=window.leonidaDrive480&&typeof window.leonidaDrive480.login==='function'?window.leonidaDrive480:null;
let nativeAccount480='',nativeRenewBusy480=false,nativeForce480=false,nativeDisabled480=false;
function acceptNative480(r){
 if(r?.error)throw Error(r.error);
 const v=r?.value;if(!v)return false;
 if(typeof v.accessToken!=='string'||!v.accessToken||!Number.isFinite(v.expires)||v.expires<=Date.now())throw Error('Desktop-Anmeldung ohne gültiges Zugriffstoken.');
 token=v.accessToken;expires=v.expires;nativeAccount480=String(v.email||'');nativeForce480=false;
 status='Google Drive verbunden'+(nativeAccount480?' · '+nativeAccount480:'')+'.';paint();return true;
}
async function resumeNative480(){
 if(!nativeDrive480||nativeDisabled480||nativeRenewBusy480||loginBusy||busy||active()||!navigator.onLine)return false;
 nativeRenewBusy480=true;try{const ok=acceptNative480(await nativeDrive480.token(nativeForce480));if(ok)void sync();return ok;}
 catch(e){status='Desktop-Drive: '+e.message+' · bei Bedarf erneut verbinden.';paint();return false;}
 finally{nativeRenewBusy480=false;}
}
async function loginNative480(){
 if(loginBusy||busy||nativeRenewBusy480)return;
 if(active()){void sync();return;}
 nativeDisabled480=false;loginBusy=true;status='Google-Anmeldung im normalen Browser öffnen. Desktop-Client-JSON bei der ersten Einrichtung auswählen.';paint();
 try{if(acceptNative480(await nativeDrive480.login()))void sync();else{status='Keine Google-Anmeldung. Lokaler Spielstand bleibt erhalten.';}}
 catch(e){status='Google-Anmeldung: '+e.message;}
 finally{loginBusy=false;paint();}
}
async function logoutNative480(){
 if(busy||loginBusy||nativeRenewBusy480){status='Bitte laufende Synchronisation oder Anmeldung abschließen.';paint();return;}
 loginBusy=true;nativeDisabled480=true;
 try{const r=await nativeDrive480.logout();if(r?.error)throw Error(r.error);token='';expires=0;nativeAccount480='';nativeForce480=false;status='Google Drive getrennt. Lokale Daten bleiben erhalten.';}
 catch(e){token='';expires=0;status='Trennen: '+e.message;}
 finally{loginBusy=false;paint();}
}
const client=()=>String(conf.clientId||window.LEONIDA_GOOGLE_CLIENT_ID||'').trim();
const active=()=>!!token&&Date.now()<expires-15000;
function journal(){try{localStorage.setItem(JKEY,JSON.stringify({device,records,dirty}));}catch(e){status='Lokaler Cloud-Zwischenspeicher voll oder gesperrt. Bitte Backup exportieren.';paint();}}
function paint(){let el=document.getElementById('cloudStatus');if(el)el.textContent=status+(lastSync?' · Letzter Abgleich: '+lastSync:'');let e=document.getElementById('cloudPending');if(e)e.textContent=dirty?'Änderungen warten auf Upload':'Keine lokalen Änderungen offen';let h=document.getElementById('cloudHeader');if(h){h.textContent=active()?'Drive verbunden'+(dirty?' · ausstehend':'')+(expires-Date.now()<300000?' · bald erneuern':''):dirty?'Drive offline · verbinden':'Drive verbinden';h.disabled=loginBusy;h.title='Google-Anmeldung verbinden oder erneuern';}let x=document.getElementById('cloudSync');if(x)x.disabled=busy||!active();let c=document.getElementById('cloudLogin');if(c)c.disabled=loginBusy;}
function enqueue(){clearTimeout(timer);if(active())timer=setTimeout(sync,1800);paint();}
window.leonidaCloudChanged=()=>{let after=M.flatten(S),d=M.diff(baseline,after,records,device,clock);baseline=after;if(d.changed){records=d.records;clock=d.clock;dirty=true;revision++;journal();enqueue();}};
function script(){if(window.google?.accounts?.oauth2)return Promise.resolve();if(gisPromise)return gisPromise;gisPromise=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=res;s.onerror=()=>{gisPromise=null;s.remove();rej(Error('Google-Anmeldung konnte nicht geladen werden.'));};document.head.append(s);});return gisPromise;}
function login(){if(nativeDrive480){void loginNative480();return;}if(loginBusy)return;if(window.leonidaDesktop479){status='Für Google Drive unter Windows bitte Leonida Desktop 4.8.0 installieren.';paint();return;}if(!client().endsWith('.apps.googleusercontent.com')){status='Bitte zuerst eine gültige Web-OAuth-Client-ID speichern.';paint();return;}if(location.protocol!=='https:'&&location.hostname!=='localhost'){status='Google Drive benötigt die veröffentlichte HTTPS-App (oder localhost).';paint();return;}if(!window.google?.accounts?.oauth2){status='Google-Anmeldung wird geladen. Anschließend erneut auf Verbinden tippen.';paint();script().then(()=>{status='Google-Anmeldung bereit. Bitte erneut auf Verbinden tippen.';paint();},e=>{status=e.message;paint();});return;}loginBusy=true;paint();try{const tc=google.accounts.oauth2.initTokenClient({client_id:client(),scope:SCOPE,include_granted_scopes:false,callback:r=>{loginBusy=false;if(r.error||!r.access_token){status='Google-Anmeldung nicht abgeschlossen: '+(r.error||'kein Token');paint();return;}if(!String(r.scope||'').split(' ').includes(SCOPE)){status='Drive-Appdaten-Berechtigung fehlt.';paint();return;}token=r.access_token;expires=Date.now()+Number(r.expires_in||3600)*1000;conf.authorizedClient=client();try{localStorage.setItem(CKEY,JSON.stringify(conf))}catch{};status='Google Drive verbunden. Spielstände werden abgeglichen …';paint();sync();},error_callback:e=>{loginBusy=false;status='Anmeldung abgebrochen oder Popup blockiert: '+(e.type||'Fehler');paint();}});tc.requestAccessToken({prompt:conf.authorizedClient===client()?'':'select_account'});}catch(e){loginBusy=false;status=e.message;paint();}}
async function api(url,options={}){if(!active())throw Error('Google-Anmeldung abgelaufen. Bitte erneut verbinden.');const response=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+token},cache:'no-store'});if(response.status===401){token='';expires=0;if(nativeDrive480)nativeForce480=true;throw Error('Google-Anmeldung abgelaufen. Bitte erneut verbinden.');}if(!response.ok)throw Error('Google Drive HTTP '+response.status);return response.status===204?null:response.json();}
const base='https://www.googleapis.com/drive/v3/files',upload='https://www.googleapis.com/upload/drive/v3/files';
async function files(){let out=[],page;do{const p=new URLSearchParams({spaces:'appDataFolder',q:"name contains 'leonida-v4-'",fields:'nextPageToken,files(id,name,size)',pageSize:'1000'});if(page)p.set('pageToken',page);const r=await api(base+'?'+p);out.push(...(r.files||[]).filter(f=>/^leonida-v4-[a-zA-Z0-9-]+\.json$/.test(f.name)));page=r.nextPageToken;}while(page);return out;}
async function readFile(f){if(Number(f.size)>15000000)throw Error('Cloud-Datei zu groß; kein automatisches Überschreiben.');const x=await api(base+'/'+encodeURIComponent(f.id)+'?alt=media');if(x.format!=='leonida-cloud-v4'||!x.records||typeof x.records!=='object'||Array.isArray(x.records))throw Error('Unbekanntes Cloud-Format; Abgleich angehalten.');return x.records;}
async function writeFile(f,rs){let payload=JSON.stringify({format:'leonida-cloud-v4',device,records:rs});if(f){await api(upload+'/'+encodeURIComponent(f.id)+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json; charset=UTF-8'},body:payload});return;}let boundary='leonida_'+id(),body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:PREF+device+'.json',parents:['appDataFolder'],mimeType:'application/json'})+'\r\n--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+payload+'\r\n--'+boundary+'--';await api(upload+'?uploadType=multipart',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});}
function absorb(rs,persist=true){records=M.merge(records,rs);clock=Math.max(clock,...Object.values(records).map(r=>r.t));const next=normalize(M.apply(records,empty));if(JSON.stringify(M.flatten(next))!==JSON.stringify(M.flatten(S))){S=next;ch=S.chapter;baseline=M.flatten(S);reconcileMG();save();render();}else{baseline=M.flatten(S);if(reconcileMG().changed){save();render();}}if(persist)journal();}
let updateBusy=false;
async function publishedVersion474(){
 const url=new URL('./sw.js',location.href);url.searchParams.set('diagnostic',String(Date.now()));
 const res=await fetch(url,{cache:'no-store'});if(!res.ok)throw Error('Veröffentlichter Service Worker nicht erreichbar (HTTP '+res.status+').');
 const text=await res.text(),m=text.match(/const CACHE=['"]leonida-guide-v([\d.]+)['"]/);
 if(!m)throw Error('Der Server liefert keine erkennbare Worker-Version.');
 return m[1];
}
function workerVersion474(worker){if(!worker)return Promise.resolve(null);return new Promise(resolve=>{const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();resolve(null);},1500);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.version||null);};try{worker.postMessage({type:'LEONIDA_VERSION'},[channel.port2]);}catch{clearTimeout(timer);channel.port1.close();resolve(null);}});}
async function checkAppUpdate(){
 if(updateBusy)return;
 updateBusy=true;
 try{
  if(!('serviceWorker' in navigator))throw Error('Dieser Browser unterstützt keine App-Updates.');
  if(!navigator.onLine)throw Error('Für ein Update bitte online gehen.');
  if(busy||mgBusy||mgCatBusy)throw Error('Bitte den laufenden Abgleich erst abschließen.');
  const r=await navigator.serviceWorker.getRegistration();
  if(!r)throw Error('Offline-Worker noch nicht installiert. Seite erneut laden.');
  const published=await publishedVersion474(),page=D.version;
  status='App '+page+' · Server '+published+' · Update wird geprüft …';paint();
  await r.update();
  let worker=r.installing||r.waiting;
  if(worker&&worker.state==='installing'){
   status='Neue App-Dateien werden installiert …';paint();
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{worker.removeEventListener('statechange',changed);reject(Error('Installation noch nicht abgeschlossen. Update erneut prüfen.'));},45000);
    function changed(){if(['installed','activating','activated','redundant'].includes(worker.state)){clearTimeout(timer);worker.removeEventListener('statechange',changed);if(worker.state==='redundant')reject(Error('Neue App-Dateien nicht vollständig verfügbar. Bisherige Version bleibt aktiv.'));else resolve();}}
    worker.addEventListener('statechange',changed);changed();
   });
  }
  if(r.waiting)r.waiting.postMessage({type:'LEONIDA_SKIP_WAITING'});
  if(worker||r.waiting||r.active?.state==='activating'){
   const activated=()=>!!r.active&&r.active.state==='activated'&&navigator.serviceWorker.controller===r.active&&!r.waiting&&!r.installing;
   if(!activated())await new Promise((resolve,reject)=>{const start=Date.now();const t=setInterval(()=>{if(activated()){clearInterval(t);resolve();}else if(Date.now()-start>20000){clearInterval(t);reject(Error('Update noch nicht aktiviert. Alle App-Fenster schließen und erneut öffnen.'));}},200);});
  }
  const activeVersion=await workerVersion474(navigator.serviceWorker.controller);
  if(activeVersion===published&&activeVersion!==page){
   status='Update '+activeVersion+' aktiviert. App wird neu geladen.';paint();
   if(busy||mgBusy||mgCatBusy){status='Update aktiviert. Nach dem laufenden Abgleich die App neu laden.';return;}
   location.reload();
  }else if(activeVersion===published&&page===published){
   status='App ist aktuell: '+page+' (Server und Worker stimmen überein).';
  }else if(page!==published){
   status='App '+page+' · Server '+published+' · aktiver Worker '+(activeVersion||'unbekannt')+'. Neue Version noch nicht aktiviert. Browser-Update erneut versuchen.';
  }else{
   status='App '+page+' · Server '+published+' · Worker '+(activeVersion||'unbekannt')+'. Bei Bedarf alle App-Fenster schließen und erneut öffnen.';
  }
 }catch(e){status='App-Update: '+e.message;}finally{updateBusy=false;paint();}
}
async function sync(){if(busy||!active()||!navigator.onLine||mgBusy||mgCatBusy)return;busy=true;status='Google Drive wird abgeglichen …';paint();try{const work=async()=>{let persisted=read(JKEY,null);if(persisted?.device===device){records=M.merge(records,persisted.records);dirty=dirty||persisted.dirty;}
let fs=await files(),remote=Object.create(null);for(const f of fs)remote=M.merge(remote,await readFile(f));if(!active())throw Error('Verbindung getrennt.');if(mgBusy||mgCatBusy){status='MapGenie arbeitet; Cloud-Abgleich folgt danach.';return;}absorb(remote);let f=fs.find(x=>x.name===PREF+device+'.json');if(dirty||(!f&&Object.keys(records).length)){let rev=revision;await writeFile(f,records);if(revision===rev)dirty=false;journal();}lastSync=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'});status='Google Drive synchronisiert.'+(nativeAccount480?' · '+nativeAccount480:'');lastError='';};if(navigator.locks)await navigator.locks.request('leonida-cloud-sync-v4',work);else await work();}catch(e){lastError=e.message;status='Abgleich offen: '+e.message;}finally{busy=false;paint();if(!lastError&&!window.leonidaDesktop479)tryAutoMG();}}
async function tryAutoMG(){if(window.leonidaDesktop479||!autoMG||!active()||!mgConnected||mgBusy||mgCatBusy||autoMGBusy||busy||!navigator.onLine||document.hidden)return;autoMGBusy=true;try{if(Date.now()-autoMGLastRead>=120000){autoMGLastRead=Date.now();autoMGReadOK=await mgLoad();}if(!autoMGReadOK||!autoMG||!active()||mgBusy||mgCatBusy)return;const sig=Object.keys(mg().pending).filter(k=>mg().pending[k]&&!mg().confirmed[k]).sort().join(',');if(sig&&(sig!==autoSignature||Date.now()-autoMGLastSend>=60000)){autoSignature=sig;autoMGLastSend=Date.now();await flushMG();}}finally{autoMGBusy=false;}}
window.leonidaCloudView=()=>`<h2>Google Drive &amp; Geräteabgleich</h2><div class="card"><h3>Cloud-Spielstand</h3><div class="note" id="cloudStatus">${esc(status)}</div><p id="cloudPending">${dirty?'Änderungen warten auf Upload':'Keine lokalen Änderungen offen'}</p><p>Die App speichert ausschließlich ihren eigenen Spielstand im privaten Google-Drive-Appdatenbereich. Häkchen, Zähler, Notizen, Fahrzeuge, Zuordnungen und MapGenie-Warteschlange werden zwischen Geräten abgeglichen. Der Zugriff auf normale Drive-Dateien ist nicht erforderlich.</p>${nativeDrive480?'<div class="note">Windows: Anmeldung im normalen Browser über einen Desktop-OAuth-Client aus demselben Google-Cloud-Projekt. Beim ersten Verbinden die heruntergeladene Desktop-Client-JSON lokal auswählen. '+(nativeAccount480?'Konto: '+esc(nativeAccount480):'Noch kein Konto verbunden.')+'</div>':'<label for="cloudClient">OAuth Web-Client-ID (in der Web-App)</label><div class="controls"><input id="cloudClient" type="text" style="width:min(100%,630px)" value="'+esc(client())+'" placeholder="…apps.googleusercontent.com"><button id="cloudConfig">Speichern</button></div>'}<div class="controls"><button id="cloudLogin" class="primary" ${loginBusy?'disabled':''}>Mit Google verbinden / erneuern</button><button id="cloudSync" ${busy||!active()?'disabled':''}>Jetzt synchronisieren</button><button id="cloudLogout">Trennen</button></div><div class="warn">${nativeDrive480?'Vor der ersten Zusammenführung auf beiden Geräten ein Backup exportieren. Dasselbe Google-Konto und dasselbe Cloud-Projekt verwenden. Desktop- und Web-Client sind unterschiedlich; das Speicherformat bleibt identisch. Der Desktop erneuert Zugriffstoken automatisch, wenn die lokale verschlüsselte Anmeldeinformation noch gültig ist. Bei einem Google-Projekt im Testmodus kann nach sieben Tagen eine neue Anmeldung nötig sein.':'Vor der ersten Zusammenführung auf beiden Geräten ein Backup exportieren. In der Web-App dieselbe Web-Client-ID und dasselbe Google-Konto verwenden wie bisher. Nach Ablauf oder Neustart auf den Drive-Status oben oder Verbinden tippen; Google erlaubt keine stille automatische Token-Erneuerung in dieser Web-App.'} Ohne Netz bleiben Änderungen lokal erhalten.</div></div><div class="card"><h3>MapGenie auf dem PC</h3>${window.leonidaDesktop479?'<p>Die Desktop-App steuert den Kartenabgleich über die obere Menüleiste. Neue Funde werden anschließend über Drive zwischen Geräten verteilt.</p>':'<label><input id="cloudAutoMG" type="checkbox" '+(autoMG?'checked':'')+'>MapGenie-Funde auf diesem PC automatisch in beide Richtungen abgleichen (nur mit Bridge)</label><p>Die Karte muss auf dem PC geöffnet und das Konto angemeldet sein. Der PC-Guide muss ebenfalls geöffnet und mit Drive verbunden sein. Online-Funde werden etwa alle zwei Minuten eingelesen und über Drive verteilt, solange beide Tabs geöffnet und angemeldet sind. Kein automatisches Löschen von Funden; bestätigte Funde werden erneut übernommen.</p>'}<p>Bridge: ${mgConnected?'erkannt':'nicht erkannt'} · ${Object.keys(mg().pending).filter(k=>mg().pending[k]).length} ausstehend.</p><button id="cloudMGRetry">MapGenie-Warteschlange erneut versuchen</button></div><div class="card"><h3>App installieren &amp; aktualisieren</h3><p>Android: Chrome-Menü → Zum Startbildschirm hinzufügen bzw. App installieren. Der Update-Button prüft, installiert und aktiviert neue App-Dateien und lädt die App neu. Offline ist der zuletzt vollständig geladene Stand verfügbar. Spielstand und Google-Konfiguration werden beim Update nicht gelöscht.</p><button id="cloudUpdate">Auf App-Update prüfen</button><p class="muted">Konflikte am selben Eintrag: die zuletzt datierte Änderung gewinnt. Bei stark abweichender Gerätezeit kann die Reihenfolge ungenau sein. Vor einem vollständigen Reset oder Import ein Backup exportieren.</p></div>`;
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='cloudConfig'){const v=document.getElementById('cloudClient').value.trim();if(!v.endsWith('.apps.googleusercontent.com')){status='Bitte gültige Client-ID eingeben.';paint();return;}if(client()&&client()!==v&&!confirm('Client-ID ändern? Verwende dieselbe ID auf allen Geräten.'))return;token='';expires=0;conf.clientId=v;localStorage.setItem(CKEY,JSON.stringify(conf));status='Client-ID gespeichert. Jetzt mit Google verbinden.';paint();script().catch(()=>{});}else if(b.id==='cloudLogin')login();else if(b.id==='cloudSync')sync();else if(b.id==='cloudLogout'){if(nativeDrive480){void logoutNative480();return;}if(busy){status='Bitte laufenden Abgleich abschließen lassen.';paint();return;}token='';expires=0;status='Getrennt. Lokale Daten bleiben erhalten.';paint();}else if(b.id==='cloudMGRetry'){autoSignature='';autoMGLastRead=0;if(mgConnected){await mgLoad();flushMG();}else{status='MapGenie Bridge nicht erkannt.';paint();}}else if(b.id==='cloudUpdate'){await checkAppUpdate();}});
document.addEventListener('change',e=>{if(e.target.id==='cloudAutoMG'){autoMG=e.target.checked;conf.autoMG=autoMG;localStorage.setItem(CKEY,JSON.stringify(conf));autoMGLastRead=0;tryAutoMG();}});
window.addEventListener('storage',e=>{if(e.key===JKEY){const other=read(JKEY,null);if(other?.device===device){dirty=dirty||other.dirty;absorb(other.records,false);paint();}}});
function cloudTick480(){if(active()){void sync();if(expires-Date.now()<300000)paint();}else if(nativeDrive480){void resumeNative480();}else if(token){token='';status='Google-Anmeldung abgelaufen. Erneut verbinden; alle Änderungen bleiben lokal.';paint();}else paint();}window.addEventListener('online',cloudTick480);document.addEventListener('visibilitychange',()=>{if(!document.hidden)cloudTick480();});setInterval(cloudTick480,30000);
// Reconcile local snapshot with durable journal after a reload; do not generate writes for remote changes.
if(j&&loaded){const recovered=M.apply(records,empty);const d=M.diff(M.flatten(recovered),baseline,records,device,clock);if(d.changed){records=d.records;clock=d.clock;dirty=true;}}journal();
if(location.protocol==='https:'||location.hostname==='localhost'){if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(e=>{console.warn('Offline-Worker:',e);});if(client()&&!nativeDrive480&&!window.leonidaDesktop479)script().catch(()=>{});}
const header=document.createElement('button');header.id='cloudHeader';header.className='saved smallbtn';header.type='button';header.addEventListener('click',login);document.getElementById('saveStatus').after(header);if(reconcileMG().changed){save();render();}paint();if(nativeDrive480)void resumeNative480();
})();
