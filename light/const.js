// Общие константы модуля «Освещение». Файл без зависимостей от SDK — его импортируют и тесты.
export const NS = "atom-light";
export const KEY = `${NS}/v1`;                       // метаданные якоря (синхронизируются)
export const DF_KEY = "rodeo.owlbear.dynamic-fog/light"; // эти данные читает официальный Dynamic Fog
export const TAG = `${NS}/glow`;                     // метка локальных шейдеров
export const TOOL = `${NS}/tool`;
export const MODE = `${NS}/place`;
export const ICON = "/light/icon.svg";
export const LS = {                                   // localStorage (общий для панели и фона)
  draft: `${NS}.draft.v1`,
  quality: `${NS}.quality`,
  marks: `${NS}.marks`,
  mine: `${NS}.mine.v1`,
};

// Типы анимации (номер уходит в шейдер)
export const KINDS = {
  fire:    { n: 0, name: "Огонь" },
  lamp:    { n: 1, name: "Лампа" },
  candle:  { n: 2, name: "Свеча" },
  magic:   { n: 3, name: "Магия" },
  crystal: { n: 4, name: "Кристалл" },
  aura:    { n: 5, name: "Сияние" },
  bonfire: { n: 6, name: "Костёр" },
};

export const LAYERS = {
  DRAWING:    "Под предметами",
  MOUNT:      "Над предметами, под персонажами",
  ATTACHMENT: "Поверх токенов",
};
export const BLENDS = { SCREEN: "Мягкое (Screen)", PLUS: "Яркое (сложение)", SRC_OVER: "Обычное" };
export const FOG_TYPES = {
  PRIMARY:   "Основной — всегда рассеивает туман",
  SECONDARY: "Вторичный — виден, когда на него смотрит персонаж",
  AUXILIARY: "Вспомогательный — без запуска вторичных",
};
export const QUALITY = {
  high:   "Полная (огонь, искры, детали)",
  eco:    "Экономная (меньше шума, без искр)",
  static: "Без анимации (только свечение)",
};

// Радиусы — в единицах сетки (обычно футы), размер источника — в клетках.
export const PRESETS = [
  { id: "torch",   icon: "🔥", name: "Факел",      kind: "fire",    color: "#ff8a2b", bright: 20, dim: 40, power: 1,    flicker: .6,  speed: 1,   core: .32 },
  { id: "fire",    icon: "🏕️", name: "Костёр",     kind: "bonfire",    color: "#ff7424", bright: 20, dim: 40, power: 1.15, flicker: .7,  speed: .85, core: .62 },
  { id: "brazier", icon: "♨️", name: "Жаровня",    kind: "fire",    color: "#ff5a1f", bright: 10, dim: 25, power: .9,  flicker: .45, speed: .6,  core: .42 },
  { id: "candle",  icon: "🕯️", name: "Свеча",      kind: "candle",  color: "#ffc76b", bright: 5,  dim: 10, power: .85, flicker: .35, speed: 1,   core: .16 },
  { id: "lantern", icon: "🏮", name: "Фонарь",     kind: "lamp",    color: "#ffcf73", bright: 30, dim: 60, power: 1,    flicker: .18, speed: 1,   core: .24 },
  { id: "lamp",    icon: "💡", name: "Лампа",      kind: "lamp",    color: "#fff0d2", bright: 15, dim: 30, power: .9,  flicker: 0,   speed: 1,   core: .2 },
  { id: "light",   icon: "✨", name: "Свет (заговор)", kind: "magic", color: "#9fd8ff", bright: 20, dim: 40, power: .95, flicker: .2,  speed: 1,   core: .22 },
  { id: "wisp",    icon: "🟢", name: "Блуждающий огонёк", kind: "magic", color: "#7dffb0", bright: 5, dim: 15, power: .9, flicker: .35, speed: 1.3, core: .18 },
  { id: "crystal", icon: "💎", name: "Кристалл",   kind: "crystal", color: "#b98cff", bright: 10, dim: 20, power: .9,  flicker: 0,   speed: 1,   core: .26 },
  { id: "moon",    icon: "🌙", name: "Лунный свет", kind: "aura",   color: "#9db7ff", bright: 15, dim: 30, power: .75, flicker: .1,  speed: 1,   core: .2, showCore: false },
  { id: "hellfire",icon: "😈", name: "Адское пламя", kind: "fire",  color: "#ff2a1a", bright: 15, dim: 30, power: 1.1, flicker: .75, speed: 1.25, core: .4 },
  { id: "ghost",   icon: "👻", name: "Призрачный огонь", kind: "fire", color: "#5fe6ff", bright: 10, dim: 20, power: .95, flicker: .5, speed: .8, core: .34 },
];

export const PALETTE = ["#ff8a2b", "#ff5a1f", "#ffc76b", "#fff0d2", "#ff2a1a", "#ff4fa3",
  "#b98cff", "#6f7bff", "#9fd8ff", "#5fe6ff", "#7dffb0", "#c8ff5a"];

export const DEFAULT = {
  preset: "torch", name: "Факел", icon: "🔥", kind: "fire", color: "#ff8a2b",
  bright: 20, dim: 40, power: 1, flicker: .6, speed: 1, core: .32, showCore: true,
  layer: "MOUNT", blend: "SCREEN", on: true,
  fog: { on: true, type: "PRIMARY", falloff: 1, soft: false },
};

const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const pick = (v, set, d) => (Object.prototype.hasOwnProperty.call(set, v) ? v : d);

// Нормализация конфигурации — всё, что пришло из метаданных или формы
export function norm(x) {
  x = x && typeof x === "object" ? x : {};
  const d = DEFAULT, f = x.fog && typeof x.fog === "object" ? x.fog : {};
  const dim = num(x.dim, 0, 600, d.dim);
  return {
    preset: String(x.preset || d.preset).slice(0, 40),
    name: String(x.name ?? d.name).trim().slice(0, 40) || "Свет",
    icon: [...String(x.icon || "💡")].slice(0, 2).join(""),
    kind: pick(x.kind, KINDS, d.kind),
    color: /^#[0-9a-f]{6}$/i.test(x.color || "") ? x.color.toLowerCase() : d.color,
    bright: Math.min(num(x.bright, 0, 600, d.bright), dim),
    dim,
    power: num(x.power, 0, 2, d.power),
    flicker: num(x.flicker, 0, 1, d.flicker),
    speed: num(x.speed, .1, 3, d.speed),
    core: num(x.core, .05, 2, d.core),
    showCore: x.showCore !== false,
    layer: pick(x.layer, LAYERS, d.layer),
    blend: pick(x.blend, BLENDS, d.blend),
    on: x.on !== false,
    fog: {
      on: f.on !== false,
      type: pick(f.type, FOG_TYPES, d.fog.type),
      falloff: num(f.falloff, 0, 3, d.fog.falloff),
      soft: f.soft === true,
    },
  };
}

export function fromPreset(p, keep) {
  const base = norm(keep);
  return norm({ ...base, preset: p.id, name: p.name, icon: p.icon, kind: p.kind, color: p.color,
    bright: p.bright, dim: p.dim, power: p.power, flicker: p.flicker, speed: p.speed, core: p.core,
    showCore: p.showCore !== false });
}

// Единицы сетки → пиксели сцены
export const toPx = (units, dpi, perCell) => (Number(units) || 0) / Math.max(.01, perCell || 5) * (dpi || 150);

// Данные для Dynamic Fog. Тот же формат, что пишет его собственное меню «Add Light».
export function fogLight(cfg, dpi, perCell) {
  if (!cfg.on || !cfg.fog.on || cfg.dim <= 0) return null;
  return {
    attenuationRadius: Math.max(1, Math.round(toPx(cfg.dim, dpi, perCell))),
    sourceRadius: cfg.fog.soft ? Math.round((dpi || 150) * .2) : 0, // 0 — быстрый путь рендера тумана
    falloff: cfg.fog.falloff,
    innerAngle: 360,
    outerAngle: 360,
    lightType: cfg.fog.type,
  };
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const rgb = hex => { const v = parseInt(String(hex).slice(1), 16) || 0; return { x: (v >> 16 & 255) / 255, y: (v >> 8 & 255) / 255, z: (v & 255) / 255 }; };
