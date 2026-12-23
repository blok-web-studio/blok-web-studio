import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# six pages in a row, each with its own colour and one big shape
W, H = 2.9, 4.1
def pg(c, *more): return [extr(rrect(W, H, .26), .3, WHITE, r=.09, at=(0, 0, H / 2), seg=5, rough=.45), ball(.1, c, at=(-W / 2 + .36, -.17, H - .32), scale=(1, .6, 1)), *[box(.26, .08, .09, INK, .04, at=(.38 + i * .36, -.17, H - .365)) for i in range(3)], *more]
def blk(x, z, w, h, c, t=.2): return panel(w, h, t, c, .17, .06, at=(x, -.2, z), seg=4, rough=.36)
def ln(z, w=2.3, c=LINE): return box(w, .1, .13, c, .05, at=(-(2.3 - w) / 2, -.17, z))
P = [
 ('home', pg(RED, blk(0, 2.7, 2.4, 1.3, RED), coin(.4, .18, IVORY, .06, at=(.55, -.36, 2.7)), box(.8, .14, .17, IVORY, .06, at=(-.55, -.33, 2.75)), box(.55, .14, .17, IVORY, .06, at=(-.67, -.33, 2.4)), *[blk(-.82 + i * .82, 1.35, .7, .85, c) for i, c in enumerate((CYAN, GREEN, AMBER))], ln(.5))),
 ('about', pg(CYAN, coin(.72, .24, CYAN, .08, at=(0, -.2, 2.65)), ln(1.45), ln(1.12), ln(.79, 1.5))),
 ('services', pg(GREEN, *[blk(x, z, 1.1, 1.0, GREEN if (i + j) % 2 == 0 else SAND) for i, x in enumerate((-.62, .62)) for j, z in enumerate((2.75, 1.55))], ln(.55, 1.6))),
 ('gallery', pg(AMBER, blk(-.62, 2.4, 1.1, 1.75, AMBER), blk(.62, 2.75, 1.1, 1.05, INK), blk(.62, 1.2, 1.1, 1.75, RED), blk(-.62, .9, 1.1, 1.0, CYAN))),
 ('find', pg(INK, blk(0, 2.35, 2.4, 1.9, '#8fd3c4'), ball(.34, RED, at=(0, -.5, 2.65)), lathe([(0, 0), (.16, .32), (.27, .5)], RED, seg=32, at=(0, -.5, 1.95)), ln(.9), ln(.55, 1.4))),
 ('contact', pg(RED, blk(0, 2.85, 2.4, .5, SAND), blk(0, 2.15, 2.4, .5, SAND), blk(0, 1.45, 2.4, .5, SAND), blk(-.6, .68, 1.2, .5, RED, .28)))]
for i, (name, o) in enumerate(P): part(name, o, at=(-2.5 + i * 1.12, -1.7 + i * 1.02, 0))
export('business')
