import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# DEWEN's bottles as toys: a solid part (liquid, cap) and its glass, which the site draws with its own material
CAP = dict(c='#1f3a30', rough=.34)
def prof(r, h, sh, neck, foot):
    p = [(0, 0), (r - foot, 0)] + [(r - foot + math.sin(a) * foot, foot - math.cos(a) * foot) for a in (math.pi / 2 * i / 8 for i in range(9))]
    p += [(neck + (r - neck) * math.cos(a), h - sh + math.sin(a) * sh) for a in (math.pi / 2 * i / 14 for i in range(15))]
    return p + [(neck, h + .08)]
def liquid(r, top, c): return lathe(rounded([(0, .1), (r * .9, .1), (r * .9, top), (0, top)], .1, 6), c, seg=64, rough=.2, glow=.2)
def vessel(name, r, h, sh, neck, foot, top, c, more):
    # the cap is a part of its own: it survives when the glass does not
    part(name, [liquid(r, top, c)]); part(name + '_cap', more); part(name + '_glass', [lathe(prof(r, h, sh, neck, foot), '#ffffff', seg=72)])
vessel('dropper', .5, 1.25, .34, .2, .14, .82, '#f0b03a', [cyl(.27, .34, at=(0, 0, 1.28), b=.07, **CAP), lathe(rounded([(0, 0), (.17, 0), (.2, .3), (.13, .55), (0, .58)], .12, 7), '#d9774a', seg=40, at=(0, 0, 1.58), rough=.45), cyl(.045, .95, IVORY, .01, at=(0, 0, .35), seg=18)])
vessel('pump', .54, 1.6, .32, .2, .15, 1.08, '#8a5cf0', [cyl(.27, .26, at=(0, 0, 1.63), b=.07, **CAP), cyl(.08, .26, IVORY, .02, at=(0, 0, 1.85), seg=24), box(.36, .34, .2, CAP['c'], .09, at=(0, 0, 2.06), seg=5), box(.55, .2, .15, CAP['c'], .07, at=(.32, 0, 2.09), seg=5)])
vessel('jar', .82, .74, .12, .72, .2, .56, '#a8dfb4', [cyl(.84, .34, at=(0, 0, .76), b=.11, **CAP)])
part('stone', [cyl(1, .42, '#2d5a48', .14, seg=96, rough=.5)])
def sprig(name, s):
    o = [tube([(0, 0, 0), (s * .08, 0, .8), (s * .35, 0, 1.7)], .07, '#3c7a56', taper=[1.1, .9, .6])]
    for z, side in ((.55, 1), (.95, -1), (1.35, 1), (1.65, -1)):
        f = extr(leaf(.42, .85, .55), .12, '#58b07c', r=.05, seg=4, rough=.4); move(f, rot=(0, 58 * side, 0)); o.append(move(f, at=(s * (.1 + .12 * z), 0, z - .1)))
    part(name, o)
sprig('sprig1', 1); sprig('sprig2', -1)
export('vessels')
