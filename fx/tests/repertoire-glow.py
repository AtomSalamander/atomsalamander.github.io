"""Run with Node 24, skia-python and NumPy. No connection to an Owlbear room."""
import json
from pathlib import Path
import tempfile
import subprocess
import numpy as np
import skia as sk

with tempfile.TemporaryDirectory() as work:
    filename = Path(work) / 'capture.json'
    subprocess.run(['node', str(Path(__file__).with_name('repertoire.mjs')), str(filename)], check=True)
    data = json.loads(filename.read_text(encoding="utf-8"))

shaders = {k: sk.RuntimeEffect.MakeForShader(src) for k, src in data['shaders'].items()}
draws = 0
for item in data['samples']:
    key, w, h = item['key'], item['width'], item['height']
    material = sk.RuntimeEffectBuilder(shaders[key])
    material.setUniform('size', sk.V2(w,h))
    for arg in item['uniforms']:
        v = arg['value']
        if isinstance(v, dict):
            v = (sk.V2 if len(v)==2 else sk.V3)(*v.values())
        else:
            v = float(v)
        material.setUniform(arg['name'],v)
    brightest = 0
    for phase in [.08,.32,.61,.89]:
        material.setUniform('phase',sk.V3(phase,phase*1.6,1.))
        for zoom in [.5,1.,2.]:
            width,height = max(1,round(w*zoom)),max(1,round(h*zoom))
            canvas = sk.Surface(width,height)
            c = canvas.getCanvas()
            c.clear(0)
            c.scale(width/w,height/h)
            c.drawRect(sk.Rect.MakeWH(w,h),sk.Paint(Shader=material.makeShader()))
            image = canvas.makeImageSnapshot().toarray()
            border = max(image[[0,-1]].max(),image[:,[0,-1]].max())
            assert border == 0, (key,phase,zoom,border)
            if key.endswith('_rewind') and phase==.32 and zoom==1.:
                material.setUniform('phase',sk.V3(.42,1.56,1.))
                c.clear(0)
                c.drawRect(sk.Rect.MakeWH(w,h),sk.Paint(Shader=material.makeShader()))
                alpha = canvas.makeImageSnapshot().toarray()[:,:,3]
                dx,dy = int(width*.064),int(height*.064)
                assert alpha[dy:-dy,dx:-dx].min()==255, 'loop cover'
                material.setUniform('phase',sk.V3(phase,phase*1.6,1.))
            brightest = max(brightest,image.max())
            draws += 1
    assert brightest > 3, (key,'empty')
print(f'{len(shaders)} SkSL programs. All four edges transparent in {draws} samples at 50%, 100%, 200%.')
