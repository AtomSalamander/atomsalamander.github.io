// All distances in scene units. The hand, radius and humerus share a 200 px / model-unit bake.
import {V,seg,lerp} from './engine.js';
export const CONTACT=1850, END=3650;
export function ease(t,a,b){const p=seg(t,a,b);return p*p*(3-2*p);}
export function rig(B,T,D,v,side) {
  const miss=v==='miss', f=V.dist(B,T)<1e-5?{x:1,y:0}:V.norm(V.sub(T,B));
  const n=V.mul(V.perp(f),side),rel=(p,x,y)=>V.add(p,V.add(V.mul(f,x),V.mul(n,y)));
  // A low portal at the boss's flank. Misses pass on the outside of that same flank.
  const S=rel(B,-Math.max(.61*D,.43*B.r),Math.max(1.18*D,1.11*B.r));
  const size=Math.max(1.48*D,1.63*T.r);
  const E=miss?rel(T,.85*D,T.r+1.24*size):{x:T.x,y:T.y};
  const reach=V.dist(S,E),axis=V.ang(S,E),M=Math.min(size,reach*.50);
  // Knuckle plane of grip16 measured from the carpal pivot, in model units.
  const hand=.965*M, total=reach*1.042;
  const upper=(total-hand)*.515, radius=total-upper-hand, distal=radius+hand;
  const elbow=Math.acos(Math.min(1,(upper*upper+reach*reach-distal*distal)/(2*upper*reach)));
  const wrist=-Math.asin(upper*Math.sin(elbow)/distal);
  // At close range the open fingers would otherwise sweep through the victim
  // before making a fist. Aim them above the strike line, then rotate in.
  const clearance=miss?0:1-ease(reach,2.1*D+T.r,3.8*D+T.r);
  function pose(t) {
    const raise=ease(t,550,1455), close=ease(t,691,1445)*(1-.68*ease(t,2220,2650));
    const g=ease(t,185,703)*(1-ease(t,2260,2680));
    const recoil=ease(t,1980,2440);
    // Shoulder starts the blow, forearm follows. A short hold makes the contact
    // survive one skipped OBR update without extending the duration of a turn.
    const u=seg(t,1510,CONTACT-14), strike=u*u*(2.12-1.12*u);
    const armAngle=lerp(lerp(1.99,2.87,raise),elbow,strike)+recoil*.86;
    const foreAngle=lerp(lerp(-.27+.89*clearance,.245+.16*clearance,ease(t,750,1490)),wrist,ease(t,1640,CONTACT))-.27*recoil-(.55-.29*clearance)*Math.sin(Math.PI*strike);
    const a=axis+side*armAngle,b=axis+side*foreAngle;
    const H=V.pol(S,g*upper,a),W=V.pol(H,g*radius,b);
    const k=b+side*(.21*(1-close)+.055*recoil);
    const K=V.pol(W,g*hand,k);
    return {S,H,W,K,a,b,k,g,frame:Math.round(16*close),close};
  }
  const start=pose(1510).K;
  return {S,E,side,miss,M,reach,upper,radius,pose,start,angle:V.ang(start,E)};
}
