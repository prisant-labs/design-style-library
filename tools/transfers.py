"""Offline original scenes for the three style transfers. Blender 5.1, Cycles.
See CONTRIBUTING.md for the texture, scene names and final quality settings.
"""
from math import cos, pi, sin, sqrt, exp
from pathlib import Path
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:]
name, width, samples = args[0], int(args[1]), int(args[2])
base = Path(__file__).resolve().parents[1]
out = base / '_local' / 'verification'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.resolution_percentage = 100
scene.render.resolution_x, scene.render.resolution_y = width, round(width*2/3)
scene.render.use_file_extension = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 93
scene.cycles.samples = samples
scene.cycles.max_bounces = 7
scene.cycles.use_denoising = True
scene.cycles.seed = 42
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Stage')
scene.world.color = (.25, .26, .28)
tau = 2*pi


def material(color, metal=0, rough=.36, glass=0, glow=0, bump=0):
    m = bpy.data.materials.new('Finish')
    if not m.use_nodes:
        m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes.get('Principled BSDF')
    for k, v in [('Base Color', (*color, 1)), ('Metallic', metal), ('Roughness', rough),
                 ('Transmission Weight', glass), ('Emission Color', (*color, 1)),
                 ('Emission Strength', glow)]:
        shader.inputs[k].default_value = v
    if bump:
        coord = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 105
        noise.inputs['Detail'].default_value = 3
        relief = nodes.new('ShaderNodeBump')
        relief.inputs['Distance'].default_value = bump
        for a, b in [(coord.outputs['Object'], noise.inputs['Vector']),
                     (noise.outputs['Fac'], relief.inputs['Height']),
                     (relief.outputs['Normal'], shader.inputs['Normal'])]:
            links.new(a, b)
    return m


def finish(mat, bevel=0):
    o = bpy.context.object
    o.data.materials.append(mat)
    if o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
        if bevel:
            mod = o.modifiers.new('Rolled edge', 'BEVEL')
            mod.width, mod.segments, mod.harden_normals = bevel, 5, True
            o.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return o


def box(pos, dims, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(mat, bevel)


def oval(pos, dims, mat, bevel=.008):
    bpy.ops.mesh.primitive_cylinder_add(vertices=144, radius=1, depth=1, location=pos)
    bpy.context.object.scale = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(mat, bevel)


def ball(pos, radii, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, location=pos)
    bpy.context.object.scale = radii
    return finish(mat)


def line(points, thickness, mat, loop=False, smooth=False):
    data = bpy.data.curves.new('Wire', 'CURVE')
    data.dimensions, data.bevel_depth, data.bevel_resolution = '3D', thickness, 4
    s = data.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(points)-1)
        for p, xyz in zip(s.bezier_points, points):
            p.co = xyz
            p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        s.points.add(len(points)-1)
        for p, xyz in zip(s.points, points):
            p.co = (*xyz, 1)
    s.use_cyclic_u = loop
    o = bpy.data.objects.new('Wire', data)
    bpy.context.collection.objects.link(o)
    data.materials.append(mat)
    return o


def loop(x, y, z, rx, ry, thick, mat, angle=0):
    pts = []
    for i in range(144):
        t = i*tau/144
        dx, dy = rx*cos(t), ry*sin(t)
        pts.append((x+dx*cos(angle)-dy*sin(angle), y+dx*sin(angle)+dy*cos(angle), z))
    return line(pts, thick, mat, True)


def label(word, x, y, z, h, mat, slant=0, spacing=1):
    bpy.ops.object.text_add(location=(x, y, z))
    o = finish(mat)
    o.data.align_x = o.data.align_y = 'CENTER'
    o.data.body, o.data.size, o.data.shear = word, h, slant
    o.data.space_character = spacing
    return o


def aim(ob, target):
    ob.rotation_euler = (Vector(target)-ob.location).to_track_quat('-Z', 'Y').to_euler()


def light(pos, power, w, h=0, tint=(1, 1, 1), to=(0, 0, 0)):
    bpy.ops.object.light_add(type='AREA', location=pos)
    o = bpy.context.object
    o.data.energy, o.data.size, o.data.color = power, w, tint
    if h:
        o.data.shape, o.data.size_y = 'RECTANGLE', h
    aim(o, to)


def camera(pos, target, size):
    bpy.ops.object.camera_add(location=pos)
    o = bpy.context.object
    aim(o, target)
    o.data.type = 'ORTHO'
    o.data.ortho_scale = size
    scene.camera = o


def radio():
    # A handheld tuner. Two offset orbits carry the dial and the band of LEDs.
    ice = material((.04, .34, .94), .22, .14, .53)
    blue = material((.011, .093, .44), .57, .23)
    chrome = material((.91, .95, 1), 1, .13)
    pearl = material((.77, .82, .92), .75, .27, bump=.0003)
    ink = material((.006, .013, .041), .55, .22)
    lit = material((.23, .94, 1), rough=.32, glow=2.3)
    white = material((.91, .96, 1), rough=.4)
    red = material((1, .1, .026), glow=1)
    box((0, 0, -.08), (20, 20, .16), material((.45, .55, .76), rough=.64, bump=.0005))
    # External loop and soft cable.
    line([(1.04, .39, .24), (1.7, .53, .2), (2, .04, .055), (1.73, -.55, .04),
          (1.24, -.93, .045), (1.19, -1.34, .045), (1.68, -1.69, .045)],
         .041, white, smooth=True)
    for x, r, d, m in [(1.29, .09, .25, chrome), (1.48, .072, .29, white), (1.64, .064, .045, pearl)]:
        oval((x, .42, .235), (r, r, d), m).rotation_euler.y = pi/2
    for i in range(4):
        oval((1.48+i*.035, .42, .235), (.074, .074, .012), pearl).rotation_euler.y = pi/2
    # Exposed battery and board sit within a translucent cushion shell.
    for z, x, y, d, m, b in [(.115, 1.31, .77, .225, ice, .102), (.207, 1.38, .82, .085, chrome, .034),
                             (.269, 1.375, .815, .061, blue, .024), (.351, 1.37, .81, .159, ice, .07),
                             (.424, 1.265, .745, .049, ice, .023)]:
        oval((0, 0, z), (x, y, d), m, b)
    for side in (-1, 1):
        for i in range(10):
            t = i*.17-.77
            box((side*1.12*cos(t), .63*sin(t), .35), (.066, .063, .04), pearl, .009)
    loop(0, 0, .412, 1.328, .766, .012, chrome)
    loop(0, 0, .439, 1.22, .703, .011, lit)
    # Asymmetric chrome trim. The narrow, dark display floats inside the rim.
    for z, x, y, d, m, b in [(.453, 1.172, .647, .078, chrome, .037),
                             (.485, 1.10, .591, .066, pearl, .029), (.517, 1.048, .548, .043, chrome, .019),
                             (.539, 1.002, .508, .039, ink, .018)]:
        oval((-.025, 0, z), (x, y, d), m, b).rotation_euler.z = -.045
    loop(-.024, 0, .545, 1.02, .523, .012, blue, -.045)
    label('O R B I T', -.283, .278, .562, .103, white, .37)
    label('FM', -.739, .044, .562, .066, lit)
    label('MHz', .022, .033, .562, .056, lit)
    # Seven-segment display with unlit bars under glass.
    for x, on in zip([-.58, -.432, -.284, -.11], ['bc', 'abcdef', 'abcdg', 'abc']):
        for k, (a, b) in enumerate([(0, 1), (1, .5), (1, -.5), (0, -1), (-1, -.5), (-1, .5), (0, 0)]):
            m = lit if 'abcdefg'[k] in on else blue
            box((x+.053*a+.02*b, .064+.108*b, .564), (.018, .092, .003) if a else (.091, .017, .003), m, .001).rotation_euler.z = -.17 if a else 0
    ball((-.202, -.037, .568), (.012,)*3, lit)
    for i in range(30):
        h = .048 if i%5==0 else .024
        box((-.706+i*.026, -.124-h/2, .561), (.009, h, .003), red if i==18 else lit)
    label('AUTO    STEREO', -.289, -.26, .563, .046, white, .1, 1.24)
    for x, y in [(-1.258, 0), (1.257, 0), (0, -.68), (0, .68)]:
        ball((x, y, .449), (.034, .034, .02), chrome)
        box((x, y, .468), (.037, .006, .004), blue).rotation_euler.z = .68
    # Knurled jog wheel and fine circular grooves.
    for z, r, d, m in [(.566, .43, .046, blue), (.594, .397, .044, chrome), (.63, .345, .06, pearl),
                       (.66, .277, .022, chrome), (.671, .245, .021, ice), (.682, .183, .021, blue)]:
        oval((.502, -.056, z), (r, r, d), m)
    for i in range(64):
        t = tau*i/64
        box((.502+.337*cos(t), -.056+.337*sin(t), .637), (.017, .009, .042), chrome, .004).rotation_euler.z = t
    for i in range(14):
        r = .043+i*.009
        loop(.502, -.056, .693, r, r, .003, blue)
    loop(.502, -.056, .704, .154, .048, .012, chrome, .52)
    ball((.503, -.056, .714), (.07, .07, .04), chrome)
    ball((.747, .096, .669), (.026,)*3, red)
    for i in [-1, 0, 1]:
        t = -.346+i*.265
        x, y = 1.16*sin(t), -.636*cos(t)
        for z, a, b, m in [(.498, .136, .065, ink), (.523, .121, .05, chrome)]:
            oval((x, y, z), (a, b, .067), m, .023).rotation_euler.z = t*.6
    for side in (-1, 1):
        for i in [-4, -3, -2, 2, 3, 4]:
            t = i*.071
            oval((side*1.249*cos(t), .73*sin(t), .451), (.012, .015, .004), ink)
    light((-3, .7, 4.4), 390, 3, .75)
    light((2.1, -3, 3.4), 122, 1.6, .4, (.66, .79, 1))
    light((1, 3, 1.78), 245, 3, .56)
    light((-3, -4, 2), 95, 2, .7)
    camera((-2.15, -4.45, 8), (.07, .01, .31), 4.1)


def sconce():
    # A pair of stepped wings protects a fan of opal glass.
    scene.world.color = (.026, .04, .05)
    dark = material((.017, .052, .044), .14, .38, bump=.00064)
    green = material((.029, .104, .085), .16, .42, bump=.00092)
    black = material((.013, .019, .021), .48, .18)
    brass = material((.009, .022, .022), .4, .41) if name == 'graphite' else material((.82, .466, .163), .87, .235)
    glass = material((1, .604, .28), .18, .46, glow=2.6)
    stripe = material((1, .62, .29), .05, .37, glow=4.1)
    box((0, .19, 0), (14, .34, 10), dark)
    for side in [-1, 1]:
        # Grooved wall panels and narrow rails.
        box((side*2.24, .006, 0), (1.6, .078, 10), green, .027)
        for x in [1.29, 1.405, 2.04]:
            box((side*x, -.026, 0), (.022, .052, 8), brass, .008)
        for i in range(14):
            oval((side*(2.097+.058*i), -.039, 0), (.025, .033, 8), dark)
        for i in range(3):
            x = side*(1.50+.072*i)
            z = -.11-i*.092
            line([(x, -.04, -5), (x, -.04, z), (x+side*.344, -.04, z+.42),
                  (x+side*.344, -.04, 5)], .009, brass)
    for i in range(3):
        # Backplate edges echo the same steps as the lower tiers.
        z0, z1 = -1.085+i*.094, .56-i*.1
        box((0, -.046, (z0+z1)/2), (.41+i*.252, .145, z1-z0), black, .024)
    for k in range(-4, 5):
        t = k*.163
        length = 1.626-abs(k)*.076
        def point(x, y, d):
            return (d*sin(t)+x*cos(t), y, d*cos(t)-.49-x*sin(t))
        # Fan blades separate just above the brass collar.
        for x in [-.091, 0, .091]:
            rod = oval(point(x, -.178, .353+length/2-.177),
                       (.049, .105, length-.354), stripe if x==0 else glass, .026)
            rod.rotation_euler.y = t
        for dx in [-1, 1]:
            line([point(-.025*dx, -.292, .26),point(.132*dx, -.292, length)], .014, brass)
        rail = box(point(0, -.211, length), (.275, .201, .038), brass, .012)
        rail.rotation_euler.y = t
    for i in range(5):
        w = 1.291-i*.197
        z = -.155-i*.14
        box((0, -.274, z), (w, .24, .146), brass, .018)
        box((0, -.381, z-.052), (w+.017, .055, .027), black, .009)
    for i in range(-5, 6):
        z0, z1 = -1.047+abs(i)*.104, -.097
        box((i*.067, -.427, (z0+z1)/2), (.053, .062, z1-z0), brass, .019)
    box((0, -.459, -.63), (.143, .062, 1.15), black, .024)
    for z, size in [(-.19, .139), (-1.114, .091)]:
        box((0, -.506, z), (size, .058, size), brass, .013).rotation_euler.y = pi/4
    box((0, -.504, -.628), (.018, .029, .648), brass, .005)
    # Wall washes and warm reflections on the stepped tips.
    warm = (1, .58, .267)
    for s in [-1, 1]:
        light((s*.53, -.198, .812), 23, .43, .46, warm, (s*.69, .12, 1.375))
    light((0, -.108, -.85), 3, .28, .16, warm, (0, .02, -1.35))
    light((-2.1, -2.8, 2.75), 133, 1.32, 2.24, (1, .852, .687))
    light((2.6, -3, .3), 167, .36, 3, (.76, .92, 1))
    light((.32, -4.7, 1.21), 99, .8, 2.7, warm)
    light((-.7, -1.93, -2.54), 70, 2.5, .22, warm)
    camera((.55, -7, -.282), (0, -.234, 0), 4.44)


def fabric():
    # A printed length rolls open on two solid fabrics. The texture comes
    # from the same editable vector repeat offered beside the illustration.
    mat = material((.74, .64, .48), rough=.87, bump=.0014)
    texture = mat.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = bpy.data.images.load(str(out / 'fern-tile.png'))
    mat.node_tree.links.new(texture.outputs[0], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    oak = material((.47, .273, .135), rough=.53, bump=.001)
    green = material((.021, .094, .071), rough=.91, bump=.0021)
    moss = material((.22, .283, .13), rough=.91, bump=.002)
    wheat = material((.89, .77, .52), rough=.69, bump=.001)
    brown = material((.22, .089, .041), rough=.68)
    box((0, 0, -.08), (18, 18, .16), oak)
    for x, z, m in [(-.46, .065, green), (-.31, .185, moss)]:
        for i in range(3):
            box((x, 0, z+(i-1)*.039), (3.34, 6, .056), m, .026)
    total = 210
    # The upper end continues around a scroll. Integrate travel along
    # each slice so the fronds keep their length over the folds.
    def surface(u, v):
        x = (u-.5)*2.88
        y = -2.7+v*5.59
        if y > .664:
            t = (y-.664)/.357
            return (x, .664+.357*sin(t), .623-.357*cos(t))
        a = exp(-((y+1.04+x*.44)**2)*2.43)
        b = exp(-((y+.47-x*.18)**2)*4.53)
        z = .268+.045*a+.032*b+a*(.157*(.5+.5*cos(8*x+1.54*y))**2)
        z += .12*b*(.5+.5*sin(8.42*y-2.17*x))**3+.018*(sin(13*x+5*y)**2)*(a+b)
        return (x, y, z)
    pts, uv, faces = [], [], []
    for i in range(total+1):
        u, length = i/total, 0
        for j in range(total+1):
            p = surface(u,j/total)
            if j:
                length += (Vector(p)-Vector(pts[-1])).length
            pts.append(p)
            uv.append((u*1.52, length*.528))
            k = len(pts)-1
            if i*j:
                faces.append((k-total-2, k-1, k, k-total-1))
    mesh = bpy.data.meshes.new('Unrolled print')
    mesh.from_pydata(pts, [], faces)
    obj = bpy.data.objects.new('Cloth', mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    layer = mesh.uv_layers.new()
    for face in mesh.polygons:
        face.use_smooth = True
        for k in face.loop_indices:
            layer.data[k].uv = uv[mesh.loops[k].vertex_index]
    thick = obj.modifiers.new('Selvedge', 'SOLIDIFY')
    thick.thickness = .007
    for side in [0, 1]:
        for u, d, m in [(0, .009, wheat), (.012, .006, green), (.017, .003, green),
                        (.023, .003, brown), (.03, .007, green)]:
            line([surface(abs(side-u), j/total) for j in range(total+1)], d, m)
    def bolt(width, depth, mat):
        oval((0, .664, .623), (width, width, depth), mat).rotation_euler.y = pi/2
    bolt(.346, 2.87, wheat)
    bolt(.108, 2.915, brown)
    bolt(.071, 2.92, green)
    for i in range(12):
        r = .13+i*.0178
        line([(1.437, .664+r*cos(j*tau/144), .623+r*sin(j*tau/144)) for j in range(144)],
             .003, moss, True)
    # Two turned bobbins and a single loose thread.
    hole = material((.025, .011, .006))
    for x, y, m, scale in [(1.757, -.55, green, 1), (1.835, -.034, wheat, .83)]:
        for z, r, d, a in [(.238, .153, .355, m), (.039, .196, .065, brown),
                          (.449, .196, .064, brown), (.482, .148, .013, oak),
                          (.49, .043, .005, hole)]:
            oval((x, y, z*scale), (r*scale, r*scale, d*scale), a)
        for i in range(39):
            loop(x, y, (.068+i*.009)*scale, .154*scale, .154*scale, .0044, m)
    line([(1.616, -.563, .258), (1.704, -.796, .132), (2.181, -.812, .016),
          (2.246, -.56, .006), (2.027, -.482, .008), (2.172, -1.815, .005)], .005, green, smooth=True)
    light((-3.4, -2, 4.6), 462, 2.1, 2.7, (1, .918, .81))
    light((3, 3, 5.3), 138, 3, 2.2)
    camera((3, -6.21, 8.44), (.162, -.219, .37), 4.24)


{'radio': radio, 'sconce': sconce, 'graphite': sconce, 'fabric': fabric}[name]()
scene.render.filepath = str(out / (name+'.webp'))
bpy.ops.render.render(write_still=True)
