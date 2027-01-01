import bpy, math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
ground=bpy.data.objects['Sculpted Brumaria terrain']
for p in ground.data.polygons:p.material_index=0
m=bpy.data.materials['grass'];nt=m.node_tree;pr=nt.nodes.get('Principled BSDF')
noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7;noise.inputs['Detail'].default_value=3.0;noise.inputs['Roughness'].default_value=.72
tex=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tex.outputs['Generated'],noise.inputs['Vector'])
ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.14;ramp.color_ramp.elements[1].position=.86
def color(h):
    rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1,)
ramp.color_ramp.elements[0].color=color('75845e');ramp.color_ramp.elements[1].color=color('a5a77a')
nt.links.new(noise.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],pr.inputs['Base Color'])
# Separate overlapping terrain ribbons and give them earth texture.
for i,o in enumerate(sorted((o for o in bpy.data.objects if o.name.startswith('Earthen road')),key=lambda o:o.name)):
    o.location.z+=.014+i*.016
    for p in o.data.polygons:p.use_smooth=False
# roads sit above the ground, but not above stone slab accents.
for o in bpy.data.objects:
    if o.name.startswith('Paving stone'):o.location.z+=.048
# Subtle grain variation on plaster, soil and roofs (not noisy outlines).
for name in ('plaster','plaster2','plaster3','path','roof','roof2','roof3','stone','field'):
    m=bpy.data.materials[name];nt=m.node_tree;pr=nt.nodes.get('Principled BSDF');base=pr.inputs['Base Color'].default_value[:]
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5;noise.inputs['Detail'].default_value=2
    tex=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tex.outputs['Generated'],noise.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=tuple(max(0,v*.82) for v in base[:3])+(1,);ramp.color_ramp.elements[1].color=tuple(min(1,v*1.13) for v in base[:3])+(1,)
    nt.links.new(noise.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],pr.inputs['Base Color'])
cam=s.camera;cam.data.ortho_scale=24.0;cam.location=(10.6,-20.5,14.2);cam.rotation_euler=(Vector((0,.65,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
s.render.resolution_x=1100;s.render.resolution_y=430;s.render.resolution_percentage=100;s.cycles.samples=128;s.cycles.use_denoising=False;s.render.filepath=str(Path(__file__).resolve().parent/'valdetrigo-refined.png')
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().parent/'valdetrigo-refined.blend'))
bpy.ops.render.render(write_still=True)
