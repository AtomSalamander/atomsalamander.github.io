// CPU-превью шейдера: node light/tests/preview.mjs [out-dir]
// Рисует тёмный «каменный пол», поверх — свет в режиме SCREEN, как в Owlbear.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { compile, obrUniforms } from "./sksl.mjs";
import { glowSksl, glowGeometry, glowUniforms } from "../shader.js";
import { PRESETS, fromPreset, norm } from "../const.js";

const out = process.argv[2] || "/tmp/light-preview";
mkdirSync(out, { recursive: true });

function png(w, h, rgb) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(rgb[y * w * 3 + x] * 255))); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// Ночная карта: плиты 150px, швы, лёгкий шум. Очень тёмная, как сцена под туманом.
function floor(wx, wy) {
  const cx = Math.floor(wx / 150), cy = Math.floor(wy / 150), fx = wx / 150 - cx, fy = wy / 150 - cy;
  const seam = Math.min(fx, 1 - fx, fy, 1 - fy) < .035 ? .45 : 1;
  const t = .75 + .5 * hash(cx, cy), n = .85 + .3 * hash(Math.floor(wx / 9), Math.floor(wy / 9));
  const v = .085 * t * n * seam;
  return [v * 1.05, v * .98, v * .9];
}
const BLEND = {
  SCREEN: (d, s) => d + s - d * s,
  PLUS: (d, s) => Math.min(1, d + s),
  SRC_OVER: (d, s, a) => s + d * (1 - a),
  COLOR_DODGE: (d, s, a) => { if (a <= 0) return d; const sc = s / a; const dd = d <= 0 ? 0 : sc >= 1 ? 1 : Math.min(1, d / (1 - sc)); return a * dd + d * (1 - a); },
};

function render(cfg, id, opts) {
  const { quality = "high", time = 3.7, view = "full", size = 300, gm = false } = opts; const mix = BLEND[opts.blend || cfg.blend];
  const dpi = 150, per = 5, geo = glowGeometry(cfg, dpi, per);
  const prog = compile(glowSksl(quality));
  const U = obrUniforms(glowUniforms(cfg, geo, id, { gm, marks: true }), { size: [2 * geo.B, 2 * geo.B], time });
  const main = prog.bind(U);
  // мир: источник в (0,0); full — весь радиус тусклого света, zoom — 1:1 вокруг пламени
  const span = view === "full" ? geo.B * 1.08 : Math.max(geo.core * 3.2, 60);
  const img = new Float64Array(size * size * 3);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const wx = (px + .5) / size * 2 * span - span, wy = (py + .5) / size * 2 * span - span;
    const bg = floor(wx + 1e4, wy + 1e4);
    let c = [0, 0, 0, 0];
    if (Math.abs(wx) < geo.B && Math.abs(wy) < geo.B) c = main([wx + geo.B, wy + geo.B]);
    if (c.some(v => !Number.isFinite(v))) throw new Error(`NaN at ${px},${py}`);
    if (c[3] > 1.0001 || c[0] > c[3] + 1e-6 || c[1] > c[3] + 1e-6 || c[2] > c[3] + 1e-6) throw new Error(`not premultiplied ${c} at ${px},${py}`);
    const i = (py * size + px) * 3;
    for (let k = 0; k < 3; k++) img[i + k] = mix(bg[k], c[k], c[3]);
  }
  return img;
}

// сетка: N картинок size×size → одна
function sheet(tiles, cols, size, file) {
  const rows = Math.ceil(tiles.length / cols), W = cols * size + (cols + 1) * 4, H = rows * size + (rows + 1) * 4;
  const buf = new Float64Array(W * H * 3).fill(.02);
  tiles.forEach((t, n) => { const ox = 4 + (n % cols) * (size + 4), oy = 4 + Math.floor(n / cols) * (size + 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let k = 0; k < 3; k++) buf[((oy + y) * W + ox + x) * 3 + k] = t[(y * size + x) * 3 + k]; });
  writeFileSync(`${out}/${file}`, png(W, H, buf)); console.log("wrote", file, `${W}x${H}`);
}

const which = process.argv[3] || "all";
const t0 = Date.now();
if (which === "all" || which === "full") sheet(PRESETS.map(p => render(fromPreset(p), p.id, { view: "full", size: 200 })), 4, 200, "full.png");
if (which === "all" || which === "zoom") sheet(PRESETS.map(p => render(fromPreset(p), p.id, { view: "zoom", size: 200 })), 4, 200, "zoom.png");
if (which === "all" || which === "anim") {
  const pick = ["torch", "fire", "candle", "light"].map(id => PRESETS.find(p => p.id === id));
  const tiles = []; for (const p of pick) for (const t of [1.0, 1.35, 1.7, 2.05, 2.4]) tiles.push(render(fromPreset(p), p.id, { view: "zoom", size: 160, time: t }));
  sheet(tiles, 5, 160, "anim.png");
}
if (which === "all" || which === "modes") {
  const torch = fromPreset(PRESETS[0]);
  const tiles = [render(torch, "a", { view: "zoom", size: 200, quality: "high" }), render(torch, "a", { view: "zoom", size: 200, quality: "eco" }), render(torch, "a", { view: "zoom", size: 200, quality: "static" }),
    render(torch, "a", { view: "full", size: 200, gm: true }), render(norm({ ...torch, on: false }), "a", { view: "zoom", size: 200, gm: true }), render(norm({ ...torch, color: "#7dffb0" }), "a", { view: "zoom", size: 200 })];
  sheet(tiles, 3, 200, "modes.png");
}
if (which === "all" || which === "blend") {
  const torch = fromPreset(PRESETS[0]), tiles = [];
  for (const view of ["zoom", "full"]) for (const blend of ["SCREEN", "PLUS", "COLOR_DODGE", "SRC_OVER"]) tiles.push(render(torch, "a", { view, size: 200, blend }));
  sheet(tiles, 4, 200, "blend.png");
}
if (which.startsWith("one:")) {
  const p = PRESETS.find(p => p.id === which.slice(4)), tiles = [];
  for (const t of [1.0, 1.4, 1.8, 2.2]) tiles.push(render(fromPreset(p), p.id, { view: "zoom", size: 200, time: t }));
  tiles.push(render(fromPreset(p), p.id, { view: "full", size: 200 }));
  sheet(tiles, 5, 200, `one-${p.id}.png`);
}
console.log("ms", Date.now() - t0);
