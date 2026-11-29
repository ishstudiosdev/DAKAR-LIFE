import bpy,json
ob=bpy.data.objects['Player_Part_01'];pts=[ob.matrix_world@v.co for v in ob.data.vertices]
sections=[]
for zi in range(134,158):
    z=zi/100;part=[p for p in pts if z<=p.z<z+.01 and abs(p.x)<.025]
    if part:sections.append({'z':z,'front':min(p.y for p in part),'back':max(p.y for p in part),'n':len(part)})
print('RESULT',json.dumps({'version':bpy.app.version_string,'centerFaceSections':sections}))
