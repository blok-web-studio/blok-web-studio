import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# two extra objects for the form's choices: a roller for a redesign, a question block for something else
o = [cyl(.42, 1.9, CYAN, .12, rough=.5)]; move(o[0], rot=(0, 90, 0)); move(o[0], at=(-.95, 0, 2.6))
o += [tube([(.95, 0, 2.6), (1.35, 0, 2.6), (1.4, 0, 2.2), (1.35, 0, 1.75), (.5, 0, 1.65), (0, 0, 1.6), (0, 0, 1.2)], .06, STEEL['c'], metal=1, rough=.28), lathe(rounded([(0, 0), (.2, 0), (.17, .5), (.23, 1.1), (.12, 1.3), (0, 1.3)], .08), RED, seg=36, rough=.35)]
o += [extr(rrect(2.7, 1.0, .1), .06, CYAN, r=.02, at=(-.1, .5, 1.75), rough=.5)]
part('roller', o, rot=(0, -14, 0))
part('question', [box(2.2, 2.2, 2.2, AMBER, .22, seg=6, rough=.3), text('?', 2.0, .24, IVORY, r=.04, at=(0, -1.12, .4), rough=.3)] + [ball(.09, '#fff3d6', at=(x, -1.1, z), scale=(1, .5, 1)) for x in (-.86, .86) for z in (.24, 1.96)], at=(6, 0, 0), rot=(0, 0, -20))
export('tiles')
