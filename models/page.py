import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# one page: a thick card with big plain blocks on it
W, H = 4.1, 6.1
Y = -.3
part('sheet', [extr(rrect(W, H, .34, 9), .44, WHITE, r=.12, at=(0, 0, H / 2), seg=6, rough=.45), ball(.15, RED, at=(-W / 2 + .5, -.24, H - .45), scale=(1, .6, 1), rough=.25), *[box(.42, .12, .13, INK, .06, at=(.35 + i * .56, -.24, H - .51)) for i in range(3)]])
hz = 4.25
part('hero', [panel(W - .5, 1.9, .26, RED, .24, .08, at=(0, Y, hz), seg=5, rough=.35)])
part('sun', [coin(.62, .24, IVORY, .08, at=(.92, Y - .22, hz), rough=.3)])
part('headline', [box(1.35, .18, .24, IVORY, .09, at=(-.85, Y - .18, hz + .32)), box(1.0, .18, .24, IVORY, .09, at=(-1.02, Y - .18, hz - .08))])
part('button', [box(.8, .26, .34, INK, .13, at=(-1.12, Y - .2, hz - .62), seg=5, rough=.3)])
def heart(x, z):
    p = [(.031 * 16 * math.sin(t) ** 3 * .62, .031 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .62) for t in (2 * math.pi * i / 48 for i in range(48))]
    return extr(p, .2, IVORY, r=.07, at=(x, Y - .2, z + .03), seg=5, rough=.25)
def star(x, z):
    p = [((.36 if i % 2 == 0 else .19) * math.sin(math.pi * i / 5), (.36 if i % 2 == 0 else .19) * math.cos(math.pi * i / 5)) for i in range(10)]
    return extr(p, .2, IVORY, r=.06, at=(x, Y - .2, z), seg=5, rough=.25)
part('card1', [panel(1.7, 1.2, .26, CYAN, .2, .08, at=(-.95, Y, 2.5), seg=5, rough=.36), heart(-.95, 2.5)])
part('card2', [panel(1.7, 1.2, .26, GREEN, .2, .08, at=(.95, Y, 2.5), seg=5, rough=.36), star(.95, 2.5)])
part('lines', [box(3.3, .13, .15, LINE, .06, at=(0, -.24, 1.52)), box(2.2, .13, .15, LINE, .06, at=(-.55, -.24, 1.22))])
part('footer', [panel(W - .5, .56, .26, INK, .2, .08, at=(0, Y, .68), seg=5, rough=.35)])
export('page')
