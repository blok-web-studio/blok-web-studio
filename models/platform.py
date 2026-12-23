import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# what BLOK stands on: a bridge put together from big building blocks. Every block rests on the one below, none runs into another.
# Sizes match src/world/world.ts: 5.6 high, its right end at x 1.05, as long as the word on it
H, D, G = 5.6, 3.3, .012
TOP, ARCH, PIL = '#7f1220', '#a5192a', '#8e1525'
def bridge(name, x0, x1, arches):
    w, slab = x1 - x0, .72; ph, pw = 2.0, 1.3; o = []
    o.append(extr(rrect(w, slab - G, .2, 8), D + .3, TOP, r=.1, at=((x0 + x1) / 2, 0, H - slab / 2), seg=7, rough=.34))
    x0 += .3; x1 -= .3; w = x1 - x0; span = w / arches; top = H - slab - G; spring = ph + .4
    # the pillars: one upright block under each springing
    for i in range(arches + 1):
        x = x0 + pw / 2 + (w - pw) * i / arches
        o.append(box(pw, D - .2, spring - G, PIL, .13, at=(x, 0, 0), seg=7, rough=.34))
    # one arch block over each gap, cut so that neighbours meet in the middle of a pillar
    step = (w - pw) / arches; rise = top - spring
    for i in range(arches):
        a, b = x0 + pw / 2 + step * i, x0 + pw / 2 + step * (i + 1)
        l = (x0 if i == 0 else a) + G; r = (x1 if i == arches - 1 else b) - G
        cx = (a + b) / 2; half = (step - pw) / 2; k = min(1., (rise - .55) / half)
        arc = [(cx + math.cos(t) * half, spring + math.sin(t) * half * k) for t in (math.pi * j / 40 for j in range(41))]
        o.append(extr([(l, spring), (cx - half, spring), *reversed(arc[1:-1]), (cx + half, spring), (r, spring), (r, top), (l, top)], D - .1, ARCH, r=.09, seg=6, rough=.34, smooth=40))
    part(name, o)
import json
W = json.load(open(os.path.join(HERE, 'platform.json')))
bridge('long', W['long'], 1.05, 3)
bridge('short', W['short'], 1.05, 1)
export('platform')
