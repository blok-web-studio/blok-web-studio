import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# music for an app that follows it: two notes cut like enamel toys, and the peg stand its level pucks slide on
LT, DK = '#c8f135', '#2b3012'
def placed(x): return move(ball(.5, LT, scale=(1.4, .8, 1), rough=.22, glow=.12), at=(x, 0, .55), rot=(0, -22, 0))
def stem(x, z0, z1, r=.115): return cyl(r, z1 - z0, LT, .05, at=(x, 0, z0), seg=36, rough=.22, glow=.12)
def curve(p, q, r, s, n=14): return [tuple((1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d for a, b, c, d in zip(p, q, r, s)) for u in (i / n for i in range(n + 1))]
# the flag swings out of the stem, swells and comes back to a point
outer = curve((.47, 3.3), (.62, 2.55), (1.75, 2.35), (1.28, 1.2)); inner = curve((1.2, 1.2), (1.42, 1.9), (.95, 2.1), (.47, 2.3))
part('note', [placed(0), stem(.56, .62, 3.36), extr([*outer, *inner], .3, LT, r=.1, seg=6, smooth=60, rough=.22, glow=.12)])
beam = lambda z, h: extr([(.46, z), (2.68, z + .3), (2.68, z + .3 + h), (.46, z + h)], .4, LT, r=.12, seg=6, rough=.22, glow=.12)
part('pair', [placed(0), placed(2.0), stem(.56, .62, 3.0), stem(2.56, .62, 3.3), beam(2.72, .52)])
part('stand', [box(3.9, .95, .3, '#202318', .1, seg=5, rough=.4), *[cyl(.07, 2.75, '#8d9478', .03, at=(-1.5 + i * .75, 0, .28), seg=20, rough=.3, metal=.8) for i in range(5)]])
part('puck', [lathe(rounded([(.1, 0), (.31, 0), (.31, .34), (.1, .34), (.1, 0)], .09, 6), '#ffffff', seg=40, rough=.28)])
export('note')
