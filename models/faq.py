import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the box beside the questions, its lid and spring, and what comes out of it for each answer (names in site/config.ts)
W, H, T = 2.7, 2.2, .2
def wall(w, d, at): return box(w, d, H, RED, .09, at=at, seg=4, rough=.34)
part('box', [box(W, W, .24, RED, .09, seg=4), wall(W, T, (0, -(W - T) / 2, 0)), wall(W, T, (0, (W - T) / 2, 0)), wall(T, W - .1, (-(W - T) / 2, 0, 0)), wall(T, W - .1, ((W - T) / 2, 0, 0)), box(W - .35, W - .35, .05, '#7d1019', .01, at=(0, 0, .22)),
    text('?', 1.95, .26, IVORY, r=.05, at=(0, -W / 2 - .06, .42), rough=.3),
    *[ball(.1, '#ffd9a8', at=(x, -W / 2 + .01, z), scale=(1, .5, 1)) for x in (-1.08, 1.08) for z in (.26, 1.92)]])
part('lid', [box(W + .3, W + .3, .36, IVORY, .13, seg=6, rough=.34), ball(.2, AMBER, at=(0, 0, .42)), cyl(.26, .08, AMBER, .03, at=(0, 0, .33), seg=36)])
n = 150; TURNS = 5
part('spring', [tube([(math.cos(2 * math.pi * TURNS * i / n) * .42, math.sin(2 * math.pi * TURNS * i / n) * .42, 1.5 * i / n) for i in range(n + 1)], .06, '#d9dde1', res=1, metal=.9, rough=.28), cyl(.6, .12, AMBER, .045, at=(0, 0, 1.5), seg=48)])
at = lambda i: (4 + i * 2.4, 0, 0)
def card(x, z, w, h, c, d, y, corner=None, **k): return panel(w, h, d, c, corner or min(w, h) * .3, min(.045, h * .3, d * .45), at=(x, y - d / 2, z), seg=4, **k)
# a page
part('page', [card(0, .85, 1.5, 1.7, WHITE, .26, .13, .16), card(0, 1.32, 1.24, .5, CYAN, .12, -.09, .09), card(-.24, 1.38, .5, .09, IVORY, .06, -.19), card(-.32, 1.22, .34, .09, IVORY, .06, -.19), ball(.13, AMBER, at=(.36, -.24, 1.32)), card(-.33, .72, .56, .5, RED, .12, -.09, .09), card(.33, .72, .56, .5, GREEN, .12, -.09, .09), card(0, .27, 1.24, .2, INK, .12, -.09, .07)], at=at(0))
# a price tag
tag = [(-.62, 0), (.62, 0), (.62, 1.15), (.22, 1.62), (-.22, 1.62), (-.62, 1.15)]
hole = [(math.cos(2 * math.pi * i / 28) * .12, 1.33 + math.sin(2 * math.pi * i / 28) * .12) for i in range(28)]
part('tag', [extr(tag, .26, AMBER, r=.07, seg=5, holes=[hole], rough=.32), ring(.13, .045, IVORY, at=(0, -.13, 1.33), rot=(math.pi / 2, 0, 0), seg=40), tube([(.25, -.17, .83), (.12, -.17, .97), (-.14, -.17, .95), (-.27, -.17, .8), (-.16, -.17, .66), (.16, -.17, .54), (.27, -.17, .4), (.14, -.17, .25), (-.12, -.17, .23), (-.25, -.17, .37)], .06, INK), *[box(.1, .1, .15, INK, .03, at=(0, -.17, z)) for z in (.1, .94)], tube([(0, -.2, 1.36), (.1, -.24, 1.62), (.34, -.12, 1.78), (.5, 0, 1.68)], .035, RED)], at=at(1), rot=(0, -8, 0))
# a present: the demo costs nothing
bow = lambda s: ring(.22, .075, RED, at=(s * .25, 0, 1.4), rot=(math.pi / 2, 0, 0), seg=36)
part('gift', [box(1.4, 1.4, .92, CYAN, .1, seg=5), box(1.54, 1.54, .3, CYAN, .09, at=(0, 0, .88), seg=5, rough=.32), box(.3, 1.45, .93, RED, .02, at=(0, 0, 0)), box(.3, 1.6, .32, RED, .03, at=(0, 0, .88)), box(1.45, .3, .93, RED, .02), box(1.6, .3, .32, RED, .03, at=(0, 0, .88)), bow(-1), bow(1), ball(.13, RED, at=(0, 0, 1.3))], at=at(2))
# an alarm clock
part('clock', [coin(.72, .5, RED, .12, at=(0, 0, .92)), coin(.58, .08, IVORY, .03, at=(0, -.26, .92)), *[box(.06, .05, .12 if i % 3 else .17, INK, .015, at=(math.sin(i * math.pi / 6) * .48, -.31, .92 + math.cos(i * math.pi / 6) * .48 - .06)) for i in range(12) if i % 3 == 0], card(0, 1.08, .09, .38, INK, .06, -.3, .03), move(card(0, .15, .09, .36, INK, .06, -.3, .03), at=(0, 0, .92), rot=(0, 118, 0)), coin(.08, .1, RED, .03, at=(0, -.36, .92)),
    *[move(ball(.27, AMBER, scale=(1, 1, .72), rough=.24), at=(s * .52, 0, 1.6), rot=(0, s * 38, 0)) for s in (-1, 1)], *[tube([(s * .38, 0, .4), (s * .56, 0, .05)], .09, INK) for s in (-1, 1)]], at=at(3))
# a small server
part('server', [box(1.6, 1.2, .5, '#f2ebe0', .13, seg=5), box(1.6, 1.2, .5, INK, .13, at=(0, 0, .53), seg=5), box(1.6, 1.2, .5, '#f2ebe0', .13, at=(0, 0, 1.06), seg=5), *[q for i, c in enumerate((INK, '#6b6e72', INK)) for q in (card(-.28, .3 + i * .53, .66, .07, c, .06, -.58), card(-.28, .19 + i * .53, .66, .07, c, .06, -.58), coin(.075, .08, '#58e08a', .025, at=(.5, -.61, .25 + i * .53), glow=.9))]], at=at(4))
# a wrench
p = [(-.19, .12), (-.12, .03), (.12, .03), (.19, .12), (.18, 1.0), (.46, 1.24), (.48, 1.62), (.32, 1.86), (.17, 1.86), (.17, 1.48), (-.17, 1.48), (-.17, 1.86), (-.32, 1.86), (-.48, 1.62), (-.46, 1.24), (-.18, 1.0)]
part('wrench', [extr(p, .36, CYAN, r=.1, seg=5, rough=.3, smooth=50), coin(.09, .42, IVORY, .03, at=(0, 0, .24)), card(0, .66, .14, .5, IVORY, .06, -.17, .06)], at=at(5), rot=(0, 14, 0))
# a letter on its way
part('letter', [card(0, .62, 1.7, 1.14, IVORY, .3, .15, .14), extr([(-.78, .5), (.78, .5), (.1, -.1), (-.1, -.1)], .1, '#ddd2c0', r=.035, at=(0, -.18, .64), seg=4), coin(.2, .12, RED, .04, at=(0, -.26, .6))], at=at(6), rot=(0, -7, 0))
export('faq', 640)
