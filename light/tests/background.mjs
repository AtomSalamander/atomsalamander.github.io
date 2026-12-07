// node light/tests/background.mjs [GM|PLAYER] [corner|center]   (Node 22+)
// Проверяет фон без сети: установку, синхронизацию шейдеров, Dynamic Fog, выключение, роль игрока, качество, сетку.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { return s === "https://esm.sh/@owlbear-rodeo/sdk@3" ? { url: new URL("./sdk-fixture.mjs", import.meta.url).href, shortCircuit: true } : n(s, c); } });

const role = process.argv[2] || "GM", pivot = process.argv[3] || "corner";
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const listeners = [];
globalThis.addEventListener = (type, f) => { if (type === "storage") listeners.push(f); };
const setLS = (k, v) => { store.set(k, v); listeners.forEach(f => f({ key: k })); };

const fx = await import("./sdk-fixture.mjs");
fx.env.role = role; fx.env.pivotCenter = pivot === "center";
const { KEY, DF_KEY, TAG, LS, norm, PRESETS, fromPreset } = await import("../const.js");
const { glowSksl } = await import("../shader.js");
const { compile, obrUniforms } = await import("./sksl.mjs");
const { buildAnchor } = await import("../anchor.js");
await import("../background.js");
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 1)); };
await settle();
const glows = () => [...fx.local.values()].filter(i => i.metadata?.[TAG]);

if (role === "GM") {
  assert.equal(fx.calls.tools.length, 1, "tool created");
  assert.equal(fx.calls.menus.length, 3, "context menus");
  const mode = fx.calls.modes[0];
  // 1. клик инструментом — ставит факел из черновика
  localStorage.setItem(LS.draft, JSON.stringify(fromPreset(PRESETS[0])));
  await mode.onToolClick({}, { pointerPosition: { x: 1000, y: 700 } }); await settle();
  const anchors = [...fx.scene.values()].filter(i => i.metadata[KEY]);
  assert.equal(anchors.length, 1, "one anchor");
  const A = anchors[0];
  assert.equal(A.layer, "PROP"); assert.equal(A.fillOpacity, 0); assert.equal(A.locked, true);
  assert.deepEqual(A.metadata[DF_KEY], { attenuationRadius: 1200, sourceRadius: 0, falloff: 1, innerAngle: 360, outerAngle: 360, lightType: "PRIMARY" }, "Dynamic Fog light: 40 ft = 8 cells");
  assert.deepEqual(fx.calls.selected.at(-1), [A.id], "new light selected");
  // 2. ровно один локальный шейдер на источник, привязан к якорю, центр совпадает с якорем
  let g = glows(); assert.equal(g.length, 1, "one local effect per light");
  assert.equal(g[0].attachedTo, A.id); assert.equal(g[0].effectType, "STANDALONE"); assert.equal(g[0].blendMode, "SCREEN"); assert.equal(g[0].layer, "MOUNT");
  assert.equal(g[0].sksl, glowSksl("high")); assert.equal(g[0].disableHit, true);
  const center = it => (pivot === "center" ? it.position : { x: it.position.x + it.width / 2, y: it.position.y + it.height / 2 });
  assert.deepEqual(center(g[0]), { x: 1000, y: 700 }, "effect centred on the anchor");
  // униформы совпадают с объявленными в шейдере
  compile(g[0].sksl).bind(obrUniforms(g[0].uniforms, { size: [g[0].width, g[0].height], time: 1 }));
  // 3. клик рядом с источником выделяет, а не ставит новый
  await mode.onToolClick({}, { pointerPosition: { x: 1010, y: 705 } }); await settle();
  assert.equal([...fx.scene.values()].filter(i => i.metadata[KEY]).length, 1, "click on light selects it");
  // 4. Ctrl+клик — по центру клетки
  await mode.onToolClick({}, { pointerPosition: { x: 320, y: 10 }, ctrlKey: true }); await settle();
  const B = [...fx.scene.values()].find(i => i.metadata[KEY] && i.id !== A.id);
  assert.deepEqual(B.position, { x: 375, y: 75 }, "snapped to cell centre");
  assert.equal(glows().length, 2);
  // 5. перетаскивание инструментом: превью локально, коммит один раз
  const before = fx.calls.sceneUpdates;
  mode.onToolDragStart({}, { pointerPosition: { x: 1000, y: 700 } });
  for (let k = 1; k <= 10; k++) { mode.onToolDragMove({}, { pointerPosition: { x: 1000 + k * 30, y: 700 } }); await new Promise(r => setTimeout(r, 5)); }
  await mode.onToolDragEnd({}, {}); await settle();
  assert.equal(fx.calls.sceneUpdates - before, 1, "one network write per drag");
  assert.deepEqual(fx.scene.get(A.id).position, { x: 1300, y: 700 });
  assert.deepEqual(center(fx.local.get(glows().find(x => x.attachedTo === A.id).id)), { x: 1300, y: 700 }, "glow follows");
  // 6. выключение через контекстное меню: туман снят, мастеру остаётся маркер
  const toggle = fx.calls.menus.find(m => m.id.endsWith("/toggle"));
  await toggle.onClick({ items: [fx.scene.get(A.id)] }); await settle();
  assert.equal(norm(fx.scene.get(A.id).metadata[KEY]).on, false); assert.equal(fx.scene.get(A.id).metadata[DF_KEY], undefined, "DF light removed when off");
  g = glows().find(x => x.attachedTo === A.id);
  const U = Object.fromEntries(g.uniforms.map(u => [u.name, u.value]));
  assert.equal(U.look.y, 0, "no glow when off"); assert.equal(U.mark.x, 2, "GM sees off-marker");
  await toggle.onClick({ items: [fx.scene.get(A.id)] }); await settle();
  assert.ok(fx.scene.get(A.id).metadata[DF_KEY], "DF light back");
  // 7. качество меняется у себя — шейдер заменяется, объектов не прибавляется
  setLS(LS.quality, "static"); await settle();
  assert.ok(glows().every(x => x.sksl === glowSksl("static")) && glows().length === 2, "static shader swapped in place");
  assert.ok(!glowSksl("static").includes("uniform float time"), "static has no time uniform");
  setLS(LS.marks, "0"); await settle();
  assert.ok(glows().every(x => x.uniforms.find(u => u.name === "mark").value.x === 0), "markers hidden");
  // 8. смена сетки → радиус тумана пересчитан
  fx.env.dpi = 100; await fx.emitGrid(); await settle();
  assert.equal(fx.scene.get(A.id).metadata[DF_KEY].attenuationRadius, 800, "DF radius follows grid");
  // 9. прикрепить к токену через контекстное меню
  fx.scene.set("tok", { id: "tok", type: "IMAGE", layer: "CHARACTER", position: { x: 50, y: 60 }, visible: true, metadata: {} });
  await fx.calls.menus.find(m => m.id.endsWith("/attach")).onClick({ items: [fx.scene.get("tok")] }); await settle();
  const T = [...fx.scene.values()].find(i => i.attachedTo === "tok");
  assert.ok(T?.metadata[KEY], "anchor attached to token"); assert.equal(glows().length, 3);
  // 10. удаление якоря убирает шейдер
  await fx.default.scene.items.deleteItems([B.id]); await settle();
  assert.equal(glows().length, 2, "glow removed with anchor");
  console.log(`GM (${pivot}): установка, привязка шейдера, Dynamic Fog, перетаскивание, вкл/выкл, качество, маркеры, сетка, токен, удаление — OK`);
} else {
  // Игрок: видит только включённые и видимые источники, без маркеров, без инструмента
  assert.equal(fx.calls.tools.length, 0, "no tool for players");
  const grid = { dpi: 150, per: 5 };
  const on = buildAnchor(fromPreset(PRESETS[1]), { x: 0, y: 0 }, grid);
  const off = buildAnchor({ ...fromPreset(PRESETS[3]), on: false }, { x: 500, y: 0 }, grid);
  const hidden = buildAnchor(fromPreset(PRESETS[4]), { x: 900, y: 0 }, grid); hidden.visible = false;
  const tok = { id: "hid-tok", type: "IMAGE", layer: "CHARACTER", position: { x: 0, y: 900 }, visible: false, metadata: {} };
  const carried = buildAnchor(fromPreset(PRESETS[0]), tok.position, grid, tok.id);
  const OBR = (await import("./sdk-fixture.mjs")).default;
  await OBR.scene.items.addItems([on, off, hidden, tok, carried]); await settle();
  const g = glows();
  assert.equal(g.length, 1, "player renders only lit, visible lights");
  assert.equal(g[0].attachedTo, on.id);
  assert.equal(g[0].uniforms.find(u => u.name === "mark").value.x, 0, "no GM markers for players");
  assert.equal(g[0].uniforms.find(u => u.name === "look").value.x, 6, "bonfire kind");
  console.log("PLAYER: только включённые видимые источники, без маркеров и инструмента — OK");
}
