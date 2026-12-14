// 1.26 · Солнечное затмение. Один проход на слой. Размер в пикселях сцены.
import { common, grade } from './materials.js';
const lib=common.replace('DETAIL','.025')+`
float fade(float a,float b,float x){return 1.-smoothstep(a,b,x);}
float beam(float d,float w){float v=d/w;return 1./(1.+v*v);}
float4 burn(float4 base,float3 radiance){
 float3 v=min(float3(1.),base.rgb+max(radiance,float3(0.)));
 return float4(v,max(base.a,max(v.r,max(v.g,v.b))));
}
float2 rot(float2 p,float a){return float2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
`;
// Apparent disc behind a gravitationally bent ring. The rear arc is occluded
// by the umbra, the front crosses it. Angular fields sample continuous coordinates.
const gate=lib+`
half4 main(float2 coord){
 float t=age,open=smoothstep(.02,1.58,t)*fade(3.88,5.63,t);
 if(open<.002)return half4(0);
 float2 xy=(coord/size-.5)*float2(2.,1.);
 float2 q=rot(xy,.074);
 float border=fade(.73,.987,abs(xy.x))*fade(.32,.49,abs(xy.y));
 float2 v=q/float2(.33+.67*sqrt(open),.06+.94*open);
 float r=length(v),a=atan(v.y,v.x+.00001);
 float2 dir=v/max(r,.0001);
 float d=r-.196;
 float2 flow=rot(dir,t*.21)*(3.+6.*d);
 float n=mist(flow+seed);float w=mist(flow*3.2+float2(t*.28,n*2.7));
 float corona=exp(-max(0.,d)*13.)*(.25+.96*w*w+.7*n*n);
 float cusp=beam(d-.018*(w-.47),.006);
 float hot=beam(d-.004,.0024)+.48*beam(d-.019,.003);
 float rim=smoothstep(-.012,.003,d);
 float stars=grains(q*float2(119.,78.)-dir*t*.23,seed,.123);
 float4 c=coat(float3(.018,.012,.05),fade(.24,.81,r)*.8);
 c=burn(c,float3(.64,.74,1.)*stars*fade(.33,.8,r));
 float3 sun=float3(1.,.30,.04)*corona+float3(1.,.74,.34)*cusp+float3(1.,.96,.79)*hot;
 c=burn(c,sun*rim);
 // Bands of infalling matter. Distinct orbital velocities for adjacent filaments.
 float dx=abs(v.x);
 float warp=.041*sin(3.6*v.x+t*.46)*fade(.3,.9,dx);
 float bend=.146*exp(-v.x*v.x*12.);
 float front=v.y-warp-bend*.42;
 float back=v.y-warp+bend*1.72;
 float g=min(abs(front),abs(back));
 float farSide=step(abs(back),abs(front));
 float y=mix(front,back,farSide);
 float2 uv=float2(v.x*5.-(1.-2.*farSide)*t*1.3,y*23.);
 float cloud=mist(uv+seed);
 float fil=mist(float2(uv.x*1.72,uv.y*4.+cloud*2.4));
 float edge=y+.032*(cloud-.5);
 float reach=fade(.43,.88,dx);
 float streak=beam(edge,.009)+.37*beam(edge+.025,.003)+.31*beam(edge-.037,.004);
 float gas=beam(edge,.052)*(.18+.82*cloud);
 float intensity=sat(.17+.49*fil+.53*cloud+.3*streak-.22*dx);
 float4 arc=coat(heat(intensity),reach*(gas+streak)*(.58+.84*fil));
 arc=burn(arc,reach*(float3(.97,.37,.11)*gas*.57+float3(.72,.76,1.)*streak*.32));
 arc*=reach;
 c=over(arc*farSide,c);
 c=over(coat(float3(.011,.006,.029),fade(-.012,.0005,d)),c);
 c=burn(c,float3(.88,.52,.33)*beam(d+.002,.003));
 c=over(arc*(1.-farSide),c);
 float glint=length(v-float2(.185,-.062));
 c=burn(c,float3(1.,.84,.49)*beam(glint,.023)*(.7+.4*cos(t*4.)));
 return half4(c*(open*border));
}`;

const comet=lib+`
uniform float2 head;uniform float2 old;uniform float2 mid;uniform float unit;
uniform float strength;uniform float wake;uniform float body;uniform float2 axis;
half4 main(float2 coord){
 float2 p=(coord-head)/unit,tail=(old-head)/unit,m=(mid-head)/unit;
 float d2=max(.001,dot(tail,tail)),s=clamp(dot(m,tail)/d2,.08,.92);
 float2 bend=(m-s*tail)/max(.16,4.*s*(1.-s));
 float u=sat(dot(p,tail)/d2);
 float2 path=u*tail+4.*u*(1.-u)*bend;
 float2 side=float2(-axis.y,axis.x);
 float x=dot(p-path,side),dist=length(p-path),r=length(p);
 if(min(dist,r)>3.55)return half4(0);
 float t=age;
 float2 uv=float2(x*1.18,dot(p,axis)*.39+t*3.2)+seed;
 float n=mist(uv);
 float b=mist(uv*2.42+float2(2.4*n,t*1.8));
 float tongue=dist/(1.-.52*u)+1.32*(n-.52)+.66*(b-.5)+.47*u;
 float tip=dot(p,axis);
 float sparksAlong=grains(float2(x*6.,tip*.82+t*4.)+seed,seed,.12);
 float fadeTail=wake*fade(.28,1.,u)*fade(2.68,3.54,dist);
 // Open the tail at contact so it never paints an opaque strip across the blast.
 fadeTail*=mix(smoothstep(1.37,3.25,r)*.54,1.,body);
 float4 c=coat(mix(float3(.075,.035,.057),float3(.44,.24,.18),n),fade(.27,2.,tongue)*fadeTail*.88);
 float fire=sat(1.02-.31*tongue-.66*u+.58*(b-.45));
 c=over(coat(heat(fire),fade(.53,1.27,tongue)*fadeTail*strength),c);
 float streak=abs(x)-(.94+.33*u+.15*sin(u*8.+seed+t*4.)+.24*(b-.5));
 float thread=beam(streak,.057)*fade(.68,1.85,dist);
 float sparks=sparksAlong+.62*grains(uv*float2(4.,2.25)+float2(.2*t,-1.2*t),seed,.14);
 c=burn(c,fadeTail*(float3(1.,.64,.21)*thread*strength+float3(1.,.78,.41)*sparks*fade(.04,.72,tip)));
 if(r<3.42){
  float bow=dot(p,axis)/max(.001,r);
  float rim=r-1.026-.12*(n-.5);
  float bowWave=beam(rim-.08,.075)*(.42+.51*bow);
  float jets=beam(rim-.18-.27*b,.035)*smoothstep(.0,.85,bow);
  float corona=beam(rim,.36)*(.52+.48*b);
  // A shader core stays visible even if the optional shared PNG is still loading.
  c=over(coat(heat(.36+.51*b),fade(.76,1.04,r)*body),c);
  c=burn(c,body*fade(2.46,3.41,r)*(float3(1.,.27,.03)*corona+float3(1.,.82,.48)*(bowWave+.67*jets)));
 }
 float2 margin=min(coord,size-coord)/unit;
 return half4(c*smoothstep(.035,.46,min(margin.x,margin.y)));
}`;

// Stratified sectors represent independent ballistic fragments. The expanding
// ground shock is measured in rules units, the debris and plumes in screen units.
const impact=lib+`
uniform float2 origin;uniform float unit;uniform float radius;uniform float form;
float3 jets(float2 pos,float t,float key){
 float2 q=pos+float2(.0,1.49*t-1.11*t*t);
 q.y*=1.33;
 float a=atan(q.y,q.x+.00001),r=length(q);
 float cell=floor((a+3.141593)*7.63944);
 float rnd=hash21(float2(cell,key));
 float phi=(cell+.18+.63*rnd)*.13089969-3.141593;
 float d=r-t*(1.14+2.86*hash21(float2(key,cell)))/(1.+t*.88);
 float w=(.008+.015*rnd);
 float ray=beam((phi-a)*r,w)*beam(d+.065,.062+.075*rnd);
 float head=beam(length(float2((phi-a)*r,d)),w);
 return (float3(1.,.34,.04)*ray+float3(1.,.91,.54)*head)*fade(.23,1.53,t);
}
half4 main(float2 coord){
 float2 p=(coord-origin)/unit;
 float t=age,r=length(p),wave=length(coord-origin)/radius;
 float2 bed=p*float2(1.,1.43);
 float ground=length(bed);
 float a=atan(bed.y,bed.x+.00001);
 if(t<0.){
  float k=smoothstep(-2.2,-.01,t);
  float shade=exp(-ground*ground*3.);
  float d=ground-.24-.69*(1.-k);
  float arcs=beam(d,.018)*smoothstep(-.1,.3,cos(3.*a+3.*t));
  return half4(burn(coat(float3(.041,.018,.032),shade*.74),float3(1.,.42,.09)*(.65*arcs+.19*beam(d,.135)))*k*fade(1.,1.31,r));
 }
 float4 c=float4(0.);
 float end=fade(3.13,5.03,t);
 if(t<1.6){
  float d=wave-(1.-exp(-3.9*t));
  float gust=beam(d+.051,.052)*.32;
  c=coat(float3(1.,.68,.37),(gust+beam(d,.009)*.78)*fade(.34,1.57,t)*fade(1.,1.12,wave));
 }
 if(r>2.54)return half4(c);
 float4 shockOnly=c;
 float2 drift=p+float2(-.076*t,.11+.234*t);
 float grow=.18+.86*(1.-exp(-t*4.7));
 float2 q=drift/grow;
 float shell=length(q*float2(.95,.90));
 float2 uv=q*2.9+float2(seed,t*.62);
 float n=mist(uv);
 float f=mist(uv*2.53+float2(2.5*n,t*.85+n));
 // Basalt basin and branching pools of yellow melt.
 if(ground<1.38){
  float2 b=bed*3.4+seed;
  float stone=mist(b);
  float edge=ground+.29*(stone-.53);
  float vein=fissure(b+stone*.59);
  float k=beam(vein,.037+.03*stone)*fade(.0,4.7,t);
  float hot=beam(edge-.81,.044)*fade(.03,3.4,t);
  float3 rock=mix(float3(.042,.023,.049),float3(.34,.14,.08),stone);
  c=over(coat(rock,fade(.63,1.07,edge)*end*.9),c);
  c=burn(c,(float3(1.,.36,.018)*hot+heat(.57+.39*k)*k)*fade(.76,1.13,edge));
 }
 if(t<2.6){
  float dust=ground-.22-1.66*(1.-exp(-2.97*t))+(n-.5)*.49;
  float skirt=beam(dust,.036+.18*t)*fade(.43,2.52,t)*fade(1.93,2.4,ground);
  c=over(coat(mix(float3(.28,.11,.08),float3(.96,.61,.35),f),skirt*.73),c);
 }
 if(shell<1.64){
   float h=1.-shell+.44*(n-.48)+.32*(f-.5)+.095*cos(7.*atan(q.y,q.x+.00001)+seed+3.*n);
   float z=sqrt(sat(h));
   float roll=mist(uv*1.84+float2(f*2.1-z,t*.86+2.4*z));
   float soot=sat(.35+.35*z+.17*q.y+.64*(roll-.5)+.35*(n-.55));
   float temp=1.056-.54*t-.26*shell+.17*q.y+.87*(roll-.45)+.78*(f-.47);
   float3 ash=mix(float3(.035,.028,.052),float3(.67,.54,.48),soot);
   float3 cloud=mix(ash,heat(temp),smoothstep(.05,.46,temp));
   cloud+=float3(.62,.15,.016)*beam(h,.065)*fade(.36,1.95,t);
   float alpha=smoothstep(-.13,.14,h)*smoothstep(.0,.09,t)*fade(1.32,4.48,t);
   c=over(coat(cloud,alpha*(.97-.23*smoothstep(.5,2.2,t))),c);
 }
 if(t<1.53)c=burn(c,jets(p,t,seed+form));
 float flash=exp(-t*7.)*(2.*exp(-r*r/(.054+1.6*t))+beam(p.y,.018)*beam(p.x,.92));
 float loft=grains(p*float2(13.,14.)+float2(n-t*.55,t*2.86),seed,.119)*fade(.54,1.61,length(drift));
 c=burn(c,float3(1.,.88,.59)*flash+float3(1.,.53,.14)*loft*end);
 float2 margin=min(coord,size-coord)/unit;
 c=mix(shockOnly,c,fade(2.22,2.52,r));
 return half4(c*smoothstep(.04,.39,min(margin.x,margin.y)));
}`;
export const eclipse={grade,gate,comet,impact};
