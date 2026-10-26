import bpy,json
from mathutils import Vector
result={'version':bpy.app.version_string,'objects':[],'bones':[]}
for ob in bpy.data.objects:
    if ob.type=='MESH':
        pts=[ob.matrix_world@v.co for v in ob.data.vertices]
        if not pts:continue
        lo=[min(p[i] for p in pts) for i in range(3)];hi=[max(p[i] for p in pts) for i in range(3)]
        result['objects'].append({'name':ob.name,'vertices':len(pts),'lo':lo,'hi':hi})
        if ob.name=='Player_Part_01':
            result['footSlices']=[{'z':z,'lo':[min(p[i] for p in pts if z<=p.z<z+.025) for i in range(2)],'hi':[max(p[i] for p in pts if z<=p.z<z+.025) for i in range(2)],'n':sum(z<=p.z<z+.025 for p in pts)} for z in [0,.025,.05,.075,.1,.125,.15,.175,.2,.225] if any(z<=p.z<z+.025 for p in pts)]
    if ob.type=='ARMATURE':
        for b in ob.data.bones:
            if 'Foot' in b.name or 'Toe' in b.name:result['bones'].append({'name':b.name,'head':list(ob.matrix_world@b.head_local),'tail':list(ob.matrix_world@b.tail_local)})
print('RESULT',json.dumps(result))
