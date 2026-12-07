// Eldritch Blast, BG3-style (fx 1.24.0, red since 1.24.1). Three plates, all colour from the spell palette (dye / lit / ink):
//  * eldritchCharge — a vortex in the warlock's hand: spiral arms rush inward, a hot core swells, flare at launch;
//  * eldritchBolt   — one item per beam: a fast head with a braided, crackling tail that dissipates into smoke;
//  * eldritchImpact — flash, a ragged shockwave, shards sprayed along the beam, arcs on the token rim, a swirl of smoke.
// Light is layered with glow() (bright colour, small alpha) and smoke with coat() (ordinary paint under the light);
// every plate ends with lumen(), so the result is a valid premultiplied colour on any Skia version.
// `acc` is the hot red between dye and lit (1.24.1; the violet of 1.24.0 used +float3(.25,-.05,.05)); time-stepped noise (tq) makes the crackle flicker per frame.
export const eldritchBodies = {
  eldritchCharge: `float3 acc=sat3(dye*1.25+float3(.22,0.,0.));
    float g=1.-.72*pow(p,1.3);float2 v=q/max(.22,g);float rv=length(v),av=atan(v.y,v.x+.00001);
    float sp=av*3.+log(max(rv,.04))*4.6+t*15.;
    float shell=smoothstep(.10,.32,rv)*(1.-smoothstep(.72,1.06,rv));
    float arm=ridge(sin(sp),.42)*shell, edge=ridge(sin(sp),.11)*shell;
    float n=cloud(v*3.1+float2(t*2.6,seed));
    float4 c=coat(ink,(1.-smoothstep(.30,1.05,rv))*(.42+.25*n)*smoothstep(0.,.25,p));
    c=atop(coat(mix(dye,acc,.35*n),arm*(.50+.55*n)),c);
    c=atop(glow(acc,edge*(.75+.5*n)),c);
    float motes=salt(float2(av*3.8,(rv+t*3.2)*5.2),.22)*(1.-smoothstep(.35,1.05,rv))*smoothstep(.12,.3,rv);
    c=atop(glow(lit,motes*1.1),c);
    float tq=floor(t*30.);float jr=(.30+.10*(noiseF(float2(a*5.+seed,tq*.83))-.5))*(.55+.55*p);
    float crack=ridge(r-jr,.018)*step(.45,hash(float2(floor(a*2.4+seed),tq)))*smoothstep(.15,.45,p);
    c=atop(glow(lit,crack*1.2),c);
    float cr=.10+.26*p;c=atop(glow(acc,exp(-r/(cr*1.35))*(.55+.65*p)),c);
    c=atop(glow(lit,exp(-sq(r/cr)*2.2)*(.9+1.3*p)),c);
    float launch=smoothstep(.66,.80,p)*(1.-smoothstep(.82,1.,p));
    return lumen(atop(glow(lit,flare(q*1.05)*launch*1.5),c)*(1.-smoothstep(1.,1.32,max(abs(q.x),abs(q.y)))));`,

  eldritchBolt: `float3 acc=sat3(dye*1.25+float3(.22,0.,0.));
    float L=knobs.x,x=dot(q,axis)+.5*L,y=dot(q,float2(-axis.y,axis.x));
    if(abs(y)>3.4||x<-2.6||x>L+2.6)return float4(0);
    float arrive=max(.05,knobs.z),k=sat(p/arrive),after=sat((p-arrive)/max(.02,1.-arrive));
    float hx=L*k,behind=hx-x,tail=5.2+.18*L;
    float taper=exp(-max(0.,behind)/tail),fade=sq(1.-after);
    float scar=.30*sq(1.-after)*smoothstep(-.2,.6,x)*(1.-smoothstep(L-.4,L+.3,x))*step(.5,k);
    float env=(taper*fade+scar)*smoothstep(-.25,.18,behind)*smoothstep(-1.,.0,x);
    float flow=cloud(float2(x*1.25+t*9.5,y*1.7+seed));
    float puff=cloud(float2(x*.55+t*2.2,y*.9-seed));
    float smokeW=.80+.50*(1.-taper)+1.15*after;
    float4 c=coat(ink,env*exp(-sq(y/smokeW))*(.62+.85*(puff-.45))*(.9+.5*after));
    c=atop(glow(mix(dye,acc,.5),env*exp(-sq(y/(.95*(.55+.45*taper)+.3*after)))*(.42+.30*flow)*(1.-.55*after)),c);
    float corW=.62*(.55+.45*taper)+.25*after;
    c=atop(coat(mix(dye,acc,.30*flow),env*exp(-sq(y/corW))*(.62+.40*flow)*(1.-.5*after)),c);
    float ph=x*2.0-t*27.+seed,amp=.55*(.35+.65*taper)+.30*after,th=.06+.07*taper;
    float s1=ridge(y-amp*sin(ph),th)*(.50+.50*cos(ph)),s2=ridge(y+amp*sin(ph),th)*(.50-.50*cos(ph));
    c=atop(glow(acc,env*(s1+s2)*1.15),c);c=atop(glow(lit,env*(ridge(y-amp*sin(ph),th*.35)*(.5+.5*cos(ph))+ridge(y+amp*sin(ph),th*.35)*(.5-.5*cos(ph)))*.8),c);
    float tq=floor(t*30.);
    float j1=channel(x*2.7+seed,tq*.71)*.55+channel(x*6.9+seed*2.,tq*1.37)*.28+channel(x*15.3+seed,tq*2.11)*.14;
    float j2=channel(x*3.3-seed,tq*.93)*.55+channel(x*8.1-seed,tq*1.71)*.30;
    float g1=step(.38,hash(float2(floor(x*.85+seed),tq))),g2=step(.55,hash(float2(floor(x*.7-seed),tq+7.)));
    float spread=knobs.y*(.65+.9*taper)+.2*after;
    float arc=ridge(y-j1*spread,.022)*g1+ridge(y+.25*spread-j2*spread,.018)*g2;
    c=atop(glow(lit,env*arc*(1.25-.6*after)),c);
    c=atop(glow(acc,env*(ridge(y-j1*spread,.10)*g1)*.45),c);
    float core=ridge(y,.085+.10*taper)*(.78+.22*channel(x*2.1+seed,t*22.))*(1.-.75*after);
    c=atop(glow(acc,env*ridge(y,.22+.18*taper)*(1.-.6*after)*.9),c);c=atop(glow(lit,env*core*1.8),c);
    float sparks=salt(float2(x*1.9+t*5.+.37*y,y*2.1+sign(y)*t*3.4+seed),.15)*step(.62,noiseF(float2(x*1.3+seed,y*1.9+t*3.)))*exp(-sq(y*.9))*step(.25,behind)*(taper*fade+.4*after*(1.-after));
    c=atop(glow(lit,sparks*1.4),c);
    float headOn=sat(1.-after*2.6)*smoothstep(-.01,.04,p);
    float2 hq=float2(x-hx,y);float hd=length(hq*float2(.72,1.));float ha=atan(hq.y,hq.x+.00001);
    float swirl=ridge(sin(ha*3.+hd*10.-t*34.),.35)*exp(-hd*2.6);
    c=atop(glow(acc,(exp(-hd*2.1)*1.05+swirl*.75)*headOn),c);
    c=atop(glow(lit,(exp(-hd*hd*10.)*2.0+flare(hq*1.15)*.85)*headOn),c);
    float muzzle=exp(-length(float2(x*.85,y))*2.3)*exp(-p*6.5)*smoothstep(0.,.03,p);
    return lumen(atop(glow(lit,muzzle*1.6),atop(glow(acc,muzzle*1.1),c)));`,

  eldritchImpact: `float3 acc=sat3(dye*1.25+float3(.22,0.,0.));
    float miss=knobs.x,tok=knobs.z,power=1.-.65*miss;
    float2 v=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x)));
    float e=1.-pow(1.-p,3.),tq=floor(t*30.);
    float sw=cloud(turn(q,t*1.7+r*1.4)*2.5+seed);
    float smokeR=(.45+.75*e)*(1.-.35*miss);
    float smoke=(1.-smoothstep(smokeR*.45,smokeR*1.08,r+.28*(sw-.5)))*smoothstep(.04,.30,p)*(1.-smoothstep(.50,1.,p));
    float4 c=coat(mix(ink,dye,.18+.40*sw),smoke*(.42+.55*sw)*power);
    float swirlArm=ridge(sin(a*3.-r*6.+t*9.+sw*3.),.30)*smoke;
    c=atop(glow(acc,swirlArm*.55*power),c);
    float R1=.22+1.10*e,rr=r+.07*(noiseF(float2(a*3.+seed,t*4.))-.5);
    float brk=.45+.55*noiseF(float2(a*4.+seed,p*3.));
    float ring=ridge(rr-R1,.035+.08*p)*pow(1.-p,2.8)*brk*(1.-miss);
    c=atop(glow(acc,ring*1.25),c);c=atop(glow(lit,ridge(rr-R1,.012)*pow(1.-p,3.5)*brk*(1.-miss)*1.3),c);
    float lanes=13.,lane=floor((a+3.14159)*lanes/6.28318),h=hash(float2(lane,seed));
    float la=(lane+.5)*6.28318/lanes-3.14159+(h-.5)*.28;
    float fwd=.5+.5*cos(la-atan(axis.y,axis.x+.00001));
    float2 s=turn(q,-la);float reach=(.20+(.85+.65*h)*e*(.55+.85*fwd))*(1.-.45*miss),len=.16+.38*h;
    float lf=fract((a+3.14159)*lanes/6.28318),along=sat((s.x-(reach-len))/len);
    float shard=ridge(s.y,(.006+.020*along)*(1.3-.5*p))*smoothstep(0.,.9,along)*(1.-smoothstep(.96,1.,along))*step(0.,s.x)*smoothstep(0.,.3,lf)*(1.-smoothstep(.7,1.,lf));
    c=atop(glow(mix(acc,lit,h),shard*pow(1.-p,1.4)*(.65+.6*h)*step(.18,h+.35*fwd)),c);
    float sp=salt(q*5.5+float2(seed,seed*.7),.16)*step(.55,noiseF(q*2.3+seed))*exp(-sq((r-.25-.95*e)/.28))*(1.-p);
    c=atop(glow(lit,sp*1.3*power),c);
    float jag=(noiseF(float2(a*5.+seed,tq*.9))-.5)*.22;
    float arcs=ridge(r-(tok+jag),.018)*step(.52,hash(float2(floor(a*2.6+seed),tq)))*(1.-smoothstep(.10,.34,p))*(1.-miss);
    c=atop(glow(lit,arcs*1.3),atop(glow(acc,ridge(r-(tok+jag),.07)*step(.52,hash(float2(floor(a*2.6+seed),tq)))*(1.-smoothstep(.10,.34,p))*(1.-miss)*.5),c));
    float fl=exp(-p*8.5)*power;
    c=atop(glow(acc,exp(-r*r*2.2)*fl*1.35),c);
    c=atop(glow(lit,(exp(-r*r*9.)*1.7+flare(v*float2(.85,1.3)*1.15)*1.2)*fl),c);
    return lumen(c*(1.-smoothstep(1.22,1.58,max(abs(q.x),abs(q.y)))));`,
};
