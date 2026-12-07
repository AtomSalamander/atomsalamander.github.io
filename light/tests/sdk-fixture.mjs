// Тестовый двойник SDK: сцена, локальная сцена, сетка, роль, инструмент, контекстное меню.
export const scene = new Map(), local = new Map(), calls = { tools: [], modes: [], menus: [], selected: [], notes: [], localUpdates: 0, sceneUpdates: 0 };
export const env = { role: "GM", dpi: 150, mult: 5, pivotCenter: false };
const subs = { items: [], grid: [], ready: [], player: [] };
let serial = 0;
const clone = x => structuredClone(x);

const builder = type => () => {
  const it = { id: `${type.toLowerCase()}-${++serial}`, type, position: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, rotation: 0, visible: true, locked: false, metadata: {}, layer: "DRAWING", zIndex: 0 };
  const b = { build: () => it };
  for (const k of "effectType width height position sksl uniforms name visible layer zIndex disableHit locked metadata attachedTo shapeType fillColor fillOpacity strokeColor strokeOpacity strokeWidth".split(" "))
    b[k] = v => { it[k] = clone(v); return b; };
  b.disableAttachmentBehavior = v => { it.disableAttachmentBehavior = v; return b; };
  return b;
};
export const buildEffect = builder("EFFECT"), buildShape = builder("SHAPE");

const fire = () => { const all = [...scene.values()].map(clone); for (const f of subs.items) f(all); };
const api = (store, isScene) => ({
  async getItems(f) { const all = [...store.values()].map(clone); if (Array.isArray(f)) return all.filter(i => f.includes(i.id)); return f ? all.filter(f) : all; },
  async addItems(list) { for (const i of list) { if (store.has(i.id)) throw Error("double add " + i.id); store.set(i.id, clone(i)); } if (isScene) fire(); },
  async updateItems(ids, fn) {
    ids = ids.map(x => (typeof x === "string" ? x : x.id)); const ds = ids.filter(id => store.has(id)).map(id => clone(store.get(id)));
    fn(ds);
    for (const d of ds) {
      if (isScene) { // имитация привязки: локальные дети едут за родителем
        const old = store.get(d.id), dx = d.position.x - old.position.x, dy = d.position.y - old.position.y;
        if (dx || dy) for (const c of local.values()) if (c.attachedTo === d.id) c.position = { x: c.position.x + dx, y: c.position.y + dy };
      }
      store.set(d.id, d);
    }
    if (isScene) { calls.sceneUpdates++; fire(); } else calls.localUpdates++;
  },
  async deleteItems(ids) { for (const id of ids) store.delete(id); if (isScene) fire(); },
  async getItemBounds([id]) { const i = store.get(id); const c = env.pivotCenter ? i.position : { x: i.position.x + i.width / 2, y: i.position.y + i.height / 2 }; return { center: c, width: i.width, height: i.height }; },
});

const OBR = {
  onReady(f) { queueMicrotask(f); },
  player: {
    getRole: async () => env.role, getSelection: async () => calls.selected.at(-1) || [],
    select: async ids => { calls.selected.push(ids); }, deselect: async () => calls.selected.push([]),
    onChange(f) { subs.player.push(f); },
  },
  scene: {
    isReady: async () => true, onReadyChange(f) { subs.ready.push(f); },
    items: { ...api(scene, true), onChange(f) { subs.items.push(f); } },
    local: api(local, false),
    grid: {
      getDpi: async () => env.dpi, getScale: async () => ({ parsed: { multiplier: env.mult, unit: "ft" } }),
      snapPosition: async p => ({ x: Math.floor(p.x / env.dpi) * env.dpi + env.dpi / 2, y: Math.floor(p.y / env.dpi) * env.dpi + env.dpi / 2 }),
      onChange(f) { subs.grid.push(f); },
    },
  },
  tool: {
    create: async t => calls.tools.push(t), createMode: async m => calls.modes.push(m),
    remove: async () => {}, removeMode: async () => {}, activateTool: async () => {},
  },
  contextMenu: { create: async m => calls.menus.push(m), remove: async () => {} },
  notification: { show: async m => calls.notes.push(m) },
  action: { open: async () => {} },
};
export const emitGrid = () => Promise.all(subs.grid.map(f => f({})));
export default OBR;
