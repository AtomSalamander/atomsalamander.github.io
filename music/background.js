import OBR from "https://esm.sh/@owlbear-rodeo/sdk@3";
import { META, POP, POP_MOVE, LS_POS, LS_SEEN, LS_HIDDEN, DEF_POS, SIZE, localKey } from "./const.js";
import { attach } from "./auto.js";

OBR.onReady(async()=>{
 const bus = new BroadcastChannel(localKey(OBR));
 // У каждой вкладки собственные дочерние окна, даже при двух открытых комнатах.
 const windows = new BroadcastChannel(crypto.randomUUID());
 const posKey = LS_POS+"."+OBR.player.id;
 const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 let pos=read(posKey,read(LS_POS,DEF_POS)), cur=null,shown="",moving=false,prev="",queue=Promise.resolve(),token=0;
 const hidden=()=>cur&&read(LS_HIDDEN)===cur.id;
 const run=fn=>{queue=queue.then(fn).catch(e=>console.warn("music",e))};
 const close=id=>OBR.popover.close(id).catch(()=>{});
 const view=async()=>Promise.all([OBR.viewport.getWidth(),OBR.viewport.getHeight()]);
 const open=(id,url,width,height,left,top)=>OBR.popover.open({id,url,width,height,
   anchorPosition:{left,top},anchorReference:"POSITION",transformOrigin:{horizontal:"LEFT",vertical:"TOP"},
   hidePaper:true,disableClickAway:true,marginThreshold:0});
 async function hide(){if(shown){shown="";token++;await close(POP)}}
 function refresh(){if(cur&&shown)windows.postMessage({op:"track",cur,token})}
 async function show(mode){
   if(moving)return;
   if(!cur||hidden())return hide();
   const [w,h]=await view(),width=Math.min(w,SIZE[mode].w),height=Math.min(h,SIZE[mode].h);
   await hide();
   const q=new URLSearchParams({mode,channel:windows.name,token:++token});
   shown=mode;
   try{await open(POP,"/music/plate.html?"+q,width,height,Math.max(0,Math.min(w-width,pos.corner?.endsWith("l")?16:w-width-pos.right)),Math.max(0,Math.min(h-height,pos.corner?.startsWith("t")?64:h-height-pos.bottom)))}
   catch(e){shown="";throw e}
 }
 async function move(){
   if(moving)return;
   const [w,h]=await view();
   const q=new URLSearchParams({channel:windows.name,r:pos.right,b:pos.bottom});
   try{
     await open(POP_MOVE,"/music/move.html?"+q,w,h,0,0);
     moving=true;await hide();
   }catch(e){await OBR.notification.show("Не удалось открыть перемещение. Повтори через панель музыки.","ERROR")}
 }
 async function update(m){
   const old=cur;
   cur=m?.id&&m.title?m:null;
   if(!cur||hidden())return hide();
   if(old?.id===cur.id&&shown)return refresh();
   const fresh=read(LS_SEEN)!==cur.id;
   save(LS_SEEN,cur.id);save(LS_HIDDEN,null);
   await show(fresh&&cur.playing!==false?"big":"small")
 }
 function handle({data:m}){
   if(!m?.op||m.op.startsWith("kenku"))return;
   run(async()=>{
     if(m.token!=null&&m.token!==token)return;
     switch(m.op){
       case "ready":return refresh();
       case "compact":if(shown==="big")await show("small");break;
       case "expand":if(shown==="small")await show("big");break;
       case "close":if(cur)save(LS_HIDDEN,cur.id);return hide();
       case "move":return move();
       case "place":case "cancelMove":
         if(!moving)return;
         if(m.op==="place"&&Number.isFinite(m.right)&&Number.isFinite(m.bottom)){
           pos={right:Math.max(0,m.right),bottom:Math.max(0,m.bottom)};save(posKey,pos);
           save(LS_HIDDEN,null);
         }
         moving=false;await close(POP_MOVE);return show("small");
       case "corner":
         if(!["tl","tr","bl","br"].includes(m.corner))return;
         pos={...DEF_POS,corner:m.corner};save(posKey,pos);save(LS_HIDDEN,null);return show("small");
       case "resetPos":pos=DEF_POS;save(posKey,pos);if(shown)await show(shown);break;
       case "reshow":save(LS_HIDDEN,null);return show("small");
     }
   });
 }
 windows.onmessage=handle;bus.onmessage=handle;attach(OBR,bus);
 function meta(md){const m=md[META]||null,k=JSON.stringify(m);if(prev!==k){prev=k;run(()=>update(m))}}
 OBR.room.onMetadataChange(meta);
 const md=await OBR.room.getMetadata();if(!prev)meta(md);
});
