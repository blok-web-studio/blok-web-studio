import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# a doll's house living room: sofa, lamp, plant, one little table
CL, OAK = dict(rough=.7), '#b57a45'
o = [box(3.9, 1.5, .6, '#efe4d0', .2, at=(0, 0, .22), seg=6, **CL), box(3.9, .55, 1.35, '#efe4d0', .22, at=(0, .55, .4), seg=6, **CL)]
for s in (-1, 1): o += [box(.6, 1.6, 1.05, '#efe4d0', .24, at=(s * 1.9, -.02, .22), seg=6, **CL), cyl(.13, .26, OAK, .04, at=(s * 1.6, -.5, 0), seg=24), cyl(.13, .26, OAK, .04, at=(s * 1.6, .5, 0), seg=24), box(1.55, 1.1, .34, WHITE, .15, at=(s * .79, -.2, .76), seg=5, **CL)]
part('sofa', o)
part('cushion1', [soft(.85, .42, .8, '#d9774a', .5, **CL)]); part('cushion2', [soft(.85, .42, .8, '#6a9a72', .5, **CL)])
part('lamp', [cyl(.5, .16, INK, .06), cyl(.07, 2.6, OAK, .02, at=(0, 0, .1), seg=24), ball(.24, '#ffdf9e', at=(0, 0, 2.72), glow=.95), lathe(rounded([(.36, 1.02), (.78, 0), (.7, 0), (.29, 1.0), (.36, 1.02)], .02, 3), '#f0b063', at=(0, 0, 2.45), rough=.55, glow=.12)])
part('table', [cyl(.8, .18, OAK, .08, at=(0, 0, .62)), cyl(.14, .6, OAK, .03, at=(0, 0, .05), seg=28), cyl(.42, .12, OAK, .05)])
part('cup', [cyl(.17, .3, RED, .05, seg=32), ring(.1, .035, RED, at=(.19, 0, .15), rot=(math.pi / 2, 0, 0), seg=28)])
lf = []
for i in range(7):
    f = extr(leaf(.72, 1.6, .6, 12), .13, ('#4a9560', '#3a7f52')[i % 2], r=.055, seg=4, rough=.45)
    move(f, rot=((20 if i else 0) + (i % 2) * 16, 0, 0), s=1 if i else 1.1); lf.append(move(f, at=(0, 0, .72), rot=(0, 0, i * 60)))
part('plant', [lathe(rounded([(0, 0), (.42, 0), (.55, .85), (0, .85)], .09), '#d9774a', rough=.5), *lf])
export('room')
