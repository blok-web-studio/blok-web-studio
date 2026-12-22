import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
W, H = 4.1, 6.1
# the sheet: a thick card in a foot, with a browser bar and shallow trays the parts sit in
pts = rrect(W, H, .26, 9)
sheet = [extr(pts, .34, WHITE, r=.07, at=(0, 0, H / 2 + .22), seg=5, rough=.45)]
sheet += [panel(W - .3, .5, .07, '#e9e2d7', .16, .025, at=(0, -.175, H - .13), rough=.5)]
for i, c in enumerate((RED, AMBER, GREEN)): sheet.append(ball(.085, c, at=(-W / 2 + .42 + i * .25, -.215, H - .13), scale=(1, .6, 1), rough=.25))
sheet += [panel(1.9, .25, .06, WHITE, .125, .02, at=(.45, -.215, H - .13), rough=.4), ring(.055, .014, LINE, at=(-.33, -.255, H - .13), rot=(math.pi / 2, 0, 0))]
sheet += [box(3.1, 1.25, .3, INK, .12, at=(0, 0, 0), seg=5, rough=.4), box(2.8, .95, .1, '#2f2f2f', .05, at=(0, 0, .27))]
part('sheet', sheet)
# opening picture: a framed landscape with depth
hw, hh, hz = W - .5, 2.0, 4.72
fr = [extr(rrect(hw, hh, .2), .3, RED, r=.05, at=(0, -.3, hz), seg=4, holes=[rrect(1.62, 1.6, .16)] , rough=.35)]
move(fr[0], (0, 0, 0))
o = [extr(rrect(hw, hh, .2), .16, RED, r=.05, at=(0, -.25, hz), seg=4, rough=.35)]
bpy.data.objects.remove(fr[0])
px = .86
o += [panel(1.66, 1.62, .1, IVORY, .2, .035, at=(px, -.36, hz), rough=.5), panel(1.5, 1.46, .05, '#8fd6e8', .15, .02, at=(px, -.415, hz), rough=.5)]
def hill(c, y, h0, amp, ph):
    n = 22; w = 1.4; top = [(-w / 2 + w * i / n, h0 + amp * math.sin(ph + i / n * 5.2)) for i in range(n + 1)]
    return extr([(-w / 2, -.7), *[(x, min(.6, z)) for x, z in top][:0], (w / 2, -.7), *reversed(top)], .07, c, r=.015, at=(px, y, hz), seg=2, rough=.5)
o += [hill('#4aa583', -.45, -.05, .16, .4), hill(GREEN, -.505, -.28, .11, 2.4), hill('#d9c48e', -.55, -.5, .05, 4.2)]
for x, s in ((-.42, 1), (-.22, .72), (.5, .85)):
    o += [cyl(.025 * s, .16 * s, WOOD, .005, at=(px + x * .9, -.6, hz - .5), seg=12), lathe(rounded([(0, 0), (.13 * s, 0), (0, .36 * s)], .02, 3), '#2f7d5b', seg=20, at=(px + x * .9, -.6, hz - .37))]
part('hero', o)
part('sun', [ball(.25, AMBER, at=(px + .34, -.52, hz + .4), rough=.22)])
part('headline', [box(1.3, .16, .2, IVORY, .06, at=(-.98, -.4, hz + .42), rough=.35), box(1.02, .16, .2, IVORY, .06, at=(-1.12, -.4, hz + .12), rough=.35), box(.62, .1, .1, '#f3a9ae', .04, at=(-1.32, -.37, hz - .12))])
part('button', [box(.98, .24, .38, INK, .16, at=(-1.14, -.44, hz - .74), seg=6, rough=.28), box(.5, .06, .08, IVORY, .03, at=(-1.14, -.565, hz - .59))])
# three cards with small pictures standing off them
cw, cz = 1.1, 2.72
def card(name, x, c, icon): part(name, [panel(cw, 1.36, .2, c, .17, .05, at=(x, -.27, cz), seg=4, rough=.36), panel(cw - .24, .62, .05, IVORY, .11, .02, at=(x, -.38, cz + .22), rough=.5), box(.66, .06, .09, IVORY, .03, at=(x, -.38, cz - .3)), box(.42, .06, .08, IVORY, .03, at=(x, -.38, cz - .48)), *icon(x, -.44, cz + .22)])
def cup(x, y, z): return [lathe(rounded([(0, 0), (.13, 0), (.17, .26), (.145, .26), (.12, .05), (0, .05)], .015, 3), RED, seg=32, at=(x - .03, y - .04, z - .14), rough=.25), ring(.075, .024, RED, at=(x + .15, y - .04, z), rot=(math.pi / 2, 0, 0), rough=.25), lathe([(0, 0), (.14, 0)], '#5a3a26', seg=32, at=(x - .03, y - .04, z + .085))]
def heart(x, y, z):
    p = [(.021 * 16 * math.sin(t) ** 3 * .62, .021 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .62) for t in (2 * math.pi * i / 48 for i in range(48))]
    return [extr(p, .14, RED, r=.05, at=(x, y, z + .02), seg=5, rough=.22)]
def star(x, y, z):
    p = [((.23 if i % 2 == 0 else .115) * math.sin(math.pi * i / 5), (.23 if i % 2 == 0 else .115) * math.cos(math.pi * i / 5)) for i in range(10)]
    return [extr(p, .12, AMBER, r=.035, at=(x, y, z), seg=4, rough=.25)]
card('card1', -1.22, CYAN, cup); card('card2', 0, GREEN, heart); card('card3', 1.22, '#f3ddb1', star)
part('lines', [box(3.3, .1, .13, LINE, .05, at=(0, -.21, 1.66)), box(2.9, .1, .13, LINE, .05, at=(-.2, -.21, 1.4)), box(1.9, .1, .13, LINE, .05, at=(-.7, -.21, 1.14))])
part('footer', [panel(W - .5, .52, .2, INK, .15, .045, at=(0, -.27, .72), rough=.35), *[box(.5, .05, .08, '#8b8680', .025, at=(-1.4 + i * .68, -.38, .68)) for i in range(3)], *[ball(.085, c, at=(1.02 + i * .26, -.38, .72), scale=(1, .6, 1), rough=.25) for i, c in enumerate((RED, CYAN, GREEN))]])
# a chunky pointer about to press the button
p = [(0, 0), (0, -1.0), (.235, -.78), (.4, -1.14), (.58, -1.06), (.42, -.71), (.72, -.69)]
cur = [extr(p, .22, IVORY, r=.07, at=(0, 0, 0), seg=5, rough=.25), extr([(x * 1.0 , z) for x, z in p], .1, INK, r=.03, at=(.03, .13, -.03), seg=3)]
move(cur, (-.72, -.95, hz - .5), (0, -8, 0), .82); part('cursor', cur)
export('page')
