import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# a toy sailing boat, the sea it is on and a sun. They come out of a page once it gets its 3D
def curve(p, q, r, n=10): return [((1 - u) ** 2 * p[0] + 2 * (1 - u) * u * q[0] + u * u * r[0], (1 - u) ** 2 * p[1] + 2 * (1 - u) * u * q[1] + u * u * r[1]) for u in (i / n for i in range(n + 1))]
hull = [(-.92, .5), *curve((-.86, .38), (-.7, 0), (-.34, 0)), *curve((.4, 0), (.86, .02), (1.08, .5))]
main = [*curve((.0, .74), (.0, 1.4), (-.02, 2.2), 8), *curve((-.16, 2.1), (-.86, 1.5), (-.92, .74), 12)]
jib = [(.2, .78), *curve((.2, 1.9), (.75, 1.45), (.9, .78), 12)]
part('boat', [extr(hull, .62, RED, r=.13, seg=6, rough=.24), extr([(-.84, .46), (.98, .46), (1.04, .58), (-.88, .58)], .5, IVORY, r=.05, rough=.35),
    cyl(.05, 1.95, WOOD, .02, at=(.1, 0, .5)), extr(main, .13, IVORY, r=.055, seg=5, at=(0, 0, 0), rough=.4), extr(jib, .13, AMBER, r=.055, seg=5, rough=.4),
    extr([(.12, 2.3), (.12, 2.52), (.44, 2.41)], .06, RED, r=.02, rough=.35)])
def sea(w, h, n, phase, c, y, z):
    top = [(w / 2 - w * i / 72, h + .085 * math.cos(2 * math.pi * n * i / 72 + phase)) for i in range(73)]
    return extr([(-w / 2, 0), (w / 2, 0), *top], .24, c, r=.06, seg=4, at=(0, y, z), rough=.3, smooth=50)
part('sea1', [sea(3.1, .42, 4, 0, IVORY, 0, 0)])
part('sea2', [sea(3.1, .3, 4, 2.4, '#17608a', 0, 0)])
part('sun', [ball(.42, AMBER, scale=(1, .7, 1), rough=.25)])
export('craft')
