// All pigment comes from the spell palette. Local frames are normalised to the token or beam width.
export const occultBodies = {
  // A hot filament carried by a much wider red corona; two ragged strands overtake the core.
  bloodRay: `float x=dot(q,axis)+.5*knobs.x, y=dot(q,float2(-axis.y,axis.x));
    float u=x/max(.01,knobs.x), head=smoothstep(0.,knobs.z,p);
    float gate=smoothstep(-.025,.012,u)*(1.-smoothstep(head-.018,head+.018,u));
    if(gate<.001 || abs(y)>4.)return float4(0);
    float w=sin(3.14159*sat(u)), curl=sin(x*.65-t*17.), roll=channel(x*.45+seed,t*6.);
    float d=y-w*(.27*roll+.14*curl), cord=w*(.68+.32*roll)*curl;
    float jacket=ridge(abs(d)-.87-.17*roll,.26), vein=ridge(d-cord,.10)+.55*ridge(d+cord,.12);
    float4 c=coat(ink,gate*.48*ridge(d,1.65));
    c=atop(coat(dye,gate*(.93*ridge(d,1.22)+.63*jacket)),c);
    return atop(coat(lit,gate*(.98*ridge(d,.24)+.53*vein)),c);`,
  // Discrete elliptical collars run down a thin steady ray, unlike the warlock's plasma.
  gazeRay: `float x=dot(q,axis)+.5*knobs.x, y=dot(q,float2(-axis.y,axis.x));
    float u=x/max(.01,knobs.x), head=smoothstep(0.,knobs.z,p);
    float gate=smoothstep(-.02,.015,u)*(1.-smoothstep(head-.018,head+.018,u));
    if(gate<.001 || abs(y)>4.)return float4(0);
    float cycle=fract(x*.19-t*2.2)-.5;
    float collar=ridge(length(float2(cycle*5.5,y*.76))-.83,.085);
    float spine=ridge(y,.18), sheaf=ridge(abs(y)-.38-.13*cos(x*.7-t*7.),.09);
    return atop(coat(lit,gate*(spine+.78*collar)),coat(dye,gate*(.85*ridge(y,1.06)+.56*sheaf+.30*collar)));`,
  iris: `float open=smoothstep(0.,.30,p)*(1.-.70*smoothstep(.76,1.,p));
    float2 v=float2(q.x,q.y/(.18+.82*open));float lid=abs(v.y)+.49*v.x*v.x-.49;
    float inside=1.-smoothstep(-.012,.014,lid);float d=length(v);
    float iris=ridge(d-.34,.037)+.50*ridge(d-.26,.023);
    float spokes=.22+.78*pow(.5+.5*cos(26.*atan(v.y,v.x+.0001)+t*.8),3.);
    float slit=length(v*float2(4.5,1.))-.28;
    float4 eye=atop(coat(ink,(1.-smoothstep(-.01,.012,slit))*.98),coat(mix(dye,lit,.30+.46*spokes),inside*(.42+.48*(1.-smoothstep(.29,.34,d)))));
    return atop(coat(lit,inside*(iris+ridge(slit,.011)*.55)+ridge(lid,.019)),atop(eye,coat(dye,.55*ridge(lid,.085))));`,
  // Four linked fetters; their anchors tighten and then remain still, leaving the token's face legible.
  fetters: `float seat=smoothstep(0.,.70,p), rad=1.13-.18*seat;
    float2 v=abs(turn(q,.7854));float x=max(v.x,v.y), y=min(v.x,v.y);
    float lane=y-(1.-seat)*.09*sin(x*11.);float gate=smoothstep(.39,.51,x)*(1.-smoothstep(rad,rad+.04,x));
    float u=(x-.46)*11.3;float cell=fract(u)-.5;
    float link=ridge(length(float2(cell*.20,lane*(1.+.78*mod(floor(u),2.))))-.065,.014)*gate;
    float anchorD=abs(x-rad)+abs(y)-.085;float rim=ridge(r-.78,.016)*(.30+.58*pow(.5+.5*cos(4.*a+3.14),6.));
    float sweep=.48+.52*pow(.5+.5*cos(x*8.-t*2.),4.);
    return atop(coat(lit,link*(.62+.38*sweep)+ridge(anchorD,.017)+rim*.53),coat(dye,gate*ridge(lane,.082)*.65+.63*ridge(anchorD,.045)+rim*.80));`,
  // Broken concentric thought lines: the halves shear in opposite directions around a jagged seam.
  mindSplit: `float2 v=turn(q,-.26);float cut=.085*abs(fract(v.y*2.4+.17)-.5)*4.-.077;
    float side=step(cut,v.x)*2.-1.;float open=smoothstep(.22,.66,p);
    float2 h=v-float2(side*.25*open,-side*.17*open);float rr=length(h);
    float halfMask=smoothstep(-.025,.012,side*(h.x-cut));
    float bend=atan(h.y,h.x+.0001);float line=abs(fract(rr*3.8+.18*sin(3.*bend+rr*3.-t*.7))-.5);
    float rings=(ridge(line,.052)+.45*ridge(rr-.75,.022))*(1.-smoothstep(.65,.86,rr))*halfMask;
    float slit=ridge(h.x-cut,.029)*(1.-smoothstep(.48,.80,abs(h.y)))*halfMask;
    float spark=ridge(v.x-cut,.018)*exp(-6.*abs(p-.39))*(1.-smoothstep(.51,.93,abs(v.y)));
    return atop(coat(lit,.88*slit+.9*spark+.45*rings),coat(mix(dye,lit,.28*step(0.,side)),rings*.95+slit*.55+.22*exp(-rr*rr*4.)*halfMask));`,
};
