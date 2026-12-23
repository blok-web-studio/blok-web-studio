import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# a toy market shelf with nine plain goods, and a chart board beside it
W, HH = 5.4, 5.0
o = [box(W, 1.7, .3, WHITE, .12, rough=.5), box(W - .1, .18, HH, WHITE, .08, at=(0, .72, .2), rough=.55)]
for s in (-1, 1): o += [box(.24, 1.5, HH, WHITE, .1, at=(s * (W / 2 - .12), .05, .2), rough=.5)]
for z in (1.85, 3.4): o += [box(W - .3, 1.25, .15, WHITE, .06, at=(0, .12, z), rough=.5)]
part('shelf', o)
AW = W + .4; n = 7; w = AW / n
o = [box(AW, .4, .42, RED, .14, at=(0, -.12, HH + .15), seg=5)]
for i in range(n):
    c = (RED, IVORY)[i % 2]; x = -AW / 2 + w * (i + .5)
    pts = [(-w / 2, .5), (-w / 2, -.45), *[(-w / 2 * math.cos(math.pi * k / 14), -.45 - w / 2 * .8 * math.sin(math.pi * k / 14)) for k in range(1, 14)], (w / 2, -.45), (w / 2, .5)]
    s = extr(pts, .14, c, r=.045, seg=3, rough=.5); move(s, rot=(-58, 0, 0)); move(s, at=(x, -.72, HH + .12)); o.append(s)
part('awning', o)
Y = -.2
def row(k): return (.3, 2.0, 3.55)[k]
def good(name, o, x, k, yaw=0): part(name, o, at=(x, Y, row(k)), rot=(0, 0, yaw))
def letter(ch, c, s=1.12): return [text(ch, s / .7, .55, c, r=.05, rough=.3, smooth=40)]
good('gift', [box(1.0, .85, .85, CYAN, .09), box(.2, .9, .89, IVORY, .04, at=(0, 0, -.01)), ball(.17, IVORY, at=(0, 0, .95))], -1.7, 0, -12)
good('plant', [lathe(rounded([(0, 0), (.32, 0), (.42, .55), (0, .55)], .07), '#d9825b', rough=.5), ball(.46, '#3f9a5f', at=(0, 0, .82), rough=.45)], 0, 0)
good('letter3', letter('K', INK), 1.7, 0, -8)
good('mug', [cyl(.42, .82, GREEN, .09, rough=.25), ring(.22, .075, GREEN, at=(.46, 0, .42), rot=(math.pi / 2, 0, 0), rough=.25)], -1.75, 1, 14)
good('ballA', [ball(.48, RED, at=(0, 0, .48), rough=.25)], 0, 1)
good('bag', [extr([(-.42, 0), (.42, 0), (.46, .8), (-.46, .8)], .5, AMBER, r=.08, at=(0, 0, 0), seg=5, rough=.45), ring(.2, .05, INK, at=(0, 0, .8), rot=(math.pi / 2, 0, 0), arc=.5)], 1.7, 1, -10)
good('letter1', letter('B', RED, 1.0), -1.7, 2, 10)
good('tin', [cyl(.42, .8, CYAN, .08), cyl(.44, .16, IVORY, .05, at=(0, 0, .72))], 0, 2)
good('letter2', letter('L', GREEN, 1.0), 1.65, 2, -8)
part('board', [extr(rrect(2.8, 2.9, .24), .4, INK, r=.11, at=(0, 0, 1.45), seg=5, rough=.32), ring(.36, .12, GREEN, at=(-.72, -.22, 2.2), rot=(math.pi / 2, 0, 0), arc=.72), box(.95, .1, .14, IVORY, .06, at=(.55, -.22, 2.3)), box(.65, .1, .14, IVORY, .06, at=(.4, -.22, 2.0))], at=(4.1, -1.1, 0), rot=(0, 0, 14))
for i, (h, c) in enumerate(((.5, CYAN), (.85, GREEN), (.65, AMBER), (1.2, RED))): part(f'bar{i}', [box(.4, .24, h, c, .09, at=(-.84 + i * .56, -.27, .3))], at=(4.1, -1.1, 0), rot=(0, 0, 14))
export('shop')
