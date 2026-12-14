// Node 24+. Pass a filename as the last argument to export the real shader sources for CanvasKit.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {ABIL,paint} from '../abilities.js';
import {repertoire} from '../astra/repertoire.js';
import {selectable,choose,original} from '../astra/trials.js';
import obr,{stats,live} from './sdk-fixture.mjs';
registerHooks({resolve(s,c,next){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const prefs=new Map(),timers=new Map(),shaders={},keys=new Map(),samples=[];
globalThis.localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
const engine=await import('../engine.js');
let t=0,n=0,classic=false;
Math.random=()=>.31; // same side of each missed target in both runs
globalThis.performance={now:()=>t};Date.now=()=>1732000000000+t;
globalThis.setTimeout=(f,ms=0)=>{timers.set(++n,{f,t:t+ms});return n;};globalThis.clearTimeout=id=>timers.delete(id);
async function advance(ms){const to=t+ms;while(timers.size){const [id,e]=[...timers.entries()].sort((a,b)=>a[1].t-b[1].t)[0];if(e.t>to)break;t=e.t;timers.delete(id);await e.f();}t=to;}
const add=obr.scene.local.addItems;
let modern=0;
obr.scene.local.addItems=async rows=>{
 await add(rows);
 for(const it of rows){
  if(it.type!=='EFFECT'||!it.name.startsWith('Астра'))continue;
  if(classic){assert(!it.sksl.includes('float2 border='));continue;}
  assert(it.locked&&it.disableHit&&it.sksl.includes('float2 border='),it.name);
  modern++;
  if(!keys.has(it.sksl)){
   const key=keys.size+'_'+it.name.split(' · ').at(-1);
   keys.set(it.sksl,key);shaders[key]=it.sksl;
   const {width,height,uniforms}=it;samples.push({key,width,height,uniforms:structuredClone(uniforms)});
  }
 }
};
assert.equal(new Set(selectable).size,41);
let variants=0;const peaks={};
for(const id of repertoire){
 const a=ABIL[id];assert(a,id);
 choose(id,true);assert(original(id));choose(id,false);assert(!original(id));
 for(const el of a.elements||[undefined]){
  const preset=paint(a,el);
  for(const form of [preset,...(preset.castSave?[{...preset,cast:preset.castSave}]:[])]){
   const timings=[],counts=[];modern=0;
   for(classic of [true,false]){
    stats.peak=0;
    timings.push(await engine.play(form,'C',['T','U'],{pt:{x:420,y:226},classic,beams:4}));
    await advance(21000);counts.push(stats.peak);assert(!live.size&&!timers.size,id);
   }
   assert.deepEqual(timings[0],timings[1],id+' arrival');assert(modern,id);
   peaks[id]??=counts;variants++;
  }
  for(classic of [true,false]){
   if(preset.aura){
    const handle=await engine.startAura(preset.aura,'T',id,el,undefined,classic);
    await advance(950);
    if(!classic)assert.equal(live.size,id==='shadow-step'?3:1,id);
    assert([...live.values()].every(it=>it.attachedTo==='T'));
    engine.stopAura(handle);await advance(640);assert(!live.size,id);
   }
   if(a.zone){
    const z=await engine.startZone(a.zone,{x:190,y:180},3,true,'T',classic);
    await advance(500);assert.equal(live.size,1);engine.stopAura(z);await advance(2000);assert(!live.size);
   }
  }
 }
}
classic=false;
await engine.loopMark([{x:45,y:173,r:32}]);await advance(1200);
assert.equal(await engine.loopFlash([{a:{x:123,y:134},b:{x:437,y:193}}]),1500);
await advance(1560);assert([...live.values()].some(it=>it.name==='Астра · rewind'));
await advance(2400);assert(!live.size&&!timers.size);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({shaders,samples,peaks}));
console.log(variants,'cast variants,',keys.size,'distinct shader sources, matching hit times, attached auras, zones and cleanup OK');
