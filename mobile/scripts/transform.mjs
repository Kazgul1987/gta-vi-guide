function mobileMap411(){return '<h2>Interaktive Karte</h2><div class="mobile411"><h3>MapGenie-Originalkarte</h3><button class="primary" data-mobile-map411="all">Originalkarte öffnen</button><p class="muted">Die Karte wird im Systembrowser der App geöffnet. Dort normal anmelden und Kategorien filtern. Direkter MapGenie-Kontoabgleich, automatische Kartenfilter und Bildgalerie sind mobil noch nicht integriert. Der Guide bleibt lokal verfügbar.</p></div><h3>Fundorte im eigenen Katalog</h3>'+mapPanel42('all');}

function mobileClick411(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;const id=d.map47||d.onlineMarker472||d.popupMarker475||d.marker44;if(id&&mgValid(id)){e.preventDefault();e.stopImmediatePropagation();void window.leonidaMobile411.openMap(id);}else if(d.mobileMap411==='all'||['popupOpen475','popupHeader475'].includes(b.id)){e.preventDefault();e.stopImmediatePropagation();void window.leonidaMobile411.openMap(null);}}

function mobileCloudView(){return `<h2>Google Drive &amp; Geräteabgleich</h2><div class="card"><h3>Cloud-Spielstand</h3><div class="note" id="cloudStatus">${esc(status)}</div><p id="cloudPending">${dirty?'Änderungen warten auf Upload':'Keine lokalen Änderungen offen'}</p><p>Lokale Daten bleiben offline verfügbar. Für den Geräteabgleich dasselbe Google-Konto und dasselbe Cloud-Projekt verwenden. Vor dem ersten Abgleich auf beiden Geräten ein Backup exportieren.</p>${nativeDrive480?'<div class="controls"><button id="cloudLogin" class="primary">Mit Google verbinden</button><button id="cloudSync" '+(busy||!active()?'disabled':'')+'>Jetzt synchronisieren</button><button id="cloudLogout">Trennen</button></div><p class="sub">Android-Testintegration: Im vorhandenen Google-Cloud-Projekt einen Android-OAuth-Client mit dem Paketnamen und SHA-1 des APK-Signaturschlüssels konfigurieren. Nach App-Neustart ggf. erneut verbinden. Konto: '+esc(nativeAccount480||'noch nicht verbunden')+'</p>':'<p class="warn">Google Drive für iOS ist noch nicht integriert. Spielstände können per JSON übertragen werden.</p>'}</div><div class="card"><h3>MapGenie</h3><p>Die Windows-App synchronisiert bestätigte Funde mit Drive. Mobile Änderungen bleiben bis zum erfolgreichen PC-Abgleich in der Warteschlange.</p><p>${Object.keys(mg().pending).length} ausstehend.</p></div><div class="card"><h3>App-Updates</h3><p>Der Guide ist in dieser App enthalten. Neue Inhalte kommen über ein APK- bzw. iOS-App-Update.</p></div>`;}

function transformHtml(html){
 function replace(a,b){if(html.split(a).length!==2)throw Error('Guide compatibility: '+a.slice(0,100));html=html.replace(a,()=>b);}
 replace('content="width=device-width, initial-scale=1"','content="width=device-width, initial-scale=1, viewport-fit=cover"');
 replace('<link rel="manifest" href="./manifest.webmanifest">',`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://media.mapgenie.io; connect-src 'self' https://www.googleapis.com; frame-src 'none'; object-src 'none'; base-uri 'none'"><link rel="stylesheet" href="./mobile.css">`);
 replace('<body><header>','<body><script src="./mobile-runtime.js"></script><header>');
 replace('Leonida • Story Mode','Leonida • Mobile 4.11.0');
 replace("function openMapPopup475(marker=''){","function openMapPopup475(marker=''){void window.leonidaMobile411.openMap(mgValid(marker)?marker:null);return true;");
 replace("function mgRequest(op,id){return new Promise","function mgRequest(op,id){return Promise.reject(Error('Direkter MapGenie-Abgleich ist auf Mobilgeräten noch nicht verfügbar. Verwende Google Drive und die Windows-App.'));return new Promise");
 replace("const visible=!desktop479()&&view==='map47'&&mapOnline472;","const visible=false;");
 replace("function map47(){","function map47(){return mobileMap411();");
 replace("else if(b.id==='export'){let blob=","else if(b.id==='export'){void window.leonidaMobile411.backup(JSON.stringify({format:'leonida-guide-v1',schemaVersion:VERSION,exportedAt:new Date().toISOString(),state:S},null,2));return;let blob=");
 replace('Originalbilder können in Leonida Desktop ab 4.9.0 direkt geladen werden. In der Web-App stehen die Originalkarte und die Guide-Quellen zur Verfügung.','Originalbilder findest du auf dem verlinkten MapGenie-Marker. Die direkte Galerie der Windows-App ist mobil noch nicht verfügbar.');
 replace('VI Completion Guide v4.10.0 ·','Leonida Mobile v4.11.0 · Guide v4.10.0 ·');
 // Register before the normal document click handlers execute (capture phase).
 replace('</script><script src="./cloud-config.js">',mobileMap411.toString()+'\ndocument.addEventListener("click",'+mobileClick411.toString()+',true);\n</script><script src="./cloud-config.js">');
 return html;
}

function transformCloud(cloud){
 function replace(a,b){if(cloud.split(a).length!==2)throw Error('Cloud compatibility: '+a.slice(0,100));cloud=cloud.replace(a,()=>b);}
 replace('function login(){if(nativeDrive480)',"function login(){if(!nativeDrive480){status='Google Drive für iOS ist noch nicht integriert. Bitte JSON-Backup verwenden.';paint();return;}if(nativeDrive480)");
 replace("status='Google-Anmeldung im normalen Browser öffnen. Desktop-Client-JSON bei der ersten Einrichtung auswählen.';","status='Google-Konto auswählen und Drive-Appdaten freigeben. Verwende dasselbe Konto wie unter Windows.';");
 replace("status='Desktop-Drive: '+e.message","status='Mobile-Drive: '+e.message");
 replace("if(location.protocol==='https:'||location.hostname==='localhost'){if('serviceWorker'in navigator)","if(false){if('serviceWorker'in navigator)");
 replace("if(!lastError&&!window.leonidaDesktop479)tryAutoMG();","/* Mobil: MapGenie wird am PC abgeglichen. */");
 replace("if(window.leonidaDesktop479||!autoMG","if(window.leonidaMobile411||window.leonidaDesktop479||!autoMG");
 const start=cloud.indexOf('window.leonidaCloudView=()=>'),end=cloud.indexOf("document.addEventListener('click'",start);
 if(start<0||end<0)throw Error('Cloud view not found');
 return cloud.slice(0,start)+'window.leonidaCloudView='+mobileCloudView.toString()+';\n'+cloud.slice(end);
}
export {transformHtml,transformCloud};
