// node fx/tests/bard.mjs — реальные обработчики прицела, фона, метаданных и проигрывателя.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import obr,{live} from './sdk-fixture.mjs';
import {STATE,SEL,ALLOW} from '../const.js';
import {ABIL,upcasted} from '../abilities.js';
import {bard} from '../bard.js';
registerHooks({resolve(s,c,next){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const flush=()=>new Promise(r=>setImmediate(r));
let t=0,n=0;
const timers=new Map();
globalThis.performance={now:()=>t};Date.now=()=>1780000000000+t;
globalThis.setTimeout=(f,ms=0)=>{timers.set(++n,{f,at:t+ms});return n;};
globalThis.clearTimeout=id=>timers.delete(id);
async function wait(ms=0){
  await flush();const to=t+ms;
  while(timers.size){
    const [id,e]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
    if(e.at>to)break;t=e.at;timers.delete(id);
    await e.f();await flush();
  }
  t=to;
}
let recv,boot,metaCb,mode,changeScene;
const room={},sent=[],notes=[],warn=[],added=[];
let peak=0;
const add=obr.scene.local.addItems;
obr.scene.local.addItems=async ls=>{added.push(...ls);await add(ls);
 peak=Math.max(peak,[...live.values()].filter(i=>i.type==='EFFECT'&&i.name?.startsWith('Астра')).length);
};
console.warn=(...v)=>warn.push(v.map(String).join(' '));
globalThis.window={addEventListener(){}};
globalThis.localStorage={getItem:k=>k===SEL?JSON.stringify({c:{id:'C',name:'Бард'}}):null};
obr.onReady=f=>boot=f();
obr.player={getRole:async()=>'GM',onChange(){},getConnectionId:async()=>'master'};
obr.party={getPlayers:async()=>[{connectionId:'user',role:'PLAYER'}],onChange(){}};
obr.contextMenu={create:async()=>{}};
obr.notification={show:async s=>notes.push(s)};
obr.broadcast={onMessage:(ch,f)=>recv=f,sendMessage:async(ch,m)=>sent.push(m)};
obr.room={getMetadata:async()=>structuredClone(room),onMetadataChange:f=>metaCb=f,
 setMetadata:async md=>{Object.assign(room,structuredClone(md));metaCb(room);}};
obr.scene.isReady=async()=>true;obr.scene.onReadyChange=f=>changeScene=f;
obr.scene.grid.getScale=async()=>({parsed:{multiplier:10}});
const pos={C:[40,30],T:[385,285],U:[300,200],V:[435,200]};
for(let j=0;j<90;j++)pos['N'+j]=[1300,j*80];
const tokens=Object.keys(pos).map(id=>({id,name:id,layer:'CHARACTER',visible:true}));
obr.scene.items={getItems:async q=>tokens.filter(typeof q==='function'?q:i=>q.includes(i.id)),
 getItemBounds:async([id])=>({center:{x:pos[id][0],y:pos[id][1]},width:64,height:64}),onChange(){}};
obr.tool=new Proxy({createMode:async m=>{mode=m;}},{get:(o,k)=>o[k]??(async()=>{})});
const send=async (data,connectionId='master')=>{await recv({data,connectionId});await wait();};
const cast=a=>send({op:'cast',a,dur:{mode:'x'}});
const click=async (x,y)=>{mode.onToolClick(null,{pointerPosition:{x,y}});await wait();};
const key=async key=>{mode.onKeyDown(null,{key});await wait();};
const effects=()=>room[STATE]?.e||[];
const active=k=>[...live.values()].filter(i=>i.name==='Астра · '+k);
const uniform=(it,name)=>it.uniforms.find(x=>x.name===name).value;
const {aiming}=await import('../aim.js');

await import('../background.js');await boot;await wait();
assert.equal(bard.length,7);
assert.equal(upcasted(ABIL.longstrider,4).pick.max,4);
assert(!bard.some(a=>a.id==='healing-word'));
// 10 ft/cell, corner target T is inside the square but outside the inscribed circle.
await cast('hypnotic-pattern');
assert(aiming());assert(live.size<10,'No ring per unrelated creature');
const sq=[...live.values()].find(x=>x.points?.length===4);
assert.equal(sq.points[1].x-sq.points[0].x,192);
await click(300,200);
assert.equal(sent.at(-1).op,'play');assert.deepEqual(sent.at(-1).t,[]);
assert.equal(active('bardRose').length,1);assert.equal(active('bardRose')[0].width,192);
assert.equal(effects().length,0);
await click(...pos.V);await click(...pos.T);await click(...pos.U);await click(...pos.U);
await key('Enter');assert(!aiming());
assert.deepEqual(effects().map(x=>x.tok),['T']);
assert.equal(sent.filter(m=>m.a==='hypnotic-pattern').length,1);
await wait(3200);
assert.equal(live.size,1);assert.equal(active('bardTrance')[0].attachedTo,'T');
await send({op:'clear'});assert.equal(live.size,0);
await cast('hypnotic-pattern');await click(300,200);await click(...pos.T);await key('Escape');
await wait(3100);assert(!aiming());assert.equal(live.size,0);assert.equal(effects().length,0);
await cast('mirror-image');await wait(1180);
let mirror=effects()[0];assert.equal(mirror.copies,3);
const id=active('bardMirrors')[0].id;
const hit=()=>send({op:'breakMirror',id:mirror.id},'user');
await hit();assert.equal(effects()[0].copies,3);
await obr.room.setMetadata({[ALLOW]:['mirror-image']});
await hit();await wait(700);
assert.equal(effects()[0].copies,2);assert.equal(uniform(live.get(id),'phase').x,2);
assert.equal(live.get(id).attachedTo,'C');
await hit();await wait(710);assert.equal(effects()[0].copies,1);
await hit();await wait(560);assert.equal(live.size,0);assert.equal(effects().length,0);
await cast('bardic-inspiration');assert(live.size<=4);await click(...pos.T);
await wait(2500);assert.equal(active('bardNote').length,1);
await cast('bardic-inspiration');await click(...pos.T);await wait(2500);
assert.equal(effects().length,1);assert.equal(live.size,1);
await send({op:'clear'});assert(!live.size);
await send({op:'cast',a:'longstrider',slot:3,dur:{mode:'x'}});
await click(...pos.U);await click(...pos.T);await key('Enter');await wait(1400);
assert.deepEqual(active('bardWings').map(it=>it.attachedTo).sort(),['T','U']);
await send({op:'clear'});assert(!live.size);
await cast('longstrider');await click(...pos.U);await wait(1300);
assert.equal(active('bardWings')[0].attachedTo,'U');
await send({op:'clear'});assert(!live.size);
await cast('lesser-restoration');await key('Escape');assert(!live.size);
const peaks={};
for(const a of bard){
  peak=0;added.length=0;
  if(a.area){await cast(a.id);await click(300,200);await key('Enter');}
  else {await cast(a.id);if(!a.self)await click(...pos.T);}
  await wait(3400);
  const items=added.filter(i=>i.type==='EFFECT'&&i.name?.startsWith('Астра'));
  assert(items.every(i=>i.locked&&i.disableHit&&i.disableAutoZIndex));
  assert(items.length>0&&items.length<=3);
  assert.equal(live.size,a.aura&&!a.area?1:0);
  assert(peak<=2,a.id+' concurrent shader limit');
  peaks[a.id]={total:items.length,peak};
  await send({op:'clear'});await wait(670);assert(!live.size);
}
for(const a of ['dissonant-whispers','vicious-mockery']){
  await send({op:'cast',a,v:'save'});await click(...pos.T);await wait(870);
  assert.equal(active('bardDeflect').length,1);await wait(1400);assert(!live.size);
}
await cast('vicious-mockery');await click(...pos.T);await wait(100);
changeScene(false);await wait(9000);assert(!live.size);assert(!timers.size);
assert.deepEqual(warn,[]);
console.log('Bard · local FX per single cast including persistent sign, excluding aim:',peaks);
