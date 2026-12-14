import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import fs from 'node:fs';import OBR,{live,stats} from './sdk-fixture.mjs';
registerHooks({resolve(s,c,n){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:n(s,c);}});
let t=0,n=0;const timers=new Map();globalThis.performance={now:()=>t};globalThis.setTimeout=(f,ms=0)=>{timers.set(++n,{f,at:t+ms});return n;};globalThis.clearTimeout=id=>timers.delete(id);
async function step(end){while(timers.size){const [id,e]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(e.at>end)break;t=e.at;timers.delete(id);await e.f();await Promise.resolve();}t=end;}
const {rig,CONTACT}=await import('../limb.js');
const {touch}=await import('../fx.js');
const eng=await import('../engine.js');
const near=(a,b)=>assert(Math.abs(a-b)<.00001,`${a} != ${b}`);
let count=0;
for(const D of [50,100,150])for(const x of [0,1,1.5,2,3,4,5,6])for(const theta of [0,.5,-2,1.57,3.14159])for(const side of [-1,1])for(const outcome of ['miss','ok','fail']){
  const B={x:-43,y:81,r:D},T={x:B.x+D*x*Math.cos(theta),y:B.y+D*x*Math.sin(theta),r:D*.5};
  const arm=rig(B,T,D,outcome,side);
  for(let ms=0;ms<3650;ms+=23){
    const q=arm.pose(ms);
    near(eng.V.dist(q.S,q.H),arm.upper*q.g);
    near(eng.V.dist(q.H,q.W),arm.radius*q.g);
    assert(Number.isInteger(q.frame)&&q.frame>=0&&q.frame<=16);
    if(outcome==='miss')assert(eng.V.dist(q.K,T)>T.r);
    else if(ms<1400&&x>0){
      const tips=eng.V.pol(q.K,(1-q.frame/16)*.93*arm.M*q.g,q.k);
      assert(eng.V.dist(tips,T)>T.r);
    }
  }
  const impact=arm.pose(CONTACT);
  assert.equal(impact.frame,16);
  near(eng.V.dist(impact.K,arm.E),0);
  if(outcome==='miss')assert(eng.V.dist(arm.E,T)>T.r+1.3*D);
  else near(eng.V.dist(impact.K,T),0);
  count++;
}
await eng.grid();
const B={x:-27,y:109,r:64},T={x:283,y:34,r:32};
for(const side of [-1,1]){
 const start=t;touch(B,T,'fail',side);
 const poses=new Set();
 for(let ms=720;ms<2200;ms+=12){
   await step(start+ms);
   const images=[...live.values()].filter(i=>i.type==='IMAGE'&&i.visible);
   assert.equal(images.length,3);
   for(const a of images){
     assert(a.locked&&a.disableHit&&a.disableAutoZIndex);
     assert(fs.existsSync(new URL(a.image.url)));
     assert.equal(Math.sign(a.scale.y),side);
     if(a.image.url.includes('grip'))poses.add(a.image.url);
   }
 }
 assert.equal(poses.size,17);
 assert.equal([...live.values()].filter(i=>i.effectType==='VIEWPORT').length,1);
 await eng.clearAll();await step(start+4900);
 assert.equal(live.size,0);
}
const local=OBR.scene.local,add=local.addItems;
let rejected=false;
local.addItems=async items=>{
 if(items.some(i=>i.type==='IMAGE')){rejected=true;throw Error('Host declined sprites');}
 return add(items);
};
touch(B,T,'ok',-1);await step(t+980);assert(rejected);
assert([...live.values()].some(i=>i.type==='CURVE'));
await step(t+5500);assert.equal(live.size,0);
local.addItems=add;
touch(B,T,'ok',-1);await step(t+409);touch(B,T,'miss',1);await step(t+1540);
assert.equal([...live.values()].filter(it=>it.type==='IMAGE'&&it.visible).length,6);
await eng.clearAll();await step(t+6000);assert.equal(live.size,0);assert.equal(timers.size,0);
console.log(count,'geometries, 17 baked poses, two simultaneous casts, cancellation, fallback OK');
