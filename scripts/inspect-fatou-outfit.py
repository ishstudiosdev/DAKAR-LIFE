import bpy,os
p=os.path.abspath('art/characters/fatou-outfit-working.blend')
with bpy.data.libraries.load(p,link=False) as (src,dst):dst.objects=[n for n in src.objects if n.startswith('Fatou_')]
for o in dst.objects:
 if not o:continue
 bpy.context.scene.collection.objects.link(o);pts=[o.matrix_world@v.co for v in o.data.vertices];print(o.name,len(pts),[(round(min(v[i] for v in pts),3),round(max(v[i] for v in pts),3)) for i in range(3)])
