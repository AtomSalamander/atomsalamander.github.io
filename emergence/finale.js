// All distances derive from grid DPI and live token radii. Time is in ms except
// inside native materials. Game state and target selection stay in background.js.
import {DPI,V,TAU,env,c01,lerp,bez,inOut,out3} from './engine.js';
import {lensGeometry,ERASE} from './targeting.js';
import {PAL} from './const.js';
import {film,rail,pullScene} from './astra.js';
import {figures,grow} from './relics.js';
import {ease} from './limb.js';
import {gravity} from './heavens.js';

const {cy,cy2,white, lens:fire,lens2:sun}=PAL;
const R=o=>Math.max(o.r||0,DPI*.5);
const dir=a=>({x:Math.cos(a),y:Math.sin(a)});
const envelope=(p)=>env(p,.046,.33);
const beam=(from,to,r,dur,delay,col=cy,style=0)=>rail('current',from,to,r,dur,delay,
  {col,vec:L=>[L,style,0],margin:r*(style===3?1.38:.82),gain:envelope});
const pulse=(c,r,delay,col=cy,ms=880)=>film('shock',c,r,ms,delay,{col,opt:[.015,0,0],gain:envelope});
const bloom=(c,r,d,col=cy,level=.83)=>film('flash',c,r,670,d,{col,alpha:level,gain:p=>c01(32*p),z:1000200});
const chips=(c,r,d,col=cy,n=22)=>film('flecks',c,r,1220,d,
  {col,pad:3.1,opt:[n,.039,.19],gain:envelope,z:1000189});
const shell=(c,delay,col=cy)=>film('scales',c,R(c)*1.56,1070,delay,{col,z:1000184});
function crown(B,ms=1500){
  film('crown',B,Math.max(R(B)*2.12,DPI*1.12),ms,0,{col:cy2});
}
function cone(kind,O,u,L,dur,o){
  const cc=V.add(O,V.mul(u,L*.5)),side=L*(Math.abs(u.x)+Math.abs(u.y)+.04);
  film(kind,cc,L,dur,0,{w:side,h:side,axis:u,layer:'DRAWING',...o});
}
export function weave(B,T,hit=true){
  const a=V.ang(B,T),D=DPI,E=hit?T:V.pol(T,T.r+D*.92,a+Math.PI/2);
  const theta=V.ang(B,E),reach=V.dist(B,E);
  const wide=Math.min(R(B)*.95,D*1.15,reach*.32);
  const S=V.pol(B,Math.min(R(B)*.88,reach*.4),theta);
  for(const sign of [-1,1]){
    const pivot=V.pol(B,wide*1.16,theta+sign*1.43);
    film('aperture',pivot,wide*.61,1870,0,{col:cy,opt:[sign,0,0],pad:3.1,z:1000080});
    const angle=p=>theta-sign*(.27+.38*ease(p,0,.61)-.26*ease(p,.61,1));
    const at=p=>V.pol(pivot,wide*.68*grow(p,.19,.78),angle(p));
    figures('grip00',1,1860,0,1000086,(_,p)=>[at(p),wide*1.96*grow(p,.19,.78),angle(p),sign]);
    film('pearl',S,wide*.36,1590,185,{follow:()=>V.pol(pivot,wide*1.23,theta-sign*.54),col:cy2});
    beam(V.pol(pivot,wide*1.24,theta-sign*.53),S,wide*.42,1690,205,cy2,1);
  }
  rail('warpSilk',S,E,Math.max(D*.79,B.r*.52),2040,164,
    {col:cy,margin:D*1.36,gain:envelope});
  if(hit){
    film('knot',T,R(T)*1.94,1260,529,{col:cy2});
    film('survey',T,R(T)*1.57,1390,570,{col:cy2,alpha:.64});
    bloom(T,R(T)*1.66,520,cy2,.55);
  }else chips(E,.66*D,520,cy2,11);
}
export function pushTrail(a,b,r,d=0){
  beam(a,b,r*.9,990,d,cy2,2);
  pulse(b,r*2.08,d+419);
}
export function wave(B,aim,L,hits=[]){
  const a=V.ang(B,aim),O=V.pol(B,B.r*.55,a),D=DPI;
  const start=650,rise=1100;
  crown(B,1430);
  film('aperture',O,D*.87,1600,0,{pad:3,opt:[-1,0,0]});
  bloom(O,D*1.23,548);
  cone('dominion',O,dir(a),L,2470,{col:cy,opt:[Math.min(31,Math.max(7,L/D*1.58)),0,0],
    gain:(p,t)=>1-ease(t,1.77,2.44)});
  for(const h of hits){
    const d=start+c01(V.dist(O,h)/L)*rise;
    if(h.fail&&h.to){chips(h,h.r*2.7,d);pushTrail(h,h.to,h.r,d+80);}
    else shell(h,d);
  }
  return start;
}
export function summon(B,pts){
  crown(B,1910);
  pts.forEach((T,i)=>{
    const sign=i%2?1:-1,D=DPI,s=V.pol(B,R(B)*.83,-Math.PI/2+.56*sign);
    const ctrl=V.add(V.lerp(s,T,.5),{x:D*.6*sign,y:-Math.min(D*2.2,V.dist(s,T)*.46)});
    const pos=p=>bez(s,ctrl,T,inOut(p));
    let flight=0;
    film('pearl',s,D*.42,970,0,{col:cy2,gain:p=>{flight=p;return env(p,.16,.09)},follow:()=>pos(flight)});
    for(let n=1;n<5;n++)film('pearl',s,D*(.25-.039*n),970,n*28,{col:cy,gain:p=>env(p,.15,.19)*.66,follow:()=>pos(Math.max(0,flight-n*.037))});
    const size=Math.max(D*1.32,R(T)*1.92);
    film('aperture',T,size*.79,2190,740,{opt:[sign,0,0],pad:3});
    film('materialize',T,size,2250,832,{z:1000155,col:cy2});
    bloom(T,size*1.33,2180,cy2);
    pulse(T,size*1.85,2240);chips(T,size*1.75,2240,cy2);
  });
  return 2250;
}
export function chargeIntro(B,T){
  crown(B,2090);
  const S={x:B.x,y:B.y-B.r*.53};
  film('witness',S,R(B)*.94,1420,0,{col:cy2});
  beam(S,T,DPI*.77,1530,255,cy2,2);
  film('survey',T,R(T)*3.16,1570,648,{col:cy2});
  pulse(T,R(T)*2.86,679);
}
export function strike(T,erased,follow){
  const r=Math.max(DPI*3.79,T.r*4.86),inner=Math.max(DPI*1.34,T.r*1.93);
  const N=8,collapse=ERASE.peak;
  const fade=(p,t)=>ease(t,0,1.28)*(1-ease(t,5.21,5.4));
  pullScene(T,r,ERASE.total,gravity,follow);
  film('galaxy',T,r,ERASE.total,0,{follow,gain:fade,z:1000120});
  film('unravel',T,r*.96,ERASE.total,0,{follow,col:cy,alpha:.84,gain:fade,z:1000121});
  // Eight silver jaws form a single diaphragm. They never represent saves.
  figures('quill',N,collapse,0,1000125,(i,p,ms)=>{
    const born=ease(ms,260+66*i,1570+66*i),squeeze=ease(ms,4300,collapse);
    const a=TAU*i/N-.64+1.12*p+.48*p*p+1.42*squeeze;
    const dist=r*(.89-.29*ease(ms,1000,4640))*(1-squeeze);
    const width=r*.64*born*(1-squeeze*squeeze);
    return [V.pol(follow?.()||T,dist,a),width,a+Math.PI*.56+.37*born-.81*squeeze];
  });
  film('throat',T,inner,ERASE.total,0,{follow,pad:3.46,col:cy2,z:1000142,opt:[+!!erased,0,0],gain:()=>1});
  film('residue',T,r*.91,2240,collapse,{follow,col:cy2,gain:envelope,z:1000133});
  film('shatter',T,r*.78,1610,collapse,{follow,col:cy2,opt:[1,1,0],alpha:.69,gain:envelope,z:1000145});
  if(erased)film('crack',T,r*.79,1570,collapse+23,{follow,col:cy2,z:1000134,alpha:.67,gain:p=>env(p,.14,.67)});
  if(!erased)film('scales',T,R(T)*1.58,1490,collapse+170,{follow,col:'#ffcf73',z:1000150});
  return collapse;
}
export function sphere(B,T,fail){
  const a=V.ang(B,T),base=V.pol(B,R(B)*.66,a);
  const goal=fail?V.pol(T,T.r*.78,a+Math.PI):V.pol(T,T.r+DPI*.82,a+Math.PI/2);
  crown(B,1420);
  rail('tendon',base,goal,DPI,fail?1190:1500,0,
    {margin:DPI*1.25,vec:l=>[l,0,fail?1:-1],gain:p=>env(p,.04,.16)});
  bloom(goal,DPI*.64,641,cy2);
  if(fail)film('cocoon',T,R(T)*1.54,515,612,{col:cy2});
  else chips(goal,DPI*.86,646);
}
export function shift(T,to,fail){
  film('passage',T,R(T)*2.03,fail?772:840,0,{opt:[0,1,0],col:cy2});
  if(!fail){chips(T,R(T)*2.88,376);shell(T,407);return null;}
  beam(T,to,R(T)*1.04,970,276,cy2,3);
  bloom(T,T.r*1.7,491);
  film('passage',to,R(T)*2.03,985,412,{opt:[1,-1,0],col:cy});
  bloom(to,R(T)*1.88,669);pulse(to,T.r*2.17,717);
  return 620;
}
export function appro(B,T,fail){
  const S=V.pol(B,B.r*.52,-Math.PI/2);
  crown(B,1540);
  const point=fail?{x:T.x,y:T.y-R(T)*1.62}:V.pol(T,R(T)*1.23,V.ang(T,S));
  beam(S,point,DPI*.79,1300,0,cy2,2);
  film('witness',S,R(B)*.96,1100,0,{col:cy2});
  if(fail){
    film('witness',point,DPI*.76,1049,364,{col:cy2});
    film('cocoon',T,R(T)*1.85,995,447,{col:cy2});
  }else{shell(T,432);chips(point,DPI,447);}
}
export function redirect(A,B,C,fail){
  const S=V.lerp(A,B,.5),target=fail&&C?C:B,D=DPI;
  const col=fail?cy2:'#ffb23e';
  beam(A,S,D*.58,931,0,sun,2);
  film('pearl',S,D*.51,828,388,{col:sun});
  film('scales',S,D*.94,1090,309,{col:cy});
  rail('current',S,target,D*.71,950,1140,{col,vec:l=>[l,2,0],gain:envelope});
  if(!fail){chips(S,D*1.74,1100);film('crack',S,D,623,1100,{col:cy2});}
  else pulse(S,D*1.42,1080);
  bloom(target,D*1.1,1550,col);chips(target,D*1.44,1620,col);
}

export const protocolId=col=>({'#BFEFFF':0,'#B56BFF':1,'#FFD23F':2,'#2FB8C4':3})[col.toUpperCase()]??0;
export function protoOn(K,col,B){
  const r=R(K),type=protocolId(col);
  if(B){beam(B,K,DPI*.99,1110,26,col,2);bloom(B,R(B)*.69,110,col);}
  film('breakup',K,r*3.35,1250,66,{col,alpha:.81});
  film('cipher',K,r*2.35,2180,110,{col,opt:[type,0,0],z:1000140});
  pulse(K,r*4.86,426,col,1360);pulse(K,r*3.59,682,col,1093);
  chips(K,r*3.1,428,col);
}
export function protoOff(K,col){
  const r=R(K);
  film('cipher',K,r*2.21,810,0,{opt:[protocolId(col),0,0],col,gain:p=>1-ease(p,.18,.79)});
  film('passage',K,r*1.73,821,0,{col,opt:[0,-1,0]});
  bloom(K,r*1.46,557,col,.54);
}
export function shuffle(moves,col='#B56BFF'){
  for(const {a,b} of moves){
    const r=R(a);
    film('passage',a,r*2.02,856,0,{col,opt:[0,1,0]});
    beam(a,b,r*1.42,1060,248,col,3);
    pulse(b,r*2.4,642,col);
    film('cipher',b,r*1.72,1140,596,{col,opt:[1,0,0]});
    chips(b,r*2.4,620,col,14);
  }
  return 650;
}
function clock(K,ms,col,broken){
  if(!K)return;
  const r=Math.max(R(K)*2.8,DPI*1.76);
  film('chronos',K,r,ms,0,{opt:[broken?2:0,0,0],col,z:1000120});
  figures('escapement',1,ms,0,1000121,(_,p)=>[K,2.14*r*grow(p,.14,.76),-.51-ease(p,0,.91)*3.66]);
  pulse(K,r*1.57,85,col);
}
export function loopRewind(K,moves,col='#FFD23F'){
  clock(K,1870,col,false);
  for(const m of moves){
    beam(m.a,m.b,m.r*1.42,1410,150,col,3);
    film('chronos',m.b,m.r*1.36,1310,250,{col,opt:[1,0,0]});
    bloom(m.b,m.r*1.54,1076,col);pulse(m.b,2*m.r,1100,col);
  }
  return 200;
}
export function loopShatter(K,ghosts,col='#FFD23F'){
  if(K){
    clock(K,650,col,true);
    const r=Math.max(R(K)*2.7,DPI*1.75);
    film('crack',K,r,938,56,{col});
    film('breakup',K,r*1.42,709,55,{col});
    chips(K,r*1.55,368,col,31);bloom(K,r,358,col);
  }
  for(const g of ghosts||[]){chips(g,g.r*1.9,360,col,12);bloom(g,g.r,379,col,.68);}
}
export function silenceWave(K,dark='#1A535C',glow='#2FB8C4'){
  // Keep the arena-size leading front simple and terminate fragment work outside it.
  film('hush',K,DPI*16,2770,0,{pad:2.1,col:glow,layer:'DRAWING',gain:envelope});
  film('cipher',K,R(K)*2.5,1790,0,{col:glow,opt:[3,0,0]});
  pulse(K,DPI*3.5,226,glow);
}
export function recal(B,col){
  const r=R(B);
  film('cipher',B,2*r,1610,0,{opt:[1,0,0],col});
  film('scales',B,1.52*r,1510,345,{col});
  bloom(B,r*1.34,742,col,.6);
  chips(B,2.3*r,797,col);
}
export function lens(H,B,fail,L=DPI*6){
  const {u,reaches}=lensGeometry(H,B,L),r=R(H);
  figures('ruby',1,1960,0,1000122,(_,p)=>[H,r*2.24*grow(p,.19,.75),p*.86]);
  film('breakup',H,r*2.61,1460,25,{col:fire,alpha:.72,z:1000123});
  cone('stainedGlass',H,u,L,2210,{col:fire,gain:p=>env(p,.13,.26)});
  if(!reaches)return false;
  if(fail){
    film('breakup',B,R(B)*2.14,1360,697,{col:fire});
    film('crack',B,R(B)*1.22,1890,893,{col:sun});
    bloom(B,R(B)*1.67,877,fire);chips(B,R(B)*2.24,900,sun);
    pulse(B,R(B)*2.56,917,fire);
  }else{
    shell(B,737);chips(B,R(B)*2.09,1153,cy);bloom(B,R(B),1117,sun,.61);
  }
  return true;
}
export function veinPulse(B,K,d=0,col=cy2){
  const S=V.pol(B,B.r*.8,V.ang(B,K)),E=V.pol(K,K.r*.8,V.ang(K,B));
  beam(S,E,DPI*.72,1040,d,col);
  film('pearl',K,R(K)*1.13,630,d+379,{col});
  return 600;
}
export function keyHit(B,K,barrier){
  if(barrier){
    if(B)veinPulse(B,K);
    shell(K,B?403:0);pulse(K,R(K)*1.83,B?480:40);chips(K,R(K)*2.1,B?515:63);
  }else{
    film('crack',K,R(K)*1.7,1210,0,{col:cy2});
    bloom(K,R(K)*1.45,0,'#fff5b4');chips(K,R(K)*2.18,65,'#ffd9a1');
  }
}
export function veinFlare(B,keys){
  film('scales',B,R(B)*1.41,1260,0,{col:cy2});
  keys.forEach((K,i)=>{veinPulse(B,K,100+80*i);pulse(K,R(K)*2.37,609+i*80);});
}
export function keyBreak(B,K,col=cy){
  const r=R(K),tx=1500;
  film('cipher',K,r*1.98,1510,0,{col,opt:[protocolId(col),0,0]});
  film('crack',K,r*1.63,1760,99,{col});
  film('breakup',K,r*4.7,1390,357,{col,gain:p=>env(p,.26,.17)});
  bloom(K,r*3.15,tx,col,1);pulse(K,r*5.7,tx,col,1280);
  chips(K,r*4.97,tx,col,34);
  film('shatter',K,r*3.95,1420,tx,{col,opt:[1,-1,0],gain:envelope});
  if(B){
    beam(K,B,DPI*1.13,1040,tx+23,col,2);
    film('crack',B,R(B)*1.3,1240,tx+357,{col:cy2});
    pulse(B,R(B)*1.72,tx+362);bloom(B,R(B),tx+364,cy2,.59);
  }
  return tx;
}
export function coreBurst(K){
  const r=R(K),h=Math.min(5.41*r,DPI*7.5);
  const c={x:K.x,y:K.y-.45*h};
  film('column',c,r*.98,3240,562,{w:r*3.24,h:h*1.4,opt:[h/(r*.98),0,0],col:cy2});
  figures('heart',1,3550,0,1000111,(_,p)=>[K,3.39*r*grow(p,.26,.67),.13*Math.sin(p*7)]);
  film('heartLight',K,r*1.96,3930,0,{col:cy2,z:1000114});
  film('breakup',K,r*3.36,1660,411,{col:cy2,alpha:.61});
  pulse(K,3.35*r,742,cy,1340);pulse(K,2.97*r,1380,cy2,1260);
  chips(K,2.5*r,803);
}
