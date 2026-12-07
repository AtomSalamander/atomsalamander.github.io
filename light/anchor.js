// Якорь источника: невидимый кружок на слое PROP. Его видит Dynamic Fog (метаданные DF_KEY)
// и наш фон (метаданные KEY). Общий код для панели и фона.
import OBR, { buildShape } from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { KEY, DF_KEY, norm, fogLight } from "./const.js";

export async function gridInfo() {
  let dpi = 150, per = 5;
  try { dpi = (await OBR.scene.grid.getDpi()) || 150; } catch {}
  try { const s = await OBR.scene.grid.getScale(); per = Number(s?.parsed?.multiplier) || 5; } catch {}
  return { dpi, per };
}

export function buildAnchor(cfg, pos, { dpi, per }, attachTo) {
  cfg = norm(cfg);
  const s = Math.max(24, dpi * .3), meta = { [KEY]: cfg }, fog = fogLight(cfg, dpi, per);
  if (fog) meta[DF_KEY] = fog;
  const b = buildShape().shapeType("CIRCLE").width(s).height(s).position(pos)
    .fillColor(cfg.color).fillOpacity(0).strokeColor(cfg.color).strokeOpacity(0).strokeWidth(0)
    .layer("PROP").locked(true).name(`${cfg.icon} ${cfg.name}`).metadata(meta);
  if (attachTo) b.attachedTo(attachTo).disableAttachmentBehavior(["ROTATION", "SCALE"]);
  return b.build();
}

// Записать конфиг в черновик элемента (внутри updateItems) вместе с данными Dynamic Fog
export function writeCfg(d, cfg, { dpi, per }) {
  cfg = norm(cfg);
  d.metadata[KEY] = cfg;
  const f = fogLight(cfg, dpi, per);
  if (f) d.metadata[DF_KEY] = f; else delete d.metadata[DF_KEY];
  d.name = `${cfg.icon} ${cfg.name}`;
}

// Изменить набор источников: patch(cfg) → новый cfg
export async function patchLights(ids, patch, grid) {
  if (!ids.length) return;
  grid = grid || await gridInfo();
  await OBR.scene.items.updateItems(ids, ds => { for (const d of ds) if (d.metadata?.[KEY]) writeCfg(d, patch(norm(d.metadata[KEY])), grid); });
}
