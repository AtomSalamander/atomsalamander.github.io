// Compact, transparent materials for seals, bodies, tethers and terrain.
const orbit=`float2 v=rot(q,-.20*t);float theta=a-.20*t;float rr=length(v);
 float glow=ridge(rr-.81,.074);float grating=fract(10.1859*theta);
 float tick=step(grating,.16)*smoothstep(.72,.74,r)*(1.-smoothstep(.78,.79,r));
 float rings=ridge(rr-.82,.008)+.47*ridge(rr-.883,.0035)+tick;`;
export const sigils={
 // Narrow vertical fold, front and back edges travelling in opposite directions.
 passage:`float gate=opt.x<.5?1.-p:p;
 float2 v=rot(q,opt.y*.165);
 float s=max(.028,sin(3.141593*p));float2 w=v/float2(.075+.53*s,.28+.69*s);
 float d=length(w),k=atan(w.y,w.x+.001);
 float light=gas(rot(w,.8*d)*2.-t);
 float fil=sin(21.*d+3.*k+5.*light-7.*t);
 float4 c=coat(float3(.003,.011,.054),.91*(1.-smoothstep(.76,.88,d)));
 c=over(coat(dye,ridge(d-.81,.14)*1.3+.64*ridge(fil,.18)*ridge(d-.76,.3)),c);
 float shaft=exp(-abs(v.x)*21.-abs(v.y)*2.)*(.44+gate);
 float blade=ridge(abs(v.x)-(.26+.44*s)*(1.-sq(v.y)),.009)*(1.-smoothstep(.61,.91,abs(v.y)));
 return over(coat(ice,shaft+ridge(d-.845,.016)+.66*blade),c);`,
 // Hinged mental seal. The pupil tracks independently of the rotating bezel.
 witness:`
 if(r>1.17)return float4(0);
 float glass=abs(q.x)*.46+abs(q.y)*.87;
 float blink=.085+.915*smoothstep(.0,.075,abs(fract(.286*t)-.49));
 float2 v=q/float2(.71,.381*blink);
 float cut=abs(v.y)+v.x*v.x-1.;
 float gate=1.-smoothstep(-.02,.024,cut);
 float hexR=r*cos(mod(a+.524+.21*t,1.0472)-.524);
 float4 c=coat(float3(.003,.02,.08),.86*(1.-smoothstep(.69,.75,hexR)));
 float rays=pow(.5+.5*cos(24.*a+2.*t),12.);
 float rim=ridge(hexR-.74,.011)+ridge(hexR-.79,.004)+.71*ridge(r-.92,.04)*rays;
 c=over(coat(dye,rim+.53*ridge(cut,.24)),c);
 float2 iris=(q-float2(.129*sin(1.34*t),.013))/.322;float len=length(iris);
 float stria=sin(34.*atan(iris.y,iris.x+.001)+6.*len);
 c=over(coat(ice,gate),c);
 c=over(coat(mix(dye*.35,float3(.26,.94,1.),.55+.33*stria+.15*len),gate*(1.-smoothstep(.85,1.,len))),c);
 float pupil=1.-smoothstep(.0,.07,abs(iris.x)*4.8+sq(iris.y)-.62);
 c=over(coat(float3(.002,.011,.032),gate*pupil),c);
 return over(coat(ice,ridge(cut,.045)+.56*rim+gate*glint((iris+float2(.24,.39))*2.2)),c);`,
 tendon:`
 float x=dot(q,axis)+opt.x*.5,y=dot(q,float2(-axis.y,axis.x)),u=sat(x/max(.0001,opt.x));
 float contact=opt.y>0.?1.:smoothstep(.0,.57,p);
 if(opt.z<0.)contact*=1.-smoothstep(.6,.975,p);
 float stopAt=contact*opt.x;
 float z=sat(x/max(.005,stopAt)),leg=sin(z*3.14159);
 float swing=opt.y>0.?.17:.61;
 float off=leg*(swing+.19*sin(7.*z-t*5.));
 float v=y-off, pulse=cos(17.*z-8.*t);
 float plates=fract(x*4.6-.21*t);
 float width=(.157-.093*z)*(.84+.19*sin(3.14*plates));
 float h=v/width;float fade=step(0.,x)*step(x,stopAt);
 float val=sqrt(max(0.,1.-h*h));
 float3 bone=mix(float3(.033,.07,.17),float3(.74,.87,1.),sat(.63*val-h*.39+.16*sin(7.*h+z*2.7)));
 float4 c=coat(0.13*dye,fade*ridge(v,.25));
 c=over(coat(bone,fade*(1.-smoothstep(.9,1.05,abs(h)))),c);
 float vein=ridge(h-.48*sin(6.*z),.073)+.48*ridge(plates-.9,.049)*step(abs(h),1.);
 c=over(coat(dye,(.75+.25*pulse)*fade*vein),c);
 float2 b=float2(x-stopAt,y)/.26;float rr=length(b);
 c=over(coat(dye,ridge(rr-.86,.5)*.81),c);
 c=over(coat(mix(float3(.006,.084,.29),dye,sat(.64*rr-.31*b.y)),1.-smoothstep(.91,1.,rr)),c);
 return over(coat(ice,ridge(rr-.95,.043)+glint((b+float2(.28,.39))*1.12)+.87*ridge(rr-.43,.057)),c);`,
 cocoon:`
 float g=smoothstep(.0,.43,p);
 float y=q.y+.1;float2 v=float2(q.x,y*1.65);
 float th=atan(v.y,v.x+.0001);float d=length(v);
 float4 c=float4(0);
 for(int i=0;i<3;i++){
   float k=float(i);
   float path=d-.67-.119*sin(2.*th+t*1.58+2.0944*k);
   float power=.65+.35*sin(th*4.-t*3.+k);
   c=over(coat(dye,ridge(path,.088)*power),c);
   c=over(coat(ice,ridge(path,.015)*power),c);
 }
 return c*(.52+.48*g);`,
 // Copper or blue prism sent through the redirection field.
 pearl:`float2 v=rot(q,.8*t);float f=gas(3.*v-t);
 float glass=ridge(r-.48,.033);
 float4 c=coat(dye,exp(-r*r*3.7)+.63*glass);
 float lens=glint(v*.96)+.51*ridge(r-.37-f*.18,.023);
 return over(coat(ice,lens),c);`,
 // Engraved dial, reversing hands. opt.x = 1 for the held token, 2 for the break.
 chronos:orbit+`
 float run=opt.x<.5?1.-sq(1.-sat(p*1.32)):opt.x<1.5?t*.033:1.-p;
 float2 h=rot(q,1.57+run*5.59),m=rot(q,1.57+run*22.2);
 float minute=ridge(m.y,.008)*smoothstep(-.16,.0,m.x)*(1.-smoothstep(.57,.74,m.x));
 float hour=ridge(h.y,.019)*smoothstep(-.06,.02,h.x)*(1.-smoothstep(.32,.54,h.x));
 float helical=ridge(fract(a*1.90986+r*3.+run*5.)-.5,.094)*ridge(r-.66,.23);
 float ticks=ridge(fract(a*9.5493)-.5,.092)*ridge(r-.69,.054);
 float inlay=hour+minute+ticks+rings+ridge(r-.601,.005)+ridge(r-.06,.015);
 float4 c=coat(float3(.103,.037,.006),(.76-.48*step(.5,opt.x))*(1.-smoothstep(.69,.89,r)));
 c=over(coat(dye,.68*glow+.5*helical+inlay+glint(q*1.43)),c);
 return over(coat(float3(1.,.96,.79),.8*(minute+hour)+.28*inlay+ridge(r,.042)),c);`,
 // Four protocol signatures: twin mirrored planes, counterrotating tetrahedra,
 // a cut golden annulus and a decaying sound wave.
 cipher:orbit+`
 float4 c=coat(dye,glow*.52);
 float shape=0.,hot=0.;
 if(opt.x<.5){
   float2 x=abs(q);
   float filament=abs(x.x-.25-.26*x.y);
   shape=ridge(filament,.015)*(1.-smoothstep(.47,.59,x.y))+.78*ridge(abs(x.x-.12),.009)*step(x.y,.46);
   hot=ridge(abs(x.x-.41),.02)*ridge(x.y,.31);
 }else if(opt.x<1.5){
   float u=r*cos(mod(a+.42*t+1.0472,2.0944)-1.0472);
   float w=r*cos(mod(a-.42*t,2.0944)-1.0472);
   shape=ridge(u-.355,.008)+ridge(w-.355,.008);
   hot=pow(.5+.5*cos(6.*a+2.52*t),17.)*ridge(r-.674,.064);
 }else if(opt.x<2.5){
   float2 y=abs(rot(q,1.57*smoothstep(.23,.99,fract(.25*t))));
   shape=ridge(y.x-y.y*.6,.016)*step(y.y,.5)+ridge(y.y-.5,.014)*step(y.x,.38);
   hot=exp(-9.*y.x-4.*y.y);
 }else{
   float bar=floor(q.x*13.+.5)/13.;
   float shapeY=(.065+(.5+.48*sin(29.*bar+t*3.1))*.29)*(1.-abs(bar));
   shape=ridge(q.x-bar,.014)*step(abs(q.y),shapeY)*step(abs(q.x),.59)+ridge(q.x+q.y,.013)*step(r,.64);
   hot=ridge(q.y,.06)*smoothstep(.7,.95,r);
 }
 float halo=ridge(r-.61,.013)*step(.42,fract(3.81972*a+.215*t));
 c=over(coat(dye,shape+rings+halo+.23*hot),c);
 return over(coat(mix(dye,ice,.76),.63*shape+.43*rings+hot),c);`,
 // Waveform is damped by the expanding silence front.
 hush:`float front=1.-pow(1.-p,2.4);
 float d=r-front;if(d>.04)return float4(0);
 float norm=fract(a*38.19719);
 float bands=step(norm,.34)*ridge(d,.012+.025*noise2(float2(floor(76.*a),t*3.)));
 float4 c=coat(float3(.009,.058,.099),.28*step(d,0.)*(1.-p));
 c=over(coat(dye,.56*bands+.74*ridge(d,.026)+.43*ridge(d+.07,.003)),c);
 return over(coat(ice,.59*ridge(d,.00165)+.36*bands),c);`,
 // The emitter is a tilted ground ring, with travelling coils over the forming body.
 materialize:`
 float2 v=float2(q.x,q.y+.013);
 float h=.85-v.y;float u=sat(h*.56);
 float rim=length(float2(v.x,(v.y-.756)*3.54));
 float ring=ridge(rim-.61,.017)+.47*ridge(rim-.717,.009);
 float4 c=coat(dye,.57*ridge(rim-.55,.09)+.53*exp(-sq(v.x*2.4))*step(.0,h)*step(h,1.67));
 float f=0.;
 for(int i=0;i<4;i++){
   float phi=u*11.4+float(i)*1.5708-t*5.4;
   float x=v.x-sin(phi)*(.41+.23*sin(3.*u));
   f+=ridge(x,.013)*(.52+.48*cos(phi));
 }
 float gate=smoothstep(.0,.12,h)*(1.-smoothstep(1.47,1.86,h));
 float scan=ridge(v.y-.84+1.86*smoothstep(.14,.66,p),.026);
 float ray=pow(.5+.5*sin(22.*q.x+noise2(q*3.)*5.),9.)*exp(-2.2*abs(q.x));
 c=over(coat(dye,(f+ray*.5)*gate+.71*scan*exp(-sq(v.x))),c);
 return over(coat(ice,gate*(.81*f+.71*scan)+ring),c);`,
 // The barrier peels off in separate glass scales on impact.
 scales:orbit+`
 float z=sqrt(max(0.,1.-r*r));
 float2 f=rot(q/(.56+.51*z),t*.32);
 float cell=hex(f*5.3);
 float flare=exp(-sq((r-fract(t*1.49))/.17));
 float mask=1.-smoothstep(.84,1.,r);
 float4 c=coat(dye,mask*(.082+.33*flare+.42*ridge(cell,.048))+.5*glow);
 return over(coat(ice,mask*ridge(cell,.028)*(.39+.61*flare)+.51*rings+.4*glint((q+float2(.41,.44))*2.9)),c);`,
 // Bright spokes and focal cone of the overloaded key.
 breakup:`
 float k=floor(a*2.54648);float theta=(k+.5)*.3926991;
 float2 v=rot(q,-theta);float n=hash(float2(k,seed));
 float e=ridge(v.y-.012*zig(v.x*16.,k),.002+.008*sq(p));
 float beam=e*(1.-smoothstep(p*(.43+.58*n),p*(.52+.69*n),v.x))*smoothstep(.01,.17,r);
 float corona=ridge(r-.35+.115*p,.008)+.6*ridge(r-.41,.003);
 float4 c=coat(dye,beam+.41*exp(-3.4*r)+.49*corona);
 return over(coat(ice,.88*beam+glint(q/(.32+.54*p))*p+corona*.31),c);`,
 // An exposed, slowly pulsing relic without tendrils.
 heartLight:`float t0=fract(.61*t);
 float beat=exp(-sq((t0-.25)/.061))+.61*exp(-sq((t0-.45)/.055));
 float2 v=rot(q,.13*sin(1.6*t));
 float d=abs(v.x)+.54*abs(v.y);
 float facet=ridge(d-.422-.043*beat,.014)+.65*ridge(d-.56,.006);
 float pin=exp(-abs(v.x)*31.-abs(v.y)*1.9);
 float glare=glint(q*1.5);
 float4 c=coat(dye,.69*facet+.75*glare+pin*beat+ridge(r-.49,.29)*(.28+.26*beat));
 return over(coat(ice,.64*facet+beat*glare+.79*pin),c);`
};
