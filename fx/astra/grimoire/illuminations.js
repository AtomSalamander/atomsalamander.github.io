// Polar coordinates for engraved metal, cut gems and hand-drawn tracery.
// All distances are expressed in world units. The compiler strips unused helpers.
export const craft=`
float2 foldV(float2 v,float n,float spin){
 float b=(atan(v.y,v.x+.00001)+spin)*.15915494*n;
 float x=(fract(b+.5)-.5)*6.2831853/n;
 return length(v)*float2(cos(x),sin(x));
}
float segV(float2 x,float2 u,float2 v){
 float2 d=v-u;
 return length(x-u-d*sat(dot(x-u,d)/max(.000001,dot(d,d))));
}
float4 beamV(float3 color,float d,float w,float strength){
 float u=abs(d)/max(w,.0007);
 float tight=exp(-u*u*1.14);
 return glow(color,(.39*exp(-u*.21)+.12*exp(-u*.063))*strength)+glow(mix(color,lit,.76),tight*strength*.92);
}
float starV(float2 x){
 x=abs(x);
 return exp(-length(x)*12.)+exp(-x.x*3.4-x.y*64.)+exp(-x.x*72.-x.y*4.4);
}
float ticksV(float r,float a,float radius,float n,float depth){
 float h=engraving(a,n)*r*3.14159/n;
 return ridge(h,.005)*smoothstep(radius-depth-.01,radius-depth,r)*(1.-smoothstep(radius,radius+.009,r));
}
float4 gemV(float2 q,float width,float height,float3 color,float t){
 float2 v=q/float2(width,height);
 float d=abs(v.x)+abs(v.y);
 float f=.5+.5*cos(4.5*v.x-2.*abs(v.y)-t*2.);
 float cuts=.12+.48*step(.0,v.x)+.24*step(.0,v.y)+.18*f;
 float3 base=mix(ink,color,sat(cuts));
 base=mix(base,lit,sat(f*.76+.36*step(.69,d)));
 return coat(base,1.-smoothstep(.93,1.04,d))+beamV(color,(d-1.)*width,.008,.78)
  +glow(lit,starV((q+float2(0,height))/.29)*(.2+.68*f));
}
float runeV(float2 z,float s){
 z/=s;
 float h=abs(z.y);
 return min(abs(abs(z.x)+h*.65-.10),abs(z.y)*1.5+max(0.,abs(z.x)-.16))*s;
}
float4 brassV(float r,float a,float radius,float width){
 float d=(r-radius)/width,h=.5+.5*cos(a*3.6+.75*sin(a*7.)+.6*d);
 float l=sat(.30+.50*h+.25*sin(5.*d)+.10*cos(d*11.));
 float3 gold=mix(float3(.21,.081,.037),float3(1.,.66,.22),l);
 gold=mix(gold,float3(1.,.96,.68),smoothstep(.70,1.,l));
 return coat(gold,1.-smoothstep(.86,1.08,abs(d)));
}
`;
export const clockLib=`
float4 clockV(float2 x,float t,float pulse){
 float d=length(x),b=atan(x.y,x.x+.00001);
 float3 gold=float3(1.,.72,.24),black=float3(.065,.033,.068);
 float aa=clamp(.65/unit,.008,.063);
 // The winding crown, ribbed stem and bow are part of the watch, also on the small marker.
 float2 stem=x+float2(0.,1.05);
 float hoop=length(x+float2(0.,1.26))-.17;
 float4 h=brassV(hoop+.17,b*2.+x.x*12.,.17,.048);
 float button=max(abs(stem.x)-.123,abs(stem.y)-.117);
 h=atop(coat(mix(float3(.38,.17,.04),gold,.60+.31*cos(stem.x*86.)),1.-smoothstep(-aa,aa,button)),h);
 float3 ivory=mix(float3(.75,.49,.21),float3(1.,.957,.79),1.-smoothstep(.48,.89,d));
 ivory*=.97+.026*sin(78.*d+.64*sin(b*12.));
 h=atop(coat(ivory,1.-smoothstep(.84,.88,d)),h);
 h=atop(brassV(d,b,.923,.087),h);
 h=atop(coat(black,.87*ridge(d-.834,.016)),h);
 h=atop(coat(gold,ridge(d-.974,.015)),h);
 float minuteTick=ridge(engraving(b,60.)*.042,.011)*(1.-smoothstep(.776,.803,d))*smoothstep(.707,.751,d);
 float hourTick=(1.-smoothstep(.012,.036,engraving(b,12.)*.196))*smoothstep(.55,.617,d)*(1.-smoothstep(.75,.8,d));
 h=atop(coat(black,max(minuteTick*.85,hourTick)),h);
 h=atop(coat(float3(.46,.13,.025),ridge(d-.532,.013)*.78),h);
 float2 hr=turn(x,1.01-.047*t),mn=turn(x,-.87-.18*t);
 float2 sec=turn(x,-2.61-floor(t*6.)*.10471975);
 float second=segV(sec,float2(0.,.16),float2(0.,-.747));
 float shortHand=segV(hr,float2(0.,.095),float2(0.,-.416))-.048;
 float longHand=segV(mn,float2(0.,.12),float2(0.,-.657))-.032;
 h=atop(coat(float3(.67,.043,.023),1.-smoothstep(.009,.027+aa*.39,second)),h);
 h=atop(coat(black,1.-smoothstep(-aa,aa,min(min(shortHand,longHand),d-.107))),h);
 h=atop(coat(gold,1.-smoothstep(.039,.075,d)),h);
 float glass=ridge(x.y-.54*x.x+.57+.09*sin(3.*t),.058)*(1.-smoothstep(.69,.85,d));
 h+=glow(float3(1.),.19*glass+starV((turn(x,.33*t)-float2(-.73,-.60))/.46)*.82);
 h+=glow(gold,ridge(d-.996,.07)*(.29+.29*pulse));
 return lumen(h);
}
`;
// Each figure has an anticipation, timed release and decaying light. Choose
// the body in JS so unused spell variants have no draw or branch cost.
const head=`
 if(r>1.24)return float4(0);
 float g=knobs.x,wind=smoothstep(.0,max(.012,g),p);
 float v=sat((p-g)/(1.-g)),burst=exp(-9.*v)*wind,reach=1.-pow(1.-v,3.);
 float wave=.12+.92*reach,life=1.-smoothstep(.26,.98,v);
 float4 col=float4(0.);
 float3 gold=float3(1.,.68,.22),mint=float3(.19,1.,.88),violet=float3(.63,.28,1.);
`;
const tail=`
 return lumen(col)*(1.-smoothstep(1.015,1.22,r));`;
const flareUp=`
 col+=glow(lit,starV(q/(.5+burst))*burst*1.12);
 col+=glow(dye,exp(-r*r*5.)*burst*.54);
`;
const dust=`
 float particles=salt(q*8.+float2(seed,t*3.),.19)*(.46+.40*sin(7.*t+q.x*34.));
 col+=glow(lit,particles*1.8*smoothstep(.19,.62,r)*(1.-smoothstep(.87,1.12,r)));
`;
function spell(body,extra='',fade=''){return head+body+extra+(fade?'return lumen(col)*('+fade+')*(1.-smoothstep(1.015,1.22,r));':tail);}
function scatter(n,k=1){return `
 float2 rays=foldV(q,${n}.,.13*t);
 float bias=.61+.34*sin(floor((a+.13*t)*.15915494*${n}.+.5)*23.+seed);
 float spark=ridge(rays.y,.009)*ridge(rays.x-bias*(.23+reach),.065+.055*life);
 col+=glow(lit,spark*2.4*wind*${k.toFixed(2)})+glow(dye,ridge(rays.y,.029)*spark*2.*wind);
`;}
function rosette(petals,grace=false){return spell(`
 float z=.27+.44*(1.-pow(1.-sat(p*2.1),3.));
 float2 x=foldV(q,${petals}.,.44*t+1.57),y=foldV(q,${petals}.,-.29*t+.41);
 float petal=length(float2((x.x-.55*z)/.52,x.y/.235))-z;
 float petal2=length(float2((y.x-.38*z)/.36,y.y/.161))-z;
 float sap=sat(.44+.45*sin(a*${petals}.-t*3.+r*5.));
 col=coat(mix(ink,dye,sap),.56*(1.-smoothstep(-.10,.04,petal)));
 col+=beamV(dye,petal,.019,life*.90)+beamV(${grace?'violet':'mint'},petal2,.017,.74*life);
 float2 tips=(x-float2(z*1.07,0.));
 col+=glow(lit,starV(tips/.32)*(.35+sap));
 col+=beamV(gold,r-.845*z,.007,.65*wind);
 float2 ring=foldV(q,4.,1.570796);
 col+=beamV(lit,segV(ring,float2(.025,0),float2(.184,0)),.033,wind*(1.-smoothstep(.42,.88,p)));
 col+=glow(dye,exp(-5.*r*r)*.32);
 ${grace?'col+=beamV(gold,r-wave,.017,wind*life);':'col+=glow(mint,ridge(r-wave,.093)*life*.57);'}
`,dust+flareUp);}
function seal(n,decoration,spin=1){return spell(`
 float u=t*${spin.toFixed(2)},radius=.43+.32*wind+.095*reach;
 float2 x=foldV(q,${n}.,u*.54),y=foldV(q,${n}.,-u*.39);
 float teeth=ticksV(r,a+u*.54,radius+.069,${n*6}.,.059);
 float geom=min(abs(x.x-.72*radius),abs(y.x-.84*radius));
 col+=beamV(dye,r-radius,.014,.85)+beamV(dye,geom,.009,.68);
 col+=glow(gold,teeth+ridge(r-radius-.087,.006)*.85);
 col+=glow(lit,starV((x-float2(radius,0.))/.28)*.78);
 col+=beamV(dye,r-wave,.021,wind*life*.68);
 ${decoration}
`,flareUp+dust);}
function vortex(n,dark,reverse=false,fade=''){return spell(`
 float speed=${reverse?'-1.':'1.'}*(1.9*t+2.6*wind);
 float2 windQ=turn(q,-speed*.26-r*1.96);
 float f=cloud(windQ*4.8+seed+t*.16);
 float e=cloud(windQ*9.+f*2.2);
 float b=a*${n}.+r*8.+speed+f*2.;
 float arms=.5+.5*sin(b);
 float dist=r-(.31+.35*wind+.12*reach)+.22*(e-.5)-.11*arms;
 float gap=1.-smoothstep(.0,.24,dist);
 float hot=ridge(dist,.066);
 col=coat(mix(ink,dye,sat(.73*arms*f+.22*e)),gap*(.58+.33*e));
 col+=glow(dye,hot*(.42+.59*arms)+ridge(dist,.23)*.17);
 col+=glow(lit,ridge(dist,.012)*smoothstep(.29,.83,f)+ridge(arms-.88,.036)*e*gap*.62);
 ${dark?`float core=r-(.22+.16*wind)*(1.-.52*reach);
 col=atop(coat(ink,1.-smoothstep(-.06,.02,core)),col);
 col+=beamV(violet,core,.013,.93)+glow(lit,ridge(q.y+.027*sin(q.x*13.),.007)*ridge(r,.42)*burst*2.4);`:
 `col+=glow(lit,starV(q/.85)*wind*.95)+beamV(dye,r-wave,.016,wind*life);`}
`,scatter(19)+dust,fade);}
function bind(n,iron){return spell(`
 float k=.32+.46*sin(2.62*sat(p*1.86)),spin=wind*1.96+t*.26;
 float2 web=foldV(q,${n}.,spin+r*.67);
 float d=abs(web.y),arc=web.x+.56*web.y*web.y;
 float h=abs(fract(arc/max(.23,k)*4.4)-.5)*.24;
 float alpha=smoothstep(.11,.42,r)*(1.-smoothstep(k,k+.12,r));
 col=coat(ink,alpha*.50);
 col+=beamV(dye,min(d,h),.011,alpha);
 col+=glow(lit,ridge(d,.034)*ridge(h,.037)*alpha*1.67);
 col+=beamV(violet,arc-k,.009,.75);
 float2 tip=web-float2(k,0);
 col+=${iron?'gemV(tip,.13,.06,dye,t)':'glow(lit,starV(tip/.38)*.86)'};
 col+=beamV(dye,r-(1.-.65*wind),.018,(1.-v)*.64);
`,dust);}
function cut(n,split=false){return spell(`
 float2 x=foldV(q,${n}.,.43*t+${split?'.73':'0.'});
 float k=.14+.36*wind+.27*reach;
 float2 gem=x-float2(k,0);
 gem.y+=.035*sin(a*5.+t);
 col+=gemV(gem,.23-.13*reach,.089-.045*reach,dye,t);
 col+=glow(dye,ridge(x.y,.027)*ridge(r-k,.28)*.85);
 ${split?`float2 s=turn(q,-.57);
 float line=s.x-.072*channel(s.y*9.+seed,t*2.);
 col+=beamV(dye,line,.018,life*(1.-smoothstep(.26,.97,abs(s.y))));
 col+=beamV(lit,s.y,.009,burst*ridge(r,.47));`:
 'col+=beamV(dye,r-wave,.013,wind*life);'}
`,scatter(17)+flareUp);}
function corona(n,more){return spell(`
 float f=cloud(turn(q,t*.41)*3.6+seed);
 float z=.63+.12*wind+.05*sin(2.*t+f*5.);
 float2 crown=foldV(q,${n}.,.25*t);
 float flame=exp(-abs(r-z)*8.)*(.25+.75*pow(abs(cos(a*${n/2}.+t*.5)),4.));
 col+=glow(dye,flame*.66+ridge(r-z,.22)*f*.35);
 col+=beamV(dye,r-z,.012,.82*life);
 col+=glow(lit,starV((crown-float2(z,0.))/.33)*.92);
 ${more}
`,flareUp+dust);}
function wake(n){return spell(`
 float2 x=foldV(q,${n}.,.19*t);
 float2 h=x-float2(.72-.36*wind,.0);
 col+=glow(dye,ridge(x.y,.046)*ridge(r-.52,.18)*.59);
 col+=glow(lit,starV(h/.5)*.88);
 col+=beamV(dye,r-.62+.23*wind,.018,.85);
 col+=glow(dye,starV(q/.73)*wind);
`,scatter(11));}
const script=`float2 runes=foldV(q,12.,-.89*t);
 col+=beamV(lit,runeV(runes-float2(radius-.13,0.),.65),.008,.78);`;
const prism=`float2 leaf=x-float2(radius+.05,0.);col+=gemV(leaf,.14,.059,dye,t);`;
const shelter=`float side=length(q*float2(1.,.78));float2 z=foldV(q/(1.28-side*.69),6.,.15*t);
 col+=glow(dye,(.13+.44*ridge(side-.58,.12))*smoothstep(.14,.81,side)*(1.-smoothstep(.62,.76,side)));
 col+=beamV(lit,z.x-.55,.011,.64);`;
const mind=`float2 gaze=q*float2(1.,1.8);
 col+=beamV(dye,abs(gaze.y)-.38+.96*gaze.x*gaze.x,.014,life);
 col+=gemV(q,.07,.19,lit,t)*life;`;
export const figures={
 lotus:rosette(8),grace:rosette(6,true),
 shelter:seal(8,shelter,.38),bastion:seal(4,script+prism,.82),
 decree:seal(3,script,-.74),
 lattice:seal(6,prism+script,1.1),thorn:seal(5,prism+mind,-.94),
 script:seal(9,script,-1.47),consume:vortex(3,true,true),
 snare:bind(9,false),reel:bind(5,false),
 abyss:vortex(2,true,true),devour:vortex(5,true),
 singularity:vortex(3,true,false,'mix(.48,1.,smoothstep(.66,.93,r))'),delirium:vortex(2,false),
 
 fracture:cut(7,true),fissure:cut(5,true),geode:cut(9),petrify:cut(6),
 breach:cut(4,true),beacon:corona(12,prism.replace('leaf=x','leaf=crown').replace('radius+','z+')),
 beholder:corona(8,mind),psyche:corona(6,mind),
 votive:wake(6),knot:wake(5),spark:wake(4),fang:wake(3),riftSeed:wake(8),
 halo:corona(8,`col+=beamV(gold,r-.53,.009,life)+glow(lit,starV(q/.67)*life);`),
 seraph:corona(6,`float2 v0=float2(abs(q.x),q.y);
 float wing=length(turn(v0-float2(.49,-.04),.72)*float2(.75,2.4))-.42;
 col+=beamV(gold,wing,.036,life*1.24)+glow(lit,starV(q/.96)*life);`),
 
 chronos:spell(`
 float b=3.*a+10.*r-5.*t;
 float band=ridge(sin(b),.21)*(1.-smoothstep(.52,.96,r));
 col+=glow(violet,band*.91)+glow(mint,band*sat(.5+.5*sin(b*.5)));
 float dial=.55+.23*wind+.16*reach;
 col=atop(brassV(r,a,dial,.026),col);
 col+=glow(gold,ticksV(r,a-.34*t,dial-.036,60.,.067)+ticksV(r,a-.34*t,dial,12.,.153));
 float2 pos=foldV(q,4.,t*.38);
 col+=gemV(pos-float2(dial,0.),.12,.061,mint,t);
 col+=beamV(mint,r-wave,.012,wind*life);
 col+=glow(mint,starV((turn(q,-t*3.)-float2(dial,0))/.54));
`,dust+flareUp),
 hush:spell(`
 float x=.52+.43*wind;
 float height=.20*pow(abs(sin(a*7.+t)),3.)*(1.-wind)*sin(a*62.+t*7.);
 col+=beamV(lit,r-x-height,.012,.84)+beamV(dye,r-wave,.008,life*wind);
 col+=glow(lit,ticksV(r,a+.22*t,x,72.,.11)*.72);
 col+=glow(dye,ridge(r-x,.12)*.35);
`),
 resist:spell(`
 float2 x=foldV(q,6.,.31*t);
 float d=r-.58-.27*reach;
 col+=beamV(mix(lit,dye,.46),d,.017,life*smoothstep(.03,.16,abs(x.y)));
 col+=glow(lit,starV((x-float2(wave,0.))/.38)*wind);
`,scatter(11)),
 glance:spell('col+=glow(dye,ridge(r-wave,.058)*.59*life);',scatter(9)+flareUp),
 splinter:spell(`
 float2 grit=foldV(q,11.,.23*reach);
 float z=.31+.55*reach;
 col=coat(ink,ridge(grit.y,.026)*ridge(r-z,.12));
 col+=glow(dye,ridge(r-wave,.083)*.39*life);
`,scatter(13)+flareUp),
};
const branches=(primary,secondary)=>`float2 v0=foldV(q,5.,.13*t);
 float j=.16*channel(v0.x*13.+seed,t*4.)+.037*channel(v0.x*40.,t*7.);
 col+=beamV(dye,v0.y-j,.015,${primary}*smoothstep(.04,.31,r)*(1.-smoothstep(.59,.99,r)));
 col+=beamV(lit,abs(v0.y-.32*v0.x)-j*.52,.006,${secondary});`;
const lightning=branches("wind","life*.73");
function element(kind,school){
 const terrain={
  fire:`float2 v0=turn(q,-r*.58);
   float n=cloud(v0*5.+float2(seed,1.52*t));float fil=cloud(v0*12.+n*3.+t);
   float heat=sat(n*.94+fil*.56+ridge(r-wave*.69,.21)*.48-v*.50);
   float3 lava=mix(float3(.24,.024,.021),float3(1.,.26,.012),smoothstep(.24,.62,heat));
   lava=mix(lava,float3(1.,.96,.68),smoothstep(.66,1.03,heat));
   float shell=1.-smoothstep(-.18,.16,r-wave*.82+(n-.5)*.51);
   col=coat(lava,shell*(.73+.27*fil)*life);
   col+=glow(dye,ridge(r-.85*wave,.104)*.7*life);
   col+=glow(lit,salt(v0*7.+float2(0.,2.8*t),.24)*shell);`,
  ice:`float2 spl=foldV(q,6.,.17);
   float body=min(abs(spl.y),abs(abs(spl.y)-.92*(spl.x-.38)));
   col+=beamV(lit,body,.011,life*(1.-smoothstep(.52,.77,r)));
   col+=gemV(spl-float2(.71*wave,0),.21,.085,dye,t)*wind;`,
  electric:lightning,
  mind:`float sp=sin(r*18.-a*3.+t*5.);
   col+=beamV(violet,sp*.059,.009,smoothstep(.16,.29,r)*life*(1.-smoothstep(.42,.89,r)));
   ${mind}`,
  echo:`float h=.048*sin(a*22.+t*5.)*life;
   col+=beamV(lit,r-.82*wave-h,.009,wind)+beamV(dye,r-.62*wave+h,.015,wind);`,
  light:`float2 ray=foldV(q,8.,.27*t);
   col+=glow(gold,ridge(ray.y,.053)*ridge(r-wave*.48,.30)*wind);
   col+=glow(lit,starV((ray-float2(.69*wave,0))/.4));`,
  shade:`float2 ray=turn(q,2.4*r-t*.79);
   float f=cloud(ray*6.+t*.41);
   col+=coat(ink,(1.-smoothstep(.42,.82,r+.44*(f-.5)))*life);
   col+=beamV(dye,r-.48*wave+.39*(f-.5),.02,wind);`
 };
 const goo=`float h=cloud(q*4.+float2(seed,t*.72));
 float2 b=fract(q*3.1+float2(.37*h,t*.82))-.5;
 float m=length(b)-.29*h;
 float shell=1.-smoothstep(.43,.87,r+.21*h);
 col+=coat(mix(ink,dye,h),shell*.84);
 col+=beamV(dye,m,.022,shell*.92)+glow(lit,starV((b+.09)/.34)*shell*.92);`;
 const sign={
  wyrm:`float2 horn=float2(abs(q.x),q.y);
   float fang=segV(horn,float2(.14,.37),float2(.46,-.57));
   col+=beamV(lit,fang,.019,life)+beamV(dye,r-.74,.014,life);
   col+=gemV(q,.104,.34,dye,t);`,
  scales:`float2 scale=foldV(q,7.,.37*t);
   col+=beamV(lit,runeV(scale-float2(wave*.71,0.),1.13),.011,life);`,
  sentence:`col+=beamV(lit,abs(q.x)-.25*abs(q.y),.008,life*ridge(r,.65));`,
  surge:`float2 clap=foldV(q,3.,.84*t);
   col+=glow(lit,starV((clap-float2(wave,0))/.55));`
 };
 return spell((terrain[school]||goo)+(sign[kind]||'')+
  'col+=beamV(dye,r-wave,.017,wind*life*.68);',scatter(23)+flareUp);
}
figures.cinder=element('cinder','fire');
// The bolt and the moving acid drops still follow their catalogue tracks.
// The contact surface uses seconds since contact, independent of flight distance.
figures.spectrum=spell(`
 float3 ember=float3(1.,.24,.014),frost=float3(.105,.74,1.),acid=float3(.58,1.,.045);
 float3 sonic=float3(.65,.39,1.);
 // Keep the five-cut prism around the origin of the splinters.
 float2 prismRay=foldV(q,5.,.38*t);
 float sector=floor((a+.38*t)*.7957747+.5);
 float3 hue=.57+.43*cos(float3(0.,2.,4.)+sector*1.256637);
 float radial=.65*(1.-exp(-5.*t));
 col+=gemV(prismRay-float2(radial,0.),.13,.052,hue,t)*(.76*(1.-smoothstep(.54,1.14,t)));
 col+=glow(hue,ridge(prismRay.y,.039)*ridge(r-radial,.21)*.55);
 // A short-lived crown of hot gas and sparks leads the impact.
 if(t<.67){
  float n=cloud(q*6.6+float2(seed,t*3.4));
  float f=cloud(q*12.+n*2.7+t);
  float e=r-(.13+.44*(1.-exp(-7.*t)))+.37*(n-.48)+.18*(f-.5);
  float fade=1.-smoothstep(.17,.61,t);
  float heat=sat(.29+.73*n+.41*f-.95*abs(e)-.45*t);
  float3 fire=mix(float3(.48,.026,.004),ember,smoothstep(.15,.55,heat));
  fire=mix(fire,float3(1.,.93,.44),smoothstep(.61,.97,heat));
  float fill=(1.-smoothstep(-.01,.066,e))*(.32+.67*ridge(e,.18));
  col+=coat(fire,fill*fade)+glow(ember,ridge(e,.061)*fade);
  col+=glow(float3(1.,.84,.39),starV(q/1.26)*exp(-6.*t));
  float2 rays=foldV(q,19.,.073);
  col+=glow(ember,ridge(rays.y,.009)*ridge(r-.23-t*(1.2+n),.087)*fade*2.4);
 }
 // Unequal ice lances split into two reflective faces along the spine.
 if(t>.12 && t<1.17){
  float ice=sat((t-.12)/.77);
  float2 k=foldV(q,9.,.29);
  float index=floor((a+.29)*1.4323945+.5);
  float j=hash(float2(index,seed));
  float len=(.26+.40*j)*(1.-exp(-11.*ice));
  float2 u=k-float2(.17+len*.59+.37*ice,0.);
  float width=(.036+.066*j)*smoothstep(.0,.17,ice);
  float sh=abs(u.y)+abs(u.x)*width/max(.007,len*.65)-width;
  float shine=smoothstep(-.014,.009,u.y+.038*u.x);
  float3 ic=mix(float3(.03,.31,.78),float3(.74,1.,1.),shine);
  float fade=smoothstep(.12,.22,t)*(1.-smoothstep(.64,1.14,t));
  col=atop(coat(ic,(1.-smoothstep(-.005,.008,sh))*fade),col);
  col+=glow(frost,(ridge(sh,.015)*.85+ridge(sh,.069)*.31)*fade);
  col+=glow(float3(.87,1.,1.),starV((u-float2(len*.64,0.))/.43)*fade);
 }
 // A bubbling, corrosive splash inside the ice.
 if(t>.24 && t<1.25){
  float f=smoothstep(.24,.48,t)*(1.-smoothstep(.78,1.25,t));
  float2 u=foldV(q,7.,.7);
  float h=.5+.5*sin(floor((a+.7)*1.114085+.5)*27.1+seed);
  float2 c=u-float2(.15+.49*(t-.21)*(.48+h),.04*cos(9.*t+h));
  float w=.039+.051*h;
  float e=length(c)-w;
  col=atop(coat(float3(.13,.41,.026),f*(1.-smoothstep(-.015,.002,e))),col);
  col+=glow(acid,f*(ridge(e,.018)*1.29+ridge(e,.091)*.24));
  col+=glow(float3(.96,1.,.64),f*starV((c+float2(.26,.56)*w)/.217));
 }
 // Violet compression waves finish the strike.
 if(t>.57){
  float k=t-.57;
  for(int j=0;j<3;j++){
   float z=k-.146*float(j);
   float rip=r-.085-.96*(1.-exp(-3.13*max(.0,z)));
   float gate=smoothstep(.0,.09,z)*(1.-smoothstep(.33,.86,z));
   col+=beamV(sonic,rip,.010,gate)+glow(sonic,ridge(rip,.068)*gate*.45);
   col+=glow(float3(.91,.70,1.),ridge(rip+.037,.006)*gate*(.48+.38*sin(38.*a+z*13.)));
  }
 }
`,scatter(15,.66)+flareUp);
figures.daze=spell(`
 float2 orbit=foldV(float2(q.x,q.y*1.7),5.,-t*3.);
 col+=glow(dye,ridge(length(orbit)-.68,.041)*.81);
 col+=glow(lit,starV((orbit-float2(.68,0.))/.71));
 col+=beamV(gold,r-wave,.017,wind*life);
`,scatter(9)+flareUp);
figures.concord=spell(`
 float2 g0=foldV(q,3.,t*.38);
 col+=beamV(dye,r-.45-.18*wind,.008,life)+beamV(mint,g0.x-.375,.006,life);
 col+=gemV(g0-float2(.75,0.),.13,.052,dye,t);
 ${lightning}
`,scatter(15)+flareUp);
figures.ascend=spell(`
 float2 spin=turn(q,1.32*r-2.*t);
 float n=cloud(spin*4.+seed+t);
 float d=r-.26-.38*wind-.43*(n-.5);
 col+=coat(ink,(1.-smoothstep(-.11,.17,d))*.84*life);
 col+=glow(dye,ridge(d,.11)*n*1.35);
 float2 shard=foldV(q,8.,-.37*t);
 col+=gemV(shard-float2(.95-.51*wind+.42*reach,0),.16,.038,dye,t)*(.97-.90*reach);
 col+=beamV(dye,r-wave,.017,wind*life);
 // The shadow breaks into curved black quills and ivory splinters as the wrist opens.
 if(t>.92){
  float k=sat((t-.92)/1.44);
  float2 fly=q-float2(.04*sin(8.*k),.36*k*k);
  float angle=atan(fly.y,fly.x+.00001)+.21*k;
  float index=floor(angle*2.54648+.5);
  float h=.5+.5*cos(index*13.873+seed);
  float2 petal=foldV(fly,16.,.21*k);
  float radius=(.54+.53*h)*(.18+.82*(1.-pow(1.-k,3.8)));
  float2 flake=turn(petal-float2(radius,0.),k*(3.+h*5.)+index*3.);
  float mask=smoothstep(.01,.19,k)*(1.-smoothstep(.65,1.,k));
  if(mod(index,2.)<.5){
   float shaft=flake.y+.75*flake.x*flake.x;
   float tip=sat(abs(flake.x)/.126);
   float width=.036*(1.-tip*tip)*(.8+.19*sin(204.*(flake.x-abs(shaft))));
   float edge=max(abs(shaft)-width,abs(flake.x)-.126);
   col=atop(coat(ink,mask*(1.-smoothstep(-.004,.003,edge))),col);
   col+=glow(dye,ridge(edge,.004)*mask*.73+ridge(shaft,.003)*mask*(1.-tip)*.8);
  }else{
   float chip=abs(flake.y)+.27*abs(flake.x)-.013;
   col+=glow(float3(1.,.90,.69),mask*ridge(chip,.007));
  }
 }
`,branches('wind*(1.-smoothstep(.04,.31,v))','life*.55*(1.-reach)')+scatter(23,.52)+flareUp);

// Hero silhouettes for the fast reactions and the two shadow-step endpoints.
function escutcheon(holy){return spell(`
 float2 x=float2(abs(q.x),q.y)/(.64+.36*wind+.065*reach);
 float side=max(x.x-.63+.13*sq(x.y+.32),-.75+.38*x.x-x.y);
 float tip=x.y-.85+1.68*sq(x.x);
 float edge=max(tip,side);
 float sweep=ridge(x.y-.41*x.x+1.12-2.57*p,.11);
 float f=.5+.5*cos(24.*x.x+12.*x.y+3.*t);
 float3 field=mix(ink,dye,.18+.31*f+.37*sweep);
 col=coat(field,(1.-smoothstep(-.02,.04,edge))*(.28+.34*sweep));
 col+=beamV(dye,edge,.021,1.)+beamV(lit,edge+.082,.008,.79);
 col+=glow(lit,sweep*ridge(edge,.23)*.9);
 ${holy?`float2 h=foldV(q,4.,0.);
 col+=beamV(gold,segV(h,float2(.0),float2(.24,0.)),.035,.85);
 col+=gemV(q,.087,.134,lit,t);
 float feather=abs(fract((x.y-.5*x.x)*5.)-.5);
 col+=glow(gold,ridge(feather,.055)*smoothstep(.58,.68,x.x)*(1.-smoothstep(.67,1.,r)));`:
 `float2 s=foldV(q,6.,.41*t);
 col+=beamV(lit,s.x-.32,.012,.67)+glow(dye,starV(q/.95)*life);
 col+=beamV(dye,r-wave,.016,life);`}
`,dust);}
figures.aegis=escutcheon(true);
figures.parry=escutcheon(false);
figures.prison=spell(`
 float2 x=float2(abs(q.x),q.y);
 float stretch=.72*(1.-wind);
 float y=x.y+.7*x.x-.28-stretch;
 float z=x.y-.7*x.x+.28+stretch;
 float u=fract(x.x*3.97+.39+wind)-.5;
 float m=min(abs(y),abs(z));
 float link=length(float2(u*.183,m))-.058;
 float vis=1.-smoothstep(.69,.94,r);
 col=coat(ink,ridge(link,.039)*vis);
 col+=beamV(dye,link,.012,vis)+glow(lit,ridge(link,.008)*vis*step(.0,u));
 float2 gate=foldV(q,6.,.52);
 col+=beamV(dye,gate.x-.71,.012,.89);
 col+=gemV(q,.16,.22,dye,t)*wind;
 col+=glow(lit,starV((gate-float2(.71,0))/.49));
`,scatter(13));
function veil(go){return spell(`
 float k=${go?'1.-wind':'reach'};
 float2 x=turn(q,.21);
 x.x/=.25+.75*k;
 float f=cloud(x*4.4+float2(0.,2.*t));
 float n=cloud(x*9.+f*3.+seed);
 float rim=length(x)-.76+.31*(n-.5);
 float alpha=(1.-smoothstep(-.04,.12,rim));
 col=coat(mix(float3(.017,.014,.032),ink,.9*f),alpha*.97);
 col+=glow(dye,ridge(rim,.055)*(.31+.86*f)+ridge(rim,.17)*f*.29);
 col+=beamV(lit,x.x+.069*(n-.5),.008,alpha*(1.-k));
 col+=glow(lit,salt(x*5.+float2(seed,t*3.),.19)*ridge(rim,.26));
 col+=glow(violet,starV(float2(q.x*4.,q.y*.38)/.91)*burst);
`);}
figures.vanish=veil(true);
figures.veil=veil(false);
figures.eclipse=spell(`
 float d=.29+.42*wind-.26*reach;
 float2 swirl=turn(q,r*2.-t*.62);
 float f=cloud(swirl*5.+seed),n=cloud(swirl*9.+f*3.+t);
 float edge=r-d;
 float power=ridge(edge-.26*(f-.41)-.16*(n-.5),.16);
 col+=glow(violet,power*(.3+.81*n));
 col+=glow(float3(1.,.23,.56),ridge(edge,.12)*.88);
 col=atop(coat(float3(.017,.009,.048),1.-smoothstep(-.027,0.,edge)),col);
 col+=beamV(lit,edge,.012,.84);
 float2 flareQ=turn(q,t*.84)-float2(d,0.);
 col+=glow(lit,starV(flareQ/.81)*1.25);
 col+=glow(dye,ridge(flareQ.y,.012)*ridge(flareQ.x,.43)*.74);
`,dust);

// Token-relative, continuous surfaces. Keep the centre clear of persistent FX.
const rim=(count,body,rad=1.09,speed=.38)=>`
 if(r>1.61||r<.61)return float4(0);
 float g=.5+.5*cos(t*2.7),turning=${speed.toFixed(2)}*t;
 float d=r-${rad.toFixed(2)};
 float2 x=foldV(q,${count}.,turning),y=x-float2(${rad.toFixed(2)},0.);
 float4 col=glow(dye,ridge(d,.156)*(.21+.06*g));
 ${body}
 return lumen(col)*smoothstep(.64,.94,r)*(1.-smoothstep(1.33,1.59,r));`;
const line=`col+=beamV(dye,d,.014,.63);`;
const gems=`col+=gemV(y,.155,.069,dye,t);`;
const sparkle=`col+=glow(lit,starV(y/.55)*(.67+.24*g));`;
const dial=`col+=glow(lit,ticksV(r,a+turning,1.22,48.,.093)*.76);`;
const smoke=`float f=cloud(turn(q,.38*t)*4.+seed);
 col+=coat(ink,ridge(d+.49*(f-.52),.096)*.89);
 col+=beamV(dye,d+.36*(f-.5),.018,.66);`;
const shock=`float u=.132*channel(a*6.+seed,t*4.)+.049*channel(a*21.+seed,t*5.);
 col+=beamV(dye,d+u,.014,.86);`;
const arc=`col+=beamV(dye,x.x-1.,.011,.75);`;
const stones=`float2 z=float2(y.x,abs(y.y));
 float cut=max(abs(z.x),z.y*.46+.19*abs(z.x))-.123;
 float facet=sat(.49+2.7*z.x-.9*z.y+.21*cos(t+7.*a));
 col=atop(coat(mix(ink,dye,facet),1.-smoothstep(-.01,.012,cut)),col);
 col+=beamV(lit,cut,.009,.59)+glow(dye,ridge(z.x-z.y*.29,.013)*step(cut,0.));`;
export const regents={
 trance:`return clockV(q/.66,t,.3);`,
 lettersLost:`float2 v=turn(q,.24*sin(t));float2 z=float2(abs(v.x)-.225,v.y+.067*cos(t*1.7));
 return lumen(beamV(dye,runeV(z,1.21),.017,1.)+beamV(lit,abs(v.x)-.43*abs(v.y),.012,ridge(r,.26))); `,
 webbed:rim(9,arc+`col+=beamV(dye,x.y,.012,.88)+beamV(lit,x.x-.89,.009,.73);`+sparkle,1.10,.09),
 sanctuary:rim(8,line+arc+sparkle,1.11,.23),
 scripture:rim(9,line+`col+=beamV(lit,runeV(y,.99),.011,.87);`,1.15,-.28),
 umbra:rim(3,smoke+sparkle),hexed:rim(5,arc+smoke+gems,1.16,-.32),
 faith:rim(6,arc+line+gems,1.13,.18),night:rim(7,smoke+dial,1.10,-.18),
 bound:rim(6,arc+`float u=length(float2(y.x,y.y*.41))-.103;col+=beamV(lit,u,.016,.8)+beamV(dye,length(float2(y.x,(abs(y.y)-.48)*.35))-.105,.026,.81);`,1.08,.087),
 dragon:rim(9,arc+`col+=beamV(dye,y.x+abs(y.y)*.65,.015,.85);`+sparkle,1.24,.32),
 arcane:rim(6,arc+dial+gems),basalt:rim(10,stones,1.12,.14),
 screen:rim(6,arc+`col+=beamV(lit,x.x-1.11,.009,.61*g);`+sparkle,1.11,-.18),
 blessed:rim(4,line+dial+sparkle,1.11,.47),
 ring:'q*=knobs.x;r*=knobs.x;'+rim(2,smoke+sparkle,1.06,-.31),
 paralysis:rim(5,shock+line+gems),
 crown:`float2 v=float2(abs(q.x),q.y+.074*sin(t*2.));
 float side=segV(v,float2(.38,.17),float2(.55,-.24));
 float rim=segV(v,float2(0.,-.32),float2(.29,.034));
 float tip=segV(v,float2(.29,.034),float2(.55,-.24));
 float base=segV(v,float2(.0,.17),float2(.38,.17));
 return lumen(beamV(dye,min(min(side,rim),min(tip,base)),.021,1.)+glow(lit,starV((v-float2(.0,-.29))/.48)));`,
 dazed:`float2 u=float2(q.x,3.8*q.y);float2 x=foldV(u,3.,-t*2.8);
 float h=length(x)-.67;
 return lumen(glow(dye,ridge(h,.047)*.74)+glow(lit,starV((x-float2(.66,0.))*float2(1.9,.61))));`,
 lighthouse:`
 float2 u=q+float2(0.,knobs.x*1.03+.032*sin(t*2.1));
 float2 x=foldV(q,8.,.32*t);
 float f=.5+.5*cos(8.*a+t*2.56);
 float4 col=glow(dye,(.13+.14*f)*exp(-r*r*3.7)+ridge(x.y,.024)*ridge(r,.42)*.26);
 col+=glow(lit,ticksV(r,a-.36*t,.77,60.,.034)*.49+ridge(r-.74,.002)*.33);
 col+=glow(lit,salt(q*9.+float2(seed,.63*t),.14)*.76);
 col+=gemV(u,.078,.147,dye,t)+glow(lit,starV(u/.45)*.55);
 return lumen(col)*(1.-smoothstep(.81,1.04,r));`,
};
export function illustration(kind,school){
 if(['surge','scales','wyrm','sentence'].includes(kind))return element(kind,school);
 return figures[kind]||regents[kind];
}
