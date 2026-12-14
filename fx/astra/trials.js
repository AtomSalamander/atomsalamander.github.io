import { repertoire } from './repertoire.js';
export const trials=['fireball','lightning-bolt','meteor-swarm-astra'];
export const selectable=[...trials,...repertoire];
const pref=id=>'dndfx_original_'+id;
export function original(id){
 try{return selectable.includes(id)&&localStorage.getItem(pref(id))==='1';}catch{return false;}
}
export function choose(id,classic){
 if(selectable.includes(id))localStorage.setItem(pref(id),classic?'1':'0');
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function playTrial(b,A,C,T,pt,D,feet){
 const dx=pt.x-C.x,dy=pt.y-C.y,L=Math.hypot(dx,dy),axis=L?{x:dx/L,y:dy/L}:{x:1,y:0};
 const fire=A.id==='fireball',o=fire?{finish:'fire',color:'#ff4509',core:'#ffe69b'}:{finish:'electric',color:'#287aff',core:'#ffeeab'};
 // Match the old projectile arrival / final leader arrival exactly.
 const hit=fire?Math.max(180,(L||1)/D/9*1000):530;
 const hits={'@pt':hit};
 if(fire){
  const charge=Math.min(hit*.32,305),run=hit-charge;
  const w=D*2*(1.12+2.06*Math.abs(axis.x)),h=D*2*(1.12+2.06*Math.abs(axis.y));
  const it=b.item('sunSeed',C,D,w,h,o,[L/D,charge/1000,0],axis);
  b.emit(it,hit+113,0,(p,t)=>{
   const u=Math.min(1,Math.max(0,(t*1000-charge)/run));
   const k=u*(.64+.36*u);
   const center={x:C.x+dx*k-1.22*D*axis.x,y:C.y+dy*k-1.22*D*axis.y};
   return {...b.phase(k,t,ease(t*1000/charge)*ease((hit+113-t*1000)/113)),pos:b.position(center,w,h)};
  });
  const R=D*A.area.radius/feet;
  const blast=b.item('furnace',pt,R,2.64*R,2.64*R,o);
  b.emit(blast,3350,hit,(p,t)=>b.phase(p,t,ease(t/.036)*ease((3.35-t)/.52)));
 }else{
  const c={x:C.x+dx*.5,y:C.y+dy*.5};
  const it=b.item('fulgur',c,D,Math.abs(dx)+2.82*D,Math.abs(dy)+2.82*D,o,[L/D,0,0],axis);
  b.emit(it,1870,0,(p,t)=>b.phase(p,t,ease((1.87-t)/.34)));
 }
 T.forEach((tok,i)=>{
  hits[tok.id]=hit;
  const R=Math.max(.56*D,(tok.r||D*.5)*1.21);
  const c=b.item('contact',tok,R,2.62*R,2.62*R,{...o,z:Date.now()+25});
  b.emit(c,870,hit+(fire?120:0)+i*(fire?60:50),(p,t)=>b.phase(p,t,ease(t/.05)*ease((1-p)/.61)));
 });
 return hits;
}
