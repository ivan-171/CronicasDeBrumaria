import bpy, math, random, sys
from mathutils import Vector
from math import sin,cos,pi,sqrt
from pathlib import Path
OUT=Path(__file__).resolve().parent
# The shared file starts by clearing the scene and defines material / mesh primitives.
exec(compile((OUT/'region_models.py').read_text(),str(OUT/'region_models.py'),'exec'))
from mathutils import noise
key=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'puerto'
style={
 'puerto':('a1a48a','859078','68808a','c1a98a','7b938f',151),
 'puente':('a5a487','858e70','827e77','b7ad92','8e9ca0',152),
 'bosque':('798667','4e6857','66594c','b7b18b','6d8a77',153),
 'pena':('ab9a85','887f70','776d70','bdb09b','839297',154),
}[key]
random.seed(style[-1])
def rgb(h):
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)
def recolor(n,h):
 m=M[n];m.diffuse_color=rgb(h);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb(h)
def texture(n,low,high,scale=6):
 m=M[n];nt=m.node_tree;pr=nt.nodes.get('Principled BSDF')
 a=nt.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=3
 t=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(t.outputs['Generated'],a.inputs['Vector'])
 ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=rgb(low);ramp.color_ramp.elements[1].color=rgb(high)
 nt.links.new(a.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],pr.inputs['Base Color'])
for n,h in [('roof3',style[2]),('plaster2',style[3]),('water',style[4])]:recolor(n,h)
texture('grass',style[1],style[0],8)
texture('path','aa9678','d2c09e',9);texture('stone','898378','b6b09d',6);texture('field','735f47','ab8c69',9)
M['water'].node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.29
M['deep']=mat('deep water','557780',.3);M['pine']=mat('dark fir','4b6553');M['pine2']=mat('fir needles','687f63');M['sand']=mat('wet bank','a49b84')
M['slate']=mat('blue slate','627277');M['ore']=mat('iron ore','62575a',.55,.3);M['canvas']=mat('market canvas','d7c9a8')
M['leafveg']=mat('kitchen greens','678a4c');M['terracotta']=mat('terracotta','a16c4b')
def river_center(y):return .36*sin(y*.29)-.5
def shoreline(y):return -3.5+.75*sin(y*.32)
def ground_z(x,y):
 if key=='puerto':
  edge=x-shoreline(y)
  return -0.62 if edge<-.7 else min(.16,max(-.62,edge*.34))+.03*sin(x*.81)*cos(y*.8)
 if key=='puente':
  edge=abs(x-river_center(y))-1.75
  return -.65 if edge<-.45 else min(.12,max(-.65,edge*.6))+.025*sin(y*.8)
 if key=='bosque':
  return .03+.18*max(0,abs(x)-7)**1.2+.11*max(0,y-5)**1.5+.075*sin(x*.5)*cos(y*.4)
 if key=='pena':
  return .08+.09*sin(x*.8)*cos(y*.85)+.16*max(0,y-4)**1.55+.16*max(0,abs(x)-8)**1.35
def land():
 N=121;verts=[(-20+40*i/(N-1),-17+34*j/(N-1),ground_z(-20+40*i/(N-1),-17+34*j/(N-1))) for j in range(N) for i in range(N)]
 faces=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
 o=mesh('Contoured landscape',verts,faces,'grass')
 if key in ('puerto','puente'):
  o.data.materials.append(M['sand'])
  for poly in o.data.polygons:
   x,y,z=poly.center
   if z<.10:poly.material_index=1
  C('Wide quiet water',(0,0,-.18),(39,33,.06),'water')
def catmull(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
def road(points,width=1.45,name='Road'):
 v=list(map(Vector,points));pts=[]
 for i in range(len(v)-1):
  a,b,c,d=v[max(0,i-1)],v[i],v[i+1],v[min(len(v)-1,i+2)]
  n=max(3,math.ceil((b-c).length/.25))
  for j in range(n):pts.append(catmull(a,b,c,d,j/n))
 pts.append(v[-1]);vs=[]
 for k,p in enumerate(pts):
  d=pts[min(k+1,len(pts)-1)]-pts[max(0,k-1)];d.normalize();n=Vector((-d.y,d.x));w=width/2*(1+.025*sin(k*1.75))
  for sig in [-1,1]:
   x,y=p+n*w*sig;vs.append((x,y,ground_z(x,y)+.075))
 return mesh(name,vs,[(2*k,2*k+1,2*k+3,2*k+2) for k in range(len(pts)-1)],'path')
def pine(x,y,s=1):
 z=ground_z(x,y);CY('Pine trunk',(x,y,z+.8*s),.13*s,1.6*s,'bark',8,.074*s)
 for i,(h,r,d) in enumerate([(1.1,.8,1.15),(1.65,.66,1.25),(2.2,.48,1.3)]):
  o=CY('Layered fir canopy',(x,y,z+h*s),r*s,d*s,'pine' if i%2==0 else 'pine2',8,.09*s if i<2 else 0);o.rotation_euler[2]=random.random()*pi
def village_props(points):
 for x,y in points:
  barrel(x,y)
  z=ground_z(x,y)
  C('Crate',(x+.32,y,z+.16),(.31,.28,.32),'wood3',0,.02)
  C('Crate slat',(x+.32,y-.15,z+.16),(.29,.025,.055),'wood')
def water_ripples():
 for i in range(60):
  y=random.uniform(-10,10)
  x=random.uniform(-13,shoreline(y)-1.5) if key=='puerto' else river_center(y)+random.uniform(-1.2,1.2)
  w=random.uniform(.15,.60)
  beam('Quiet water glint',(x-w,y,-.135),(x+w,y+.04,-.135),.014,'linen',False)
def quay(x,y,w,d):
 z=.12
 C('Wharf deck',(x,y,z),(w,d,.15),'wood3',0,.03)
 for i in range(1,int(w/.29)):C('Wharf board seam',(x-w/2+i*.29,y,z+.08),(.018,d,.012),'wood')
 for dx in [-w/2+.17,w/2-.17]:
  for j in range(0,int(d/.75)+1):
   yy=y-d/2+j*.75;CY('Pier piling',(x+dx,yy,-.1),.078,.62,'wood2',8)
def boat(x,y,angle=0,s=1,with_sail=True):
 ca,sa=cos(angle),sin(angle)
 def T(v):
  a,b,c=v;return (x+s*(ca*a-sa*b),y+s*(sa*a+ca*b),-.08+s*c)
 vs=[T(p) for p in [(0,-1.05,.25),(-.50,-.38,.27),(-.55,.50,.27),(0,1.16,.28),(.55,.50,.27),(.50,-.38,.27),(0,-.47,-.19),(-.28,.25,-.19),(.28,.25,-.19)]]
 mesh('Fishing boat hull',vs,[(0,1,6),(1,2,7,6),(2,3,7),(3,4,8,7),(4,5,6,8),(5,0,6)],'wood2')
 mesh('Boat deck',[T(p) for p in [(0,-.81,.24),(-.39,-.33,.24),(-.43,.40,.24),(0,.88,.24),(.43,.40,.24),(.39,-.33,.24)]],[(0,1,2,3,4,5)],'wood3')
 for yy in [-.4,.3]:beam('Boat bench',T((-.43,yy,.29)),T((.43,yy,.29)),.08*s,'wood')
 if with_sail:
  beam('Mast',T((0,.02,.28)),T((0,.02,1.82)),.07*s,'wood')
  mesh('Linen fishing sail',[T((.04,.02,1.67)),T((.04,.02,.50)),T((.65,.24,.56)),T((.72,.20,1.36))],[(0,1,2,3)],'linen')
def stall(x,y,w=1.5,colour='coat1'):
 z=ground_z(x,y)
 for dx in [-w/2,w/2]:
  for dy in [-.43,.43]:beam('Stall post',(x+dx,y+dy,z),(x+dx,y+dy,z+1.18),.068,'wood')
 C('Merchant table',(x,y,z+.48),(w,.68,.12),'wood3',0,.02)
 for j in range(6):
  a=x-w/2+j*w/6;b=a+w/6
  mesh('Striped market awning',[(a,y-.65,z+1.09),(b,y-.65,z+1.09),(b,y+.07,z+1.48),(a,y+.07,z+1.48)],[(0,1,2,3)],colour if j%2 else 'canvas')
  mesh('Far awning',[(a,y+.07,z+1.48),(b,y+.07,z+1.48),(b,y+.63,z+1.14),(a,y+.63,z+1.14)],[(0,1,2,3)],colour if j%2 else 'canvas')
 for i in range(6):I('Market produce',(x-w*.39+i*w*.15,y-.13,z+.61),(.09,.11,.07),random.choice(['grain','coat1','leafveg']),2)
def tower(x,y,h=3.1):
 z=ground_z(x,y);C('Masonry tower',(x,y,z+h/2),(1.0,1.03,h),'stone2',0,.035);C('Corbel',(x,y,z+h-.08),(1.18,1.18,.20),'stone3',0,.03)
 for a in (-.40,.0,.40):
  for b in (-.44,.44):C('Battlement',(x+a,y+b,z+h+.12),(.24,.24,.34),'stone2',0,.015)
 for a in (-.44,.44):C('Battlement',(x+a,y,z+h+.12),(.24,.24,.34),'stone2',0,.015)
 for zz in (h*.38,h*.71):C('Arrow opening',(x,y-.525,z+zz),(.10,.025,.36),'black',0,.01)
def rock(x,y,sx,sy,sz):
 z=ground_z(x,y);ob=I('Rock outcrop',(x,y,z+sz*.42),(sx,sy,sz),'stone3',1);ob.rotation_euler[2]=random.uniform(-.35,.35);return ob
def logstack(x,y,n=8):
 z=ground_z(x,y)
 for i in range(n):
  dx=((i%4)-1.5)*.25;h=.14+(i//4)*.23
  o=CY('Cut timber',(x+dx,y,z+h),.13,1.85,'bark',10);o.rotation_euler[0]=pi/2
  for dy in (-.93,.93):
   o=CY('Cut timber end',(x+dx,y+dy,z+h),.123,.026,'wood3',10);o.rotation_euler[0]=pi/2
def garden(x,y,variant):
 # Visible shared garden plot, with soil, raised vegetable beds and a wicker fence.
 z=ground_z(x,y);C('Communal plot',(x,y,z+.065),(2.5,1.55,.10),'field',0,.02)
 for j in range(4):
  xx=x-.92+j*.61;C('Raised garden bed',(xx,y,z+.13),(.39,1.23,.13),'field',0,.04)
  for k in range(6):
   yy=y-.51+k*.2
   if variant=='garden':
    I('Kitchen greens',(xx,yy,z+.25),(.12,.095,.09),'leafveg',2)
    I('Leaf cluster',(xx+.035,yy,z+.27),(.075,.075,.06),'leaf3',1)
 fence([(x-1.32,y-.83),(x-.65,y-.83),(x,y-.83),(x+.65,y-.83),(x+1.32,y-.83)])
land()
if key=='puerto':
 road([(2,-13),(1.8,-6),(2.65,-2.3),(2.7,1.8),(4.4,6),(10,13)],1.55)
 road([(2.7,-2.1),(.1,-2.1),(-2.0,-1.9)],1.35)
 road([(2.8,1.7),(5.4,1.55),(9.0,2.6),(17,3.7)],1.30)
 for x,y,w,d,h,ang,wall in [(0.1,1.5,2.0,1.85,1.7,.03,'plaster'),(3.0,4.4,2.5,2.1,1.9,-.14,'plaster2'),(5.5,.05,2.2,1.9,1.6,.05,'plaster'),(6.7,3.25,2.0,1.85,1.5,.08,'plaster3'),(0.0,4.7,1.8,1.6,1.3,.11,'plaster2'),(5.1,-3.8,2.2,1.85,1.5,-.12,'plaster2')]:
  house(x,y,w,d,h,ang,'slate',wall,True)
 quay(-3.72,-1.9,4.85,1.15);quay(-6.72,-.7,1.15,3.6)
 quay(-3.55,3.3,2.8,.95);boat(-7.7,-.65,.05,1.1,True);boat(-5.3,2.0,.45,.83,False);boat(-8.2,4.2,-.55,.9,True)
 # dock crane, ropes, barrels, nets and salt sacks
 x,y=-4.35,-1.85;beam('Crane upright',(x,y,.22),(x,y,2.6),.14,'wood');beam('Craned boom',(x-.95,y,2.49),(x+.60,y,1.85),.12,'wood2');beam('Crane brace',(x,y,1.2),(x-.95,y,2.49),.065,'wood')
 beam('Cargo rope',(x-.95,y,2.49),(x-.95,y,.55),.022,'linen2',False);C('Suspended crate',(x-.95,y,.49),(.40,.38,.41),'wood3',0,.025)
 for j in range(6):I('Salt sack',(-2.45+j*.26,-2.20,.32),(.18,.12,.15),'linen',2)
 village_props([(1,-2.65),(4.25,-.9),(4.7,4.1)])
 for x,y,size in [(7.6,-5.9,.95),(9,0,1.1),(9,5,1.05),(6.7,7,.85),(3.4,8,1.0),(-.4,7,.95)]:tree(x,y,size)
 for x,y,col in [(2.0,-4.3,'coat1'),(-.2,-2.1,'coat2'),(3.8,2.0,'coat3'),(1.9,1.0,'coat1'),(6,1.5,'coat2')]:person(x,y,col)
 garden(8,-2.3,'garden' if 'garden' in sys.argv else 'empty')
 water_ripples()
elif key=='puente':
 road([(-17,-.25),(-8,-.9),(-4.4,-1.8),(-2.0,-1.45)],1.70)
 road([(1.5,-1.45),(4.6,-1.55),(8.5,-2.1),(15,-3)],1.7)
 road([(4.5,-1.6),(4.8,1.15),(6.5,5),(9,11)],1.2)
 road([(-4.5,-1.65),(-4.6,2),(-6.5,6),(-10,13)],1.3)
 # stone arch built from wedge sections, not a solid block over the river
 cx,cy=-.45,-1.45
 for j in range(15):
  a=j*pi/15;b=(j+1)*pi/15
  for side in [-1,1]:
   verts=[]
   for yy in [cy+side*.73-.13,cy+side*.73+.13]:
    for rr,an in [(1.54,a),(1.78,a),(1.78,b),(1.54,b)]:
     verts.append((cx+rr*cos(an),yy,-.12+rr*sin(an)))
   mesh('Masonry arch voussoir',verts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'stone2' if j%2 else 'stone')
 for j in range(25):
  x=cx-3.12+j*.26;d=abs(x-cx);h=.18+1.65*max(0,1-(d/3.12)**1.5)
  if d<1.78:h=max(h,sqrt(max(0,1.78**2-d**2))+.06)
  C('Bridge paving',(x,cy,h),(.27,1.56,.14),'stone2',0,.018)
  for dy in [-.78,.78]:C('Bridge parapet',(x,cy+dy,h+.18),(.27,.13,.36),'stone',0,.018)
 for x,y in [(-3.4,-2.55),(2.6,-2.65)]:tower(x,y,2.4)
 for x,y,w,d,h,ang in [(-6.7,1.0,2.2,2.0,1.95,-.12),(-3.9,3.5,2.2,1.95,2.1,.08),(-7.7,4.6,2.3,2.1,1.85,.05),(3.3,1.95,2.3,1.85,1.9,.12),(6.2,3.2,2.65,2.1,2.2,-.06),(6.5,-4.5,2.0,2.0,1.7,.07),(8.3,0.7,1.7,1.7,1.5,-.13)]:
  house(x,y,w,d,h,ang,random.choice(['roof3','slate','roof2']),'plaster2',True)
 for x,y,w,col in [(-5,-3.7,1.6,'coat1'),(-7.3,-2.25,1.6,'coat2'),(4.5,-3.2,1.5,'coat3'),(6.7,-.15,1.45,'coat1')]:stall(x,y,w,col)
 village_props([(-5,2.0),(-7.1,-.9),(4.1,1.0),(7.8,-2.7)])
 for x,y,size in [(-10.5,-5.8,.9),(-10,2,1.0),(-7,7,1.1),(-3,6,1.0),(3.4,6,.85),(8,5,1.1),(10,-2,.9)]:tree(x,y,size)
 for x,y,c in [(-4.6,-.95,'coat1'),(-6.5,-2.6,'coat2'),(4.7,-1.6,'coat3'),(8.0,-1.65,'coat1'),(5.1,.2,'coat2')]:person(x,y,c)
 garden(-8.5,-4.4,'garden' if 'garden' in sys.argv else 'empty');water_ripples()
elif key=='bosque':
 road([(-.5,-15),(-.3,-7),(0,-2.0),(-1,1.9),(-.4,6),(2,13)],1.85)
 road([(-1,1.9),(-4.6,1.2),(-8,2),(-16,3.4)],1.35)
 road([(0,-2),(3,-2.2),(6,-1.4),(13,.75),(17,4)],1.5)
 for x,y,w,d,h,ang in [(-3.5,-.1,2.2,2.3,1.55,.12),(3.0,.05,2.4,2.35,1.8,-.1),(-4.65,3.9,2.2,1.6,1.65,-.08),(1.6,4.4,1.9,1.8,1.6,.06),(5.2,3.0,2.1,2.2,1.8,.08)]:
  house(x,y,w,d,h,ang,'millroof','plaster3',True)
 # sawmill yard and roofed open racks
 z=ground_z(-5,-3.8);x,y=-5,-3.8
 for dx in [-1.6,1.6]:
  for dy in [-1.0,1.0]:beam('Sawmill pillar',(x+dx,y+dy,z),(x+dx,y+dy,z+1.62),.13,'wood')
 mesh('Long sawmill roof',[(x-1.85,y-1.22,z+1.65),(x+1.85,y-1.22,z+1.65),(x+1.85,y,z+2.32),(x-1.85,y,z+2.32),(x-1.85,y+1.22,z+1.65),(x+1.85,y+1.22,z+1.65)],[(0,1,2,3),(3,2,5,4)],'roof3')
 C('Saw bench',(x,y,z+.67),(2.1,.48,.13),'wood3',0,.02)
 for dx in [-.8,.8]:beam('Saw trestle',(x+dx,y-.27,z),(x+dx,y+.18,z+.68),.11,'wood2')
 beam('Crosscut saw',(x-.54,y+.03,z+.84),(x+.55,y+.03,z+.84),.068,'metal')
 for x,y in [(-6.1,-5.65),(-4.0,-5.75),(3.6,-4.2),(5.5,-3.7),(6.8,-2.8)]:logstack(x,y,7)
 for i in range(48):
  x=random.uniform(-11,11);y=random.uniform(-8,11)
  if (abs(x)>7 or y>6 or (x<-6.8 and y>4.8)) and abs(x)>1.8:pine(x,y,random.uniform(.8,1.45))
 for x,y,s in [(-7.4,-5.4,.88),(8,-5,.85),(-7.8,.8,.9),(6.9,5.3,.85)]:pine(x,y,s)
 for x,y in [(-7.0,-2.8),(7.4,-3.5),(6.8,0),(8.2,1.7)]:
  z=ground_z(x,y);CY('Freshly cut stump',(x,y,z+.16),.17,.32,'bark',9);CY('Stump cut top',(x,y,z+.327),.16,.018,'wood3',9)
 village_props([(-2.5,-1.0),(3.2,-.9),(1.4,2.95)])
 for x,y,c in [(-.8,-3,'coat1'),(-.5,.3,'coat2'),(-4.8,-2.25,'coat3'),(3.9,-2.8,'coat1'),(4.9,1.65,'coat2')]:person(x,y,c)
 garden(-2.5,-4.7,'garden' if 'garden' in sys.argv else 'empty')
elif key=='pena':
 road([(-1.5,-15),(-1.7,-7),(-.5,-3),(-.7,1.4),(0,5.2)],1.8)
 road([(-.6,-2),(-4,-1.8),(-8,-.2),(-16,2)],1.35)
 road([(-.6,-2),(3.1,-2.35),(7,-2.0),(15,-.7)],1.5)
 # ridge of irregular stone; front mine portal deliberately framed by cut stone
 for i in range(28):
  x=random.uniform(-9.8,9.8);y=random.uniform(5.5,12)
  rock(x,y,random.uniform(1.15,2.7),random.uniform(.95,1.8),random.uniform(1.3,3.5))
 for x,y,sx,sy,sz in [(-1.8,4.95,1.5,1.3,2.0),(1.5,5.2,1.45,1.3,2.1),(0,6,1.65,1.32,2.3)]:rock(x,y,sx,sy,sz)
 z=ground_z(0,4.65)
 C('Mine entrance shadow',(0,4.12,z+.78),(1.64,.10,1.53),'black',0,.06)
 for dx in (-.88,.88):C('Mine timber post',(dx,4.04,z+.82),(.20,.28,1.68),'wood',0,.035)
 C('Mine lintel',(0,4.04,z+1.65),(2.0,.3,.24),'wood2',0,.035)
 for i in range(8):
  yy=4-i*.63;zz=ground_z(0,yy)
  C('Track sleeper',(0,yy,zz+.06),(1.06,.13,.11),'wood2',0,.01)
 for dx in [-.34,.34]:
  for j in range(9):
   ya=4.1-j*.56;yb=ya-.56;beam('Mine cart rail',(dx,ya,ground_z(dx,ya)+.125),(dx,yb,ground_z(dx,yb)+.125),.048,'metal')
 x,y=.02,.2;z=ground_z(x,y)
 C('Ore cart base',(x,y,z+.34),(.94,.82,.28),'wood2',0,.02)
 for dx in [-.44,.44]:
  for dy in [-.28,.28]:
   o=CY('Iron cart wheel',(x+dx,y+dy,z+.15),.151,.09,'metal',12);o.rotation_euler[1]=pi/2
 for i in range(9):I('Hematite chunk',(x+random.uniform(-.34,.34),y+random.uniform(-.26,.26),z+.55),(.14,.11,.11),'ore',1)
 for x,y,w,d,h,ang in [(-3.4,.3,2.2,2.1,1.6,.11),(-5.9,2.8,2.0,1.9,1.5,-.09),(3.1,.2,2.25,2.1,1.73,-.12),(6.0,2.7,2.1,1.85,1.6,.15),(-5.5,-3.1,1.9,1.65,1.45,.08),(4.8,-3.9,2.25,1.55,1.6,.04)]:
  house(x,y,w,d,h,ang,'roof3','plaster3',False)
 for x,y in [(-3.6,-3.4),(2.55,-3.15),(5.9,-.6),(-6.9,.1)]:
  z=ground_z(x,y);C('Ore sorting table',(x,y,z+.45),(1.0,.56,.12),'wood2',0,.02)
  for j in range(7):I('Sorted iron stone',(x+random.uniform(-.42,.42),y+random.uniform(-.2,.2),z+.59),(.13,.11,.09),'ore',1)
 for x,y,s in [(-8,-3,.74),(8.3,-4,.7),(8,4,.75),(-8.7,3,.8)]:pine(x,y,s)
 for i in range(27):
  x=random.uniform(-10,10);y=random.uniform(-6,5)
  if abs(x)>7 or (y<-4.7 and abs(x)>2.7):rock(x,y,.31,.26,.22)
 village_props([(-2.6,-.9),(3.6,-1.4),(5.6,-3.1)])
 for x,y,c in [(-.95,-3.2,'coat1'),(-3.2,-1.1,'coat2'),(2.5,-1.8,'coat3'),(1.3,2.6,'coat1'),(5.1,-1.1,'coat2')]:person(x,y,c)
 garden(-5.4,-5.1,'garden' if 'garden' in sys.argv else 'empty')
# Shared light direction + orthographic scale, with town-specific scene framing.
world=bpy.context.scene.world or bpy.data.worlds.new('World');bpy.context.scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.46,.55,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55
def light(loc,e,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
light((-10,-8,14),2300,10,(1,.86,.70));light((9,-4,9),800,11,(.72,.84,1))
bpy.ops.object.light_add(type='SUN',location=(0,0,12));sun=bpy.context.object;sun.rotation_euler=(math.radians(26),math.radians(-32),math.radians(-30));sun.data.energy=1.6;sun.data.angle=math.radians(9);sun.data.color=(1,.88,.76)
bpy.ops.object.camera_add(location=(10.4,-21,14.8));cam=bpy.context.object;cam.rotation_euler=(Vector((0,1.05,1.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=26.5 if key=='puente' else 25.5;bpy.context.scene.camera=cam
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=8
sc.render.resolution_x=1200;sc.render.resolution_y=480;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.15
suffix='-garden' if 'garden' in sys.argv else ''
sc.render.filepath=str(OUT/(key+suffix+'.png'));bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(key+suffix+'.blend')))
bpy.ops.render.render(write_still=True)
