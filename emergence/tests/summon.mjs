// Node 24+. GM commands use an in-memory scene and virtual delay.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){return s==='https://esm.sh/@owlbear-rodeo/sdk@3'?{url:new URL('./sdk-fixture.mjs',import.meta.url).href,shortCircuit:true}:n(s,c);}});
const {cast,RESERVE,CALLED,readSlots,usable,roster}=await import('../summon.js');
const template=(id,x)=>({id,type:'IMAGE',layer:'CHARACTER',locked:true,visible:false,attachedTo:'other',description:'GM',
 name:id,text:{plainText:'Страж '+id},position:{x,y:7},scale:{x:-2,y:1},rotation:17,metadata:{hp:30},
 image:{url:'secret/'+id,width:160,height:128,mime:'image/png'},grid:{dpi:100,offset:{x:5,y:0}}});
const A=template('A',20),B=template('B',80),backups=structuredClone([A,B]),state=()=>({boss:'boss',keys:{div:'key'}});
let ids=['B','A'],items=[A,B],casts=[],batches=[],ok=true;
const scene={getMetadata:async()=>({[RESERVE]:ids}),items:{getItems:async()=>structuredClone(items),
 getItemBounds:async([id])=>({center:{x:items.find(it=>it.id===id).position.x+6,y:-3},width:144,height:92}),
 addItems:async ls=>{items.push(...ls);batches.push(ls)}}};
const point=async({n,snap,labels})=>{assert.equal(n,labels.length);assert.equal(snap,false);return [{x:101,y:304},{x:605,y:-72}].slice(0,n)};
const test=(opts={})=>cast({scene,state,point,play:pts=>{casts.push(pts);return 2250},wait:async ms=>assert.equal(ms,2250),valid:()=>ok,alive:()=>ok,...opts});
assert.deepEqual(readSlots({}),[null,null]);
for(const id of ['boss','key'])assert(!usable(template(id,0),state()));
assert(!usable({...A,layer:'MAP'},state()));assert(!usable({...B,type:'TEXT'},state()));
await test({point:async()=>null});assert.equal(casts.length,0);
await test({point:async o=>{ok=false;return point(o)}});ok=true;assert.equal(casts.length,0);
await test({wait:async()=>ok=false});ok=true;assert.equal(batches.length,0);
await test({wait:async()=>assert.equal(batches.length,0)});
assert.deepEqual(casts.at(-1),[{x:101,y:304,r:72},{x:605,y:-72,r:72}]);
assert.equal(batches.length,1);const [one,two]=batches[0];
assert.deepEqual(one.position,{x:95,y:314});assert.deepEqual(two.position,{x:599,y:-62});
assert.deepEqual(one.image,B.image);assert.deepEqual(two.image,A.image);assert.deepEqual(one.scale,B.scale);assert.equal(two.rotation,A.rotation);
assert.deepEqual(one.metadata,{[CALLED]:0});assert(!one.locked&&one.visible&&!one.attachedTo&&!one.description);
assert.equal(new Set(items.map(it=>it.id)).size,4);
await assert.rejects(test(),/свободных/);
two.visible=false;await test();assert.equal(batches[1].length,1);assert.equal(batches[1][0].name,'A');
items=[A,B];ids=['A','A'];await test();const [a,b]=batches.at(-1);assert.notEqual(a.id,b.id);assert.deepEqual(a.image,b.image);
a.text.plainText='Новый';assert.equal(b.text.plainText,A.text.plainText);
items=[A,B];ids=[null,'B'];await test();assert.equal(batches.at(-1)[0].metadata[CALLED],1);
items=[A,B];ids=['A','B'];await assert.rejects(test({point:async o=>{ids.reverse();return point(o)}}),/изменился/);
await assert.rejects(test({wait:async()=>items.pop()}),/заново/);assert.equal(batches.length,4);
assert.deepEqual([A,B],backups);assert(!roster(['A','B'],items,state())[1].it);
console.log('Summon OK: hidden originals, order, 2 slots, off-centre art, duplicate, visibility cap, replacement, cancellation, stale source, payload');
