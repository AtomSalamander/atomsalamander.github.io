// Материалы барда. Каждое тело компилируется отдельно. Размеры в радиусах,
// p — доля анимации, t — секунды, y растёт вниз. У света premultiplied alpha.
export const bardLib = `
// Дальнее свечение уходит в ноль до кромки материала. Маска гасит все
// четыре канала одновременно, в том числе у светлых полупрозрачных искр.
float falloff(float radius,float startR,float endR) {
  return 1.-smoothstep(startR,endR,radius);
}
float silk(float d,float w) {
  float k=d/w;
  return .72/(1.+k*k)+.28/(1.+.055*k*k);
}
float gem(float2 v) {
  float2 z=abs(v); float f=z.x+z.y;
  return .95*silk(f,.023)+.64*silk(min(z.x,z.y),.006)*(1.-smoothstep(.0,.17,f));
}
// Восьмая нота. Овал, штиль и изогнутый флажок имеют одну границу.
float quaver(float2 v) {
  v=turn(v,.16);
  float2 h=turn(v-float2(-.135,.24),.4)*float2(.76,1.);
  float2 stemDist=abs(v-float2(.045,-.115))-float2(.038,.37);
  float stem=length(max(stemDist,float2(0.)))+min(max(stemDist.x,stemDist.y),0.);
  float y=sat((v.y+.48)/.54);
  float flag=abs(v.x-.045-.28*sin(y*2.15))-.104*(1.-y);
  return min(length(h)-.16,min(stem,max(flag,abs(v.y+.21)-.27)));
}
float sparks(float2 pt,float t) {
  float2 cell=floor(pt);
  float z=hash(cell+seed);
  float2 v=fract(pt)-.25-.5*float2(z,hash(cell+17.));
  return smoothstep(.34,.98,z)*gem(v*.63)*falloff(length(v),.12,.245)*sq(.5+.5*cos(t*5.+z*28.));
}
`;
const travel = `
  float2 v=float2(dot(q,axis),dot(q,float2(-axis.y,axis.x)));
  v.x-=1.83;
  float u=-v.x;
  float span=min(4.4,knobs.x*p+.28);
  if(u<-.86 || u>span || abs(v.y)>1.02)return float4(0);
  float tail=smoothstep(.0,.58,span-u)*(1.-smoothstep(.5,4.4,u));
  // Круглая головка без прямоугольного ореола, в том числе по диагонали.
  tail*=falloff(length(float2(min(u,0.)*1.17,v.y)),.59,.99);
  float bend=sin(u*2.3-7.*t);
  float3 light=float3(0.);
`;
const capTravel = `
  return lumen(float4(light*tail,0.));
`;
export const bardBodies = {
  // Струны скручиваются в хлыст, по нему идут два тонких звуковых фронта.
  taunt:travel+`
    float h=.055+.19*smoothstep(.0,.85,u);
    for(int i=0;i<3;i++){
      float k=float(i)-1.;
      float d=v.y-h*sin(5.*u-t*18.+k*1.52)-.06*bend;
      light+=mix(dye,lit,.22+.22*k)*silk(d,.032)*smoothstep(-.2,.0,u);
    }
    float w=abs(v.x+.67*sq(v.y));
    light+=dye*(silk(w,.04)+.7*silk(w-.24,.024))*(1.-smoothstep(.15,.83,abs(v.y)));
    light+=lit*gem(v*.36)+dye*silk(length(v),.15);
  `+capTravel,
  whisper:travel+`
    float smoke=noiseF(v*4.+float2(t*6.,seed));
    float lobe=.13+.33*smoothstep(.0,1.3,u);
    float d=abs(v.y-.22*bend);
    float body=silk(d,lobe*.57)*smoothstep(-.61,.12,u);
    for(int i=0;i<3;i++){
      float k=float(i)*2.0944;
      float y=lobe*sin(3.2*u-t*10.+k)+.14*bend+.105*(smoke-.5);
      light+=mix(dye,float3(.26,.65,1.),.5+.48*sin(k+u))*silk(v.y-y,.043)*smoothstep(-.25,.25,u);
    }
    light+=lit*silk(length(v),.085)+dye*body*smoke*.72;
    float4 veil=coat(ink,body*.94);
    return lumen((veil+float4(light,0.))*tail);
  `,
  music:travel+`
    // Нота всегда стоит прямо, даже при полёте справа налево.
    float d=quaver(turn(q-1.83*axis,.12*sin(t*12.)));
    float staff=v.y-.19*bend;
    float thread=abs(fract(staff/.126+.5)-.5);
    light+=mix(dye,lit,.25)*silk(thread,.085)*(1.-smoothstep(.24,.32,abs(staff)))*smoothstep(.0,.6,u);
    light+=dye*silk(d,.082)+lit*(1.-smoothstep(-.02,.024,d));
    light+=lit*sparks(v*2.8+float2(5.*t,0.),t)*smoothstep(-.35,.2,u);
  `+capTravel,
  bardGrin:`
    float split=smoothstep(.54,.98,p);
    float2 v=turn(q+float2(0.,.16+.14*p),.21-.11*sin(t*8.));
    float row=floor(v.y*14.);
    v.x+=split*(hash(float2(row,seed))-.5)*1.5;
    v/=.72+.33*smoothstep(.0,.22,p);
    float x=abs(v.x);
    float top=.09-.5*x*x;
    float bottom=.43-1.28*x*x;
    float teeth=max(v.y-bottom,top-v.y);
    float slit=abs(fract(v.x*8.+.5)-.5);
    float iris=abs(v.y+.12+1.05*sq(x-.11))-.087*sat(1.-sq((x-.29)/.22));
    iris=max(iris,abs(x-.30)-.218);
    float face=min(teeth,iris);
    float fill=1.-smoothstep(-.013,.019,face);
    float3 c=mix(lit,dye,.21+.37*smoothstep(.22,.6,x)+.24*smoothstep(.16,.43,v.y));
    c*=1.-.84*(1.-smoothstep(.018,.092,slit))*smoothstep(.0,.09,v.y-top);
    float shade=1.-smoothstep(.48,.83,length(v*float2(.94,1.26)));
    float shock=silk(r-.2-.75*smoothstep(.0,.48,p),.026)*(1.-smoothstep(.13,.5,p));
    float shards=engraving(a+.1*p,17.);
    float f=smoothstep(.03,.25,p)*(1.-smoothstep(.34,.95,p));
    float edge=r-.58-.53*p+.17*sin(11.*a);
    float cut=sat(1.-shards*4.-abs(edge)*7.)*f;
    float4 mask=coat(ink,shade*.92);
    float fire=silk(face,.042)*smoothstep(-.055,.028,face);
    return lumen((atop(coat(c,fill),mask)+glow(dye,1.15*fire+shock*.82)+glow(lit,cut))*(1.-smoothstep(.98,1.2,r)));
  `,
  // Три призрачные маски стягиваются вокруг цели, затем рассыпаются в вихрь.
  bardChoir:`
    float k=smoothstep(.0,.68,p);
    float spin=.54*k+1.35*smoothstep(.58,1.,p);
    float n=noiseF(turn(q,spin)*5.+float2(seed,-2.*t));
    float band=r-.69+.27*k+.09*sin(3.*a+spin*5.+2.*n);
    float4 fog=coat(ink,(.82+.18*n)*silk(band,.19));
    float3 light=dye*(.9*silk(band,.022)+.52*silk(band+.14*n,.079));
    float angle=a+spin;
    float theta=(fract((angle+1.5708)*.477465+.5)-.5)*2.094395;
    float2 v=float2(sin(theta)*r,.74-.29*k-r*cos(theta));
    v.x+=(n-.5)*(.045+.16*smoothstep(.58,.94,p));
    float mouth=length((v-float2(0.,.118))*float2(1.9,1.))-.081;
    float eye=length(turn(float2(abs(v.x)-.094,v.y+.067),.36)*float2(.59,1.))-.032;
    float oval=length(v*float2(1.18+v.y, .87))-.226;
    float edge=min(eye,mouth);
    float disc=1.-smoothstep(-.047,.012,oval);
    float face=disc*smoothstep(-.008,.014,edge);
    float3 bone=mix(float3(.24,.11,.58),lit,sat(.29-v.y*1.35+n*.3));
    float shatter=smoothstep(.59,.8,p);
    float burst=silk(r-.22-.74*shatter,.034)*shatter;
    float strands=silk(sin(3.*angle+12.*r-5.*t+n),.12)*smoothstep(.3,.56,r);
    light*=1.-disc*.92*(1.-shatter);
    fog=atop(coat(ink,disc*(1.-shatter)),fog);
    light+=(bone*face+lit*.37*silk(eye,.009))*(1.-shatter)+dye*strands*.44+lit*burst*.7;
    return lumen((fog+float4(light,0.))*(1.-smoothstep(.89,1.15,r)));
  `,
  bardDeflect:`
    float d=r-.66-.29*p;
    float g=silk(d,.036)*(.12+.88*sq(sin(3.*a-3.*p)));
    return lumen(glow(mix(dye,lit,p),g)+glow(lit,sparks(q*5.,t)*silk(d,.16)))*falloff(r,.94,1.18);
  `,
  // Восьмилучевая роза. Вложенные витражи расходятся от центра с разной
  // скоростью. Симметрия каждого яруса задаётся одним угловым сгибом.
  bardRose:`
    float edge=max(abs(q.x),abs(q.y));
    if(edge>1.) return float4(0);
    float openK=smoothstep(.0,.34,p);
    float closeK=smoothstep(.68,.965,p);
    float scaleK=.038+.962*openK*(1.-closeK);
    float rad=r/scaleK;
    float2 xy=q/scaleK;
    // Квадрат остаётся у прицела. Витраж и его тень исчезают к краям,
    // сохраняя световые дуги в углах области.
    float2 fade=1.-smoothstep(float2(.78),float2(.986),abs(q));
    float bound=fade.x*fade.y;
    float wave=silk(rad-.96,.024)*(.5+.5*cos(8.*a));
    float4 shine=glow(float3(1.,.79,.44),gem(q*1.55)*(.65+2.*closeK)*falloff(r,.22,.73));
    if(rad>1.47) return lumen(shine);
    float3 light=float3(0.);
    float halo=.0;
    for(int i=0;i<3;i++){
      float j=float(i);
      float z=rad*(1.+j*(.61+.28*j));
      float u=a+.23*t*(1.-j)+.392699*j+.12*sin(2.6*t+j+z*2.);
      float phi=(fract(u*1.2732395+.5)-.5)*.785398;
      float2 f=z*float2(cos(phi),abs(sin(phi)));
      float2 w=f-float2(.54,.0);
      float petal=length(float2(w.x,w.y+.30))-.55;
      float lance=length(float2(w.x,w.y+.64))-.74;
      float vein=abs(w.y-.047*sin(f.x*10.+t*3.));
      float jewel=abs(w.x-.18)+1.4*w.y-.099;
      float rip=abs(sin(8.*u+4.*z-2.*t));
      float3 pearl=.54+.45*cos(float3(0.,2.15,4.25)+z*5.-t*1.81+j*1.3+rip*.66);
      float3 glass=mix(pearl,float3(.23,.89,1.),.23);
      float mask=smoothstep(.02,.18,z)*(1.-smoothstep(.94,1.24,z));
      float lead=silk(petal,.009+j*.002);
      float spine=silk(lance,.007)+.53*silk(vein,.007);
      float leaf=(1.-smoothstep(.0,.04,petal))*(.2+.67*sq(.5+.5*cos(26.*petal+3.*t)));
      float flash=gem(w-float2(.28,.0))*(.54+.46*sin(t*5.+j));
      light+=mask*(glass*(.39*leaf+.69*lead+.42*spine)+float3(1.,.77,.38)*(.72*silk(jewel,.011)+.38*lead)+lit*flash);
      halo+=mask*leaf;
    }
    float2 corner=1.-abs(xy);
    float cornerLace=silk(length(corner)-.31,.009)+.63*silk(length(corner)-.36,.006);
    float border=silk(rad-.885,.006)*(.16+.27*sq(cos(16.*a)));
    light+=float3(.96,.7,.35)*(cornerLace*.76+border)*openK*(1.-closeK);
    light+=lit*(.69*wave+sparks(turn(xy,t*.16)*10.,t)*.87);
    float4 dusk=coat(ink,(.27+.13*halo)*falloff(rad,.52,1.07));
    return lumen(shine+(dusk+float4(light,0.))*bound*(1.-smoothstep(1.28,1.47,rad)));
  `,
  bardLyre:`
    float k=smoothstep(.0,.32,p);
    float2 v=q/ (.55+.45*k);
    float x=abs(v.x);
    float y=v.y+.09;
    float arc=length((v-float2(0.,-.08))*float2(1.,.89))-.56;
    float horn=x-.47-.095*sin(y*5.+.8);
    float harp=mix(horn,arc,smoothstep(.0,.21,y));
    float top=y+.47+.14*sq(x*1.78);
    float thread=abs(fract(x*9.+.5)-.5);
    float inside=smoothstep(.0,.05,top)*(1.-smoothstep(-.03,.0,harp));
    float twang=.5+.5*cos(x*17.-t*11.);
    float line=silk(thread,.062)*inside*(.12+.85*twang);
    float frame=silk(harp,.025)*smoothstep(-.12,.0,top)+silk(top,.017)*(1.-smoothstep(.5,.53,x));
    float notes=sparks(turn(q,-t*.5)*4.,t)*(1.-smoothstep(.68,1.08,r));
    float ring=silk(r-.2-.75*k,.018)*(1.-smoothstep(.2,.6,p));
    return lumen(glow(dye,frame+line+.62*ring)+glow(lit,notes+.52*frame+.76*line*twang+gem(float2(x-.405,top))))*falloff(r,.94,1.18);
  `,
  bardPurify:`
    float w=smoothstep(.0,.81,p);
    float y=q.y+.77*w*2.-.77;
    float x=abs(q.x);
    float veil=silk(y,.26);
    float circle=length(float2(q.x,y*3.1))-.61;
    float shard=engraving(a-t*.56,11.);
    float dust=sparks(q*4.3+float2(0.,2.*t),t)*smoothstep(-.26,.04,y);
    float ring=.73*silk(circle,.027)+.43*silk(circle+.108,.018);
    float angle=a+.4*t;
    float petal=r-.42-.29*cos(angle*6.);
    float flower=silk(petal,.039)*smoothstep(.18,.61,p)*(.36+.52*sq(cos(6.*angle)));
    float2 bud=float2(x-.39-.11*sin(q.y*5.+t*4.),y);
    float ribbon=silk(bud.x,.035)*veil;
    float4 murk=coat(float3(.17,.045,.24),.83*silk(r-.53,.086)*smoothstep(-.13,.14,-y)*sat(.95-shard));
    float4 clean=glow(dye,ring+.34*veil*silk(x,.34)+.69*ribbon+flower);
    return lumen((murk+clean+glow(lit,dust+.51*ring+gem(bud)+.54*flower))*(1.-smoothstep(.94,1.19,r)));
  `,
  bardGale:`
    float rise=smoothstep(.0,.73,p);
    float2 v=float2(abs(q.x),q.y);
    float3 c=float3(0.);
    for (int i=0;i<4;i++) {
      float j=float(i);
      float tip=.22+rise*(.79-.09*j);
      float y=.37+.085*j-(.99-.09*j)*sq(v.x)+.14*sin(v.x*5.-3.*p);
      float mask=smoothstep(.0,.32,v.x)*(1.-smoothstep(tip-.28,tip,v.x));
      float d=v.y-y;
      float thread=silk(d,.017)*mask;
      float vane=silk(d+.039,.025)*mask*sq(.5+.5*cos((v.x+d)*95.));
      c+=mix(lit,dye,.15*j+.43)*(.74*thread+.45*vane);
      c+=lit*gem(float2(v.x-tip+.1,d))*.36;
    }
    float wind=silk(r-.24-.77*rise,.032)*sq(cos(a*2.-t*4.));
    return lumen(float4((c+dye*wind+lit*sparks(v*4.+t,t)*(1.-smoothstep(.66,1.02,r)))*(1.-smoothstep(1.02,1.2,r)),0.));
  `,
  bardGlass:`
    float b=smoothstep(.0,.72,p);
    float theta=a+1.6*b;
    float f=engraving(theta,3.);
    float2 v=float2(f*r,r-.71*b);
    float diamond=abs(v.x)*1.4+abs(v.y)*.65-.155;
    float line=silk(diamond,.014);
    float facet=sat(.6-4.*diamond)*(.3+.23*sin(19.*v.y+theta*3.));
    float ring=silk(r-.19-.68*b,.021)*sq(cos(theta*3.));
    float3 hue=mix(lit,dye,.5+.48*sin(6.*theta-5.*t));
    return lumen(glow(hue,facet+line+ring)+glow(lit,gem(v)+sparks(q*5.-b,t)*silk(r-.68*b,.18)))*falloff(r,.88,1.17);
  `,
  bardTrance:`
    float spiral=.5+.5*cos(a*2.+r*13.-t*2.7);
    float rim=silk(r-.79,.047);
    float4 base=coat(ink,.83*(1.-smoothstep(.73,.88,r)));
    return lumen(base+glow(mix(dye,lit,r),smoothstep(.5,.89,spiral)*(1.-smoothstep(.59,.76,r))+.96*rim))*falloff(r,.84,1.07);
  `,
  bardNote:`
    float d=quaver(turn(q*.64,.22*sin(t*1.6)));
    float4 shadow=coat(ink,.92*(1.-smoothstep(.055,.108,d)));
    float bright=silk(q.y-.55*sin(t*1.65),.14);
    float haze=.4*silk(d,.056)*falloff(d,.06,.29);
    return lumen(shadow+glow(mix(dye,lit,.38+.6*bright),1.-smoothstep(-.025,.012,d))+glow(dye,haze))*falloff(r,.83,1.07);
  `,
  bardWings:`
    float x=abs(q.x);
    float y=q.y+.68*x*x+.045*sin(t*2.2);
    float k=smoothstep(.04,.31,x)*(1.-smoothstep(.64,.99,x))*(1.-smoothstep(.61,.91,abs(q.y)));
    float d=min(abs(y-.27),min(abs(y-.42)+max(.0,x-.8),abs(y-.56)+max(.0,x-.66)));
    return lumen(coat(ink,.64*silk(d,.115)*k)+glow(mix(dye,lit,.46+.36*cos(7.*x-2.*t)),.99*silk(d,.032)*k))*falloff(r,.82,1.02);
  `,
  // Локальный POST_PROCESS. Считываем кусочек уже видимого портрета в каждом
  // зеркале. Не нужны копии изображений, URL, загрузки или изменение оригинала.
  // phase.x = число живых зеркал, axis = прежнее число и прогресс раскола.
  bardMirrors:`
    float spin=.54*t+.21*sin(1.7*t);
    float orbit=smoothstep(.0,.63,t);
    float turnId=fract((a-spin)*.15915494+.16666667)*3.;
    float idx=floor(turnId);
    bool broken=idx>=p;
    if (idx>=axis.x || (broken && axis.y>=1.)) return float4(0);
    float theta=spin+2.0943951*idx;
    float2 n=float2(cos(theta),sin(theta));
    float2 center=n*orbit*(1.12+.08*cos(t*2.2+idx*2.09));
    float2 v=(q-center)/(.54+.055*sin(theta));
    float j=broken?axis.y:0.;
    float2 piece=floor(v*3.6);
    float h=hash(piece+idx);
    v+=j*(float2(h,hash(piece+8.))-.5)*1.4;
    float d=length(v);
    if(d>1.31 || r>=1.94)return float4(0);
    float ring=silk(d-.93,.046);
    float glint=silk(dot(v,turn(n,.76))-.54*sin(t*2.+idx),.092);
    float3 tint=mix(lit,dye,.48+.41*sin(3.*v.x+idx+t));
    float3 sampleAt=float3(size*.5+v*unit*.95,1.)*modelView;
    float3 img=float3(scene.eval(sampleAt.xy).rgb);
    float fade=(1.-smoothstep(.81,.99,d))*.73;
    float crack=silk(min(fract(v.x*3.6),fract(v.y*3.6)),.09)*smoothstep(.0,.22,j);
    float4 ghost=coat(img*.84+tint*(.17+.34*glint),fade);
    float4 rim=glow(tint,.79*ring+.15*silk(d-1.09,.033)+.87*crack);
    float4 spark=glow(lit,gem(v-n*.93)*.94);
    return lumen((ghost+rim+spark)*(1.-smoothstep(.09,.99,j))*smoothstep(.64,.97,r)*falloff(d,1.05,1.31)*falloff(r,1.79,1.94));
  `
};
