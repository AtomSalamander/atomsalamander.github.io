// node fx/tests/occult.mjs — touch the real picker and renderer using the local Owlbear fixture.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import OBR,{live} from './sdk-fixture.mjs';
import {ABIL} from '../abilities.js';
import {beamCount,assignBeams} from '../volley.js';
registerHooks({resolve(s,c,next){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const A=ABIL['eldritch-blast'];
assert.deepEqual([undefined,0,'3',-9,40,'no'].map(n=>beamCount(A,n)),[1,1,3,1,4,1]);
assert.deepEqual(assignBeams(['T','U'],4),['T','U','T','U']);
const {startPick,aiming}=await import('../aim.js');
const real=OBR.scene.items.getItems, tokens=['C','T','U'].map(id=>({id,name:id,layer:'CHARACTER'}));
OBR.scene.items.getItems=async q=>typeof q==='function'?tokens.filter(q):real(q);
let mode,chosen; OBR.notification={show:async()=>{}};
OBR.tool=new Proxy({createMode:async m=>{mode=m;}},{get:(o,k)=>o[k]??(async()=>{})});
const turn=()=>new Promise(r=>setImmediate(r));
const pick=async (n,a=A)=>{chosen=null;await startPick({A:a,beams:n,cId:'C',allowPoint:false,onFire:({targets})=>{chosen=targets.map(t=>t.id);}});await turn();};
const click=async id=>{const {center}=await OBR.scene.items.getItemBounds([id]);mode.onToolClick(null,{target:{id},pointerPosition:center});await turn();};
const key=async key=>{mode.onKeyDown(null,{key});await turn();};
await pick(4);await click('C');await click('T');await click('T');await click('U');await key('Backspace');await click('T');await click('U');assert.deepEqual(chosen,['T','T','T','U']);
await pick(4);await click('U');await key('Enter');assert.deepEqual(assignBeams(chosen,4),['U','U','U','U']);
await pick(2);await click('T');await key('Escape');assert.equal(chosen,null);assert(!aiming());
await pick(1);await click('T');assert.deepEqual(chosen,['T']);
await pick(undefined,ABIL.bless);await click('T');await click('T');await click('U');await key('Enter');assert.deepEqual(chosen,['U']);assert.equal(live.size,0);
const {play}=await import('../engine.js');
let now=0,serial=0;const queue=new Map(),added=[];globalThis.performance={now:()=>now};Date.now=()=>now+1e6;
globalThis.setTimeout=(f,ms=0)=>{queue.set(++serial,{f,at:now+ms});return serial;};globalThis.clearTimeout=id=>queue.delete(id);
const add=OBR.scene.local.addItems;OBR.scene.local.addItems=async ls=>{added.push(...ls);await add(ls);};
async function finish(){while(queue.size){const [id,e]=[...queue].sort((a,b)=>a[1].at-b[1].at)[0];queue.delete(id);now=e.at;await e.f();}assert.equal(live.size,0);}
for(const n of [1,2,3,4])for(const miss of [false,true]){
 added.length=0;const form=miss?{...A,cast:A.castSave}:A;
 const hits=await play(form,'C',n===4?['T','T','U','T']:['T'],{beams:n});await finish();
 const rays=added.filter(it=>it.name==='Астра · bloodRay');assert.equal(rays.length,n);assert.equal(added.filter(it=>it.name==='Астра · debris').length,miss?0:n);
 assert.equal(hits.T,320+90+(n-1)*330);if(n===4)assert.equal(hits.U,320+90+2*330);
 const dye=rays[0].uniforms.find(v=>v.name==='dye').value;assert(dye.x>.9 && dye.y<.2 && dye.z<.35);
}
for(const id of ['hold-person','beholder-paralyzing-ray']){
 added.length=0;await play(ABIL[id],'C',['T']);await finish();
 for(const it of added.filter(it=>it.name?.startsWith('Астра'))){const {x,y,z}=it.uniforms.find(u=>u.name==='dye').value;assert(x>.65&&z>.63&&y<.4,id+' rose/violet');}
}
console.log('Occult spells OK: repeated clicks, undo, cancel, early cast, 1–4 individual hit/miss rays, colours and cleanup.');
