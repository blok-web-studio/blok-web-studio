import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
reset()
import random; random.seed(4)
fr = [extr(rrect(6.2, 5.3, .32, 8), .5, WHITE, r=.1, at=(0, 0, 2.95), seg=5, holes=[rrect(5.5, 4.1, .2)][0:1], rough=.42)]
move(fr[0]); fr += [panel(5.9, .52, .12, INK, .2, .04, at=(0, -.26, 5.25))] + [ball(.1, c, at=(-2.65 + i * .3, -.33, 5.25), scale=(1, .6, 1), rough=.25) for i, c in enumerate((RED, AMBER, GREEN))] + [panel(2.6, .24, .06, '#3a3a3a', .12, .02, at=(.3, -.33, 5.25))]
fr += [box(3.6, 1.5, .34, INK, .13, at=(0, 0, 0), seg=5)]
part('frame', fr)
part('sky', [panel(5.6, 4.2, .1, '#bfe6f2', .18, .02, at=(0, .12, 2.85), rough=.7)])
# island: a lump of rock with a grass lid
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
for v in bm.verts:
    x, y, z = v.co; k = 1 + .13 * noise.noise(v.co * 1.7 + Vector((3, 1, 0)))
    if z > 0: v.co = (x * 1.9 * k, y * 1.45 * k, z * .12)
    else: t = (-z); w = (1 - t) ** .55 if t < 1 else 0; rr = math.hypot(x, y) or 1; f = (.35 + .65 * w); v.co = (x / rr * 1.9 * k * f * min(1, rr * 1.25), y / rr * 1.45 * k * f * min(1, rr * 1.25), -t * 1.45 * (1 + .25 * noise.noise(v.co * 3)))
rock = finish(bm, '#a9805c', rough=.8, at=(0, 0, 0), smooth=28)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
for v in bm.verts:
    x, y, z = v.co; k = 1 + .13 * noise.noise(Vector((x, y, 0)) * 1.7 + Vector((3, 1, 0))); a = math.atan2(y, x)
    e = lambda q: math.copysign(abs(q) ** .5, q)
    v.co = (x * 2.02 * k, y * 1.56 * k, .1 + e(z) * .17 - (.1 * abs(math.sin(a * 7)) if z < -.05 else 0) + .04 * noise.noise(Vector((x, y, 0)) * 2.5))
grass = finish(bm, GREEN, rough=.6, smooth=80)
path = [cyl(.17 - i * .012, .05, '#eadcc0', .02, at=(-.2 + math.sin(i * .9) * .16 + i * .06, -.45 - i * .2, .25), seg=18, rough=.7) for i in range(5)]
pond = [cyl(.42, .05, '#58c7e6', .02, at=(1.15, -.55, .245), rough=.08, scale=(1, .7, 1)), ring(.42, .06, '#e8dcc6', at=(1.15, -.55, .27), scale=(1, .7, 1), rough=.7)]
stones = [ball(.12 + random.random() * .07, '#c9c0b4', at=(x, y, .28), scale=(1.2, 1, .7), rough=.8) for x, y in ((-1.4, -.5), (-1.2, -.68), (.6, -1.05), (1.62, -.2))]
part('island', [rock, grass, *path, *pond, *stones], at=(0, -1.6, 1.95))
# house
o = [box(1.15, .95, .85, IVORY, .05, at=(0, 0, 0)), extr([(-.75, 0), (.75, 0), (0, .68)], 1.15, RED, r=.05, at=(0, 0, .8), seg=3)]
o += [extr([(-.52, 0), (.52, 0), (0, .47)], .1, IVORY, r=.02, at=(0, -.57, .87)), panel(.28, .52, .08, WOOD, .06, .02, at=(-.22, -.5, .27)), ball(.03, AMBER, at=(-.13, -.56, .26)), panel(.32, .32, .07, '#ffd98a', .05, .02, at=(.26, -.49, .48), glow=.55), box(.34, .09, .04, WOOD, .015, at=(.26, -.52, .28)), box(.03, .03, .3, IVORY, .01, at=(.26, -.525, .33)), coin(.1, .06, '#ffd98a', .02, at=(0, -.63, 1.06), glow=.55), box(.2, .2, .5, '#b81c2b', .04, at=(.42, .15, 1.0)), box(.26, .26, .08, INK, .03, at=(.42, .15, 1.48))]
part('house', o, at=(-.35, -1.45, 2.2), rot=(0, 0, -14))
def tree(name, at, s, c):
    part(name, [cyl(.07, .4, WOOD, .02, seg=16, r2=.055)] + [lathe(rounded([(0, 0), (.36 - i * .08, .02), (.33 - i * .08, .08), (.06, .42), (0, .44)], .03, 3), c, seg=32, at=(0, 0, .28 + i * .26), rough=.5) for i in range(3)], at=at); move(PARTS[-1], s=s)
tree('tree1', (.75, -1.15, 2.2), 1.15, '#2f8f63'); tree('tree2', (-1.45, -1.3, 2.18), .9, '#3aa873'); tree('tree3', (1.35, -1.55, 2.18), .75, '#2f8f63')
part('bush', [ball(.24, '#5fae4a', at=(0, 0, .2), rough=.6), ball(.19, '#6cbd55', at=(.24, -.05, .15), rough=.6), ball(.17, '#6cbd55', at=(-.22, -.06, .14), rough=.6)] + [ball(.045, RED, at=(x, y, z)) for x, y, z in ((.05, -.23, .28), (.3, -.23, .2), (-.24, -.22, .2), (.12, -.14, .4))], at=(.3, -2.35, 2.2))
def cloud(name, at, s): part(name, [ball(.36, WHITE, at=(0, 0, .3), rough=.7), ball(.28, WHITE, at=(.38, 0, .22), rough=.7), ball(.25, WHITE, at=(-.38, .02, .2), rough=.7), ball(.2, WHITE, at=(.65, 0, .16), rough=.7), ball(.22, WHITE, at=(.14, -.16, .18), rough=.7)], at=at); move(PARTS[-1], s=s)
cloud('cloud1', (-1.95, -1.0, 3.85), 1); cloud('cloud2', (1.75, -2.0, 1.15), .85)
# hot air balloon
n, o = 10, []
prof = [(.12, -.72), (.3, -.42), (.52, -.05), (.62, .3), (.56, .6), (.36, .83), (.12, .93), (0, .94)]
for g in range(n):
    bm = bmesh.new(); rows = []
    for r, z in rounded(prof, .2, 3): rows.append([bm.verts.new((math.cos(a) * r * (1 + .06 * math.sin(math.pi * j / 6)), math.sin(a) * r * (1 + .06 * math.sin(math.pi * j / 6)), z)) for j in range(7) for a in [2 * math.pi * (g + j / 6) / n]])
    for a, b in zip(rows, rows[1:]):
        for j in range(6): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    o.append(finish(bm, (RED, IVORY)[g % 2], smooth=70, rough=.45))
o += [box(.32, .32, .26, WOOD, .06, at=(0, 0, -1.28), rough=.6), ring(.17, .035, '#8a5628', at=(0, 0, -1.01), rough=.6)] + [tube([(sx * .13, sy * .13, -1.02), (sx * .1, sy * .1, -.7)], .012, INK) for sx in (-1, 1) for sy in (-1, 1)] + [cyl(.05, .1, AMBER, .02, at=(0, 0, -.96), seg=12, glow=.5)]
part('balloon', o, at=(1.75, -1.75, 4.35))
# rocket
o = [lathe(rounded([(0, 0), (.2, 0), (.3, .35), (.28, .8), (.13, 1.2), (0, 1.36)], .16, 6), IVORY, seg=40), lathe(rounded([(.222, .93), (.24, .93), (.135, 1.205), (.03, 1.36), (0, 1.385)], .06, 4), RED, seg=40), ring(.285, .03, AMBER, at=(0, 0, .28)), coin(.13, .08, CYAN, .03, at=(0, -.28, .66), rough=.1), ring(.13, .03, INK, at=(0, -.31, .66), rot=(math.pi / 2, 0, 0)), cyl(.14, .1, INK, .02, at=(0, 0, -.08), r2=.18), lathe(rounded([(0, -.55), (.12, -.2), (.1, -.05), (0, -.05)], .08), AMBER, seg=24, glow=.75)]
for a in (90, 210, 330): f = extr([(.2, .42), (.52, .02), (.52, -.16), (.22, .06)], .07, RED, r=.025); move(f, rot=(0, 0, a)); o.append(f)
part('rocket', o, at=(-2.0, -2.35, 1.5), rot=(0, 24, 0)); move(PARTS[-1], s=.92)
export('island')
