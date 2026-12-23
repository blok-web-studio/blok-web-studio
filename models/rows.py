import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the builder's rows: name, depth and width match src/world/builder.ts. A few big blocks on each
W, R = 4.4, .62
def base(c, h=R): return extr(rrect(W, h, .16), .3, c, r=.08, seg=5, rough=.36)
Y = -.16
def b(x, z, w, h, c, d=.16): return panel(w, h, d, c, min(w, h) * .32, .05, at=(x, Y - d * .3, z), seg=4)
def dot(x, r, c, z=0): return coin(r, .16, c, .05, at=(x, Y - .06, z))
CREAM = '#efe7da'
part('opening', [base(RED, 1.3), coin(.42, .22, IVORY, .07, at=(1.4, -.24, 0)), b(-1.1, .3, 1.7, .2, IVORY), b(-1.4, 0, 1.1, .2, IVORY), b(-1.58, -.37, .75, .27, INK, .2)])
part('about', [base(CREAM), dot(-1.72, .22, AMBER), b(.15, .1, 2.8, .1, LINE), b(-.25, -.1, 2.0, .1, LINE)])
part('menu', [base(AMBER), *[b(-1.1, z, 1.7, .11, INK) for z in (.13, -.13)], *[b(1.35, z, .7, .11, INK) for z in (.13, -.13)]])
part('gallery', [base(CREAM), *[b(-1.5 + i * 1.0, 0, .84, .4, c) for i, c in enumerate((RED, CYAN, GREEN, INK))]])
def star(x, r=.17): return extr([((r if j % 2 == 0 else r * .52) * math.sin(math.pi * j / 5), (r if j % 2 == 0 else r * .52) * math.cos(math.pi * j / 5)) for j in range(10)], .12, IVORY, r=.03, seg=3, at=(x, -.22, 0))
part('reviews', [base(GREEN), *[star(-1.65 + i * .46) for i in range(5)], b(1.25, 0, 1.2, .12, INK)])
part('map', [base('#8fd3c4'), b(-.6, 0, 2.6, .12, IVORY, .1), b(-1.0, 0, .12, .5, IVORY, .1), ball(.16, RED, at=(-.2, -.34, .1)), lathe([(0, 0), (.08, .16), (.125, .24)], RED, seg=24, at=(-.2, -.34, -.22)), dot(1.55, .22, IVORY)])
part('contact', [base(INK), b(-1.32, 0, 1.35, .34, IVORY), b(.2, 0, 1.35, .34, IVORY), b(1.5, 0, .9, .36, RED, .22)])
part('booking', [base(CREAM), *[b(-1.82 + i * .44, z, .34, .2, RED if (i == 3 and z < 0) else CYAN) for i in range(6) for z in (.13, -.13)], b(1.4, 0, 1.1, .34, INK, .2)])
part('shop', [base('#2b5fd0'), *[b(-1.5 + i * 1.0, 0, .84, .44, IVORY, .12) for i in range(4)], ball(.14, RED, at=(-1.5, -.3, 0)), box(.24, .2, .24, GREEN, .05, at=(-.5, -.3, -.12)), cyl(.13, .26, AMBER, .04, at=(.5, -.3, -.13), seg=28), ball(.14, CYAN, at=(1.5, -.3, 0))])
part('scene', [base(NAVY), ball(.21, AMBER, at=(-1.3, -.34, 0)), box(.36, .36, .36, RED, .07, at=(0, -.34, -.18)), lathe(rounded([(0, 0), (.22, 0), (0, .42)], .04, 4), CYAN, seg=36, at=(1.3, -.34, -.2))])
part('pages', [base(CYAN), *[b(-1.5 + i * .75, 0, .6, .44, WHITE) for i in range(5)], *[b(-1.5 + i * .75, .1, .4, .12, c, .28) for i, c in enumerate((RED, AMBER, GREEN, INK, RED))]])
export('rows')
