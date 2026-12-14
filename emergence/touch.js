import {buildImage} from 'https://esm.sh/@owlbear-rodeo/sdk@3';
import {DPI,V,spawn,c01} from './engine.js';
import {make,pos,film,rail,pullScene} from './astra.js';
import {rig,ease,CONTACT,END} from './limb.js';
import {splinter} from './fissure.js';

const asset=name=>new URL('./titan/'+name+'.webp',import.meta.url).href;
const textures=['upper','radius',...Array.from({length:17},(_,j)=>'grip'+String(j).padStart(2,'0'))]
  .map((key,i)=>({url:asset(key),width:i<2?672:560,height:i<2?256:448,mime:'image/webp'}));
// Prime the browser cache as soon as the extension opens. A cast never waits
// on a download. During preload (or on a bad URL) retain the original vector rig.
let primed=typeof Image==='undefined';
export async function primeTouch(){
  if(primed)return;
  try {
    await Promise.all(textures.map(async src=>{
      const im=new Image();im.src=src.url;await im.decode();
      if(im.naturalWidth!==src.width||im.naturalHeight!==src.height)throw Error('wrong pose dimensions');
    }));
    primed=true;
  }catch(e){console.warn('[emergence] using vector hand',e);}
}
function picture(src,z){
  const it=buildImage({...src},{dpi:200,offset:{x:src.width/2,y:src.height/2}})
    .name('⚡ emergence').layer('ATTACHMENT').visible(false).locked(true)
    .disableHit(true).zIndex(z).build();
  it.disableAutoZIndex=true;
  return it;
}
const xy=(x,y)=>({x,y}),axis=a=>xy(Math.cos(a),Math.sin(a));
const hue='#148bff';
export function titanTouch(B,T,v,side,fallback){
  if(!primed)return fallback();
  const D=DPI, r=rig(B,T,D,v,side),{S,E,M,miss,angle,start}=r;
  const z=1000500;
  let pics;
  try{pics=textures.map((s,i)=>picture(s,z+i));}catch{return fallback();}
  // Curl is 3D articulation in 17 poses. Only the active pose and its predecessor
  // are touched per tick. No texture uploads or scene writes in the animation loop.
  const aura=(size,level,opt)=>make('induction',S,size,3*size,3*size,{z:level,col:hue,opt});
  const field=aura(M,z-1,[1,side,0]),corona=aura(M,z+21,[0,side,0]);
  const surge=aura(.57*M,z+20,[2,side,0]);
  const throat=make('veil',S,M,2.8*M,2.8*M,{col:hue,z:z+22,opt:[side,0,0]});
  const sigil=make('aperture',S,.817*M,2.58*M,2.58*M,{col:hue,z:z-3,opt:[side,0,0]});
  let last=-1;
  return spawn(0,[sigil,field,...pics,surge,corona,throat],{dur:END,reject:fallback,
    added(){
      const live=miss?Math.min(D*1.3,M*.99):Math.max(2.62*D,T.r*3.1);
      const shock=miss ? .57 : 1;
      rail('riftWake',start,E,M,825,1540,{z:z-2,margin:M*1.25,col:hue,
        vec:L=>[L,side,0],gain:p=>1-ease(p,.53,1)});
      film('fault',E,live,1710,CONTACT,{z:z+23,axis:axis(angle),col:hue,opt:[shock,side,0],
        gain:p=>1-ease(p,.48,1)});
      film('shatter',E,live,1330,CONTACT,{z:z+24,axis:axis(angle),col:hue,opt:[shock,side,0],
        gain:p=>1-ease(p,.34,1)});
      // The glass displacement is confined to a circle and cannot move any items.
      pullScene(E,live,1190,splinter,null,CONTACT);
      if(v==='ok')film('shield',T,T.r*1.59,890,CONTACT+491,{col:'#77ecff',z:z+26});
    },
    f(p,P){
      const t=p*END,q=r.pose(t),g=q.g,active=g>.012;
      const image=(id,o,a,len,thick,c)=>{
        const pt=V.pol(o,len*c,a);
        P.set(pics[id].id,{...pt,r:a*180/Math.PI,sx:Math.max(.0001,len/D),sy:side*Math.max(.0001,thick/D),show:active});
      };
      image(0,S,q.a,g*r.upper/2.4,g*M*.83,1.2);
      image(1,q.H,q.b,g*r.radius/2.4,g*M*.90,1.2);
      const idx=q.frame+2;
      if(last>=0 && last!==idx)P.set(pics[last].id,{show:false});
      image(idx,q.W,q.k,g*M,g*M,.8);
      last=idx;
      const phase=(x,y,z)=>({x,y,z});
      const time=t/1000;
      P.set(sigil.id,{phase:phase(p,time,ease(t,0,305)*(1-ease(t,2540,3020)))});
      function track(it,c,a,power){
        P.set(it.id,{...pos(c,it.width,it.height),phase:phase(q.close,time,c01(power)),axis:axis(a)});
      }
      P.set(throat.id,{phase:phase(g,time,ease(t,0,185)*(1-ease(t,2660,2970)))});
      const C=V.pol(q.W,.58*M*g,q.k);
      track(field,C,q.k,g);
      track(corona,C,q.k,g*(.6+.4*q.close));
      track(surge,q.H,q.a,g*.92);
    }
  });
}
