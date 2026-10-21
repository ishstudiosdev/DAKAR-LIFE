"""Original Dakar Life vehicle studies; Blender --background --python this_file.

Assets are authored in metres, with Blender -Y forward / Z up. glTF export
converts them to +Z forward / Y up. Editable individual parts remain in .blend;
GLB render parts are merged by material to keep the city draw-call budget small.
"""
import bpy
import math
import json
import sys
import random
import struct
import traceback
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/models/city-study/vehicles"
ART = ROOT / "artifacts/city-study/vehicles"
PRE = ROOT / "output/city-study"
for folder in (OUT, ART, PRE):
    folder.mkdir(parents=True, exist_ok=True)
LOG = PRE / "vehicle-build.log"
LOG.write_text("Starting vehicle authoring\n")


def log(value):
    print(value, flush=True)
    with LOG.open("a") as f:
        f.write(str(value) + "\n")


def reset():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for mesh in list(bpy.data.meshes):
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)


def mat(name, color, rough=.4, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    s.inputs["Base Color"].default_value = (*color, 1)
    s.inputs["Roughness"].default_value = rough
    s.inputs["Metallic"].default_value = metal
    return m


M = {
    "taxi": mat("Taxi · warm Dakar yellow", (.76, .40, .035), .37, .12),
    "teal": mat("Sea glass teal paint", (.12, .37, .32), .3, .12),
    "cream": mat("Warm ivory painted trim", (.89, .84, .68), .38),
    "black": mat("Graphite painted panels", (.035, .042, .045), .34, .12),
    "rubber": mat("Soft charcoal tire rubber", (.025, .031, .033), .78),
    "chrome": mat("Satin nickel hardware", (.50, .56, .55), .28, .72),
    "glass": mat("Cool opaque reflective glass", (.10, .20, .24), .17, .38),
    "glasslight": mat("Sky on window glass", (.24, .39, .43), .23, .28),
    "lamp": mat("Warm headlight lens", (.96, .88, .59), .24, .13),
    "red": mat("Vermilion paint and tail lamps", (.74, .10, .045), .32, .05),
    "blue": mat("Car rapide Atlantic blue", (.018, .145, .36), .38, .1),
    "yellow": mat("Car rapide marigold", (.94, .48, .035), .38),
    "green": mat("Painted Senegal green", (.035, .24, .12), .43),
    "white": mat("Lettering ivory", (.98, .95, .81), .45),
    "seam": mat("Panel gap", (.13, .13, .095), .6),
}


def paint_surface_maps():
    """Original micro-surface maps, shared across painted vehicle materials."""
    size=128; rng=random.Random(2287)
    heights=[[rng.random()*.15+.12*math.sin(x*.23)*math.cos(y*.21) for x in range(size)] for y in range(size)]
    normals=[];roughness=[]
    for y in range(size):
        for x in range(size):
            dx=(heights[y][(x+1)%size]-heights[y][(x-1)%size])*.35
            dy=(heights[(y+1)%size][x]-heights[(y-1)%size][x])*.35
            normals.extend((.5-dx,.5-dy,1,1))
            r=.37+heights[y][x]*.10;roughness.extend((r,r,r,1))
    normal=bpy.data.images.new('Original subtle painted metal grain',width=size,height=size)
    normal.colorspace_settings.name='Non-Color';normal.pixels=normals
    normal.filepath_raw=str(ART/'vehicle-paint-normal.png');normal.file_format='PNG';normal.save()
    rough=bpy.data.images.new('Original subtle paint roughness',width=size,height=size)
    rough.colorspace_settings.name='Non-Color';rough.pixels=roughness
    rough.filepath_raw=str(ART/'vehicle-paint-roughness.png');rough.file_format='PNG';rough.save()
    for key in ('taxi','teal','blue','yellow','red','green'):
        m=M[key];nodes=m.node_tree.nodes;links=m.node_tree.links
        shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        tex=nodes.new('ShaderNodeTexImage');tex.image=normal
        normalnode=nodes.new('ShaderNodeNormalMap');normalnode.inputs['Strength'].default_value=.22
        links.new(tex.outputs['Color'],normalnode.inputs['Color']);links.new(normalnode.outputs['Normal'],shader.inputs['Normal'])
        rt=nodes.new('ShaderNodeTexImage');rt.image=rough;links.new(rt.outputs['Color'],shader.inputs['Roughness'])


paint_surface_maps()


def xyz(x, f, h):
    return (x, -f, h)


def finish(obj, name, material, bevel=0, smooth=False):
    obj.name = name
    if material:
        obj.data.materials.append(material)
    if bevel:
        mod = obj.modifiers.new("Soft manufactured edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
        # Weighted normals preserve large clean painted panels.
        mod = obj.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def cube(name, location, scale, material, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(*location))
    obj = bpy.context.object
    obj.dimensions = (scale[0], scale[1], scale[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, material, bevel, True)


def mesh(name, verts, faces, material, bevel=0, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([xyz(*v) for v in verts], [], faces)
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, material, bevel, smooth)


def polygon(name, points, material, bevel=0):
    obj = mesh(name, points, [tuple(range(len(points)))], material)
    # Solidify allows beveled pane edges while avoiding z-fighting.
    if bevel:
        mod = obj.modifiers.new("Pane edge", "SOLIDIFY")
        mod.thickness = .008
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod = obj.modifiers.new("Pane rounding", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def tube(name, points, radius, material):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 1
    curve.bevel_depth = radius
    curve.resolution_u = 1
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (*xyz(*co), 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    return bpy.context.object


def cylinder(name, x, f, h, radius, depth, material, axis="X", vertices=28):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius,
                                      depth=depth, location=xyz(x, f, h))
    obj = bpy.context.object
    if axis == "X":
        obj.rotation_euler[1] = math.pi / 2
    elif axis == "F":
        obj.rotation_euler[0] = math.pi / 2
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return finish(obj, name, material, .012, True)


def loft(name, sections, material, bevel=.04):
    """Cross section x/z rings: forward coordinate, half width, bottom, shoulder, top."""
    verts, faces = [], []
    for f, w, bottom, shoulder, top in sections:
        ring = [(-w*.82, bottom), (w*.82, bottom), (w, bottom+.09),
                (w, shoulder), (w*.93, top-.025), (w*.73, top),
                (-w*.73, top), (-w*.93, top-.025), (-w, shoulder), (-w, bottom+.09)]
        verts.extend((x, f, h) for x, h in ring)
    n = 10
    for j in range(len(sections)-1):
        for i in range(n):
            faces.append((j*n+i, j*n+(i+1)%n, (j+1)*n+(i+1)%n, (j+1)*n+i))
    faces.extend([tuple(reversed(range(n))), tuple((len(sections)-1)*n+i for i in range(n))])
    return mesh(name, verts, faces, material, bevel, True)


def cabin(name, sections, material):
    # f, base-height, roof-height, base half-width, roof half-width
    verts, faces = [], []
    for f, b, t, wb, wt in sections:
        verts.extend([(-wb, f, b), (wb, f, b), (wt, f, t), (-wt, f, t)])
    for j in range(len(sections)-1):
        for i in range(4):
            faces.append((j*4+i, j*4+(i+1)%4, (j+1)*4+(i+1)%4, (j+1)*4+i))
    faces.extend([(3, 2, 1, 0), tuple((len(sections)-1)*4+i for i in range(4))])
    return mesh(name, verts, faces, material, .04, True)


def arch_cut(body, f, radius, h):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=3.2,
                                      location=xyz(0, f, h), rotation=(0, math.pi/2, 0))
    cut = bpy.context.object
    bpy.context.view_layer.objects.active = body
    mod = body.modifiers.new("Real wheel well cutout", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cut
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cut, do_unlink=True)


def wheel(prefix, x, f, radius=.33, width=.20):
    h = radius
    # Lathed profile gives a rounded sidewall, broad tread, and recessed bead.
    profile = [(-width/2, radius*.58), (-width/2-.01, radius*.78),
               (-width*.42, radius*.95), (-width*.26, radius),
               (width*.26, radius), (width*.42, radius*.95),
               (width/2+.01, radius*.78), (width/2, radius*.58)]
    verts, faces = [], []
    for axial, r in profile:
        for j in range(36):
            a = j*math.tau/36
            verts.append((x+axial, f+math.cos(a)*r, h+math.sin(a)*r))
    for i in range(len(profile)-1):
        for j in range(36):
            faces.append((i*36+j, i*36+(j+1)%36,
                          (i+1)*36+(j+1)%36, (i+1)*36+j))
    mesh(prefix+" rounded tire", verts, faces, M["rubber"], smooth=True)
    side = 1 if x > 0 else -1
    outer = x+side*(width/2+.012)
    cylinder(prefix+" alloy rim", outer, f, h, radius*.63, .025, M["chrome"])
    cylinder(prefix+" recessed rim", outer+side*.015, f, h, radius*.49, .028, M["black"])
    cylinder(prefix+" hub", outer+side*.035, f, h, radius*.20, .035, M["chrome"])
    for i in range(5):
        a = math.tau*i/5
        tube(prefix+" radial alloy spoke",
             [(outer+side*.036, f+math.cos(a)*radius*.16, h+math.sin(a)*radius*.16),
              (outer+side*.030, f+math.cos(a)*radius*.55, h+math.sin(a)*radius*.55)],
             .025, M["chrome"])
    # Sparse tread joins remain readable close up without excessive polygons.
    for i in range(18):
        a = math.tau*i/18
        tube(prefix+" tire shoulder tread", [
            (x-width*.30, f+math.cos(a)*radius*1.001, h+math.sin(a)*radius*1.001),
            (x+width*.30, f+math.cos(a+.025)*radius*1.001, h+math.sin(a+.025)*radius*1.001)
        ], .004, M["black"])


def text(name, content, loc, size, material, face="front"):
    c = bpy.data.curves.new(name, "FONT")
    c.body = content
    c.align_x = "CENTER"
    c.align_y = "CENTER"
    c.size = size
    c.extrude = .0007
    c.resolution_u = 3
    o = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(o)
    o.location = xyz(*loc)
    # Text local normal +Z: orient to front(-Y) or sides(+/-X).
    if face == "front":
        o.rotation_euler = (math.pi/2, 0, 0)
    elif face == "back":
        o.rotation_euler = (math.pi/2, 0, math.pi)
    elif face == "right":
        o.rotation_euler = (math.pi/2, 0, math.pi/2)
    else:
        o.rotation_euler = (math.pi/2, 0, -math.pi/2)
    o.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return bpy.context.object


def sedan(taxi=True):
    reset()
    paint = M["taxi"] if taxi else M["teal"]
    body = loft("Authored curved sedan shell", [
        (-2.16,.72,.42,.72,.88), (-1.93,.86,.40,.83,.98),
        (-1.42,.90,.40,.86,1.03), (-.5,.92,.40,.88,1.04),
        (.7,.91,.40,.87,1.04), (1.35,.89,.40,.84,1.00),
        (1.92,.84,.43,.77,.91), (2.18,.73,.47,.69,.82)
    ], paint, .035)
    for f in (-1.38,1.38):
        arch_cut(body, f, .373, .34)
    cabin("Four door sedan greenhouse", [
        (-1.24,.97,1.01,.80,.77), (-.76,1.00,1.52,.83,.68),
        (.53,1.00,1.54,.83,.68), (1.20,.98,1.02,.80,.77)
    ], paint)
    # Trunk and bonnet have subtle body-panel margins.
    tube("Bonnet panel seam", [(-.72,1.24,1.004),(-.75,1.72,.95),(-.63,2.03,.88),
                               (.63,2.03,.88),(.75,1.72,.95),(.72,1.24,1.004)], .006, M["seam"])
    tube("Trunk seam", [(-.75,-1.28,1.02),(-.76,-1.91,.985),(.76,-1.91,.985),
                        (.75,-1.28,1.02)], .005, M["seam"])
    # Wide, properly sloping front and rear windscreens.
    polygon("Front windshield", [(-.647,.60,1.492),(.647,.60,1.492),
                                 (.743,1.13,1.068),(-.743,1.13,1.068)], M["glass"], .012)
    polygon("Rear windshield", [(-.65,-.84,1.46),(.65,-.84,1.46),
                                (.745,-1.23,1.05),(-.745,-1.23,1.05)], M["glass"], .01)
    for s in (-1,1):
        # Window x positions follow the inclined cabin side, leaving roof and B pillar paint.
        polygon("Rear side window", [(s*.813,-1.13,1.065),(s*.716,-.73,1.465),
                                     (s*.716,-.18,1.475),(s*.831,-.18,1.065)], M["glass"], .012)
        polygon("Front side window", [(s*.831,-.10,1.065),(s*.716,-.10,1.475),
                                      (s*.716,.50,1.49),(s*.813,1.09,1.065)], M["glass"], .012)
        # Fine bright reflected strip makes the glass legible in the city light.
        tube("Side window lower trim", [(s*.815,-1.12,1.045),(s*.83,-.15,1.045),
                                       (s*.815,1.10,1.045)], .012, M["chrome"])
        for f in (-1.08,-.14,1.08):
            tube("Door panel seam", [(s*.893,f,.93),(s*.921,f,.78),
                                     (s*.918,f,.54)], .005, M["seam"])
        tube("Door lower seam", [(s*.919,-1.03,.54),(s*.927,.00,.53),(s*.912,1.04,.54)], .005,M["seam"])
        for f in (-.42,.73):
            cube("Recessed door handle", (s*.93,f,.928), (.028,.20,.035), M["chrome"], .013)
        tube("Satin door protector", [(s*.921,-1.04,.68),(s*.935,0,.68),(s*.916,1.05,.68)], .017,M["black"])
        cube("Wing mirror arm", (s*.91,.94,1.07), (.20,.055,.045), M["black"],.015)
        cube("Painted wing mirror housing", (s*1.02,.94,1.10), (.18,.22,.11),paint,.045)
        cube("Wing mirror glass", (s*1.026,.84,1.10),(.145,.012,.076),M["glasslight"],.015)
        # Wheel arches use slender raised fender lips.
        for f in (-1.38,1.38):
            points=[(s*.902, f+math.cos(a)*.379,.34+math.sin(a)*.379)
                    for a in [math.pi*j/18 for j in range(19)]]
            tube("Raised wheel arch lip",points,.014,paint)
            wheel("Rear wheel" if f<0 else "Front wheel",s*.86,f)
        cube("Amber front side indicator",(s*.874,1.77,.77),(.022,.13,.055),M["taxi"],.012)
    cube("Front dark bumper",(0,2.13,.54),(1.54,.15,.15),M["black"],.065)
    cube("Rear dark bumper",(0,-2.15,.52),(1.55,.14,.14),M["black"],.06)
    cube("Front radiator grille",(0,2.184,.715),(.67,.035,.21),M["black"],.035)
    for h in (.65,.71,.77):
        cube("Radiator horizontal nickel slat",(0,2.207,h),(.61,.013,.015),M["chrome"],.004)
    for s in (-1,1):
        cube("Front lamp satin surround",(s*.57,2.115,.735),(.38,.10,.19),M["chrome"],.055)
        cube("Front ivory headlamp lens",(s*.57,2.171,.74),(.325,.022,.135),M["lamp"],.038)
        cube("Rear vermilion tail light",(s*.60,-2.19,.765),(.33,.045,.145),M["red"],.035)
    cube("Front registration plate",(0,2.22,.525),(.38,.012,.085),M["white"],.008)
    text("Dakar registration","DK 2287",(0,2.231,.526),.048,M["black"])
    cube("Rear registration plate",(0,-2.23,.53),(.38,.012,.085),M["white"],.008)
    text("Rear registration","DK 2287",(0,-2.24,.53),.048,M["black"],"back")
    # Wipers lie on the windshield instead of hovering over the bonnet.
    tube("Wiper left",[(-.55,1.115,1.09),(-.15,.93,1.235)],.009,M["black"])
    tube("Wiper right",[(.03,1.115,1.09),(.43,.93,1.235)],.009,M["black"])
    if taxi:
        cube("Taxi sign base",(0,.05,1.555),(.47,.22,.035),M["black"],.015)
        cube("Taxi roof sign",(0,.05,1.65),(.43,.18,.17),M["cream"],.045)
        text("Taxi roof lettering","TAXI",(0,.147,1.65),.115,M["black"])
        text("Taxi rear roof lettering","TAXI",(0,-.047,1.65),.115,M["black"],"back")
        for s in (-1,1):
            cube("Taxi door identity panel",(s*.928,.37,.81),(.012,.49,.17),M["black"],.018)
            text("Taxi door lettering","DAKAR",(s*.939,.37,.81),.09,M["cream"],"right" if s>0 else "left")
    return "dakar-taxi" if taxi else "teranga-sedan"


def minibus():
    reset()
    lower = loft("Car rapide lower pressed body", [
        (-2.65,.91,.46,.98,1.24),(-2.40,1.00,.43,1.02,1.24),
        (-1.5,1.02,.43,1.04,1.25),(1.5,1.02,.43,1.03,1.25),
        (2.30,.97,.49,.99,1.23),(2.64,.85,.53,.91,1.17)
    ],M["blue"],.035)
    for f in (-1.65,1.65):
        arch_cut(lower,f,.425,.37)
    cabin("Car rapide rounded passenger cabin",[
        (-2.56,1.18,2.16,.92,.87),(-2.30,1.18,2.38,1.005,.91),
        (1.80,1.18,2.38,1.005,.91),(2.42,1.18,2.06,.94,.85),
        (2.59,1.18,1.44,.85,.82)
    ],M["yellow"])
    # Roof is lightly domed and warm cream, a deliberate large quiet material zone.
    loft("Cream raised roof cap",[
        (-2.36,.87,2.27,2.34,2.40),(-2.18,.94,2.31,2.40,2.47),
        (1.55,.94,2.31,2.40,2.47),(1.93,.83,2.27,2.33,2.38)
    ],M["cream"],.04)
    for side in (-1,1):
        # The cab nose has two slopes; panes follow both rather than cutting
        # through the convex metal shell as a single flat quadrilateral would.
        verts=[]
        for f,h,width in ((2.590,1.53,.78),(2.445,2.055,.80),(2.105,2.235,.77)):
            verts.extend([(side*.025,f,h),(side*width,f,h)])
        mesh("Sloping split windscreen "+str(side),verts,
             [(0,1,3,2),(2,3,5,4)],M["glass"])
    tube("Front windshield center pillar",
         [(0,2.606,1.50),(0,2.46,2.06),(0,2.12,2.25)],.019,M["red"])
    # Front bus header signage is a separate flat fascia above the windshield.
    cube("Route header panel",(0,1.958,2.30),(1.38,.055,.16),M["blue"],.025)
    text("Front route header","DAKAR - MEDINA",(0,1.991,2.30),.09,M["white"])
    for s in (-1,1):
        # Repeated split panes, with ample yellow pillars and red shoulder stripe.
        for i,f in enumerate((-1.90,-.94,.02,.98)):
            polygon("Passenger window %s %s"%(s,i),[
                (s*.998,f-.36,1.45),(s*.998,f+.36,1.45),
                (s*.941,f+.36,2.18),(s*.941,f-.36,2.18)
            ],M["glass"],.018)
            tube("Window lower silver sill",[(s*1.012,f-.35,1.445),(s*1.012,f+.35,1.445)],.012,M["cream"])
            tube("Window sliding split",[(s*1.013,f,1.46),(s*.957,f,2.17)],.013,M["cream"])
            # Top reflection strip follows the glass surface.
            polygon("Window quiet sky reflection",[
                (s*.947,f-.32,2.11),(s*.947,f+.32,2.11),
                (s*.952,f+.32,2.05),(s*.952,f-.32,2.05)
            ],M["glasslight"])
            tube('Cream handpainted window outline',[(s*1.012,f-.37,1.45),(s*.953,f-.37,2.19),(s*.953,f+.37,2.19),(s*1.012,f+.37,1.45)],.009,M['cream'])
        for f in (-1.42,-.46,.50):
            for j,h in enumerate((1.52,1.68,1.84,2.00,2.16)):
                x=1.005-.095*((h-1.18)/1.20)+.018
                polygon('Window pillar painted lozenge',[(s*x,f-.038,h),(s*x,f,h+.047),(s*x,f+.038,h),(s*x,f,h-.047)],M[('red','green','blue')[j%3]])
        polygon("Driver side quarter window",[
            (s*.994,1.46,1.47),(s*.98,2.23,1.49),
            (s*.94,1.87,2.16),(s*.94,1.46,2.18)
        ],M["glass"],.016)
        cube("Red waist stripe",(s*1.025,-.2,1.285),(.017,4.58,.085),M["red"],.01)
        cube("Ivory waist piping",(s*1.033,-.2,1.34),(.014,4.58,.018),M["cream"],.005)
        cube("Lower ivory sill",(s*1.02,0,.54),(.04,2.34,.065),M["cream"],.014)
        # Two side identity plaques and carefully spaced handpainted geometry.
        cube("Cream transport lettering band",(s*1.027,-.20,1.12),(.014,2.28,.19),M["cream"],.01)
        text("Car rapide side title","TRANSPORT EN COMMUN",(s*1.042,-.20,1.12),.115,M["black"],"right" if s>0 else "left")
        # Original geometric handpainted panels draw on the supplied car rapide
        # reference without copying its lettering, portraits, or religious emblems.
        polygon('Hero painted ivory diamond',[(s*1.041,-.87,.80),(s*1.041,0,1.045),(s*1.041,.87,.80),(s*1.041,0,.555)],M['cream'])
        polygon('Hero painted blue diamond',[(s*1.045,-.76,.80),(s*1.045,0,1.006),(s*1.045,.76,.80),(s*1.045,0,.594)],M['blue'])
        for tri,color in [([(-.64,.80),(0,.975),(0,.80)],'yellow'), ([(0,.975),(.64,.80),(0,.80)],'green'), ([(.64,.80),(0,.625),(0,.80)],'cream'), ([(0,.625),(-.64,.80),(0,.80)],'red')]:
            polygon('Four color diamond inlay '+color,[(s*1.048,f,h) for f,h in tri],M[color])
        for f in (-1.05,1.05):
            # Floral rosettes on both sides of the central diamond.
            for j in range(8):
                a=math.tau*j/8
                centerf=f+math.cos(a)*.075;centerh=.86+math.sin(a)*.075
                polygon('Painted eight petal rosette',[(s*1.043,centerf-.025,centerh),(s*1.043,centerf,centerh+.032),(s*1.043,centerf+.025,centerh),(s*1.043,centerf,centerh-.032)],M['red' if j%2 else 'yellow'])
            polygon('Rosette blue heart',[(s*1.046,f-.035,.86),(s*1.046,f,.899),(s*1.046,f+.035,.86),(s*1.046,f,.821)],M['cream'])
        for j in range(15):
            f=-1.12+j*.16
            polygon('Lower painted chevron',[(s*1.037,f-.055,.57),(s*1.037,f+.025,.57),(s*1.037,f+.065,.62),(s*1.037,f-.015,.62)],M[('red','green','yellow')[j%3]])
        # Soft wide fender lips above the real wheel recesses.
        for f in (-1.65,1.65):
            tube("Ivory wheel arch band",[(s*1.02,f+math.cos(a)*.433,.37+math.sin(a)*.433)
                 for a in [math.pi*j/22 for j in range(23)]],.027,M["cream"])
            wheel("Minibus wheel",s*.97,f,.37,.235)
        # Long stalk mirrors and sculpted door hardware.
        tube("Mirror stalk",[(s*.98,1.79,1.48),(s*1.19,2.03,1.62),(s*1.20,2.03,1.86)],.022,M["chrome"])
        cube("Bus mirror housing",(s*1.2,2.03,1.87),(.10,.15,.27),M["black"],.045)
        cube("Bus mirror face",(s*1.201,1.95,1.87),(.075,.012,.225),M["glasslight"],.025)
        tube("Driver door seam",[(s*1.015,1.38,.62),(s*1.024,1.38,1.35),
                                (s*.94,1.38,2.22)],.006,M["seam"])
        cube("Bus door handle",(s*1.025,1.52,1.35),(.045,.21,.04),M["chrome"],.013)
    # Front radiator and twin round lamps create the recognizable vintage silhouette.
    cube("Blue nose face",(0,2.565,1.26),(1.65,.13,.29),M["blue"],.05)
    text('Front car rapide painted name','CAR RAPIDE',(0,2.637,1.285),.125,M['cream'])
    cube("Wide black radiator grille",(0,2.635,.94),(.90,.055,.27),M["black"],.045)
    for h in (.84,.91,.98,1.05):
        cube("Radiator painted horizontal slat",(0,2.671,h),(.82,.023,.018),M["chrome"],.006)
    for s in (-1,1):
        cylinder("Round lamp chrome ring",s*.65,2.60,1.00,.158,.055,M["chrome"],"F")
        cylinder("Round warm headlamp",s*.65,2.638,1.00,.129,.035,M["lamp"],"F")
        cube("Small front amber signal",(s*.70,2.61,1.29),(.14,.035,.055),M["taxi"],.018)
    cube("Raised front cream bumper",(0,2.69,.64),(1.90,.16,.16),M["cream"],.055)
    for s in (-1,1):
        cube("Bumper rubber overrider",(s*.62,2.765,.66),(.10,.04,.24),M["black"],.024)
    cube("Dakar bus plate",(0,2.779,.65),(.41,.015,.10),M["white"],.01)
    text("Bus registration","DK 1966",(0,2.791,.653),.06,M["black"])
    tube("Bus left wiper",[(-.66,2.60,1.56),(-.26,2.48,1.99)],.012,M["black"])
    tube("Bus right wiper",[(.17,2.60,1.56),(.57,2.48,1.99)],.012,M["black"])
    # Rear doors, window, light clusters and step.
    cube("Rear blue door",(0,-2.60,1.14),(1.50,.06,1.24),M["blue"],.04)
    cube("Rear passenger window",(0,-2.644,1.85),(1.45,.025,.56),M["glass"],.055)
    tube("Rear central door join",[(0,-2.654,.57),(0,-2.654,2.12)],.014,M["red"])
    text("Rear destination","DAKAR",(0,-2.68,1.31),.20,M["white"],"back")
    text("Rear welcome","TERANGA",(0,-2.68,1.04),.13,M["white"],"back")
    cube("Rear boarding step",(0,-2.70,.36),(1.0,.38,.075),M["chrome"],.025)
    for s in (-1,1):
        cube("Rear tail lamp",(s*.80,-2.67,.88),(.12,.055,.22),M["red"],.025)
        tube("Rear entry grip",[(s*.61,-2.70,.85),(s*.61,-2.70,1.40)],.025,M["cream"])
    # Thin roof rack is a functional silhouette detail.
    for s in (-1,1):
        tube("Roof rack side railing",[(s*.82,-2.00,2.65),(s*.82,1.65,2.65)],.025,M["chrome"])
        tube("Roof rack lower rail",[(s*.82,-2.00,2.49),(s*.82,1.65,2.49)],.023,M["chrome"])
        for f in (-2,-.9,.25,1.65):
            tube("Roof rack upright",[(s*.82,f,2.45),(s*.82,f,2.65)],.02,M["chrome"])
    for f in (-2,-1.45,-.90,-.35,.2,.75,1.2,1.65):
        tube("Roof rack crossbar",[(-.82,f,2.49),(.82,f,2.49)],.019,M["chrome"])
    for f in (-2,1.65):
        tube("Roof rack end railing",[(-.82,f,2.65),(.82,f,2.65)],.025,M["chrome"])
    return "dakar-car-rapide"


def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()


def export_asset(name):
    model_parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    # Boolean cutters can leave an empty material slot in the target shell.
    for obj in model_parts:
        material = next((m for m in obj.data.materials if m is not None), M["black"])
        obj.data.materials.clear()
        obj.data.materials.append(material)
        for face in obj.data.polygons:
            face.material_index = 0
        # World-scaled box UVs keep the shared 128px paint grain physically tiny.
        uv=obj.data.uv_layers.active or obj.data.uv_layers.new(name='Paint surface UV')
        for face in obj.data.polygons:
            normal=obj.matrix_world.to_3x3()@face.normal
            axis=max(range(3),key=lambda i:abs(normal[i]))
            axes=(1,2) if axis==0 else (0,2) if axis==1 else (0,1)
            for loop in face.loop_indices:
                co=obj.matrix_world@obj.data.vertices[obj.data.loops[loop].vertex_index].co
                uv.data[loop].uv=(co[axes[0]]*2.5,co[axes[1]]*2.5)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    bounds = [o.matrix_world @ Vector(c) for o in model_parts for c in o.bound_box]
    mins = [min(c[i] for c in bounds) for i in range(3)]
    maxs = [max(c[i] for c in bounds) for i in range(3)]
    tris = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in model_parts)
    metrics = {
        "name":name,"authorship":"Original custom modeled Dakar Life study",
        "units":"metres","gltfUp":"+Y","gltfForward":"+Z","ground":0,
        "bounds":{"min":[mins[0],mins[2],-maxs[1]],"max":[maxs[0],maxs[2],-mins[1]]},
        "dimensions":{"width":maxs[0]-mins[0],"height":maxs[2]-mins[2],"length":maxs[1]-mins[1]},
        "triangles":tris,"editableMeshes":len(model_parts),
        "materials":len({m.name for o in model_parts for m in o.data.materials}),
        "textureCount":2,"animationClips":0,
        "collisionProxyRecommendation":"Box matching body width/length; ground origin; wheels are visual only",
    }
    # Source file preserves named functional parts, material slots, wheels and panes.
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/(name+".blend")))
    # Merge by material; name identifies both role and originating vehicle.
    by_material={}
    for o in model_parts:
        key=o.data.materials[0].name if o.data.materials else "unassigned"
        by_material.setdefault(key,[]).append(o)
    for material_name,objects in by_material.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        bpy.context.object.name=name+" | "+material_name
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+".glb")),export_format="GLB",
                              use_selection=True,export_yup=True,export_animations=False,
                              export_cameras=False,export_lights=False,export_extras=True)
    metrics["exportMeshes"]=len([o for o in bpy.context.scene.objects if o.type=="MESH"])
    metrics["glbBytes"]=(OUT/(name+".glb")).stat().st_size
    data=(OUT/(name+'.glb')).read_bytes()
    document=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    metrics['textureCount']=len(document.get('textures',[]))
    metrics['imageCount']=len(document.get('images',[]))
    (ART/(name+".json")).write_text(json.dumps(metrics,indent=2))
    log(metrics)
    return metrics


def setup_render():
    scene=bpy.context.scene
    try:scene.render.engine="CYCLES"
    except TypeError:pass
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1100
    scene.render.resolution_y=760
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.world.color=(.35,.35,.35)
    scene.world.use_nodes=True
    bg=next(n for n in scene.world.node_tree.nodes if n.type=="BACKGROUND")
    bg.inputs["Color"].default_value=(.68,.75,.76,1)
    bg.inputs["Strength"].default_value=.55
    try:scene.view_settings.view_transform="AgX"
    except TypeError:pass
    floor=mat("Studio sand",(.64,.59,.49),.88)
    cube("Preview studio ground",(0,0,-.07),(200,200,.1),floor,.01)
    for name,loc,energy,size,color in [
        ("Large warm key",(-3,-4,8),1400,5.5,(1,.87,.68)),
        ("Cool fill",(5,1,5),850,5,(.68,.83,1)),
        ("Soft edge",(-4,5,6),1000,4,(1,.92,.77))
    ]:
        bpy.ops.object.light_add(type="AREA",location=loc)
        l=bpy.context.object;l.name=name;l.data.energy=energy;l.data.shape="DISK";l.data.size=size;l.data.color=color;aim(l,(0,0,1))
    bpy.ops.object.camera_add(location=(7,-8,5))
    camera=bpy.context.object
    camera.data.type="ORTHO"
    camera.data.ortho_scale=7.2
    scene.camera=camera
    return camera


def render_views(name):
    cam=setup_render()
    views=[
        ("front",(7,-8,4.6)),
        ("rear",(-7,8,4.6)),
        ("side",(8,0,3.2)),
    ]
    for suffix,loc in views:
        cam.location=loc
        aim(cam,(0,0,1.25 if "rapide" in name else .75))
        bpy.context.scene.render.filepath=str(PRE/("vehicle-"+name+"-"+suffix+".png"))
        bpy.ops.render.render(write_still=True)
        log("Rendered "+name+" "+suffix)


try:
    all_metrics=[]
    requested=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    builders={"taxi":lambda:sedan(True),"bus":minibus,"sedan":lambda:sedan(False)}
    for key,builder in builders.items():
        if requested and key not in requested:
            continue
        name=builder()
        log("Built "+name)
        all_metrics.append(export_asset(name))
        render_views(name)
    (ART/"manifest.json").write_text(json.dumps(all_metrics,indent=2))
    log("COMPLETE")
except Exception:
    log(traceback.format_exc())
    raise
