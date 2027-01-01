from pathlib import Path
from PIL import Image
import json,hashlib
root=Path(__file__).resolve().parent
src=root.parent/'brumaria-blender' if (root.parent/'brumaria-blender').exists() else root
states=['','-garden','-crisis','-crisis-garden']
manifest=[]
for k in ['puerto','valde','puente','bosque','pena']:
 for suffix in states:
  origin='Valdetrigo_Blender.png' if k=='valde' and not suffix else k+suffix+'.png'
  p=src/origin
  if not p.exists():raise RuntimeError(f'missing {origin}')
  im=Image.open(p).convert('RGB');assert im.size==(1200,480),p
  out=root/('town-'+k+suffix+'.webp');im.save(out,quality=87,method=6)
  assert out.stat().st_size<230000
  manifest.append({'town':k,'garden':suffix.endswith('garden'),'crisis':'crisis' in suffix,'file':out.name,'width':1200,'height':480,'size':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
assert len({m['sha256'] for m in manifest})==20
(root/'town-art-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('20 original Blender renders, optimized WebP total',sum(m['size'] for m in manifest),'bytes')
