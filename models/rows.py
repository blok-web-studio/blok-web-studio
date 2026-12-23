import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the builder's rows: name, depth and width match src/world/builder.ts. Each is a small toy scene of what the section is for
W, R = 4.4, .62
def base(c, h=R): return extr(rrect(W, h, .16), .3, c, r=.08, seg=5, rough=.36)
F = -.15  # the face of a row
def b(x, z, w, h, c, d=.12, y=0., corner=None): return panel(w, h, d, c, corner or min(w, h) * .32, min(.045, h * .3), at=(x, F - d / 2 + .02 - y, z), seg=4)
def dot(x, r, c, z=0, d=.12, y=0.): return coin(r, d, c, .04, at=(x, F - d / 2 + .02 - y, z))
def flat(pts, x, z, c, d=.12, y=0., r=.03): return extr(pts, d, c, r=r, at=(x, F - d / 2 + .02 - y, z), seg=4)
def arc(cx, cz, r, a0, a1, n=14, k=1.): return [(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cz + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r * k) for i in range(n + 1)]
def starp(r, k=.52): return [((r if j % 2 == 0 else r * k) * math.sin(math.pi * j / 5), (r if j % 2 == 0 else r * k) * math.cos(math.pi * j / 5)) for j in range(10)]
CREAM, MINT, BLUSH = '#efe7da', '#8fd3c4', '#f2b8a0'

# the opening: words, a button, and a balloon over two hills
part('opening', [base(RED, 1.3), b(-1.15, .34, 1.6, .19, IVORY), b(-1.45, .05, 1.0, .19, IVORY), b(-1.58, -.33, .75, .28, INK, .18),
    b(1.05, 0, 1.75, 1.02, '#7fd0e6', .08, corner=.16),
    flat([(-.82, 0), *arc(-.3, 0, .52, 180, 0, k=.72)][1:], 1.02, -.45, GREEN, .1, .06), flat(arc(0, 0, .42, 180, 0, k=.62), 1.44, -.45, '#7fa63a', .1, .12),
    ball(.27, AMBER, at=(.92, F - .3, .2), scale=(1, .7, 1.08)), ball(.275, IVORY, at=(.92, F - .3, .2), scale=(.36, .71, 1.08)), box(.13, .11, .1, WOOD, .03, at=(.92, F - .3, -.2)),
    b(1.52, .26, .44, .11, WHITE, .1, .06, .05), dot(1.46, .1, WHITE, .31, .1, .06), dot(1.6, .075, WHITE, .3, .1, .06)])
# about: a face in a frame and a few lines
part('about', [base(CREAM), dot(-1.68, .25, AMBER, d=.08), flat([*arc(0, 0, .19, 180, 0, k=.8)], -1.68, -.21, CYAN, .12, .05), ball(.105, BLUSH, at=(-1.68, F - .13, .055)), flat(arc(0, 0, .115, 185, -5), -1.68, .07, INK, .1, .1, .02),
    b(-.25, .14, 1.7, .11, INK), b(.05, -.03, 2.3, .08, LINE), b(-.2, -.17, 1.8, .08, LINE), flat(starp(.19), 1.72, 0, RED, .12)])
# a menu: a cup and a slice of cake, each with its line and price
def cup(x): return [cyl(.15, .22, IVORY, .04, r2=.17, at=(x, F - .19, -.12), seg=36), ring(.07, .026, IVORY, at=(x + .19, F - .19, -.01), rot=(math.pi / 2, 0, 0), seg=24), cyl(.21, .035, IVORY, .015, at=(x, F - .21, -.165), seg=36), cyl(.135, .02, '#5b3420', .005, at=(x, F - .19, .092), seg=30)]
def cake(x): return [extr([(-.2, 0), (.2, 0), (.2, .13), (-.2, .13)], .26, BLUSH, r=.03, at=(x, F - .15, -.17)), extr([(-.2, 0), (.2, 0), (.2, .12), (-.2, .12)], .26, IVORY, r=.03, at=(x, F - .15, -.035)), ball(.07, RED, at=(x, F - .15, .145))]
part('menu', [base(AMBER), *cup(-1.76), b(-.95, .09, .95, .1, INK), b(-1.12, -.1, .6, .08, '#a8682a'), b(-.18, .0, .36, .22, IVORY, .1), *cake(.45), b(1.12, .09, .65, .1, INK), b(1.02, -.1, .45, .08, '#a8682a'), b(1.78, .0, .36, .22, IVORY, .1)])
# a gallery: four framed pictures
def frame(x, c): return [b(x, 0, .9, .48, WHITE, .1, corner=.07), b(x, 0, .78, .36, c, .05, .08, corner=.04)]
part('gallery', [base('#d9cfc0'),
    *frame(-1.56, '#7fd0e6'), flat([(-.3, 0), (-.1, .22), (.02, .1), (.12, .17), (.3, 0)], -1.56, -.17, '#2f6e4d', .06, .13, .015), dot(-1.36, .055, AMBER, .09, .06, .13),
    *frame(-.52, NAVY), dot(-.6, .11, '#ffe1a0', .03, .06, .13), *[dot(-.52 + p, .025, IVORY, q, .05, .13) for p, q in ((.12, .1), (.26, -.02), (.17, -.1))],
    *frame(.52, BLUSH), *[dot(.52 + .085 * math.cos(q), .06, RED, .02 + .085 * math.sin(q), .06, .13) for q in (math.radians(90 + 72 * i) for i in range(5))], dot(.52, .05, AMBER, .02, .06, .17),
    *frame(1.56, GREEN), b(1.42, -.05, .22, .22, IVORY, .06, .13), flat([(-.16, 0), (.16, 0), (0, .13)], 1.42, .06, RED, .07, .14, .015), flat(arc(0, 0, .1, 180, 0), 1.74, -.05, '#2f6e4d', .06, .13, .015), b(1.74, -.11, .05, .12, WOOD, .05, .13)])
# reviews: two speech bubbles, one full of stars
bub = lambda w, h, t: [*rrect(w, h, .13)[:21], (t - .1, -h / 2), (t - .13, -h / 2 - .1), (t + .07, -h / 2), *rrect(w, h, .13)[21:]]
part('reviews', [base(GREEN), flat(bub(2.45, .38, -.85), -.75, .035, WHITE, .12), *[flat(starp(.13), -1.67 + i * .46, .035, AMBER, .09, .1, .02) for i in range(5)],
    flat(bub(1.15, .38, .35), 1.35, .035, INK, .12), *[dot(1.35 + p, .035, IVORY, .1, .06, .1) for p in (-.1, .1)], flat([*arc(0, 0, .15, 200, 340, 12), *arc(0, .02, .1, 340, 200, 12)], 1.35, .04, IVORY, .06, .1, .012)])
# a map: folded land, water, a road, a pin, and a clock for the hours
clock = [dot(1.72, .25, INK, d=.12), dot(1.72, .2, IVORY, 0, .06, .1), b(1.72, .055, .035, .13, INK, .04, .15, .012), b(1.77, 0, .13, .035, INK, .04, .15, .012), dot(1.72, .03, RED, 0, .05, .16)]
part('map', [base(MINT), *[b(-1.63 + i * .8, 0, .78, .46, ('#cfe6a5', '#e9efc6')[i % 2], .08, corner=.05) for i in range(4)],
    flat([(-.39, -.22), (-.05, -.22), (.12, .05), (.39, .12), (.39, .22), (-.39, .22)], .77, 0, '#63bfe0', .05, .07, .012),
    tube([(-1.95, F - .09, -.12), (-1.5, F - .09, .08), (-1.0, F - .09, -.1), (-.5, F - .09, .06), (.0, F - .09, -.1), (.5, F - .09, -.13)], .035, WHITE),
    ball(.12, RED, at=(-.35, F - .26, .13)), lathe([(0, 0), (.055, .12), (.1, .21)], RED, seg=28, at=(-.35, F - .26, -.12)), ball(.045, IVORY, at=(-.35, F - .36, .14)), *clock])
# a contact form: an envelope, two fields and a button with a paper plane
part('contact', [base(INK), b(-1.72, 0, .62, .42, IVORY, .12, corner=.07), flat([(-.27, .17), (.27, .17), (.03, -.05), (-.03, -.05)], -1.72, .02, '#d9cdb9', .05, .09, .015), dot(-1.72, .065, RED, -.02, .05, .13),
    b(-.6, .13, 1.35, .2, IVORY, .1), b(-.98, .13, .42, .06, LINE, .04, .1), b(-.6, -.13, 1.35, .2, IVORY, .1), b(-.88, -.13, .62, .06, LINE, .04, .1),
    b(1.12, 0, 1.65, .42, RED, .16, corner=.18), b(.86, 0, .7, .1, IVORY, .06, .14), flat([(-.2, -.02), (.2, .15), (.07, -.15), (.01, -.04)], 1.55, .0, IVORY, .07, .14, .015)])
# booking: a wall calendar with one day taken, and a bell to ring
part('booking', [base(CREAM), b(-.62, -.03, 2.75, .5, WHITE, .1, corner=.08), b(-.62, .19, 2.75, .12, RED, .13, corner=.05), *[cyl(.03, .1, INK, .012, at=(-1.6 + i * .65, F - .13, .2), seg=16) for i in range(4)],
    *[b(-1.77 + i * .383, z, .27, .12, c, .05, .08) for i in range(7) for z, c in ((.05, AMBER if i == 1 else '#d5e3ea'), (-.13, GREEN if i == 4 else '#d5e3ea'))],
    cyl(.38, .06, INK, .025, at=(1.55, F - .22, -.22)), lathe(rounded([(0, .3), (.13, .27), (.26, .14), (.3, 0), (0, 0)][::-1], .05, 5), AMBER, seg=44, at=(1.55, F - .22, -.16), rough=.22), ball(.05, INK, at=(1.55, F - .22, .17))])
# a shop: an awning over the goods
def scallop(x, w, c): return flat([(-w / 2, .16), (-w / 2, 0), *arc(0, 0, w / 2, 180, 360, 12, .6)[1:-1], (w / 2, 0), (w / 2, .16)], x, .13, c, .2, .1, .02)
part('shop', [base('#2b5fd0'), *[scallop(-1.87 + i * .374, .37, RED if i % 2 == 0 else IVORY) for i in range(11)], b(0, -.26, 4.0, .07, WOOD, .3),
    box(.26, .17, .2, GREEN, .04, at=(-1.65, F - .13, -.225)), ring(.06, .016, GREEN, at=(-1.65, F - .13, -.02), rot=(math.pi / 2, 0, 0), arc=.5, seg=20), cyl(.09, .22, AMBER, .03, at=(-1.05, F - .13, -.225), seg=30), cyl(.055, .05, INK, .015, at=(-1.05, F - .13, -.002), seg=24),
    ball(.115, RED, at=(-.48, F - .13, -.11)), *[box(.34, .2, .065, c, .02, at=(.12, F - .13, -.225 + i * .068)) for i, c in enumerate((CYAN, IVORY, AMBER))], cyl(.12, .16, IVORY, .03, at=(.72, F - .13, -.225), seg=32), ball(.1, '#58b07c', at=(.72, F - .13, -.03), scale=(1.1, .9, .8)),
    box(.23, .21, .2, RED, .03, at=(1.28, F - .13, -.225)), box(.24, .05, .205, IVORY, .01, at=(1.28, F - .13, -.224)), b(1.8, -.12, .3, .2, IVORY, .1, .05)])
# a 3D scene: a ringed planet with its moons, a cube and a cone
part('scene', [base(NAVY), *[dot(p, .022, IVORY, q, .05) for p, q in ((-2.0, .18), (-1.75, -.16), (-.95, .2), (-.5, -.2), (.35, .19), (.9, -.2), (1.2, .2), (2.02, .1), (1.95, -.2))],
    ball(.21, AMBER, at=(-1.35, F - .24, 0)), ring(.33, .03, IVORY, at=(-1.35, F - .24, 0), rot=(math.radians(20), math.radians(18), 0)), ball(.07, CYAN, at=(-.86, F - .14, .1)),
    move(box(.3, .3, .3, RED, .05, at=(0, 0, -.15)), at=(-.08, F - .24, 0), rot=(18, 0, 38)), lathe(rounded([(0, 0), (.19, 0), (0, .4)], .03, 4), CYAN, seg=40, at=(.68, F - .24, -.2)), ring(.15, .06, GREEN, at=(1.55, F - .2, 0), rot=(math.radians(70), 0, math.radians(25)), seg=44)])
# more pages: tabs that fan out from one another
PG = (RED, AMBER, GREEN, '#8c6bd8', INK)
part('pages', [base(CYAN), *[q for i, c in enumerate(PG) for q in (b(-1.6 + i * .8, -.01, .68, .48, WHITE, .1, corner=.07), b(-1.6 + i * .8, .15, .56, .1, c, .05, .08, .03), b(-1.74 + i * .8, -.07, .26, .22, c if i % 2 else LINE, .04, .08, .03), b(-1.41 + i * .8, -.02, .22, .05, LINE, .04, .08), b(-1.41 + i * .8, -.12, .22, .05, LINE, .04, .08))]])
export('rows')
