import bpy,json,os
bpy.ops.wm.open_mainfile(filepath='C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable female basemesh v2.1.blend',use_scripts=False)
obj=bpy.data.objects['MESH - Female Basemesh'];rig=obj.parent
used={obj.vertex_groups[g.group].name for v in obj.data.vertices for g in v.groups if g.weight>.00001}
data=[{'name':b.name,'parent':b.parent.name if b.parent else None,'head':list(b.head_local),'tail':list(b.tail_local),'used':b.name in used,'deform':b.use_deform} for b in rig.data.bones]
out=os.path.join(os.path.dirname(os.path.dirname(__file__)),'.local-data/vertex-pack/bones.json');open(out,'w').write(json.dumps(data,indent=2))
print('RESULT',json.dumps([b for b in data if b['used'] and any(x in b['name'] for x in ['spine','thigh','shin','upper_arm','forearm','hand','foot','toe'])]))
