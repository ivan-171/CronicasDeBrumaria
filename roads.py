import bpy, math, random
from mathutils import Vector
from math import sin,cos
from pathlib import Path
p=Path(__file__).resolve().parent
def ground_z(x,y):
 a=max(0,(abs(x)-7)/4);b=max(0,(y-4)/5);c=max(0,(-y-5)/5)
 return .03+.30*a*a+.67*b*b+.25*c*c+.11*sin(x*.69)*cos(y*.65)*(a+b+c)
# Curved road centreline, resampled densely so banks merge into terrain.
def catmull(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
def smooth(points):
 v=list(map(Vector,points));out=[]
 for i in range(len(v)-1):
  a,b,c,d=v[max(0,i-1)],v[i],v[i+1],v[min(len(v)-1,i+2)]
  n=max(3,math.ceil((b-c).length/.44))
  for j in range(n):out.append(catmull(a,b,c,d,j/n))
 return out+[v[-1]]
def ribbon(name,points,width,level,m):
 points=smooth(points);vs=[]
 for k,p in enumerate(points):
  a=points[max(0,k-1)];b=points[min(len(points)-1,k+1)];d=b-a;d.normalize();n=Vector((-d.y,d.x));w=width/2*(1+.045*sin(k*2.12)+.03*cos(k*.58))
  for sign in (-1,1):
   x,y=p+n*w*sign;vs.append((x,y,ground_z(x,y)+level))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],[(2*k,2*k+1,2*k+3,2*k+2) for k in range(len(points)-1)]);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(bpy.data.materials[m])
for o in list(bpy.data.objects):
 if o.name.startswith('Earthen road'):bpy.data.objects.remove(o,do_unlink=True)
routes=[
 ([(.0,-17),(.0,-9),(.4,-4),(.1,-1.8),(.8,.8),(0,3),(1.1,5),(4,8),(7,11),(12,15),(18,19)],2.16),
 ([(-17,-1.4),(-9,-.8),(-6,-.5),(-3.5,-1),(0,-1.8),(3,-1.5),(6,-.2),(9,.6),(16,2)],1.52),
 ([(-.1,2.5),(-2.2,2.7),(-4.3,2.3),(-7,3.5),(-11,4.7),(-17,6.1)],1.18)]
for i,(pts,w) in enumerate(routes):
 # Raised, dark earth verge and central track are separated in z.
 ribbon('Worn roadside '+str(i),pts,w+.23,.031+i*.017,'path_dark')
 ribbon('Travelled country road '+str(i),pts,w,.043+i*.017,'path')
for o in bpy.data.objects:
 if o.name.startswith('Paving stone'):o.location.z+=.012
cam=bpy.context.scene.camera;cam.data.ortho_scale=25.5;cam.location=(10.6,-20.5,14.2);cam.rotation_euler=(Vector((0,1.1,1.12))-cam.location).to_track_quat('-Z','Y').to_euler()
s=bpy.context.scene;s.render.resolution_x=1200;s.render.resolution_y=480;s.cycles.samples=100;s.render.filepath=str(p/'Valdetrigo_Blender.png')
bpy.ops.wm.save_as_mainfile(filepath=str(p/'valdetrigo-final.blend'))
bpy.ops.render.render(write_still=True)
