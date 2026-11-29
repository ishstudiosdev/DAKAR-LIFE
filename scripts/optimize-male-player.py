"""Mobile delivery derivative: preserve geometry/rig/morphs; encode 2K WebP.
Run after blender-build-male-player.py. Immutable Meshy inputs are never opened.
"""
from PIL import Image
from pathlib import Path
import json,struct,io,argparse
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--version',default='v2');version=parser.parse_args().version
root=ROOT/'public/avatars/male'
if version!='v2':root=root/version
for p in list(root.glob('skin-*.png'))+list(root.glob('head-skin-*.png')):
 Image.open(p).convert('RGB').save(p.with_suffix('.webp'),lossless=True,method=6)
p=root/f'male-player-{version}.glb';raw=p.read_bytes();jl=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+jl]);blob=raw[28+jl:]
images={im['bufferView']:im for im in doc.get('images',[]) if 'bufferView' in im}
new=bytearray()
for i,view in enumerate(doc['bufferViews']):
 chunk=blob[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
 if i in images:
  buf=io.BytesIO();Image.open(io.BytesIO(chunk)).convert('RGB').save(buf,format='WEBP',lossless=True,method=6)
  chunk=buf.getvalue();images[i]['mimeType']='image/webp'
 new.extend(b'\x00'*((-len(new))%4));view['byteOffset']=len(new);view['byteLength']=len(chunk);new.extend(chunk)
new.extend(b'\x00'*((-len(new))%4));doc['buffers'][0]['byteLength']=len(new)
for texture in doc.get('textures',[]):
 if 'source' in texture:texture.setdefault('extensions',{})['EXT_texture_webp']={'source':texture.pop('source')}
for key in ['extensionsUsed','extensionsRequired']:
 if 'EXT_texture_webp' not in doc.setdefault(key,[]):doc[key].append('EXT_texture_webp')
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(j)+len(new))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(new),0x004e4942)+new)
print(json.dumps({'modelBefore':len(raw),'modelAfter':p.stat().st_size,'toneBytes':sum(p.stat().st_size for p in root.glob('skin-*.webp'))}))
