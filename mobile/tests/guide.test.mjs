import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {transformHtml,transformCloud} from '../scripts/transform.mjs';
const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8'),cloud=fs.readFileSync(new URL('../../cloud.js',import.meta.url),'utf8');
test('mobile offline guide retains data and valid JS',()=>{const out=transformHtml(html);assert.ok(out.includes('Mobile v4.11.0'));assert.equal(out.match(/const D=(.*);\n/)[1],html.match(/const D=(.*);\n/)[1]);new Function(out.match(/<script>([\s\S]*?)<\/script>/)[1]);assert.ok(out.includes('const visible=false;'));assert.ok(out.includes('window.leonidaMobile411.backup'));});
test('native OAuth UI, unchanged merge journal, no mobile GIS popup',()=>{const out=transformCloud(cloud);new Function(out);assert.ok(out.includes('Google Drive für iOS ist noch nicht integriert'));assert.ok(out.includes('leonida-cloud-journal-v4'));assert.ok(out.includes('if(false){if(\'serviceWorker\'in navigator)'));});
