// Живое превью в панели: тот же SkSL-шейдер, переведённый в GLSL (WebGL 1).
// Работает только пока панель открыта; при скрытии вкладки цикл останавливается.
import { glowSksl, glowGeometry, glowUniforms } from "./shader.js";

export function toGlsl(sksl) {
  const body = sksl.replace(/\bhalf4\b/g, "vec4").replace(/\bfloat2\b/g, "vec2").replace(/\bfloat3\b/g, "vec3").replace(/\bfloat4\b/g, "vec4")
    .replace("vec4 main(vec2 coord)", "vec4 sk_main(vec2 coord)");
  return `precision highp float;
uniform vec2 res;uniform vec3 pv;
${body}
float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 stone(vec2 w){vec2 c=floor(w/150.);vec2 f=w/150.-c;float seam=min(min(f.x,1.-f.x),min(f.y,1.-f.y))<.035?.45:1.;
 float v=.085*(.75+.5*ph(c))*(.85+.3*ph(floor(w/9.)))*seam;return vec3(v*1.05,v*.98,v*.9);}
void main(){vec2 fc=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 w=(fc-res*.5)*pv.x;vec3 bg=stone(w+10000.);
 vec4 c=vec4(0.);if(abs(w.x)<size.x*.5&&abs(w.y)<size.y*.5)c=sk_main(w+size*.5);
 vec3 o;if(pv.y<.5)o=bg+c.rgb-bg*c.rgb;else if(pv.y<1.5)o=min(bg+c.rgb,vec3(1.));else o=c.rgb+bg*(1.-c.a);
 gl_FragColor=vec4(o,1.);}`;
}

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const BL = { SCREEN: 0, PLUS: 1, SRC_OVER: 2 };

export function makePreview(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const progs = new Map();
  function program(quality) {
    if (progs.has(quality)) return progs.get(quality);
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, toGlsl(glowSksl(quality))));
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    progs.set(quality, p); return p;
  }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let state = null, close = true, raf = 0, t0 = performance.now();
  function frame() {
    raf = 0; if (!state || document.hidden) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const { cfg, quality, dpi, per } = state, geo = glowGeometry(cfg, dpi, per);
    let p; try { p = program(quality); } catch (e) { console.warn("[light] preview", e); state = null; canvas.dispatchEvent(new Event("previewerror")); return; }
    gl.viewport(0, 0, W, H); gl.useProgram(p);
    const loc = n => gl.getUniformLocation(p, n);
    const span = close ? Math.max(geo.core * 7, dpi * 1.4) : geo.B * 2.1;  // сколько пикселей сцены по высоте
    gl.uniform2f(loc("res"), W, H); gl.uniform3f(loc("pv"), span / H, BL[cfg.blend] ?? 0, 0);
    gl.uniform2f(loc("size"), 2 * geo.B, 2 * geo.B);
    const tl = loc("time"); if (tl) gl.uniform1f(tl, (performance.now() - t0) / 1000 + 10);
    for (const u of glowUniforms(cfg, geo, "preview", { gm: false })) gl.uniform3f(loc(u.name), u.value.x, u.value.y, u.value.z);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (quality !== "static") raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  document.addEventListener("visibilitychange", kick);
  return {
    set(cfg, quality, dpi, per) { state = { cfg, quality, dpi, per }; kick(); },
    toggle() { close = !close; kick(); return close; },
  };
}
