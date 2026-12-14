"""Проверка кромки SkSL — Node 24+, Python с skia-python. Запуск из любой папки."""
import json
from pathlib import Path
import struct
import subprocess
import skia

# Получаем прямоугольники и uniform из штатных кистей, включая летящие эффекты.
source = """
import {buildEffect} from './tests/sdk-fixture.mjs';
import {brushes} from './astra/grimoire/brush.js';
import {bard} from './bard.js';
const inks={}, cases=[];
let dpi;
const brush=brushes({buildEffect,dpi:()=>dpi,anchor:()=>({x:0,y:0}),
  spawn:(_,items,anim)=>items.forEach(it=>record(it,anim.f))});
function record(it,draw) {
  const name=it.name.split(' · ')[1];
  inks[name]=it.sksl;
  for (const p of [.08,.25,.49,.65,.82,.95]) {
    const patches=new Map();
    draw(p,patches);
    const fields=Object.fromEntries(it.uniforms.map(x=>[x.name,x.value]));
    const {phase,axis}=patches.get(it.id);
    cases.push({name,w:it.width,h:it.height,fields:{...fields,phase,axis:axis||fields.axis}});
  }
}
for(dpi of [96,240]) {
  const c={x:45,y:173,r:dpi/2};
  for(const a of bard) {
    for(const step of [...a.cast,...(a.castSave||[])]) {
      if(step.fx==='bardFlight'){
        for(const angle of [0,.38,.79,1.21,1.57,2.38,3.54,5.25]) {
          const end={x:c.x+8*dpi*Math.cos(angle),y:c.y+8*dpi*Math.sin(angle)};
          brush.cast.bardFlight(c,end,step,0);
        }
      } else brush.cast[step.fx](c,step,0);
    }
    for(const part of a.aura||[]) {
      const m=part.fx==='bardMirrors'?brush.mirrors(part,c,'t',1):brush.aura(part,c,'t',1);
      record(m.it,(p,P)=>m.f(1+6*p,P));
      if(m.set) {m.set(2);record(m.it,(p,P)=>m.f(6.7+p*.49,P));}
    }
  }
}
console.log(JSON.stringify({inks,cases}));
"""
data = json.loads(subprocess.check_output(
    ['node','--input-type=module','-e',source],cwd=Path(__file__).resolve().parents[1]))
effects = {name: skia.RuntimeEffect.MakeForShader(src) for name,src in data['inks'].items()}
assert len(effects) == 15
failed = {}
for item in data['cases']:
    name = item['name']
    effect = effects[name]
    b = skia.RuntimeEffectBuilder(effect)
    w, h = item['w'], item['h']
    b.setUniform('size', skia.V2(w,h))
    for k,v in item['fields'].items():
        if isinstance(v,dict):
            v=(skia.V2 if len(v)==2 else skia.V3)(*v.values())
        else:
            v=float(v)
        b.setUniform(k,v)
    if name=='bardMirrors':
        # Последний uniform — матрица modelView, для теста единичная.
        raw=bytearray(bytes(b.uniforms()))
        raw[-36:]=struct.pack('9f',1,0,0,0,1,0,0,0,1)
        b.setChild('scene',skia.Shaders.Color(skia.ColorWHITE))
        shader=effect.makeShader(skia.Data.MakeWithCopy(raw),b.children())
    else:
        shader=b.makeShader()
    # Проверяем все 4 стороны, не рассчитывая внутренность больших материалов.
    width,height=round(w),round(h)
    surface=skia.Surface(width,height)
    canvas=surface.getCanvas()
    canvas.clear(skia.ColorTRANSPARENT)
    canvas.clipRect(skia.Rect.MakeLTRB(1,1,width-1,height-1),skia.ClipOp.kDifference)
    canvas.scale(width/w,height/h)
    canvas.drawRect(skia.Rect.MakeWH(w,h),skia.Paint(Shader=shader))
    peak=max(surface.makeImageSnapshot().tobytes())
    if peak:
        failed[name]=max(peak,failed.get(name,0))
assert not failed, failed
print(f"{len(effects)} materials, {len(data['cases'])} frames, transparent RGBA borders")
