import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film import *
import edit
# T  The passages between the Blender film and the real game: --set 0..5. The picture itself is a thing of cubes that turns over, is cut, or is broken through. At rest it is exactly the picture
K = int(arg('set', 0)); TR = edit.T[K]; N_ = TR['n']; F = Film(f'T{K}', N_); s = F.scene; DIR = os.path.join(HERE, '..', 'seq', f'T{K}'); W, H = 10.8, 19.2; r = np.random.default_rng(K + 3)
s.cycles.diffuse_bounces = 2; s.render.use_persistent_data = False; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
SD = Vector((.42, 1, -.52)).normalized(); u = sun((0, 0, 0), 'ffffff', .65 * math.pi / SD.y, 7); u.rotation_euler = SD.to_track_quat('-Z', 'Y').to_euler(); IMG = {}   # sun and sky together give the picture its own brightness
def img(side): i = bpy.data.images.load(f'{DIR}/{side}/0000.jpg'); IMG[side] = i; return i
def tree(name): m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); m.cycles.emission_sampling = 'NONE'; return m, m.node_tree.nodes, m.node_tree.links
def picture(side, turn=True, bright=False):   # a face that wears the picture; while it turns its rim and its polish catch the light
    m, N, L = tree('pic' + side); t = N.new('ShaderNodeTexImage'); t.image = img(side); t.interpolation = 'Cubic'; t.extension = 'EXTEND'; uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'pic'; L.new(uv.outputs[0], t.inputs[0]); o = N.new('ShaderNodeOutputMaterial')
    if bright: e = N.new('ShaderNodeEmission'); L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); return m
    d = N.new('ShaderNodeBsdfDiffuse'); L.new(t.outputs[0], d.inputs[0])
    if not turn: L.new(d.outputs[0], o.inputs[0]); return m
    oi = N.new('ShaderNodeObjectInfo'); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .28; nm = rim(N, L); L.new(nm, g.inputs['Normal']); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (0, 0, 0, 1); mx.inputs[7].default_value = (.22, .20, .17, 1); L.new(oi.outputs['Alpha'], mx.inputs[0]); L.new(mx.outputs[2], g.inputs[0]); a = N.new('ShaderNodeAddShader'); L.new(d.outputs[0], a.inputs[0]); L.new(g.outputs[0], a.inputs[1]); L.new(a.outputs[0], o.inputs[0]); return m
def rim(N, L, bevel=.16):
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'cell'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sp.inputs[0]); cb = N.new('ShaderNodeCombineXYZ'); cb.inputs[2].default_value = 1.
    def mth(op, a, b=0., cl=False):
        x = N.new('ShaderNodeMath'); x.operation = op; x.use_clamp = cl
        for i, v in enumerate((a, b)): L.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v)
        return x.outputs[0]
    for i in (0, 1): q = mth('SUBTRACT', mth('MULTIPLY', sp.outputs[i], 2.), 1.); e = mth('MULTIPLY', mth('SUBTRACT', mth('ABSOLUTE', q), 1 - bevel), 1 / bevel, True); L.new(mth('ADD', mth('MULTIPLY', mth('MULTIPLY', mth('SIGN', q), mth('POWER', e, 1.6)), .36), .5), cb.inputs[i])
    n = N.new('ShaderNodeNormalMap'); n.uv_map = 'cell'; L.new(cb.outputs[0], n.inputs['Color']); return n.outputs[0]
def side_mat():   # the flanks of a cube: one flat colour, like a pixel
    m, N, L = tree('side'); oi = N.new('ShaderNodeObjectInfo'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(oi.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4; L.new(rim(N, L), b.inputs['Normal']); o = N.new('ShaderNodeOutputMaterial'); L.new(b.outputs[0], o.inputs[0]); return m
def glow(color, power, key='glow'): m, N, L = tree(key); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(color); v = N.new('ShaderNodeValue'); v.name = 'gain'; v.outputs[0].default_value = power; L.new(v.outputs[0], e.inputs[1]); o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0]); return m
def obj(me, loc=(0, 0, 0)): o = bpy.data.objects.new(me.name, me); o.location = loc; s.collection.objects.link(o); return o
def board(name, m, d=0.):   # the whole picture as one plane, d behind the first one but just as large to the eye
    k = (H + d) / H; me = bpy.data.meshes.new(name); me.from_pydata([(-W / 2 * k, 0, -H / 2 * k), (W / 2 * k, 0, -H / 2 * k), (W / 2 * k, 0, H / 2 * k), (-W / 2 * k, 0, H / 2 * k)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='pic'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); return obj(me, (0, d, 0))
c = F.cam(camera(36)); aim(c, (0, -H, 0), (0, 0, 0)); c.data.dof.use_dof = False
NX, NZ, Q = 18, 32, .6
def tiny(side, f=0): i = bpy.data.images.load(f'{DIR}/{side}/{f:04d}.jpg'); w_, h_ = i.size; p = np.empty(w_ * h_ * 4, np.float32); i.pixels.foreach_get(p); p = p.reshape(h_, w_, 4)[..., :3]; bpy.data.images.remove(i); return p[:h_ // NZ * NZ, :w_ // NX * NX].reshape(NZ, h_ // NZ, NX, w_ // NX, 3).mean((1, 3)) ** 2.2
def wall(sides='ab'):   # the picture as 18 x 32 cubes: the first picture in front, the next one on top
    A = picture('a'); B = picture('b') if 'b' in sides else None; SM = side_mat(); C = tiny('a'); O = []; h = Q / 2; V = [(-h, -h, -h), (h, -h, -h), (h, -h, h), (-h, -h, h), (-h, h, -h), (h, h, -h), (h, h, h), (-h, h, h)]; FC = [(0, 1, 2, 3), (3, 2, 6, 7), (5, 4, 7, 6), (4, 5, 1, 0), (4, 0, 3, 7), (1, 5, 6, 2)]
    for j in range(NZ):
        for i in range(NX):
            me = bpy.data.meshes.new('q'); me.from_pydata(V, [], FC); a = [i / NX, j / NZ, (i + 1) / NX, j / NZ, (i + 1) / NX, (j + 1) / NZ, i / NX, (j + 1) / NZ]; me.uv_layers.new(name='pic').data.foreach_set('uv', a * 6); me.uv_layers.new(name='cell').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1] * 6); me.materials.append(A); me.materials.append(B or SM); me.materials.append(SM); me.polygons.foreach_set('material_index', [0, 1 if B else 2, 2, 2, 2, 2]); o = obj(me, ((i + .5 - NX / 2) * Q, h, (j + .5 - NZ / 2) * Q)); o.color = (*C[j, i], 0); O.append(o); F.prop(o, 'color')
    return O
def refresh(f):
    for k, i in IMG.items(): i.filepath = f'{DIR}/{k}/{f:04d}.jpg'; i.reload()
F.before = refresh
if TR['kind'] == 'flip':
    O = wall(); P0 = np.array([o.location for o in O]); at0 = np.array([(0, 0, -2.7), (0, 0, 3.4)][K == 5]); D = np.linalg.norm(P0 - at0, axis=1); FAR = D.max(); J = r.uniform(-.018, .018, len(O)); GOLD = ('ffb040', 'ffc46a')[K == 5]
    gm, N, L = tree('ring'); tc = N.new('ShaderNodeNewGeometry'); vm = N.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (0, 2.2, at0[2]); L.new(tc.outputs['Position'], vm.inputs[0]); vr = N.new('ShaderNodeValue'); vr.name = 'r'; ds = N.new('ShaderNodeMath'); ds.operation = 'SUBTRACT'; L.new(vm.outputs['Value'], ds.inputs[0]); L.new(vr.outputs[0], ds.inputs[1]); ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(ds.outputs[0], ab.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 5.5; mr.inputs[3].default_value = 5.; mr.inputs[4].default_value = .3; L.new(ab.outputs[0], mr.inputs[0]); em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = lin(GOLD); L.new(mr.outputs[0], em.inputs[1]); oo = N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0], oo.inputs[0]); F.prop(gm.node_tree, 'nodes["r"].outputs[0].default_value')
    BK = board('back', gm, 2.2); LM = [F.light(lamp((0, 0, 0), GOLD, 0, .5)) for _ in range(6)]; SP = [Burst(26, ('s_gold_g', 's_spark'), 11 + i, (5, 13), 3, 9, (.3, .6), (1., 2.6)) for i in range(5)]; SA = [(at0 + np.array([math.cos(a) * d, -.5, math.sin(a) * d]), d) for a, d in ((1.6, 1), (.5, 6), (2.5, 6), (1.2, 12), (1.95, 12))]
    WV, FL, T0_ = .43, .27, .02
    def pose(t):
        R = (t - T0_ - FL * .45) / WV * FAR; vr.outputs[0].default_value = R
        for o, p, d, j in zip(O, P0, D, J):
            v = ramp01(t, T0_ + d / FAR * WV + j, T0_ + d / FAR * WV + j + FL); q = math.sin(math.pi * v); g = v * v * (3 - 2 * v); o.rotation_euler = (math.pi / 2 * (g + .10 * math.sin(math.pi * 2 * v) * v), 0, 0); o.location = Vector(p) + Vector((0, -1.7 * q ** 1.2, 0)); o.scale = (1 - .14 * q,) * 3; o.color = (*o.color[:3], q)
        for i, l in enumerate(LM): a = i * math.pi / 3 + .5; l.location = (at0[0] + math.cos(a) * max(R, 0), -2.6, at0[2] + math.sin(a) * max(R, 0)); l.data.energy = 70 * smooth(ramp01(t, .04, .16)) * (1 - smooth(ramp01(t, .50, .72)))
        for b, (p, d) in zip(SP, SA): b.pose(t - T0_ - d / FAR * WV - .06, p)
elif TR['kind'] == 'cut':
    ang, way = [(None, 0), (.62, 1), (-.55, -1), (1.02, 1)][K]; CD = Vector((math.cos(ang), 0, math.sin(ang))) * way; NN = Vector((-math.sin(ang), 0, math.cos(ang))); TH = .42; TC = .10; RUN = .20   # the cut: a line through the middle
    A = picture('a', False); B = board('next', picture('b', False), 1.5); hot = glow('ffb648', 9., 'hot'); F.prop(hot.node_tree, 'nodes["gain"].outputs[0].default_value'); SM, N, L = tree('edge'); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = lin('2a2233'); o_ = N.new('ShaderNodeOutputMaterial'); L.new(b.outputs[0], o_.inputs[0]); HALF = []
    for sg in (1, -1):
        box = [(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)]; out = []; hotk = []; f = lambda p: sg * (p[0] * NN.x + p[1] * NN.z)
        for a_, b_ in zip(box, box[1:] + box[:1]):
            fa, fb = f(a_), f(b_)
            if fa >= 0: out.append(a_)
            if (fa >= 0) != (fb >= 0): u_ = fa / (fa - fb); out.append((a_[0] + (b_[0] - a_[0]) * u_, a_[1] + (b_[1] - a_[1]) * u_))
        n = len(out); V = [(x, 0, z) for x, z in out] + [(x, TH, z) for x, z in out]; FC = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]; me = bpy.data.meshes.new('half'); me.from_pydata(V, [], FC); uv = me.uv_layers.new(name='pic'); [me.materials.append(m) for m in (A, SM, hot)]
        for p in me.polygons:
            for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (v.x / W + .5, v.z / H + .5)
            p.material_index = 0 if p.index == 0 else 1
            if p.index > 1: i = p.index - 2; a_, b_ = out[i], out[(i + 1) % n]; p.material_index = 2 if abs(f(a_)) < 1e-6 and abs(f(b_)) < 1e-6 else 1
        HALF.append((obj(me), sg))
    STEEL = mat('steel', rough=.24, metal=.55, spec=.6, bevel=.06, fogged=False, key='steel'); STAR = add('w_star', material=STEEL); STAR.rotation_mode = 'QUATERNION'; SL = F.light(F.only(area((0, 0, 0), (0, 0, 0), 'f4f8ff', 0, 5), [STAR])); LL = F.light(lamp((0, 0, 0), 'ffdca0', 0, .5)); GL = Halo('fff0c8', .55, 4.2, 2.2); F.gain(GL); LINE = Shaft(CD * -13, CD * 13, .30, 'ffe6b0', 7., 1.5); F.gain(LINE); PT = [-6.5, -4, -1.5, 1, 3.5, 6]; SP = [Burst(22, ('s_gold_g', 's_spark', 's_white'), 20 + i, (3, 9), 2, 12, (.25, .5), (1., 2.6)) for i in range(len(PT))]
    def pose(t):
        x = lerp(-15, 15, (t - TC + RUN / 2) / RUN); p = CD * x + Vector((0, -1.3, 0)); STAR.location = p; STAR.hide_render = abs(x) > 14; STAR.rotation_quaternion = Euler((.30, 0, .22 * way)).to_quaternion() @ Quaternion((0, 1, 0), t * 34 * way); STAR.scale = (.86,) * 3; SL.location = p + Vector((-2, -7, 5)); SL.rotation_euler = (Vector(p) - SL.location).to_track_quat('-Z', 'Y').to_euler(); on = abs(x) < 14; SL.data.energy = 900 * on; LL.location = p + Vector((0, -1.1, 0)); LL.data.energy = 520 * on; GL.pose(p + Vector((0, .4, 0)), c, .5 * on, 0.); k = smooth(ramp01(t, TC - .06, TC)) * (1 - smooth(ramp01(t, TC + .02, TC + .16))); LINE.pose(c, k); LINE.o.location.y = -.06; hot.node_tree.nodes['gain'].outputs[0].default_value = 1.2 + 9 * math.exp(-max(0, t - TC) * 7)
        for b, q in zip(SP, PT): b.pose(t - (TC + q / 30 * RUN), CD * q + Vector((0, -.3, 0)))
        v = max(0, t - TC - .012)
        for o, sg in HALF: a = 1.15 * (1 - math.exp(-v * 9)) * .16 + 92 * v ** 2.3; o.location = NN * sg * a + CD * sg * a * .22 + Vector((0, -1.1 * smooth(v / .16) - 5 * v * v, -9 * v * v)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Quaternion(CD, sg * way * -1 * (.10 * smooth(v / .12) + 2.1 * v ** 1.6)) @ Quaternion((0, 1, 0), sg * .7 * v)
        F.ray = None
else:   # broken through from behind
    O = wall('a'); P0 = np.array([o.location for o in O]); at0 = np.array((0, 0, -.6)); D = np.linalg.norm(P0 - at0, axis=1); BK = board('next', picture('b', bright=True), 3.); U = (P0 - at0) / np.maximum(D, .3)[:, None]; n = len(O); TH = .09; V = U * (r.uniform(15, 27, n) * np.exp(-D / 26))[:, None] + np.stack([r.normal(0, 1.6, n), -r.uniform(17, 40, n) * np.exp(-D / 13), r.normal(2.5, 1.6, n)], 1); AX = r.normal(size=(n, 3)); AX /= np.linalg.norm(AX, axis=1, keepdims=True); SPN = r.uniform(5, 17, n) * np.exp(-D / 20); DL = D / 95 + r.uniform(0, .012, n); C1 = 'ff7ab0'
    LM = [F.light(lamp(p, C1, 0, 1.)) for p in ((0, 1.6, -.6), (-4, 1.8, 3), (4, 1.8, -5))]; RL = F.light(F.only(area((0, 2.6, -.5), (0, -8, -.5), C1, 0, 7), O)); SP = Burst(70, ('s_petal', 's_pink', 's_white'), 5, (9, 24), 5, 14, (.4, .7), (1.2, 3.))
    for o in O: o.rotation_mode = 'QUATERNION'
    def pose(t):
        pre = ease_in(ramp01(t, 0, TH), 2)
        for i, o in enumerate(O):
            v = t - TH - DL[i]; bul = 1.7 * math.exp(-(D[i] / 3.4) ** 2)
            if v <= 0: o.location = P0[i] + np.array([0, -bul * pre, 0]) + U[i] * .16 * pre * math.exp(-D[i] / 5); o.rotation_quaternion = (1, 0, 0, 0); k = pre * math.exp(-D[i] / 5)
            else: p = P0[i] + np.array([0, -bul, 0]) + V[i] * v + np.array([0, 0, -13 * v * v]) + U[i] * 26 * v * v; o.location = p; o.rotation_quaternion = Quaternion(Vector(AX[i]), SPN[i] * v); k = min(1, v * 14 + .3)
            o.hide_render = o.location.y < -17.6; o.color = (*o.color[:3], k)
        e = math.exp(-max(0, t - TH) * 6) * smooth(ramp01(t, 0, TH)); [setattr(l.data, 'energy', 900 * e) for l in LM]; RL.data.energy = 2600 * e + 500 * (t > TH); SP.pose(t - TH, (0, -.6, -.6), .6)
F.bake(pose); F.render()
