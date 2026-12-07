// node light/tests/panel.mjs — панель на заглушке DOM (без WebGL): черновик, правка выделенных, пресеты, кнопки.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { return s === "https://esm.sh/@owlbear-rodeo/sdk@3" ? { url: new URL("./sdk-fixture.mjs", import.meta.url).href, shortCircuit: true } : n(s, c); } });

const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
const els = new Map();
const el = id => {
  if (!els.has(id)) {
    const e = { id, value: "", textContent: "", checked: false, hidden: false, disabled: false, dataset: {}, children: [], type: "",
      classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, toggle(c, on) { on ?? !this.set.has(c) ? this.set.add(c) : this.set.delete(c); } },
      addEventListener() {}, getContext: () => null, matches: () => false, dispatchEvent() {} };
    let html = ""; Object.defineProperty(e, "innerHTML", { get: () => html, set: v => { html = v; } });
    els.set(id, e);
  }
  return els.get(id);
};
globalThis.document = { getElementById: el, body: el("body"), activeElement: null, hidden: false, addEventListener() {} };
globalThis.devicePixelRatio = 1; globalThis.requestAnimationFrame = () => 0;

const fx = await import("./sdk-fixture.mjs");
const OBR = fx.default;
const { KEY, DF_KEY, LS, PRESETS, fromPreset, norm } = await import("../const.js");
const { buildAnchor } = await import("../anchor.js");
const grid = { dpi: 150, per: 5 };
const A = buildAnchor(fromPreset(PRESETS[0]), { x: 100, y: 100 }, grid), B = buildAnchor(fromPreset(PRESETS[4]), { x: 900, y: 100 }, grid);
await OBR.scene.items.addItems([A, B]);
const subs = [];
OBR.player.onChange = f => subs.push(f);
await import("../panel.js");
const settle = async (ms = 1) => { for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, ms)); };
await settle();

assert.ok(el("body").classList.set.has("gm"), "GM layout");
assert.match(el("presets").innerHTML, /Факел/); assert.match(el("presets").innerHTML, /Костёр/);
assert.match(el("list").innerHTML, /Факел/); assert.match(el("list").innerHTML, /Фонарь/);
// черновик: ползунок «Тусклый свет» не даёт яркому стать больше тусклого
el("dim").value = "10"; el("bright").value = "20"; el("dim").oninput();
let d = norm(JSON.parse(store.get(LS.draft)));
assert.equal(d.dim, 10); assert.equal(d.bright, 10, "bright clamped to dim");
// выделили факел → правка применяется к источнику, а не к черновику
for (const f of subs) await f({ selection: [A.id], role: "GM" }); await settle();
assert.match(el("modeT").innerHTML, /Выбрано: 1/); assert.equal(el("editActs").hidden, false);
el("color").value = "#5fe6ff"; el("color").oninput();
el("power").value = "1.5"; el("power").oninput();
await settle(10);
let a = fx.scene.get(A.id);
assert.equal(norm(a.metadata[KEY]).color, "#5fe6ff"); assert.equal(norm(a.metadata[KEY]).power, 1.5);
assert.equal(norm(JSON.parse(store.get(LS.draft))).color, "#ff8a2b", "draft untouched in edit mode");
// туман: вторичный тип уходит в Dynamic Fog
el("fogType").value = "SECONDARY"; el("fogType").onchange(); await settle(10);
assert.equal(fx.scene.get(A.id).metadata[DF_KEY].lightType, "SECONDARY");
// пресет на выделенном: меняется вид, тип тумана сохраняется
await el("presets").onclick({ target: { closest: s => (s === ".pre" ? { dataset: { id: "candle" } } : null) } }); await settle(10);
a = fx.scene.get(A.id);
assert.equal(norm(a.metadata[KEY]).kind, "candle"); assert.equal(a.name, "🕯️ Свеча"); assert.equal(a.metadata[DF_KEY].lightType, "SECONDARY");
// выключить → Dynamic Fog снят
await el("toggle").onclick(); await settle(10);
assert.equal(fx.scene.get(A.id).metadata[DF_KEY], undefined); assert.equal(norm(fx.scene.get(A.id).metadata[KEY]).on, false);
// закрепление/откреп
await el("lock").onclick(); await settle(); assert.equal(fx.scene.get(A.id).locked, false);
// токен + «На выделенный токен»
fx.scene.set("tok", { id: "tok", type: "IMAGE", layer: "CHARACTER", position: { x: 5, y: 6 }, visible: true, metadata: {} });
for (const f of subs) await f({ selection: ["tok"], role: "GM" }); await settle();
assert.equal(el("attach").disabled, false);
await el("attach").onclick(); await settle();
assert.ok([...fx.scene.values()].some(i => i.attachedTo === "tok" && i.metadata[KEY]), "attached to token");
// все выкл / удалить
await el("allOff").onclick(); await settle();
assert.ok([...fx.scene.values()].filter(i => i.metadata[KEY]).every(i => !norm(i.metadata[KEY]).on && !i.metadata[DF_KEY]));
for (const f of subs) await f({ selection: [B.id], role: "GM" }); await settle();
await el("del").onclick(); await settle();
assert.equal(fx.scene.has(B.id), false);
// качество
el("quality").value = "eco"; el("quality").onchange(); assert.equal(store.get(LS.quality), "eco");
console.log("PANEL: черновик, правка выделенного, туман, пресеты, вкл/выкл, закрепление, токен, удаление, качество — OK");
