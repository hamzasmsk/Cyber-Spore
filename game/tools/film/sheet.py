import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *
s = reset(1920, 1300, samples=64, scale=100); which = arg('set', 'props')
def floor(col='565a74'):
    f = bpy.data.meshes.new('f'); f.from_pydata([(-200, -200, 0), (200, -200, 0), (200, 200, 0), (-200, 200, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('f'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin(col); f.materials.append(m); add(f)
sky([(-1, '6a7090'), (0, 'c8d4ec'), (1, '88a8dc')], 1., .8); sun((48, 0, -40), 'fff0d8', 4., 3.)
if which == 'props':
    floor(); rows = [['t_cherry0', 't_cherry1', 't_maple0', 't_pine0', 't_pine1', 't_palm0', 't_oak0', 't_mang0', 't_mang1', 't_dead0'], ['t_bam0', 't_bam1', 't_bam2', 'o_basalt0', 'o_basalt1', 'o_mesa0', 'o_mesa1', 'o_pagoda', 'o_cryst0', 'o_crystv', 'o_shroom', 'o_shroomv'], ['o_house0', 'o_house1', 'o_house2', 'o_hut', 'o_torii', 'o_toriig', 'l_pole', 'l_lantern'], ['c_cloud0', 'c_cloud1', 'c_cloud2', 'o_toro', 'o_bush0', 'o_bush2', 'o_bushp', 'o_rock0', 'o_rock1', 'o_rockd', 'l_shard', 'h_NinjaBlue', 'h_NinjaAyaz']]
    for j, r in enumerate(rows):
        ws = [mesh(n).vertices and max(v.co.x for v in mesh(n).vertices) - min(v.co.x for v in mesh(n).vertices) for n in r]; x = -(sum(ws) + .8 * (len(ws) - 1)) / 2
        for n, w in zip(r, ws): m = mesh(n); x0 = min(v.co.x for v in m.vertices); add(n, (x - x0, 30 - j * 13, 0)); x += w + .8
    c = camera(42); aim(c, (0, -62, 38), (0, 9, 3.4))
else:
    for k, l in enumerate(['forest', 'blossom', 'grass', 'coast', 'sand', 'town', 'snow', 'swamp', 'ash', 'sky']): add('i_' + l, ((k % 5 - 2) * 17, 12 - (k // 5) * 22, 0), (0, 0, .3))
    c = camera(42); aim(c, (0, -72, 44), (0, 2, -3))
still(f'sheet_{which}.png')
