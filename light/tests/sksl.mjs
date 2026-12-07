// Мини-компилятор подмножества SkSL → JS. Нужен только для тестов:
// строгая проверка типов (как в Skia: без неявного int→float, размеры векторов, перегрузки)
// и CPU-рендер превью шейдера. Это не замена реальному Skia, но ловит почти все опечатки.
const ALIAS = { half: "float", half2: "float2", half3: "float3", half4: "float4", vec2: "float2", vec3: "float3", vec4: "float4" };
const TYPES = new Set(["float", "int", "bool", "float2", "float3", "float4", "void", ...Object.keys(ALIAS)]);
const T = t => ALIAS[t] || t;
const dim = t => (t === "float" || t === "int" || t === "bool" ? 1 : t.startsWith("float") ? +t.slice(5) : 0);
const isVec = t => /^float[234]$/.test(t);
const isF = t => t === "float" || isVec(t);
const vec = n => (n === 1 ? "float" : "float" + n);

function lex(src) {
  const out = []; let i = 0, line = 1;
  const re = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(\d+\.\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|\d+(?:e[+-]?\d+)?)|([A-Za-z_]\w*)|(\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||[-+*/%=<>!?:;,.(){}\[\]])/y;
  while (i < src.length) {
    re.lastIndex = i; const m = re.exec(src);
    if (!m) throw new Error(`lex: unexpected '${src[i]}' at line ${line}`);
    const s = m[0]; line += (s.match(/\n/g) || []).length; i = re.lastIndex;
    if (m[1] != null) out.push({ k: "num", v: s, f: /[.e]/.test(s), line });
    else if (m[2] != null) out.push({ k: "id", v: s, line });
    else if (m[3] != null) out.push({ k: "op", v: s, line });
  }
  out.push({ k: "eof", v: "<eof>", line }); return out;
}

function parse(toks) {
  let p = 0;
  const peek = (o = 0) => toks[p + o], next = () => toks[p++];
  const is = v => toks[p].v === v && toks[p].k !== "num";
  const eat = v => { if (!is(v)) throw new Error(`parse: expected '${v}' got '${toks[p].v}' at line ${toks[p].line}`); return next(); };
  const isType = () => toks[p].k === "id" && TYPES.has(toks[p].v);
  const PREC = { "||": 3, "&&": 4, "==": 5, "!=": 5, "<": 6, ">": 6, "<=": 6, ">=": 6, "+": 7, "-": 7, "*": 8, "/": 8, "%": 8 };
  function primary() {
    const t = next();
    if (t.k === "num") return { n: "num", v: +t.v, f: t.f, line: t.line };
    if (t.k === "id") return { n: "id", v: t.v, line: t.line };
    if (t.v === "(") { const e = expr(); eat(")"); return e; }
    if (t.v === "-" || t.v === "!" || t.v === "+") return { n: "un", op: t.v, a: unary(), line: t.line };
    throw new Error(`parse: unexpected '${t.v}' at line ${t.line}`);
  }
  function unary() { return postfix(primary()); }
  function postfix(e) {
    for (;;) {
      if (is("(")) { next(); const args = []; if (!is(")")) { do args.push(assign()); while (is(",") && next()); } eat(")"); e = { n: "call", f: e, args, line: e.line }; }
      else if (is(".")) { next(); const t = next(); e = { n: "mem", o: e, m: t.v, line: t.line }; }
      else if (is("++") || is("--")) { const t = next(); e = { n: "post", op: t.v, a: e, line: t.line }; }
      else return e;
    }
  }
  function bin(min) {
    let l = unary();
    for (;;) { const t = peek(); const pr = t.k === "op" ? PREC[t.v] : 0; if (!pr || pr < min) return l; next(); const r = bin(pr + 1); l = { n: "bin", op: t.v, a: l, b: r, line: t.line }; }
  }
  function tern() { const c = bin(3); if (is("?")) { next(); const a = assign(); eat(":"); const b = assign(); return { n: "tern", c, a, b, line: c.line }; } return c; }
  function assign() { const l = tern(); if (["=", "+=", "-=", "*=", "/="].some(is)) { const t = next(); return { n: "asg", op: t.v, l, r: assign(), line: t.line }; } return l; }
  const expr = assign;
  function decl(isConst) {
    const type = next().v, vars = [];
    do { const name = next().v; let init = null; if (is("=")) { next(); init = assign(); } vars.push({ name, init }); } while (is(",") && next());
    return { n: "decl", type, vars, isConst, line: toks[p - 1].line };
  }
  function stmt() {
    if (is("{")) { next(); const body = []; while (!is("}")) body.push(stmt()); next(); return { n: "block", body }; }
    if (is("if")) { next(); eat("("); const c = expr(); eat(")"); const a = stmt(); let b = null; if (is("else")) { next(); b = stmt(); } return { n: "if", c, a, b }; }
    if (is("for")) { next(); eat("("); const init = isType() ? decl(false) : { n: "expr", e: expr() }; eat(";"); const c = expr(); eat(";"); const step = expr(); eat(")"); return { n: "for", init, c, step, body: stmt() }; }
    if (is("return")) { const line = next().line; const e = is(";") ? null : expr(); eat(";"); return { n: "ret", e, line }; }
    if (is("const")) { next(); const d = decl(true); eat(";"); return d; }
    if (isType()) { const d = decl(false); eat(";"); return d; }
    const e = expr(); eat(";"); return { n: "expr", e };
  }
  const prog = [];
  while (peek().k !== "eof") {
    if (is("uniform")) { next(); const type = next().v; const name = next().v; eat(";"); prog.push({ n: "uniform", type, name }); continue; }
    if (is("const")) { next(); const d = decl(true); eat(";"); prog.push(d); continue; }
    if (!isType()) throw new Error(`parse: top-level '${peek().v}' at line ${peek().line}`);
    const type = next().v, name = next().v; eat("("); const params = [];
    if (!is(")")) { do { const pt = next().v; params.push({ type: pt, name: next().v }); } while (is(",") && next()); }
    eat(")"); const body = stmt(); prog.push({ n: "fn", type, name, params, body });
  }
  return prog;
}

// Встроенные функции: проверка типов и JS-реализация
const cw = f => (...a) => { const n = a.find(Array.isArray)?.length; if (!n) return f(...a); return Array.from({ length: n }, (_, i) => f(...a.map(x => (Array.isArray(x) ? x[i] : x)))); };
const RT = {
  sin: cw(Math.sin), cos: cw(Math.cos), tan: cw(Math.tan), exp: cw(Math.exp), exp2: cw(x => 2 ** x), log: cw(Math.log), log2: cw(Math.log2), sqrt: cw(Math.sqrt), abs: cw(Math.abs),
  floor: cw(Math.floor), ceil: cw(Math.ceil), fract: cw(x => x - Math.floor(x)), sign: cw(Math.sign), pow: cw(Math.pow),
  mod: cw((x, y) => x - y * Math.floor(x / y)), min: cw(Math.min), max: cw(Math.max), clamp: cw((x, a, b) => Math.min(b, Math.max(a, x))),
  mix: cw((a, b, t) => a + (b - a) * t), step: cw((e, x) => (x < e ? 0 : 1)),
  smoothstep: cw((a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }),
  length: v => (Array.isArray(v) ? Math.hypot(...v) : Math.abs(v)), dot: (a, b) => (Array.isArray(a) ? a.reduce((s, x, i) => s + x * b[i], 0) : a * b),
  normalize: v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); },
  atan: (y, x) => (x === undefined ? cw(Math.atan)(y) : cw(Math.atan2)(y, x)),
};
const SIG = {
  gen1: ["sin", "cos", "tan", "exp", "exp2", "log", "log2", "sqrt", "abs", "floor", "ceil", "fract", "sign", "normalize"],
  gen2: ["pow"], genS2: ["mod", "min", "max"],
};
function builtinType(name, ts) {
  const all = ts.every(isF); if (!all) return null;
  if (SIG.gen1.includes(name) && ts.length === 1) return ts[0];
  if (name === "atan") { if (ts.length === 1) return ts[0]; if (ts.length === 2 && ts[0] === ts[1]) return ts[0]; return null; }
  if (SIG.gen2.includes(name) && ts.length === 2 && ts[0] === ts[1]) return ts[0];
  if (SIG.genS2.includes(name) && ts.length === 2 && (ts[1] === ts[0] || ts[1] === "float")) return ts[0];
  if (name === "clamp" && ts.length === 3 && ts.slice(1).every(t => t === ts[0] || t === "float") && ts[1] === ts[2]) return ts[0];
  if (name === "mix" && ts.length === 3 && ts[0] === ts[1] && (ts[2] === ts[0] || ts[2] === "float")) return ts[0];
  if (name === "step" && ts.length === 2 && (ts[0] === ts[1] || ts[0] === "float")) return ts[1];
  if (name === "smoothstep" && ts.length === 3 && ts[0] === ts[1] && (ts[0] === ts[2] || ts[0] === "float")) return ts[2];
  if (name === "length" && ts.length === 1) return "float";
  if (name === "dot" && ts.length === 2 && ts[0] === ts[1]) return "float";
  return null;
}

export function compile(src) {
  const prog = parse(lex(src));
  const fns = new Map(), uniforms = new Map(), globals = [];
  const err = (m, node) => { throw new Error(`type: ${m}${node?.line ? " at line " + node.line : ""}`); };
  for (const d of prog) if (d.n === "fn") { const key = d.name; if (!fns.has(key)) fns.set(key, []); fns.get(key).push(d); d.js = `f_${d.name}_${fns.get(key).length}`; }
  let scopes = [], retType = null;
  const lookup = (n, node) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); err(`undeclared '${n}'`, node); };
  const declare = (n, t, isConst, node) => { const s = scopes[scopes.length - 1]; if (s.has(n)) err(`redeclared '${n}'`, node); if (RT[n] || fns.has(n)) err(`'${n}' shadows a function`, node); s.set(n, { t: T(t), isConst, js: "v_" + n }); };
  const ARITH = { "+": "add", "-": "sub", "*": "mul", "/": "div" };
  function E(e) {
    switch (e.n) {
      case "num": return { c: String(e.v), t: e.f ? "float" : "int" };
      case "id": { const v = lookup(e.v, e); return { c: v.js, t: v.t, lv: v }; }
      case "un": { const a = E(e.a); if (e.op === "!") { if (a.t !== "bool") err("! on non-bool", e); return { c: `(!${a.c})`, t: "bool" }; } if (a.t === "bool") err("unary - on bool", e); return { c: dim(a.t) > 1 ? `V.neg(${a.c})` : `(${e.op}${a.c})`, t: a.t }; }
      case "bin": {
        const a = E(e.a), b = E(e.b), op = e.op;
        if (op === "&&" || op === "||") { if (a.t !== "bool" || b.t !== "bool") err(`${op} needs bool`, e); return { c: `(${a.c}${op}${b.c})`, t: "bool" }; }
        if (["<", ">", "<=", ">=", "==", "!="].includes(op)) { if (a.t !== b.t || dim(a.t) !== 1 || a.t === "bool" && !["==", "!="].includes(op)) err(`compare ${a.t} ${op} ${b.t}`, e); return { c: `(${a.c}${op === "==" ? "===" : op === "!=" ? "!==" : op}${b.c})`, t: "bool" }; }
        if (op === "%") err("% not allowed in this subset", e);
        if (a.t === "bool" || b.t === "bool") err(`arith on bool`, e);
        if (a.t === b.t) { if (dim(a.t) === 1) return { c: a.t === "int" && op === "/" ? `Math.trunc(${a.c}/${b.c})` : `(${a.c}${op}${b.c})`, t: a.t }; return { c: `V.${ARITH[op]}(${a.c},${b.c})`, t: a.t }; }
        if (a.t === "float" && isVec(b.t) || b.t === "float" && isVec(a.t)) return { c: `V.${ARITH[op]}(${a.c},${b.c})`, t: isVec(a.t) ? a.t : b.t };
        err(`type mismatch ${a.t} ${op} ${b.t}`, e);
      }
      case "tern": { const c = E(e.c), a = E(e.a), b = E(e.b); if (c.t !== "bool") err("ternary cond not bool", e); if (a.t !== b.t) err(`ternary branches ${a.t}/${b.t}`, e); return { c: `(${c.c}?${a.c}:${b.c})`, t: a.t }; }
      case "mem": {
        const o = E(e.o); const n = dim(o.t); if (!isVec(o.t)) err(`swizzle on ${o.t}`, e);
        const map = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 }; const idx = [...e.m].map(ch => map[ch]);
        if (idx.some(i => i == null || i >= n) || idx.length > 4) err(`bad swizzle .${e.m} on ${o.t}`, e);
        return { c: idx.length === 1 ? `${o.c}[${idx[0]}]` : `[${idx.map(i => `${o.c}[${i}]`).join(",")}]`, t: vec(idx.length), sw: { o, idx } };
      }
      case "post": { const a = E(e.a); if (!a.lv || a.t !== "int") err("++ on non-int var", e); return { c: `${a.c}${e.op}`, t: "int" }; }
      case "asg": {
        const r = E(e.r); let l = E(e.l);
        const target = l.lv || l.sw?.o.lv; if (!target) err("assign to non-lvalue", e); if (target.isConst) err("assign to const", e);
        let val = r;
        if (e.op !== "=") { const op = e.op[0]; if (!(l.t === r.t || isVec(l.t) && r.t === "float")) err(`compound ${l.t} ${e.op} ${r.t}`, e); val = { c: dim(l.t) > 1 ? `V.${ARITH[op]}(${l.c},${r.c})` : `(${l.c}${op}${r.c})`, t: l.t }; }
        else if (l.t !== r.t) err(`assign ${r.t} to ${l.t}`, e);
        if (l.sw) { const { o, idx } = l.sw; if (new Set(idx).size !== idx.length) err("duplicate swizzle lvalue", e); return { c: `(${o.c}=V.set(${o.c},[${idx}],${val.c}))`, t: l.t }; }
        return { c: `(${l.c}=V.cp(${val.c}))`, t: l.t };
      }
      case "call": {
        if (e.f.n !== "id") err("call of non-identifier", e);
        const name = e.f.v, args = e.args.map(E), ts = args.map(a => a.t);
        if (TYPES.has(name)) {
          const t = T(name);
          if (t === "float" || t === "int") { if (args.length !== 1 || dim(ts[0]) !== 1 || ts[0] === "bool") err(`bad ${t}()`, e); return { c: t === "int" ? `Math.trunc(${args[0].c})` : `(+${args[0].c})`, t }; }
          if (!isVec(t)) err(`constructor ${name}`, e);
          const n = dim(t), total = ts.reduce((s, x) => s + dim(x), 0);
          if (ts.some(x => x === "bool")) err("bool in vector ctor", e);
          if (args.length === 1 && dim(ts[0]) === 1) return { c: `V.splat(${args[0].c},${n})`, t };
          if (total !== n) err(`${name} needs ${n} components, got ${total}`, e);
          return { c: `V.cat(${args.map(a => a.c).join(",")})`, t };
        }
        if (fns.has(name)) {
          const d = fns.get(name).find(d => d.params.length === ts.length && d.params.every((p, i) => T(p.type) === ts[i]));
          if (!d) err(`no overload ${name}(${ts.join(",")})`, e);
          return { c: `${d.js}(${args.map(a => a.c).join(",")})`, t: T(d.type) };
        }
        if (RT[name]) { const t = builtinType(name, ts); if (!t) err(`builtin ${name}(${ts.join(",")})`, e); return { c: `B.${name}(${args.map(a => a.c).join(",")})`, t }; }
        err(`unknown function ${name}`, e);
      }
    }
    err("unknown expr " + e.n, e);
  }
  function S(s) {
    switch (s.n) {
      case "block": { scopes.push(new Map()); const c = s.body.map(S).join("\n"); scopes.pop(); return `{${c}}`; }
      case "decl": return s.vars.map(v => { let c = ""; if (v.init) { const i = E(v.init); if (i.t !== T(s.type)) err(`init ${i.t} into ${s.type} '${v.name}'`, s); c = `=V.cp(${i.c})`; } else if (s.isConst) err("const without init", s); declare(v.name, s.type, s.isConst, s); return `let v_${v.name}${c};`; }).join("");
      case "if": { const c = E(s.c); if (c.t !== "bool") err("if cond not bool", s.c); return `if(${c.c})${S(wrap(s.a))}${s.b ? "else " + S(wrap(s.b)) : ""}`; }
      case "for": { scopes.push(new Map()); const i = S(s.init).replace(/;$/, ""); const c = E(s.c), st = E(s.step); if (c.t !== "bool") err("for cond", s); const b = S(wrap(s.body)); scopes.pop(); return `for(${i};${c.c};${st.c})${b}`; }
      case "ret": { if (!s.e) { if (retType !== "void") err("missing return value", s); return "return;"; } const r = E(s.e); if (r.t !== retType) err(`return ${r.t} from ${retType}`, s); return `return ${r.c};`; }
      case "expr": return E(s.e).c + ";";
    }
    err("unknown stmt " + s.n);
  }
  const wrap = s => (s.n === "block" ? s : { n: "block", body: [s] });
  scopes.push(new Map());
  let code = "";
  for (const d of prog) {
    if (d.n === "uniform") { declare(d.name, d.type, true, d); uniforms.set(d.name, T(d.type)); code += `let v_${d.name}=U.${d.name};\n`; }
    else if (d.n === "decl") code += S(d) + "\n";
  }
  for (const d of prog) if (d.n === "fn") {
    retType = T(d.type); scopes.push(new Map()); d.params.forEach(p => declare(p.name, p.type, false, d));
    const body = S(d.body); scopes.pop();
    if (retType !== "void" && !/return/.test(body)) err(`function ${d.name} has no return`);
    code += `function ${d.js}(${d.params.map(p => "v_" + p.name).join(",")})${body}\n`;
  }
  const main = fns.get("main")?.[0];
  if (!main || T(main.type) !== "float4" || main.params.length !== 1 || T(main.params[0].type) !== "float2") throw new Error("type: need half4 main(float2)");
  code += `return ${main.js};`;
  const V = {
    cp: x => (Array.isArray(x) ? x.slice() : x), splat: (x, n) => Array(n).fill(x), cat: (...a) => a.flat(),
    neg: a => a.map(x => -x), set: (v, idx, val) => { const o = v.slice(); idx.forEach((i, k) => { o[i] = Array.isArray(val) ? val[k] : val; }); return o; },
  };
  for (const [k, f] of Object.entries({ add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b })) V[k] = cw(f);
  const factory = new Function("U", "V", "B", code);
  return {
    uniforms,
    bind(U) {
      for (const [n, t] of uniforms) {
        if (!(n in U)) throw new Error(`uniform '${n}' not provided`);
        const v = U[n]; const want = dim(t);
        const got = typeof v === "number" ? 1 : Array.isArray(v) ? v.length : -1;
        if (got !== want) throw new Error(`uniform '${n}' expects ${t}`);
      }
      return factory(U, V, RT);
    },
  };
}

// Перевод униформ OBR ({name, value:{x,y,z}}) в формат интерпретатора
export function obrUniforms(list, extra) {
  const U = { ...extra };
  for (const { name, value } of list) U[name] = typeof value === "number" ? value : "z" in value ? [value.x, value.y, value.z] : [value.x, value.y];
  return U;
}
