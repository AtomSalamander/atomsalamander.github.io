// Короткие эффекты 1.26. Движок по-прежнему обновляет только phase и положение.
// Прямые электрические сегменты с изломами по трём масштабам. Концы совпадают
// у ионизатора, возвратного удара и слабого послесвечения.
export const tempestLib=`
float fall(float a,float b,float x){return 1.-smoothstep(a,b,x);}
float halo(float d,float w){float v=d/w;return 1./(1.+v*v);}
float3 blackbody(float x){
 float3 v=mix(float3(.16,.018,.028),float3(.96,.11,.008),smoothstep(.0,.42,x));
 v=mix(v,float3(1.,.61,.086),smoothstep(.34,.78,x));
 return mix(v,float3(1.,.98,.82),smoothstep(.73,1.08,x));
}
float zig(float x,float k){
 float n=floor(x);return mix(hash(float2(n,k)),hash(float2(n+1.,k)),fract(x))*2.-1.;
}
float wire(float u,float len,float k) {
 float shape=.31*zig(u*1.72,k)+.116*zig(u*5.77,k+11.)+.056*zig(u*14.6,k+23.);
 return shape*smoothstep(.0,.49,min(u,len-u));
}
float debris(float2 v,float key,float speed,float span){
 float a=atan(v.y,v.x+.00001)+3.141593;
 float cell=floor(a*span/6.283185);
 float j=hash(float2(cell,key)),angle=(cell+.22+.56*j)*6.283185/span-3.141593;
 float2 b=turn(v,-angle);
 float offset=b.x-speed*(.35+.64*hash(float2(key,cell)));
 return halo(b.y,.003+.005*j)*halo(offset,.018+.043*j);
}
`;
export const tempestBodies={
  // The head is centred in a short moving rectangle, not a map-sized diagonal.
  sunSeed:`
   float2 v=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x)));
   v.x-=1.22;
   float x=-v.x,y=v.y,dist=length(v);
   float charge=knobs.y;
   float k=smoothstep(.0,charge,t);
   float travel=min(3.1,p*knobs.x);
   float plume=0.,hot=0.;
   if(x>-.24 && x<travel+.18 && abs(y)<.66){
    float2 uv=float2(x*2.7-t*9.,y*6.4);
    float n=cloud(uv+seed);
    float curve=abs(y+.21*(n-.5)+.055*sin(7.*x-11.*t));
    float tail=fall(.0,travel+.17,x)*smoothstep(-.22,.0,x);
    plume=tail*halo(curve,.12+.12*n);
    hot=tail*halo(curve,.029+.034*n);
    hot+=salt(float2(uv.x*2.,uv.y*1.5),.136)*tail;
   }
   float angle=atan(v.y,v.x+.00001);
   float focus=fall(charge,charge+.16,t);
   float ring=dist-.16-.51*(1.-k);
   float spirals=halo(sin(3.*angle+dist*7.-t*9.),.18)*halo(ring,.17);
   float3 c=float3(1.,.26,.012)*(1.12*plume+halo(dist,.31)+focus*(spirals+halo(ring,.024)));
   c+=float3(1.,.88,.5)*(hot+1.6*halo(dist,.11)+flare(v*1.6));
   float edge=fall(.73,.97,length(float2(max(0.,-x),y)))*fall(2.56,3.22,x);
   return lumen(float4(c,0.))*edge;
  `,
  // Expanding shell with a rolling torus. Flow is sampled in material space,
  // then perturbed by elevation so the ridges of the flame curl behind the smoke.
  furnace:`
   if(r>1.31)return float4(0);
   float grow=.036+.93*(1.-exp(-5.65*t));
   float wave=1.-exp(-8.1*t);
   float front=r-wave;
   float3 blast=float3(1.,.56,.16)*(halo(front,.009)+.38*halo(front+.021,.046))*fall(.18,.93,t);
   float pop=exp(-6.3*t)*(2.2*halo(r,.23)+halo(q.y,.008)*halo(q.x,.59));
   blast+=float3(1.,.89,.59)*pop;
   float2 pos=q+float2(-.063*t,.093*t*t/(1.+t*.42));
   float2 v=pos/grow;
   float d=length(v);
   float4 gas=float4(0.);
   if(d<1.46){
    float2 dir=v/max(d,.37);
    float2 uv=turn(v,.14*t)*3.35+seed;
    float f=cloud(uv+float2(.18*t,.58*t));
    float n=cloud(uv*2.8+1.87*f+float2(.56*t,.0));
    float edge=1.-d+.37*(f-.5)+.24*(n-.5)+.07*cos(a*8.+4.*n);
    float z=sqrt(sat(edge));
    float fold=sin(9.*d-4.*t+3.*f)*.38;
    // Convex lobes, each rolled independently about a local centre.
    float2 tile=uv*.86+float2(f,.64*t);
    float2 hub=floor(tile);
    float2 local=fract(tile)-.5;
    float cap=sqrt(sat(1.-5.4*dot(local,local)));
    float2 eddy=turn(local,.72*t+hash(hub)*6.28)*cap;
    float2 flow=uv*1.57+dir*(.82*z+.67*fold)+float2(n*1.43,t*1.04)+eddy*1.27;
    float curl=cloud(flow);
    float grain=cloud(flow*3.1+float2(t,2.4*curl));
    float ridgeK=1.-abs(2.*curl-1.);
    float rim=halo(edge-.025,.054);
    float pocket=1.04*(curl-.53)+.85*(n-.46)+.47*(grain-.48)+.16*fold+.21*cap;
    pocket+=.15*(ridgeK-.61);
    float temp=.993-.64*t+.13*v.y+.16*z-.27*d+pocket;
    float light=sat(.19+.23*z+.22*v.y+.47*curl+.35*(grain-.47));
    float3 coal=mix(float3(.047,.031,.053),float3(.48,.375,.34),light);
    float3 b=blackbody(temp);
    float3 tone=mix(coal,b,smoothstep(.024,.39,temp));
    tone+=float3(.54,.117,.009)*(rim+.37*ridgeK)*fall(.34,1.54,t);
    float fire=smoothstep(-.082,.18,edge)*smoothstep(.0,.067,t);
    float thin=fall(.74,3.27,t)*(.94-.43*smoothstep(.72,1.65,t));
    gas=coat(tone,thin*fire*fall(1.13,1.39,d));
    blast+=float3(1.,.26,.008)*halo(edge,.061)*fall(.27,1.08,t)*.53;
   }
   float2 dust=q+float2(0.,.37*t-.36*t*t);
   if(t<1.45)blast+=float3(1.,.62,.12)*debris(dust,seed,t*2.7/(1.+t*.92),55.)*fall(.32,1.44,t);
   float2 ash=pos*15.+float2(.36*sin(q.y*13.+t*3.),t*3.76);
   float speck=salt(ash,.124)*smoothstep(.24,.56,t)*fall(1.07,3.32,t)*fall(.48,1.13,length(pos));
   blast+=float3(1.,.63,.19)*speck;
   blast+=float3(.68,.093,.008)*halo(r-grow,.135)*fall(.34,1.09,t);
   return lumen(gas+float4(blast,0.))*fall(1.03,1.295,r);
  `,
  // Time passes along the line. Two bright return strokes illuminate the
  // same channel, followed by a faint, drifting ion trail.
  fulgur:`
   float L=knobs.x;
   float x=dot(q,axis)+L*.5,y=dot(q,float2(-axis.y,axis.x));
   float u=clamp(x,0.,L),off=x-u;
   float dist=length(float2(off,y));
   if(dist>1.39)return float4(0);
   float src=length(float2(x,y)),dst=length(float2(x-L,y));
   float gather=smoothstep(.0,.36,t)*fall(.36,.67,t);
   float3 blue=float3(.12,.37,1.),gold=float3(1.,.59,.08),white=float3(.88,.97,1.);
   float3 c=float3(0.);
   if(src<1.22){
    float phi=atan(y,x+.00001);
    float vein=sin(phi*4.+src*5.+t*6.+1.3*zig(src*9.,seed+floor(t*8.)));
    float fork=halo(vein,.09)*halo(src-.64+.93*t,.29);
    c+=gather*(blue*(fork+1.63*halo(src,.33))+white*flare(float2(x,y)*.86))*fall(.89,1.2,src);
   }
   if(t>.31){
    float run=sat((t-.31)/.22);
    float ahead=smoothstep(-.15,.22,L*run-x+.24);
    float ion=smoothstep(.31,.43,t)*fall(.52,.98,t);
    float travel=u/max(.001,L);
    float t0=t-.53-(1.-travel)*.061;
    float power=.24*ion+1.06*halo(t0,.061)+.72*halo(t0-.285,.047)+.34*halo(t0-.472,.031);
    float flow=fall(.92,1.76,t);
    float key=seed+3.;
    float path=wire(u,L,key);
    float oscillate=path+.034*zig(u*17.,floor(t*16.))*sin(3.14159*travel);
    float delta=length(float2(off,y-oscillate));
    float core=halo(delta,.021)+.4*halo(delta,.045);
    float heat=halo(delta,.12)+.28*halo(dist,.39);
    float aux=path*.58+.34*sin(x*3.8+5.*t)*sin(travel*3.14159)+.071*zig(x*8.,key);
    float echo=halo(length(float2(off,y-aux)),.018);
    float fork=0.;
    if(x>0. && x<L){
     for(int i=0;i<2;i++){
      float j=float(i);
      float pos=x+j*.86;
      float cell=floor(pos/1.53);
      float h=hash(float2(cell,key+8.*j));
      float root=1.53*cell-j*.86;
      float s=pos-1.53*cell;
      if(root>=.0 && s<1.39){
       float yy=wire(root,L,key);
       float zigzag=zig(s*6.7,key+cell)*min(.14,1.3*s);
       float height=(.79+.77*h)*sqrt(s)*(.98-.12*s);
       float d=(y-yy)*(1.-2.*j)-height-zigzag;
       float fade=fall(.22,.91+.46*h,s);
       fork+=halo(d,.014+.013*fade)*fade;
       float twig=abs(d+.92*max(.0,s-.26)+.057*zig(s*24.,key));
       fork+=.51*halo(twig,.012)*fade*smoothstep(.35,.47,s);
      }
     }
    }
    float afterglow=halo(y-path+.09*sin(t*3.+x),.133)*sat(.55+noiseF(float2(x*4.,y*6.+t)))*.21;
    float ions=salt(float2(x*6.-t*7.,y*5.+t*1.8),.112)*fall(.24,.98,abs(y));
    float3 arc=blue*(heat*1.46+fork*1.32+afterglow)+white*(core*1.63+fork*.86)+gold*echo*1.38;
    arc*=fall(.02,.58,abs(off));
    c+=ahead*(power*arc+flow*(blue*afterglow+gold*ions*.78)*fall(.0,.19,abs(off)));
    float hit=smoothstep(.48,.55,t)*fall(.55,1.24,t);
    c+=hit*(white*flare(float2(x-L,y)*.64)+blue*halo(dst,.43)+gold*debris(float2(x-L,y),seed+1.,1.4*sat(t-.49),23.));
   }
   return lumen(float4(c,0.))*fall(1.04,1.37,dist);
  `,
  contact:`
   float k=1.-exp(-t*7.);
   float2 xy=q+float2(.0,.43*t-.32*t*t);
   float sparks=debris(xy,seed,1.19*k,26.);
   float ring=halo(r-.41-.61*k,.025)*(.5+.5*sin(a*5.+seed+3.*t));
   float crown=halo(r-.7+.045*sin(a*7.+t*7.),.026)*smoothstep(.0,.28,t)*fall(.32,.68,t);
   float3 c=lit*(sparks*1.46+flare(q)*exp(-t*8.)+.7*crown)+dye*(ring+halo(r-.47,.093)*.54)*fall(.12,.63,t);
   return lumen(float4(c,0.))*fall(.88,1.27,r);
  `
};
