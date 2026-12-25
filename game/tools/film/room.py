# A bedside table at night: wood, books, a mug, a clock, a lamp, a window, and a telephone whose screen shows the real game. Smooth things of a real room; only who lives in the game is made of cubes.
from sets import *
import bmesh
def tree(name): m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); m.cycles.emission_sampling = 'NONE'; return m, N, L, o
def pbr(name, col, rough=.5, metal=0., spec=.5, coat=0., bump=0., scale=8., sheen=0., emit=None, power=0., alpha=None):
    m, N, L, o = tree(name); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['Sheen Weight'].default_value = sheen
    if emit: b.inputs['Emission Color'].default_value = lin(emit); b.inputs['Emission Strength'].default_value = power
    if bump: t = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; L.new(t.outputs['Object'], n.inputs['Vector']); u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .05; L.new(n.outputs['Fac'], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    L.new(b.outputs[0], o.inputs[0]); return m
def wood(name='wood', cols=('24130c', '3f2214', '5e3620', '744628'), rough=.36, plank=2.6):   # boards of dark wood: long grain that wanders, a few rings, pores, a seam between two boards
    m, N, L, o = tree(name); t = N.new('ShaderNodeTexCoord'); n = lambda k, **a: (lambda x: ([setattr(x, q, v) for q, v in a.items()], x)[1])(N.new(k))
    def mth(op, a, b=0., c=None, cl=False):
        x = n('ShaderNodeMath', operation=op, use_clamp=cl)
        for i, v in enumerate((a, b, c)):
            if v is not None: L.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v)
        return x.outputs[0]
    sp = n('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'], sp.inputs[0]); by = mth('DIVIDE', sp.outputs[1], plank); idx = mth('FLOOR', by); fr = mth('FRACT', by); wn = n('ShaderNodeTexWhiteNoise', noise_dimensions='1D'); L.new(idx, wn.inputs['W']); own = wn.outputs['Value']
    cb = n('ShaderNodeCombineXYZ'); L.new(mth('MULTIPLY_ADD', sp.outputs[0], .11, mth('MULTIPLY', own, 37.)), cb.inputs[0]); L.new(sp.outputs[1], cb.inputs[1]); L.new(mth('MULTIPLY_ADD', own, 11., mth('MULTIPLY', sp.outputs[2], 1.)), cb.inputs[2])
    big = n('ShaderNodeTexNoise'); L.new(cb.outputs[0], big.inputs['Vector']); big.inputs['Scale'].default_value = .85; big.inputs['Detail'].default_value = 2; big.inputs['Distortion'].default_value = .5
    rg = mth('FRACT', mth('MULTIPLY', big.outputs['Fac'], 9.)); rg = mth('POWER', mth('ABSOLUTE', mth('SUBTRACT', mth('MULTIPLY', rg, 2.), 1.)), 1.6)                                   # rings cut lengthwise
    fine = n('ShaderNodeTexNoise'); c2 = n('ShaderNodeCombineXYZ'); L.new(mth('MULTIPLY_ADD', sp.outputs[0], .55, mth('MULTIPLY', own, 19.)), c2.inputs[0]); L.new(mth('MULTIPLY', sp.outputs[1], 9.), c2.inputs[1]); L.new(mth('MULTIPLY', sp.outputs[2], 9.), c2.inputs[2]); L.new(c2.outputs[0], fine.inputs['Vector']); fine.inputs['Scale'].default_value = 1.3; fine.inputs['Detail'].default_value = 7; fine.inputs['Roughness'].default_value = .62
    v = mth('ADD', mth('MULTIPLY', rg, .20), mth('ADD', mth('MULTIPLY', big.outputs['Fac'], .34), mth('ADD', mth('MULTIPLY', fine.outputs['Fac'], .34), mth('MULTIPLY', own, .16)))); cr = n('ShaderNodeValToRGB'); L.new(v, cr.inputs[0]); e = cr.color_ramp.elements; e.new(.5); e.new(.5); [(setattr(x, 'position', p), setattr(x, 'color', lin(c))) for x, p, c in zip(e, (.24, .42, .60, .80), cols)]
    seam = mth('SMOOTH_MIN', mth('MULTIPLY', fr, 60.), mth('MULTIPLY', mth('SUBTRACT', 1., fr), 60.), .2); seam = mth('MINIMUM', mth('MAXIMUM', seam, 0.), 1.); mx = n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1.; L.new(cr.outputs[0], mx.inputs[6]); g = n('ShaderNodeCombineColor'); q = mth('MULTIPLY_ADD', seam, .72, .28); [L.new(q, g.inputs[i]) for i in range(3)]; L.new(g.outputs[0], mx.inputs[7])
    b = n('ShaderNodeBsdfPrincipled'); L.new(mx.outputs[2], b.inputs['Base Color']); L.new(mth('MULTIPLY_ADD', fine.outputs['Fac'], .22, rough - .06), b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .30; b.inputs['Coat Roughness'].default_value = .16
    u = n('ShaderNodeBump'); u.inputs['Strength'].default_value = .10; u.inputs['Distance'].default_value = .02; L.new(mth('ADD', mth('MULTIPLY', fine.outputs['Fac'], .5), mth('MULTIPLY', seam, 1.6)), u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal']); L.new(b.outputs[0], o.inputs[0]); return m
def put(me, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, bevel=0., seg=4, smooth=True):
    o = bpy.data.objects.new(me.name, me); o.location = loc; o.rotation_euler = rot; o.parent = parent; bpy.context.scene.collection.objects.link(o)
    for x in ([m] if not isinstance(m, (list, tuple)) else m): me.materials.append(x)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(40); w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    return o
def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.06, parent=None, name='box'): b = bmesh.new(); bmesh.ops.create_cube(b, size=1.); bmesh.ops.scale(b, vec=size, verts=b.verts); me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); return put(me, m, loc, rot, parent, bevel)
def lathe(prof, m, loc=(0, 0, 0), n=64, parent=None, name='lathe'):   # a shape turned on a wheel: [(radius, height)]
    V = [(r * math.cos(a), r * math.sin(a), z) for r, z in prof for a in np.arange(n) * 2 * math.pi / n]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]; me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.validate(); return put(me, m, loc, parent=parent)
def outline(w, h, r, n=10): return [(sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for a in [math.pi * (a0 + .5 * k / n) for k in range(n + 1)]]
def slab(w, h, r, d, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, bevel=0., name='slab', uv=False, seg=3):   # a rounded plate that stands upright, its face to -y
    P = outline(w, h, r); n = len(P); me = bpy.data.meshes.new(name)
    if d == 0: me.from_pydata([(x, 0, z) for x, z in P], [], [tuple(range(n))])
    else: me.from_pydata([(x, -d / 2, z) for x, z in P] + [(x, d / 2, z) for x, z in P], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    if uv:
        u = me.uv_layers.new(name='pic')
        for p in me.polygons:
            for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = (v.x / w + .5, v.z / h + .5)
    me.update(); return put(me, m, loc, rot, parent, bevel, seg)
def tube_(pts, r, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, name='tube'): c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); [setattr(p, 'co', (*q, 1)) for p, q in zip(s.points, pts)]; s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = 12; o = bpy.data.objects.new(name, c); o.location = loc; o.rotation_euler = rot; o.parent = parent; c.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'}
PW, PH, PT = 2.92, 6.02, .30; SW_, SH_ = 2.70, 4.80   # the telephone; the picture is 9:16, above and below it the glass is dark
class Room:
    def __init__(s, F, look='night'):
        s.F = F; W = wood(); s.table = box((26, 13, .9), W, (0, 0, -.45), bevel=.12); box((25.2, .5, 3.4), W, (0, -5.9, -2.6), bevel=.08); lathe([(0, .0), (.34, .02), (.42, .14), (.36, .30), (0, .36)], pbr('knob', 'b08a50', .28, 1.), (0, -6.5, -2.6)); s.wall = box((90, .5, 60), pbr('wall', '4c5a78', .85, bump=.25, scale=1.6), (0, 11.0, 8), bevel=0)
        # window: an opening shown by what is seen through it
        fr = pbr('frame', 'cfd4de', .45, coat=.2); WX, WZ, WW, WH = 4.9, 9.2, 9.6, 12.4; s.win = Vector((WX, 10.7, WZ)); m, N, L, o = tree('outside'); tc = N.new('ShaderNodeUVMap'); tc.uv_map = 'pic'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs[0], sp.inputs[0]); ramps = []
        for cols in ((('1a2350', 0), ('243070', .22), ('161e52', .55), ('0b1034', 1)), (('ffd9a0', 0), ('ffb878', .20), ('f48c86', .45), ('8f82c8', 1))): cr = N.new('ShaderNodeValToRGB'); L.new(sp.outputs[1], cr.inputs[0]); e = cr.color_ramp.elements; e.new(.5); e.new(.5); [(setattr(x, 'position', p), setattr(x, 'color', lin(c))) for x, (c, p) in zip(e, sorted(cols, key=lambda q: q[1]))]; ramps.append(cr)
        s.day = N.new('ShaderNodeValue'); s.day.name = 'day'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(s.day.outputs[0], mx.inputs[0]); L.new(ramps[0].outputs[0], mx.inputs[6]); L.new(ramps[1].outputs[0], mx.inputs[7]); em = N.new('ShaderNodeEmission'); L.new(mx.outputs[2], em.inputs[0]); s.glass = N.new('ShaderNodeValue'); s.glass.name = 'bright'; L.new(s.glass.outputs[0], em.inputs[1]); L.new(em.outputs[0], o.inputs[0]); s.out = slab(WW, WH, .02, 0, m, (WX, 10.70, WZ), uv=True); s.outm = m; F.prop(m.node_tree, 'nodes["day"].outputs[0].default_value'); F.prop(m.node_tree, 'nodes["bright"].outputs[0].default_value')
        s.bars = [box((a, .55, b), fr, (WX + x, 10.5, WZ + z), bevel=.05) for x, z, a, b in ((0, WH / 2, WW + 1.0, .5), (0, -WH / 2, WW + 1.0, .5), (-WW / 2, 0, .5, WH + 1.0), (WW / 2, 0, .5, WH + 1.0), (0, 0, .32, WH), (0, 1.2, WW, .32))]
        box((WW + 1.8, 1.4, .3), fr, (WX, 10.0, WZ - WH / 2 - .25), bevel=.06)
        s.moon = lathe([(0, 0), (.62, .0)], pbr('moonm', '000000', emit='f2f4ff', power=5.), (WX + 2.1, 10.62, WZ + 3.6), 40); s.moon.rotation_euler = (math.pi / 2, 0, 0); r = np.random.default_rng(8); s.city = []
        for c, p in (('ffc070', 7.), ('ff8a50', 6.), ('9cc4ff', 5.), ('ffe6b0', 8.)):
            mm = pbr('city' + c, '000000', emit=c, power=p); L_ = []; s.city.append((mm, p, L_))
            for _ in range(11): x, z = WX + r.uniform(-4.5, 4.5), WZ - WH / 2 + .4 + r.random() ** 1.8 * 4.2; q = lathe([(0, 0), (r.uniform(.05, .11), 0)], mm, (x, 10.64, z), 14); q.rotation_euler = (math.pi / 2, 0, 0); q.scale = (1, 1, 1); L_.append((q, r.uniform(.12, .55)))
        # a curtain on either side
        cu, N, L, o = tree('curtain'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = lin('8d9cc4'); tl = N.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = lin('a9b4d8'); a = N.new('ShaderNodeMixShader'); a.inputs[0].default_value = .55; L.new(d.outputs[0], a.inputs[1]); L.new(tl.outputs[0], a.inputs[2]); L.new(a.outputs[0], o.inputs[0])
        s.curtains = []
        for x0, x1, sd in ((-3.4, .9, 1), (9.0, 13.2, 2)):
            n = 120; q = np.random.default_rng(sd); ph = q.uniform(0, 6, 3); V = []
            for i in range(n + 1):
                u = i / n; y = 9.55 + .34 * math.sin(u * 46 + ph[0]) + .16 * math.sin(u * 83 + ph[1])
                for k in range(9): v = k / 8; V.append((x0 + (x1 - x0) * u + .10 * math.sin(v * 5 + u * 9), y * 1. + (.10 * math.sin(v * 7 + u * 30)), -3 + 22 * v))
            me = bpy.data.meshes.new('curtain'); me.from_pydata(V, [], [(i * 9 + k, (i + 1) * 9 + k, (i + 1) * 9 + k + 1, i * 9 + k + 1) for i in range(n) for k in range(8)]); s.curtains.append(put(me, cu))
        # lamp on the left
        br = pbr('brass', 'c79a55', .25, 1.); lathe([(0, 0), (1.9, 0), (2.0, .08), (1.9, .22), (.5, .42), (.18, .7), (.16, 7.6), (0, 7.7)], br, (-7.0, 4.2, 0)); sh, N, L, o = tree('shade'); tl = N.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = lin('f0dcb8'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = lin('e6d2b0'); a = N.new('ShaderNodeMixShader'); a.inputs[0].default_value = .6; L.new(d.outputs[0], a.inputs[1]); L.new(tl.outputs[0], a.inputs[2]); s.shade = N.new('ShaderNodeEmission'); s.shade.name = 'lit'; s.shade.inputs[0].default_value = lin('ffb866'); s.shade.inputs[1].default_value = 0; ad = N.new('ShaderNodeAddShader'); L.new(a.outputs[0], ad.inputs[0]); L.new(s.shade.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], o.inputs[0]); F.prop(sh.node_tree, 'nodes["lit"].inputs[1].default_value')
        lathe([(3.1, 6.9), (2.1, 11.2), (2.05, 11.2), (3.05, 6.9)], sh, (-7.0, 4.2, 0)); s.bulb = F.light(lamp((-7.0, 4.2, 8.6), 'ffb060', 0, .35))
        # two books with the clock on them
        pg = pbr('pages', 'e8dcc2', .85, bump=.6, scale=30)
        for z, (w, d, h), c, a in ((.0, (6.4, 4.4, .95), '7c2a34', .10), (.95, (5.7, 4.0, .75), '2c5a68', -.07)):
            g = empty((-3.35, 2.75, z)); g.rotation_euler = (0, 0, a); cv = pbr('cover' + c, c, .55, bump=.15, scale=40); box((w - .25, d - .2, h - .18), pg, (.05, 0, h / 2), bevel=.02, parent=g); [box((w, d, .09), cv, (0, 0, zz), bevel=.03, parent=g) for zz in (.05, h - .05)]; box((.12, d, h), cv, (-w / 2 + .05, 0, h / 2), bevel=.05, parent=g)
        s.ck = empty((-2.62, 2.0, 1.70)); s.ck.rotation_euler = (0, 0, -.12); s.ck.scale = (.80,) * 3; box((4.0, 1.7, 1.75), pbr('clock', '1c1e26', .35, coat=.4), (0, 0, .875), bevel=.22, parent=s.ck); box((3.62, .06, 1.35), pbr('face', '07080c', .08, spec=.6), (0, -.85, .88), bevel=.02, parent=s.ck); s.led = pbr('led', '000000', emit='ff5a28', power=6.); s.dig = []
        for i, x in enumerate((-1.24, -.52, .52, 1.24)):
            D = {}; w, h, t = .46, .84, .085
            for k, (cx, cz, a, b) in dict(a=(0, h / 2, w, t), g=(0, 0, w, t), d=(0, -h / 2, w, t), f=(-w / 2, h / 4, t, h / 2), b=(w / 2, h / 4, t, h / 2), e=(-w / 2, -h / 4, t, h / 2), c=(w / 2, -h / 4, t, h / 2)).items(): D[k] = box((a * .92, .02, b * .92), s.led, (x + cx, -.892, .90 + cz), bevel=0, parent=s.ck)
            s.dig.append(D)
        s.dots = [box((.09, .02, .09), s.led, (0, -.892, .90 + z), bevel=0, parent=s.ck) for z in (-.17, .17)]; s.ckl = F.light(lamp((-2.7, .9, 2.5), 'ff5a28', 5, .3))
        # a mug
        mg = pbr('mug', '1f4c5c', .22, coat=.5); lathe([(0, .02), (1.18, 0), (1.30, .10), (1.36, .4), (1.38, 3.1), (1.34, 3.22), (1.25, 3.18), (1.22, .3), (0, .22)], mg, (4.85, 2.9, 0)); tube_([(1.28, 0, 2.7), (1.75, 0, 2.95), (2.35, 0, 2.5), (2.30, 0, 1.3), (1.75, 0, .75), (1.28, 0, .85)], .17, mg, (4.85, 2.9, 0), (0, 0, -.55)); lathe([(0, 2.55), (1.22, 2.55)], pbr('tea', '3a160a', .06), (4.85, 2.9, 0))
        # the telephone on its stand
        s.ph = empty((1.15, 2.55, .42)); s.ph.rotation_euler = (math.radians(-13), 0, math.radians(-5)); s.up = PH / 2; slab(PW, PH, .40, PT, pbr('steelp', '3a3f4c', .22, .95), (0, 0, s.up), parent=s.ph, bevel=.07); slab(PW - .10, PH - .10, .36, .02, pbr('glassp', '05060a', .05, spec=.7, coat=.6), (0, -PT / 2 - .006, s.up), parent=s.ph)
        m, N, L, o = tree('screen'); t = N.new('ShaderNodeTexImage'); t.interpolation = 'Cubic'; t.extension = 'EXTEND'; uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'pic'; L.new(uv.outputs[0], t.inputs[0]); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = .08; L.new(t.outputs[0], b.inputs['Emission Color']); s.br = N.new('ShaderNodeValue'); s.br.name = 'bright'; s.br.outputs[0].default_value = 1.6; L.new(s.br.outputs[0], b.inputs['Emission Strength']); L.new(b.outputs[0], o.inputs[0]); s.tex = t; F.prop(m.node_tree, 'nodes["bright"].outputs[0].default_value'); s.scr = slab(SW_, SH_, .10, 0, m, (0, -PT / 2 - .022, s.up + .02), parent=s.ph, uv=True)
        st = pbr('stand', '23252e', .5); lathe([(0, 0), (1.35, 0), (1.42, .06), (1.38, .20), (0, .26)], st, (1.15, 2.95, 0)); box((2.0, .9, .34), st, (1.15, 2.62, .30), (math.radians(-13), 0, math.radians(-5)), bevel=.08); box((1.7, .16, 3.0), st, (1.12, 3.05, 1.7), (math.radians(-13), 0, math.radians(-5)), bevel=.06); tube_([(1.2, 3.6, .12), (2.0, 4.6, .10), (3.6, 5.2, .10), (5.6, 5.9, .06), (7.0, 7.2, -1.4)], .075, pbr('cable', 'd8dbe2', .5)); s.pl = F.light(area((0, 0, 0), (0, -1, 0), 'cfe8d8', 60, 2.6)); s.pl.data.shape = 'RECTANGLE'; s.pl.data.size = 2.5; s.pl.data.size_y = 4.6; s.pl.parent = s.ph; s.pl.location = (0, -.34, s.up); s.pl.rotation_euler = (-math.pi / 2, 0, 0); s.pl.visible_camera = False
        # the light of night and of morning
        w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; s.bg = w.node_tree.nodes['Background']; s.w = w; F.prop(w.node_tree, 'nodes["Background"].inputs[0].default_value'); F.prop(w.node_tree, 'nodes["Background"].inputs[1].default_value')
        s.ml = F.light(area((WX + 1.0, 9.4, WZ + 2.0), (0, -2, 0), '8fa8ff', 900, 7)); s.sl = F.light(sun((0, 0, 0), 'ffb468', 0, 1.6)); s.sl.rotation_euler = (Vector((-.62, -1., -.62))).to_track_quat('-Z', 'Y').to_euler(); s.gl = F.light(area((WX, 9.2, WZ), (0, -3, 0), 'ffc890', 0, 8)); s.fl = F.light(area((-7, -13, 9), (0, 0, 1.5), '7f92e0', 260, 8)); [setattr(x, 'visible_camera', False) for x in (s.ml, s.gl, s.fl)]; s.spare(s.ml, s.bars + s.curtains[1:]); s.spare(s.gl, s.bars + s.curtains); s.wall.visible_shadow = False; s.out.visible_shadow = False; s.img = None
    def spare(s, light, objs):   # the light's plane cuts through these: without this they are lit up to a sharp tip
        q = bpy.data.collections.new('spared'); [q.objects.link(o) for o in objs]; light.light_linking.receiver_collection = q
        for x in q.collection_objects: x.light_linking.link_state = 'EXCLUDE'
    def film(s, name): s.seq = name
    def picture(s, path_):   # which picture is on the screen now
        if s.img is None: s.img = bpy.data.images.load(path_); s.tex.image = s.img
        else: s.img.filepath = path_; s.img.reload()
    def clock(s, minutes, on=True):
        h, m = int(minutes // 60) % 24, int(minutes % 60)
        for D, n in zip(s.dig, (h // 10, h % 10, m // 10, m % 10)):
            for k, o in D.items(): o.hide_render = not (on and k in SEG[n])
        for o in s.dots: o.hide_render = not on
        s.ckl.data.energy = 5 * on
    def light(s, day=0., lamp_=0., screen=1.):   # day 0 = moonlight, .5 = first light, 1 = the sun is on the table
        n = 1 - smooth(day * 1.5); d = smooth((day - .15) / .85); s.day.outputs[0].default_value = smooth(day); s.glass.outputs[0].default_value = lerp(.55, 3.0, d); s.bg.inputs[0].default_value = [lerp(a, b, d) for a, b in zip(lin('2c3a80'), lin('ffd2b0'))]; s.bg.inputs[1].default_value = lerp(.10, .62, d)
        s.ml.data.energy = 1500 * n; s.sl.data.energy = 6.5 * smooth((day - .45) / .55); s.gl.data.energy = 2600 * d; s.fl.data.energy = lerp(330, 620, d); s.fl.data.color = [lerp(a, b, d) for a, b in zip(lin('7f92e0')[:3], lin('ffe0c8')[:3])]; s.bulb.data.energy = 1500 * lamp_; s.shade.inputs[1].default_value = 1.5 * lamp_; s.br.outputs[0].default_value = lerp(1.5, 1.25, d) * screen; s.pl.data.energy = 120 * screen * (1 - .5 * d); s.moon.hide_render = day > .3
        for mm, p, L in s.city:   # the lamps of the town go out one by one
            for q, a in L: q.hide_render = day > a
    def on_screen(s, x, z, out=0.): return (Matrix.Translation(s.ph.location) @ s.ph.rotation_euler.to_matrix().to_4x4()) @ Vector((x, -PT / 2 - .02 - out, s.up + .02 + z))
