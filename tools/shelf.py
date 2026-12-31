"""Render the scale reference for Vessel studio. Blender 5, metres.
blender --background --factory-startup --python tools/shelf.py
"""
from base64 import b64encode
from math import cos, pi, radians, sin, tan
from pathlib import Path
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
width = int(args[0]) if args else 1440
samples = int(args[1]) if len(args) > 1 else 32
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_percentage = 100
scene.render.resolution_x, scene.render.resolution_y = width, round(width * 4 / 5)
scene.cycles.samples = samples
scene.cycles.max_bounces = 6
scene.cycles.use_denoising = True
scene.cycles.seed = 5
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Ambient")
scene.world.color = (.34, .38, .45)


def finish(name, color, metal=0, grain=None):
    mat = bpy.data.materials.new(name)
    if not mat.use_nodes:
        mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .39 if metal else .67
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Base Color"].default_value = (*color, 1)
    if grain:
        coord = nodes.new("ShaderNodeTexCoord")
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "MULTIPLY"
        scale.inputs[1].default_value = grain
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1
        noise.inputs["Detail"].default_value = 5
        ramp = nodes.new("ShaderNodeValToRGB")
        lo, hi = ramp.color_ramp.elements
        lo.position, hi.position = .25, .77
        lo.color, hi.color = (*(c*.53 for c in color), 1), (*color, 1)
        relief = nodes.new("ShaderNodeBump")
        relief.inputs["Distance"].default_value = .0006
        for a, b in [(coord.outputs["Object"], scale.inputs[0]), (scale.outputs[0], noise.inputs["Vector"]),
                     (noise.outputs["Fac"], ramp.inputs[0]), (ramp.outputs[0], shader.inputs["Base Color"]),
                     (noise.outputs["Fac"], relief.inputs["Height"]), (relief.outputs[0], shader.inputs["Normal"])]:
            links.new(a, b)
    return mat


def block(x, y, z, w, d, h, mat, radius=.001, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    ob = bpy.context.object
    ob.dimensions = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.rotation_euler.z = angle
    ob.data.materials.append(mat)
    if radius:
        mod = ob.modifiers.new("Edges", "BEVEL")
        mod.width, mod.segments = radius, 4
        ob.modifiers.new("Normals", "WEIGHTED_NORMAL")


def label(x, y, z, text, size, mat):
    bpy.ops.object.text_add(location=(x, y, z), rotation=(pi/2, 0, 0))
    ob = bpy.context.object
    ob.data.body = text
    ob.data.size = size
    ob.data.align_x = "CENTER"
    ob.data.align_y = "CENTER"
    ob.data.materials.append(mat)


# Recess cut into a thick wall with a semicircular top.
chalk = finish("Lime", (.87, .74, .55), grain=(18,)*3)
clay = finish("Ochre", (.64, .32, .152), grain=(16,)*3)
oak = finish("Oak", (.5, .253, .095), grain=(7, 91, 156))
walnut = finish("Walnut", (.195, .081, .028), grain=(74, 76, 9))
dark = finish("Ebonised", (.041, .02, .011))
gold = finish("Brass", (.79, .476, .165), .64)
ink = finish("Engraving", (.013, .009, .004))
paper = finish("Leaves", (.95, .81, .606), grain=(27, 25, 700))
block(0, .315, .25, 2, .03, 1.1, clay)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .252, .24))
wall = bpy.context.object
wall.dimensions = (2, .1, 1.1)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
wall.data.materials.append(chalk)
for cylinder in (False, True):
    if cylinder:
        bpy.ops.mesh.primitive_cylinder_add(vertices=180, radius=.284, depth=.15,
                                           location=(0, .25, .092), rotation=(pi/2, 0, 0))
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .25, -.1))
        bpy.context.object.dimensions = (.568, .15, .384)
    cutter = bpy.context.object
    mod = wall.modifiers.new("Alcove", "BOOLEAN")
    mod.operation, mod.object = "DIFFERENCE", cutter
    bpy.context.view_layer.objects.active = wall
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

block(0, -.005, -.019, 1.1, .604, .038, oak, .004)
block(0, -.006, -.14, 1.1, .55, .21, dark)
for i in range(-17, 18):
    block(i*.0235, -.283, -.142, .022, .033, .203, walnut, .003)

# Three cloth bindings with a 148 mm spine.
z = 0
for i, (thickness, color, angle) in enumerate([(.031, (.074, .093, .048), .06),
                                               (.018, (.76, .515, .26), -.14),
                                               (.026, (.36, .072, .025), -.02)]):
    mat = finish("Linen", color, grain=(535,)*3)
    def book(x, y, height, w, d, h, material):
        block(-.27 + x*cos(angle) - y*sin(angle), -.007 + y*cos(angle) + x*sin(angle),
              z+height, w, d, h, material, min(.0007, h/3), angle)
    book(0, 0, thickness/2, .144, .099, thickness-.004, paper)
    for offset in [.001, thickness-.001]:
        book(0, 0, offset, .148, .105, .002, mat)
    book(0, -.052, thickness/2, .148, .004, thickness, mat)
    for x in [-.064, -.06, .061]:
        book(x, -.054, thickness/2, .0014, .0005, thickness-.002, gold)
    z += thickness

# Ruler face is in the same vertical plane as the vessel axis.
block(.245, .027, .007, .084, .051, .014, dark, .003)
block(.245, .021, .015, .08, .033, .004, gold)
block(.245, .002, .105, .052, .004, .21, gold)
for i in range(1, 41):
    length = .019 if i % 10 == 0 else .011 if i % 2 == 0 else .006
    block(.219+length/2, -.0001, i*.005, length, .0002, .001, ink, 0)
    if i % 10 == 0:
        label(.253, -.0002, i*.005, str(5*i), .013, ink)
label(.253, -.0002, .026, "mm", .011, ink)

# Window light crosses the alcove from the upper left.
for kind, pos, energy, size in [("AREA", (-.65, -.86, 1.3), 39, .96),
                               ("SUN", (-1, -.73, .82), 5.5, .068)]:
    bpy.ops.object.light_add(type=kind, location=pos)
    ob = bpy.context.object
    ob.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    ob.data.energy = energy
    ob.data.color = (1, .875, .73)
    if kind == "SUN":
        ob.data.angle = size
    else:
        ob.data.size = size
for i in range(2):
    block(-.56, -.47 + i*.199, .4, .015, .043, 1.1, dark)

# Match vesselShape.framing. 720 mm wide, centred 155 mm above the shelf.
pitch = radians(10)
bpy.ops.object.camera_add(location=(0, -2, .155+2*tan(pitch)), rotation=(pi/2-pitch, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = .72
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 92
root = Path(__file__).resolve().parents[1]
view = root / "_local" / "verification" / "vessel-shelf.webp"
view.parent.mkdir(parents=True, exist_ok=True)
scene.render.filepath = str(view)
bpy.ops.render.render(write_still=True)
# The browser can include the shelf in a canvas download when opened from disk.
payload = b64encode(view.read_bytes()).decode("ascii")
(root / "assets" / "shelf.js").write_text(
    'window.FORMA_SHELF="data:image/webp;base64,' + payload + '"\n', encoding="utf8", newline="\n")
