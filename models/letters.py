import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
# Lot glyphs as solid blocks, cap height 3. White, the site tints them
SIZE, DEPTH = 3, 1.15
for ch in 'BLOKDEMIVCAN':
    o = text(ch, SIZE / .7, DEPTH, '#ffffff', r=.13, rough=.32, align='LEFT', smooth=40)
    part(ch, [o])
for ch in '1234': part(ch, [text(ch, SIZE / .7, DEPTH, '#ffffff', r=.09, rough=.32, align='LEFT', smooth=40, font=DIGITS)])
export('letters', dist=.5)
