// The Key is painted in token radii. Its five-foot penumbra is measured in scene units.
// The same pulse feeds the bracer in both states. No character artwork is inspected.
const blood=`
float4 currentV(float2 q,float t,float radius){
 float r=length(q);
 if(r>radius+.06||r<.79)return float4(0.);
 float3 blue=float3(.035,.61,1.),ice=float3(.57,.98,1.);
 float beat=pow(.5+.5*cos(t*3.6),5.);
 float slope=1.-smoothstep(.85,radius,r);
 float4 h=glow(blue, (.155+.052*beat)*slope*slope);
 // Three bifurcating vessels follow the outer contour from the stone at the wrist.
 if(r<1.53){
  float2 z=turn(q,-1.06);
  float a=atan(z.y,z.x+.00001),u=abs(a)*.31830989;
  float flow=smoothstep(.0,.93,t);
  float litUp=1.-smoothstep(flow-.035,flow+.026,u);
  float wave=ridge(fract(u*.72-t*.57+.5)-.5,.072);
  float trunk=1.067+.053*channel(a*5.,2.)+.018*channel(a*14.,6.);
  float strength=litUp*(.63+.58*wave)*(1.-smoothstep(.76,1.,u));
  float d=r-trunk;
  h+=beamV(blue,d,.017,strength);
  float cell=floor(a*2.7),v=fract(a*2.7);
  float side=hash(float2(cell,5.))>.22?1.:-.53;
  float k=d-side*v*(.21+.21*hash(float2(cell,7.))+.061*channel(v*5.,cell));
  float tip=1.-smoothstep(.68,1.,v);
  h+=beamV(blue,k,.012,1.14*strength*tip);
  h+=glow(ice,ridge(k+max(.0,v-.41)*.22*side,.011)*tip*strength*.65);
  h+=glow(blue,ridge(r-1.06,.105)*(.26+.21*beat));
  // A bone filigree clasp spreads from the blue cabochon.
  float2 stone=float2(z.y,z.x-1.165);
  float teeth=abs(fract(a*7.)-.5);
  float cuff=abs(r-1.113)-.110-.031*cos(a*13.)+.061*teeth;
  float gate=1.-smoothstep(.34,.69,abs(a));
  h=atop(coat(float3(.06,.095,.15),gate*(1.-smoothstep(.0,.026,cuff))),h);
  h+=glow(float3(.94,.83,.62),ridge(cuff,.022)*gate);
  h+=glow(blue,ridge(teeth,.19)*gate*ridge(r-1.09,.06));
  float cut=abs(stone.x)+.85*abs(stone.y);
  float3 gem=mix(float3(.025,.083,.32),float3(.025,.87,1.),.24+.52*step(.0,stone.x)+.19*step(.0,stone.y));
  h=atop(coat(gem,1.-smoothstep(.119,.149,cut)),h);
  h+=glow(float3(1.,.92,.71),ridge(cut-.148,.014)*1.16);
  h+=glow(ice,starV(stone/.4)*(.16+.27*beat));
 }
 return lumen(h)*smoothstep(.79,.99,r);
}
`;
const anatomy=`
// Fingers, paired forearm bones, and ball joints. A dark lower lip helps on pale maps.
float4 boneV(float2 q,float2 start,float2 end,float base,float tip,float bow,float time){
 float pad=max(base,tip)*1.25+abs(bow)+.12;
 if(max(abs(q.x-(start.x+end.x)*.5)-abs(start.x-end.x)*.5,
        abs(q.y-(start.y+end.y)*.5)-abs(start.y-end.y)*.5)>pad)return float4(0.);
 float2 v=end-start;
 float L=length(v);
 float2 n=v/L;
 float u=dot(q-start,n)/L,s=sat(u);
 float y=dot(q-start,float2(-n.y,n.x))-bow*4.*s*(1.-s);
 float bend=sin(3.141593*s);
 float grainV=sin(13.*s+5.*start.y)*.048+cos(23.*s)*.021;
 float span=mix(base,tip,s)*(1.07-.53*bend+.19*ridge(bend-.23,.16)+grainV);
 y+=.016*bend*sin(s*5.+start.y*31.);
 float l=length(float2((u-s)*L,y));
 float edge=l-span;
 if(edge>.137)return float4(0.);
 float ridgeV=y/max(.006,span);
 float light=sat(.49-.36*ridgeV+.23*cos(2.85*ridgeV+1.12*s)+.084*cos(9.*ridgeV-3.*s));
 float pores=noiseF(q*44.);
 float3 ivory=mix(float3(.266,.136,.075),float3(1.,.946,.763),sat(light+.14*pores-.046));
 ivory*=.86+.15*pores+.06*sin(s*15.+ridgeV*4.);
 ivory=mix(ivory,float3(1.,1.,.96),.52*ridge(ridgeV+.38,.22));
 float spark=ridge(s-time,.11);
 float4 h=coat(float3(.021,.016,.047),1.-smoothstep(.008,.045,edge));
 h=atop(coat(ivory,1.-smoothstep(-.009,.008,edge)),h);
 h+=glow(float3(.05,.70,1.),ridge(edge-.006,.015)*(.28+.62*spark));
 h+=glow(float3(.082,.68,1.),ridge(y-.004,.013)*spark*step(edge,.0));
 return lumen(h);
}
float4 jointV(float2 q,float R,float energy){
 if(length(q)>3.6*R)return float4(0.);
 float a=atan(q.y,q.x+.0001);
 float d=length(q)/R*(.96+.081*cos(3.*a+.82)+.037*sin(5.*a)+.088*sin(2.*a));
 float4 h=coat(float3(.04,.04,.12),1.-smoothstep(1.,1.24,d));
 float light=1.-smoothstep(.16,1.31,length(q/R+float2(.21,.41)));
 h=atop(coat(mix(float3(.46,.252,.14),float3(1.,.954,.78),light),1.-smoothstep(.88,1.04,d)),h);
 h=atop(coat(float3(.005,.12,.19),1.-smoothstep(.19,.42,d)),h);
 h+=glow(float3(.05,.79,1.),(.66+energy)*ridge(d,.28));
 h+=glow(float3(.73,.98,1.),starV(q/(R*.88))*energy);
 return lumen(h);
}
// Curved, notched vanes and a fine rachis. Only the nearest two primaries need sampling.
float4 quillV(float2 q,float k,float cover,float t,float energy){
 if(k<0.||k>10.)return float4(0.);
 float angle=-.49+k*.219+.075*cover;
 float2 x=turn(q,-angle);
 float j=.5+.5*sin(k*9.41+1.73*cover);
 float len=(2.18-.077*k+.15*j-.13*sq((k-3.)/5.))*(1.-.374*cover);
 float u=x.x/len;
 if(u<.015||u>1.015)return float4(0.);
 float bow=.21-.026*k+.038*sin(2.15*t+k*.65);
 float y=x.y-4.*u*(1.-u)*bow;
 float barb=sin((x.x-abs(y)*.9)*94.+k*6.);
 float split=ridge(fract((x.x-abs(y)*.88)*4.+j)-.46,.045);
 float vane=(.014+.231*pow(max(.0,sin(u*3.14159)),.72))*(.91+.13*j-.21*cover);
 vane*=1.+.23*sign(y)-.36*split+.039*barb;
 float edge=abs(y)-vane;
 if(edge>.12)return float4(0.);
 float side=y/max(.009,vane);
 float sheen=.5+.5*cos(6.7*u+2.7*side+2.*j+1.1*t);
 float3 black=mix(float3(.008,.006,.034),float3(.074,.10,.197),sat(.42+.35*side+.13*barb+.26*cover));
 float3 iridescence=mix(float3(.218,.088,.36),float3(.024,.47,.69),sheen);
 black+=iridescence*(.045+.40*pow(sheen,4.))*(.65+.35*barb);
 float4 h=coat(float3(.005,.004,.016),1.-smoothstep(.0,.035,edge));
 h=atop(coat(black,1.-smoothstep(-.008,.012,edge)),h);
 h+=glow(float3(.08,.67,1.),ridge(edge,.012)*(.35+.26*sheen+.31*energy));
 h+=glow(float3(.13,.74,.98),ridge(y,.011)*(.71-.46*u)*smoothstep(.24,.45,u));
 h+=glow(float3(.58,.93,1.),starV((x-float2(len,0.))/.26)*energy*.6);
 return lumen(h)*smoothstep(.03,.24,u)*(1.-smoothstep(.968,1.015,u));
}
`;
export const keyLib=kind=>kind==='pinions'?blood+anatomy:kind==='current'?blood:'';
export const keyAuras={
 current:'return currentV(q,t,knobs.x);',
 pinions:`
 float4 crest=currentV(q,t,knobs.x);
 if(abs(q.x)<.61||r<.82||r>4.18)return crest;
 // First the shoulder lifts, then the wrist rotates and the flight feathers spread.
 float open=smoothstep(.0,.83,t);
 float spread=smoothstep(.12,1.08,t);
 float phaseT=t*1.86;
 float2 root=float2(.68,.065);
 float2 x=float2(abs(q.x),q.y)-root;
 float flex=.86*(1.-open)-.114*sin(phaseT-.39*length(x))-.11*exp(-sq((t-.85)*4.));
 x=turn(x,-flex);
 x.x/=.43+.57*spread;
 x.y/=.67+.33*open;
 x+=root;
 float2 elbow=float2(1.33,-.46);
 float2 wrist=float2(1.54,-1.37);
 float2 hand=float2(2.29,-1.58);
 float2 fan=x-float2(1.31,-.973);
 float dist=length(fan);
 float sweep=fract(t*.43)*4.8-.22;
 float energy=ridge(dist+.55-sweep,.33);
 float4 body=float4(0.);
 if(dist<2.39 && x.x>.74){
  // Ease the primaries out of the folded fan. Covert tips move less than the long quills.
  float spreadAngle=.56*(1.-spread);
  fan=turn(fan,-spreadAngle);
  float angle=atan(fan.y,fan.x+.00001);
  float k=floor((angle+.49-.14*max(0.,1.-dist*.47))/.219+.5);
  body=atop(quillV(fan,k+1.,0.,t,energy),body);
  body=atop(quillV(fan,k,0.,t,energy),body);
  body=atop(quillV(fan,k-1.,0.,t,energy),body);
  if(dist<1.53){
   body=atop(quillV(fan,k,1.,t,energy),body);
   body=atop(quillV(fan,k-1.,1.,t,energy),body);
  }
  float gap=smoothstep(.28,.99,dist+.09*sin(angle*15.));
  body*=smoothstep(.76,1.09,x.x)*(.13+.87*gap);
 }
 // Exposed ivory framework sits above the overlapping shadow feathers.
 float power=sweep-.28;
 if(x.y<.46){
  body=atop(boneV(x,root,elbow,.121,.112,-.083,power),body);
  body=atop(boneV(x,elbow,wrist,.081,.090,.136,power-.8),body);
  body=atop(boneV(x,elbow,wrist,.067,.071,-.116,power-.8),body);
  body=atop(boneV(x,wrist,hand,.104,.082,-.074,power-1.62),body);
  body=atop(boneV(x,hand,float2(2.97,-1.98),.070,.005,.085,power-2.37),body);
  body=atop(boneV(x,wrist,float2(1.59,-1.87),.086,.006,-.077,power-1.7),body);
  body=atop(boneV(x,wrist,float2(2.26,-1.11),.076,.049,.043,power-1.65),body);
  body=atop(boneV(x,wrist,float2(2.07,-.67),.081,.054,.072,power-1.65),body);
  body=atop(boneV(x,elbow,float2(1.82,.017),.076,.045,-.083,power-.81),body);
  body=atop(boneV(x,float2(2.28,-1.11),float2(2.975,-1.28),.046,.003,.072,power-2.27),body);
  body=atop(boneV(x,float2(2.09,-.65),float2(2.767,-.423),.047,.004,.087,power-2.27),body);
  body=atop(boneV(x,float2(1.84,.041),float2(2.40,.364),.042,.002,.07,power-1.44),body);
  body=atop(jointV(x-elbow,.13,.28+ridge(power-.78,.37)),body);
  body=atop(jointV(x-wrist,.145,.42+ridge(power-1.66,.35)),body);
  body=atop(jointV(x-hand,.087,.20+ridge(power-2.39,.38)),body);
 }
 float halo=ridge(dist-1.38,.54)*smoothstep(.72,1.59,x.x)*(1.-smoothstep(2.,2.52,dist));
 body+=glow(float3(.04,.51,.89),halo*.10);
 body+=glow(lit,salt(x*3.5+float2(seed,.73*t),.103)*halo*.79);
 return lumen(atop(crest,body*smoothstep(.80,1.,r)));
`
};
