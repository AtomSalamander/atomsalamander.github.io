// Один шейдер на все виды света. Один локальный объект на источник.
// Анимация идёт целиком на видеокарте через встроенную униформу `time`:
// JS не обновляет кадры, по сети ничего не летит. Униформы меняются только при правке света.
// Координаты внутри шейдера — доли половины стороны квадрата эффекта (q ∈ [-1;1]).
import { KINDS, rgb, toPx } from "./const.js";

const head = `uniform float2 size;
TIME_DECL
uniform float3 tint;
uniform float3 radii;
uniform float3 anim;
uniform float3 look;
uniform float3 mark;
const float Q = QUALITY;
float sat(float x){return clamp(x,0.,1.);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(float2 p){float3 a=fract(float3(p.x,p.y,p.x)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n11(float x){float i=floor(x);float f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f);}
float n21(float2 p){float2 i=floor(p);float2 f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+float2(1.,0.)),f.x),mix(h21(i+float2(0.,1.)),h21(i+float2(1.,1.)),f.x),f.y);}
float flick(float t,float s){return .5*n11(t*6.1+s)+.32*n11(t*13.7+s*3.)+.18*n11(t*27.3+s*7.);}
float3 heat(float k){float3 deep=tint*tint*float3(.9,.55,.45);float3 hot=mix(tint,float3(1.,.97,.9),.8);
 float3 c=mix(deep*.55,tint,smoothstep(.0,.5,k));return mix(c,hot,smoothstep(.5,1.,k));}
float4 coat(float3 c,float a){a=sat(a);return float4(c*a,a);}
float4 over(float4 top,float4 under){return top+under*(1.-top.a);}
`;

// Пламя: капля, которую рвёт двухоктавный шум, плюс искры (одна ячейка решётки на пиксель).
const flame = `
float4 flame(float2 q,float cR,float T,float seed,float candle){
 float2 u=float2(q.x,-q.y)/cR;
 if(abs(u.x)>2.4||u.y<-.9||u.y>5.)return float4(0.);
 float tall=candle>.5?1.75:1.95;float wid=candle>.5?.42:.58;
 float ts=T*(candle>.5?1.45:2.2);
 float hgt=sat((u.y+.35)/(tall+.35));
 float4 col=float4(0.);
 if(abs(u.x)<1.6&&u.y<tall+.9){
  float tb=n21(float2(u.x*2.1,u.y*1.55-ts)+seed);
  float tb2=Q>1.5?n21(float2(u.x*4.7,u.y*3.4-ts*1.75)+seed*1.37):.5;
  float turb=.64*tb+.36*tb2;
  float sway=(.12*sin(ts*.83+seed)+.07*sin(ts*1.9+seed*2.)+.6*(turb-.5))*hgt*hgt*(candle>.5?.5:1.);
  float x=u.x-sway*wid*2.2;
  float w=u.y<0.?wid*sqrt(sat(1.-u.y*u.y/.1225)):wid*pow(sat(1.-u.y/tall),.68);
  w*=1.+(turb-.5)*.5*hgt;
  float d=abs(x)/max(w,.001);
  float body=sat(1.-d);
  float edge=(turb-.38)*.75*hgt+.06*hgt;
  float dens=smoothstep(.0,.42,body-edge);
  float glow=exp(-d*d*1.6)*(1.-hgt*.55)*sat(1.4-u.y/(tall+.6));
  float k=sat(pow(body,.65)*(1.12-.95*hgt)+.18*(1.-hgt));
  float coreK=smoothstep(.45,.85,body)*(1.-smoothstep(.15,.6,hgt));
  float3 c=mix(heat(k),float3(1.,.98,.9),coreK*.85);
  if(candle>.5){float b=exp(-(u.y+.22)*(u.y+.22)*26.)*smoothstep(.1,.6,body)*.8;c=mix(c,float3(.3,.5,1.),b*(1.-coreK));}
  col=over(coat(c,dens*(.5+.5*k)+coreK*.3),coat(heat(.55),glow*.32));
 }
 if(candle<.5&&Q>1.5&&u.y>.2){
  float2 e=float2(u.x*1.7+.4*sin(u.y*1.2+ts*.6+seed),u.y*1.15-ts*.95);
  float2 id=floor(e);float hh=h21(id+seed);
  float2 c=fract(e)-float2(.2+.6*hh,.2+.6*h21(id+seed+7.));
  float spark=(1.-smoothstep(.03,.1,length(c*float2(1.,.6))))*step(.62,hh);
  spark*=sat(1.-u.y/4.8)*sat((u.y-.2)*2.)*sat(1.-abs(u.x)/(1.2+.32*u.y));
  spark*=.6+.4*sin(ts*3.+hh*40.);
  col=over(col,coat(mix(heat(.85),float3(1.),.3*spark),spark*1.2));
 }
 return col;
}
`;

const pyre = `
float4 bonfire(float2 q,float cR,float T,float seed){
 float2 u=float2(q.x,-q.y)/cR;
 if(abs(u.x)>2.6||u.y<-1.||u.y>5.)return float4(0.);
 float bedN=Q>.5?n21(float2(u.x*3.2+seed,u.y*3.2-T*.4)):.5;
 float bed=exp(-(u.x*u.x)/1.1-(u.y+.32)*(u.y+.32)*14.)*(.55+.45*bedN)*(.85+.15*sin(T*2.7+seed));
 float4 c=flame(q,cR*.95,T,seed,0.);
 if(abs(u.x)<2.2&&u.y<2.4){
  c=over(c,flame(q+float2(.42,.05)*cR,cR*.62,T*1.13,seed+3.1,0.));
  c=over(c,flame(q-float2(.46,-.06)*cR,cR*.66,T*.91,seed+5.7,0.));
 }
 return over(c,coat(heat(.6+.3*bedN),bed*.9));
}
`;

const orb = `
float4 lampCore(float2 q,float cR,float m){
 float2 v=q/cR;float rr=length(v);if(rr>3.)return float4(0.);
 float body=exp(-rr*rr*3.4);
 float star=exp(-abs(v.x)*9.-abs(v.y)*1.25)+exp(-abs(v.y)*9.-abs(v.x)*1.25);
 float3 c=mix(tint,float3(1.,.99,.95),.55+.45*body);
 return coat(c,(body*1.15+.28*star*sat(1.4-rr*.45))*(.88+.12*m));
}
float4 magicCore(float2 q,float cR,float T,float seed){
 float2 v=q/cR;float rr=length(v);if(rr>3.2)return float4(0.);
 float pulse=.82+.18*sin(T*2.6+seed);
 float body=exp(-rr*rr*2.6)*pulse;
 float a=atan(v.y,v.x);
 float ring=0.;
 if(Q>1.5){ring=exp(-(rr-1.55)*(rr-1.55)*9.)*pow(.5+.5*sin(a*3.-T*1.9+3.*n21(v*1.7+T*.3)),3.)*.55;}
 float motes=0.;
 for(int i=0;i<4;i++){float fi=float(i);float an=T*(.75+.17*fi)+fi*1.5708+seed;
  float rad=1.35+.45*sin(T*.63+fi*2.1);float2 p=float2(cos(an),sin(an)*.82)*rad;
  float d=length(v-p);motes+=exp(-d*d*38.)*(.6+.4*sin(T*3.1+fi*2.));}
 float3 c=mix(tint,float3(1.),.5+.5*body);
 return over(coat(mix(tint,float3(1.),.75),motes),coat(c,body*1.1+ring));
}
float4 crystalCore(float2 q,float cR,float T,float seed){
 float2 v=q/cR;float rr=length(v);if(rr>3.)return float4(0.);
 float dia=abs(v.x)*1.05+abs(v.y)*.62;
 float body=1.-smoothstep(.72,.8,dia);
 float facet=sat(.45+.55*sin(v.x*7.+v.y*2.+T*.8))*.5+.5*sat(1.-dia);
 float an=T*.35+seed;float2 g=float2(cos(an)*v.x+sin(an)*v.y,-sin(an)*v.x+cos(an)*v.y);
 float glint=(exp(-abs(g.x)*10.-abs(g.y)*1.5)+exp(-abs(g.y)*10.-abs(g.x)*1.5))*(.55+.45*sin(T*1.7+seed));
 float3 c=mix(tint*.85,float3(1.),facet*.6);
 return over(coat(float3(1.),glint*.55*sat(1.6-rr*.5)),coat(c,body*(.75+.25*facet)));
}
`;

const main = `
half4 main(float2 coord){
 float2 q=(coord-size*.5)/(.5*size.x);
 float r=length(q);
 if(r>1.)return half4(0.);
 float T=mod(time,1200.)*anim.x;
 float kind=look.x;float P=look.y;float seed=anim.z;float F=anim.y;
 float bR=max(radii.x,.002);float dR=max(radii.y,.004);float cR=max(radii.z,.002);
 float m=1.;float2 j=float2(0.);
 if(kind<.5||(kind>1.5&&kind<2.5)||kind>5.5){
  m=1.+F*(.5-flick(T,seed))*.95;
  j=(float2(n11(T*3.3+seed+11.),n11(T*3.9+seed+23.))-.5)*F*cR*.32;
 } else if(kind<1.5){
  m=1.+F*(.5-flick(T*.7,seed))*.4+.025*sin(T*1.3+seed);
 } else if(kind<3.5){
  m=1.+.12*sin(T*1.9+seed)+F*(.5-n11(T*2.2+seed))*.4;
 } else if(kind<4.5){
  m=1.+.07*sin(T*.9+seed)+.04*sin(T*2.3+seed*2.);
 } else if(kind<5.5){
  m=1.+.06*sin(T*.7+seed)+F*(.5-n11(T*.8+seed))*.3;
 }
 float2 hq=q-j;float hr=length(hq);
 float inner=exp(-hr*hr/(bR*bR)*1.6);
 float outer=sat(1.-hr/dR);outer*=outer;
 float hot=exp(-hr/(cR*.95));
 float a=.39*inner+.27*outer+.2*hot*look.z;
 if(kind>3.5&&kind<4.5){float an=atan(hq.y,hq.x);a+=.22*outer*pow(.5+.5*cos(an*6.+T*.22+seed),6.);}
 if(kind>4.5&&Q>1.5){a*=.88+.24*n21(hq/dR*5.+float2(T*.21,-T*.17));}
 a*=P*m*sat((1.-r)*10.);
 float3 hc=mix(tint,float3(1.,.98,.94),.35*hot*look.z);
 float4 col=coat(hc,min(a,.9));
 if(look.z>.5&&P>.001){
  float4 c=float4(0.);
  if(kind<.5){c=flame(q-j*.4,cR,T,seed,0.);}
  else if(kind<1.5){c=lampCore(q,cR,m);}
  else if(kind<2.5){c=flame(q-j*.25,cR,T,seed,1.);}
  else if(kind<3.5){c=magicCore(q,cR,T,seed);}
  else if(kind<4.5){c=crystalCore(q,cR,T,seed);}
  else if(kind>5.5){c=bonfire(q-j*.4,cR,T,seed);}
  col=over(c*sat(P*1.2),col);
 }
 if(mark.x>.5){
  float mr=mark.y;float d=abs(r-mr);
  float an=atan(q.y,q.x);
  float dash=step(.45,fract(an*1.909859));
  float ring=(1.-smoothstep(mr*.06,mr*.13,d))*dash;
  float pin=1.-smoothstep(mr*.12,mr*.2,r);
  float3 mc=mark.x>1.5?float3(.62,.64,.72):mix(tint,float3(1.),.35);
  col=over(coat(mc,(ring+pin)*.85),col);
 }
 return half4(col);
}
`;

const cache = new Map();
// quality: "high" | "eco" | "static"
export function glowSksl(quality = "high") {
  if (!cache.has(quality)) {
    const q = quality === "static" ? "0." : quality === "eco" ? "1." : "2.";
    const time = quality === "static" ? "const float time = 0.;" : "uniform float time;";
    cache.set(quality, head.replace("TIME_DECL", time).replace("QUALITY", q) + flame + pyre + orb + main);
  }
  return cache.get(quality);
}

const seedOf = id => { let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 997 / 7.3; };

// Геометрия эффекта: B — половина стороны квадрата в пикселях сцены.
export function glowGeometry(cfg, dpi, perCell) {
  const dim = Math.max(1, toPx(cfg.dim, dpi, perCell)), bright = Math.max(1, toPx(cfg.bright, dpi, perCell));
  const core = Math.max(4, cfg.core * dpi);
  const mark = Math.max(10, dpi * .16);
  const reach = cfg.showCore ? core * (cfg.kind === "fire" || cfg.kind === "bonfire" ? 5.2 : 3.3) : 0;
  const B = Math.max(dim, reach, mark * 1.6, 16);
  return { B, dim, bright, core, mark };
}

// Униформы. gm: 0 — игрок, 1 — мастер (маркер), hidden — источник скрыт/выключен.
export function glowUniforms(cfg, geo, id, { gm = false, marks = true } = {}) {
  const on = cfg.on;
  const markMode = gm && marks ? (on ? 1 : 2) : 0;
  const power = on ? cfg.power : 0;
  return [
    { name: "tint", value: rgb(cfg.color) },
    { name: "radii", value: { x: Math.min(geo.bright, geo.dim) / geo.B, y: geo.dim / geo.B, z: geo.core / geo.B } },
    { name: "anim", value: { x: cfg.speed, y: cfg.flicker, z: seedOf(id) } },
    { name: "look", value: { x: KINDS[cfg.kind].n, y: power, z: on && cfg.showCore ? 1 : 0 } },
    { name: "mark", value: { x: markMode, y: geo.mark / geo.B, z: 0 } },
  ];
}
