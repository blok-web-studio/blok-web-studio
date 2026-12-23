import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# one toy for each step: an envelope, a small page, a tick, a flag
part('envelope', [extr(rrect(2.0, 1.4, .2), .42, IVORY, r=.13, at=(0, 0, .7), seg=6, rough=.45), extr([(-.86, .56), (.86, .56), (.12, -.1), (-.12, -.1)], .14, '#e2d8c9', r=.055, seg=4, at=(0, -.23, .7), rough=.45), coin(.25, .16, RED, .06, at=(0, -.33, .62))])
part('demo', [extr(rrect(1.75, 2.1, .2), .36, WHITE, r=.11, at=(0, 0, 1.05), seg=5, rough=.42), panel(1.4, .75, .2, RED, .15, .06, at=(0, -.22, 1.45), seg=4), panel(.62, .62, .2, CYAN, .13, .06, at=(-.39, -.22, .58), seg=4), panel(.62, .62, .2, AMBER, .13, .06, at=(.39, -.22, .58), seg=4)])
t = [(-.62, .02), (-.36, .28), (-.13, .05), (.42, .6), (.68, .34), (-.13, -.47)]
part('tick', [coin(1.02, .42, IVORY, .13, at=(0, 0, 1.02), rough=.42), extr(t, .22, RED, r=.08, seg=5, at=(-.03, -.27, .98))])
part('flag', [cyl(.5, .24, INK, .09), cyl(.085, 2.5, IVORY, .03, at=(0, 0, .12), seg=24), ball(.17, AMBER, at=(0, 0, 2.7)), extr([(0, 0), (1.35, .42), (0, .84)], .2, RED, r=.08, seg=5, at=(.09, 0, 1.65))])
export('steps')
