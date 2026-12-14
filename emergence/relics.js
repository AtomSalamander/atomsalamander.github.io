// Orthographic Cycles bakes. Sprites and native effects have independent batches:
// losing any WebP layer leaves the procedural spell intact.
import {buildImage} from 'https://esm.sh/@owlbear-rodeo/sdk@3';
import {DPI,spawn} from './engine.js';
import {ease} from './limb.js';
const bodies=['quill','heart','escapement','ruby','grip00'];
const url=k=>new URL('./titan/'+k+'.webp',import.meta.url).href;
const dimensions=k=>k.startsWith('grip')?[560,448]:[640,640];
const unavailable=new Set();
export function primeRelics(){
  if(typeof Image==='undefined')return;
  for(const name of bodies){
    const im=new Image();im.src=url(name);
    im.decode().catch(()=>unavailable.add(name));
  }
}
// Pose callback returns a centre, width in scene pixels, angle in radians and
// optional reflection. All instances in a set share one engine clock.
export function figures(key,n,dur,delay,z,pose){
  if(unavailable.has(key))return;
  const [width,height]=dimensions(key),D=DPI;
  let items;
  try{
    items=Array.from({length:n},(_,i)=>{
      const it=buildImage({width,height,mime:'image/webp',url:url(key)},
        {dpi:width,offset:{x:width/2,y:height/2}})
        .name('⚡ emergence').layer('ATTACHMENT').visible(false).locked(true)
        .disableHit(true).zIndex(z+i).build();
      it.disableAutoZIndex=true;return it;
    });
  }catch{return;}
  return spawn(delay,items,{dur,reject:()=>{},f(p,P){
    items.forEach((it,i)=>{
      const [c,w,a=0,sign=1]=pose(i,p,p*dur);
      if(!c||w<.005*D){P.set(it.id,{show:false});return;}
      P.set(it.id,{x:c.x,y:c.y,sx:w/D,sy:sign*w/D,r:a*180/Math.PI,show:true});
    });
  }});
}
export const grow=(p,start=.23,end=.72)=>ease(p,0,start)*(1-ease(p,end,1));
