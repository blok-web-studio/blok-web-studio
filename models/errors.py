import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# Toys for the error pages. Only used to render public/errors/*.webp from models/view.html, so the GLB is not shipped:
# build errors, open view.html?m=errors&only=lost (or down, offline) with a clear background, then delete public/models/errors.*
def dig(s, c, at, rot=(0, 0, 0)): o = text(s, 3.6, 1.15, c, r=.13, rough=.32, smooth=40); move(o, rot=rot); return move(o, at=at)
def slab(x0, x1, c, y=0, rot=0, z=0):
    # a straight piece of the marble track: rounded block, groove along the top
    g = [(-.77, 0), (.77, 0), (.77, .6), (.53, .6), *[(.53 * math.cos(a), .6 - .53 * math.sin(a)) for a in (math.pi * i / 16 for i in range(1, 16))], (-.53, .6), (-.77, .6)]
    o = extr(g, x1 - x0, c, r=.07, seg=4, rough=.4); move(o, rot=(0, 0, 90)); move(o, rot=(0, rot, 0)); return move(o, at=((x0 + x1) / 2, y, z))
# 404: the marble has run off the end of the track
part('lost', [dig('4', INK, (-3.5, .6, 0)), dig('4', INK, (3.5, .6, 0)), ring(1.12, .36, RED, at=(0, .6, 1.46), rot=(math.pi / 2, 0, 0)), slab(-5.4, .4, '#fbd48a', -3.6), ball(.5, RED, at=(1.9, -3.7, .5), rough=.18)])
# 500: the number has fallen over
part('down', [dig('5', IVORY, (-3.1, 0, .12), (0, -13, 0)), dig('0', IVORY, (.2, 0, 0)), move(dig('0', IVORY, (0, 0, 0), (90, 0, 24)), at=(3.9, -1.6, .6)), ball(.5, AMBER, at=(1.7, -2.3, .5), rough=.18)])
# offline: two ends of track that do not meet
part('offline', [slab(-6, -1.15, '#1c8fb0', 0), slab(1.6, 6, '#1c8fb0', 0), ball(.5, RED, at=(-1.75, 0, .6), rough=.18), box(.9, .9, .9, IVORY, .14, at=(.15, .75, 0)), box(.9, .9, .9, AMBER, .14, at=(.3, -1.0, 0), seg=5), ball(.5, GREEN, at=(3.4, 0, .6), rough=.18)])
export('errors')
