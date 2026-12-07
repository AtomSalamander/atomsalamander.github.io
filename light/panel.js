// Панель «Освещение». Мастер: пресеты, цвет, радиусы, туман, установка и правка источников.
// Игрок: только качество на своём компьютере.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { KEY, TOOL, LS, PRESETS, PALETTE, KINDS, LAYERS, BLENDS, FOG_TYPES, QUALITY, norm, fromPreset, uid, esc } from "./const.js";
import { gridInfo, buildAnchor, patchLights } from "./anchor.js";
import { makePreview } from "./preview.js";

const $ = id => document.getElementById(id);
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); } catch {} };
let toastT = 0;
const toast = m => { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); };

let isGM = false, grid = { dpi: 150, per: 5, unit: "фт" };
let draftCfg = norm(load(LS.draft, {}));
let anchors = new Map(), selection = [], sel = [];   // sel — выделенные источники
let mine = load(LS.mine, []);
const quality = () => { const q = localStorage.getItem(LS.quality); return QUALITY[q] ? q : "high"; };

const preview = makePreview($("pv"));
if (!preview) $("pvBox").hidden = true;
$("pv").addEventListener("previewerror", () => { $("pvBox").hidden = true; });
$("pv").onclick = () => { if (preview) $("pvTag").textContent = preview.toggle() ? "крупно" : "целиком"; };

const current = () => (sel.length && anchors.get(sel[0]) ? norm(anchors.get(sel[0]).metadata[KEY]) : draftCfg);
const merge = (c, p) => norm({ ...c, ...p, fog: { ...c.fog, ...(p.fog || {}) } });

// ── отправка правок: черновик сразу, источники — пакетом раз в 120 мс ──
let pending = null, pendTimer = 0;
function apply(patch) {
  if (sel.length) {
    pending = pending ? { ...pending, ...patch, fog: { ...(pending.fog || {}), ...(patch.fog || {}) } } : patch;
    showPreview(merge(current(), pending));
    clearTimeout(pendTimer);
    pendTimer = setTimeout(flush, 120);
  } else {
    draftCfg = merge(draftCfg, patch); save(LS.draft, draftCfg); showPreview(draftCfg);
  }
}
async function flush() {
  const p = pending; pending = null; if (!p || !sel.length) return;
  try { await patchLights(sel.slice(), c => merge(c, p), grid); } catch (e) { console.warn(e); toast("Не удалось сохранить правку"); }
}

function showPreview(cfg) { preview?.set({ ...cfg, on: true }, quality(), grid.dpi, grid.per); }

// ── форма ──
const fmt = { bright: v => `${v} ${grid.unit}`, dim: v => `${v} ${grid.unit}`, power: v => `${Math.round(v * 100)}%`, flicker: v => `${Math.round(v * 100)}%`,
  speed: v => `×${(+v).toFixed(2)}`, core: v => `${(+v).toFixed(2)} кл.`, falloff: v => (+v).toFixed(1) };
const opts = (el, map) => { el.innerHTML = Object.entries(map).map(([k, v]) => `<option value="${k}">${esc(typeof v === "string" ? v : v.name)}</option>`).join(""); };
opts($("kind"), KINDS); opts($("layer"), LAYERS); opts($("blend"), BLENDS); opts($("fogType"), FOG_TYPES); opts($("quality"), QUALITY);
$("sw").innerHTML = PALETTE.map(c => `<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join("");

function fill() {
  const c = pending ? merge(current(), pending) : current();
  for (const k of ["bright", "dim", "power", "flicker", "speed", "core"]) { $(k).value = c[k]; $(k + "O").textContent = fmt[k](c[k]); }
  $("color").value = c.color; $("showCore").checked = c.showCore;
  $("kind").value = c.kind; $("layer").value = c.layer; $("blend").value = c.blend; $("name").value = c.name;
  $("fogOn").checked = c.fog.on; $("fogType").value = c.fog.type; $("falloff").value = c.fog.falloff; $("falloffO").textContent = fmt.falloff(c.fog.falloff);
  $("soft").checked = c.fog.soft;
  for (const el of ["fogType", "falloff", "soft"]) $(el).disabled = !c.fog.on;
  for (const b of $("sw").children) b.classList.toggle("on", b.dataset.c === c.color);
  for (const t of $("presets").children) t.classList.toggle("on", t.dataset.id === c.preset);
  showPreview(c);
}

for (const k of ["bright", "dim", "power", "flicker", "speed", "core"]) $(k).oninput = () => {
  let v = +$(k).value; const p = { [k]: v };
  if (k === "bright" && v > +$("dim").value) { $("dim").value = v; p.dim = v; $("dimO").textContent = fmt.dim(v); }
  if (k === "dim" && v < +$("bright").value) { $("bright").value = v; p.bright = v; $("brightO").textContent = fmt.bright(v); }
  $(k + "O").textContent = fmt[k](v); apply(p);
};
$("color").oninput = () => { apply({ color: $("color").value }); for (const b of $("sw").children) b.classList.remove("on"); };
$("sw").onclick = e => { const c = e.target.dataset?.c; if (c) { apply({ color: c }); fill(); } };
$("showCore").onchange = () => apply({ showCore: $("showCore").checked });
for (const k of ["kind", "layer", "blend"]) $(k).onchange = () => apply({ [k]: $(k).value });
$("name").onchange = () => apply({ name: $("name").value });
$("fogOn").onchange = () => { apply({ fog: { on: $("fogOn").checked } }); fill(); };
$("fogType").onchange = () => apply({ fog: { type: $("fogType").value } });
$("falloff").oninput = () => { $("falloffO").textContent = fmt.falloff($("falloff").value); apply({ fog: { falloff: +$("falloff").value } }); };
$("soft").onchange = () => apply({ fog: { soft: $("soft").checked } });

// ── пресеты ──
function renderPresets() {
  const tiles = PRESETS.map(p => `<div class="pre" data-id="${p.id}" title="${esc(p.name)}"><i>${p.icon}</i><span>${esc(p.name)}</span></div>`);
  for (const m of mine) tiles.push(`<div class="pre" data-id="${esc(m.preset)}" data-mine="${esc(m.preset)}" title="Мой пресет: ${esc(m.name)}"><i>${esc(m.icon)}</i><span>★ ${esc(m.name)}</span><b class="x" data-rm="${esc(m.preset)}">✕</b></div>`);
  $("presets").innerHTML = tiles.join("");
}
$("presets").onclick = e => {
  const rm = e.target.closest("[data-rm]");
  if (rm) { mine = mine.filter(m => m.preset !== rm.dataset.rm); save(LS.mine, mine); renderPresets(); fill(); return; }
  const t = e.target.closest(".pre"); if (!t) return;
  const own = mine.find(m => m.preset === t.dataset.mine), base = current();
  const next = own ? norm({ ...own, on: base.on }) : fromPreset(PRESETS.find(p => p.id === t.dataset.id), base);
  const { on, ...patch } = next; apply(patch); fill();
};
$("save").onclick = () => {
  const c = current(), id = "mine-" + uid();
  mine = [...mine, { ...c, preset: id }].slice(-16); save(LS.mine, mine);
  if (!sel.length) { draftCfg = norm({ ...draftCfg, preset: id }); save(LS.draft, draftCfg); }
  renderPresets(); fill(); toast(`★ «${c.name}» сохранён в мои пресеты`);
};

// ── режим: новый источник / правка выделенных ──
function renderMode() {
  const n = sel.length;
  $("modeT").innerHTML = n ? `Выбрано: ${n} <small>· правки применяются сразу</small>` : `Новый источник <small>· образец для установки</small>`;
  $("unsel").hidden = !n; $("newActs").hidden = !!n; $("editActs").hidden = !n; $("placeHint").hidden = !!n;
  const items = sel.map(id => anchors.get(id)).filter(Boolean);
  $("toggle").textContent = items.some(a => norm(a.metadata[KEY]).on) ? "💡 Выключить" : "💡 Включить";
  $("lock").textContent = items.every(a => a.locked) ? "🔓 Разрешить перетаскивание" : "🔒 Закрепить";
  $("attach").disabled = !selection.some(id => !anchors.has(id));
}

$("unsel").onclick = () => OBR.player.deselect().catch(() => {});
$("place").onclick = async () => {
  try { await OBR.tool.activateTool(TOOL); toast("Инструмент «Освещение»: кликни по карте"); } catch (e) { toast("Инструмент ещё не готов — обнови комнату"); }
};
$("attach").onclick = async () => {
  const items = await OBR.scene.items.getItems(selection.filter(id => !anchors.has(id)));
  const toks = items.filter(i => ["CHARACTER", "MOUNT", "PROP"].includes(i.layer));
  if (!toks.length) { toast("Выдели токен на карте"); return; }
  await OBR.scene.items.addItems(toks.map(t => buildAnchor(draftCfg, t.position, grid, t.id)));
  toast(`🧲 ${draftCfg.name}: прикреплено к ${toks.length} шт.`);
};
$("toggle").onclick = async () => {
  await flush(); const turnOn = !sel.some(id => anchors.get(id) && norm(anchors.get(id).metadata[KEY]).on);
  await patchLights(sel.slice(), c => ({ ...c, on: turnOn }), grid);
};
$("lock").onclick = async () => {
  const lock = !sel.every(id => anchors.get(id)?.locked);
  await OBR.scene.items.updateItems(sel.slice(), ds => { for (const d of ds) d.locked = lock; });
};
$("toDraft").onclick = () => { draftCfg = norm({ ...current(), on: true }); save(LS.draft, draftCfg); toast("Эти настройки станут образцом для новых источников"); };
$("del").onclick = async () => { const ids = sel.slice(); await OBR.scene.items.deleteItems(ids); toast(`Удалено: ${ids.length}`); };
$("allOn").onclick = () => patchLights([...anchors.keys()], c => ({ ...c, on: true }), grid);
$("allOff").onclick = () => patchLights([...anchors.keys()], c => ({ ...c, on: false }), grid);

// ── список источников ──
function renderList() {
  const list = [...anchors.values()];
  if (!list.length) { $("list").innerHTML = `<div class="empty">Пока нет источников. Выбери пресет и нажми «Ставить на карту».</div>`; return; }
  $("list").innerHTML = list.map(a => {
    const c = norm(a.metadata[KEY]);
    const fog = c.fog.on ? (c.fog.type === "PRIMARY" ? "туман" : c.fog.type === "SECONDARY" ? "туман·втор." : "туман·всп.") : "без тумана";
    return `<div class="it${sel.includes(a.id) ? " sel" : ""}${c.on ? "" : " off"}" style="--c:${c.color}" data-id="${a.id}">
      <span>${esc(c.icon)}</span><b data-act="sel">${esc(c.name)}${a.attachedTo ? " 🧲" : ""}</b>
      <small>${c.bright}/${c.dim} ${esc(grid.unit)} · ${fog}</small>
      <button data-act="on" title="${c.on ? "Выключить" : "Включить"}">${c.on ? "●" : "○"}</button>
      <button data-act="rm" title="Удалить">✕</button></div>`;
  }).join("");
}
$("list").onclick = async e => {
  const row = e.target.closest(".it"), act = e.target.dataset.act; if (!row || !act) return;
  const id = row.dataset.id;
  if (act === "sel") await OBR.player.select([id]);
  if (act === "on") await patchLights([id], c => ({ ...c, on: !c.on }), grid);
  if (act === "rm") await OBR.scene.items.deleteItems([id]);
};

// ── мой компьютер ──
$("quality").value = quality();
$("quality").onchange = () => { save(LS.quality, $("quality").value); fill(); };
$("marks").checked = localStorage.getItem(LS.marks) !== "0";
$("marks").onchange = () => save(LS.marks, $("marks").checked ? "1" : "0");

// ── связь с комнатой ──
async function refreshScene() {
  if (!(await OBR.scene.isReady())) { anchors = new Map(); sel = []; renderMode(); renderList(); return; }
  const items = await OBR.scene.items.getItems(i => !!i.metadata?.[KEY]);
  anchors = new Map(items.map(i => [i.id, i]));
  sel = selection.filter(id => anchors.has(id));
  renderMode(); renderList(); if (!pending && !isEditing()) fill();
}
const isEditing = () => document.activeElement?.type === "range" && document.activeElement.matches(":active");
async function refreshGrid() {
  const g = await gridInfo(); let unit = "фт";
  try { const s = await OBR.scene.grid.getScale(); const u = String(s?.parsed?.unit || "ft"); unit = u === "ft" ? "фт" : u === "m" ? "м" : u; } catch {}
  grid = { ...g, unit };
}

OBR.onReady(async () => {
  isGM = (await OBR.player.getRole()) === "GM";
  document.body.classList.toggle("gm", isGM);
  if (!isGM) return;
  renderPresets();
  if (await OBR.scene.isReady()) await refreshGrid();
  selection = (await OBR.player.getSelection()) || [];
  await refreshScene(); fill();
  OBR.player.onChange(async p => {
    const s = p.selection || [];
    if (JSON.stringify(s) === JSON.stringify(selection)) return;
    await flush(); selection = s; await refreshScene(); fill();
  });
  OBR.scene.items.onChange(() => refreshScene());
  OBR.scene.onReadyChange(async r => { if (r) await refreshGrid(); await refreshScene(); });
  OBR.scene.grid.onChange(async () => { await refreshGrid(); renderList(); fill(); });
});
