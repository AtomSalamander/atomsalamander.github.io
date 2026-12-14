"""Rebuild the translucent meteor core: blender -b -t 4 -P forge.py"""
import bpy, math, mathutils, pathlib
from mathutils import Vector, noise
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=42
sc.cycles.use_denoising=False
sc.cycles.max_bounces=2
sc.render.resolution_x=sc.render.resolution_y=384
sc.render.resolution_percentage=100
sc.render.film_transparent=True
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.filepath=str(pathlib.Path(__file__).with_name('basalt.png').resolve())
bpy.ops.object.camera_add(location=(0,0,6))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=2.46
sc.camera=cam
for pos,c,watts,sz in [((-3,2,2),(.46,.59,1),220,2.4),((1,-3,.2),(1,.19,.012),1300,1.8),((2,2,-2),(1,.47,.12),1050,1.8)]:
 bpy.ops.object.light_add(type='AREA',location=pos)
 l=bpy.context.object
 l.data.energy=watts;l.data.size=sz;l.data.color=c;l.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=1)
rock=bpy.context.object
mesh=rock.data
lava=mesh.color_attributes.new(name='seam',type='FLOAT_COLOR',domain='POINT')
noise.seed_set(92)
for v in mesh.vertices:
 d=v.co.copy()
 q=d*2.35+Vector((2.44,6.6,17))
 flake=noise.noise(q*4)+.48*noise.noise(q*11)+.24*noise.noise(q*21)
 vein=q+.36*noise.noise_vector(q*.86)+.09*noise.noise_vector(q*4)
 ds=noise.voronoi(vein)[0]
 edge=max(0,ds[1]-ds[0]+.026*flake)
 fissure=math.exp(-edge*43)
 deep=noise.noise(q*1.35)
 v.co=d*(.99+.13*noise.noise(q*.6)+.09*deep+.043*flake-.061*math.exp(-edge*14))
 k=max(.08,1.04+deep*2.5+flake*.8)
 heat=fissure*k
 lava.data[v.index].color=(10*heat+.36*math.exp(-edge*9),2.42*heat**1.5,.074*heat**2,1)
mat=bpy.data.materials.new('Obsidian')
mat.use_nodes=True
nodes=mat.node_tree.nodes; link=mat.node_tree.links.new
m=nodes.get('Principled BSDF')
m.inputs['Base Color'].default_value=(.042,.027,.025,1)
m.inputs['Roughness'].default_value=.65
att=nodes.new('ShaderNodeVertexColor');att.layer_name='seam'
link(att.outputs[0],m.inputs['Emission Color']);m.inputs['Emission Strength'].default_value=1.25
n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=58;n.inputs['Detail'].default_value=5
b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.58;b.inputs['Distance'].default_value=.035
link(n.outputs[0],b.inputs['Height']);link(b.outputs[0],m.inputs['Normal'])
mesh.materials.append(mat)
bpy.ops.render.render(write_still=True)
