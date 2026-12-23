import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the builder's blocks: name, width and height match src/world/builder.ts. Each is a small toy scene of what the section is for,
# and `<name>_x` is the one thing on it that moves when the block is touched
W, H, FULL, R = 2.15, 1.08, 4.4, 1.3
F = -.15  # the face of a block
def base(c, w=W, h=H): return extr(rrect(w, h, .17), .3, c, r=.08, seg=5, rough=.36)
def b(x, z, w, h, c, d=.12, y=0., corner=None, **k): return extr(rrect(w, h, corner or min(w, h) * .32, 5 if h > .3 else 3), d, c, r=min(.045, h * .3), at=(x, F - d / 2 + .02 - y, z), seg=3 if h > .3 else 2, **k)
def dot(x, r, c, z=0, d=.12, y=0., **k): return coin(r, d, c, min(.04, r * .4), at=(x, F - d / 2 + .02 - y, z), seg=40 if r > .2 else 24 if r > .06 else 12, **k)
def flat(pts, x, z, c, d=.12, y=0., r=.03, **k): return extr(pts, d, c, r=r, at=(x, F - d / 2 + .02 - y, z), seg=4, **k)
def arc(cx, cz, r, a0, a1, n=14, k=1.): return [(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cz + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r * k) for i in range(n + 1)]
def starp(r, k=.52): return [((r if j % 2 == 0 else r * k) * math.sin(math.pi * j / 5), (r if j % 2 == 0 else r * k) * math.cos(math.pi * j / 5)) for j in range(10)]
CREAM, MINT, BLUSH, SKY, DEEP = '#efe7da', '#8fd3c4', '#f2b8a0', '#7fd0e6', '#2f6e4d'

# the opening: words, a button, and a balloon over two hills
part('opening', [base(RED, FULL, R), b(-1.15, .34, 1.6, .19, IVORY), b(-1.45, .05, 1.0, .19, IVORY), b(-1.58, -.33, .75, .28, INK, .18),
    b(1.05, 0, 1.75, 1.02, SKY, .08, corner=.16),
    flat([(-.82, 0), *arc(-.3, 0, .52, 180, 0, k=.72)][1:], 1.02, -.45, GREEN, .1, .06), flat(arc(0, 0, .42, 180, 0, k=.62), 1.44, -.45, '#7fa63a', .1, .12),
    b(1.52, .26, .44, .11, WHITE, .1, .06, .05), dot(1.46, .1, WHITE, .31, .1, .06), dot(1.6, .075, WHITE, .3, .1, .06)])
part('opening_x', [ball(.27, AMBER, at=(.92, F - .34, .2), scale=(1, .7, 1.08)), ball(.275, IVORY, at=(.92, F - .34, .2), scale=(.36, .71, 1.08)), box(.13, .11, .1, WOOD, .03, at=(.92, F - .34, -.2))])
# about: someone in a round frame, their name and a few lines
part('about', [base(CREAM), dot(-.58, .42, AMBER, d=.1), b(.42, .24, .8, .15, INK), b(.46, .0, .88, .1, LINE, .09), b(.34, -.17, .64, .1, LINE, .09), b(.2, -.35, .36, .12, CYAN, .12)])
part('about_x', [flat([*arc(0, 0, .3, 180, 0, k=.82)], -.58, -.34, CYAN, .2, .1, .06), ball(.18, BLUSH, at=(-.58, F - .26, .06)), ball(.195, INK, at=(-.58, F - .235, .1), scale=(1, .95, .92)),
    ball(.022, INK, at=(-.645, F - .435, .07)), ball(.022, INK, at=(-.515, F - .435, .07))])
# a menu: a card with its lines and prices, and a full cup beside it
part('menu', [base(AMBER), b(-.42, 0, 1.06, .84, IVORY, .1, corner=.1), b(-.42, .27, .56, .12, RED, .06, .09), *[q for i in range(3) for q in (b(-.6, .06 - i * .17, .46, .075, LINE, .04, .09), b(-.08, .06 - i * .17, .2, .095, INK, .05, .09))]])
part('menu_x', [cyl(.31, .06, IVORY, .025, at=(.62, F - .34, -.36), seg=44), cyl(.19, .36, RED, .05, r2=.235, at=(.62, F - .34, -.31), seg=44), cyl(.2, .03, '#5b3420', .008, at=(.62, F - .34, .045), seg=36), ring(.11, .04, RED, at=(.87, F - .34, -.13), rot=(math.pi / 2, 0, 0), seg=28),
    *[tube([(.62 + s, F - .34, .16), (.66 + s, F - .34, .23), (.58 + s, F - .34, .3), (.62 + s, F - .34, .37)], .028, WHITE) for s in (-.08, .08)]])
# a gallery: one large picture and two small ones
def frame(x, z, w, h, c): return [b(x, z, w, h, WHITE, .12, corner=.07), b(x, z, w - .13, h - .13, c, .05, .1, corner=.04)]
part('gallery', [base('#d9cfc0'), *frame(-.4, 0, 1.12, .84, SKY), flat([(-.48, 0), (-.2, .36), (-.02, .17), (.14, .3), (.48, 0)], -.4, -.345, DEEP, .07, .15, .02), flat([(-.48, 0), (-.48, .1), (-.1, .15), (.48, .05), (.48, 0)], -.4, -.345, GREEN, .07, .21, .015),
    *frame(.62, -.235, .62, .37, NAVY), dot(.52, .085, '#ffe1a0', -.225, .05, .15), *[dot(.62 + p, .022, IVORY, q - .235, .04, .15) for p, q in ((.08, .06), (.17, -.03), (.03, -.08))], dot(-.13, .085, AMBER, .22, .07, .15)])
part('gallery_x', [*frame(.62, .235, .62, .37, BLUSH), *[dot(.62 + .078 * math.cos(q), .052, RED, .235 + .078 * math.sin(q), .06, .15) for q in (math.radians(90 + 72 * i) for i in range(5))], dot(.62, .045, AMBER, .235, .06, .19)])
# reviews: a bubble full of stars, and a pleased customer
bub = lambda w, h, t: [*rrect(w, h, .15)[:21], (t - .1, -h / 2), (t - .14, -h / 2 - .14), (t + .09, -h / 2), *rrect(w, h, .15)[21:]]
part('reviews', [base(GREEN), flat(bub(1.86, .46, -.55), 0, .24, WHITE, .14), *[flat(starp(.145), -.68 + i * .34, .24, AMBER, .1, .12, .022) for i in range(5)], b(-.36, -.24, .8, .1, IVORY, .1), b(-.5, -.4, .52, .09, IVORY, .1)])
part('reviews_x', [dot(.7, .22, AMBER, -.27, .22), *[dot(.7 + p, .03, INK, -.215, .06, .2) for p in (-.075, .075)], flat([*arc(0, 0, .135, 200, 340, 12), *arc(0, .022, .085, 340, 200, 12)], .7, -.265, INK, .06, .2, .012)])
# a map: folded land, water and a road, a pin that hops, and the opening hours
part('map', [base(MINT), *[b(-.68 + i * .52, 0, .505, .84, ('#cfe6a5', '#e9efc6')[i % 2], .1, corner=.05) for i in range(3)], b(.84, .24, .3, .36, SKY, .1, corner=.06), b(.84, -.2, .3, .4, INK, .12, corner=.07), *[b(.84, -.09 - i * .11, .18, .05, IVORY if i != 1 else AMBER, .05, .1) for i in range(3)],
    flat([(-.22, -.38), (-.0, -.38), (.09, -.12), (.23, -.02), (.23, .14), (-.06, .02)], .36, 0, SKY, .05, .085, .012), tube([(-.88, F - .1, -.24), (-.62, F - .1, .1), (-.3, F - .1, -.2), (-.02, F - .1, .16), (.24, F - .1, .22), (.56, F - .1, .3)], .042, WHITE)])
part('map_x', [ball(.17, RED, at=(-.2, F - .28, .2)), lathe([(0, 0), (.075, .14), (.142, .27)], RED, seg=32, at=(-.2, F - .28, -.16)), ball(.068, IVORY, at=(-.2, F - .42, .215))])
# a contact form: fields and a button, with a paper plane leaving
part('contact', [base(INK), *[q for z, w in ((.3, .42), (.03, .62)) for q in (b(-.3, z, 1.24, .22, IVORY, .12), b(-.82 + w / 2, z, w, .075, LINE, .04, .11))], b(-.52, -.29, .8, .3, RED, .18, corner=.14), b(-.52, -.29, .42, .085, IVORY, .05, .17), *[dot(x, .035, '#6a6a68', z, .05) for x, z in ((.12, -.38), (.29, -.33), (.43, -.23))]])
def plane(x, z): return [extr([(-.3, -.02), (.33, .22), (.02, -.25), (-.03, -.08)], .09, IVORY, r=.02, at=(x, F - .28, z), seg=3), extr([(-.03, -.08), (.33, .22), (-.1, -.25)], .16, '#cfc6b8', r=.02, at=(x, F - .26, z - .005), seg=3)]
part('contact_x', plane(.56, .08))
# booking: a wall calendar with two days taken, and a bell to ring
part('booking', [base(CREAM), b(-.38, -.03, 1.16, .84, WHITE, .12, corner=.09), b(-.38, .29, 1.16, .2, RED, .16, corner=.07), *[cyl(.035, .15, INK, .015, at=(-.68 + i * .3, F - .17, .34), seg=16) for i in range(3)],
    *[b(-.79 + i * .205, .08 - j * .17, .15, .115, AMBER if (i, j) == (1, 0) else GREEN if (i, j) == (3, 1) else '#d5e3ea', .05, .1) for i in range(5) for j in range(3)]])
part('booking_x', [cyl(.33, .07, INK, .03, at=(.66, F - .37, -.36), seg=44), lathe(rounded([(0, .34), (.14, .31), (.24, .18), (.27, 0), (0, 0)][::-1], .05, 5), AMBER, seg=44, at=(.66, F - .37, -.28), rough=.2), ball(.055, INK, at=(.66, F - .37, .1))])
# a shop: a striped awning, a shelf of goods and a bag to take home
def scallop(x, w, c): return flat([(-w / 2, .2), (-w / 2, 0), *arc(0, 0, w / 2, 180, 360, 12, .6)[1:-1], (w / 2, 0), (w / 2, .2)], x, .26, c, .3, .1, .025)
part('shop', [base('#2b5fd0'), *[scallop(-.885 + i * .295, .29, RED if i % 2 == 0 else IVORY) for i in range(7)], b(-.32, -.41, 1.24, .08, WOOD, .34), cyl(.1, .27, AMBER, .035, at=(-.78, F - .16, -.37), seg=32), cyl(.062, .06, INK, .02, at=(-.78, F - .16, -.097), seg=24),
    ball(.13, RED, at=(-.5, F - .16, -.24)), *[box(.36, .22, .075, c, .02, at=(-.12, F - .16, -.37 + i * .078)) for i, c in enumerate((CYAN, IVORY, GREEN))]])
part('shop_x', [box(.42, .26, .42, IVORY, .05, at=(.68, F - .2, -.45)), ring(.11, .025, INK, at=(.68, F - .2, -.05), rot=(math.pi / 2, 0, 0), arc=.5, seg=28), flat(starp(.13), .68, -.25, RED, .06, .32, .015)])
# a 3D scene: a ringed planet among stars, a cube and a cone
part('scene', [base(NAVY), *[dot(p, .024, IVORY, q, .05) for p, q in ((-.93, .36), (-.9, -.36), (-.12, .4), (.02, -.05), (.36, .4), (.92, .36), (.5, .08), (.94, -.1), (.36, -.42))], move(box(.32, .32, .32, RED, .06, at=(0, 0, -.16)), at=(.3, F - .27, -.2), rot=(18, 0, 38)), lathe(rounded([(0, 0), (.18, 0), (0, .42)], .03, 4), CYAN, seg=40, at=(.75, F - .22, -.36)), ball(.1, GREEN, at=(.68, F - .16, .27))])
part('scene_x', [ball(.27, AMBER, at=(-.48, F - .36, 0)), ring(.42, .042, IVORY, at=(-.48, F - .36, 0), rot=(math.radians(20), math.radians(18), 0))])
# more pages: two behind, one in front
def sheet(x, z, w, h, c, y): return [b(x, z, w, h, WHITE, .1, y, corner=.08), b(x, z + h / 2 - .13, w - .14, .13, c, .05, y + .08, .03), b(x, z - .02, w - .14, .06, LINE, .04, y + .08), b(x, z - .13, w - .14, .06, LINE, .04, y + .08)]
part('pages', [base(CYAN), *sheet(-.66, .04, .56, .74, AMBER, 0), *sheet(.66, .04, .56, .74, '#8c6bd8', 0), b(-.12, -.45, .1, .05, INK, .06), b(0, -.45, .1, .05, IVORY, .06), b(.12, -.45, .1, .05, IVORY, .06)])
part('pages_x', [b(0, .04, .7, .84, WHITE, .12, .02, corner=.09), b(0, .32, .54, .15, RED, .06, .12, .04), b(-.14, .07, .26, .24, GREEN, .05, .12, .05), b(.16, .13, .2, .07, LINE, .04, .12), b(.16, .01, .2, .07, LINE, .04, .12), b(0, -.2, .54, .14, INK, .05, .12, .04)])
export('rows', 768)
