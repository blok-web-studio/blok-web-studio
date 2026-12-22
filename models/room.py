import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
CL, OAK = dict(rough=.92), dict(c=WOOD, rough=.5)
part('rug', [extr([(math.cos(a) * 3.9, math.sin(a) * 1.75) for a in (2 * math.pi * i / 72 for i in range(72))], .07, '#e9ddc8', r=.03, rough=.95), extr([(math.cos(a) * 3.45, math.sin(a) * 1.5) for a in (2 * math.pi * i / 72 for i in range(72))], .02, '#c96f4a', r=.005, at=(0, -.045, 0), rough=.95), extr([(math.cos(a) * 3.2, math.sin(a) * 1.36) for a in (2 * math.pi * i / 72 for i in range(72))], .03, '#e9ddc8', r=.005, at=(0, -.05, 0), rough=.95)], rot=(-90, 0, 0))
# sofa
o = [box(3.7, 1.35, .3, '#e6dac5', .11, at=(0, 0, .3), **CL)]
for x in (-.82, .82): o += [soft(1.62, 1.25, .46, '#f3eadb', .3, at=(x, -.12, .55), **CL), move(soft(1.55, .42, 1.0, '#f3eadb', .36, wrinkle=.015, **CL), at=(x, .4, .86), rot=(-9, 0, 0))]
o += [box(3.7, .32, 1.2, '#e6dac5', .14, at=(0, .62, .3), **CL)]
for s in (-1, 1): o += [soft(.42, 1.42, 1.0, '#e6dac5', .3, at=(s * 1.86, 0, .26), **CL)]
for x in (-1.6, 1.6):
    for y in (-.5, .5): o.append(cyl(.055, .34, OAK['c'], .015, at=(x, y, 0), r2=.08, seg=16, rough=.5))
part('sofa', o)
part('cushion1', [soft(.78, .3, .74, '#c96f4a', .5, wrinkle=.03, **CL)]); part('cushion2', [soft(.7, .28, .66, '#5f7a63', .5, wrinkle=.03, **CL)])
# armchair
o = [soft(1.25, 1.2, .42, '#d98e4f', .34, at=(0, -.05, .52), **CL), move(soft(1.3, .42, 1.25, '#d98e4f', .4, **CL), at=(0, .5, .62), rot=(-12, 0, 0))]
for s in (-1, 1): o += [box(.12, 1.15, .1, OAK['c'], .045, at=(s * .72, 0, .98), rough=.5), tube([(s * .72, -.5, 0), (s * .72, -.46, .5), (s * .72, -.42, 1.0)], .05, OAK['c'], rough=.5), tube([(s * .72, .68, 0), (s * .72, .55, .5), (s * .72, .42, 1.0)], .05, OAK['c'], rough=.5)]
o += [box(1.44, .09, .1, OAK['c'], .035, at=(0, -.44, .42), rough=.5), box(1.44, .09, .1, OAK['c'], .035, at=(0, .5, .42), rough=.5)]
part('chair', o)
# arc lamp
o = [cyl(.46, .12, '#2b2622', .04, rough=.35), tube([(0, 0, .1), (0, 0, 1.6), (.02, 0, 3.0), (-.55, 0, 3.75), (-1.15, 0, 3.55)], .04, '#c79a52', metal=1, rough=.28), cyl(.03, .3, '#2b2622', .01, at=(-1.15, 0, 3.28), seg=12)]
o += [lathe(rounded([(.1, .55), (.38, .42), (.62, .06), (.63, 0), (.58, .02), (.35, .38), (.09, .5)], .04, 4), '#2b2622', at=(-1.15, 0, 2.8), rough=.45), ball(.19, '#ffdf9e', at=(-1.15, 0, 2.95), glow=.95)]
part('lamp', o)
# coffee table with books and a cup
o = [extr([(math.cos(a) * 1.05, math.sin(a) * .68) for a in (2 * math.pi * i / 64 for i in range(64))], .11, OAK['c'], r=.045, rough=.42)]; move(o[0], rot=(-90, 0, 0)); move(o[0], at=(0, 0, .72))
for x, y in ((-.6, -.3), (.6, -.3), (-.6, .3), (.6, .3)): o.append(tube([(x, y, .68), (x * 1.18, y * 1.25, 0)], .05, OAK['c'], taper=[1.1, .7], rough=.5))
part('table', o)
part('books', [box(.6, .42, .1, '#5f7a63', .025), box(.52, .38, .09, '#f0e4cf', .02, at=(.02, .01, .1)), box(.46, .34, .08, '#c96f4a', .02, at=(-.02, 0, .19))])
part('cup', [lathe(rounded([(0, 0), (.09, 0), (.13, .2), (.11, .2), (.085, .04), (0, .04)], .015), IVORY, seg=32, rough=.25), ring(.06, .018, IVORY, at=(.14, 0, .11), rot=(math.pi / 2, 0, 0), seg=28), cyl(.105, .01, '#4a2c1c', .002, at=(0, 0, .15), seg=28)])
# tall plant
lf = []
for i in range(11):
    a = i * 137.5; t = 18 + (i % 4) * 14; h = 1.5 + (i % 3) * .35
    f = extr(leaf(.5, 1.55, .66, 12), .04, ('#4f8a5b', '#3d7549', '#6aa56a')[i % 3], r=.015, rough=.42)
    bm = bmesh.new(); bm.from_mesh(f.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > .15], cuts=2)
    for v in bm.verts: v.co.y -= .22 * (v.co.z / 1.5) ** 2 + (-.5 * abs(v.co.x))
    bm.to_mesh(f.data); bm.free(); move(f, rot=(t, 0, 0), s=h / 1.55); lf.append(move(f, at=(0, 0, .72), rot=(0, 0, a)))
part('plant', [lathe(rounded([(0, 0), (.36, 0), (.46, .78), (.4, .78), (.38, .66), (0, .66)], .06), '#e9ddc8', rough=.7), ring(.43, .025, '#c96f4a', at=(0, 0, .42)), cyl(.38, .03, '#4a3526', .01, at=(0, 0, .65), rough=.95), *lf])
export('room')
