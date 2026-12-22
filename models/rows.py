import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the builder's rows: name, depth and width match src/world/builder.ts
W, R = 4.4, .62
def base(c, h=R): return extr(rrect(W, h, .13), .3, c, r=.05, seg=4, rough=.36)
Y = -.16
def b(x, z, w, h, c, d=.12, r=.04): return panel(w, h, d, c, min(w, h) * .32, r * .7, at=(x, Y - d * .3, z))
def lines(x, ws, c, gap=.17, h=.09): return [b(x + w / 2, gap * (len(ws) - 1) / 2 - i * gap, w, h, c, .1, .03) for i, w in enumerate(ws)]
part('opening', [base(RED, 1.3), panel(1.5, 1.04, .1, IVORY, .14, .03, at=(1.3, -.18, 0)), panel(1.36, .9, .05, '#8fd6e8', .1, .015, at=(1.3, -.235, 0)), ball(.17, AMBER, at=(1.62, -.3, .2), rough=.2), extr([(-.66, -.4), (.66, -.4), (.66, -.1), (.3, .12), (0, -.12), (-.35, .2), (-.66, -.05)], .09, '#4aa583', r=.02, at=(1.3, -.28, 0)), extr([(-.66, -.42), (.66, -.42), (.66, -.22), (.1, -.14), (-.66, -.28)], .09, GREEN, r=.02, at=(1.3, -.34, 0)), b(-1.1, .32, 1.7, .19, IVORY), b(-1.4, .03, 1.1, .19, IVORY), b(-1.58, -.36, .75, .28, INK, .2)])
part('about', [base('#efe7da'), coin(.23, .14, CYAN, .04, at=(-1.72, Y - .04, 0)), coin(.1, .1, '#f3c9a5', .04, at=(-1.72, -.28, .05)), extr([(-.14, -.13), (.14, -.13), (.1, .01), (-.1, .01)], .09, RED, r=.03, at=(-1.72, -.27, -.03)), *lines(-1.25, (2.8, 2.4, 1.6), '#b9b1a4')])
part('menu', [base(AMBER), *lines(-1.95, (1.7, 1.45, 1.55), INK), *[b(1.05, .17 - i * .17, .34, .09, INK, .1) for i in range(3)], coin(.23, .08, IVORY, .03, at=(1.72, Y - .03, 0)), coin(.15, .06, RED, .02, at=(1.72, -.24, 0)), ball(.05, GREEN, at=(1.75, -.28, .05))])
g = [base('#efe7da')]
for i, c in enumerate((RED, CYAN, GREEN, INK)): x = -1.5 + i * 1.0; g += [b(x, 0, .88, .44, c, .16), ball(.06, AMBER if c != INK else IVORY, at=(x + .24, -.29, .09)), extr([(-.36, -.17), (.36, -.17), (.12, .05), (0, -.05), (-.14, .08)], .06, IVORY, r=.015, at=(x, -.28, 0))]
part('gallery', g)
v = [base(GREEN)]
for i in range(3):
    x = -1.45 + i * 1.4; v += [b(x + .1, 0, 1.22, .46, IVORY, .12), coin(.12, .08, (RED, CYAN, AMBER)[i], .03, at=(x - .3, -.26, 0))]
    for k in range(4): v.append(extr([((.055 if j % 2 == 0 else .026) * math.sin(math.pi * j / 5), (.055 if j % 2 == 0 else .026) * math.cos(math.pi * j / 5)) for j in range(10)], .05, AMBER, r=.008, at=(x + .02 + k * .13, -.25, .07)))
    v.append(b(x + .2, -.1, .48, .07, LINE, .08))
part('reviews', v)
part('map', [base('#8fd3c4'), extr([(-1.25, -.24), (-.5, -.24), (-.7, .24), (-1.25, .24)], .05, '#6fbf73', r=.012, at=(-.7, -.17, 0)), box(2.3, .06, .08, IVORY, .02, at=(-.85, -.18, -.1)), box(.08, .06, .5, IVORY, .02, at=(-1.15, -.18, -.25)), ball(.14, RED, at=(-.45, -.32, .12), rough=.2), lathe([(0, 0), (.06, .16), (.1, .24)], RED, seg=20, at=(-.45, -.32, -.18)), ball(.05, IVORY, at=(-.45, -.44, .13)), coin(.2, .1, IVORY, .03, at=(.75, -.2, 0)), box(.025, .03, .13, INK, .01, at=(.75, -.265, 0)), box(.1, .03, .025, INK, .01, at=(.79, -.265, -.01)), *lines(1.15, (.8, .6, .7), INK)])
part('contact', [base(INK), b(-1.32, 0, 1.4, .34, IVORY), b(.2, 0, 1.4, .34, IVORY), b(-1.72, 0, .4, .07, LINE, .16), b(-.2, 0, .5, .07, LINE, .16), b(1.5, 0, .95, .36, RED, .2), extr([(-.12, -.11), (.17, 0), (-.12, .11), (-.06, 0)], .06, IVORY, r=.012, at=(1.5, -.3, 0))])
c = [base('#efe7da'), b(-.85, .2, 2.3, .1, CYAN, .12)] + [b(-1.85 + (i % 8) * .285, .05 - (i // 8) * .19, .22, .14, RED if i == 11 else '#c9c1b4', .11) for i in range(16)] + [b(1.35, 0, 1.2, .34, INK, .2), b(1.35, 0, .6, .07, IVORY, .28)]
part('booking', c)
s = [base('#2b5fd0')]
for i, col in enumerate((IVORY, IVORY, IVORY, IVORY)): s.append(b(-1.5 + i * 1.0, 0, .86, .46, col, .12))
s += [extr([(-.13, -.15), (.13, -.15), (.15, .1), (-.15, .1)], .12, RED, r=.02, at=(-1.5, -.27, 0)), ring(.07, .018, INK, at=(-1.5, -.27, .1), rot=(math.pi / 2, 0, 0), arc=.5), cyl(.12, .26, CYAN, .03, at=(-.5, -.3, -.14), seg=28), ring(.07, .022, CYAN, at=(-.36, -.3, 0), rot=(math.pi / 2, 0, 0), seg=24), lathe(rounded([(0, 0), (.1, 0), (.13, .16), (0, .16)], .02), '#d9825b', seg=24, at=(.5, -.3, -.17)), ball(.11, '#3aa873', at=(.5, -.3, .07)), box(.26, .16, .22, AMBER, .03, at=(1.5, -.28, -.13)), box(.05, .17, .23, IVORY, .01, at=(1.5, -.28, -.13))]
part('shop', s)
k = [base(NAVY)] + [ball(.02, IVORY, at=(-2 + (i * .618 % 1) * 4, -.17, -.22 + (i * .383 % 1) * .44), glow=.8, seg=8) for i in range(16)]
k += [ball(.2, CYAN, at=(-1.35, -.32, 0), rough=.2), ring(.3, .025, AMBER, at=(-1.35, -.32, 0), rot=(.35, .3, 0)), ball(.16, RED, at=(1.45, -.3, .02), rough=.2), ball(.07, IVORY, at=(1.72, -.3, .12)), lathe(rounded([(0, 0), (.08, 0), (.12, .2), (.05, .4), (0, .44)], .05), IVORY, seg=24, at=(0, -.32, -.18)), lathe([(.075, .33), (.05, .41), (0, .455)], RED, seg=24, at=(0, -.32, -.18)), ball(.04, CYAN, at=(0, -.43, .06)), extr([(-.2, -.18), (.2, -.18), (0, .06)], .04, RED, r=.012, at=(0, -.3, 0))]
part('scene', k)
q = [base(CYAN)]
for i in range(5): x = -1.55 + i * .78; q += [b(x, 0, .62, .46, WHITE, .1 + i * .02), b(x, .14, .5, .09, (RED, AMBER, GREEN, INK, BLUE)[i], .16 + i * .02), b(x - .08, 0, .32, .05, LINE, .16 + i * .02), b(x - .04, -.1, .4, .05, LINE, .16 + i * .02)]
part('pages', q)
export('rows')
