"""Read purchased source without running its embedded scripts or altering it."""
import bpy,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'.local-data/vertex-pack');os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath='C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable female basemesh v2.1.blend',use_scripts=False)
report={'version':bpy.app.version_string,'objects':[],'texts':list(bpy.data.texts.keys()),'images':[]}
for o in bpy.data.objects:
 if o.type not in {'MESH','ARMATURE'}:continue
 d={'name':o.name,'type':o.type,'hidden':o.hide_get(),'renderHidden':o.hide_render,'dimensions':list(o.dimensions),'parent':o.parent.name if o.parent else None,'properties':{k:str(o[k])[:200] for k in o.keys()}}
 if o.type=='MESH':
  d.update(vertices=len(o.data.vertices),polygons=len(o.data.polygons),materials=[m.name if m else None for m in o.data.materials],keys=[k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else [],modifiers=[{'name':m.name,'type':m.type,'object':getattr(getattr(m,'object',None),'name',None),'visible':m.show_viewport,'render':m.show_render} for m in o.modifiers])
 else:d.update(bones=len(o.data.bones),controls=[{'name':b.name,'properties':{k:str(b[k])[:120] for k in b.keys()}} for b in o.pose.bones if len(b.keys())])
 report['objects'].append(d)
for i in bpy.data.images:report['images'].append({'name':i.name,'size':list(i.size),'packed':bool(i.packed_file)})
with open(os.path.join(OUT,'inspection.json'),'w') as f:json.dump(report,f,indent=2)
print('RESULT',json.dumps({'version':report['version'],'objects':[(o['name'],o.get('vertices',o.get('bones'))) for o in report['objects'] if not o['name'].startswith('WGT')],'texts':report['texts']}))
