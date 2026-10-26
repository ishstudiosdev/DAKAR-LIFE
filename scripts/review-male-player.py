from PIL import Image,ImageDraw
from pathlib import Path
import json,statistics,math
root=Path(__file__).resolve().parents[1]
out=root/'art/characters/male-build-review'
groups={'face':['round','oval','square','heart','long'],'eyes':['original','small','large','almond','round'],'nose':['original','narrow','wide','rounded','defined'],'mouth':['original','thin','full','wide','narrow']}
sheet=Image.new('RGB',(1500,1640),'#222222');draw=ImageDraw.Draw(sheet)
for row,(group,ids) in enumerate(groups.items()):
 for col,key in enumerate(ids):
  image=Image.open(out/f'runtime-{group}-{key}.png').resize((300,375))
  sheet.paste(image,(col*300,row*410+30));draw.text((col*300+10,row*410+8),f'{group}: {key}',fill='white')
sheet.save(out/'facial-options-sheet.png')
sheet=Image.new('RGB',(1600,1060),'#222222');draw=ImageDraw.Draw(sheet)
for i,name in enumerate(['idle','walk','run','sitMale','sleep','talk','drink','wave']):
 image=Image.open(out/f'runtime-pose-{name}.png');x=i%4*400;y=i//4*530
 sheet.paste(image,(x,y+30));draw.text((x+10,y+8),name,fill='white')
sheet.save(out/'animation-sheet.png')
# Skin consistency on the evaluated model's actual UVs, not swatch labels.
snap=json.load(open(out/'nose-original.json'))
body=next(m for m in snap['meshes'] if m['name']=='male-body')
regions={'face':[],'neck':[],'forearm':[],'hands':[]}
for i in range(len(body['position'])//3):
 x,y,z=body['position'][i*3:i*3+3];uv=body['uv'][i*2:i*2+2]
 if abs(x)<.055 and 1.60<y<1.68 and z>.075:regions['face'].append(uv)
 if abs(x)<.03 and 1.47<y<1.51 and z>.015:regions['neck'].append(uv)
 if .34<abs(x)<.42 and 1.05<y<1.15:regions['forearm'].append(uv)
 if abs(x)>.47 and .92<y<1.02:regions['hands'].append(uv)
tones=['3e2720','62402d','89583c','b78059','dba982'];report={}
for tone in tones:
 image=Image.open(root/f'public/avatars/male/skin-{tone}.webp').convert('RGB');w,h=image.size
 colors={}
 for region,uvs in regions.items():
  values=[image.getpixel((min(w-1,max(0,int(u*w))),min(h-1,max(0,int(v*h))))) for u,v in uvs]
  assert len(values)>3,(region,len(values))
  colors[region]=[round(statistics.median(p[c] for p in values)) for c in range(3)]
  expected=[int(tone[c:c+2],16) for c in [0,2,4]]
  assert max(abs(a-b) for a,b in zip(colors[region],expected))<30,(tone,region,colors[region],expected)
 report[tone]=colors
for region in regions:
 luminances=[sum(a*b for a,b in zip(report[tone][region],[.2126,.7152,.0722])) for tone in tones]
 assert all(b-a>15 for a,b in zip(luminances,luminances[1:])),(region,luminances)
json.dump(report,open(out/'skin-consistency.json','w'),indent=2)
print('Five distinct skin tones verified across face, neck, forearms and hands; review sheets saved.')
