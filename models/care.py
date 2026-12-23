import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# plain chunky pucks for the care plans, and what each plan adds
def puck(name, c, trim): part(name, [lathe(rounded([(0, 0), (1.05, 0), (1.05, .56), (.72, .56), (.68, .5), (0, .5)], .1, 6), c, seg=72, rough=.34), ball(.09, trim, at=(0, -1.04, .28), scale=(1, .5, 1), glow=.6)])
puck('ivory', '#f2ebe0', '#58d07c'); puck('red', RED, '#ffe1b0'); puck('ink', '#2a2b2d', '#58d07c')
part('lock', [extr(rrect(1.0, .85, .22), .5, AMBER, r=.14, at=(0, 0, .43), seg=6, rough=.3), tube([(-.28, 0, .75), (-.28, 0, 1.15), (-.18, 0, 1.38), (0, 0, 1.45), (.18, 0, 1.38), (.28, 0, 1.15), (.28, 0, .75)], .1, IVORY), coin(.13, .1, INK, .04, at=(0, -.27, .45))])
p = [(-.17, 0), (.17, 0), (.16, 1.0), (.42, 1.22), (.44, 1.6), (.3, 1.82), (.15, 1.82), (.15, 1.48), (-.15, 1.48), (-.15, 1.82), (-.3, 1.82), (-.44, 1.6), (-.42, 1.22), (-.16, 1.0)]
part('wrench', [extr(p, .34, CYAN if False else AMBER, r=.09, seg=5, rough=.32, smooth=50)])
export('care')
