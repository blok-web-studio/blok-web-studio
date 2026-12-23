import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# music for an app that follows it: two chunky notes. The heads and stems light up
LT = '#c8f135'
def eighth(k): return [ball(.62, LT, at=(0, 0, .5), scale=(1, .62, .8), rough=.3, glow=k), box(.24, .36, 2.5, LT, .11, at=(.5, 0, .55), glow=k)]
a = eighth(.5) + [extr([(.38, 3.1), (.62, 3.1), (1.5, 2.45), (1.5, 1.95), (.62, 2.45), (.38, 2.45)], .36, LT, r=.1, seg=5, glow=.5)]
part('note', a)
part('pair', [*eighth(.5), *[move(q, at=(1.9, 0, 0)) for q in eighth(.5)], extr([(.38, 2.7), (2.52, 2.7), (2.52, 3.35), (.38, 3.35)], .36, LT, r=.11, seg=5, glow=.5)])
export('note')
