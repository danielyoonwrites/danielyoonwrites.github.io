# Draws the app's typewriter in 3D, with Blender (free, blender.org), and saves the pictures the app uses.
# It's our own drawing: no photo, no brand, nobody's license. The website never runs this file.
#
#   python3 -m venv /tmp/bl && /tmp/bl/bin/pip install bpy pillow      (once: Blender as a Python package)
#   /tmp/bl/bin/python art/typewriter.py /tmp/try                      (all of them, about 8 minutes)
#   /tmp/bl/bin/python art/typewriter.py /tmp/try cover-red 40         (one of them, 40% size, to try something)
# Then copy the .webp files into images/ and the icon-….png files into icons/, and build the app.
#
# Lengths are in centimeters. x goes right, y goes away from you, z goes up.
import bpy, bmesh, math, os, sys
import numpy as np
from PIL import Image
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__))

PAINTS = {  # paint, keys, letters on the keys
    'red': ('#d8402f', '#f6f1e4', '#2a1512'),
    'blue': ('#3a5fc4', '#f3f3ee', '#14204a'),
    'yellow': ('#f2b632', '#2b2118', '#f7f1e2'),
}
# name: (paint, at night?, the whole machine, just the roller, or the wide roller for a computer)
PICTURES = {'cover-red': ('red', 0, 'cover'), 'cover-red-night': ('red', 1, 'cover'), 'icon': ('red', 0, 'icon'),
            **{f'{w}-{p}{"-night" * n}': (p, n, w) for w in ('roller', 'wide') for p in PAINTS for n in (0, 1)}}
WIDE = 38.0                 # how much of the desk the picture shows, side to side
TILT = math.radians(37)     # how far down the camera looks. The paper leans back just as far, so it's a true rectangle.
PAPER = 21.6
LONGER = 14.4              # the wide roller is this much longer, and so is its paper

def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def material(name, color, rough=.4, metal=0, coat=0):
    m = bpy.data.materials.new(name); b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    for k, v in (('Base Color', rgb(color)), ('Roughness', rough), ('Metallic', metal), ('Coat Weight', coat), ('Coat Roughness', .08)): b.inputs[k].default_value = v
    return m
def solid(name, me, m, width=0, seg=4):
    o = link(bpy.data.objects.new(name, me)); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if width:
        b = o.modifiers.new('b', 'BEVEL'); b.width = width; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def prism(prof, x0, x1, m, width=.3, seg=6):
    "A side view (y, z), stretched from x0 to x1."
    n = len(prof); me = bpy.data.meshes.new('prism')
    me.from_pydata([(x0, y, z) for y, z in prof] + [(x1, y, z) for y, z in prof], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return solid('prism', me, m, width, seg)
def box(at, size, m, width=.1, seg=4, turn=(0, 0, 0)):
    x, y, z = [a / 2 for a in size]; me = bpy.data.meshes.new('box')
    me.from_pydata([(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = solid('box', me, m, width, seg); o.location = at; o.rotation_euler = turn; return o
def rod(at, r, long, m, across=False, width=.05, seg=3, sides=64, turn=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r, depth=long); me = bpy.data.meshes.new('rod'); bm.to_mesh(me); bm.free()
    o = solid('rod', me, m, width, seg); o.location = at; o.rotation_euler = (0, math.pi / 2, 0) if across else turn; return o
def lamp(at, to, size, power, color='#ffffff'):
    d = bpy.data.lights.new('lamp', 'AREA'); d.size = size; d.energy = power; d.color = rgb(color)[:3]
    o = link(bpy.data.objects.new('lamp', d)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()

def machine(paint, keys, letters, sheet, ticks, more):
    e = more / 2; half = PAPER / 2 + e
    P = material('paint', paint, .32, 0, .6); K = material('key', keys, .42, 0, .15); L = material('letter', letters, .5); C = material('chrome', '#d9dcdc', .16, 1)
    D = material('dark', '#15191a', .55); R = material('rubber', '#1b1d1e', .62); S = material('sheet', sheet, .95); M = material('steel', '#8d9495', .35, 1); F = material('scale', '#d5d8d6', .6, .25)
    X = 15.2 + e
    # The shell: two cheeks, a front lip and a hood with an opening in the middle.
    side = [(0, .4), (0, 2.0), (1.2, 3.0), (13.2, 7.4), (15.6, 9.9), (20.6, 10.4), (26, 9.4), (28, 6), (28, .4)]
    for s in (-1, 1): prism(side, s * X, s * (X - 2.1), P, .55, 8)
    prism([(0, .4), (0, 1.75), (1.0, 2.5), (2.2, 2.5), (2.2, .4)], -X + 2.0, X - 2.0, P, .4)
    hood = [(11.6, 5.2), (13.4, 7.5), (15.7, 9.75), (18.0, 10.0), (18.0, 5.2)]
    prism(hood, -X + 2.04, -4.2, P, .35); prism(hood, 4.2, X - 2.04, P, .35); prism([(11.6, 5.2), (13.4, 7.5), (14.3, 8.35), (14.8, 5.2)], -4.2, 4.2, P, .3, 5)
    box((0, 14, .8), (2 * X - 3, 27, .8), D); prism([(1.8, .8), (1.8, 1.0), (12.4, 4.6), (12.4, .8)], -X + 2, X - 2, D, .02, 1)
    # The letters' arms, in the opening, and a blank name plate.
    box((0, 16.6, 6.2), (8.4, 3.4, .3), D, .02)
    for i in range(29):
        a = math.radians(-62 + 124 * i / 28); box((math.sin(a) * 3.7, 15.0 + math.cos(a) * 1.6, 8.0 - (.5 - math.cos(a) * .5) * 2.2), (.10, 1.9, .16), M, .02, 2, (math.radians(8), 0, -a * .8))
    box((-9.3, 14.5, 8.75), (4.0, .06, .62), C, .03, 2, (math.radians(-45), 0, 0))
    # The keys: ringed round ones, and plain wide ones at the ends of each row.
    font = bpy.data.fonts.load(os.path.join(HERE, 'keys.ttf')); lean = (math.radians(7), 0, 0)
    def wide(x, y, z, w): rod((x, y, z - .75), .16, 1.5, M, sides=16); box((x, y, z), (w, 1.42, .42), K, .2, 5, lean)
    ends = [((-11.45, 1.5), (11.25, 2.0)), ((-10.9, 1.9), (11.0, 1.9)), ((-10.6, 2.3), (11.3, 1.7)), ((-10.0, 2.6), (11.0, 2.3))]
    for r, (row, start) in enumerate([('23456789-=', 0), ('QWERTYUIOP', .95), ('ASDFGHJKL;', 1.45), ('ZXCVBNM,.', 2.4)]):
        y = 10.25 - r * 1.98; z = 5.6 - r * .92
        for i, ch in enumerate(row):
            x = -9.55 + start + i * 1.93
            rod((x, y, z - .75), .16, 1.5, M, sides=16); rod((x, y, z - .02), .79, .34, C, width=.06, turn=lean); rod((x, y, z + .03), .725, .36, K, width=.09, seg=4, turn=lean)
            t = bpy.data.curves.new('t', 'FONT'); t.body = ch; t.font = font; t.size = .98; t.align_x = t.align_y = 'CENTER'; t.extrude = .004; t.materials.append(L)
            o = link(bpy.data.objects.new('t', t)); o.location = (x, y, z + .222); o.rotation_euler = lean
        for x, w in ends[r]: wide(x, y, z, w)
    box((0, 2.95, 2.62), (12.6, 1.3, .55), K, .24, 6, lean)
    # The carriage: the roller, its knobs, the return lever, the scale, and the bar that holds the paper down.
    cy, cz, cr = 20.2, 10.9, 1.75
    rod((0, cy, cz), cr, 27.2 + more, R, True, .12, 3, 96)
    for s in (-1, 1): rod((s * (13.9 + e), cy, cz), 1.2, .7, C, True, .1); rod((s * (15.6 + e), cy, cz), 1.62, 2.3, R, True, .22, 4, 28); box((s * (13.3 + e), cy + .4, cz - .3), (.5, 4.6, 3.6), P, .35, 6)
    box((0, cy + 3.1, cz - 1.6), (28 + more, 2.2, 2.2), P, .5, 6)
    scale = box((0, cy - 2.1, cz - .95), (26.4 + more, .12, .95), F, .03, 2, (math.radians(-28), 0, 0))
    if ticks:
        for i in range(66): box((-12.35 + i * .38, cy - 2.19, cz - .80), (.035, .03, .5 if i % 5 == 0 else .28), D, 0, 1, (math.radians(-28), 0, 0))
    out = (-math.cos(TILT), math.sin(TILT)); up = (math.sin(TILT), math.cos(TILT)); q = cr + .03; meet = Vector((0, cy + out[0] * q, cz + out[1] * q))
    v = []
    for i in range(13): a = -1.5 * (1 - i / 12); v += [(x, cy - q * math.cos(TILT + a), cz + q * math.sin(TILT + a)) for x in (-half, half)]
    v += [(x, meet.y + up[0] * 60, meet.z + up[1] * 60) for x in (-half, half)]
    me = bpy.data.meshes.new('sheet'); me.from_pydata(v, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(13)]); solid('sheet', me, S)
    by, bz = cy + out[0] * (cr + .42) + up[0], cz + out[1] * (cr + .42) + up[1]
    rod((0, by, bz), .13, 25.6 + more, C, True, .02, 2, 24)
    for s in (-1, 1): rod((s * (6.6 + e * .7), by, bz), .42, 1.3, R, True, .1, 3, 40); box((s * (12.75 + e), by + .9, bz - .55), (.16, 2.3, .42), C, .06, 3, (math.radians(-28), 0, 0))
    box((-16.6 - e, cy - 2.4, cz + 1.9), (.5, 5.6, .28), C, .13, 4, (math.radians(18), 0, math.radians(24)))
    return meet, Vector((0, *up)), Vector((0, by, bz)), scale

def draw(name, folder, size=100):
    paint, night, what = PICTURES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    meet, up, bail, scale = machine(*PAINTS[paint], '#7c848c' if night else '#ffffff', what in ('cover', 'icon'), LONGER * (what == 'wide'))
    # The desk only catches the shadow, so the picture can lie on any color.
    me = bpy.data.meshes.new('desk'); me.from_pydata([(-150, -80, 0), (150, -80, 0), (150, 90, 0), (-150, 90, 0)], [], [(0, 1, 2, 3)]); solid('desk', me, material('desk', '#ffffff', .9)).is_shadow_catcher = True
    k = .34 if night else 1
    lamp((-38, -8, 58), (0, 12, 6), 26, 26000 * k, '#ffe9cf' if night else '#fff6ea'); lamp((46, -20, 34), (0, 12, 6), 40, 9000 * k, '#f2f6ff'); lamp((0, -46, 60), (0, 24, 30), 30, 7000 * k); lamp((0, 30, 70), (0, 14, 6), 30, 9000 * k)
    w = s.world = bpy.data.worlds.new('w'); b = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = .34 * k
    # The size in pixels, and how much shows above and below the place where the paper meets the roller.
    wide, over, under, px = {'cover': (WIDE, 2.4, 25.2, 1400), 'roller': (WIDE, 2.4, 3.0, 1520), 'wide': (WIDE + LONGER, 2.4, 3.0, 2160), 'icon': (41, 13, 28, 512)}[what]
    cam = bpy.data.cameras.new('c'); cam.lens = 135; cam.sensor_fit = 'HORIZONTAL'; cam.clip_end = 2000; o = link(bpy.data.objects.new('c', cam)); s.camera = o
    ahead = Vector((0, math.cos(TILT), -math.sin(TILT))); o.location = meet + up * ((over - under) / 2) - ahead * (wide * 135 / 36); o.rotation_euler = ahead.to_track_quat('-Z', 'Y').to_euler()
    r = s.render; r.engine = 'CYCLES'; r.film_transparent = True; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.view_settings.view_transform = 'Khronos PBR Neutral'
    r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('T', os.cpu_count())); r.resolution_x = px; r.resolution_y = round(px * (over + under) / wide); r.resolution_percentage = size
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = os.path.abspath(os.path.join(folder, f'{name}.png')); os.makedirs(folder, exist_ok=True); bpy.ops.render.render(write_still=True)
    # Where things are in the picture, for style.css: parts of the width from the left, parts of the height from the top.
    at = lambda v: [round(a, 4) for a in world_to_camera_view(s, o, v)][:2]
    pw = Vector((PAPER / 2 + LONGER / 2 * (what == 'wide'), 0, 0)); low = scale.matrix_world @ Vector((0, -.06, -.475)); high = scale.matrix_world @ Vector((0, -.06, .475))
    print('PLACES', name, dict(paper=(at(meet - pw)[0], at(meet + pw)[0]), bar=round(1 - at(bail)[1], 4), meet=round(1 - at(meet)[1], 4), scale=(round(1 - at(high)[1], 4), round(1 - at(low)[1], 4))))

def pack(name, folder):
    "Makes the picture small enough for a phone. The icon goes on the red set, in the two sizes a phone asks for."
    png = os.path.join(folder, f'{name}.png'); dots = np.array(Image.open(png).convert('RGBA')).astype(float)
    # The shadow on the desk: softer, and gone by the sides of the picture, so no edge shows on a wide screen.
    shadow = (dots[..., :3].max(2) < 8) & (dots[..., 3] < 250); x = np.linspace(0, 1, dots.shape[1]); side = .1565 if name.startswith('wide') else .2158
    dots[..., 3] = np.where(shadow, dots[..., 3] * .7 * np.clip(np.minimum(x, 1 - x) / side, 0, 1), dots[..., 3]); picture = Image.fromarray(dots.round().astype('uint8'))
    if name == 'icon':
        back = Image.new('RGBA', picture.size, '#F3A898'); back.alpha_composite(picture)
        for px in (512, 192): back.convert('RGB').resize((px, px), Image.LANCZOS).quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(folder, f'icon-{px}.png'), optimize=True)
    else: picture.save(os.path.join(folder, f'{name}.webp'), quality=80, alpha_quality=80, method=6)

if __name__ == '__main__':
    folder, which, size = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '', int(sys.argv[3]) if len(sys.argv) > 3 else 100
    for name in ([which] if which else PICTURES): draw(name, folder, size); pack(name, folder)
