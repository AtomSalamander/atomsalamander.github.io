// Фон модуля «Освещение». Работает у каждого игрока.
//  • По синхронизированным «якорям» (невидимый кружок с метаданными) строит у себя ОДИН локальный шейдер на источник.
//    Анимация идёт в шейдере по встроенной униформе time: JS не обновляет кадры, по сети ничего не передаётся.
//  • Якорь несёт и метаданные официального Dynamic Fog → туман рассеивает сам Dynamic Fog, у всех игроков.
//  • Мастеру: инструмент «Свет» (клик — поставить, перетаскивание — сдвинуть) и пункты контекстного меню.
import OBR, { buildEffect } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { NS, KEY, DF_KEY, TAG, TOOL, MODE, ICON, LS, norm, fogLight } from "./const.js";
import { buildAnchor, patchLights } from "./anchor.js";
import { glowSksl, glowGeometry, glowUniforms } from "./shader.js";

let isGM = false, ready = false, dpi = 150, per = 5;
let pivot = { x: 0, y: 0 }, anchors = new Map();
const glowId = id => `${id}~${NS}`;
const readLS = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const quality = () => { const q = readLS(LS.quality, "high"); return q === "eco" || q === "static" ? q : "high"; };
const marks = () => readLS(LS.marks, "1") !== "0";
const note = m => OBR.notification.show(m).catch(() => {});

async function readGrid() {
  try { dpi = (await OBR.scene.grid.getDpi()) || 150; } catch { dpi = 150; }
  try { const s = await OBR.scene.grid.getScale(); per = Number(s?.parsed?.multiplier) || 5; } catch { per = 5; }
}

// Где у STANDALONE-эффекта точка position: в углу или в центре. Один раз на сцену.
async function calibrate() {
  const probe = buildEffect().effectType("STANDALONE").width(32).height(32).position({ x: 0, y: 0 })
    .sksl("half4 main(float2 p){return half4(0.);}").build();
  probe.visible = false; probe.locked = true; probe.disableHit = true;
  try {
    await OBR.scene.local.addItems([probe]);
    const b = await OBR.scene.local.getItemBounds([probe.id]);
    if (b.width > 0 && b.height > 0 && Number.isFinite(b.center.x + b.center.y)) pivot = { x: .5 - b.center.x / 32, y: .5 - b.center.y / 32 };
  } catch { /* по умолчанию — левый верхний угол */ }
  finally { try { await OBR.scene.local.deleteItems([probe.id]); } catch {} }
}

function placement(a, side) {
  return { x: a.position.x + (pivot.x - .5) * side, y: a.position.y + (pivot.y - .5) * side };
}

function describe(a, all) {
  const cfg = norm(a.metadata[KEY]);
  const parent = a.attachedTo ? all.get(a.attachedTo) : null;
  const hidden = a.visible === false || parent?.visible === false;
  if (!isGM && (hidden || !cfg.on)) return null;                  // игроку выключенный/скрытый свет не нужен совсем
  const geo = glowGeometry(cfg, dpi, per), side = 2 * geo.B;
  const shown = isGM && hidden ? { ...cfg, power: cfg.power * .45 } : cfg;
  const uniforms = glowUniforms(shown, geo, a.id, { gm: isGM, marks: marks() });
  const pos = placement(a, side);
  const sig = JSON.stringify([uniforms, Math.round(side), quality(), cfg.layer, cfg.blend, Math.round(pos.x), Math.round(pos.y)]);
  return { a, cfg, side, pos, uniforms, sig };
}

function buildGlow(w, z) {
  const it = buildEffect().effectType("STANDALONE").width(w.side).height(w.side).position(w.pos)
    .sksl(glowSksl(quality())).uniforms(w.uniforms).layer(w.cfg.layer)
    .attachedTo(w.a.id).disableAttachmentBehavior(["ROTATION", "SCALE", "VISIBLE", "COPY", "LOCKED"])
    .locked(true).disableHit(true).name("💡 свет").zIndex(z)
    .metadata({ [TAG]: { src: w.a.id, sig: w.sig } }).build();
  it.id = glowId(w.a.id); it.blendMode = w.cfg.blend; it.disableAutoZIndex = true;
  return it;
}

let busy = false, again = false;
async function reconcile() {
  if (busy) { again = true; return; }
  busy = true;
  try { do { again = false; await reconcileOnce(); } while (again); }
  catch (e) { console.warn("[light]", e); }
  busy = false;
}

async function reconcileOnce() {
  if (!ready) { anchors.clear(); return; }
  const items = await OBR.scene.items.getItems();
  const all = new Map(items.map(i => [i.id, i]));
  anchors = new Map(items.filter(i => i.metadata?.[KEY]).map(i => [i.id, i]));
  const have = new Map((await OBR.scene.local.getItems(i => !!i.metadata?.[TAG])).map(i => [i.id, i]));
  const add = [], upd = new Map(), keep = new Set();
  let z = 1;
  for (const a of anchors.values()) {
    const w = describe(a, all); if (!w) continue;
    const id = glowId(a.id), cur = have.get(id); keep.add(id); z++;
    if (!cur) add.push(buildGlow(w, z));
    else if (cur.metadata?.[TAG]?.sig !== w.sig) upd.set(id, w);
  }
  const gone = [...have.keys()].filter(id => !keep.has(id));
  if (gone.length) await OBR.scene.local.deleteItems(gone);
  if (add.length) await OBR.scene.local.addItems(add);
  if (upd.size) {
    const sksl = glowSksl(quality());
    await OBR.scene.local.updateItems([...upd.keys()], ds => {
      for (const d of ds) {
        const w = upd.get(d.id); if (!w) continue;
        d.width = w.side; d.height = w.side; d.position = w.pos; d.uniforms = w.uniforms;
        if (d.sksl !== sksl) d.sksl = sksl;          // шейдер меняется только при смене качества
        if (d.layer !== w.cfg.layer) d.layer = w.cfg.layer;
        if (d.blendMode !== w.cfg.blend) d.blendMode = w.cfg.blend;
        d.metadata[TAG] = { src: w.a.id, sig: w.sig };
      }
    });
  }
}

// ── мастер: пересчёт Dynamic Fog при смене масштаба сетки ──
async function resyncFog() {
  if (!isGM || !ready) return;
  const list = await OBR.scene.items.getItems(i => !!i.metadata?.[KEY]);
  const fix = list.filter(i => JSON.stringify(i.metadata[DF_KEY] ?? null) !== JSON.stringify(fogLight(norm(i.metadata[KEY]), dpi, per)));
  if (!fix.length) return;
  await OBR.scene.items.updateItems(fix.map(i => i.id), ds => {
    for (const d of ds) { const f = fogLight(norm(d.metadata[KEY]), dpi, per); if (f) d.metadata[DF_KEY] = f; else delete d.metadata[DF_KEY]; }
  });
}

// ── мастер: создание якоря ──
function draft() { try { return norm(JSON.parse(localStorage.getItem(LS.draft))); } catch { return norm({}); } }
// свой хит-тест: якоря невидимы и закреплены, на ev.target не полагаемся
function anchorAt(p) {
  let best = null, bd = Math.max(30, dpi * .3);
  for (const a of anchors.values()) { const d = Math.hypot(a.position.x - p.x, a.position.y - p.y); if (d < bd) { bd = d; best = a; } }
  return best;
}

let drag = null, dragTimer = 0;
async function setupGM() {
  await OBR.tool.create({ id: TOOL, icons: [{ icon: ICON, label: "Освещение", filter: { roles: ["GM"] } }], defaultMode: MODE });
  await OBR.tool.createMode({
    id: MODE,
    icons: [{ icon: ICON, label: "Поставить свет (клик), сдвинуть (перетащить), Ctrl — по сетке", filter: { activeTools: [TOOL], roles: ["GM"] } }],
    cursors: [{ cursor: "crosshair" }],
    onToolClick: async (_, ev) => {
      const hit = anchorAt(ev.pointerPosition);
      if (hit) { await OBR.player.select([hit.id]); return; }
      let pos = ev.pointerPosition;
      if (ev.ctrlKey || ev.metaKey) { try { pos = await OBR.scene.grid.snapPosition(pos, 1, false, true); } catch {} }
      const it = buildAnchor(draft(), pos, { dpi, per });
      await OBR.scene.items.addItems([it]);
      await OBR.player.select([it.id]).catch(() => {});
    },
    onToolDragStart: (_, ev) => {
      const hit = anchorAt(ev.pointerPosition);
      drag = hit ? { id: hit.id, from: { ...ev.pointerPosition }, orig: { ...hit.position }, pos: { ...hit.position } } : null;
    },
    onToolDragMove: (_, ev) => {
      if (!drag) return;
      drag.pos = { x: drag.orig.x + ev.pointerPosition.x - drag.from.x, y: drag.orig.y + ev.pointerPosition.y - drag.from.y };
      if (dragTimer) return;
      dragTimer = setTimeout(async () => {   // превью только локально, ~30 кадров/с
        dragTimer = 0; if (!drag) return;
        const a = anchors.get(drag.id); if (!a) return;
        const w = describe({ ...a, position: drag.pos }, new Map()); if (!w) return;
        await OBR.scene.local.updateItems([glowId(drag.id)], ds => { for (const d of ds) d.position = w.pos; }).catch(() => {});
      }, 33);
    },
    onToolDragEnd: async () => {
      const d = drag; drag = null; if (!d) return;
      await OBR.scene.items.updateItems([d.id], ds => { for (const it of ds) it.position = d.pos; });
    },
    onToolDragCancel: () => { drag = null; reconcile(); },
  });

  const isLight = { key: ["metadata", KEY], value: undefined, operator: "!=" };
  await OBR.contextMenu.create({
    id: `${NS}/toggle`,
    icons: [{ icon: ICON, label: "Свет: вкл / выкл", filter: { every: [isLight], roles: ["GM"] } }],
    onClick: async ctx => {
      const ids = ctx.items.filter(i => i.metadata?.[KEY]).map(i => i.id); if (!ids.length) return;
      const turnOn = !ctx.items.some(i => i.metadata?.[KEY] && norm(i.metadata[KEY]).on);
      await patchLights(ids, c => ({ ...c, on: turnOn }), { dpi, per });
    },
  });
  await OBR.contextMenu.create({
    id: `${NS}/edit`,
    icons: [{ icon: ICON, label: "Настроить свет", filter: { every: [isLight], roles: ["GM"] } }],
    onClick: async () => { try { await OBR.action.open(); } catch {} },
  });
  await OBR.contextMenu.create({
    id: `${NS}/attach`,
    icons: [{ icon: ICON, label: "Прикрепить свет (текущий пресет)", filter: { every: [
      { key: "layer", value: "CHARACTER", coordinator: "||" }, { key: "layer", value: "MOUNT", coordinator: "||" },
      { key: "layer", value: "PROP" }, { key: ["metadata", KEY], value: undefined }], roles: ["GM"] } }],
    onClick: async ctx => {
      const toks = ctx.items.filter(i => !i.metadata?.[KEY] && ["CHARACTER", "MOUNT", "PROP"].includes(i.layer));
      if (!toks.length) return;
      const cfg = draft();
      await OBR.scene.items.addItems(toks.map(t => buildAnchor(cfg, t.position, { dpi, per }, t.id)));
      note(`💡 ${cfg.name}: прикреплено к ${toks.length} шт.`);
    },
  });
}

async function teardownGM() {
  for (const id of [`${NS}/toggle`, `${NS}/edit`, `${NS}/attach`]) await OBR.contextMenu.remove(id).catch(() => {});
  await OBR.tool.removeMode(MODE).catch(() => {});
  await OBR.tool.remove(TOOL).catch(() => {});
}

OBR.onReady(async () => {
  isGM = (await OBR.player.getRole()) === "GM";
  if (isGM) await setupGM().catch(e => console.warn("[light] tool", e));
  const start = async () => {
    ready = await OBR.scene.isReady();
    if (ready) { await readGrid(); await calibrate(); }
    await reconcile();
  };
  OBR.scene.onReadyChange(async r => { ready = r; if (r) { await readGrid(); await calibrate(); } await reconcile(); });
  OBR.scene.items.onChange(() => reconcile());
  OBR.scene.grid.onChange(async () => { await readGrid(); await reconcile(); await resyncFog().catch(e => console.warn("[light] fog", e)); });
  OBR.player.onChange(async p => {
    const gm = p.role === "GM"; if (gm === isGM) return;
    isGM = gm; if (gm) await setupGM().catch(() => {}); else await teardownGM();
    await reconcile();
  });
  // качество и маркеры меняет панель (тот же origin → общий localStorage)
  addEventListener("storage", e => { if (e.key === LS.quality || e.key === LS.marks) reconcile(); });
  await start();
});

