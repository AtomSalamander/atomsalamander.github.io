// The scene remembers references only. The master resolves the source artwork
// immediately before the cast. Only coordinates & radii go over the FX channel.
import {buildImage} from 'https://esm.sh/@owlbear-rodeo/sdk@3';
import {NS} from './const.js';
export const RESERVE=NS+'/reserve', CALLED=NS+'/archinoid';
export const readSlots=md=>[0,1].map(i=>{
  const id=md?.[RESERVE]?.[i];return typeof id==='string' && id ? id : null;
});
export const usable=(it,state)=>it?.type==='IMAGE' && ['CHARACTER','MOUNT'].includes(it.layer)
  && it.image?.url && it.grid && it.id!==state.boss && !Object.values(state.keys||{}).includes(it.id);
export const title=it=>it?.text?.plainText?.trim()||it?.name||'Архиноид';
export function roster(slots,items,state){
  const active=items.filter(it=>it.visible!==false && [0,1].includes(it.metadata?.[CALLED]));
  const taken=new Set(active.map(it=>it.metadata[CALLED]));
  return slots.map((id,i)=>{
    const it=items.find(a=>a.id===id);
    return {i,id,active:taken.has(i)||active.length>=2,it:usable(it,state)?it:null};
  });
}
export async function plan(scene,state){
  const slots=readSlots(await scene.getMetadata());
  const rows=roster(slots,await scene.items.getItems(),state).filter(a=>!a.active&&a.id);
  if(!rows.length)throw Error('Нет свободных ячеек. Запомни токен или скрой побеждённого Архиноида.');
  return Promise.all(rows.map(async ({it,i})=>{
    if(!it)throw Error('Выбери токен для ячейки '+(i+1)+' заново.');
    const {center,width,height}=await scene.items.getItemBounds([it.id]);
    const r=Math.max(width,height)/2;
    if(!center||!Number.isFinite(center.x+center.y+r)||r<=0)throw Error('Не удалось определить размер токена.');
    return {i,it,r,center};
  }));
}
export function replicas(rows,points){
  if(points.length!==rows.length)throw Error('Не хватает точек Призыва.');
  return rows.map(({it,i,center},k)=>{
    const {x,y}=points[k];
    if(!Number.isFinite(x+y))throw Error('Укажи место на карте.');
    // Fresh ID and owner. No links to mounts, private descriptions, effects
    // or combat-tracker records from the original.
    const copy=buildImage(structuredClone(it.image),structuredClone(it.grid)).build();
    Object.assign(copy,{name:it.name,layer:it.layer,scale:{...it.scale},rotation:it.rotation,
      position:{x:x+it.position.x-center.x,y:y+it.position.y-center.y},
      visible:true,locked:false,disableHit:false,metadata:{[CALLED]:i}});
    if(it.text)copy.text=structuredClone(it.text);
    if(it.textItemType)copy.textItemType=it.textItemType;
    return copy;
  });
}
export async function cast({scene,state,point,play,valid,wait,alive}){
  const initial=await plan(scene,state());
  if(!valid())return;
  const points=await point({n:initial.length,snap:false,labels:initial.map(({i,it})=>
    'Куда призвать · '+(i+1)+' · '+title(it).slice(0,40)+'?')});
  if(!points||!valid())return;
  // Selection may take several minutes. Revalidate both slots together.
  const current=async()=>{
    const rows=await plan(scene,state());
    if(rows.length!==initial.length||rows.some(({i,it},k)=>i!==initial[k].i||it.id!==initial[k].it.id))
      throw Error('Состав Призыва изменился. Укажи точки заново.');
    return rows;
  };
  const rows=await current();
  if(!valid())return;
  const copies=replicas(rows,points);
  const pts=rows.map(({r},k)=>({r,x:points[k].x,y:points[k].y}));
  await wait(play(pts)||2250);
  if(!alive())return;
  await current();
  if(alive())await scene.items.addItems(copies);
}
