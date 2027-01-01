import bpy,sys,math,random
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
p=Path(__file__).resolve().parent
key=sys.argv[sys.argv.index('--')+1]
# Read helper function definitions without reinitializing the scene.
src=(p/'region_models.py').read_text()
M={m.name:m for m in bpy.data.materials};exec(src[src.index('def obj_mat'):])
def river_center(y):return .36*sin(y*.29)-.5
def shoreline(y):return -3.5+.75*sin(y*.32)
src2=(p/'regions.py').read_text()
exec(src2[src2.index('def ground_z'):src2.index('def land')].replace(" if key=='pena':"," if key=='valde':\n  a=max(0,(abs(x)-7)/4);b=max(0,(y-4)/5);c=max(0,(-y-5)/5)\n  return .03+.30*a*a+.67*b*b+.25*c*c+.11*sin(x*.69)*cos(y*.65)*(a+b+c)\n if key=='pena':"))
def newmat(name,h):
 m=bpy.data.materials.new(name); m.use_nodes=True; m.diffuse_color=(*h,1);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*h,1);M[name]=m;return m
if 'leafveg' not in M:newmat('leafveg',(.14,.26,.07))
if 'leaf3' not in M:newmat('leaf3',(.26,.34,.12))
def crisis():
 # Desaturate foliage and crop materials at the source, keeping town identity.
 def color(h):
  rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1,)
 palettes={'grass':('8a7d5f','ae9b72'),'leaf':('8a805e','9c8d67'),'leaf2':('8d8865','a59c73'),'leaf3':('9d936e','ac9f78'),'pine':('62715d','75836a'),'pine2':('74806b','8a8e70'),'grain2':('967e51','a68c57'),'grain3':('877251','9c805a'),'grain':('978057','ae956e'),'leafveg':('9a8a4f','a79866')}
 for n,(lo,hi) in palettes.items():
  if n not in M:continue
  mat=M[n];mat.diffuse_color=color(lo)
  nodes=mat.node_tree.nodes
  for node in nodes:
   if node.type=='VALTORGB':node.color_ramp.elements[0].color=color(lo);node.color_ramp.elements[1].color=color(hi)
   if node.type=='BSDF_PRINCIPLED':node.inputs['Base Color'].default_value=color(lo)
 # Quiet streets: keep only figures near the centre of the scene.
 names=('Boot','Leg','Tunic','Head','Cap','Arm')
 tunics=[o for o in bpy.data.objects if o.name.startswith('Tunic')]
 quiet=[o for o in tunics if abs(o.location.x)>1.1 or abs(o.location.y)>2.2]
 for o in bpy.data.objects:
  if o.name.startswith(names) and any(((o.location.x-t.location.x)**2+(o.location.y-t.location.y)**2)<.38**2 for t in quiet):o.hide_render=True
 for o in bpy.data.objects:
  if o.name.startswith(('Market produce','Salt sack')) and int(sum(map(ord,o.name)))%3!=0:o.hide_render=True
 for l in bpy.data.lights:
  if l.type=='SUN':l.color=(1,.86,.64);l.energy*=.9
 bpy.context.scene.view_settings.exposure=-.08
def output(suffix):
 sc=bpy.context.scene;sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=480
 sc.render.filepath=str(p/(key+suffix+'.png'));bpy.ops.render.render(write_still=True)
mode=sys.argv[-1] if sys.argv[-1] in ('garden','crisis','crisis-garden') else 'garden'
if mode=='crisis':
 crisis();output('-crisis');sys.exit(0)
# Exact garden area: on the chosen plot in each scene, or on the unused open land at Valdetrigo.
positions={'puerto':(8,-2.3),'puente':(-8.5,-4.4),'bosque':(-2.5,-4.7),'pena':(-5.4,-5.1),'valde':(-7.5,-5.0)}
x,y=positions[key];z=ground_z(x,y)
# The normal scenes have an unbuilt field as empty ground (except prepared soil in initial renders).
# The garden adds plants visibly and a true 3D set of objects.
if key=='valde':
 C('Communal plot',(x,y,z+.065),(2.5,1.55,.10),'field',0,.02)
 for j in range(4):C('Raised garden bed',(x-.92+j*.61,y,z+.13),(.39,1.23,.13),'field',0,.04)
 fence([(x-1.32,y-.83),(x-.65,y-.83),(x,y-.83),(x+.65,y-.83),(x+1.32,y-.83)])
for j in range(4):
 xx=x-.92+j*.61
 for k in range(6):
  yy=y-.51+k*.2
  I('Communal cabbage',(xx,yy,z+.25),(.14,.105,.10),'leafveg',2)
  I('Comm leaf',(xx+.035,yy,z+.27),(.075,.075,.06),'leaf3',1)
# Add small irrigation barrels and two tending villagers.
for xx,yy in [(x-1.12,y+.85),(x+1.10,y+.85)]:barrel(xx,yy)
person(x+.85,y-.98,'coat3')
if mode=='crisis-garden':crisis()
output('-'+mode)
