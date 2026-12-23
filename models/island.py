import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# a browser window with a small toy landscape coming out of it
FW, FH = 6.0, 5.4
def hollow(w, h, r):
    return list(reversed(rrect(w, h, r, 8)))
part('frame', [extr(rrect(FW, FH, .34, 8), .5, WHITE, r=.12, at=(0, 0, FH / 2), seg=6, rough=.42), panel(FW - .5, .56, .2, INK, .22, .06, at=(0, -.26, FH - .52), seg=4), *[ball(.13, c, at=(-FW / 2 + .68 + i * .4, -.38, FH - .52), scale=(1, .6, 1), rough=.25) for i, c in enumerate((RED, AMBER, GREEN))]])
part('sky', [panel(FW - .5, FH - 1.35, .16, '#a9dcec', .24, .05, at=(0, -.24, FH / 2 - .42), rough=.6)])
IZ = 1.75
part('island', [lathe(rounded([(0, -1.35), (.75, -1.3), (1.75, -.35), (1.8, 0), (0, 0)], .3, 8), '#b98350', seg=72, rough=.6), lathe(rounded([(0, -.28), (1.98, -.28), (1.98, .16), (0, .16)], .16, 6), GREEN, seg=72, rough=.5)], at=(.1, -1.55, IZ))
G = IZ + .15
hx, hy = -.25, -1.45
part('house', [box(1.35, 1.1, 1.0, IVORY, .09, rough=.45), extr([(-.92, 0), (.92, 0), (0, .85)], 1.36, RED, r=.09, at=(0, 0, .98), seg=5), panel(.36, .62, .1, CYAN, .12, .03, at=(-.28, -.56, .34)), panel(.34, .34, .1, AMBER, .08, .03, at=(.32, -.56, .55)), box(.24, .24, .5, INK, .05, at=(.42, .15, 1.45))], at=(hx, hy, G), rot=(0, 0, -8))
part('tree1', [cyl(.1, .4, '#8a5a34', .03, seg=24), ball(.48, '#3f9a5f', at=(0, 0, .78), rough=.45)], at=(1.2, -1.75, G))
part('tree2', [cyl(.1, .3, '#8a5a34', .03, seg=24), lathe(rounded([(0, 0), (.48, 0), (.05, 1.05), (0, 1.05)], .08, 5), '#2f8156', at=(0, 0, .26), rough=.45)], at=(-1.35, -1.25, G))
part('cloud1', [ball(.4, WHITE, at=(0, 0, 0)), ball(.3, WHITE, at=(-.42, 0, -.08)), ball(.32, WHITE, at=(.44, 0, -.07))], at=(-1.65, -.85, 4.0))
part('sun', [ball(.46, AMBER, rough=.25)], at=(1.75, -.95, 3.9))
export('island')
