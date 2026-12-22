import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
W, HH = 5.4, 5.0
o = [box(W, 1.7, .3, WOOD, .08, at=(0, 0, 0), rough=.55), box(W - .1, .16, HH, IVORY, .06, at=(0, .72, .2), rough=.6)]
for s in (-1, 1): o += [box(.2, 1.5, HH, WHITE, .07, at=(s * (W / 2 - .12), .05, .2), rough=.5)]
for z in (1.85, 3.4): o += [box(W - .3, 1.25, .15, WOOD, .05, at=(0, .12, z), rough=.55)]
for z in (.3, 2.0, 3.55):
    for x in (-1.75, 0, 1.75): pass
part('shelf', o)
o = [box(W + .3, .3, .62, RED, .1, at=(0, -.12, HH + .15)), text('SHOP', .52, .1, IVORY, r=.015, at=(0, -.3, HH + .28))]
n = 9; w = (W + .3) / n
for i in range(n):
    c = (RED, IVORY)[i % 2]; x = -(W + .3) / 2 + w * (i + .5); sl = extr(rrect(w * .995, .07, .03, 2), 1.15, c, r=.01, seg=2, rough=.55); move(sl, rot=(24, 0, 0)); move(sl, at=(x, -.72, HH - .08)); o.append(sl)
    fl = coin(w / 2 * .985, .07, c, .02, seg=24); o.append(move(fl, at=(x, -1.235, HH - .34)))
part('awning', o)
def row(k): return (.3, 2.0, 3.55)[k]
Y = -.2
part('mug', [lathe(rounded([(0, 0), (.32, 0), (.36, .72), (.31, .72), (.28, .08), (0, .08)], .05), CYAN, at=(0, 0, 0), rough=.22), ring(.2, .06, CYAN, at=(.4, 0, .37), rot=(math.pi / 2, 0, 0), rough=.22), cyl(.3, .02, '#4a2c1c', .005, at=(0, 0, .6), rough=.15), panel(.3, .3, .04, IVORY, .15, .01, at=(0, -.345, .36))], at=(-1.8, Y, row(1)), rot=(0, 0, 20))
lf = []
for i, (a, t, h) in enumerate(((0, .55, .85), (60, .62, .7), (125, .5, .95), (185, .6, .75), (245, .6, .8), (305, .5, .9))):
    f = extr(leaf(.32, .82, .5), .05, ('#3aa873', '#2f8f63')[i % 2], r=.02, rough=.4); move(f, rot=(-math.degrees(t) * .75, 0, 0), s=h); move(f, at=(0, -.03, .5), rot=(0, 0, a)); lf.append(f)
part('plant', [lathe(rounded([(0, 0), (.27, 0), (.36, .5), (.4, .5), (.4, .6), (.32, .6), (.3, .5), (0, .5)], .035), '#d9825b', rough=.6), cyl(.31, .03, '#4a3526', .01, at=(0, 0, .48), rough=.9), *lf], at=(0, Y, row(0)))
part('books', [*[x for i, (c, w) in enumerate(((RED, 1.05), (CYAN, .95), (AMBER, .85))) for x in (box(w, .72, .2, c, .04, at=((i % 2) * .05, 0, i * .21)), box(w - .06, .7, .12, IVORY, .01, at=(.05 + (i % 2) * .05, -.02, .04 + i * .21), rough=.8))], ball(.17, GREEN, at=(.05, 0, .78), rough=.2), tube([(.05, 0, .93), (.07, 0, 1.0), (.12, 0, 1.05)], .018, WOOD)], at=(1.75, Y, row(1)), rot=(0, 0, 12))
o = [ring(.42, .07, INK, at=(0, 0, .55), rot=(math.pi / 2, 0, 0), arc=.5), ring(.42, .1, RED, at=(0, 0, .56), rot=(math.pi / 2, 0, 0), arc=.5)]
for s in (-1, 1): c = [cyl(.27, .17, RED, .06, rough=.25), cyl(.23, .16, INK, .07, at=(0, 0, .15), rough=.7), cyl(.15, .03, IVORY, .01, at=(0, 0, -.015))]; move(c, rot=(0, -90 * s, 0)); move(c, at=(s * .46, 0, .34)); o += c
part('headphones', o, at=(0, Y, row(2)), rot=(0, 0, -14))
o = [extr([(-.4, 0), (.4, 0), (.46, .86), (-.46, .86)], .46, GREEN, r=.035, at=(0, 0, 0), rough=.55)]
for y in (-.13, .13): o.append(tube([(-.2, y, .84), (-.2, y, 1.12), (0, y, 1.2), (.2, y, 1.12), (.2, y, .84)], .03, INK))
o += [coin(.17, .05, IVORY, .015, at=(0, -.24, .45)), coin(.09, .05, RED, .015, at=(0, -.27, .45))]
part('bag', o, at=(1.78, Y, row(0)), rot=(0, 0, -16)); move(PARTS[-1], s=1.08)
part('camera', [box(.98, .4, .62, INK, .1, seg=5), box(.98, .42, .2, IVORY, .06, at=(0, 0, .44)), box(.32, .32, .16, INK, .06, at=(0, 0, .6)), coin(.27, .22, INK, .04, at=(0, -.28, .3)), coin(.2, .08, STEEL['c'], .03, at=(0, -.4, .3), rough=.25, metal=1), ball(.16, '#1b3a5c', at=(0, -.38, .3), scale=(1, .5, 1), rough=.04), cyl(.07, .07, RED, .02, at=(.34, 0, .63)), panel(.16, .1, .04, '#ffe9b0', .03, .01, at=(-.34, -.21, .54), glow=.4)], at=(-1.78, Y, row(2)), rot=(0, 0, 16))
part('teapot', [lathe(rounded([(0, 0), (.28, 0), (.44, .24), (.38, .52), (.16, .62), (0, .62)], .12, 6), AMBER, rough=.2), lathe(rounded([(0, 0), (.2, 0), (.14, .08), (.04, .1), (.07, .18), (0, .22)], .03), AMBER, seg=32, at=(0, 0, .61), rough=.2), tube([(.36, 0, .2), (.56, 0, .28), (.6, 0, .5), (.72, 0, .56)], .07, AMBER, taper=[1.3, 1.1, .85, .7], rough=.2), ring(.2, .045, INK, at=(-.42, 0, .34), rot=(math.pi / 2, 0, 0))], at=(1.72, Y, row(2)), rot=(0, 0, 10))
part('gift', [box(.85, .75, .62, '#2b5fd0', .05), box(.93, .83, .2, '#2b5fd0', .05, at=(0, 0, .56)), box(.16, .85, .8, IVORY, .02, at=(0, 0, -.02)), box(.95, .15, .8, IVORY, .02, at=(0, 0, -.02)), ring(.14, .045, IVORY, at=(-.14, 0, .85), rot=(math.pi / 2, 0, 0)), ring(.14, .045, IVORY, at=(.14, 0, .85), rot=(math.pi / 2, 0, 0))], at=(-1.75, Y, row(0)), rot=(0, 0, -12))
part('candle', [lathe(rounded([(0, 0), (.3, 0), (.3, .6), (.27, .6), (.27, .5), (0, .5)], .03), '#e8b7a8', rough=.3), cyl(.012, .1, INK, .003, at=(0, 0, .5), seg=8), lathe(rounded([(0, 0), (.055, .06), (0, .22)], .03), '#ffc45e', seg=16, at=(0, 0, .58), glow=.9), panel(.34, .24, .04, IVORY, .04, .01, at=(0, -.3, .28))], at=(0, Y, row(1)))
# the till: a screen with a live chart
o = [extr(rrect(2.7, 2.1, .2), .22, INK, r=.06, at=(0, 0, 2.0), seg=4, rough=.3), panel(2.44, 1.84, .05, '#2a2d30', .12, .015, at=(0, -.12, 2.0), rough=.25), box(.5, .3, 1.0, INK, .1, at=(0, .1, .2)), box(1.6, 1.0, .2, INK, .08, at=(0, .05, 0))]
o += [box(w, .05, .08, '#8d9296', .03, at=(-1.05 + w / 2, -.16, 2.66 - i * .17)) for i, w in enumerate((.9, .6))]
move(o, rot=(8, 0, 0)); part('till', o, at=(4.0, -1.5, 0), rot=(0, 0, 16))
for i, (h, c) in enumerate(((.42, CYAN), (.74, GREEN), (.58, AMBER), (1.05, RED))): b = [box(.32, .16, h, c, .06)]; move(b, at=(-.62 + i * .46, -.24, 1.25), rot=(0, 0, 0)); move(b, rot=(8, 0, 0)); part(f'bar{i}', b, at=(4.0, -1.5, 0), rot=(0, 0, 16))
export('shop')
