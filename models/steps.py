import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# one prop for each step: envelope, laptop, ticked list, flag
o = [extr(rrect(2.3, 1.55, .13), .26, IVORY, r=.07, at=(0, 0, .8), seg=5, rough=.5), extr([(-1.05, .7), (1.05, .7), (.1, -.12), (-.1, -.12)], .09, '#e2d8c9', r=.035, at=(0, -.15, .84), rough=.5), coin(.24, .1, RED, .04, at=(0, -.23, .74), rough=.3), coin(.15, .04, '#b81c2b', .012, at=(0, -.285, .74)), panel(.0 + .36, .42, .05, RED, .04, .015, at=(.0, .15, .8))]
part('envelope', o)
o = [box(2.7, 1.75, .17, '#d9dcde', .07, rough=.32, metal=.5), box(2.35, .85, .03, '#23272a', .02, at=(0, .28, .155)), panel(.0 + .9, .5, .02, '#c3c7ca', .06, .005, at=(0, 0, 0))]
move(o[2], rot=(-90, 0, 0)); move(o[2], at=(0, -.52, .17))
for r in range(3): o += [box(.17, .19, .045, '#3a4044', .02, at=(-1.0 + i * .2, .54 - r * .25, .175), seg=1) for i in range(11)]
sc = [extr(rrect(2.7, 1.85, .14), .12, '#d9dcde', r=.045, at=(0, 0, .95), seg=4, rough=.32, metal=.5), panel(2.5, 1.62, .03, '#fdfaf3', .08, .01, at=(0, -.065, .96), rough=.3), panel(2.3, .72, .05, RED, .08, .015, at=(0, -.09, 1.33)), coin(.2, .05, IVORY, .02, at=(.72, -.13, 1.33)), box(.8, .04, .1, IVORY, .03, at=(-.6, -.12, 1.4)), box(.5, .04, .1, IVORY, .03, at=(-.75, -.12, 1.2))] + [panel(.68, .5, .05, c, .07, .015, at=(-.8 + i * .8, -.09, .6)) for i, c in enumerate((CYAN, GREEN, AMBER))]
move(sc, rot=(-12, 0, 0)); move(sc, at=(0, .85, .1)); part('laptop', o + sc)
o = [extr(rrect(1.7, 2.2, .16), .18, WOOD, r=.05, at=(0, 0, 1.12), rough=.5), panel(1.48, 1.92, .05, WHITE, .07, .012, at=(0, -.11, 1.06), rough=.6), panel(.7, .26, .16, '#c9ccd0', .08, .03, at=(0, -.12, 2.16), metal=1, rough=.28)]
for i in range(3):
    zz = 1.6 - i * .52; o += [panel(.32, .32, .08, GREEN if i < 2 else '#e4dccf', .07, .02, at=(-.45, -.15, zz)), box(.7, .05, .09, LINE, .03, at=(.25, -.15, zz + .02)), box(.45, .05, .07, LINE, .03, at=(.12, -.15, zz - .12))]
    if i < 2: o.append(tube([(-.54, -.21, zz), (-.47, -.21, zz - .08), (-.34, -.21, zz + .1)], .03, IVORY))
part('list', o)
n = 26
bm = bmesh.new(); rows = []
for j in range(9): rows.append([bm.verts.new((1.7 * i / n, .16 * math.sin(i / n * 7) * (i / n) ** .6, .95 * j / 8)) for i in range(n + 1)])
for a, b in zip(rows, rows[1:]):
    for i in range(n): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
g = bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=.07)
fl = finish(bm, RED, at=(.06, 0, 1.75), rough=.55, smooth=60)
part('flag', [lathe(rounded([(0, 0), (.5, 0), (.42, .2), (.16, .28), (0, .28)], .06), INK), cyl(.055, 2.75, IVORY, .02, at=(0, 0, .1), seg=20, rough=.3), ball(.12, AMBER, at=(0, 0, 2.92), rough=.2), fl])
export('steps')
