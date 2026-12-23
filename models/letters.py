import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# Lot glyphs as solid blocks, cap height 3. White, the site tints them
SIZE, DEPTH = 3, 1.15
# Lot's capitals are .8304 of the type size
for ch in 'BLOKDEMIVCAN':
    o = text(ch, SIZE / .8304, DEPTH, '#ffffff', r=.075, rough=.3, align='LEFT', smooth=40)
    part(ch, [o])
# the numerals stand alone and close to the camera: thicker, with finer curves
for ch in '1234': part(ch, [text(ch, SIZE / .8304, DEPTH + .2, '#ffffff', r=.075, rough=.3, align='LEFT', smooth=50, bevel=4, res=24)])
export('letters', dist=.5)
