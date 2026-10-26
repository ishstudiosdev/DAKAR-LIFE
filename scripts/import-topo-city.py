"""Rebuild the separate Topoexport city. Python 3 standard library only.

Run: python scripts/import-topo-city.py [export-folder]
The immutable default is regenerated; the editable saved city is created only
when absent, so running this script never overwrites an authored city.
"""
import argparse
import bisect
import hashlib
import json
import math
import pathlib
import shutil
import subprocess
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('folder', nargs='?')
parser.add_argument('--source')
parser.add_argument('--city', choices=['topoexport', 'topoexport-0e170d'])
args = parser.parse_args()
SOURCE = pathlib.Path(args.source or args.folder) if args.source or args.folder else pathlib.Path.home() / 'Desktop/Dakar Life Game/DL REFERENCE ASSETS/topoexport-9FF156'
CITY = args.city or ('topoexport-0e170d' if SOURCE.name.lower() == 'topoexport-0e170d' else 'topoexport')
SECOND = CITY == 'topoexport-0e170d'
PREFIX = 'topo2' if SECOND else 'topo'
MANIFEST = 'topo-city-0e170d-templates.json' if SECOND else 'topo-city-templates.json'
OUT = ROOT / ('artifacts/topo-city-0e170d' if SECOND else 'artifacts/topo-city')
OUT.mkdir(parents=True, exist_ok=True)
def read(name):
    return json.loads((SOURCE / name).read_text(encoding='utf-8'))['features']
def rnd(v): return round(float(v), 3)
frame = read('frame.geojson')[0]['geometry']['coordinates']
west, east = min(p[0] for p in frame), max(p[0] for p in frame)
south, north = min(p[1] for p in frame), max(p[1] for p in frame)
cx, cn = (west + east)/2, (south + north)/2
width, depth = east-west, north-south
bounds = dict(minX=rnd(-width/2), maxX=rnd(width/2), minZ=rnd(-depth/2), maxZ=rnd(depth/2))
def world(p): return [rnd(p[0]-cx), rnd(cn-p[1])]

# Source OBJ is Z up, XY relative to the frame's southwest corner. The ground
# group is a regular 95 x 91 grid, separate from tree and building vertices.
ground, active = {}, False
obj_path = SOURCE/'topoexport_3D_modeling.obj'
if obj_path.exists():
    terrain_format = 'OBJ'
    with obj_path.open() as handle:
        for line in handle:
            if line.startswith('g '): active = line.strip() == 'g TPX_Ground'
            if active and line.startswith('v '):
                x, y, h = map(float, line.split()[1:4]); ground[x, y] = h
else:
    # Topoexport's GLB preserves Z-up XY coordinates without node transforms.
    # Read only the labelled ground mesh; never confuse roofs/canopies with land.
    terrain_format = 'GLB'
    raw = (SOURCE/'topoexport_3D_modeling.glb').read_bytes()
    if raw[:4] != b'glTF': raise ValueError('Source is not GLB')
    offset=12; model=None; binary=None
    while offset<len(raw):
        size,kind=struct.unpack_from('<II',raw,offset);chunk=raw[offset+8:offset+8+size];offset+=8+size
        if kind==0x4e4f534a:model=json.loads(chunk)
        elif kind==0x004e4942:binary=chunk
    if model is None or binary is None:raise ValueError('Missing GLB JSON or BIN chunk')
    for node in model['nodes']:
        if 'Ground' not in node.get('name','') or 'mesh' not in node:continue
        if any(k in node for k in ['matrix','translation','rotation','scale']):raise ValueError('Unexpected transformed terrain node')
        for primitive in model['meshes'][node['mesh']]['primitives']:
            acc=model['accessors'][primitive['attributes']['POSITION']];view=model['bufferViews'][acc['bufferView']]
            if acc['type']!='VEC3' or acc['componentType']!=5126:raise ValueError('Expected uncompressed float terrain positions')
            start=view.get('byteOffset',0)+acc.get('byteOffset',0);stride=view.get('byteStride',12)
            for index in range(acc['count']):
                x,y,h=struct.unpack_from('<fff',binary,start+index*stride);ground[x,y]=h
xs, ys = sorted({p[0] for p in ground}), sorted({p[1] for p in ground})
if len(ground) != len(xs)*len(ys): raise ValueError('Source terrain is not a complete regular grid')
def source_ground_height(x, z):
    # Bilinear resampling of existing source elevations; no synthetic terrain.
    gx, gy = max(xs[0],min(xs[-1],x+width/2)), max(ys[0],min(ys[-1],depth/2-z))
    i,j = max(0,min(len(xs)-2,bisect.bisect_right(xs,gx)-1)), max(0,min(len(ys)-2,bisect.bisect_right(ys,gy)-1))
    tx,ty = (gx-xs[i])/(xs[i+1]-xs[i]), (gy-ys[j])/(ys[j+1]-ys[j])
    return (ground[xs[i],ys[j]]*(1-tx)+ground[xs[i+1],ys[j]]*tx)*(1-ty)+(ground[xs[i],ys[j+1]]*(1-tx)+ground[xs[i+1],ys[j+1]]*tx)*ty
cols,rows = math.ceil(width/25)+1, math.ceil(depth/25)+1
terrain = dict(cols=cols,rows=rows,minX=-width/2,minZ=-depth/2,stepX=width/(cols-1),stepZ=depth/(rows-1),values=[rnd(source_ground_height(-width/2+i*width/(cols-1),-depth/2+j*depth/(rows-1))) for j in range(rows) for i in range(cols)])

def ground_height(x, z):
    # Object positions must sit on the exported *rendered* terrain triangles,
    # rather than on a second, independently interpolated source surface.
    # Round coordinates exactly as the scene serializer does before sampling.
    fx=max(0,min(cols-1,(rnd(x)-terrain['minX'])/terrain['stepX']))
    fz=max(0,min(rows-1,(rnd(z)-terrain['minZ'])/terrain['stepZ']))
    x0,z0=math.floor(fx),math.floor(fz);x1,z1=min(cols-1,x0+1),min(rows-1,z0+1)
    tx,tz=fx-x0,fz-z0;values=terrain['values']
    h00,h10,h01,h11=values[z0*cols+x0],values[z0*cols+x1],values[z1*cols+x0],values[z1*cols+x1]
    return h00+(h10-h00)*tx+(h01-h00)*tz if tx+tz<=1 else h11+(h01-h11)*(1-tx)+(h10-h11)*(1-tz)

def clip_ring(ring):
    """Sutherland-Hodgman against the rectangular export frame."""
    points = [list(p[:2]) for p in ring]
    if points and points[0] == points[-1]: points.pop()
    for axis,edge,sign in [(0,west,1),(0,east,-1),(1,south,1),(1,north,-1)]:
        result=[]
        if not points: break
        previous=points[-1]; pin=(previous[axis]-edge)*sign>=-1e-7
        for current in points:
            cin=(current[axis]-edge)*sign>=-1e-7
            if cin != pin:
                t=(edge-previous[axis])/(current[axis]-previous[axis]); result.append([previous[k]+t*(current[k]-previous[k]) for k in range(2)])
            if cin: result.append(current)
            previous,pin=current,cin
        points=result
    result=[]
    for p in points:
        q=world(p)
        if not result or q!=result[-1]:result.append(q)
    if len(result)>1 and result[0]==result[-1]:result.pop()
    return result if len(result)>=3 else []
def polygons(geometry):
    if geometry['type']=='Polygon':return [geometry['coordinates']]
    if geometry['type']=='MultiPolygon':return geometry['coordinates']
    # Linear water features lack channel widths. Do not invent a water polygon.
    return []
def area(ring): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]+ring[:1])))/2
def clipped_polygons(features):
    output=[]
    for f in features:
        for polygon in polygons(f['geometry']):
            ring=clip_ring(polygon[0])
            if ring and area(ring)>.05:
                holes=[r for r in (clip_ring(h) for h in polygon[1:]) if r and area(r)>.05]
                output.append(dict(ring=ring,**(dict(holes=holes) if holes else {})))
    return output
buildings=[]; objects=[]
palette=['#d8c5a6','#d9b9a0','#c4cbbb','#e4c49d','#c0ccc9','#cfb797']
for index,f in enumerate(read('buildings_3d_Buildings_Overture.geojson')):
    parts=clipped_polygons([f])
    if not parts: continue
    # Each exported footprint is an independent editable source asset. Preserve
    # multipart islands in metadata; renderer uses the primary footprint.
    main=max(parts,key=lambda p:area(p['ring'])); ring=main['ring']
    x=(min(p[0] for p in ring)+max(p[0] for p in ring))/2;z=(min(p[1] for p in ring)+max(p[1] for p in ring))/2
    key=f'b{index+1:04d}';h=float((f.get('properties') or {}).get('height') or 6)
    b=dict(key=key,name=f'Dakar building {index+1}',center=[rnd(x),rnd(z)],ring=[[rnd(p[0]-x),rnd(p[1]-z)] for p in ring],height=rnd(h),groundHeight=rnd(ground_height(x,z)))
    if main.get('holes'): b['holes']=[[[rnd(p[0]-x),rnd(p[1]-z)] for p in hole] for hole in main['holes']]
    if len(parts)>1:b['additionalParts']=[dict(ring=[[rnd(p[0]-x),rnd(p[1]-z)]for p in part['ring']])for part in parts if part is not main]
    buildings.append(b)
    objects.append(dict(id=f'{PREFIX}-building-{key}',sourceId=f'{PREFIX}:building:{key}',position=[rnd(x),b['groundHeight'],rnd(z)],rotation=[0,0,0],scale=[1,1,1],color=palette[index%len(palette)]))

def clip_segment(a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];lo,hi=0,1
    for p,q in [(-dx,a[0]-west),(dx,east-a[0]),(-dy,a[1]-south),(dy,north-a[1])]:
        if abs(p)<1e-12:
            if q<0:return None
        elif p<0:lo=max(lo,q/p)
        else:hi=min(hi,q/p)
        if lo>hi:return None
    return [[a[0]+lo*dx,a[1]+lo*dy],[a[0]+hi*dx,a[1]+hi*dy]]
roads=[]
for index,f in enumerate(read('roads_Transportation_Overture.geojson')):
    lines=[f['geometry']['coordinates']] if f['geometry']['type']=='LineString' else f['geometry']['coordinates']
    pieces=[]
    for line in lines:
        current=[]
        for a,b in zip(line,line[1:]):
            pair=clip_segment(a,b)
            if not pair:
                if len(current)>1:pieces.append(current)
                current=[];continue
            start,end=world(pair[0]),world(pair[1])
            if current and current[-1]!=start:
                if len(current)>1:pieces.append(current)
                current=[]
            if not current:current=[start]
            if end!=current[-1]:current.append(end)
        if len(current)>1:pieces.append(current)
    props=f.get('properties') or {}
    for part,points in enumerate(pieces):roads.append(dict(id=f'{PREFIX}-road-{index+1:03d}-{part}',points=[dict(x=p[0],z=p[1])for p in points],width=max(2,min(30,float(props.get('width')or 5))),kind='arterial' if props.get('type')=='Major' else 'local'))

# Distribute the original branch's destinations across suitable footprints.
catalog=json.loads(subprocess.check_output(['node','-e',"const load=require('./scripts/load-ts.cjs');process.stdout.write(JSON.stringify(load('lib/isometric-world.ts').NEIGHBORHOODS.flatMap(d=>d.places.map(p=>({...p,district:d.id})))));"],cwd=ROOT,encoding='utf-8'))
available=[b for b in buildings if area(b['ring'])>=65]
for index,p in enumerate(catalog):
    gx=-width*.39+(index%8)*width*.78/7;gz=-depth*.35+(index//8)*depth*.7/4
    b=min(available,key=lambda b:(b['center'][0]-gx)**2+(b['center'][1]-gz)**2)
    available.remove(b);b.update(businessId=p['id'],name=p['name'],seller=p['seller'],activity=p['role'],district=p['district'])

tree_count=0
for index,f in enumerate(read('trees_Trees_TPX.geojson')):
    e,n=f['geometry']['coordinates'][:2]
    if not(west<=e<=east and south<=n<=north):continue
    x,z=world([e,n]);props=f.get('properties')or{};h=max(1,min(20,float(props.get('height')or 7)))
    crown=float(props.get('crown_diameter')or h*.55)
    # Height/crown retained as authored transforms; clamp the highest source
    # canopies to the editor's 20x scale limit without inventing tree locations.
    model='PalmTree_2' if index%9==0 else ['NormalTree_3','NormalTree_5','NormalTree_3'][index%3]
    objects.append(dict(id=f'{PREFIX}-tree-{index+1:04d}',sourceId=f'foliage:{model}',position=[x,rnd(ground_height(x,z)),z],rotation=[0,rnd((index*2.399963)%math.tau),0],scale=[rnd(max(.5,min(20,crown*1.4))),rnd(h),rnd(max(.5,min(20,crown*1.4)))]));tree_count+=1

# Authored infrastructure is explicitly separate from measured source features.
infrastructure=0
for index,road in enumerate(roads):
    if index%3:continue
    for step,(a,b) in enumerate(zip(road['points'],road['points'][1:])):
        dx,dz=b['x']-a['x'],b['z']-a['z'];length=math.hypot(dx,dz)
        if length<22:continue
        x,z=(a['x']+b['x'])/2-dz/length*(road['width']/2+1.5),(a['z']+b['z'])/2+dx/length*(road['width']/2+1.5)
        if not(bounds['minX']+2<x<bounds['maxX']-2 and bounds['minZ']+2<z<bounds['maxZ']-2):continue
        if any(min(p[0] for p in building['ring'])+building['center'][0]-1<x<max(p[0] for p in building['ring'])+building['center'][0]+1 and min(p[1] for p in building['ring'])+building['center'][1]-1<z<max(p[1] for p in building['ring'])+building['center'][1]+1 for building in buildings):continue
        kind='pole' if index%9==0 else 'lamp';infrastructure+=1
        objects.append(dict(id=f'{PREFIX}-{kind}-{index}-{step}',sourceId=f'prop:{kind}',position=[rnd(x),rnd(ground_height(x,z)),rnd(z)],rotation=[0,rnd(math.atan2(dx,dz)),0],scale=[1,1,1]))

water=clipped_polygons([feature for path in sorted(SOURCE.glob('waterways_*.geojson')) for feature in read(path.name)])
green=clipped_polygons(read('green_areas_Base_Overture.geojson'))
source=dict(name=SOURCE.name,crs='EPSG:32628',centerEasting=cx,centerNorthing=cn,coordinateTransform=f'x=easting-centerEasting; z=centerNorthing-northing; y={terrain_format} elevation metres',terrainSource=f'TPX_Ground {terrain_format} regular source grid, bilinear resampled at approximately 25m; source EDM is 30m resolution',attribution='Overture Maps Foundation 2026 (ODbL); Meta and World Resources Institute Global Canopy Height Maps v2 2026 (CC BY 4.0); OpenGeoHub EDTM 2023, Ho, Hengl, Parente (CC BY 4.0)',licenseUrl=f'/maps/{CITY}-LICENSE.txt',businessPlacement='40 original branch identities assigned artistically; geographic data contains no business names')
stats=dict(buildings=len(buildings),roads=len(roads),trees=tree_count,authoredInfrastructure=infrastructure,businesses=len(catalog),waterPolygons=len(water),greenPolygons=len(green),sourceTerrainVertices=len(ground),sourceDefault6mBuildings=sum(b['height']==6 for b in buildings),widthMetres=rnd(width),depthMetres=rnd(depth))
manifest=dict(source=source,bounds=bounds,terrain=terrain,buildings=buildings,water=water,green=green,stats=stats)
scene=dict(version=1,cityId=CITY,environmentVersion=1,areas=[dict(id=f'{PREFIX}-original',name='Topographic Dakar 0E170D' if SECOND else 'Topographic Dakar',kind='topo',**bounds)],roads=roads,objects=objects)
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
write(ROOT/'lib/generated'/MANIFEST,manifest)
write(ROOT/f'public/maps/{CITY}-city.default.json',scene)
if not(ROOT/f'public/maps/{CITY}-city.json').exists():write(ROOT/f'public/maps/{CITY}-city.json',scene)
shutil.copyfile(SOURCE/'LICENSE.txt',OUT/'SOURCE-LICENSE.txt')
shutil.copyfile(SOURCE/'LICENSE.txt',ROOT/f'public/maps/{CITY}-LICENSE.txt')
write(OUT/'import-metadata.json',dict(source=source,stats=stats,files={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in SOURCE.iterdir() if f.is_file()},notes=[f'Building heights are source estimates; {stats["sourceDefault6mBuildings"]} included buildings use the 6m default.','Source vegetation locations are preserved within frame; source height is clamped to 20m by the editor scale schema.','Building footprints, roads and landscape are clipped to the export frame. Buildings preserve courtyard holes.','Linear water features without channel widths are omitted rather than assigned invented widths.','No finished interiors or photographic materials were present in the source export.','The source model and GeoJSON files remain unmodified. Running the importer preserves the editable city file.']))
print(json.dumps(dict(stats=stats,objects=len(objects),terrainRange=[min(terrain['values']),max(terrain['values'])]),indent=2))
