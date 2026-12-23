import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# three servers, one for each plan after the first year. Lights, drives, blades and fans are parts of their own, so src/world/servers.ts can move them.
# Every part is drawn where it belongs on its server, with the server standing on the origin
def b(x, z, w, h, c, d, y, corner=None, r=None, **k): return panel(w, h, d, c, corner or min(w, h) * .32, r or min(.05, min(w, h) * .3, d * .45), at=(x, y - d / 2, z), seg=4, **k)
def body(w, d, h, c, r, z=0, **k): return box(w, d, h, c, r, at=(0, 0, z), seg=7, **k)
def fan(r, c, hub, n=7, d=.12):
    o = [coin(r * .3, d * 1.5, hub, .04, seg=36)]
    for i in range(n):
        q = extr([(-.05, r * .2), (.07 * r / .4, r * .24), (.2 * r / .4, r * .82), (.06 * r / .4, r * .95), (-.1 * r / .4, r * .86)], .05, c, r=.018, seg=3); o.append(move(move(q, rot=(0, 0, 22)), rot=(0, 360 * i / n, 0)))
    return o
GLOW, CY = '#58e08a', '#57e6ff'

# 1: a small box for the shelf. One light, three slots
part('mini', [*[cyl(.13, .12, INK, .04, at=(x, y, 0), seg=28) for x in (-.62, .62) for y in (-.5, .5)], body(1.95, 1.6, .98, '#f2ebe0', .24, .1), b(-.28, .6, .98, .5, '#d8cdbd', .06, -.77, .14), *[b(-.28, .74 - i * .14, .74, .065, INK, .05, -.81) for i in range(3)], b(0, .2, 1.3, .05, '#cfc4b4', .04, -.78)])
part('mini_led', [coin(.105, .1, GLOW, .035, at=(.6, -.82, .6), glow=.9)])

# 2: a tower with three drives, a round fan and a handle
part('tower', [*[box(.42, .5, .16, INK, .06, at=(x, y, 0)) for x in (-.68, .68) for y in (-.6, .6)], body(2.15, 1.95, 2.95, RED, .26, .12), b(0, 1.6, 1.78, 2.58, '#f2ebe0', .1, -.93, .2), b(0, .92, 1.52, 1.1, INK, .07, -1.0, .12), coin(.58, .1, INK, .04, at=(0, -1.05, 2.18)), ring(.6, .06, AMBER, at=(0, -1.1, 2.18), rot=(math.pi / 2, 0, 0), seg=64),
    tube([(-.55, 0, 3.0), (-.55, 0, 3.3), (-.42, 0, 3.43), (.42, 0, 3.43), (.55, 0, 3.3), (.55, 0, 3.0)], .085, IVORY), *[cyl(.15, .07, INK, .025, at=(x, 0, 3.04), seg=28) for x in (-.55, .55)]])
part('tower_fan', fan(.5, '#e9dfd0', RED), at=(0, -1.13, 2.18))
part('drive', [b(0, 0, 1.36, .27, '#dfe3e6', .2, -1.0, .08, rough=.3, metal=.55), b(-.18, 0, .7, .09, INK, .07, -1.17)])
part('drive_led', [coin(.055, .07, GLOW, .02, at=(.47, -1.21, 0), glow=.95)])

# 3: a cabinet with gold edges, four blades that light up, and a large fan in a ring of light
gold = dict(rough=.3, metal=.45)
G = '#f0bf55'
def frame(w, h, t, d, z, y, corner): return extr(rrect(w, h, corner), d, G, r=.04, at=(0, y, z), seg=4, holes=[rrect(w - t * 2, h - t * 2, corner - t * .6)], **gold)
part('rack', [*[cyl(.2, .2, G, .06, at=(x, y, 0), seg=32, **gold) for x in (-1.0, 1.0) for y in (-.75, .75)], body(2.8, 2.25, 4.75, '#23262b', .28, .16, rough=.26), frame(2.62, 4.55, .13, .16, 2.54, -1.14, .26), b(0, 1.62, 2.2, 2.42, '#0f1114', .06, -1.1, .14, rough=.5), coin(.76, .08, '#0f1114', .03, at=(0, -1.15, 3.78)),
    ring(.8, .055, G, at=(0, -1.17, 3.78), rot=(math.pi / 2, 0, 0), seg=72, **gold), body(2.2, 1.65, .16, G, .07, 4.88, **gold), body(1.75, 1.25, .2, '#23262b', .08, 5.0, rough=.26)])
part('rack_ring', [ring(.67, .045, CY, at=(0, -1.2, 3.78), rot=(math.pi / 2, 0, 0), seg=72, glow=.95)])
part('rack_fan', fan(.57, '#cfd6dd', G, 9), at=(0, -1.23, 3.78))
part('blade', [b(0, 0, 2.06, .5, '#3a4048', .3, -.98, .1, rough=.28, metal=.3), *[box(.09, .13, .34, G, .035, at=(x, -1.33, -.17), **gold) for x in (-.88, .88)], b(-.38, -.09, .6, .055, '#14171a', .03, -1.265), b(-.38, .09, .6, .055, '#14171a', .03, -1.265)])
part('blade_led', [b(.3, 0, .52, .13, CY, .07, -1.265, glow=.95), coin(.05, .07, GLOW, .02, at=(.68, -1.3, 0), glow=.95)])
part('rack_top', [b(0, 5.1, .9, .08, CY, .06, -.6, glow=.95)])
export('care', 640)
