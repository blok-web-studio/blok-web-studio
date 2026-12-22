import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# the back of a phone with light strips, a speaker and earbuds. Strips are separate so the site can light them
DK = '#17191a'
W, HH = 2.5, 5.2
o = [extr(rrect(W, HH, .46, 10), .34, '#26292a', r=.09, at=(0, 0, HH / 2), seg=6, rough=.28, metal=.6), panel(W - .16, HH - .16, .05, '#101213', .4, .02, at=(0, -.165, HH / 2), rough=.16)]
z = HH / 2
o += [panel(1.0, 2.05, .13, '#1c1f20', .42, .05, at=(-.55, -.23, z + 1.2), seg=4, rough=.2)]
for dz in (.48, -.48): o += [cyl(.36, .1, '#2b2f31', .03, rough=.25, metal=.8), cyl(.27, .06, '#0a0b0c', .02, at=(0, 0, .08), rough=.05), ball(.15, '#1d3c66', at=(0, 0, .12), scale=(1, 1, .45), rough=.03), ball(.045, '#8fb6e0', at=(.07, .07, .16), scale=(1, 1, .4), rough=.05)]; [move(q, rot=(90, 0, 0)) and move(q, at=(-.55, -.28, z + 1.2 + dz)) for q in o[-4:]]
o += [ring(.62, .018, '#33383a', at=(0, -.195, z - .55), rot=(math.pi / 2, 0, 0)), panel(1.0, .5, .03, '#1d2021', .08, .01, at=(.5, -.195, z - 1.95), rough=.4), panel(.7, .62, .03, '#1d2021', .08, .01, at=(-.72, -.195, z - 1.85), rough=.4)]
for x, y in ((-1.0, 2.35), (1.0, 2.35), (-1.0, -2.35), (1.0, -2.35), (.9, .5), (-1.0, -.1)): o += [coin(.05, .03, '#5a6063', .01, at=(x, -.2, z + y), seg=16, metal=1, rough=.3)]
o += [box(1.7, 1.0, .26, '#1c1f20', .1, at=(0, .1, -.16), rough=.4)]
part('phone', o)
LT = '#d8ff4a'
def arc(R, a0, a1, n=20): return [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * R, 0, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * R) for i in range(n + 1)]
S = [tube([(.35, 0, 2.1), (.75, 0, 1.75), (.9, 0, 1.2)], .055, LT), tube(arc(.8, 60, 130), .055, LT, at=(0, 0, -.55)), tube(arc(.8, 150, 235), .055, LT, at=(0, 0, -.55)), tube(arc(.8, 255, 300), .055, LT, at=(0, 0, -.55)), tube(arc(.8, 320, 395), .055, LT, at=(0, 0, -.55)), tube([(0, 0, -1.65), (0, 0, -2.25)], .055, LT)]
for i, s in enumerate(S): part(f'strip{i}', [s], at=(0, -.215, z))
# speaker
o = [extr(rrect(1.7, 2.3, .3, 8), 1.25, '#1c1f20', r=.1, at=(0, 0, 1.15), seg=5, rough=.5), panel(1.5, 2.1, .06, '#2a2e2f', .24, .02, at=(0, -.63, 1.15), rough=.8)]
for q, zz in ((.56, .82), (.27, 1.72)):
    o += [ring(q, .05, '#5a6063', at=(0, -.67, zz), rot=(math.pi / 2, 0, 0), metal=1, rough=.3)]
    c = lathe([(0, .02), (q * .3, .06), (q * .34, 0), (q * .8, .12), (q * .9, .17), (q, .12)], '#0e0f10', seg=48, rough=.55); move(c, rot=(90, 0, 0)); o.append(move(c, at=(0, -.6, zz)))
o += [ball(.05, LT, at=(.62, -.67, 2.05), glow=.9)]
part('speaker', o)
# earbuds in their case
o = [extr(rrect(1.15, 1.15, .4, 8), .62, '#e9ebea', r=.16, seg=6, rough=.22)]; move(o[0], rot=(-90, 0, 0)); move(o[0], at=(0, 0, .31))
o += [extr(rrect(.9, .9, .3, 8), .03, '#17191a', r=.01, rough=.5)]; move(o[1], rot=(-90, 0, 0)); move(o[1], at=(0, 0, .63))
for x in (-.2, .2): o += [soft(.26, .3, .24, '#fbfcfb', .8, at=(x, .1, .6), rough=.18), cyl(.06, .3, '#fbfcfb', .03, at=(x, -.12, .56), seg=20, rough=.18), ball(.035, RED if x > 0 else IVORY, at=(x, -.18, .8))]
part('buds', o)
export('phone')
