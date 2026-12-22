import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
W, H = 3.0, 4.3
def sheet(tab, bar):
    o = [extr(rrect(W, H, .2), .2, WHITE, r=.05, at=(0, 0, H / 2), rough=.45), panel(W - .24, .36, .05, bar, .12, .018, at=(0, -.11, H - .3))]
    o += [ball(.055, IVORY, at=(-W / 2 + .32 + i * .16, -.14, H - .3), scale=(1, .6, 1)) for i in range(3)]
    o += [box(.34, .05, .07, IVORY, .025, at=(W / 2 - .4 - i * .44, -.14, H - .335)) for i in range(3)]
    return o + [extr(rrect(.95, .5, .14), .2, tab, r=.05, at=(0, 0, H + .1))]
def bars(x, z, ws, c=LINE, h=.1, gap=.2): return [box(w, .06, h, c, .03, at=(x + w / 2, -.12, z - i * gap)) for i, w in enumerate(ws)]
def pic(x, z, w, h, c, d=.12): return panel(w, h, d, c, .1, .03, at=(x, -.14, z))
P = []
# home
o = sheet(RED, RED) + [pic(0, 3.0, W - .4, 1.35, RED, .2), coin(.42, .2, IVORY, .06, at=(.68, -.3, 3.0)), box(.95, .1, .16, IVORY, .05, at=(-.65, -.27, 3.2)), box(.7, .1, .16, IVORY, .05, at=(-.77, -.27, 2.94)), box(.56, .14, .24, INK, .1, at=(-.84, -.29, 2.52))]
o += [pic(-.88 + i * .88, 1.62, .76, .9, c) for i, c in enumerate((CYAN, GREEN, AMBER))] + bars(-1.2, .85, (2.4, 1.7)); P.append(('home', o))
# about: a portrait
o = sheet(CYAN, CYAN) + [pic(-.62, 2.75, 1.3, 1.7, CYAN), coin(.3, .16, '#f3c9a5', .07, at=(-.62, -.26, 2.98)), extr([(-.46, -.34), (.46, -.34), (.42, .02), (.24, .2), (-.24, .2), (-.42, .02)], .16, RED, r=.06, at=(-.62, -.25, 2.3), seg=4), lathe(rounded([(0, 0), (.32, 0), (.3, .14), (.16, .26), (0, .3)], .04), INK, seg=28, at=(-.62, -.22, 3.06))]
o += bars(.2, 3.3, (1.05, .85, 1.0, .6)) + bars(-1.25, 1.35, (2.5, 2.5, 2.1, 1.3)); P.append(('about', o))
# services: icon grid
o = sheet(GREEN, GREEN)
for i in range(6):
    x, z = -.88 + (i % 3) * .88, 2.95 - (i // 3) * 1.25; c = (GREEN, CYAN, AMBER, RED, INK, GREEN)[i]
    o += [pic(x, z, .76, 1.05, SAND), coin(.2, .14, c, .05, at=(x, -.24, z + .18)), box(.5, .05, .07, LINE, .025, at=(x, -.22, z - .24)), box(.34, .05, .07, LINE, .025, at=(x, -.22, z - .38))]
P.append(('services', o + bars(-.9, .75, (1.8,))))
# gallery
o = sheet(AMBER, AMBER) + [pic(-.5, 3.05, 1.5, 1.15, CYAN), pic(.88, 2.76, .82, 1.72, RED), pic(-.88, 1.86, .74, 1.0, AMBER), pic(-.02, 1.86, .74, 1.0, GREEN), pic(.88, 1.24, .82, 1.1, NAVY), pic(-.46, .95, 1.56, .6, SAND), ball(.17, AMBER, at=(-.1, -.26, 3.3)), extr([(-.68, -.42), (.68, -.42), (.3, .1), (.08, -.1), (-.26, .26)], .1, IVORY, r=.03, at=(-.5, -.23, 2.98))]; P.append(('gallery', o))
# find us: map and pin
o = sheet(INK, INK) + [pic(0, 2.55, W - .4, 2.2, '#9fd8c6'), box(2.5, .05, .16, IVORY, .02, at=(0, -.21, 2.3)), box(.16, .05, 2.1, IVORY, .02, at=(-.45, -.21, 1.5)), extr([(-.5, -.5), (.55, -.5), (.55, .1), (.1, .3), (-.5, .15)], .06, '#7cbf6b', r=.02, at=(.55, -.21, 3.1)), extr([(-.4, -.25), (.5, -.25), (.5, .2), (-.4, .32)], .06, CYAN, r=.02, at=(.6, -.21, 1.85))]
pin = [ball(.27, RED, at=(-.1, -.44, 3.0)), lathe([(0, 0), (.13, .36), (.2, .5)], RED, seg=28, at=(-.1, -.44, 2.42)), ball(.1, IVORY, at=(-.1, -.66, 3.03))]
P.append(('find', o + pin + bars(-1.2, 1.05, (1.3, .9)))) 
# contact: a letter
o = sheet(RED, RED) + [panel(2.1, 1.35, .24, IVORY, .12, .05, at=(0, -.2, 2.8)), extr([(-1.0, .62), (1.0, .62), (0, -.18)], .1, '#ddd4c7', r=.035, at=(0, -.35, 2.78)), coin(.2, .12, RED, .05, at=(0, -.43, 2.66))]
o += [panel(2.4, .34, .09, SAND, .1, .025, at=(0, -.13, z)) for z in (1.72, 1.24)] + [box(1.0, .16, .34, RED, .12, at=(-.68, -.16, .5))]; P.append(('contact', o))
n = len(P)
for i, (name, o) in enumerate(P): part(name, o, at=(-2.75 + i * 1.18, -1.55 + i * .78, .34), rot=(0, 0, -24))
rk = []
for s in (-1, 1): rk.append(box(8.4, .34, .3, WOOD, .09, at=(0, s * .92, 0), rough=.55))
for i in range(n): rk.append(box(.24, 2.5, .3, '#96602f', .07, at=(-3.45 + i * 1.38, 0, .2), rough=.55))
move(rk, rot=(0, 0, 33.4)); move(rk, at=(.2, .4, 0)); part('rack', rk)
export('business')
