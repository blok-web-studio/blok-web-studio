import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# DEWEN's vessel shapes: a solid part (liquid, cap, collar) and its glass, which the site draws with its own material
CAP = dict(c='#1b2620', rough=.38)
def prof(r, h, sh, neck, foot, lip=.12):
    p = [(0, 0), (r - foot, 0)] + [(r - foot + math.sin(a) * foot, foot - math.cos(a) * foot) for a in (math.pi / 2 * i / 6 for i in range(7))]
    sy = h - sh * r * 1.4
    p += [(neck + (r - neck) * math.cos(a), sy + math.sin(a) * sh * r * 1.4) for a in (math.pi / 2 * i / 14 for i in range(15))]
    return p + [(neck, h + lip), (neck - .03, h + lip + .012)]
def liquid(r, base, top, core, glow=.22):
    q = r * .955
    return lathe(rounded([(0, base), (q, base), (q, top + .03), (q - .02, top), (0, top)], .035, 4), core, seg=64, rough=.16, glow=glow)
def glassy(name, r, h, sh, neck, foot, base):
    part(name + '_glass', [lathe(prof(r, h, sh, neck, foot), '#ffffff', seg=72), lathe(rounded([(0, .012), (r - foot * .7, .012), (r - foot * .5, base), (0, base)], .04, 4), '#ffffff', seg=64), ring(neck, .022, '#ffffff', at=(0, 0, h + .12))])
def vessel(name, objs): part(name, objs)
# dropper
r, h = .46, 1.2
vessel('dropper', [liquid(r, .14, h * .62, '#e9b13e'), cyl(.2, .1, GOLD['c'], .02, at=(0, 0, h + .1), rough=.24, metal=1), ribbed(.195, .24, at=(0, 0, h + .19), **CAP), lathe(rounded([(0, 0), (.13, 0), (.16, .22), (.12, .42), (.07, .5), (0, .51)], .07, 6), CAP['c'], seg=40, at=(0, 0, h + .42), rough=.45), cyl(.035, .95, '#f3e3b8', .01, at=(0, 0, .22), r2=.045, seg=18, rough=.1)])
glassy('dropper', r, h, .3, .17, .06, .14)
# pump
r, h = .52, 1.55
vessel('pump', [liquid(r, .14, h * .66, '#8a5cf0'), cyl(.21, .11, GOLD['c'], .02, at=(0, 0, h + .1), rough=.24, metal=1), ribbed(.205, .16, at=(0, 0, h + .2), **CAP), cyl(.065, .24, GOLD['c'], .01, at=(0, 0, h + .34), rough=.24, metal=1), lathe(rounded([(0, 0), (.16, 0), (.18, .12), (.1, .17), (0, .17)], .04, 5), CAP['c'], seg=40, at=(0, 0, h + .55), rough=.35), tube([(0, 0, h + .64), (.25, 0, h + .65), (.4, 0, h + .62), (.43, 0, h + .55)], .055, CAP['c'], rough=.35), cyl(.022, 1.2, '#e9defa', .005, at=(0, 0, .2), seg=12)])
glassy('pump', r, h, .26, .17, .06, .14)
# jar
r, h = .82, .72
top = h * .82; q = (r - .06) * .97
vessel('jar', [lathe([(0, .16), (q, .16), (q, top)] + [(q * (1 - t), top + .035 * math.sin(t * math.pi) + .03 * math.sin(t * 9) * (1 - t)) for t in (i / 14 for i in range(1, 15))], '#dff3e2', seg=64, rough=.5), cyl(.8, .06, GOLD['c'], .015, at=(0, 0, h + .13), rough=.24, metal=1), ribbed(.805, .27, n=64, depth=.025, at=(0, 0, h + .19), **CAP)])
glassy('jar', r, h, .1, .76, .12, .16)
# airless
r, h = .38, 1.75
vessel('airless', [liquid(r, .14, h * .8, '#f08a78'), cyl(.385, .07, GOLD['c'], .015, at=(0, 0, h + .11), rough=.24, metal=1), ribbed(.375, .44, n=48, depth=.02, at=(0, 0, h + .18), **CAP), lathe([(.37 * math.cos(a), .11 * math.sin(a)) for a in (math.pi / 2 * i / 10 for i in range(11))], CAP['c'], seg=48, at=(0, 0, h + .61), rough=.38)])
glassy('airless', r, h, .08, .34, .05, .14)
# a stone to stand on, and two sprigs
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
for v in bm.verts:
    x, y, z = v.co; k = 1 + .08 * noise.noise(v.co * 1.6); v.co = (x * 3.5 * k, y * 1.15 * k, (min(z, .55) if z > 0 else max(z, -.6)) * .62 + (.03 * noise.noise(v.co * 5) if abs(z) < .5 else 0))
part('stone', [finish(bm, '#27463a', rough=.72, smooth=60)])
def sprig(name, flip):
    o = [tube([(0, 0, 0), (.1, 0, .7), (.35, 0, 1.4), (.8, 0, 1.95)], .03, '#3c6b4e', taper=[1, .9, .7, .4])]
    for i in range(9):
        t = .15 + i * .1; x = .8 * t * t; z = 2 * t - .05; f = extr(leaf(.24, .62, .5), .035, ('#7fcf9b', '#4f9e72')[i % 2], r=.015, rough=.35)
        move(f, rot=(24 * (1 if i % 2 else -1), (68 if i % 2 else -52) + t * 25, 0), s=1.05 - t * .35); o.append(move(f, at=(x, 0, z)))
    part(name, o); move(PARTS[-1], s=1) if not flip else [PARTS[-1].data.transform(Matrix.Scale(-1, 4, (1, 0, 0))), PARTS[-1].data.flip_normals()]
sprig('sprig1', False); sprig('sprig2', True)
export('vessels')
