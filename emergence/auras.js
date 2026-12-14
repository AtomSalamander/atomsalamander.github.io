// Висящие (постоянные) эффекты. Каждый — циклическая анимация, которая следует за токенами
// через G(id) → {x, y, r, vis} | null (кэш позиций из background.js).
import { DPI, TAU, V, c01, lerp, rnd, out2, out3, spawn, poly, line, circle, ringPts, hexPts, starPts, boltPts, crackSet, arcPts } from "./engine.js";
import { marker,wallField,make,pos } from './astra.js';
import { PAL } from "./const.js";
import { clockTicks, protocolId } from "./fx.js";

const { cy: CY, cy2: CY2, navy: NAVY, white: WH, lens: LENS, lens2: LENS2 } = PAL;
const set = (P, it, q) => P.set(it.id, q);
const loop = (items, f, o = {}) => spawn(0, items, { loop: true, f, appear: o.appear || 700, fade: o.fade || 700, every: o.every || 0 });
const hide = (P, items) => items.forEach(it => set(P, it, { fo: 0, so: 0 }));
// Сглаженное слежение за токеном
function follower(G) {
  const sm = new Map();
  return id => {
    const t = id ? G(id) : null;
    if (!t || t.vis === false) { sm.delete(id); return null; }
    let s = sm.get(id);
    if (!s || Math.hypot(t.x - s.x, t.y - s.y) > DPI * 12) { s = { ...t }; sm.set(id, s); }
    else { s.x += (t.x - s.x) * .35; s.y += (t.y - s.y) * .35; s.r = t.r; }
    return s;
  };
}
// Значок «без реакций»: круг со стрелкой-петлёй и перечёркиванием
function noReactGlyph(col, size) {
  const s = size;
  const bg = circle({ r: s * 1.15, fill: NAVY, fo: 0 });
  const ring = circle({ r: s, stroke: col, so: 0, sw: DPI * .035 });
  const arc = line({ pts: arcPts({ x: 0, y: 0 }, s * .5, -2.4, 1.6, 14), stroke: col, so: 0, sw: DPI * .03 });
  const tip = arcPts({ x: 0, y: 0 }, s * .5, 1.6, 1.6, 1)[0];
  const head = poly({ pts: [{ x: tip.x + s * .18, y: tip.y - s * .02 }, { x: tip.x - s * .12, y: tip.y + s * .2 }, { x: tip.x - s * .1, y: tip.y - s * .16 }], fill: col, fo: 0 });
  const slash = line({ pts: [{ x: -s * .7, y: -s * .7 }, { x: s * .7, y: s * .7 }], stroke: col, so: 0, sw: DPI * .045 });
  const items = [bg, ring, arc, head, slash];
  return { items, draw(P, c, a) { for (const it of items) set(P, it, { x: c.x, y: c.y }); set(P, bg, { x: c.x, y: c.y, fo: a * .6 }); set(P, ring, { x: c.x, y: c.y, so: a }); set(P, arc, { x: c.x, y: c.y, so: a * .9 }); set(P, head, { x: c.x, y: c.y, fo: a * .9 }); set(P, slash, { x: c.x, y: c.y, so: a }); } };
}

// Голубые нити на ногах (Касание, скорость 0)
function nets(G, { tok }) {
  const F = follower(G), D = DPI;
  const glow = circle({ r: 1, fill: CY, fo: 0, layer: "DRAWING" });
  const th = [0, 1, 2, 3, 4].map(j => line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: j % 2 ? CY : CY2, so: 0, sw: D * .025, tension: .5 }));
  const anchors = [0, 1, 2, 3].map(() => line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY, so: 0, sw: D * .02, tension: .4 }));
  const nodes = [0, 1, 2, 3, 4, 5].map(() => circle({ r: D * .045, fill: WH, fo: 0 }));
  const items = [glow, ...anchors, ...th, ...nodes];
  return loop(items, (sec, P, a) => {
    const T = F(tok); if (!T) return hide(P, items);
    const r = T.r, v = a.v;
    set(P, glow, { x: T.x, y: T.y + r * .45, s: r * .95, fo: v * (.1 + .04 * Math.sin(sec * 3)) });
    th.forEach((it, j) => {
      const y0 = r * (.08 + .17 * j), w = Math.sqrt(Math.max(0, r * r - y0 * y0)) * 1.04, pts = [];
      for (let i = 0; i <= 8; i++) pts.push({ x: -w + 2 * w * i / 8, y: y0 + Math.sin(i * 1.3 + sec * 2.2 + j) * r * .055 });
      set(P, it, { x: T.x, y: T.y, pts, so: v * (.55 + .3 * Math.sin(sec * 4 + j)) });
    });
    anchors.forEach((it, k) => { const x = r * (-.6 + k * .4); set(P, it, { x: T.x, y: T.y, pts: [{ x, y: r * .1 }, { x: x * 1.25 + Math.sin(sec + k) * r * .05, y: r * .55 }, { x: x * 1.5, y: r * 1.08 }], so: v * .5 }); });
    nodes.forEach((it, k) => { const x = r * (-.62 + k * .25), y = r * (.25 + (k % 3) * .17); set(P, it, { x: T.x + x, y: T.y + y, fo: v * (.5 + .5 * Math.sin(sec * 5 + k * 2)) }); });
  }, { every: 33 });
}
// Плетение: прозрачная паутина и значок «без реакций»
function web(G, { tok }) {
  const F = follower(G), D = DPI, spokes = [], rings = [];
  for (let i = 0; i < 8; i++) spokes.push(line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY2, so: 0, sw: D * .018 }));
  for (let k = 0; k < 2; k++) rings.push(line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY, so: 0, sw: D * .016, tension: .45 }));
  const g = noReactGlyph(CY2, D * .2);
  const items = [...spokes, ...rings, ...g.items];
  return loop(items, (sec, P, a) => {
    const T = F(tok); if (!T) return hide(P, items);
    const R = T.r * 1.05, rot = sec * .15, v = a.v * (.45 + .15 * Math.sin(sec * 2));
    spokes.forEach((it, i) => { const an = i / 8 * TAU; set(P, it, { x: T.x, y: T.y, r: rot * 57, pts: [V.pol({ x: 0, y: 0 }, R * .1, an), V.pol({ x: 0, y: 0 }, R, an)], so: v }); });
    rings.forEach((it, k) => { const rr = R * (k + 1) / 2.4, pts = []; for (let i = 0; i <= 16; i++) pts.push(V.pol({ x: 0, y: 0 }, rr * (i % 2 ? .88 : 1), i / 16 * TAU)); set(P, it, { x: T.x, y: T.y, r: rot * 57, pts, so: v }); });
    g.draw(P, { x: T.x + T.r * .75, y: T.y - T.r * .85 + Math.sin(sec * 2) * D * .04 }, a.v);
  }, { every: 33 });
}
// Стирание: зарядка — сотовый диск, прицельные лучи, прицел и взгляд босса
function linked(G,{tok,boss},mode){
  const F=follower(G),D=DPI,grab=mode==='grab',eye=mode==='appro';
  const unit=grab?D:D*.42;
  const target=make(grab?'cocoon':eye?'witness':'survey',{x:0,y:0},D,D,D,{col:CY2});
  const thread=make(grab?'tendon':'current',{x:0,y:0},unit,D,D,{col:CY2,layer:grab?'ATTACHMENT':'DRAWING'});
  return loop([target,thread],(sec,P,a)=>{
    const T=F(tok),B=F(boss),v=a.v;
    const phase=z=>({x:grab?1:.6,y:sec,z});
    if(!T||(!B&&grab)){for(const it of [target,thread])set(P,it,{phase:phase(0)});return;}
    const r=grab?1.54*T.r:eye?.53*D:Math.max(D*1.52,T.r*2.85);
    const c=eye?{x:T.x,y:T.y-T.r-D*(.53+.04*Math.sin(sec*2))}:T;
    const side=2.65*r;
    set(P,target,{...pos(c,side,side),box:[side,side,r],phase:phase(v)});
    if(!B){set(P,thread,{phase:phase(0)});return;}
    const start=grab?V.pol(B,B.r*.6,V.ang(B,T)):{x:B.x,y:B.y-B.r*.53};
    const end=grab?V.lerp(start,V.pol(T,T.r*.78,V.ang(T,B)),out3(a.k)):c;
    const d=V.sub(end,start),len=V.dist(start,end);
    const w=Math.abs(d.x)+2.4*unit,h=Math.abs(d.y)+2.4*unit;
    set(P,thread,{...pos(V.lerp(start,end,.5),w,h),box:[w,h,unit],
      phase:phase(len<1?0:v*(grab?1:.52)),axis:V.norm(d),opt:{x:len/unit,y:grab?1:2,z:1}});
  },{every:50,appear:grab?350:550,fade:grab?750:520});
}
const charge=(G,args)=>linked(G,args,'charge');
const grab=(G,args)=>linked(G,args,'grab');
const appro=(G,args)=>linked(G,args,'appro');
// Линза (провал): оранжевые трещины на боссе и звёзды оглушения
function stun(G, { tok }) {
  const F = follower(G), D = DPI;
  const halo = circle({ r: 1, fill: LENS, fo: 0 });
  const cr = crackSet(1, 8).map(path => ({ g: line({ pts: path, stroke: LENS, so: 0, sw: D * .06 }), k: line({ pts: path, stroke: "#FFE2C4", so: 0, sw: D * .018 }) }));
  const stars = [0, 1, 2].map(() => poly({ pts: starPts(D * .14, D * .055, 4), fill: LENS2, fo: 0, stroke: WH, so: 0, sw: D * .01 }));
  const items = [halo, ...cr.flatMap(c => [c.g, c.k]), ...stars];
  return loop(items, (sec, P, a) => {
    const T = F(tok); if (!T) return hide(P, items);
    const v = a.v, fl = .7 + .3 * Math.sin(sec * 7) * Math.sin(sec * 2.3);
    set(P, halo, { x: T.x, y: T.y, s: T.r * 1.1, fo: v * .1 * fl });
    cr.forEach(c => { set(P, c.g, { x: T.x, y: T.y, s: T.r * 1.05, sw: D * .06 / (T.r * 1.05), so: v * .45 * fl }); set(P, c.k, { x: T.x, y: T.y, s: T.r * 1.05, sw: D * .018 / (T.r * 1.05), so: v * .8 * fl }); });
    stars.forEach((it, k) => { const an = sec * 2.2 + k * TAU / 3; set(P, it, { x: T.x + Math.cos(an) * T.r * .6, y: T.y - T.r * .9 + Math.sin(an) * T.r * .18, r: sec * 200, fo: v * (.7 + .3 * Math.sin(an)), so: v }); });
  }, { every: 33 });
}
// Линза (успех): разомкнутый барьер и значок «без реакций»
function open(G, { tok }) {
  const F = follower(G), D = DPI;
  const segs = [0, 1, 2, 3, 4, 5].map(k => line({ pts: arcPts({ x: 0, y: 0 }, 1, k * TAU / 6 + .12, (k + 1) * TAU / 6 - .12, 6), stroke: LENS2, so: 0, sw: D * .04 }));
  const g = noReactGlyph(LENS2, D * .22);
  const items = [...segs, ...g.items];
  return loop(items, (sec, P, a) => {
    const T = F(tok); if (!T) return hide(P, items);
    segs.forEach((it, k) => set(P, it, { x: T.x, y: T.y, s: T.r * 1.15, sw: D * .04 / (T.r * 1.15), r: sec * 12, so: a.v * (Math.random() < .12 ? .1 : .55) }));
    g.draw(P, { x: T.x, y: T.y - T.r - D * .4 + Math.sin(sec * 2) * D * .04 }, a.v);
  }, { every: 40 });
}
// Перекалибровка: оболочка из сот цвета стихии
function recal(G, { tok, col }) {
  const F=follower(G);return marker('scales',()=>{const T=F(tok);return T?{...T,r:T.r*1.25}:null;},{col,alpha:.65});
}
// Остаточное свечение только на объекте «Ядро».
function core(G, { tok }) {
  const F=follower(G);return marker('heartLight',()=>{const T=F(tok);return T?{...T,r:T.r*1.36}:null;},{col:CY2});
}

// ──────────────────── Ключи и Протоколы ────────────────────
// Горящий Ключ: пульсирующее ядро, два вращающихся кольца, шестигранная рамка, мерцающие лучи
function keyGlow(G, { tok, col, dim }) {
  const F=follower(G);return marker('cipher',()=>{const T=F(tok);return T?{...T,r:Math.max(T.r,DPI*.5)*1.52}:null;},{col,opt:[protocolId(col),0,0],alpha:dim?.26:.79});
}
// Вены: светящиеся линии от босса к целым Ключам (источник Барьера)
function veins(G, { boss, keys, dim }) {
  const F = follower(G), D = DPI;
  const per = keys.map(() => ({ g: line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY, so: 0, sw: D * .16, layer: "DRAWING" }), k: line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY2, so: 0, sw: D * .025, layer: "DRAWING" }), p: circle({ r: D * .07, fill: WH, fo: 0 }), ph: Math.random(), last: 0, pts: null }));
  const items = per.flatMap(o => [o.g, o.k, o.p]);
  return loop(items, (sec, P, a) => {
    const B = F(boss); if (!B) return hide(P, items);
    const v = a.v * (dim ? .15 : 1);
    keys.forEach((id, i) => {
      const o = per[i], K = F(id); if (!K) { set(P, o.g, { so: 0 }); set(P, o.k, { so: 0 }); set(P, o.p, { fo: 0 }); return; }
      const S = V.pol(B, B.r * .8, V.ang(B, K)), E = V.pol(K, K.r * .8, V.ang(K, B));
      if (!o.pts || sec - o.last > .3) { o.pts = boltPts(S, E, .02, Math.max(6, Math.round(V.dist(S, E) / D))); o.last = sec; o.S = S; o.E = E; }
      const dS = V.sub(S, o.S), dE = V.sub(E, o.E), n = o.pts.length - 1;
      const pts = o.pts.map((p, j) => V.add(p, V.lerp(dS, dE, j / n)));
      set(P, o.g, { pts, so: v * (.08 + .04 * Math.sin(sec * 2 + i)) });
      set(P, o.k, { pts, so: v * (.35 + .2 * Math.sin(sec * 3 + i)) });
      const u = (sec * .45 + o.ph) % 1, q = V.lerp(S, E, u);
      set(P, o.p, { x: q.x, y: q.y, fo: dim ? 0 : a.v * Math.sin(u * Math.PI) * .9 });
    });
  }, { every: 40 });
}
// Протокол Разделения: сияющая стена силы между точками a и b, растёт от Ключа
function wall(G, { a: A, b: Bp, tok, col }) {
  return wallField(A,Bp,tok&&G(tok),col);
}
// Протокол Перестановки: искажённое пространство вокруг Ключа (две встречные гексаграммы)
function perm(G, { tok, col }) {
  const F = follower(G), D = DPI;
  const tri = k => [0, 1, 2].map(i => V.pol({ x: 0, y: 0 }, 1, -Math.PI / 2 + k * Math.PI + i * TAU / 3));
  const t = [0, 1, 2, 3].map(k => poly({ pts: tri(k % 2), stroke: k < 2 ? col : "#E0C2FF", so: 0, sw: D * .03 }));
  const orb = Array.from({ length: 6 }, () => circle({ r: D * .06, fill: "#E0C2FF", fo: 0 }));
  const items = [...t, ...orb];
  return loop(items, (sec, P, a) => {
    const T = F(tok); if (!T) return hide(P, items);
    const R = Math.max(T.r, D * .5) * 2.2, v = a.v;
    t.forEach((it, k) => set(P, it, { x: T.x, y: T.y, s: R * (k < 2 ? 1 : .7), sw: D * .03 / (R * (k < 2 ? 1 : .7)), r: (k < 2 ? 1 : -1.6) * sec * 18, so: v * (.35 + .25 * Math.sin(sec * 2 + k)) }));
    orb.forEach((it, i) => { const an = -sec * 1.3 + i * TAU / 6, rr = R * (1.05 + .1 * Math.sin(sec * 3 + i)); set(P, it, { x: T.x + Math.cos(an) * rr, y: T.y + Math.sin(an) * rr, fo: v * .8 }); });
  }, { every: 33 });
}
// Протокол Петли: золотые призраки запомненных позиций + циферблат у Ключа
function loopViz(G, { tok, col, snap }) {
  const F = follower(G), D = DPI;
  const gh = (snap || []).map(s => {
    const ring = circle({ x: s.x, y: s.y, r: s.r * 1.02, stroke: col, so: 0, sw: D * .035, fill: col, fo: 0, layer: "DRAWING" });
    ring.style.strokeDash = [D * .14, D * .1];
    const hand = line({ pts: [{ x: 0, y: 0 }, { x: 0, y: -s.r * .6 }], stroke: col, so: 0, sw: D * .03, layer: "DRAWING" });
    const th = line({ pts: [s, s], stroke: col, so: 0, sw: D * .015 }); th.style.strokeDash = [D * .06, D * .1];
    return { s, ring, hand, th };
  });
  const dial = circle({ r: 1, stroke: col, so: 0, sw: D * .04, fill: col, fo: 0, n: 60 });
  const rune = circle({ r: 1, stroke: col, so: 0, sw: D * .02, n: 60 }); rune.style.strokeDash = [D * .05, D * .08, D * .15, D * .08];
  const ticks = clockTicks({ x: 0, y: 0 }, 1).map(t => line({ pts: t, stroke: col, so: 0, sw: D * .03 }));
  const hm = line({ pts: [{ x: 0, y: 0 }, { x: 0, y: -.85 }], stroke: WH, so: 0, sw: D * .04 }), hh = line({ pts: [{ x: 0, y: 0 }, { x: 0, y: -.55 }], stroke: col, so: 0, sw: D * .06 });
  const items = [...gh.flatMap(g => [g.ring, g.hand, g.th]), dial, rune, ...ticks, hh, hm];
  return loop(items, (sec, P, a) => {
    const v = a.v;
    gh.forEach((g, i) => {
      const f = .55 + .25 * Math.sin(sec * 2 + i);
      set(P, g.ring, { so: v * f, fo: v * .06, r: sec * 15 });
      set(P, g.hand, { x: g.s.x, y: g.s.y, r: -sec * 90, so: v * .6 });
      const C = G(g.s.id);
      set(P, g.th, C && C.vis !== false && V.dist(C, g.s) > g.s.r * .8 ? { pts: [C, g.s], so: v * .35 } : { so: 0 });
    });
    const K = F(tok);
    if (!K) return hide(P, [dial, rune, ...ticks, hh, hm]);
    const R = Math.max(K.r * 2.4, D * 1.8), sw = w => w / R;
    set(P, dial, { x: K.x, y: K.y, s: R, sw: sw(D * .04), so: v * .8, fo: v * .05 });
    set(P, rune, { x: K.x, y: K.y, s: R * 1.12, sw: sw(D * .02) / 1.12, r: sec * 10, so: v * .6 });
    ticks.forEach(t => set(P, t, { x: K.x, y: K.y, s: R, sw: sw(D * .03), so: v * .75 }));
    set(P, hm, { x: K.x, y: K.y, s: R, sw: sw(D * .04), r: sec * 72, so: v });
    set(P, hh, { x: K.x, y: K.y, s: R, sw: sw(D * .06), r: sec * 6, so: v });
  }, { every: 40 });
}
// Протокол Тишины: тёмные волны расходятся по арене, над Ключом — знак тишины
function silence(G, { tok, col, glow }) {
  const F = follower(G), D = DPI;
  const rip = [0, 1, 2].map(() => circle({ r: 1, fill: col, fo: 0, stroke: glow, so: 0, sw: D * .05, layer: "DRAWING", n: 64 }));
  const bg = circle({ r: D * .3, fill: NAVY, fo: 0, stroke: glow, so: 0, sw: D * .03 });
  const spk = poly({ pts: [{ x: -.5, y: -.2 }, { x: -.2, y: -.2 }, { x: .1, y: -.5 }, { x: .1, y: .5 }, { x: -.2, y: .2 }, { x: -.5, y: .2 }].map(p => ({ x: p.x * D * .3, y: p.y * D * .3 })), fill: glow, fo: 0 });
  const waves = [1, 2].map(k => line({ pts: arcPts({ x: D * .02, y: 0 }, D * .1 * k, -.8, .8, 8), stroke: glow, so: 0, sw: D * .025 }));
  const sl = line({ pts: [{ x: -D * .2, y: -D * .2 }, { x: D * .2, y: D * .2 }], stroke: "#FF6B6B", so: 0, sw: D * .04 });
  const items = [...rip, bg, spk, ...waves, sl];
  return loop(items, (sec, P, a) => {
    const K = F(tok); if (!K) return hide(P, items);
    const v = a.v, Rm = D * 9;
    rip.forEach((it, k) => { const ph = ((sec / 3) + k / 3) % 1, rr = Math.max(K.r, D * .5) + ph * Rm; set(P, it, { x: K.x, y: K.y, s: rr, sw: D * .05 / rr, fo: v * .12 * (1 - ph), so: v * .55 * (1 - ph) }); });
    const c = { x: K.x, y: K.y - Math.max(K.r, D * .5) - D * .45 + Math.sin(sec * 2) * D * .04 };
    set(P, bg, { x: c.x, y: c.y, fo: v * .7, so: v }); set(P, spk, { x: c.x, y: c.y, fo: v });
    waves.forEach(w => set(P, w, { x: c.x, y: c.y, so: v * .25 })); set(P, sl, { x: c.x, y: c.y, so: v });
  }, { every: 40 });
}

// Реестр: kind → функция(G, параметры) → циклическая анимация
export const AURA = { nets, weave: web, charge, grab, appro, stun, open, recal, core, keyGlow, veins, wall, perm, loop: loopViz, silence };
