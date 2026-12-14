// Coordinates of a broken pane. The optical and luminous passes need exactly
// the same fault lines. Each radial wedge breaks again across one oblique plane.
const pane=`
float u=length(v);
float theta=atan(v.y,v.x+.000001);
float z=(theta+3.14159265)*1.59154943;
float n=sin(3.*theta+.7)*.28+.195*cos(4.*theta-.3);
z+=n;
float bend=fract(z+.5)-.5;
float axisId=mod(floor(z+.5),10.);
float h1=fract(axisId*.618033+.88);
float rag=abs(fract(u*(5.+h1*6.)+h1)-.5)-.25;
float fine=abs(fract(18.*u-2.*h1)-.5)-.25;
float hEdge=clamp(1.-abs(bend)*2.,.0,1.);
z+=(.25*rag+.10*fine)*hEdge*smoothstep(.03,.24,u);
float j=mod(floor(z),10.),f=fract(z);
float key=fract(sin(j*6.14+2.03)*43.18);
float joint=(.23+.40*key)+(.36-.74*fract(key*6.33))*(f-.5)+.055*abs(f-.5);
float seam=u-joint;
float crack=min(f,1.-f)*u*.42;
float facet=key+.21*step(.0,seam);
`;

export const splinter=`uniform float2 size;uniform float3x3 view;uniform shader scene;uniform float3 focus;uniform float3 phase;
half4 main(float2 coord){
 float2 px=(float3(coord,1.)*view).xy;
 float2 v=(coord-focus.xy)/max(1.,focus.z);
 if(dot(v,v)>1.12)return scene.eval(px);
 ${pane}
 float t=phase.y;
 float wave=1.-exp(-t*7.9);
 float fade=(1.-smoothstep(.04,.85,t))*(1.-smoothstep(.59,1.03,u))*smoothstep(.0,.046,t);
 fade*=1.-smoothstep(.18,.56,t)*(1.-smoothstep(.19,.49,u));
 float2 drift=(v+.37*float2(-v.y,v.x))*(facet-.09)*.37+float2(.04,-.05)*(key-.5);
 float2 disp=fade*(drift*smoothstep(u-.16,u+.06,wave)-v*.138*exp(-abs(u-wave)*16.));
 float2 loc=(float3(coord-focus.z*disp,1.)*view).xy;
 half4 col=scene.eval(clamp(loc,float2(.5),max(float2(.5),size-.5)));
 col.rgb*=1.+fade*(facet-.48)*.35;
 return col;
}`;

export const fracture={
 veil:`
 if(r>1.3)return float4(0);
 float n=gas(q*5.-t*1.37);
 float cloud=ridge(r-.48+n*.23,.19);
 float streak=abs(sin(a*17.+n*9.+t*.73));
 float flash=exp(-sq((t-2.59)/.119))+exp(-sq((t-.29)/.112));
 float star=glint(q*.74);
 float fog=(.23+flash*.76)*cloud;
 float outward=ridge(r-.18-abs(t-2.59)*4.,.009)*flash;
 return over(coat(ice,(star+streak*cloud*.4+outward)*flash),coat(dye,fog));`,
 aperture:`
 float2 v=q/max(.013,phase.z);
 float h=length(v);if(h>1.47)return float4(0);
 float l=atan(v.y,v.x+.00001)*opt.x;
 float g=gas(rot(v,1.8*h-.57*t)*4.8);
 float rr=h+.083*(g-.5);
 float edge=ridge(rr-.665,.026);
 float torque=sin(9.*l+38.*h-t*6.+4.*g);
 float m=smoothstep(.32,.68,h)*(1.-smoothstep(.65,1.1,h));
 float4 c=coat(float3(.003,.011,.036),.98*(1.-smoothstep(.64,.75,rr)));
 c=over(coat(dye,(.52+g)*ridge(rr-.66,.14)+.46*m*ridge(torque,.16)),c);
 float bands=ridge(h-.84,.0035)+ridge(h-1.026,.006);
 float id=floor((l-t*.42)*7.63944);
 float gap=fract((l-.42*t)*7.63944);
 float tick=step(gap,.18)*step(.89,h)*step(h,.934+.057*step(.6,fract(id*.37)));
 float symbol=pow(.5+.5*cos(l*6.+t*1.8),6.);
 float rays=(.15+.77*symbol)*bands+tick*.74;
 c=over(coat(ice,rays+edge*(.7+g)),c);
 float k=l-t*.56;float alpha=floor(k*1.90986+.5)*.523599;
 float2 s=rot(float2(v.x,v.y*opt.x),-alpha-t*.56);
 float2 star=s-float2(.994+.061*sin(t*3.+alpha*4.),0.);
 float knot=glint(star*4.)+.7*ridge(length(star)-.035,.006);
 float wire=ridge(s.y-.052*sin(s.x*15.+t*2.+4.*alpha),.006)*smoothstep(.48,.73,h)*(1.-smoothstep(.91,1.,h));
 return over(coat(ice,knot),over(coat(float3(.12,.61,1.),knot*.82+wire*.89),c));`,
 induction:`
 if(r>1.35)return float4(0);
 float2 v=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x))*opt.y);
 float h=length(v),theta=atan(v.y,v.x+.00001);
 float rise=smoothstep(.85,1.55,t)*(1.-smoothstep(1.95,2.4,t));
 float surge=exp(-sq((t-1.64)/.16));
 float wave=fract(1.54*t);
 float k=mix(.59,.51,p)+.052*sin(theta*3.+t*6.);
 float hot=gas(rot(v,t)*4.+t);
 if(opt.x==1.){
   float glow=ridge(h-k,.215)*(.46+hot*.76+rise)*(1.-smoothstep(.88,1.31,h));
   float rim=ridge(h-k-.25*(1.-wave),.016)*wave*rise;
   return over(coat(ice,.77*rim),over(coat(dye,glow),coat(float3(.002,.012,.046),.91*(1.-smoothstep(.49,.74,h)))));
 }
 float tick=floor(t*13.);
 float off=zig(theta*3.+t*2.,tick)*.063+zig(theta*7.,tick)*.047+zig(theta*19.,tick)*.015;
 float bolt=h-k-off;
 float branch=bolt+.145*sin(theta*3.+tick)+.11*zig(theta*4.,tick+3.);
 float strength=smoothstep(.05,.73,.49+.5*sin(theta*3.+1.8*t+tick));
 float arc=(ridge(bolt,.007)+.63*ridge(branch,.004))*strength;
 float glow=ridge(bolt,.057)*strength;
 float4 c=over(coat(ice,arc*(1.16+rise)),coat(dye,glow*.94));
 float m=theta*.159155*19.+t;float id=floor(m);
 float len=.75+.52*hash(float2(id,tick));
 float mote=length(float2((fract(m)-.5)*.32,h-len*(1.-.52*wave)));
 c=over(coat(ice,ridge(mote,.018)*rise),c);
 if(opt.x>1.5)return c*.69;
 float flare=glint((v-float2(.38,.095))*.91)*surge;
 float ring=ridge(h-(.54+.35*(1.-surge)),.004)*surge;
 return over(coat(ice,flare+ring),over(coat(dye,(.32+hot)*flare+.38*surge*ridge(h-.51,.11)),c));`,
 riftWake:`
 float x=dot(q,axis)+opt.x*.5,y=dot(q,float2(-axis.y,axis.x))*opt.y;
 float u=x/max(.01,opt.x);
 float k=sat((t-.012)/.298);float front=k*k*(2.12-1.12*k);
 float envelope=smoothstep(-.05,.14,u)*(1.-smoothstep(front-.06,front+.075,u));
 if(envelope<.001)return float4(0);
 float w=.05+.49*sin(2.26*sat(u));
 float v=y+.125*sin(sat(u)*3.14159);
 float n=gas(float2(2.8*u-1.3*t,v*8.));
 float d=abs(v)+.149*(n-.5)-w;
 float dark=(1.-smoothstep(-.03,.026,d))*.84;
 float lines=ridge(d,.015)+.42*ridge(d-.082,.004);
 float thread=ridge(fract(v*7.+.97*n+.27*cos(u*5.)+t)-.5,.04);
 float4 c=coat(float3(.0,.01,.067),dark);
 c=over(coat(dye,(.45+.53*n)*ridge(d,.2)+.48*thread*dark),c);
 float lens=ridge(fract(u*4.-t*.98+.6*v*v)-.5,.022)*(1.-smoothstep(.49,.72,abs(v)));
 return over(coat(ice,lines+.58*lens),c)*envelope;`,
 fault:`
 if(r>1.08)return float4(0);
 float2 v=q;
 ${pane}
 float wave=1.-exp(-t*9.5);
 float front=1.-smoothstep(wave-.03,wave+.13,u);
 float fall=1.-smoothstep(.54+.24*key,1.04,u);
 float coreFade=1.-smoothstep(.15,.55,t)*(1.-smoothstep(.17,.48,u));
 float tail=front*fall*coreFade;
 float jolt=exp(-t*4.6);
 float pulse=exp(-t*2.7);
 float depth=.011+.029*key*step(0.,-seam);
 float d=crack-depth*pulse;
 float branch=abs(seam)*.72+.012*step(key,.35);
 float fork=abs((f-.52)*u*.48-(u-.59)*(.53-key))+.036*step(0.,.49-u);
 float fissure=min(crack,min(branch,fork));
 float4 c=coat(float3(.003,.008,.035),tail*pulse*(.24*facet+.97*(1.-smoothstep(-.002,.008,d))));
 float glow=ridge(fissure,.015)*(.53+.47*pulse);
 float hair=ridge(fissure,.0026)+.91*ridge(d,.0028)*pulse;
 c=over(coat(mix(dye,float3(.17,.62,1.),key),tail*glow),c);
 c=over(coat(ice,tail*hair),c);
 float rim=ridge(r-wave,.011)*1.46+ridge(r-wave+.049,.0035);
 float radial=exp(-r*r*5.)*jolt;
 float2 local=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x)));
 float2 tear=rot(local,.93);
 float fold=abs(tear.y-.058*zig(tear.x*7.,9.)-.012*zig(tear.x*22.,3.));
 float width=.147*exp(-sq(tear.x*2.2))*smoothstep(.0,.11,t)*(1.-smoothstep(.175,.54,t))*opt.x;
 float depthCut=fold-width;
 float slash=front*fall*coreFade*exp(-t*2.6);
 float dust=step(.947,hash(floor(tear*81.)))*ridge(length(fract(tear*81.)-.5),.19);
 c=over(coat(float3(.003,.011,.043)+dust*ice*1.9,(1.-smoothstep(.0,.007,depthCut))*min(1.,slash*2.1)),c);
 c=over(coat(dye,ridge(depthCut,.024)*slash*1.6),c);
 c=over(coat(ice,ridge(depthCut,.005)*1.7*slash),c);
 float streak=exp(-fold*122.-abs(tear.x)*2.8)*jolt;
 float peak=glint(rot(q,.26)*.87)*exp(-t*8.);
 c=over(coat(dye,radial+rim*pulse+streak+peak),c);
 return over(coat(ice,1.85*peak+streak+.59*rim*pulse+radial*.8),c)*coreFade;`,
 shatter:`
 float2 v=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x))*opt.y);
 float4 c=float4(0);float gravity=t*t*.14;
 v.y-=gravity;float th=atan(v.y,v.x+.00001);
 for(int i=0;i<2;++i){
   float lane=(th+3.14159)*3.81972+.49*float(i);
   float id=floor(lane),ang=(id+.5-.49*float(i))*.261799-3.14159;
   float s=hash(float2(id,3.+float(i)*7.)),h=hash(float2(id,9.+float(i)));
   float travel=(.28+.86*s)*(.9+.21*cos(ang))*(1.-exp(-(3.4+3.*h)*t));
   float2 x=rot(v,-ang)-float2(travel,0.);
   float w=(.007+.025*h)*(.36+.64*abs(cos(t*6.+s)));
   float2 y=rot(x,(s-.5)*t*6.);
   float d=max(abs(y.y)+y.x*(.18+.18*h),-y.x*.65)-w;
   float mask=(1.-smoothstep(-.001,.002,d))*sat(travel*24.);
   float3 sun=mix(float3(.012,.085,.29),ice,step(y.y,y.x*.18)*(.39+.61*s));
   float streak=exp(-abs(x.y)*430.)*smoothstep(-.23,-.05,x.x)*step(x.x,0.)*exp(-t*6.);
   float edge=ridge(d,.003);
   c=over(coat(ice,edge+streak),over(coat(sun,mask),c));
 }
 return c*(1.-smoothstep(1.17,1.42,length(v)));`
};
