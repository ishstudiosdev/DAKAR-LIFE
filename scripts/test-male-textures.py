"""Regression: skin selections must never recolour trouser/shoe atlas charts."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,struct

root=Path(__file__).resolve().parents[1]/'public/avatars/male/v3'
raw=(root/'male-player-v3.glb').read_bytes();length=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+length]);binary=raw[28+length:]
def accessor(index):
 a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
 dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
 width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 return np.frombuffer(binary,dtype=dtype,count=a['count']*width,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,width)
mask=Image.new('L',(2048,2048));draw=ImageDraw.Draw(mask)
for node in doc['nodes']:
 if node.get('name') not in ['male-pants','male-shoes']:continue
 for primitive in doc['meshes'][node['mesh']]['primitives']:
  uv=accessor(primitive['attributes']['TEXCOORD_0'])*2047
  triangles=accessor(primitive['indices']).reshape(-1,3)
  for triangle in triangles:draw.polygon([tuple(uv[i]) for i in triangle],fill=255)
fixed=np.asarray(mask.filter(ImageFilter.MinFilter(5)))>0
assert fixed.sum()>10000,'garment UV chart coverage'
tones=['3e2720','62402d','89583c','b78059','dba982']
images=[np.asarray(Image.open(root/f'skin-{tone}.png').convert('RGB')) for tone in tones]
for tone,image in zip(tones,images):
 assert np.array_equal(image[fixed],images[0][fixed]),f'{tone} changes trouser/shoe colours'
 head=Image.open(root/f'head-skin-{tone}.png').convert('RGB')
 assert head.getpixel((10,10))==tuple(int(tone[i:i+2],16) for i in [0,2,4])
 count=np.all(image==np.array([int(tone[i:i+2],16) for i in [0,2,4]]),axis=2).sum()
 assert count>1000,f'{tone} is applied to exposed body skin'
print(f'Five skin tones: {fixed.sum()} interior garment texels stay identical; head swatches and exposed body colours match.')
