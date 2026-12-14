// Run from the site root with Node 24+. The six 1.27.1 scenes on a shared clock.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import obr,{live} from './sdk-fixture.mjs';
import {ABIL} from '../abilities.js';
import {arrange} from '../astra/repertoire.js';
import {plate} from '../astra/grimoire/plates.js';
registerHooks({resolve(s,c,next){
  if(s==='https://esm.sh/@owlbear-rodeo/sdk@3')return {url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true};
  return next(s,c);
}});
let ms=0,id=0;
const clock=new Map();
globalThis.performance={now:()=>ms};
Date.now=()=>1780000000000+ms;
globalThis.setTimeout=(fn,d=0)=>{clock.set(++id,{fn,d:ms+d});return id;};
globalThis.clearTimeout=i=>clock.delete(i);
async function advance(delta){
  const end=ms+delta;
  while(clock.size){
    const [key,job]=[...clock].sort((a,b)=>a[1].d-b[1].d)[0];
    if(job.d>end)break;
    ms=job.d;clock.delete(key);await job.fn();
  }
  ms=end;
}
const warnings=[];
console.warn=(...v)=>warnings.push(v.join(' '));
const fx=await import('../engine.js');
const kind=k=>[...live.values()].find(x=>x.name==='Астра · '+k);
const value=(it,name)=>it.uniforms.find(x=>x.name===name).value;
const watch=ABIL['guurdezh-swing-watch'],spear=ABIL['chromatic-spear'];
const wake=ABIL['rolen-awakening'],pulse=ABIL['rolen-resonance'];
const seam=ABIL['rolen-seam'],dark=ABIL.darkness;
const pt={x:414,y:200};
for(const a of [watch,spear,wake,pulse,seam,dark])assert.deepEqual(arrange(a,true),a.cast);
for(const a of [watch,{...watch,cast:watch.castSave}]){
  await fx.play(a,'C',['T']);await advance(612);
  const dial=kind('pendulum');
  assert(dial && !/pupil|iris|lid=/.test(dial.sksl));
  assert(dial.sksl.includes('shortHand') && dial.sksl.includes('longHand'));
  await advance(4300);assert.equal(live.size,0);
}
const aura=await fx.startAura(watch.aura,'T',watch.id);
assert.equal(kind('trance').attachedTo,'T');
assert(!kind('trance').sksl.includes('pupil'));
fx.stopAura(aura);
const hit=arrange(spear,false),miss=arrange({...spear,cast:spear.castSave},false);
assert.deepEqual(hit.map(q=>q.kind||q.fx),['projectile','spectrum','spearAcid','bolt']);
assert(!miss.some(q=>q.kind==='spectrum'||q.fx==='bolt'||q.fx==='spearAcid'));
assert(!plate('domain','shade').includes('float veil=mix('));
for(const scale of [5,10]){
  obr.scene.grid.getScale=async()=>({parsed:{multiplier:scale}});
  const r=await fx.startAura(pulse.aura,'C',pulse.id);
  const wings=await fx.startAura(wake.aura,'T',wake.id);
  const zone=await fx.startZone(dark.zone,pt,15/scale,false,'U');
  await fx.play(seam,'C',['T'],{pt});
  await fx.play(spear,'T',['C']);
  await advance(720);
  const line=kind('fault');
  assert.equal(value(line,'unit'),64*2.5/scale);
  assert.equal(value(kind('umbraField'),'unit'),64*15/scale);
  for(const [name,tok] of [['pinions','T'],['current','C']]){
    const it=kind(name);
    assert.equal(it.layer,'MOUNT');
    assert.equal(it.attachedTo,tok);
    assert.equal(value(it,'knobs').x*value(it,'unit'),32+64*5/scale);
    assert(it.disableHit && it.locked);
  }
  assert.equal(kind('umbraField').attachedTo,'U');
  assert(kind('spectrum') && kind('spearAcid') && kind('bolt'));
  if(scale===5){
    await advance(4800);
    assert.equal(live.size,3);
    fx.stopAura(wings);fx.stopAura(r);fx.stopAura(zone);
  }else fx.stopAll();
  await advance(6000);assert.equal(live.size,0);assert.equal(clock.size,0);
}
assert.deepEqual(warnings,[]);
console.log('Key, seam and attached darkness at 5/10 ft, watch saves, spear hit/miss and scene cleanup OK');
