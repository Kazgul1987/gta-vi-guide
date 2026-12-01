import { Capacitor, registerPlugin } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
const native=Capacitor.isNativePlatform(),platform=Capacitor.getPlatform(),drive=registerPlugin('LeonidaDrive');
function externalUrl(value){const u=new URL(String(value));if(u.protocol!=='https:'||u.username||u.password)throw Error('Nur sichere HTTPS-Links werden geöffnet.');return u.href;}
async function openUrl(url){try{await Browser.open({url:externalUrl(url),toolbarColor:'#101525'});}catch(e){alert('Link konnte nicht geöffnet werden: '+String(e.message||e));}}
const MAP='https://mapgenie.io/grand-theft-auto-6/maps/leonida';
window.leonidaMobile411=Object.freeze({
 version:'4.11.0',platform,openUrl,
 openMap(id){const u=new URL(MAP);if(id!==null&&id!==undefined&&id!==''){if(!/^\d+$/.test(String(id))||!Number.isSafeInteger(Number(id))||Number(id)<1){alert('Ungültiger Kartenmarker.');return;}u.searchParams.set('locationIds',String(id));}return openUrl(u.href);},
 async backup(data){try{const filename='GTA-VI-Fortschritt-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';const f=await Filesystem.writeFile({path:filename,data,directory:Directory.Cache,encoding:Encoding.UTF8});await Share.share({title:'Leonida Spielstand',files:[f.uri],dialogTitle:'JSON-Backup speichern oder teilen'});}catch(e){alert('Backup konnte nicht geteilt werden: '+String(e.message||e));}}
});
if(native&&platform==='android'){
 window.leonidaDrive480=Object.freeze({
  async login(){try{return await drive.login();}catch(e){return {error:String(e.message||e)};}},
  async token(force){try{return await drive.token({force:!!force});}catch(e){return {error:String(e.message||e)};}},
  async logout(){try{return await drive.logout();}catch(e){return {error:String(e.message||e)};}}
 });
}
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;let u;try{u=new URL(a.href);}catch{return;}if(u.protocol==='https:'&&u.origin!==location.origin){e.preventDefault();e.stopImmediatePropagation();void openUrl(u.href);}else if(!['https:','capacitor:','blob:'].includes(u.protocol)){e.preventDefault();e.stopImmediatePropagation();}},true);
