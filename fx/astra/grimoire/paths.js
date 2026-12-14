// Long shapes use the local tangent/normal frame. No full-screen pass.
export const paths={
 imprint:`
 if(r>1.19)return float4(0.);
 float h=.21+.71*(1.-pow(1.-p,3.));
 float4 col=beamV(dye,r-h,.016,.79);
 col+=glow(lit,ticksV(r,a+p*1.57,h,24.,.15));
 float2 x=foldV(q,4.,p*1.57);
 col+=glow(lit,starV((x-float2(h,0.))/.54));
 return lumen(col)*(1.-smoothstep(.94,1.17,r));`,
 rewind:`
 // At the instant of the position restore, fully cover the visible viewport.
 float shutter=smoothstep(1.24,1.49,t)*(1.-smoothstep(1.78,2.38,t));
 float4 cover=coat(float3(.82,.93,1.),shutter);
 if(shutter>=.9999)return cover;
 float release=max(0.,t-1.76);
 float radius=.73+.21*smoothstep(0.,1.4,t)+.34*release;
 float4 h=glow(dye,ridge(r-2.95*release,.095)*exp(-release*1.8)*smoothstep(.0,.13,release));
 if(r>1.65)return atop(cover,lumen(h));
 float spin=-t*t*1.96;
 float3 brass=float3(1.,.75,.39);
 float alpha=1.-smoothstep(1.76,2.56,t);
 float4 disk=coat(ink,(1.-smoothstep(radius-.02,radius,r))*.35);
 disk=atop(brassV(r,a,radius,.022),disk);
 disk+=glow(brass,ticksV(r,a-.15*spin,radius-.043,60.,.086));
 disk+=glow(lit,ticksV(r,a-.15*spin,radius-.036,12.,.184));
 disk+=beamV(dye,r-radius+.25,.01,.84);
 float2 hour=turn(q,-spin),minute=turn(q,-spin*3.1);
 disk+=beamV(brass,segV(hour,float2(0.,.03),float2(0.,-.43)),.023,1.);
 disk+=beamV(lit,segV(minute,float2(0.,.09),float2(0.,-.71)),.011,1.);
 float2 x=foldV(q,4.,-.15*spin);
 disk+=glow(lit,starV((x-float2(radius,0.))/.52)*.91);
 disk+=glow(dye,starV(q/(.5+t*.34))*.73+ridge(r-radius,.16)*.36);
 return atop(cover,lumen(h+disk*alpha*(1.-smoothstep(1.29,1.63,r))));`,

 silverTrail:`
 float s=.5*knobs.x-dot(q,axis),h=dot(q,float2(-axis.y,axis.x)),u=s/knobs.x;
 if(u<-.11||u>1.08||abs(h)>2.24)return float4(0);
 float gate=1.-smoothstep(.0,.17,max(0.,t-knobs.y));
 float streak=abs(h)-.54*sin(3.14159*u);
 float4 col=glow(dye,gate*ridge(streak,.14)*smoothstep(.0,.17,u)*(1.-smoothstep(.71,1.,u)));
 col+=glow(lit,gate*starV(float2(s,h)/3.3));
 float tail=step(.78,u)*step(u,1.)*step(abs(h+.17*sin(u*15.)*sign(h)),.89);
 col=atop(coat(mix(float3(.82,.14,.12),lit,step(.0,h)),tail),col);
 col=atop(coat(mix(ink,dye,.46+.26*sign(h)),(1.-smoothstep(.12,.22,abs(h)))*step(.06,u)*step(u,1.)),col);
 float bevel=1.-smoothstep(.0,.092,abs(h)-.84*u/.19);
 col=atop(coat(mix(dye,lit,step(.0,h)),bevel*step(.0,u)*step(u,.155+.045*abs(h))),col);
 return lumen(col);`,
 cartouche:`
 float s=abs(q.x)-knobs.x;
 float u=length(float2(max(0.,s),q.y));
 float4 h=coat(ink,(1.-smoothstep(.19,.62,u))*.84);
 float d=abs(q.y)-.49+.15*max(s,0.);
 h+=beamV(dye,d,.014,.85*(1.-smoothstep(.08,.38,s)));
 h+=glow(lit,starV(float2(s-.38,q.y)/.64)*.91);
 h+=glow(dye,salt(q*3.1+float2(-t*1.72,seed),.18)*ridge(u-.49,.24));
 return lumen(h);`,
 pendulum:`
 float kick=axis.y*.15*sin(73.*t)*smoothstep(knobs.z-.035,knobs.z,p);
 float theta=sin(t*axis.x)*knobs.y*(1.-smoothstep(knobs.z,knobs.z+.18,p))+kick;
 float2 u=turn(q+float2(0.,knobs.x*.60),-theta);
 float2 x=u-float2(0.,knobs.x);

 float links=length(float2(u.x,fract(u.y*4.)*.25-.125))-.094;
 float gold=ridge(links,.038)*smoothstep(-.16,0.,u.y)*(1.-smoothstep(-1.49,-1.34,x.y));
 float pulse=exp(-abs(p-knobs.z)*10.);
 float4 chain=glow(float3(1.,.75,.28),gold);
 float4 h=clockV(x,t,pulse);
 h+=glow(float3(.29,1.,.88),ridge(length(x)-.99,.25)*(.28+.34*pulse));
 h+=glow(float3(.64,.19,1.),ridge(length(x)-.96-.40*fract(t*1.65),.058)*.55*(1.-fract(t*1.65)));
 return lumen(atop(h,chain));`,
 filaments:`
 float s=dot(q,axis)+knobs.x*.5,y=dot(q,float2(-axis.y,axis.x));
 float u=s/max(.01,knobs.x),cut=smoothstep(1.-abs(knobs.z),1.,p);
 if(u<-.11||u>1.18||abs(y)>1.49)return float4(0);
 float4 col=float4(0.);
 float l=sat(u);
 for(int i=0;i<5;i++){
  float k=float(i);
  float tip=1.-pow(1.-sat(p/knobs.y-.043*k),1.6);
  float start=knobs.z>0.?cut:0.;
  if(knobs.z<0.)tip*=1.-cut;
  float amp=.27+.56*sin(l*3.141593)+.17*cut;
  float bend=.5*(k-2.)*cos(l*5.1+t*2.)+.36*sin(12.*l+k*2.9-t*3.);
  float d=y-bend*amp;
  float gate=smoothstep(start-.055,start+.027,u)*(1.-smoothstep(tip-.033,tip+.048,u));
  float core=.36+.64*sq(sin(k*1.7+l*12.-t*4.3));
  col=atop(coat(ink,ridge(d,.109)*gate),col);
  col+=beamV(dye,d,.025,core*gate)+glow(lit,starV(float2(s-tip*knobs.x,d))*gate*.85);
 }
 return lumen(col);`,
 comet:`
 q-=axis*(.5*knobs.x);r=length(q);
 float s=-dot(q,axis),y=dot(q,float2(-axis.y,axis.x)),u=s/max(knobs.x,1.);
 if(s< -1.95||u>1.||abs(y)>2.5)return float4(0);
 float f=grain(float2(s*.43-t*2.,y*.66),t);
 float n=noiseF(float2(s*2.3-t*13.,y*3.9)+f*1.6);
 float edge=abs(y+.17*sin(12.*u-t*6.)+.37*(n-.5));
 float taper=(1.-smoothstep(.42,1.,u))*smoothstep(-1.2,.35,s);
 float w=.39+.66*f+.56*u;
 float h=sat((.85+f*.42+n*.34-edge/w)*taper);
 float4 col=coat(mix(ink,dye,h),h);
 col+=glow(lit,smoothstep(.57,1.02,h)*(.66+.26*f));
 float strand=abs(y-.76*sin(u*13.-t*7.));
 col+=beamV(dye,strand,.082,taper*knobs.y);
 col+=glow(lit,salt(float2(s*1.62-t*8.,y*4.4),.26)*taper*ridge(y,1.34));
 col+=glow(lit,starV(q/3.6)*knobs.z)+glow(dye,exp(-r*r*.74)*.82);
 return lumen(col);`,
 cone:`
 float s=dot(q,axis)+.5,y=dot(q,float2(-axis.y,axis.x)),z=length(float2(s,y));
 float front=.08+.92*(1.-pow(1.-sat(p/.37),3.));
 if(s<0.||z>front+.08||abs(y)>s*knobs.x+.09)return float4(0);
 float j=y/max(.044,s*knobs.x);
 float f=grain(float2(s*2.5-t*1.48,j*.64),t);
 float n=cloud(float2(s*7.-t*6.8+seed,j*2.3)+f*1.5);
 float h=cloud(float2(s*14.-t*9.,j*6.)+n*3.);
 float vol=sat(.09+.33*f+.69*n+.34*h-.38*abs(j));
 float reach=1.-smoothstep(front-.12,front+.061,z+.18*(n-.5));
 float mask=reach*(1.-smoothstep(.71,1.11,abs(j)+.32*(h-.43)))*smoothstep(.0,.064,s);
 float3 col=mix(ink,dye,smoothstep(.13,.71,vol));
 col=mix(col,lit,smoothstep(.57,.98,vol));
 float ribbon=ridge(abs(j)-.51-.23*sin(12.*s-t*5.)-.19*n,.046);
 float4 v=coat(col,.66+.31*h);
 v+=glow(lit,salt(float2(s*12.-t*8.,j*7.),.22)+ribbon*.51);
 v+=glow(dye,.39*ridge(z-front+.086,.05));
 return lumen(v)*mask;`,
 umbraField:`
 float d=r/max(.03,p);
 if(d>1.155)return float4(0);
 float2 x=turn(q/max(.03,p),-.27*t+.82*d);
 float n=cloud(x*4.3+seed+t*.16);
 float f=cloud(x*7.2+n*2.4);
 float edge=d-1.+.139*(f-.51);
 float wisps=sin(7.*a+8.*d-t+f*3.);
 float4 col=coat(mix(float3(.008,.003,.026),float3(.12,.068,.19),f*sat(.28+.42*wisps+.39*d)),1.-smoothstep(-.01,.058,edge));
 col+=glow(float3(.48,.21,.9),ridge(edge,.046)*(.47+.44*n));
 col+=glow(lit,ridge(d-.995,.005)*.75+salt(x*9.+float2(seed,t*.21),.12)*.35);
 // The edge keeps its contrast while the interior lets the map show through.
 float veil=mix(.605,.99,smoothstep(.82,.98,d));
 return lumen(col)*veil*(1.-smoothstep(1.067,1.15,d));`,
 stillness:`
 float d=r/max(.03,p);
 if(d>1.13)return float4(0);
 float w=.5+.5*cos(t*1.45-12.*d);
 float ripple=abs(fract(d*2.74+t*.26)-.5);
 float4 col=coat(ink,(.48+.18*w)*(1.-smoothstep(.96,1.,d)));
 col+=beamV(lit,d-.99,.007,.94)+beamV(lit,d-.947,.003,.48);
 col+=glow(lit,ticksV(d,a+.09*t,.945,84.,.041)+ridge(ripple,.022)*.49);
 col+=glow(lit,salt(q*9.+float2(.37*t,seed),.16)*w);
 return lumen(col)*(1.-smoothstep(1.,1.12,d));`
};
// Graded highlights for the original sculpted effects that already have a
// specialised silhouette, e.g. the multi-element spear and the three-stage volley.
const inlay={
 eldritchCharge:`float2 h=foldV(q,3.,t*4.2);return glow(dye,ridge(h.y,.06)*ridge(r-.5,.30)*.9)+beamV(dye,r-1.+p*.71,.018,.96);`,
 eldritchImpact:`float2 h=foldV(q,11.,.12*t);float k=1.-pow(1.-p,3.);
 float d=r-.21-.81*k+.12*channel(a*6.,t);
 return beamV(dye,d,.019,1.-p)+glow(lit,starV((h-float2(.91*k,0.))/.34)*(1.-p));`,
 eldritchBolt:`float s=dot(q,axis)+knobs.x*.5,y=dot(q,float2(-axis.y,axis.x));
 float u=s/max(.001,knobs.x),gate=smoothstep(0.,.04,u)*(1.-smoothstep(min(1.,p/knobs.z)-.04,min(1.,p/knobs.z)+.01,u));
 float d=abs(y)-1.2*sq(sin(3.141593*u))-.24*channel(s*2.,t*10.);
 return beamV(dye,d,.09,gate*(1.-p)) + glow(lit,salt(float2(s-12.*t,y*3.),.26)*gate*ridge(y,1.3));`,
 fivefold:`float s=-dot(q,axis),h=dot(q,float2(-axis.y,axis.x));
 float u=s/max(knobs.y,.001);
 float d=abs(h)-knobs.y*.086*max(.0,min(u*3.1,1.36-u*1.35));
 float stripe=(1.-smoothstep(.0,.16,d))*step(.0,u)*step(u,1.);
 return glow(lit,starV(q/4.7)*.81)+coat(mix(float3(.72,.58,1.),lit,step(.0,h)),stripe);`,
 fault:`
 float s=dot(q,axis)+knobs.x*.5,y=dot(q,float2(-axis.y,axis.x));
 float u=s/max(.001,knobs.x);
 if(u<0.||u>p || abs(y)>1.24)return float4(0.);
 float gate=smoothstep(.0,.075,u)*(1.-smoothstep(p-.055,p,u));
 float thread=fract(.61*t);
 float pulse=ridge(u-thread,.054);
 float dust=salt(float2(s*3.8-t*2.,y*3.),.19)*ridge(y,.47);
 float loop=abs(y)-1.+.102*sin(2.4*s-2.67*t);
 float2 spark=float2((u-thread)*knobs.x,y);
 float4 h=glow(dye,ridge(y,.41)*gate*(.22+.44*pulse));
 h+=glow(lit,gate*(dust*.78+.99*starV(spark/1.26)));
 h+=glow(dye,gate*ridge(loop,.02)*(.13+.44*pulse));
 return h;`,
 pillar:`float2 x=q-float2(0.,knobs.x*.5);
 float z=1.+x.y/knobs.x,m=smoothstep(.01,.14,z)*(1.-smoothstep(min(p/knobs.y,1.)-.04,min(p/knobs.y,1.)+.04,z));
 return glow(lit,starV(x/4.)*smoothstep(knobs.y,knobs.y+.1,p)+salt(float2(q.x*1.8,q.y*2.+t*4.),.19)*m*ridge(q.x,1.));`,
 beam:`float s=dot(q,axis)+knobs.x*.5,y=dot(q,float2(-axis.y,axis.x));
 float u=s/max(.001,knobs.x),gate=smoothstep(0.,.05,u)*(1.-smoothstep(min(p/max(.001,knobs.z),1.)-.04,min(p/max(.001,knobs.z),1.)+.01,u));
 float d=y-sin(16.*u-t*6.)*1.4*sin(u*3.14159);
 return beamV(dye,d,.106,gate*.71)+glow(lit,salt(float2(s*.67-t*6.,y*2.),.19)*gate*ridge(y,1.75));`
};
inlay.benediction=inlay.pillar;
for(const kind of ['bolt','gazeRay','tether'])inlay[kind]=inlay.beam;
export {inlay};

// The lightning variant keeps its branching channel model and gains a luminous fog.
export function breath(school){
 if(school==='electric')return paths.cone.replace('return lumen(v)*mask;', 'return lumen(v)*mask*.41;');
 if(school==='ice')return paths.cone.replace('return lumen(v)*mask;',`
  float2 box=fract(float2(s*5.-3.2*t,y*14.)+.25*h)-.5;
  float facet=abs(box.x)+abs(box.y)*2.1;
  v+=glow(lit,(1.-smoothstep(.2,.37,facet))*smoothstep(.32,.68,f));
  return lumen(v)*mask;`);
 return paths.cone;
}
