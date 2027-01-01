from pathlib import Path
p=Path(__file__).resolve().parent
s=(p/'brumaria_scene.py').read_text()
# Keep only helper models. Reuse the same visual grammar for all five places.
parts=[s[:s.index('def ground_z')]]
for a,b in [('def house',' # Village center'),('def field','field(-3.8'),('def fence','for y in [-5.8'),('def tree','for x,y,s in'),('def barrel','for x,y in [(-2,-1.0)'),('def person','for x,y,cl in')]:
 if a=='def house':b='# Village center'
 parts.append(s[s.index(a):s.index(b)])
(p/'region_models.py').write_text('\n'.join(parts))
