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
def heart(x, z, k=1.):
    """A full, cushioned heart: two round lobes, straight-ish flanks and a soft tip, swelling towards the viewer."""
    r, a, b, tip, n = .235, .205, .1, -.42, 15
    turn = math.radians(-38); end = (a + math.cos(turn) * r, b + math.sin(turn) * r); top = math.acos(-a / r)
    side = [(a + math.cos(t) * r, b + math.sin(t) * r) for t in (top + (turn - top) * i / 22 for i in range(23))]
    c1 = (end[0] - .1 * math.sin(math.radians(38)), end[1] - .1 * math.cos(math.radians(38)) - .02)
    for i in range(1, n + 1):
        u = i / n; q = (.075, tip + .012); p = [(1 - u) ** 3 * e + 3 * (1 - u) ** 2 * u * f + 3 * (1 - u) * u * u * g + u ** 3 * h for e, f, g, h in ((end[0], c1[0], q[0], 0), (end[1], c1[1], q[1], tip))]
        side.append(tuple(p))
    line = side[1:-1]; out = [(0, side[0][1]), *line, (0, tip), *[(-px, pz) for px, pz in reversed(line)]]
    bm = bmesh.new(); mid = (0, .02); rings = []
    # from the back edge over the widest line to the middle of the front
    for s, y in [(.86, .12), (.95, .1), (.995, .05), (1, 0)] + [(math.cos(t), -.27 * math.sin(t)) for t in (math.pi / 2 * i / 12 for i in range(1, 12))]:
        rings.append([bm.verts.new(((mid[0] + (px - mid[0]) * s) * k, y * k, (mid[1] + (pz - mid[1]) * s) * k)) for px, pz in out])
    m = len(out)
    for p, q in zip(rings, rings[1:]):
        for i in range(m): bm.faces.new((p[i], p[(i + 1) % m], q[(i + 1) % m], q[i]))
    bm.faces.new(rings[0]); front = bm.verts.new((mid[0], -.27 * k, mid[1] * k))
    for i in range(m): bm.faces.new((rings[-1][i], rings[-1][(i + 1) % m], front))
    return finish(bm, RED, rough=.16, at=(x, Y - .24, z), smooth=70)
def star(x, z):
    p = [((.36 if i % 2 == 0 else .19) * math.sin(math.pi * i / 5), (.36 if i % 2 == 0 else .19) * math.cos(math.pi * i / 5)) for i in range(10)]
    return extr(p, .2, IVORY, r=.06, at=(x, Y - .2, z), seg=5, rough=.25)
part('card1', [panel(1.7, 1.2, .26, CYAN, .2, .08, at=(-.95, Y, 2.5), seg=5, rough=.36), heart(-.95, 2.53, 1.08)])
part('card2', [panel(1.7, 1.2, .26, GREEN, .2, .08, at=(.95, Y, 2.5), seg=5, rough=.36), star(.95, 2.5)])
part('lines', [box(3.3, .13, .15, LINE, .06, at=(0, -.24, 1.52)), box(2.2, .13, .15, LINE, .06, at=(-.55, -.24, 1.22))])
part('footer', [panel(W - .5, .56, .26, INK, .2, .08, at=(0, Y, .68), seg=5, rough=.35)])
export('page')
