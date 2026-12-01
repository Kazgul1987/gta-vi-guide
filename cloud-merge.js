/* Version 4 – per-entry last-write-wins register, with tombstones. */
(function(root){
'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{}, key=p=>JSON.stringify(p), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b), safe=k=>typeof k==='string'&&k.length>0&&k.length<=300&&!['__proto__','prototype','constructor'].includes(k);
function allowed(p){return Array.isArray(p)&&p.every(safe)&&((p.length===1&&['chapter','gamePercent'].includes(p[0]))||(p.length===2&&['checks','counts','notes','custom'].includes(p[0]))||(p.length===3&&p[0]==='mapgenie'&&['links','markers','pending','confirmed','blocked','translations','positions'].includes(p[1])));}
function flatten(s){const o=Object.create(null);for(const r of ['checks','counts','notes'])for(const [k,v] of Object.entries(obj(s[r])))if(allowed([r,k]))o[key([r,k])]=v;for(const c of Array.isArray(s.custom)?s.custom:[])if(allowed(['custom',c?.id]))o[key(['custom',c.id])]=c;for(const r of ['links','markers','pending','confirmed','blocked','translations','positions'])for(const [k,v] of Object.entries(obj(s.mapgenie?.[r])))if(allowed(['mapgenie',r,k]))o[key(['mapgenie',r,k])]=v;for(const r of ['chapter','gamePercent'])if(own(s,r))o[key([r])]=s[r];return o;}
function valid(k,r){try{let p=JSON.parse(k);return allowed(p)&&r&&Number.isSafeInteger(r.t)&&r.t>=0&&typeof r.d==='string'&&r.d.length<=100&&(r.x===true||own(r,'v'));}catch{return false;}}
function newer(a,b){return !b||a.t>b.t||(a.t===b.t&&(a.d>b.d||(a.d===b.d&&JSON.stringify(a)>JSON.stringify(b))));}
function merge(...maps){let out=Object.create(null);for(const m of maps)for(const [k,r] of Object.entries(obj(m)))if(valid(k,r)&&newer(r,out[k]))out[k]=r;return out;}
function seed(s,d){let out=Object.create(null);for(const [k,v] of Object.entries(flatten(s)))out[k]={t:0,d,v};return out;}
function diff(before,after,records,d,clock){let out=merge(records),changed=false;for(const k of new Set([...Object.keys(before),...Object.keys(after)])){if(own(before,k)===own(after,k)&&same(before[k],after[k]))continue;clock=Math.max(clock+1,Date.now());out[k]=own(after,k)?{t:clock,d,v:after[k]}:{t:clock,d,x:true};changed=true;}return {records:out,clock,changed};}
function apply(records,empty){let s=empty();s.mapgenie={links:{},markers:{},pending:{},confirmed:{},blocked:{},translations:{},positions:{}};for(const [k,r] of Object.entries(merge(records))){if(r.x)continue;const p=JSON.parse(k);if(p[0]==='custom'){if(r.v&&r.v.id===p[1])s.custom.push(r.v);continue;}let target=s;for(const part of p.slice(0,-1)){if(!own(target,part))target[part]={};target=target[part];}target[p.at(-1)]=r.v;}
// Confirmed remote funds must never be resent from an older queue entry.
for(const id of Object.keys(s.mapgenie.pending)){const p=records[key(['mapgenie','pending',id])],c=records[key(['mapgenie','confirmed',id])];if(s.mapgenie.confirmed[id]&&c&&p&&!newer(p,c))delete s.mapgenie.pending[id];}
return s;}
root.LeonidaMerge={flatten,merge,seed,diff,apply};if(typeof module!=='undefined')module.exports=root.LeonidaMerge;
})(typeof window==='undefined'?globalThis:window);
