// Фон трекера инициативы. Работает у каждого игрока.
//  • Открывает полоску инициативы (/bar.html, поповер com.dnd-tracker/bar), пока в комнате идёт бой.
//  • Положение полоски у каждого своё (localStorage: dndbar_pos — x центра и y верха в долях окна карты).
//  • «Двигать полоску» (dndbar_edit=1) — полоска открывается поверх всего окна, её можно таскать.
//  • «Уходить вниз» (dndbar_dive — время до которого полоска внизу): полоска опускается на 60px,
//    по бокам освобождённой зоны ставятся прозрачные датчики /sensor.html — курсор задел их → полоска вернулась.
//  • Мастер: если трекер открыт в отдельной вкладке, данные приходят через ntfy.sh и переносятся в комнату.
import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";

const KEY = "com.dnd-tracker/initiative", POP = "com.dnd-tracker/bar";
const SENS = ["com.dnd-tracker/sensor-l", "com.dnd-tracker/sensor-r"];
const MG = 16, DROP = 60, HOT = 22, SW = 40, H0 = 110, NT = "https://ntfy.sh/dndinit-";

const lg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const base = { hidePaper: true, disableClickAway: true, marginThreshold: 0, anchorReference: "POSITION",
  anchorOrigin: { horizontal: "LEFT", vertical: "TOP" }, transformOrigin: { horizontal: "LEFT", vertical: "TOP" } };

let data = null, W = 0, H = 0, barSig = "", sensSig = "", busy = false, again = false;
const active = () => !!(data && Array.isArray(data.chips) && data.chips.length);
const dived = () => lg("dndbar_nodive") !== "1" && +(lg("dndbar_dive") || 0) > Date.now();

function place() {
  const B = Math.round(Math.max(320, Math.min(1000, W - 200)));
  let p = null; try { p = JSON.parse(lg("dndbar_pos") || "null"); } catch (e) {}
  if (!p || !isFinite(p.x) || !isFinite(p.y)) p = null;
  const cx = p ? p.x * W : W / 2;
  const left = Math.round(Math.min(Math.max(cx - B / 2, 0), Math.max(0, W - B)));
  const top = Math.round(Math.min(Math.max(p ? p.y * H : 12, 0), Math.max(0, H - H0)));
  return { B, left, top };
}

async function sync() {
  if (busy) { again = true; return; }
  busy = true;
  try { do { again = false; await syncOnce(); } while (again); }
  catch (e) { console.warn("[tracker-bar]", e); }
  busy = false;
}

async function syncOnce() {
  try { W = await OBR.viewport.getWidth(); H = await OBR.viewport.getHeight(); } catch (e) { return; }
  if (!W || !H) return;
  const edit = lg("dndbar_edit") === "1", off = lg("dndbar_off") === "1", { B, left, top } = place();
  let want = null, sensors = null;
  if (edit) want = { url: `/bar.html?edit=1&w=${B}&m=${MG}`, left: MG, top: MG, width: Math.max(200, W - 2 * MG), height: Math.max(150, H - 2 * MG) };
  else if (!off && active()) {
    const d = dived();
    want = { url: `/bar.html?w=${B}&m=${MG}`, left, top: Math.min(top + (d ? DROP : 0), Math.max(0, H - H0)), width: B, height: H0 };
    if (d) sensors = [{ left: Math.max(0, left - SW), top, width: Math.min(SW, left) || 1 }, { left: Math.min(W - 1, left + B), top, width: Math.max(1, Math.min(SW, W - left - B)) }];
  }
  // полоска: переоткрываем только при смене режима/места — внутри она обновляется сама по метаданным комнаты
  const sig = want ? JSON.stringify(want) : "";
  if (sig !== barSig) {
    barSig = sig;
    if (want) await OBR.popover.open({ ...base, id: POP, url: want.url, width: want.width, height: want.height, anchorPosition: { left: want.left, top: want.top } });
    else await OBR.popover.close(POP).catch(() => {});
  }
  const ss = sensors ? JSON.stringify(sensors) : "";
  if (ss !== sensSig) {
    sensSig = ss;
    for (let i = 0; i < 2; i++) {
      if (sensors) await OBR.popover.open({ ...base, id: SENS[i], url: "/sensor.html", width: sensors[i].width, height: DROP + HOT, anchorPosition: { left: sensors[i].left, top: sensors[i].top } });
      else await OBR.popover.close(SENS[i]).catch(() => {});
    }
  }
}

// ── мастер: мост ntfy.sh → комната (трекер в отдельной вкладке браузера) ──
let es = null, esCode = "";
function relay(isGM) {
  const code = isGM ? String(lg("dnd_room") || "").replace(/[^a-z0-9]/gi, "").slice(0, 40) : "";
  if (code === esCode) return;
  esCode = code; if (es) { es.close(); es = null; }
  if (!code || typeof EventSource === "undefined") return;
  es = new EventSource(`${NT}${code}/sse?since=5m`);
  es.onmessage = async ev => {
    try {
      if(ev.target!==es)return; const m = JSON.parse(ev.data); if (m.event && m.event !== "message") return;
      const P = JSON.parse(m.message);
      if (!P || P.v !== 1 || !Array.isArray(P.chips)) return;
      if (JSON.stringify(P) === JSON.stringify(data)) return;
      await OBR.room.setMetadata({ [KEY]: P });
    } catch (e) { /* чужое или повреждённое сообщение — пропускаем */ }
  };
}

OBR.onReady(async () => {
  let isGM = false, direct=null, queue=Promise.resolve();
  const keyName="dnd-direct:"+OBR.room.id;
  function detach(){direct=null;relay(isGM)}
  addEventListener("message",e=>{
    const m=e.data;
    if(!isGM||e.origin!==location.origin||!e.source||!m||m.type!=="initiative:direct"||!m.key||m.key!==lg(keyName))return;
    if(direct && direct!==e.source && !direct.closed && directKey===m.key)return;
    direct=e.source;directKey=m.key;relay(false);
    const reply=(status)=>e.source.postMessage({type:"initiative:ack",key:m.key,seq:m.seq,status},location.origin);
    if(!m.payload){reply("ready");return}
    const p=m.payload;
    if(p.v!==1||!Array.isArray(p.chips)||!Array.isArray(p.fx))return;
    queue=queue.then(async()=>{
      if(!isGM||direct!==e.source||m.key!==lg(keyName))return;
      try{await OBR.room.setMetadata({[KEY]:p});reply("ok")}catch{reply("failed")}
    }).catch(()=>{});
  });
  let directKey="";
  setInterval(()=>{if(direct&&direct.closed)detach()},2000);
  try { isGM = (await OBR.player.getRole()) === "GM"; } catch (e) {}
  try { data = (await OBR.room.getMetadata())[KEY] || null; } catch (e) {}
  OBR.room.onMetadataChange(m => { const was = active(); data = m[KEY] || null; if (active() !== was) sync(); });
  OBR.player.onChange(p => { const gm = p.role === "GM"; if (gm !== isGM) { isGM = gm; detach(); } });
  addEventListener("storage", e => {
    if (!e.key || e.key.startsWith("dndbar_")) sync();
    if (!direct && (!e.key || e.key === "dnd_room")) relay(isGM);
  });
  // размер окна карты и истечение «ухода вниз» проверяем раз в полсекунды (пара лёгких запросов)
  setInterval(sync, 500);
  relay(isGM);
  await sync();
});
