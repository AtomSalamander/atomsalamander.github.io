// Одноразовые анимации способностей Эмерджентности. Всё рисуется векторно локальными объектами.
// Координаты — в пикселях сцены; токен = {x, y, r}.
import {
  DPI, TAU, V, c01, out3, out2, in2, inOut, backOut, lerp, rnd, env, seg, bez, spawn,
  poly, line, circle, ringPts, ellPts, hexPts, arcPts, starPts, shardPts, boltPts, crackSet, partial, offs,
} from "./engine.js";
import {titanTouch} from './touch.js';
import { film,rail } from './astra.js';
import { PAL } from "./const.js";

const { cy: CY, cy2: CY2, navy: NAVY, white: WH, bone: BONE, bone2: BONE2, boneDk: BONEDK, lens: LENS, lens2: LENS2 } = PAL;
const set = (P, it, q) => P.set(it.id, q);
const once = (delay, dur, items, f) => spawn(delay, items, { dur, f });

// ──────────────────────── базовые эффекты ────────────────────────
export function flash(c, R, col = CY, dur = 650, d = 0, peak = .85) {
  return film('flash',c,R,dur,d,{col,alpha:peak,gain:p=>Math.min(1,p*45)});
}
export function shock(c, R, col = CY, dur = 700, d = 0, w = 1) {
  return film('shock',c,R,dur,d,{col,opt:[Math.max(.012,DPI*.048*w/R),0,0]});
}
export function sparks(c, n, R, cols = [CY, CY2, WH], dur = 900, d = 0, o = {}) {
  const its = [], v = [];
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + rnd(-1, 1) * (o.spread ?? .6) : rnd(0, TAU), sz = DPI * rnd(.035, .08) * (o.size || 1);
    its.push(poly({ x: c.x, y: c.y, pts: starPts(sz, sz * .3, 2, rnd(0, TAU)), fill: cols[i % cols.length], fo: 0 }));
    v.push({ a, r: R * rnd(.4, 1.1), sp: rnd(-6, 6), up: o.up ? R * rnd(.3, .9) : 0 });
  }
  return once(d, dur, its, (p, P) => {
    its.forEach((it, i) => {
      const q = v[i], e = out2(p), r = q.r * e;
      set(P, it, { x: c.x + Math.cos(q.a) * r, y: c.y + Math.sin(q.a) * r - q.up * e, r: q.sp * p * 57, fo: env(p, .05, .6) * .95, s: 1 - p * .5 });
    });
  });
}
export function shards(c, n, R, col = CY2, dur = 1000, d = 0, o = {}) {
  // Keep the directed spray on punches; radial chips share a single plate.
  if(o.dir==null)return film('flecks',c,R,dur,d,{col,pad:3.2,opt:[n,Math.min(.21,DPI*.135*(o.size||1)/R),.18]});
  const list=Array.from({length:n},(_,i)=>({it:poly({pts:shardPts(DPI*rnd(.06,.15)),fill:i%3?col:WH,fo:0}),ang:o.dir+rnd(-1,1)*(o.spread??.7),len:R*rnd(.4,1.1),rot:rnd(-240,240)}));
  return once(d,dur,list.map(v=>v.it),(p,P)=>{for(const v of list){const q=V.pol(c,v.len*out3(p),v.ang);set(P,v.it,{...q,r:v.rot*p,fo:env(p,.04,.5)});}});
}
export function cracks(c, R, col = CY, dur = 1400, d = 0, o = {}) {
  return film('crack',c,R,dur,d,{col,layer:o.layer,gain:p=>env(p,.035,.36)});
}
export function bolt(A, B, col = CY, dur = 400, d = 0, w = 1, jag = .16) {
  return rail('bolt',A,B,DPI,dur,d,{col,margin:DPI*(jag*2+.37),vec:L=>[L,jag,.043*w]});
}
// Шестигранный щит (соты внутри круга)
export function hexLattice(R, s) {
  const out = [], w = Math.sqrt(3) * s, n = Math.ceil(R / s) + 1;
  for (let q = -n; q <= n; q++) for (let r = -n; r <= n; r++) {
    const x = w * (q + r / 2), y = 1.5 * s * r;
    if (Math.hypot(x, y) <= R - s * .4) out.push({ x, y });
  }
  return out;
}
export function hexShield(c, R, col = CY, dur = 800, d = 0) {
  return film('shield',c,R,dur,d,{col});
}
// Разлом: тёмная дыра с голубой кромкой (как дыра в груди на арте)
export function rift(c, R, dur, d = 0, open = .12, close = .15) {
  return film('iris',c,R,dur,d,{pad:3.1,gain:p=>p<open?out3(p/open):p>1-close?1-in2((p-1+close)/close):1});
}

// ──────────────────────── скелетная рука ────────────────────────
// Разлом остаётся на месте. Ключица вращает головку плеча вокруг разлома.
// На замахе углы костей задают силуэт; только на вылете решаем цепь до костяшек.
function touchRig(portal, impact, side, hand, hitAt) {
  const axis = V.ang(portal, impact), reach = V.dist(portal, impact);
  const angle = degrees => axis + side * degrees * Math.PI / 180;
  const clav = Math.min(hand * .91, reach * .27), kn = hand * .555;
  const shoulder = yaw => V.pol(portal, clav, angle(yaw));
  const range = V.dist(shoulder(43), impact);
  const margin = Math.min(.25 * hand, .067 * range);
  const bones = range + margin - kn;
  const upper = bones * .52, fore = bones - upper;
  const smooth = u => u * u * (3 - 2 * u);
  const phase = (t,a,b) => smooth(seg(t,a,b));
  const ready = 1580, release = 1655;

  // Три разных дуги. Плечевой пояс начинает уходить назад раньше плечевой кости;
  // согнутый локоть оказывается ЗА плечом, а кисть остаётся на оси предплечья.
  function chamber(t) {
    const A = shoulder(lerp(77, 151, phase(t, 670, 1440)));
    const El = V.pol(A, upper, angle(lerp(78, 158, phase(t, 740, 1510))));
    const a = angle(lerp(-5, 20, phase(t, 825, ready)));
    return { A, El, W: V.pol(El, fore, a), K: V.pol(El, fore + kn, a), a };
  }
  const loaded = chamber(ready), dir = V.norm(V.sub(impact, loaded.K));
  const normal = V.mul(V.perp(dir), side);
  function pose(t) {
    const g = out3(seg(t, 200, 800));
    if (t <= ready) {
      const q = chamber(t);
      // Только материализация меняет длину костей; к началу замаха рука в полном масштабе.
      return { A: V.lerp(portal,q.A,g), El: V.lerp(portal,q.El,g), W: V.lerp(portal,q.W,g), a: q.a, g };
    }
    // Плечо уже разворачивается вперёд, пока кулак на мгновение остаётся в задней точке.
    const recover = phase(t, hitAt + 140, hitAt + 560);
    const A = shoulder(lerp(151, 43, phase(t, ready, hitAt - 28)) + 10 * recover);
    const u = seg(t, release, hitAt), travel = u * u * (2.25 - 1.25 * u);
    const through = phase(t, hitAt + 60, hitAt + 125);
    const after = margin * (.60 * through - 1.75 * recover);
    const K = V.add(V.add(V.lerp(loaded.K, impact, travel), V.mul(dir, after)),
      V.mul(normal, Math.min(hand * .16, range * .05) * Math.sin(Math.PI * travel)));

    // IK до ударной грани, а не до свободной кисти: запястье не заламывается у токена.
    const distal = fore + kn, raw = V.dist(A,K), aim = raw > 1e-6 ? V.norm(V.sub(K,A)) : dir;
    const d = Math.max(Math.abs(upper - distal) + 1e-6, Math.min(upper + distal - 1e-6, raw));
    const x = (upper * upper - distal * distal + d * d) / (2 * d);
    const y = side * Math.sqrt(Math.max(0, upper * upper - x * x));
    const El = V.add(A, V.add(V.mul(aim,x), V.mul(V.perp(aim),y)));
    const a = V.ang(El, V.add(A,V.mul(aim,d)));
    return { A, El, W: V.pol(El,fore,a), a, g };
  }
  return { pose, dir, loaded };
}

// Кость: анатомическая сужающаяся форма с утолщениями на суставах
function bonePts(a, b, wa, wb) {
  const L = V.dist(a, b);
  if (L < 1) return [{ x: a.x, y: a.y }, { x: a.x + 1, y: a.y }, { x: a.x, y: a.y + 1 }];
  const d = V.norm(V.sub(b, a)), n = V.perp(d), m1 = V.lerp(a, b, .28), m2 = V.lerp(a, b, .72), k = Math.min(DPI * .06, L * .12);
  const P = (o, nn, w) => ({ x: o.x + n.x * nn * w, y: o.y + n.y * nn * w });
  return [
    V.sub(a, V.mul(d, k)), P(a, .55, wa), P(m1, .3, wa), P(m2, .3, wb), P(b, .55, wb), V.add(b, V.mul(d, k)),
    P(b, -.55, wb), P(m2, -.3, wb), P(m1, -.3, wa), P(a, -.55, wa),
  ];
}

// Кисть в локальных координатах (x — вперёд). curl 0 — раскрытая ладонь, 1 — массивный кулак.
function handGeom(W, ang, H, curl, t, side) {
  const T = p => { const q = V.rot({ x: p.x * H, y: p.y * H * side }, ang); return { x: W.x + q.x, y: W.y + q.y }; };
  const sW = lerp(1, 1.15, curl);
  const palm = [
    [-.12, -.17 * sW], [.08, -.25 * sW], [.35, -.27 * sW],
    [lerp(.42, .48, curl), -.13 * sW], [lerp(.43, .49, curl), .06 * sW],
    [.37, .24 * sW], [.10, .26 * sW], [-.12, .17 * sW],
  ].map(([x, y]) => T({ x, y }));
  const fingers = [], knuckles = [];
  const by = [-.20, -.07, .07, .20], lenK = [.90, 1.10, 1.02, .82], spread = [-.26, -.09, .09, .26];
  for (let f = 0; f < 4; f++) {
    const bx = lerp(.39 - Math.abs(by[f]) * .14, .44 - Math.abs(by[f]) * .06, curl);
    const byC = by[f] * lerp(1, 1.08, curl);
    const base = { x: bx, y: byC };
    const a0 = spread[f] * (1 - curl * .92) + Math.sin(t * 5 + f) * .055 * (1 - curl);
    const L = [.34, .28, .22];
    let po = { ...base }; const openPts = [po];
    for (let k = 0; k < 3; k++) {
      const l = L[k] * lenK[f];
      po = { x: po.x + Math.cos(a0) * l, y: po.y + Math.sin(a0) * l };
      openPts.push(po);
    }
    const closedPts = [
      base,
      { x: bx + .12, y: byC * .98 },
      { x: bx + .04, y: byC * .94 },
      { x: bx - .11, y: byC * .90 },
    ];
    const pts = openPts.map((p, k) => T({ x: lerp(p.x, closedPts[k].x, curl), y: lerp(p.y, closedPts[k].y, curl) }));
    fingers.push(pts);
    knuckles.push(curl > .5 ? pts[1] : pts[3]);
  }
  const thOpen = [{ x: .06, y: -.24 }, { x: .24, y: -.46 }, { x: .42, y: -.54 }];
  const thClosed = [{ x: .08, y: -.27 }, { x: .31, y: -.29 }, { x: .35, y: -.08 }];
  const th = thOpen.map((p, k) => T({ x: lerp(p.x, thClosed[k].x, curl), y: lerp(p.y, thClosed[k].y, curl) }));
  fingers.push(th);
  knuckles.push(th[2]);
  return { palm, fingers, tips: knuckles };
}

// Пролом реальности в точке удара: тёмная воронка-провал, раскол пространства, разлетающиеся гексы матрицы и направленный фронт
function realityFracture(E, punchAng, R, d, v) {
  const D = DPI;
  // 1. Мгновенный чёрный провал реальности с рваной белой/циановой кромкой
  const voidCore = poly({ x: E.x, y: E.y, pts: starPts(R * .95, R * .50, 9, rnd(0, TAU)), fill: "#02060F", fo: 0, stroke: WH, so: 0, sw: D * .055 });
  const voidRim = poly({ x: E.x, y: E.y, pts: starPts(R * 1.18, R * .66, 9, rnd(0, TAU)), stroke: CY2, so: 0, sw: D * .045 });
  once(d, 440, [voidRim, voidCore], (p, P) => {
    const s = p < .22 ? lerp(.15, 1.15, out3(p / .22)) : lerp(1.15, .04, in2((p - .22) / .78));
    const a = p < .22 ? 1 : 1 - (p - .22) / .78;
    set(P, voidCore, { s, fo: a * .96, so: a, r: p * 35 });
    set(P, voidRim, { s: s * 1.1, so: a * .88, r: -p * 55 });
  });
  // 2. Диагональный пространственный разлом-вспышка поперёк удара (как треснувший экран реальности)
  const slashA = punchAng + Math.PI / 2 + rnd(-.25, .25);
  const slashS = V.pol(E, R * 1.75, slashA), slashE = V.pol(E, R * 1.75, slashA + Math.PI);
  const sDark = line({ pts: [E, E], stroke: "#02060F", so: 0, sw: D * .22 });
  const sGlow = line({ pts: [E, E], stroke: CY2, so: 0, sw: D * .12 });
  const sCore = line({ pts: [E, E], stroke: WH, so: 0, sw: D * .04 });
  const sPts = boltPts(slashS, slashE, .11, 10);
  once(d, 680, [sDark, sGlow, sCore], (p, P) => {
    const g = out3(seg(p, 0, .2)), a = p < .25 ? 1 : 1 - (p - .25) / .75;
    const pts = sPts.map(q => V.lerp(E, q, g));
    set(P, sDark, { pts, so: a * .85 });
    set(P, sGlow, { pts, so: a * .75 });
    set(P, sCore, { pts, so: a });
  });
  // 3. Разлетающиеся гексы матрицы пространства (Система ломает сетку реальности)
  const hexes = [];
  for (let i = 0; i < 10; i++) {
    const cone = i < 6 ? punchAng + rnd(-.85, .85) : rnd(0, TAU);
    const r0 = R * rnd(.15, .52), dist = R * rnd(1.35, 2.85), sz = D * rnd(.17, .31);
    hexes.push({
      it: poly({ x: E.x, y: E.y, pts: hexPts(sz), fill: i % 3 ? CY : "#02060F", fo: 0, stroke: i % 2 ? WH : CY2, so: 0, sw: D * .026 }),
      a: cone, r0, dist, sp: rnd(-260, 260),
    });
  }
  once(d, 980, hexes.map(h => h.it), (p, P) => {
    const e = out3(p), a = env(p, .04, .55);
    for (const h of hexes) {
      const rr = h.r0 + h.dist * e;
      set(P, h.it, { x: E.x + Math.cos(h.a) * rr, y: E.y + Math.sin(h.a) * rr, r: h.sp * p, s: lerp(1.15, .35, p), fo: a * .34, so: a * .95 });
    }
  });
  // 4. Направленная эллиптическая ударная волна (сминает пространство по вектору удара)
  const w1 = poly({ x: E.x, y: E.y, pts: ellPts(R * .42, R * 1.18, punchAng, 36), stroke: CY2, so: 0, sw: D * .085 });
  const w2 = poly({ x: E.x, y: E.y, pts: ellPts(R * .32, R * .92, punchAng, 32), stroke: WH, so: 0, sw: D * .038 });
  once(d + 20, 640, [w1, w2], (p, P) => {
    const e = out3(p), shift = R * (v === "miss" ? 1.4 : 1.9) * e, a = 1 - p;
    const cx = E.x + Math.cos(punchAng) * shift, cy = E.y + Math.sin(punchAng) * shift;
    set(P, w1, { x: cx, y: cy, s: lerp(.3, 1.6, e), so: a * .88 });
    set(P, w2, { x: cx, y: cy, s: lerp(.25, 1.45, e), so: a * .96 });
  });
}

// Касание Системы: из разлома рядом с боссом вырастает костяная рука с локтевым суставом,
// складывается на замахе за плечом босса, затем разворачивается от плеча до костяшек.
// v: "fail" — попала и спасбросок провален (нити висят отдельным эффектом), "ok" — попала, спасбросок успешен, "miss" — промах
export function touch(B,T,v="fail",side=-1) {
  side=side===1?1:-1;
  return titanTouch(B,T,v,side,()=>vectorTouch(B,T,v,side));
}
function vectorTouch(B,T,v,side) {
  const D = DPI, DUR = 3750;
  const hitAt = 1850;
  const dir = V.dist(T,B) > 1e-6 ? V.norm(V.sub(T,B)) : { x: 1, y: 0 };
  const nrm = V.perp(dir);
  const H = Math.max(D * .9, T.r * 1.25);
  let E = { x: T.x, y: T.y };
  if (v === "miss") E = V.add(E, V.add(V.mul(nrm, side * (T.r + H * .85)), V.mul(dir, H * .35)));
  const S = V.add(B, V.add(V.mul(dir, -B.r * .25), V.mul(nrm, side * Math.max(B.r * .85, D * .65))));
  // При перекрывающихся токенах кисть должна помещаться между разломом и точкой контакта.
  const handSize = Math.min(H, .73 * V.dist(S,E));
  const rig = touchRig(S, E, side, handSize, hitAt);
  const punchDir = rig.dir, punchAng = Math.atan2(punchDir.y, punchDir.x), W_peak = rig.loaded.K;

  const its = [];
  const mk = o => { const it = o.closed === false ? line(o) : poly(o); its.push(it); return it; };

  // Шлейф-разрыв пространства вдоль траектории удара (самый нижний слой)
  const smearVoid = mk({ fill: "#02060F", fo: 0, stroke: CY, so: 0, sw: D * .045 });
  const smearGlow = mk({ closed: false, stroke: CY2, so: 0, sw: H * .75 });
  const speedLines = [0, 1, 2, 3, 4].map(() => mk({ closed: false, stroke: WH, so: 0, sw: D * .032 }));

  // Короткая ключица связывает подвижное плечо с неподвижным устьем разлома.
  const clavicle = mk({ fill: BONE2, stroke: BONEDK, sw: D * .028, tension: .24 });
  const shoulderCap = mk({ fill: BONE, stroke: BONEDK, sw: D * .028, tension: .28 });
  // 2 звена руки: плечо (0) и предплечье (1, с двойной костью)
  const bones = [0, 1].map(() => ({
    glow: mk({ closed: false, stroke: CY, so: 0, sw: H * .85 }),
    b: mk({ fill: BONE, fo: 0, stroke: BONEDK, so: 0, sw: D * .032, tension: .32 }),
    hi: mk({ closed: false, stroke: "#F4FAFF", so: 0, sw: H * .05 }),
    vein: mk({ closed: false, stroke: CY2, so: 0, sw: D * .028 }),
  }));
  const ulna = mk({ fill: BONE2, fo: 0, stroke: BONEDK, so: 0, sw: D * .025, tension: .3 });

  // Локтевой сустав (с острым костяным гребнем и светящимся ядром) + запястье
  const elbow = {
    spur: mk({ fill: BONE2, fo: 0, stroke: BONEDK, so: 0, sw: D * .028 }),
    j: mk({ fill: BONE, fo: 0, stroke: BONEDK, so: 0, sw: D * .03, pts: ringPts(1, 22) }),
    c: mk({ fill: CY2, fo: 0, pts: ringPts(1, 14) }),
  };
  const wrist = {
    j: mk({ fill: BONE2, fo: 0, stroke: BONEDK, so: 0, sw: D * .025, pts: ringPts(1, 18) }),
    c: mk({ fill: CY2, fo: 0, pts: ringPts(1, 12) }),
  };

  // Искажение пространства ПОД кулаком (обнимает кулак ореолом сингулярности, не скрывая костяшки)
  const singHalo = mk({ fill: "#02060F", fo: 0, stroke: CY2, so: 0, sw: D * .045, pts: ringPts(1, 28) });
  const warpRings = [0, 1].map(k => mk({ stroke: k ? WH : CY2, so: 0, sw: D * (k ? .026 : .042), pts: hexPts(1) }));
  const pullLines = [0, 1, 2, 3, 4, 5].map(k => ({
    it: mk({ closed: false, stroke: k % 2 ? WH : CY2, so: 0, sw: D * .022 }),
    a: k / 6 * TAU + rnd(-.22, .22), r: H * rnd(1.5, 2.35),
  }));

  // Кисть / Кулак (поверх сингулярности, всегда чётко читается)
  const hand = {
    glow: mk({ fill: CY, fo: 0, pts: ringPts(1, 28) }),
    knuckGlow: mk({ fill: WH, fo: 0, pts: ringPts(1, 18) }),
    palm: mk({ fill: BONE, fo: 0, stroke: BONEDK, so: 0, sw: D * .032, tension: .28 }),
    pv: [0, 1, 2].map(() => mk({ closed: false, stroke: CY2, so: 0, sw: D * .022 })),
    fo: [0, 1, 2, 3, 4].map(() => mk({ closed: false, stroke: BONEDK, so: 0, sw: H * .12, tension: .25 })),
    ff: [0, 1, 2, 3, 4].map(() => mk({ closed: false, stroke: BONE, so: 0, sw: H * .082, tension: .25 })),
    tip: [0, 1, 2, 3, 4].map(() => mk({ fill: CY2, fo: 0, pts: ringPts(1, 10) })),
    bolts: [0, 1, 2, 3].map(() => mk({ closed: false, stroke: WH, so: 0, sw: D * .028 })),
  };

  once(0, DUR, its, (p, P) => {
    const t = p * DUR, sec = t / 1000;
    const { A, El, W, a: handAng, g } = rig.pose(t);
    const dz = seg(t, 2500, 3550), rec = inOut(seg(t, hitAt + 140, hitAt + 560));
    const curl = c01(inOut(seg(t, 650, 1160)) - rec * .35);

    const vis = idx => g <= .001 ? 0 : c01(1 - (dz * 1.45 - idx * .28) / .38);
    const alArm0 = vis(2), alArm1 = vis(1), alHand = vis(0) * c01(g * 2.5 - .35);

    // Плечо и предплечье
    set(P, clavicle, { pts: bonePts(S, A, handSize * .30, handSize * .44), fo: alArm0, so: alArm0 });
    // Несимметричная суставная чашка: по её силуэту виден поворот плечевой кости.
    const capAng = V.ang(A, El);
    const cap = [[-.21,-.17],[-.07,-.28],[.18,-.23],[.28,-.08],[.15,.18],[-.08,.25],[-.23,.10]]
      .map(([x,y]) => V.add(A, V.rot({x:x*handSize*g, y:y*handSize*g*side}, capAng)));
    set(P, shoulderCap, { pts: cap, fo: alArm0, so: alArm0 });
    const segs = [[A, El, H * .46, H * .34, alArm0], [El, W, H * .32, H * .21, alArm1]];
    segs.forEach(([a, b, wa, wb, al], i) => {
      const O = bones[i];
      const chargeGlow = (t > 1150 && t < hitAt + 250) ? .08 : 0;
      set(P, O.glow, { pts: [a, b], so: al * (.09 + chargeGlow + .03 * Math.sin(sec * 10 + i)), sw: wa * 1.8 });
      set(P, O.b, { pts: bonePts(a, b, wa, wb), fo: al, so: al });
      const nn = V.perp(V.norm(V.sub(b, a))), ofs = V.mul(nn, wa * .14 * side);
      set(P, O.hi, { pts: [V.add(V.lerp(a, b, .18), ofs), V.add(V.lerp(a, b, .82), ofs)], so: al * .48, sw: wa * .09 });
      set(P, O.vein, { pts: boltPts(V.lerp(a, b, .06), V.lerp(a, b, .94), .06, 7), so: al * (.55 + Math.random() * .42) });
    });

    // Вторая кость предплечья (анатомическая пара)
    const fDir = V.norm(V.sub(W, El)), fNrm = V.perp(fDir);
    const uA = V.add(V.lerp(El, W, .08), V.mul(fNrm, -side * H * .13));
    const uB = V.add(V.lerp(El, W, .92), V.mul(fNrm, -side * H * .07));
    set(P, ulna, { pts: bonePts(uA, uB, H * .14, H * .10), fo: alArm1, so: alArm1 });

    // Локоть + острый костяной гребень по внешней биссектрисе сгиба
    const v1 = V.norm(V.sub(A, El)), v2 = V.norm(V.sub(W, El));
    let bis = V.sub({ x: 0, y: 0 }, V.add(v1, v2));
    bis = V.len(bis) > .05 ? V.norm(bis) : V.mul(fNrm, side);
    const bPerp = V.perp(bis);
    const spurPts = [
      V.add(El, V.mul(bPerp, H * .18)),
      V.add(El, V.mul(bis, H * .38)),
      V.sub(El, V.mul(bPerp, H * .18)),
    ];
    const alEl = Math.max(alArm0, alArm1);
    set(P, elbow.spur, { pts: spurPts, fo: alEl, so: alEl });
    set(P, elbow.j, { x: El.x, y: El.y, s: H * .22, fo: alEl, so: alEl });
    set(P, elbow.c, { x: El.x, y: El.y, s: H * .085 * (1 + .35 * Math.sin(sec * 10)), fo: alEl * .95 });

    // Запястье
    set(P, wrist.j, { x: W.x, y: W.y, s: H * .14, fo: alArm1, so: alArm1 });
    set(P, wrist.c, { x: W.x, y: W.y, s: H * .055, fo: alArm1 * .85 });

    const h = handSize * g;
    const hg = handGeom(W, handAng, h, curl, sec, side);
    const hc = V.pol(W, h * .28, handAng);
    const knuckC = V.pol(W, h * .555, handAng);

    // Искажение пространства ПОД кулаком (1150 – 1750 мс)
    const warpP = seg(t, 1150, 1740);
    if (warpP > 0 && warpP < 1) {
      const sEnv = t < 1670 ? out2(seg(t, 1150, 1500)) : 1 - seg(t, 1670, 1740);
      const haloR = H * lerp(.95, .64, seg(t, 1150, 1670));
      set(P, singHalo, { x: hc.x, y: hc.y, s: haloR, fo: sEnv * .55, so: sEnv * .9 });
      warpRings.forEach((it, k) => {
        const cyc = ((t - 1150) / 310 + k * .5) % 1;
        const rr = H * lerp(2.0, .42, in2(cyc));
        set(P, it, { x: hc.x, y: hc.y, s: rr, r: (k ? -1 : 1) * sec * 190, so: env(cyc, .12, .18) * sEnv * .92 });
      });
      pullLines.forEach(pl => {
        const a = pl.a + sec * .95, rOut = pl.r * lerp(1.15, .62, seg(t, 1150, 1670));
        set(P, pl.it, { pts: boltPts(V.pol(hc, rOut, a), V.pol(hc, H * .48, a), .09, 5), so: sEnv * (.45 + Math.random() * .45) });
      });
    } else {
      set(P, singHalo, { fo: 0, so: 0 });
      warpRings.forEach(it => set(P, it, { so: 0 }));
      pullLines.forEach(pl => set(P, pl.it, { so: 0 }));
    }

    // Отрисовка кисти/кулака
    const chGlow = t > 1150 && t < hitAt + 280 ? .09 : 0;
    set(P, hand.glow, { x: hc.x, y: hc.y, s: H * (.72 + .16 * curl), fo: alHand * (.08 + .07 * curl + chGlow) });
    const kPeak = t > 1350 && t < hitAt + 140 ? env(seg(t, 1350, hitAt + 140), .25, .25) : 0;
    set(P, hand.knuckGlow, { x: knuckC.x, y: knuckC.y, s: H * (.22 + .16 * kPeak), fo: alHand * kPeak * .55 });
    set(P, hand.palm, { pts: hg.palm, fo: alHand, so: alHand });
    hand.pv.forEach((it, k) => set(P, it, { pts: boltPts(W, hg.fingers[k + 1][0], .06, 4), so: alHand * (.55 + Math.random() * .4) }));
    hg.fingers.forEach((f, k) => { set(P, hand.fo[k], { pts: f, so: alHand }); set(P, hand.ff[k], { pts: f, so: alHand }); });
    hg.tips.forEach((tp, k) => set(P, hand.tip[k], { x: tp.x, y: tp.y, s: H * (.05 + .022 * curl) * (1 + Math.random() * .4), fo: alHand * (.55 + .45 * curl) }));

    // Молнии вокруг кулака и между локтем и кулаком
    const charged = t > 1150 && t < 2450;
    hand.bolts.forEach((it, k) => {
      if (!charged || Math.random() < .26) { set(P, it, { so: 0 }); return; }
      if (k === 3) {
        set(P, it, { pts: boltPts(El, hc, .22, 7), so: alHand * .85 });
      } else {
        const a1 = rnd(0, TAU), a2 = a1 + rnd(.9, 2.3);
        set(P, it, { pts: boltPts(V.pol(hc, H * .56, a1), V.pol(hc, H * .64, a2), .30, 6), so: alHand * .95 });
      }
    });

    // Шлейф-разрыв пространства во время выстрела кулака (1690 – 2220 мс)
    const smP = seg(t, 1690, 2220);
    if (smP > 0 && smP < 1) {
      const smA = t < hitAt ? out2(seg(t, 1690, hitAt)) : 1 - out2(seg(t, hitAt, 2220));
      const head = t < hitAt ? knuckC : E;
      const tail = V.lerp(W_peak, head, t < hitAt ? .02 : seg(t, hitAt, 2220) * .72);
      const pNrm = V.perp(punchDir);
      const wHead = H * .62 * smA, wTail = H * .06;
      const wedge = [
        V.add(tail, V.mul(pNrm, wTail)), V.add(head, V.mul(pNrm, wHead)),
        V.add(head, V.mul(punchDir, H * .22)),
        V.sub(head, V.mul(pNrm, wHead)), V.sub(tail, V.mul(pNrm, wTail)),
      ];
      set(P, smearVoid, { pts: wedge, fo: smA * .78, so: smA * .95 });
      set(P, smearGlow, { pts: [tail, head], so: smA * .42, sw: H * .85 * smA });
      speedLines.forEach((it, k) => {
        const off = (k - 2) * H * .30;
        const a0 = V.add(V.lerp(tail, head, .06 + (k % 2) * .12), V.mul(pNrm, off));
        const a1 = V.add(head, V.mul(pNrm, off * .65));
        set(P, it, { pts: [a0, a1], so: smA * (.72 + Math.random() * .28) });
      });
    } else {
      set(P, smearVoid, { fo: 0, so: 0 });
      set(P, smearGlow, { so: 0 });
      speedLines.forEach(it => set(P, it, { so: 0 }));
    }
  });

  // Разлом у плеча, из которого вырывается рука
  rift(S, H * .58, 3650, 0, .08, .12);
  cracks(S, H * 1.15, CY, 1450, 80, { n: 6, w: .75 });

  // Удар: пролом реальности + направленный выброс энергии
  const impR = Math.max(T.r * 1.55, H * 1.15);
  realityFracture(E, punchAng, impR, hitAt, v);
  flash(E, Math.max(T.r * 1.85, H * 1.4), v === "miss" ? CY : WH, 650, hitAt, 1);
  shock(E, Math.max(T.r * 3.1, H * 2.75), CY, 850, hitAt, 1.35);
  shock(E, Math.max(T.r * 2.1, H * 1.8), WH, 620, hitAt + 75, .75);
  cracks(E, Math.max(T.r * 2.2, H * 1.9), CY, 2100, hitAt, { layer: "DRAWING", n: 9, w: 1.1 });
  sparks(E, 26, Math.max(T.r * 2.6, H * 2.2), [CY, CY2, WH], 1050, hitAt, { dir: punchAng, spread: 1.1 });
  shards(E, 14, Math.max(T.r * 2.4, H * 2.0), CY2, 1050, hitAt + 20, { dir: punchAng, spread: 1.25 });
  if (v === "ok") hexShield(T, T.r * 1.3, CY, 850, hitAt + 220);

  // Рассыпание на искры от кисти через локоть к плечу
  const { A: Ae, El: Ee, W: We } = rig.pose(DUR);
  const dissPts = [We, V.lerp(We, Ee, .5), Ee, V.lerp(Ee, Ae, .5), S];
  dissPts.forEach((q, i) => sparks(q, 8, H * .95, [CY, CY2, WH], 950, 2500 + i * 185, { up: true, size: .85 }));
}

// Остальные действия и Протоколы вынесены в отдельную партитуру.
export * from './finale.js';

// Геометрия щупальца от A к Tip с волной (используется и в висящем эффекте)
export function tentPts(A, Tip, sec, amp, n = 16, side = 1) {
  const d = V.sub(Tip, A), L = V.len(d) || 1, nn = V.perp(V.norm(d)), pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = Math.sin(u * Math.PI) * (Math.sin(u * 7 - sec * 4) * .6 + side * .7) * amp;
    pts.push({ x: A.x + d.x * u + nn.x * w, y: A.y + d.y * u + nn.y * w });
  }
  return pts;
}
export const TENT = { skin: "#B5C7D6", dk: "#2C4157", seg: 5 };
// Набор объектов щупальца и функция отрисовки
export function tentacleKit() {
  const D = DPI, segs = [];
  for (let i = 0; i < TENT.seg; i++) { const w = lerp(D * .34, D * .1, i / (TENT.seg - 1)); segs.push({ o: line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: TENT.dk, so: 0, sw: w + D * .05, tension: .4 }), f: line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: TENT.skin, so: 0, sw: w, tension: .4 }) }); }
  const vein = line({ pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }], stroke: CY2, so: 0, sw: D * .025, tension: .4 });
  const og = circle({ r: D * .42, fill: CY, fo: 0 }), orb = circle({ r: D * .22, fill: "#CFF8FF", fo: 0, stroke: WH, so: 0, sw: D * .025 });
  const oc = circle({ r: D * .1, fill: CY2, fo: 0 }), hl = circle({ r: D * .05, fill: "#FFFFFF", fo: 0 });
  const items = [...segs.flatMap(s => [s.o, s.f]), vein, og, orb, oc, hl];
  function draw(P, pts, a, sec) {
    const n = pts.length - 1, per = n / TENT.seg;
    segs.forEach((s, i) => { const sl = pts.slice(Math.floor(i * per), Math.min(n, Math.ceil((i + 1) * per)) + 1); set(P, s.o, { pts: sl, so: a }); set(P, s.f, { pts: sl, so: a }); });
    set(P, vein, { pts, so: a * (.5 + .3 * Math.sin(sec * 7)) });
    const tp = pts[n];
    set(P, og, { x: tp.x, y: tp.y, fo: a * (.22 + .08 * Math.sin(sec * 6)) }); set(P, orb, { x: tp.x, y: tp.y, fo: a * .45, so: a });
    set(P, oc, { x: tp.x, y: tp.y, fo: a * .85, s: 1 + .25 * Math.sin(sec * 5) }); set(P, hl, { x: tp.x - DPI * .07, y: tp.y - DPI * .08, fo: a * .9 });
  }
  return { items, draw };
}
export function eyeShape(c, w) {
  const up = [], lo = [];
  for (let i = 0; i <= 12; i++) { const x = -w + 2 * w * i / 12, y = w * .52 * (1 - (x / w) ** 2); up.push({ x: c.x + x, y: c.y - y }); lo.push({ x: c.x - x, y: c.y + y }); }
  return up.concat(lo);
}
export function clockTicks(c, R) { const o = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? .1 : .2; o.push([V.pol(c, R * (1 - l), a), V.pol(c, R, a)]); } return o; }
