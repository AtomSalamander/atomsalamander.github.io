// Сеанс только в этой комнате, до выключения, потери роли или перезагрузки.
import {META,LS_CFG} from "./const.js";
function request(){
  let ready=false;
  document.addEventListener("silver:pong",()=>{ready=true},{once:true});
  document.dispatchEvent(new Event("silver:ping"));
  if(!ready)return Promise.resolve({error:"Установи помощник Kenku FM и обнови вкладку комнаты.",missing:true});
  return new Promise(resolve=>{
    const key=crypto.randomUUID();
    function finish(v){clearTimeout(timer);document.removeEventListener("silver:reply",receive);resolve(v)}
    function receive(e){
      let m;try{m=JSON.parse(e.detail)}catch{return}
      if(m?.key===key)finish(m.result||{error:"Обнови помощник Kenku FM."});
    }
    const timer=setTimeout(()=>finish({error:"Помощник не ответил."}),4200);
    document.addEventListener("silver:reply",receive);
    document.dispatchEvent(new CustomEvent("silver:read",{detail:key}));
  });
}
export function attach(obr,bus,read=request){
  let active=false,epoch=0,timer,gm=false,owned=null,last="",fail=0;
  let anchor=null;
  let info="Синхронизация выключена";
  function report(msg=info){
    info=msg;
    bus.postMessage({op:"kenkuStatus",active,info});
  }
  function stop(reason){
    clearTimeout(timer);epoch++;active=false;anchor=null;last="";fail=0;owned=null;
    report(reason||"Синхронизация выключена");
  }
  async function poll(n){
    if(n!==epoch||!gm)return;
    try{
      const data=await read();
      if(n!==epoch)return;
      if(data.missing)return stop(data.error);
      if(data.error)throw Error(data.error);
      fail=0;
      const t=data.track;
      let cfg={};
      try{cfg=JSON.parse(localStorage.getItem(LS_CFG))||{}}catch{}
      const playlist=cfg.playlist && t?t.playlist||"":"";
      const state=JSON.stringify(t?[t.title,t.playing,t.duration,t.loop,playlist]:null);
      const now=Date.now();
      let estimate=anchor?(anchor.progress||0)+(anchor.playing?(now-anchor.t)/1000:0):0;
      if(anchor?.loop&&anchor.duration)estimate%=anchor.duration;
      const seek=t?.duration && (Math.abs(t.progress-estimate)>1.25 || (t.playing&&now-anchor?.t>=30000));
      if(last!==state||seek){
        const md=await obr.room.getMetadata();
        if(n!==epoch)return;
        const old=md[META];
        if(owned && old?.id!==owned)return stop("Плашка изменена вручную");
        if(t && (t.playing || owned)){
          const big=cfg.big||6;
          const id=owned && old.title===t.title?owned:"k:"+crypto.randomUUID();
          const value={id,title:t.title,playlist,playing:t.playing,big,t:now};
          if(t.duration)Object.assign(value,{progress:t.progress,duration:t.duration,loop:t.loop});
          await obr.room.setMetadata({[META]:value});
          if(n!==epoch)return;
          owned=id;anchor=value;
        }else if(!t&&owned){
          await obr.room.setMetadata({[META]:null});
          if(n!==epoch)return;
          owned=null;anchor=null;
        }
        last=state;
        report(!t?"Выбери трек в Kenku":t.playing?"Подключено · играет":"Kenku на паузе");
      }else if(info.startsWith("Повтор"))report(!t?"Выбери трек в Kenku":t.playing?"Подключено · играет":"Kenku на паузе");
    }catch(e){
      if(n!==epoch)return;
      fail++;
      report("Повтор подключения · "+(e.message||"Нет связи"));
    }
    if(n===epoch)timer=setTimeout(()=>poll(n),fail?Math.min(15000,2000*fail):1500);
  }
  obr.player.onChange(p=>{gm=p.role==="GM";if(!gm&&active)stop()});
  obr.player.getRole().then(r=>{gm=r==="GM"}).catch(()=>{});
  bus.addEventListener("message",async ev=>{
    const op=ev.data?.op;
    if(op==="kenkuStatusRequest")return report();
    if(op==="kenkuStop")return stop();
    if(op!=="kenkuStart"||active)return;
    // Подтверждение из панели этого браузера, одно нажатие — один запуск.
    try{
      const k="music.kenku.once", consent=JSON.parse(localStorage.getItem(k));
      if(!consent?.nonce || consent.nonce!==ev.data.nonce || Date.now()-consent.time>10000)return;
      localStorage.removeItem(k);
    }catch{return}
    const n=++epoch;
    let role;try{role=await obr.player.getRole()}catch{return report("Не удалось проверить роль")}
    if(n!==epoch||role!=="GM")return;
    gm=active=true;report("Подключаюсь к Kenku…");poll(n);
  });
}
