// All times here are scene seconds. SkSL works in units of the plate radius.
// Lens the surrounding tiles, then let the inner ring rebound or close over a void.
export const gravity=`uniform float2 size;uniform float3x3 view;uniform shader scene;uniform float3 focus;uniform float3 phase;
half4 main(float2 coord){
 float t=phase.y;float2 v=(coord-focus.xy)/max(1.,focus.z);
 float2 normal=(float3(coord,1.)*view).xy;
 if(dot(v,v)>1.65)return scene.eval(normal);
 float r=length(v),power=smoothstep(.15,4.86,t)*(1.-smoothstep(5.18,5.55,t));
 float ring=1.-exp(-4.3*max(0.,t-5.31));
 float repulse=exp(-abs(r-ring)*14.)*smoothstep(5.31,5.43,t)*(1.-smoothstep(5.58,6.58,t));
 float gate=1.-smoothstep(.76,1.25,r);
 float2 d=((.39*v+.26*float2(-v.y,v.x))*power*exp(-1.34*r*r)-.124*v*repulse)*gate;
 float2 uv=(float3(coord+focus.z*d,1.)*view).xy;
 half4 screen=scene.eval(clamp(uv,float2(.5),max(float2(.5),size-.5)));
 float value=max(screen.r,max(screen.g,screen.b));
 screen.rgb*=1.-power*gate*float3(.59,.51,.34)*(1.-smoothstep(.3,.95,value));
 return screen;
}`;

const along=`float x=dot(q,axis)+opt.x*.5,y=dot(q,float2(-axis.y,axis.x)),u=x/max(.001,opt.x);`;
const cone=`float x=dot(q,axis)+.5,y=dot(q,float2(-axis.y,axis.x));if(x<.0001||x>1.||abs(y)>x*.5)return float4(0);
 float v=2.*y/x;float rim=abs(v);float fade=(1.-smoothstep(.978,1.,rim))*(1.-smoothstep(.988,1.,x));`;
export const heavens={
 // The upper fingers split the original continuous beam into five luminous silk threads.
 warpSilk:along+`
 if(u<0.||u>1.||abs(y)>1.21)return float4(0);
 float front=smoothstep(.0,.176,p);float gate=1.-smoothstep(front-.01,front+.01,u);
 float fall=1.-smoothstep(.66,.97,p);
 float fan=(.18+.61*pow(1.-u,2.)+.085*sin(9.*u))*fall+.065;
 float4 c=coat(float3(.025,.16,.68),.52*exp(-sq(y/(.28+fan)))*gate);
 for(int i=0;i<5;i++){
   float k=float(i),theta=1.256637*k+u*13.2-t*4.25;
   float yy=fan*sin(theta)+.057*sin(u*20.+k*3.+t*3.)*sin(u*3.14159);
   float d=y-yy,z=.58+.41*cos(theta);
   float blaze=pow(.5+.5*cos(u*21.-t*13.+k*2.),18.);
   float3 tint=mix(float3(.09,.31,1.),float3(.13,1.,.96),.25*k);
   float g=ridge(d,.086);
   c=over(coat(tint,(.7*g+ridge(d,.024)+.39*ridge(d-.051,.007))*z),c);
   c=over(coat(ice,(ridge(d,.011)+g*blaze)*z),c);
 }
 return c*gate;`,
 // Convex contact front with scales that harden in its wake.
 dominion:cone+`
 float travel=length(float2(x,y));if(travel>1.)return float4(0);
 float front=(t-.65)/1.1;
 if(front<0.||travel>front+.08)return float4(0);
 float lag=front-travel,band=exp(-sq((lag-.07)/.21));
 float cell=hex(float2(x,y)*opt.x+float2(.18*band,.03*sin(14.*x)));
 float fractal=noise2(float2(travel*21.-t*2.,v*9.));
 float light=(.25+.75*fractal);
 float wake=band+.2*(1.-smoothstep(.12,1.,lag));
 float gate=smoothstep(-.05,.006,lag);
 float4 c=coat(float3(.023,.132,.49),.43*gate*wake);
 c=over(coat(float3(.068,.585,1.),ridge(lag,.045)*.89+gate*wake*(ridge(cell,.097)+.38*light)),c);
 float tower=ridge(fract(v*16.+.5)-.5,.034)*gate*band;
 float rimLight=ridge(lag,.005)+.52*ridge(lag-.03,.0018)+.73*ridge(lag-.087,.002);
 float arc=gate*ridge(cell,.027)*wake*(.6+.76*fractal);
 return over(coat(ice,arc+rimLight+.44*tower+ridge(rim-.958,.008)*gate),c)*fade;`,
 stainedGlass:cone+`
 float front=smoothstep(.08,.38,p);
 float vent=(1.-smoothstep(front-.05,front+.005,x))*smoothstep(.0,.039,x);
 float caustic=gas(float2(3.2*x-1.6*t,v*5.+sin(t*3.)*.45));
 float rays=.18+.69*pow(.5+.5*cos(v*24.+3.*caustic+t*.72),4.);
 float facets=abs(fract(v*8.+.5)-.5);
 float stripe=.18*ridge(facets,.045)+.24*rays+.17*caustic;
 float beat=exp(-sq((x-fract(1.38*t))/.085));
 float inner=exp(-abs(v)*5.1);
 float3 fire=mix(float3(.58,.006,.062),float3(1.,.22,.04),sat(.23+stripe+inner));
 float4 c=coat(fire,.38+stripe+.23*inner);
 c=over(coat(float3(1.,.49,.065),.53*inner+.42*beat*stripe+ridge(rim-.939,.031)+.58*ridge(x-.949,.015)),c);
 return over(coat(float3(1.,.91,.54),ridge(v,.039)+ridge(rim-.924,.008)+.61*ridge(facets,.021)*beat),c)*vent*fade;`,
 // A split in the sky. Each fleck follows its own radial path.
 galaxy:`
 if(r>1.22)return float4(0);
 float charge=smoothstep(.1,4.99,t),end=smoothstep(4.62,5.32,t);
 float z=r/(1.-.989*end);
 float rotA=a+.31*t+.66*log(max(z,.03));
 float2 nebula=rot(q,rotA*.54)*4.+float2(.14*t,.06*t);
 float h=gas(nebula);float band=1.-smoothstep(.44,1.06,z+.17*(h-.5));
 float inner=smoothstep(.047,.19,z)+smoothstep(1.2,3.8,t);
 band*=sat(inner);
 float4 c=coat(float3(.007,.012,.057),band*.77);
 float aurora=pow(.5+.5*cos(17.*rotA+6.*h),3.);
 c=over(coat(mix(float3(.12,.059,.42),float3(.04,.44,1.),h),band*(.16+.77*h)*(.29+.71*aurora)),c);
 float2 star=rot(q,.07*t+.21*log(max(.035,r)))*46.;
 float id=hash(floor(star)),sky=length(fract(star)-.5);
 float light=step(.803,id)*ridge(sky,.038+.029*id)*(.58+.42*sin(t*4.+id*6.28));
 float glitter=2.1*light*band;
 for(int i=0;i<2;++i){
   float k=float(i);float phi=(a+.16*t+.14*k)*12.7324;
   float j=floor(phi),e=hash(float2(j+27.,k+4.));
   float wake=fract(e*31.+t*(.22+.33*e)+charge*1.1);
   float d=r-(1.-wake)*(1.-end)*(.95+.22*e);
   float w=(fract(phi)-.5)*r*.07854;
   glitter+=ridge(w,.0024)*ridge(d,.015+.07*charge)*smoothstep(.04,.18,wake);
 }
 return over(coat(ice,glitter*(1.-smoothstep(.78,1.18,r))),c);`,
 // Bent far side of the accretion disk, front passes in front of the black core.
 throat:`
 float ramp=smoothstep(.45,4.67,t),close=smoothstep(4.69,5.32,t);
 float radius=(.066+.449*ramp)*(1.-.99*close);
 float gate=1.-smoothstep(5.28,5.39,t);
 float2 v=rot(q,.23+.08*sin(.85*t));float z=r/radius;
 float dark=1.-smoothstep(.94,1.,z);
 float4 c=coat(float3(.001,.003,.012),dark*gate);
 float distort=sqrt(max(.0,1.-sq(v.x/(1.47*radius))))*smoothstep(-.07,.08,-v.y);
 float2 d=float2(v.x,v.y+distort*.86*radius);
 float ring=length(d*float2(1.,3.68))/radius;
 float film=atan(d.y*3.68,d.x+.00001);
 float turbulence=gas(float2(2.4*ring,film*1.48+t*2.7));
 float s=ridge(ring-1.8-.17*turbulence,.77);
 float thread=pow(.5+.5*sin(ring*38.+4.*film+12.*turbulence+t*2.),3.);
 float ringGate=smoothstep(.97,1.22,ring)*(1.-smoothstep(2.37,3.54,ring));
 float3 tint=mix(float3(.19,.21,.97),float3(.12,.88,1.),turbulence);
 float power=gate*(1.-smoothstep(1.27,1.68,r));float halo=ridge(z-1.,.15);
 c=over(coat(dye,power*(halo+ridge(z-1.13,.027)*.57)),c);
 c=over(coat(tint,power*ringGate*s*(.75+thread)),c);
 c=over(coat(ice,power*(ridge(z-1.,.025)+thread*s*ringGate*(.73+.39*turbulence))),c);
 float flash=exp(-sq((t-5.32)/.112));
 float after=t-5.32,fade=smoothstep(.02,.18,after)*(1.-smoothstep(.76,2.2,after));
 float scar=0.;
 if(after>0.&&opt.x>.5){
   float split=v.x+.022*zig(v.y*14.,seed)+.037*zig(v.y*4.,seed);
   scar=(ridge(split,.013)+.4*ridge(split,.11))*exp(-abs(v.y)*1.87);
   float shard=abs(split)+.032*zig(v.y*9.,seed+2.)-.18*abs(v.y);
   scar+=.86*ridge(shard,.009)*(1.-smoothstep(.19,.62,abs(v.y)));
 }
 float survivor=ridge(r-.48-.08*sin(4.*after),.012)+.48*ridge(hex(q*4.),.049)*(1.-smoothstep(.51,.68,r));
 float bits=opt.x>.5?scar:survivor;
 c=over(coat(opt.x>.5?dye:float3(1.,.69,.27),bits*fade+.74*flash*exp(-r*r*3.)),c);
 return over(coat(ice,flash*(glint(v*.62)*2.1+exp(-9.*r*r))+.57*bits*fade),c);`,
 // Six telltale survey brackets, never a counter for saves.
 survey:`
 if(r>1.15)return float4(0);
 float k=a+.28*t;float2 w=rot(q,-.0-floor(k*.95493+.5)*1.047198+.28*t);
 float mask=1.-smoothstep(.91,1.08,r);
 float honey=ridge(hex(rot(q,.11*t)*4.3),.038)*mask;
 float blip=pow(.5+.5*sin(7.*r-4.5*t),4.);
 float bracket=ridge(abs(w.y)-.084,.008)*smoothstep(.68,.77,w.x)*(1.-smoothstep(.89,.92,w.x));
 float arrow=ridge(w.x-.62-abs(w.y),.016)*(1.-smoothstep(.06,.12,abs(w.y)));
 float sight=ridge(r-.38,.009)*step(.35,fract(a*2.54648))+.55*ridge(r-.84,.006);
 float4 c=coat(dye,.36*honey+.21*blip*mask+.37*ridge(r-.74,.12)+sight);
 return over(coat(ice,bracket+arrow+blip*.51*honey+.76*sight),c);`,
 // Cut glass cables. Modes 0 pulse / 1 binding / 2 activation / 3 displaced arc.
 current:along+`
 if(u<0.||u>1.||abs(y)>1.46)return float4(0);
 float arch=sin(u*3.141593);float drift=sin(12.*u-t*4.);
 float spread=opt.y>2.5?1.09:opt.y>1.5?.71:opt.y>.5?.24:.19;
 float offset=opt.y>2.5?arch*.69:0.;
 float v=y-offset;
 float front=opt.y>.5&&opt.y<1.5?1.:smoothstep(0.,.39,p);
 float tail=opt.y>.5&&opt.y<1.5?0.:smoothstep(.53,1.02,p);
 float gate=(1.-smoothstep(front-.013,front+.01,u))*smoothstep(tail-.01,tail+.015,u);
 float zap=exp(-sq((u-fract(1.3*t))/.08));
 float4 c=coat(dye,.31*exp(-sq(v/.22)));
 for(int i=0;i<3;i++){
   float k=float(i);float w=v-.37*spread*arch*sin(u*10.+k*2.0944-t*3.6)-.043*arch*zig(u*11.,k+3.);
   float pulse=pow(.5+.5*cos(24.*u+k*3.-10.*t),8.);
   c=over(coat(dye,ridge(w,.067)*(.57+.43*pulse)),c);
   c=over(coat(ice,ridge(w,.014)*(.76+.23*drift)+ridge(w,.032)*pulse),c);
 }
 return over(coat(ice,ridge(v,.071)*zap),c)*gate;`
};
