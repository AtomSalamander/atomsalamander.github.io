// node fx/tests/trials.mjs · Same targets and timings in both editions.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {statSync} from 'node:fs';
import obr,{live} from './sdk-fixture.mjs';
import {ABIL} from '../abilities.js';
import {trials,choose,original} from '../astra/trials.js';
import {score} from '../astra/score.js';
registerHooks({resolve(s,c,next){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const prefs=new Map();
globalThis.localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
choose('fireball',true);assert(original('fireball'));assert(!original('lightning-bolt'));
choose('fireball',false);assert(!original('fireball'));assert(!original('heal'));
const timers=new Map();
let time=0,serial=0;
globalThis.performance={now:()=>time}; Date.now=()=>1780000000000+time;
globalThis.setTimeout=(f,ms=0)=>{timers.set(++serial,{f,at:time+ms});return serial;};
globalThis.clearTimeout=id=>timers.delete(id);
const {play,stopAll}=await import('../engine.js');
const warnings=[];
console.warn=(...v)=>warnings.push(v.join(' '));
let peak=0;
async function wait(dt){
 const end=time+dt;
 while(timers.size){
  const [id,e]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
  if(e.at>end)break;
  time=e.at;timers.delete(id);await e.f();
  peak=Math.max(peak,live.size);
 }
 time=end;
}
const opts={pt:{x:431,y:252},pts:[{x:181,y:183},{x:330,y:200},{x:518,y:105},{x:390,y:289}]};
const A=ABIL['meteor-swarm-astra'];
assert(statSync(new URL('../astra/assets/basalt.png',import.meta.url)).size>5000);
for(const id of trials){
 const hits=[],peaks=[];
 for(const classic of [true,false]){
  peak=0;
  hits.push(await play(ABIL[id],'C',['T','U'],{...opts,classic}));
  if(id===A.id&&!classic){
   await wait(2700);
   const stones=[...live.values()].filter(x=>x.type==='IMAGE');
   assert.equal(stones.length,4);
   const comet=[...live.values()].filter(x=>x.sksl?.includes('uniform float2 head'));
   stones.forEach((s,i)=>{
    const it=comet[i],h=it.uniforms.find(x=>x.name==='head').value;
    assert(s.visible&&s.locked&&s.disableHit&&s.scale.x>0);
    assert(Math.abs(s.position.x-it.position.x-h.x)<1e-5);
    assert(Math.abs(s.position.y-it.position.y-h.y)<1e-5);
   });
  }
  await wait(13000);peaks.push(peak);
  assert(!live.size&&!timers.size);
 }
 assert.deepEqual(hits[0],hits[1]);
 assert.equal(peaks[1],id===A.id?14:3);
 if(id!==A.id)assert(peaks[1]<peaks[0]);
 console.log(id,peaks);
}
obr.scene.grid.getScale=async()=>({parsed:{multiplier:10}});
await play(ABIL.fireball,'C',[],{pt:{x:130,y:230}});
await wait(300);
assert.equal([...live.values()].find(x=>x.name==='Астра · furnace').uniforms.find(x=>x.name==='unit').value,128);
stopAll();
const add=obr.scene.local.addItems;
obr.scene.local.addItems=async items=>{
 if(items.some(x=>x.type==='IMAGE'))throw Error('fixture: image rejected');
 return add(items);
};
await play(A,'C',[],opts);await wait(1520);assert.equal(live.size,10);
obr.scene.local.addItems=add;
await play(A,'C',[],opts);await wait(2370);assert.equal(live.size,14);
stopAll();await wait(13000);assert(!live.size&&!timers.size);
const view={x:0,y:0,w:768,h:480};
for(const radius of [18,144,700]){
 const sc=score(opts.pts,radius,view,true);
 for(let t=0;t<sc.duration;t+=.037)for(const slot of sc.slots){
  const f=sc.sample(slot,t);if(!f?.box)continue;
  const {w,h,x,y}=f.box;
  assert(w>0&&h>0&&Number.isFinite(w+h+x+y));
  if(slot.kind==='impact'&&f.u.age>0&&f.u.age<1.6){
   const {origin:o}=f.u;
   assert(Math.min(o.x,o.y,w-o.x,h-o.y)>radius*(1-Math.exp(-3.9*f.u.age)),'shock clipped');
  }
 }
}
assert.deepEqual(warnings,[]);
