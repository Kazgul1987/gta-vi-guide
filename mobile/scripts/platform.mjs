import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url)),target=process.argv[2];
if(!['android','ios'].includes(target))throw Error('Expected android or ios');
if(target==='ios'&&process.platform!=='darwin')throw Error('iOS-Build benötigt macOS mit Xcode.');
const cap=(...args)=>execFileSync(process.execPath,[path.join(root,'node_modules/@capacitor/cli/bin/capacitor'),...args],{cwd:root,stdio:'inherit'});
try{await fs.access(path.join(root,target));}catch{cap('add',target);}
if(target==='android'){
 const java=path.join(root,'android/app/src/main/java/de/leonida/completionguide');await fs.mkdir(java,{recursive:true});
 for(const name of ['MainActivity.java','LeonidaDrivePlugin.java'])await fs.copyFile(path.join(root,'native/android',name),path.join(java,name));
 const file=path.join(root,'android/app/build.gradle');let g=await fs.readFile(file,'utf8');
 if(!g.includes('com.google.android.gms:play-services-auth:21.3.0'))g=g.replace(/dependencies\s*\{/,"dependencies {\n    implementation 'com.google.android.gms:play-services-auth:21.3.0'");
 g=g.replace(/versionCode\s+\d+/,'versionCode 41100').replace(/versionName\s+["'][^"']*["']/,'versionName "4.11.0"');
 await fs.writeFile(file,g);
}
cap('sync',target);
console.log('Platform ready: '+target);
