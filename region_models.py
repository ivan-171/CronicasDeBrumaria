import bpy, math, random, sys
from mathutils import Vector
from math import sin,cos,pi
from pathlib import Path
random.seed(171)
OUT=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for m in bpy.data.materials: bpy.data.materials.remove(m)
def mat(name,hex,rough=.82,metal=0):
    rgb=tuple(int(hex[i:i+2],16)/255 for i in (0,2,4))
    rgb=tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb)
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=(*rgb,1);node.inputs['Roughness'].default_value=rough;node.inputs['Metallic'].default_value=metal
    return m
M={n:mat(n,c) for n,c in {
'soil':'9c916d','grass':'858d66','grass2':'919770','grass3':'6e7956','path':'c5ae84','path_dark':'a49371','stone':'9f9a89','stone2':'b1aa96','stone3':'868678','stone_shadow':'71695b',
'plaster':'d6b98c','plaster2':'e0ceb0','plaster3':'bfa481','wood':'5b4334','wood2':'806347','wood3':'a0865c','roof':'a45b43','roof2':'8b5649','roof3':'786a61','roof_tile':'b57a5a','millroof':'695f53',
'black':'3c3c35','glass':'f6d49c','metal':'675d4a','water':'688e94','grain':'c6a45a','grain2':'dfba62','grain3':'b39752','field':'90754f','leaf':'667953','leaf2':'819063','leaf3':'9da36b','bark':'6b503b','linen':'ece0c0','linen2':'bda880','brick':'a08670','skin':'c7a580','coat1':'985946','coat2':'4e6e74','coat3':'807345','gold':'c6a06c','far':'889182'}.items()}
def obj_mat(o,m):o.data.materials.append(M[m] if isinstance(m,str) else m);return o
def C(name,loc,scale,m,rz=0,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;o.rotation_euler[2]=rz
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);obj_mat(o,m)
    if bevel:
        mod=o.modifiers.new('soft edges','BEVEL');mod.width=bevel;mod.segments=1
    return o
def I(name,loc,scale,m,sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;obj_mat(o,m);return o
def CY(name,loc,r,depth,m,verts=8,r2=None):
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc)
    else:bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r2,depth=depth,location=loc)
    o=bpy.context.object;o.name=name;obj_mat(o,m);return o
def beam(name,a,b,width,m,square=True):
    a,b=Vector(a),Vector(b);dv=b-a
    if dv.length<1e-6:return
    o=C(name,(a+b)/2,(width,width,dv.length),m) if square else CY(name,(a+b)/2,width/2,dv.length,m,8)
    o.rotation_mode='QUATERNION';o.rotation_quaternion=dv.to_track_quat('Z','Y')
    return o
def mesh(name,vs,faces,m):
    q=bpy.data.meshes.new(name);q.from_pydata(vs,[],faces);q.update();o=bpy.data.objects.new(name,q);bpy.context.collection.objects.link(o);obj_mat(o,m);return o

def house(x,y,w,d,h,angle=0,roofcolor='roof',wall='plaster',timber=True):
    ca,sa=cos(angle),sin(angle);z=ground_z(x,y)+.055
    def T(p):a,b,c=p;return (x+ca*a-sa*b,y+sa*a+ca*b,z+c)
    def cub(n,p,sc,m,b=.0):return C(n,T(p),sc,m,angle,b)
    def b(n,a,c,s,m):return beam(n,T(a),T(c),s,m)
    cub('Stone foundation',(0,0,.19),(w+.12,d+.12,.38),'stone',.025)
    cub('Lime plaster walls',(0,0,h/2+.25),(w,d,h),wall,.025)
    roofbase=h+.25;rr=w*.42;over=.16;wd=w/2+over;dd=d/2+over
    # orientation roof ridge along y; camera sees front gable and right roof
    vs=[T(p) for p in [(-wd,-dd,roofbase),(0,-dd,roofbase+rr),(wd,-dd,roofbase),(-wd,dd,roofbase),(0,dd,roofbase+rr),(wd,dd,roofbase)]]
    mesh('Gable roof',vs,[(0,3,4,1),(1,4,5,2),(0,1,2),(3,5,4)],roofcolor)
    # front plaster triangular gable just inside roof
    mesh('Front gable', [T((-w/2,-d/2-.012,roofbase)),T((0,-d/2-.012,roofbase+rr*.91)),T((w/2,-d/2-.012,roofbase))],[(0,1,2)],wall)
    # ridge and roof boards: low-profile horizontal bands follow slopes
    b('Roof ridge',(0,-dd,roofbase+rr+.025),(0,dd,roofbase+rr+.025),.08,'wood')
    for sign in (-1,1):
        for j in range(1,5):
            t=j/5;xr=sign*wd*t;zr=roofbase+rr*(1-t)+.018
            b('Roof tile seam',(xr,-dd,zr),(xr,dd,zr),.024,'roof_tile' if roofcolor in ('roof','roof2') else 'wood3')
        b('Gable fascia',(0,-dd-.012,roofbase+rr),(sign*wd,-dd-.012,roofbase),.079,'wood')
    fy=-d/2-.035
    for sign in (-1,1):
        b('Corner timber',(sign*(w/2-.035),fy,.31),(sign*(w/2-.035),fy,roofbase),.105,'wood')
    if timber:
        for zz in (.55,h*.61+.25,roofbase-.07):b('Wall tie',(-w/2,fy,zz),(w/2,fy,zz),.073,'wood')
        for sign in (-1,1):
            b('Diagonal frame',(sign*w/2,fy,h*.61+.25),(sign*.15,fy,roofbase-.06),.068,'wood')
    # door and detailed windows on front
    doorw=min(.55,w*.27);doorh=min(.90,h*.63)
    cub('Door surround',(0,fy-.014,.26+doorh/2),(doorw+.12,.09,doorh+.10),'wood',.015)
    cub('Plank door',(0,fy-.065,.26+doorh/2),(doorw,.055,doorh),'wood2',.014)
    for dx in [doorw*-.29,0,doorw*.29]:cub('Door stave',(dx,fy-.096,.26+doorh/2),(.025,.02,doorh-.04),'wood')
    cub('Door knob',(doorw*.31,fy-.108,.26+doorh*.48),(.048,.048,.048),'metal',.004)
    def win(xx,zz,side=False):
        if not side:
            cub('Window casing',(xx,fy-.025,zz),(.43,.075,.55),'wood',.014)
            cub('Warm window',(xx,fy-.071,zz),(.31,.035,.41),'glass',.006)
            cub('Window muntin',(xx,fy-.095,zz),(.035,.025,.43),'wood')
            cub('Window cross',(xx,fy-.095,zz),(.33,.025,.03),'wood')
            cub('Window sill',(xx,fy-.08,zz-.28),(.52,.16,.07),'stone2',.009)
        else:
            cub('Side window',(w/2+.045,xx,zz),(.091,.39,.48),'wood',.012)
            cub('Side glass',(w/2+.092,xx,zz),(.025,.28,.35),'glass')
            cub('Side mullion',(w/2+.11,xx,zz),(.018,.035,.35),'wood')
    for xx in [-w*.30,w*.30]:win(xx, min(h*.69+.25,1.45))
    win(0,h+.25+rr*.29)
    win(-d*.13,min(h*.69+.25,1.45),True)
    # side timbers for right-visible wall
    if timber:
        for yy in [-d/2,d/2]:b('Side post',(w/2+.022,yy,.31),(w/2+.022,yy,roofbase),.09,'wood')
        b('Side beam',(w/2+.022,-d/2,h*.61+.25),(w/2+.022,d/2,h*.61+.25),.07,'wood')
    cub('Chimney',(w*.20,d*.24,roofbase+rr*.80),(.33,.32,.77),'brick',.02)
    cub('Chimney cap',(w*.20,d*.24,roofbase+rr*.80+.38),(.42,.39,.09),'stone3',.015)
    cub('Front step',(0,fy-.20,.13),(doorw+.2,.40,.22),'stone2',.018)
    return (x,y)

def field(x,y,w,d,rows=9):
    zz=ground_z(x,y)
    C('Ploughed field',(x,y,zz+.035),(w,d,.09),'field',0,.015)
    vs=[];fs=[]
    for i in range(rows):
        xx=x-w/2+.17+(w-.34)*i/(rows-1)
        C('Raised furrow',(xx,y,zz+.09),(.11,d-.13,.075),'grain3',0,.01)
        for j in range(int(d/.13)):
            yy=y-d/2+.10+j*.13+random.uniform(-.03,.03);xx2=xx+random.uniform(-.03,.03);height=random.uniform(.14,.26)
            for k in range(2):
                a=len(vs);lx=xx2+random.uniform(-.025,.025);ly=yy+random.uniform(-.03,.03)
                vs.extend([(lx-.022,ly,zz+.10),(lx+.022,ly,zz+.10),(lx+.012,ly+.02,zz+.10+height),(lx-.012,ly+.02,zz+.10+height)])
                fs.append((a,a+1,a+2,a+3))
    mesh('Golden wheat stalks',vs,fs,'grain2')

def fence(coords):
    for x,y in coords:
        C('Fence post',(x,y,.25+ground_z(x,y)),(.085,.085,.48),'wood2',0,.012)
    for a,b in zip(coords,coords[1:]):
        for z in [.18,.36]:
            beam('Fence rail',(a[0],a[1],ground_z(*a)+z),(b[0],b[1],ground_z(*b)+z),.048,'wood3')

def tree(x,y,s=1):
    z=ground_z(x,y);tr=CY('Oak trunk',(x,y,z+.57*s),.11*s,1.12*s,'bark',7,.07*s)
    for dx,dy,dz,rr in [(-.27,.1,.96,.37),(.28,.02,1.07,.40),(0,-.28,1.16,.40),(0,.27,1.20,.44),(0,0,1.56,.48)]:
        beam('Oak branch',(x,y,z+.51*s),(x+dx*s,y+dy*s,z+dz*s),.065*s,'bark',False)
        I('Oak crown',(x+dx*s,y+dy*s,z+dz*s),(rr*s,rr*.88*s,rr*.87*s),random.choice(['leaf','leaf2','leaf3']),2)

def barrel(x,y,z=.0):
    z+=ground_z(x,y)
    CY('Barrel',(x,y,z+.19),.14,.38,'wood2',12,.12)
    for zz in [.09,.26]:CY('Barrel hoop',(x,y,z+zz),.147,.036,'metal',12)

def person(x,y,coat):
    z=ground_z(x,y)+.03
    for dx in [-.055,.055]:C('Boot',(x+dx,y,z+.05),(.073,.13,.10),'black',0,.01);C('Leg',(x+dx,y,z+.15),(.075,.075,.20),'wood',0,.008)
    CY('Tunic',(x,y,z+.30),.14,.24,coat,8,.088)
    I('Head',(x,y,z+.48),(.082,.079,.091),'skin',2)
    I('Cap',(x,y,z+.545),(.09,.087,.027),'wood2',1)
    for dx in [-1,1]:beam('Arm',(x+dx*.10,y,z+.37),(x+dx*.16,y-.06,z+.20),.066,coat,False)
