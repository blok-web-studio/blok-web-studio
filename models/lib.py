"""Shared modelling helpers. Units match the site's world, z is up, models face -y.

A part is one toy: everything it is made of is joined into one mesh that carries
colour (vertex colour, alpha 1 - glow), roughness and metalness (second uv set)
and its own baked occlusion (first uv set).
"""
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
# Gabarito Black, digits only (OFL), for the error pages: Lot's own 4 and 5 are hard to recognise there
DIGITS = os.path.join(HERE, 'gabarito-digits.ttf')
FONT = os.path.join(HERE, '..', 'public', 'fonts', 'LOT.otf')
RED, IVORY, WHITE, INK, CYAN, GREEN, AMBER = '#d62839', '#f2ede7', '#fffcf6', '#202020', '#12a9cf', '#a7c957', '#f0a63a'
SAND, LINE, WOOD, BLUE, NAVY = '#e4dccf', '#c4bbae', '#a8703d', '#2b5fd0', '#17324a'
GOLD = dict(c='#d6b26a', rough=.28, metal=1)
STEEL = dict(c='#c9ccd0', rough=.3, metal=1)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def lin(c):
    c = c.lstrip('#'); v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]

def finish(bm, c, rough=.38, metal=0., glow=0., at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=35):
    me = bpy.data.meshes.new('m'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return dress(me, c, rough, metal, glow, at, rot, scale, smooth)

def dress(me, c, rough=.38, metal=0., glow=0., at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=35):
    from mathutils import Euler
    me.transform(Matrix.LocRotScale(Vector(at), Euler(rot), Vector(scale)))
    if scale[0] * scale[1] * scale[2] < 0: me.flip_normals()
    for l in list(me.uv_layers): me.uv_layers.remove(l)
    n = len(me.loops)
    col = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); r, g, b = lin(c)
    col.data.foreach_set('color', [r, g, b, 1 - glow] * n)
    me.uv_layers.new(name='ao'); mr = me.uv_layers.new(name='mr'); mr.uv.foreach_set('vector', [rough, metal] * n)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    return o

def bevel(bm, r, seg=4, angle=30):
    if r <= 0: return
    e = [x for x in bm.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > math.radians(angle)]
    bmesh.ops.bevel(bm, geom=e, offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)

def box(w, d, h, c, r=.05, at=(0, 0, 0), seg=0, **k):
    """Box standing on `at` (bottom centre)."""
    seg = seg or (2 if min(w, d, h) < .2 else 4)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    bevel(bm, min(r, w * .49, d * .49, h * .49), seg)
    bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    return finish(bm, c, at=at, **k)

def panel(w, h, t, c, corner=.12, r=.04, at=(0, 0, 0), seg=3, **k):
    """Upright rounded card in the xz plane, front at -y. `at` is its centre."""
    pts = rrect(w, h, corner); return extr(pts, t, c, r=r, at=at, seg=seg, **k)

def rrect(w, h, r, n=6):
    r = min(r, w * .499, h * .499); out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); out.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return out

def extr(pts, t, c, r=.04, at=(0, 0, 0), seg=3, holes=(), smooth=35, **k):
    """Outline in the xz plane pushed out along y, centred on `at`."""
    bm = bmesh.new(); loops = []
    for ring in (pts, *holes):
        vs = [bm.verts.new((x, -t / 2, z)) for x, z in ring]; loops += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    if holes: bmesh.ops.triangle_fill(bm, edges=loops, use_beauty=True, use_dissolve=True)
    else: bm.faces.new([e.verts[0] for e in loops])
    ex = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, vec=(0, t, 0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if r > 0:
        e = [x for x in bm.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > math.radians(50) and abs(x.verts[0].co.y - x.verts[1].co.y) < 1e-5]
        bmesh.ops.bevel(bm, geom=e, offset=min(r, t * .49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return finish(bm, c, at=at, smooth=smooth, **k)

def lathe(prof, c, seg=56, at=(0, 0, 0), **k):
    """Spin a (radius, z) profile. Corners in it stay as drawn, so round them with arc()."""
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-5 else [bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)) for a in (2 * math.pi * i / seg for i in range(seg))])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            q = [a[0]] if len(a) == 1 else [a[i], a[j]]; q += [b[0]] if len(b) == 1 else [b[j], b[i]]
            if len(q) > 2: bm.faces.new(q)
    return finish(bm, c, at=at, **k)

def rounded(prof, r=.05, n=5):
    """Round every inner corner of a profile."""
    out = [prof[0]]
    for p, q, s in zip(prof, prof[1:], prof[2:]):
        P, Q, S = Vector(p), Vector(q), Vector(s); a, b = P - Q, S - Q
        t = min(r, a.length * .48, b.length * .48); A, B = Q + a.normalized() * t, Q + b.normalized() * t
        for i in range(n + 1):
            u = i / n; v = A * (1 - u) ** 2 + Q * 2 * u * (1 - u) + B * u * u; out.append((v.x, v.y))
    return out + [prof[-1]]

def cyl(r, h, c, b=.05, at=(0, 0, 0), seg=0, r2=None, **k):
    r2 = r if r2 is None else r2; seg = seg or max(12, min(56, int(18 + r * 40)))
    return lathe(rounded([(0, 0), (r, 0), (r2, h), (0, h)], b, 4), c, seg=seg, at=at, **k)

def coin(r, t, c, b=.04, at=(0, 0, 0), seg=0, **k):
    """Disc facing the viewer, centred on `at`."""
    o = cyl(r, t, c, b, seg=seg, **k); o.data.transform(Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Translation((0, 0, -t / 2))); return o

def ball(r, c, at=(0, 0, 0), scale=(1, 1, 1), seg=0, **k):
    seg = seg or max(14, min(40, int(20 + r * 34)) // 2 * 2)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg * 5 // 8, radius=r); return finish(bm, c, at=at, scale=scale, smooth=80, **k)

def soft(w, d, h, c, e=.42, at=(0, 0, 0), n=36, wrinkle=0., **k):
    """Pillow: a superellipsoid standing on `at`. Lower e is squarer."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n * 2, v_segments=n, radius=1)
    f = lambda v, q: math.copysign(abs(v) ** q, v)
    for v in bm.verts:
        x, y, z = v.co; ph = math.asin(max(-1, min(1, z))); th = math.atan2(y, x); cp = f(math.cos(ph), e)
        v.co = (f(math.cos(th), e) * cp, f(math.sin(th), e) * cp, f(math.sin(ph), e * 1.35))
        if wrinkle: v.co *= 1 + wrinkle * noise.noise(v.co * 2.3 + Vector(at))
        v.co = (v.co.x * w / 2, v.co.y * d / 2, v.co.z * h / 2 + h / 2)
    return finish(bm, c, at=at, smooth=80, **k)

def tube(pts, r, c, at=(0, 0, 0), closed=False, res=10, taper=None, smooth=80, **k):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True; cu.resolution_u = res
    s = cu.splines.new('NURBS' if len(pts) > 3 else 'POLY'); s.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(s.points, pts)): p.co = (*q, 1); p.radius = taper[i] if taper else 1
    s.use_cyclic_u = closed; s.use_endpoint_u = True; s.order_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return dress(me, c, at=at, smooth=smooth, **k)

def ring(R, r, c, at=(0, 0, 0), rot=(0, 0, 0), arc=1., seg=56, **k):
    n = max(4, int(seg * arc)); pts = [(math.cos(2 * math.pi * arc * i / n) * R, math.sin(2 * math.pi * arc * i / n) * R, 0) for i in range(n + (0 if arc == 1 else 1))]
    return tube(pts, r, c, closed=arc == 1, res=2, at=at, rot=rot, **k)

def ribbed(r, h, c, n=36, depth=.03, at=(0, 0, 0), **k):
    """Knurled cap standing on `at`."""
    pts = [((r - depth * .5 + depth * .5 * math.cos(2 * math.pi * i / 5)) , i) for i in range(n * 5)]
    ring2 = [(math.cos(2 * math.pi * i / (n * 5)) * p, math.sin(2 * math.pi * i / (n * 5)) * p) for p, i in pts]
    o = extr(ring2, h, c, r=min(.05, h * .3), seg=3, smooth=60, **k)
    o.data.transform(Matrix.Translation(Vector(at) + Vector((0, 0, h / 2))) @ Matrix.Rotation(math.radians(90), 4, 'X')); return o

def text(s, size, t, c, r=.02, at=(0, 0, 0), font=FONT, align='CENTER', bevel=2, res=10, **k):
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = s; cu.font = bpy.data.fonts.load(font, check_existing=True); cu.size = size; cu.align_x = align
    cu.extrude = max(.001, t / 2 - r); cu.bevel_depth = r; cu.bevel_resolution = bevel; cu.offset = -r; cu.resolution_u = res
    o = bpy.data.objects.new('x', cu); bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    me.transform(Matrix.Rotation(math.radians(90), 4, 'X')); return dress(me, c, at=at, **k)

def move(o, at=(0, 0, 0), rot=(0, 0, 0), s=1.):
    from mathutils import Euler
    for q in (o if isinstance(o, (list, tuple)) else [o]): q.data.transform(Matrix.LocRotScale(Vector(at), Euler([math.radians(a) for a in rot]), Vector((s, s, s))))
    return o

def leaf(w, h, tip=.62, n=9):
    """Outline of a leaf standing on the origin, widest at `tip` of its height."""
    f = lambda t: w / 2 * math.sin(math.pi * t ** (math.log(.5) / math.log(tip))) ** .85
    r = [(f(i / n), h * i / n) for i in range(1, n)]
    return [(.012, 0), *r, (0, h), *[(-x, z) for x, z in reversed(r)], (-.012, 0)]

PARTS = []
def part(name, objs, at=(0, 0, 0), rot=(0, 0, 0), origin='bottom'):
    """Join pieces into one toy. Its origin is the centre of its own bounds, so it tumbles naturally."""
    objs = [q for o in objs for q in (o if isinstance(o, (list, tuple)) else [o])]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    m = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 60
    bpy.ops.object.modifier_apply(modifier='wn')
    vs = [v.co for v in o.data.vertices]; lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)]); c = (lo + hi) / 2
    o.data.transform(Matrix.Translation(-c))
    from mathutils import Euler
    R = Euler([math.radians(a) for a in rot]); o.rotation_euler = R; o.location = Vector(at) + R.to_matrix() @ c
    PARTS.append(o); return o

def tris(): return sum(len(p.vertices) - 2 for o in PARTS for p in o.data.polygons)

def export(name, size=1024, samples=40, dist=.7):
    out = os.path.join(HERE, '..', 'public', 'models'); sc = bpy.context.scene
    bpy.ops.object.select_all(action='DESELECT')
    seen, uniq = set(), []
    for o in PARTS:
        if o.data.name not in seen: seen.add(o.data.name); uniq.append(o)
    for o in uniq: o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['ao']
    bpy.context.view_layer.objects.active = uniq[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0025, area_weight=.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('ao', size, size, float_buffer=False); img.colorspace_settings.name = 'Non-Color'; img.generated_color = (1, 1, 1, 1)
    mat = bpy.data.materials.new('toy'); mat.use_nodes = True; nd = mat.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = img; mat.node_tree.nodes.active = nd
    for o in uniq: o.data.materials.clear(); o.data.materials.append(mat); [setattr(p, 'material_index', 0) for p in o.data.polygons]
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('THREADS', 4))
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dist
    sc.render.bake.margin = 3; sc.render.bake.use_clear = False
    for o in PARTS: o.hide_render = True
    for o in uniq:
        o.hide_render = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', use_clear=False); o.hide_render = True
    img.filepath_raw = os.path.join(os.environ.get('RAW', '/tmp'), name + '-ao.png'); img.file_format = 'PNG'; img.save()
    for o in uniq: o.data.materials.clear()
    bpy.ops.object.select_all(action='DESELECT')
    for o in PARTS: o.hide_render = False; o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.environ.get('RAW', '/tmp'), name + '.glb'), export_format='GLB', use_selection=True, export_apply=False,
        export_materials='NONE', export_vertex_color='NAME', export_vertex_color_name='col', export_texcoords=True, export_normals=True, export_animations=False, export_yup=True)
    print('BUILT', name, len(PARTS), 'parts', tris(), 'tris')
