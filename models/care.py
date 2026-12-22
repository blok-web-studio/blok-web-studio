import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# server pucks for the care plans, and what each plan adds
def puck(name, c, trim, led):
    pr = rounded([(0, 0), (1.0, 0), (1.05, .1), (1.05, .2), (.98, .23), (.98, .33), (1.05, .36), (1.05, .46), (1.0, .56), (.8, .56), (.76, .51), (0, .51)], .035, 4)
    o = [lathe(pr, c, seg=72, rough=.32), ring(.98, .035, trim, at=(0, 0, .28), rough=.4), ring(.55, .02, trim, at=(0, 0, .515)), cyl(.2, .045, trim, .02, at=(0, 0, .5), seg=36)]
    for i, a in enumerate((-112, -100, -88)): q = ball(.045, led if i < 2 else AMBER, at=(math.cos(math.radians(a)) * 1.045, math.sin(math.radians(a)) * 1.045, .41), glow=.85); o.append(q)
    for a in range(-64, -20, 9): v = box(.03, .05, .1, trim, .012, seg=1); move(v, at=(0, -1.045, .36), rot=(0, 0, 0)); move(v, rot=(0, 0, a + 90)); o.append(v)
    part(name, o)
puck('ivory', '#efe8dd', '#a79f93', '#46e07a'); puck('red', RED, '#7d121d', '#8dffb0'); puck('ink', '#2a2b2d', '#4a4d50', '#46e07a')
# padlock
part('lock', [extr(rrect(.95, .8, .16), .42, AMBER, r=.07, at=(0, 0, .42), seg=5, rough=.25, metal=.35), tube([(-.27, 0, .75), (-.27, 0, 1.1), (-.2, 0, 1.33), (0, 0, 1.4), (.2, 0, 1.33), (.27, 0, 1.1), (.27, 0, .75)], .075, STEEL['c'], metal=1, rough=.25), coin(.1, .06, INK, .02, at=(0, -.22, .48)), box(.07, .06, .2, INK, .02, at=(0, -.22, .26))])
# wrench
p = [(-.15, 0), (.15, 0), (.13, 1.25), (.36, 1.45), (.4, 1.75), (.28, 1.98), (.14, 2.02), (.14, 1.66), (0, 1.56), (-.14, 1.66), (-.14, 2.02), (-.28, 1.98), (-.4, 1.75), (-.36, 1.45), (-.13, 1.25)]
part('wrench', [extr(p, .2, STEEL['c'], r=.05, seg=4, metal=1, rough=.3, smooth=50), extr(rrect(.34, 1.0, .16), .26, RED, r=.07, at=(0, 0, .5), seg=4)])
export('care')
