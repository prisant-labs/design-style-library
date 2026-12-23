"""Build an original reading room in meters. Run via background Blender.
The beauty pass and an unlit three-channel stencil share one camera.
Only changing the actual model requires Blender.
"""
import json
from math import cos, sin, pi, radians
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
width = int(args[0]) if args else 1620
samples = int(args[1]) if len(args) > 1 else 36
out = Path(__file__).resolve().parents[1] / "_local" / "verification"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_percentage = 100
scene.render.resolution_x, scene.render.resolution_y = width, round(width * 2 / 3)
scene.render.image_settings.file_format = "PNG"
scene.cycles.samples = samples
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
scene.cycles.seed = 19
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Daylight")
scene.world.color = (.29, .36, .49)
rng = Random(16)
tau = 2 * pi
groups = {}


def material(name, color, rough=.6, metal=0, grain=None, bump=0, group=None, glow=0):
    m = bpy.data.materials.new(name)
    if not m.use_nodes:
        m.use_nodes = True
    groups[m.name] = group
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if grain:
        coord = nodes.new("ShaderNodeTexCoord")
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "MULTIPLY"
        links.new(coord.outputs["Object"], scale.inputs[0])
        scale.inputs[1].default_value = grain
        texture = nodes.new("ShaderNodeTexNoise")
        links.new(scale.outputs[0], texture.inputs["Vector"])
        texture.inputs["Scale"].default_value = 1
        texture.inputs["Detail"].default_value = 4
        texture.inputs["Roughness"].default_value = .72
        ramp = nodes.new("ShaderNodeValToRGB")
        lo, hi = ramp.color_ramp.elements
        lo.position, hi.position = .27, .74
        lo.color = (*(c * (.78 if name == "Plaster" else .49) for c in color), 1)
        hi.color = (*(c * 1.13 for c in color), 1)
        links.new(texture.outputs["Fac"], ramp.inputs[0])
        links.new(ramp.outputs[0], shader.inputs["Base Color"])
        relief = nodes.new("ShaderNodeBump")
        relief.inputs["Distance"].default_value = bump
        relief.inputs["Strength"].default_value = .44
        links.new(texture.outputs["Fac"], relief.inputs["Height"])
        links.new(relief.outputs[0], shader.inputs["Normal"])
    return m


def finish(ob, mat, bevel=0):
    ob.data.materials.append(mat)
    if bevel:
        mod = ob.modifiers.new("Edge", "BEVEL")
        mod.width, mod.segments = bevel, 4
        ob.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return ob


def box(pos, dims, mat, bevel=.002, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    ob = bpy.context.object
    ob.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.rotation_euler[2] = angle
    return finish(ob, mat, bevel)


def rod(a, b, radius, mat, end=None, bevel=.001):
    delta = Vector(b) - Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=radius, radius2=end or radius,
                                   depth=delta.length, location=(Vector(b) + Vector(a)) / 2)
    ob = bpy.context.object
    ob.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    return finish(ob, mat, bevel)


def curve(points, radius, mat, closed=False):
    data = bpy.data.curves.new("Cord", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    path = data.splines.new("POLY")
    path.points.add(len(points) - 1)
    for p, v in zip(path.points, points):
        p.co = (*v, 1)
    path.use_cyclic_u = closed
    ob = bpy.data.objects.new("Cord", data)
    scene.collection.objects.link(ob)
    return finish(ob, mat)


def mesh(rows, mat, closed=True, smooth=True):
    vertices = [v for row in rows for v in row]
    n = len(rows[0])
    faces = []
    for i in range(len(rows) - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j+1) % n
            faces.append((a, b, b+n, a+n))
    data = bpy.data.meshes.new("Surface")
    data.from_pydata(vertices, [], faces)
    data.update()
    ob = bpy.data.objects.new(mat.name, data)
    scene.collection.objects.link(ob)
    for poly in data.polygons:
        poly.use_smooth = smooth
    return finish(ob, mat)


def lathe(x, y, z, profile, mat, pleats=0):
    n = 2 * pleats if pleats else 96
    rows = [[(x + (r + (i % 2) * .009 * bool(pleats)) * cos(tau * i/n),
              y + (r + (i % 2) * .009 * bool(pleats)) * sin(tau * i/n), z+h)
             for i in range(n)] for h, r in profile]
    return mesh(rows, mat, smooth=not pleats)


def light(kind, pos, direction, energy, color, size):
    data = bpy.data.lights.new("Light", kind)
    data.energy, data.color = energy, color
    if kind == "AREA":
        data.shape = "DISK"
        data.size = size
    elif kind == "SUN":
        data.angle = size
    ob = bpy.data.objects.new("Light", data)
    scene.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()


wall = material("Plaster", (.73, .73, .73), grain=(7, 7, 7), bump=.003, group=0)
fabric = material("Boucle", (.78, .77, .74), .92, grain=(213,)*3, bump=.006, group=1)
seam = material("Piping", (.59, .57, .53), group=1)
glaze = material("Glaze", (.74, .72, .69), .19, grain=(20, 20, 6), bump=.002, group=2)
oak = material("Oak", (.32, .137, .051), .42, grain=(3, 35, 48), bump=.0015)
walnut = material("Walnut", (.19, .069, .022), .39, grain=(33, 40, 3), bump=.001)
ebony = material("Ebony", (.028, .018, .012), .33)
brass = material("Brass", (.6, .31, .105), .31, .83)
ivory = material("Mount", (.825, .762, .65))
linen = material("Linen", (.725, .57, .37), grain=(300,)*3, bump=.003)
black = material("Ink", (.043, .042, .035))
clay = material("Clay", (.38, .095, .027))
moss = material("Moss", (.09, .115, .045))
chambray = material("Indigo", (.052, .072, .10))
stone = material("Limestone", (.62, .51, .36), grain=(28,)*3, bump=.002)

# Architecture and window reveal. The frame faces the film plane.
box((0, .075, 1.6), (7, .15, 3.2), wall, 0)
box((0, -.019, .052), (7, .038, .104), walnut)
box((0, -2, -.078), (7, 5, .11), ebony)
boards = [material("Board", (.26+v, .13+.57*v, .052+.32*v), .48,
                   grain=(3, 68, 42), bump=.0008) for v in (.04, 0, .07, -.04, .09)]
for j in range(22):
    x0 = -4.6 + rng.random()*1.4
    for i in range(4):
        box((x0+2.22*i, -.09-.18*j, -.012), (2.219, .179, .024), rng.choice(boards), .0008)
box((-2.2, -.31, 1.65), (.16, .62, 3.3), wall)
box((-2.2, -2.1, .12), (.16, 3, .24), wall)
box((-2.2, -2.1, 2.88), (.16, 3, .3), wall)
box((-2.2, -4.2, 1.65), (.16, 1.34, 3.3), wall)
for y in (-.64, -1.64, -2.62, -3.55):
    box((-2.2, y, 1.47), (.11, .055, 2.7), oak)
box((-2.2, -2.08, 2.03), (.10, 3, .048), oak)
box((0, -2, 3.28), (7, 5, .16), ivory)
box((2.72, -2, 1.6), (.13, 5, 3.2), ivory)
light("AREA", (-2.73, -1.85, 2.15), (1, .38, -.47), 178, (1, .93, .84), 2.4)
light("AREA", (.61, -3.7, 2.46), (0, 1, -.24), 65, (.81, .89, 1), 3)
light("SUN", (-4, -3, 4), (1, .73, -.58), 8.2, (1, .84, .66), .021)

fx, fz, fw, fh = .12, 1.465, 1.12, 1.175
box((fx, -.022, fz), (fw, .040, fh), ivory)
for sign in (-1, 1):
    box((fx + sign*fw/2, -.036, fz), (.035, .072, fh+.035), walnut)
    box((fx, -.036, fz+sign*fh/2), (fw-.035, .072, .035), oak)
    box((fx + sign*(fw/2-.019), -.052, fz), (.004, .016, fh-.035), brass)
    box((fx, -.052, fz+sign*(fh/2-.019)), (fw-.035, .016, .004), brass)

# Flat weave rug. Alternating thread bands and knotted ends.
rug = material("Jute", (.59, .42, .257), grain=(91, 400, 200), bump=.006)
box((-.19, -1.85, .006), (3.09, 2.6, .012), rug, .005)
for sign in (-1, 1):
    for d, w in ((.035, .009), (.061, .014), (.116, .031), (.169, .007)):
        x = -.19 + sign*(1.545-d)
        box((x, -1.85, .012), (w, 2.6, .001), black, 0)
for j in range(122):
    x = -1.72+j*.025
    curve([(x, -.56, .008), (x+rng.uniform(-.012, .012), -.485, .004)], .0045, linen)

# Slatted sideboard with recessed plinth, turned pulls and stone slab.
for x in (.45, 1.67):
    for y in (-.124, -.438):
        rod((x, y, 0), (x, y, .165), .026, walnut, .032)
        rod((x, y, 0), (x, y, .025), .027, brass)
box((1.06, -.254, .355), (1.48, .424, .45), walnut, .009)
box((1.06, -.48, .36), (1.445, .032, .399), ebony)
for i in range(60):
    box((.35 + i*.024, -.504, .36), (.019, .026, .375), walnut, .006)
for x in (1.015, 1.105):
    rod((x, -.51, .419), (x, -.55, .419), .013, brass, .018)
box((1.06, -.27, .597), (1.5, .493, .034), stone, .006)


def books(x, y, z, n):
    for i in range(n):
        mat = (chambray, linen, clay, ivory, moss)[i % 5]
        h, w, a = rng.uniform(.029, .049), rng.uniform(.21, .299), rng.uniform(-.15, .15)
        box((x, y, z+h/2), (w-.004, .183, h-.005), ivory, .002, a)
        for p in (z+.002, z+h-.002):
            box((x, y, p), (w, .192, .004), mat, .001, a)
        box((x+.094*sin(a), y-.094*cos(a), z+h/2), (w, .006, h), mat, .002, a)
        for dx in (-.39, -.34, .35):
            box((x+.098*sin(a)+dx*w*cos(a), y-.098*cos(a)+dx*w*sin(a), z+h/2),
                (.003, .002, h*.77), brass, 0, a)
        z += h


books(.61, -.283, .614, 3)
lathe(1.505, -.288, .614, [(0,.075), (.012,.086), (.029,.103), (.048,.114),
      (.066,.118), (.066,.11), (.036,.084), (.02,.05), (.02,.001)], ebony)
lathe(1.065, -.304, .614, [(0,.094), (.02,.094), (.043,.139), (.09,.163),
      (.148,.172), (.203,.165), (.26,.135), (.309,.072), (.33,.058), (.43,.061),
      (.432,.052), (.33,.049), (.24,.06), (.24,.001)], glaze)
lathe(1.065, -.304, .614, [(.015,.095), (.02,.095)], brass)

# Cut olive branches with folded leaves.
leaf = [material("Leaf", c) for c in ((.067,.094,.029), (.17,.21,.072), (.096,.111,.056))]
for i, (dx, dz) in enumerate([(.48,.46), (.26,.72), (-.18,.55), (.08,.37), (.6,.29), (-.12,.31)]):
    def pt(t):
        return Vector((1.065+dx*t, -.304+.037*sin(t*7+i), 1.032+dz*t+.045*sin(4*t)))
    curve([pt(j/18) for j in range(19)], .003, walnut)
    for j in range(13):
        start = pt(.21+.063*j)
        side = 1 if j%2 else -1
        to = Vector((side*rng.uniform(.036,.101)+dx*.06, rng.uniform(-.052,.052), rng.uniform(.012,.106)))
        cross = Vector((to.z, rng.uniform(-.064,.064), -to.x)).normalized()
        points = []
        for k in range(7):
            t = k/6
            mid = start+to*t+Vector((0, 0, .017*sin(t*pi)))
            r = .017*sin(t*pi)
            points.append([mid-cross*r, mid+Vector((0, -.004, 0)), mid+cross*r])
        mesh(points, rng.choice(leaf), False)

# Pleated shade and brass stem, left of the chair.
x, y = -1.368, -.48
rod((x,y,.004), (x,y,.043), .176, ebony, .161, .006)
rod((x,y,.043), (x,y,1.534), .013, brass)
lathe(x, y, 1.261, [(0,.291), (.01,.291), (.28,.164), (.29,.164)],
      material("Warm silk", (.87,.681,.404), glow=.47), 76)
for z, r in ((1.26,.296), (1.551,.169)):
    rod((x,y,z), (x,y,z+.006), r, brass)
rod((x,y,1.55), (x,y,1.59), .017, brass)

# Tilted lounge chair. Sculpt the pads with superellipses and sew in piping.
theta = radians(19)


def chair(x, y, z):
    return (-.659+x*cos(theta)-y*sin(theta), -1.004+y*cos(theta)+x*sin(theta), z)


def power(x, p):
    return abs(x)**p if x >= 0 else -(abs(x)**p)


def pad(center, radii, angle, mat, edge, exponent=.38):
    def vertex(a, b):
        u, v = power(cos(a),exponent), power(sin(a),exponent)
        x = radii[0]*u*power(cos(b),exponent)
        y = radii[1]*v*power(cos(b),exponent)
        z = radii[2]*power(sin(b),exponent)
        return chair(center[0]+x, center[1]+y*cos(angle)-z*sin(angle),
                     center[2]+z*cos(angle)+y*sin(angle))
    def ring(b):
        return [vertex(i*tau/96, b) for i in range(96)]
    mesh([ring(pi*(i/48-.5)) for i in range(49)], mat)
    for b in (-.46, .46):
        curve(ring(b), .0036, edge, True)


for s in (-1, 1):
    x = .417*s
    rod(chair(x*1.05, -.34, .013), chair(x, -.243, .624), .023, oak, .038)
    rod(chair(x*1.05, .416, .013), chair(x, -.10, .618), .027, walnut, .034)
    rod(chair(x, -.363, .29), chair(x, .354, .248), .034, walnut)
    rod(chair(x, .168, .258), chair(x, .34, .725), .027, oak)
    box(chair(x, -.07, .626), (.094, .639, .051), oak, .021, theta)
    for y, z in ((-.298,.296), (.155,.268)):
        rod(chair(x,y,z),chair(x+s*.039,y,z),.012,brass)
for y, z in ((-.35,.283), (.261,.257), (.34,.725)):
    rod(chair(-.417,y,z),chair(.417,y,z),.032,walnut)
pad((0, -.038, .394), (.376,.389,.105), -.068, fabric, seam)
pad((0, .213, .702), (.385,.306,.104), 1.262, fabric, seam)
pad((-.102, -.004, .621), (.232,.139,.085), 1.18, linen, ebony, .62)
for side in (-1, 1):
    for i in range(6):
        offset = side*(.135+i*.008)
        stripe = []
        r = (1-abs(offset/.232)**(2/.62))**(.62/2)
        for j in range(96):
            a = .139*r*power(cos(tau*j/96),.62)
            b = .085*r*power(sin(tau*j/96),.62)
            stripe.append(chair(-.102+offset, -.004+a*cos(1.18)-b*sin(1.18),
                                .621+b*cos(1.18)+a*sin(1.18)))
        curve(stripe,.0017 if i not in (2,3) else .0036, black, True)

# Small turned side table in the foreground.
x, y = .302, -1.49
lathe(x, y, .012, [(0,.133),(.023,.133),(.035,.116),(.264,.052),(.33,.056),
      (.374,.103),(.398,.134)], walnut)
rod((x,y,.407),(x,y,.441),.248,oak,bevel=.008)
books(.302, -1.48, .441, 1)

camera = bpy.data.cameras.new("50 mm")
ob = bpy.data.objects.new("View", camera)
scene.collection.objects.link(ob)
scene.camera = ob
ob.location = (0, -6, .956)
ob.rotation_euler = (pi/2, 0, 0)
camera.lens = 36*6/4.26
bpy.context.view_layer.update()


def project(x, z):
    p = world_to_camera_view(scene, ob, Vector((x, -.043, z)))
    return round(p.x, 6), round(1-p.y, 6)


corners = [project(fx-i*(fw/2-.094), fz+i*(fh/2-.094)) for i in (1,-1)]
(out / "room-frame.json").write_text(json.dumps(corners))
scene.render.filepath = str(out / "room-model.png")
bpy.ops.render.render(write_still=True)
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.view_settings.view_transform = "Raw"
scene.view_settings.look = "None"
scene.world.color = (0, 0, 0)
for m in bpy.data.materials:
    if m.name not in groups:
        continue
    m.node_tree.nodes.clear()
    emission = m.node_tree.nodes.new("ShaderNodeEmission")
    emission.inputs[0].default_value = tuple(float(groups[m.name] == i) for i in range(3)) + (1,)
    target = m.node_tree.nodes.new("ShaderNodeOutputMaterial")
    m.node_tree.links.new(emission.outputs[0], target.inputs[0])
scene.render.filepath = str(out / "room-mask.png")
bpy.ops.render.render(write_still=True)
