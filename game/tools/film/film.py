# Motion and pictures: a shot is a set plus pose(t); this writes the poses into keyframes and renders them
from cast import *
import json, time
FPS = 60; BEAT = .4
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def lerp(a, b, u): return a + (b - a) * u
def mix3(a, b, u): return tuple(lerp(x, y, u) for x, y in zip(a, b))
def ramp01(t, a, b): return clamp((t - a) / (b - a)) if b != a else float(t >= a)
def smooth(u): u = clamp(u); return u * u * (3 - 2 * u)
def smoother(u): u = clamp(u); return u ** 3 * (u * (u * 6 - 15) + 10)
def ease_out(u, p=3): return 1 - (1 - clamp(u)) ** p
def ease_in(u, p=3): return clamp(u) ** p
def back(u, s=1.9): u = clamp(u) - 1; return u * u * ((s + 1) * u + s) + 1
def spring(t, f=4., d=5.): return 0. if t < 0 else 1 - math.exp(-d * t) * math.cos(2 * math.pi * f * t)
def ring_(t, f=5., d=7.): return 0. if t < 0 else math.exp(-d * t) * math.sin(2 * math.pi * f * t)   # a push that dies away
def keys(t, *K):   # values at moments, softly joined: keys(t, (0, a), (1, b), ...)
    if t <= K[0][0]: return K[0][1]
    for (a, x), (b, y) in zip(K, K[1:]):
        if t < b: u = smooth((t - a) / (b - a)); return mix3(x, y, u) if isinstance(x, (tuple, list)) else lerp(x, y, u)
    return K[-1][1]
def path(t, *K):   # the same, but one flowing line through all the places (no stop at each)
    T = [k[0] for k in K]; P = np.array([k[1] for k in K], float); n = len(T); t = clamp(t, T[0], T[-1]); i = min(max(np.searchsorted(T, t, 'right') - 1, 0), n - 2); h = T[i + 1] - T[i]; u = (t - T[i]) / h
    m = [np.zeros_like(P[0]) if j in (0, n - 1) else (P[j + 1] - P[j - 1]) / (T[j + 1] - T[j - 1]) for j in range(n)]; return tuple((2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * m[i] + (-2 * u ** 3 + 3 * u ** 2) * P[i + 1] + (u ** 3 - u ** 2) * h * m[i + 1])
class Wob:   # a hand that holds the camera, and the shocks it gets
    def __init__(s, seed=1, amp=.03, f=.7): s.p = np.random.default_rng(seed).random((6, 3)) * 6.28; s.a, s.f, s.hits = amp, f, []
    def hit(s, t, k=.3, d=6.): s.hits.append((t, k, d)); return s
    def __call__(s, t):
        v = [sum(math.sin(2 * math.pi * s.f * (1 + j * .83) * t + s.p[i + j, 0]) / (1 + j) for j in range(3)) * s.a for i in range(3)]
        for h, k, d in s.hits:
            if t >= h: e = k * math.exp(-d * (t - h)); v = [x + e * math.sin(2 * math.pi * f * (t - h) + p) for x, f, p in zip(v, (11, 13, 9), (0, 1.3, 2.4))]
        return Vector(v)

class Toy:   # a figure with the four steps of its walk; stands on its feet, squashes and leans
    def __init__(s, name, frames=4, material=None, scale=1.):
        s.root = empty(); s.root.rotation_mode = 'QUATERNION'; s.f = [add(f'{name}{i}' if frames > 1 else name, material=material, parent=s.root) for i in range(frames)]; s.k = scale; s.at = Vector()
    def pose(s, loc, yaw=0., pitch=0., roll=0., squash=0., step=0, k=None, show=True):   # yaw 0 = looks at -y
        s.at = Vector(loc); s.root.location = loc; s.root.rotation_quaternion = Euler((pitch, roll, yaw), 'XYZ').to_quaternion() if not isinstance(yaw, Quaternion) else yaw; q = (k or s.k); s.root.scale = (q * (1 + squash * .5), q * (1 + squash * .5), q * (1 - squash))
        for i, o in enumerate(s.f): o.hide_render = not (show and i == int(step) % len(s.f))
    def objs(s): return [s.root] + s.f

def plane_mat(kind, color, power, key, fall=2.):   # light that only adds: a halo round a lamp, a shaft between trees
    m = bpy.data.materials.new(key); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sp.inputs[0])
    def mth(op, a, b=0., clampit=False):
        x = N.new('ShaderNodeMath'); x.operation = op; x.use_clamp = clampit
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    u, v = sp.outputs[0], sp.outputs[1]; cu, cv = mth('SUBTRACT', mth('MULTIPLY', u, 2.), 1.), mth('SUBTRACT', mth('MULTIPLY', v, 2.), 1.)
    if kind == 'ring': r = mth('SQRT', mth('ADD', mth('MULTIPLY', cu, cu), mth('MULTIPLY', cv, cv))); a = mth('POWER', mth('SUBTRACT', 1., mth('MULTIPLY', mth('ABSOLUTE', mth('SUBTRACT', r, .82)), 6.), True), fall)
    elif kind == 'halo': r = mth('SQRT', mth('ADD', mth('MULTIPLY', cu, cu), mth('MULTIPLY', cv, cv))); a = mth('POWER', mth('SUBTRACT', 1., r, True), fall)
    else: a = mth('MULTIPLY', mth('POWER', mth('SUBTRACT', 1., mth('ABSOLUTE', cu), True), fall), mth('MULTIPLY', mth('POWER', mth('SUBTRACT', 1., v, True), 1.1), mth('MINIMUM', mth('MULTIPLY', v, 7.), 1.)))
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(color); gain = N.new('ShaderNodeValue'); gain.name = 'gain'; gain.outputs[0].default_value = power; oi = N.new('ShaderNodeLightPath'); L.new(mth('MULTIPLY', mth('MULTIPLY', a, gain.outputs[0]), oi.outputs['Is Camera Ray']), e.inputs[1]); tr = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader'); L.new(e.outputs[0], ad.inputs[0]); L.new(tr.outputs[0], ad.inputs[1]); o = N.new('ShaderNodeOutputMaterial'); L.new(ad.outputs[0], o.inputs[0]); m.cycles.emission_sampling = 'NONE'; m.blend_method = 'BLEND'; return m
_n = [0]
def quad(material): me = bpy.data.meshes.new('q'); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(material); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o); o.visible_shadow = False; o.visible_diffuse = o.visible_glossy = False; o.rotation_mode = 'QUATERNION'; return o
def paper(key='paper', centre=(0, 0, 2.1), flat=.55, edge='ff5a14', mid='ff9a34', core='ffe0a0', power=2.4):   # lit paper: deep at its edge, bright where one looks through the middle
    m = bpy.data.materials.new(key); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); n = lambda t, **a: (lambda x: ([setattr(x, q, v) for q, v in a.items()], x)[1])(N.new(t)); vm = lambda op, a, b=None: (lambda x: ([(L.new(v, x.inputs[i]) if not isinstance(v, tuple) else setattr(x.inputs[i], 'default_value', v)) for i, v in enumerate((a, b)) if v is not None], x)[1])(n('ShaderNodeVectorMath', operation=op))
    tc = n('ShaderNodeTexCoord'); g = n('ShaderNodeNewGeometry'); p = vm('MULTIPLY', vm('SUBTRACT', tc.outputs['Object'], centre).outputs[0], (1., 1., flat)); tr = n('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD'); L.new(vm('NORMALIZE', p.outputs[0]).outputs[0], tr.inputs[0]); d = vm('DOT_PRODUCT', vm('NORMALIZE', tr.outputs[0]).outputs[0], g.outputs['Incoming'])
    cr = n('ShaderNodeValToRGB'); L.new(d.outputs['Value'], cr.inputs[0]); e = cr.color_ramp.elements; e.new(.5); [(setattr(x, 'position', q), setattr(x, 'color', tuple(k * v for v in lin(c)[:3]) + (1,))) for x, q, c, k in zip(e, (0., .55, 1.), (edge, mid, core), (.22, .62, 1.))]
    col = n('ShaderNodeAttribute', attribute_name='col'); emi = n('ShaderNodeAttribute', attribute_name='emi'); gm = n('ShaderNodeGamma'); gm.inputs[1].default_value = 1.15; L.new(col.outputs[0], gm.inputs[0]); mx = n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1.; L.new(gm.outputs[0], mx.inputs[6]); L.new(cr.outputs[0], mx.inputs[7]); st = n('ShaderNodeMath', operation='MULTIPLY', name='glow'); L.new(emi.outputs['Fac'], st.inputs[0]); st.inputs[1].default_value = power
    b = n('ShaderNodeBsdfPrincipled'); L.new(col.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7; L.new(mx.outputs[2], b.inputs['Emission Color']); L.new(st.outputs[0], b.inputs['Emission Strength']); o = n('ShaderNodeOutputMaterial'); L.new(b.outputs[0], o.inputs[0]); m.cycles.emission_sampling = 'NONE'; return m
class Halo:
    def __init__(s, color='ffb45a', power=.6, size=3., fall=2.6, kind='halo'): _n[0] += 1; s.m = plane_mat(kind, color, power, f'halo{_n[0]}', fall); s.o = quad(s.m); s.o.scale = (size,) * 3; s.size, s.power = size, power
    def pose(s, loc, cam, k=1., toward=.0, grow=1.): d = (cam.location - Vector(loc)).normalized(); s.o.location = Vector(loc) + d * toward; s.o.rotation_quaternion = cam.rotation_quaternion; s.o.scale = (s.size * grow,) * 3; s.m.node_tree.nodes['gain'].outputs[0].default_value = s.power * k; s.o.hide_render = s.power * k < .003
class Shaft:   # a beam from a (above) to b
    def __init__(s, a, b, w=1.2, color='ffe8b0', power=.25, fall=1.6): _n[0] += 1; s.m = plane_mat('shaft', color, power, f'shaft{_n[0]}', fall); s.o = quad(s.m); s.a, s.b, s.w, s.power = Vector(a), Vector(b), w, power
    def pose(s, cam, k=1.): m = (s.a + s.b) / 2; y = (s.b - s.a).normalized(); z = (cam.location - m); z = (z - y * z.dot(y)).normalized(); x = y.cross(z); s.o.location = m; s.o.rotation_quaternion = Matrix((x, y, z)).transposed().to_quaternion(); s.o.scale = (s.w, (s.b - s.a).length / 2, 1); s.m.node_tree.nodes['gain'].outputs[0].default_value = s.power * k; s.o.hide_render = s.power * k < .003

class Comet:   # one of the ten lights: a bright stone, a lamp, a halo and the trail it leaves
    def __init__(s, F, n=16, color='ffc060', power=90, size=1., halo=1.5, gap=.022, trail='s_spark'): s.n, s.gap, s.size, s.power = n, gap, size, power; s.core = add('l_shard', s=size, material=mat('shard', glow=.5, fogged=False, key='shard')); s.tr = [add(trail) for _ in range(n)]; s.lamp = F.light(lamp((0, 0, 0), color, power, .15)) if power else None; s.h = Halo(color, .36, halo, 2.6); F.gain(s.h)
    def pose(s, way, t, cam, k=1., show=True):
        p = Vector(way(t)); s.core.location = p; s.core.rotation_euler = (t * 5, t * 7, t * 3); s.core.scale = (s.size * k,) * 3; s.core.hide_render = not show or k <= 0
        if s.lamp: s.lamp.location = p; s.lamp.data.energy = s.power * k * show
        s.h.pose(p, cam, k * show, .3)
        for i, o in enumerate(s.tr): u = i / s.n; o.location = Vector(way(t - (i + 1) * s.gap)); o.scale = (max(1e-3, s.size * k * 1.7 * (1 - u) ** 1.3),) * 3; o.rotation_euler = (t * 3 + i, i * 1.3, t * 2); o.hide_render = not show or k <= 0
class Swarm:   # many small cubes: pos(i, t) -> (place, turn, size) in arrays
    def __init__(s, name, n, material=None): s.o = [add(name, material=material) for _ in range(n)]; s.n = n
    def pose(s, P, R=None, K=None, show=None):
        for i, o in enumerate(s.o):
            o.location = P[i]; o.scale = (float(K[i]),) * 3 if K is not None else (1, 1, 1); o.hide_render = bool(show is not None and not show[i])
            if R is not None: o.rotation_euler = R[i]
COIN = .13
class Burst:   # cubes thrown out of a point, pulled down, spinning, shrinking away
    def __init__(s, n, names, seed=1, v=(3, 7), up=3., g=14., life=(.7, 1.4), size=(.6, 1.6), floor=None, spread=1.):
        r = np.random.default_rng(seed); s.n = n; s.o = [add(names[i % len(names)]) for i in range(n)]; d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s.v = d * r.uniform(*v, (n, 1)) * spread + np.array([0, 0, up]) * r.uniform(.4, 1.2, (n, 1)); s.w = r.uniform(-14, 14, (n, 3)); s.r0 = r.uniform(0, 6, (n, 3)); s.L = r.uniform(*life, n); s.k = r.uniform(*size, n); s.k = np.array([COIN * r.uniform(.8, 1.25) if names[i % len(names)] == 's_coin' else .17 * x if names[i % len(names)] == 'c_coin' else x for i, x in enumerate(s.k)]); s.g, s.floor = g, floor; s.j = r.normal(size=(n, 3)) * .12
    def pose(s, t, at, drag=1.2, near=None):
        for i, o in enumerate(s.o):
            u = t / s.L[i]; o.hide_render = not 0 <= u < 1
            if o.hide_render: continue
            e = (1 - math.exp(-drag * t)) / drag; p = Vector(at) + Vector(s.j[i]) + Vector(s.v[i]) * e + Vector((0, 0, -s.g * t * t / 2))
            if s.floor is not None and p.z < s.floor: p.z = s.floor + abs(p.z - s.floor) * .22
            o.location = p; o.rotation_euler = s.r0[i] + s.w[i] * e; o.scale = (s.k[i] * min(1, (1 - u) * 2.5),) * 3
            if near is not None and (Vector(p) - near).length < 1.7: o.hide_render = True   # nothing flies into the lens

class Film:
    def __init__(s, name, frames, **kw):   # --wide 1.3: the same scene lying down (1920 x 1080), with the lens so much longer
        s.wide = float(arg('wide', 0)); s.name, s.n = name + ('w' if s.wide else ''), frames; kw = dict(kw, w=1920, h=1080) if s.wide else kw; s.kw = kw; s.props = []; s.scene = reset(samples=int(arg('spp', 48)), scale=float(arg('res', 100)), **kw)
    def prop(s, block, path_): s.props.append((block, path_)); return s
    def bake(s, pose, extra=()):
        O = [o for o in bpy.context.scene.objects]; F = list(range(-1, s.n + 2)); L = np.zeros((len(F), len(O), 3)); Q = np.zeros((len(F), len(O), 4)); S = np.zeros((len(F), len(O), 3)); H = np.zeros((len(F), len(O)), bool); V = []
        s.ray = None; R = []; cam = bpy.context.scene.camera
        base = cam.data.lens
        for k, f in enumerate(F):
            cam.data.lens = base; pose(f / FPS); base = cam.data.lens; cam.data.lens = base * (s.wide or 1)
            if s.ray: p = cam.rotation_quaternion.inverted() @ (Vector(s.ray[0]) - cam.location); z = max(-p.z, 1e-3); a = s.scene.render.resolution_y / s.scene.render.resolution_x; R.append([round(.5 + cam.data.lens * p.x / z / 36 * a, 4), round(.5 - cam.data.lens * p.y / z / 36, 4), round(float(s.ray[1]) * (p.z < 0), 4)])
            for i, o in enumerate(O): L[k, i] = o.location; S[k, i] = o.scale; H[k, i] = o.hide_render; Q[k, i] = o.rotation_quaternion if o.rotation_mode == 'QUATERNION' else (*o.rotation_euler, 0)
            V.append([(lambda v: list(v) if hasattr(v, '__len__') else [v])(b.path_resolve(p)) for b, p in s.props])
        T = np.array(F, float) + 1
        def curve_(act, path_, i, y, const=False):
            if np.ptp(y) < 1e-7: return
            c = act.fcurves.new(path_, index=i) if i is not None else act.fcurves.new(path_); c.keyframe_points.add(len(T)); c.keyframe_points.foreach_set('co', np.stack([T, y], 1).ravel()); c.keyframe_points.foreach_set('interpolation', [0 if const else 1] * len(T)); c.update()
        for i, o in enumerate(O):
            q = o.rotation_mode == 'QUATERNION'
            if q:
                for k in range(1, len(F)):
                    if Q[k, i] @ Q[k - 1, i] < 0: Q[k, i] *= -1
            if max(np.ptp(L[:, i], 0).max(), np.ptp(Q[:, i], 0).max(), np.ptp(S[:, i], 0).max(), np.ptp(H[:, i].astype(float))) < 1e-7: continue
            o.animation_data_create(); a = o.animation_data.action = bpy.data.actions.new('a')
            for j in range(3): curve_(a, 'location', j, L[:, i, j]); curve_(a, 'scale', j, S[:, i, j])
            for j in range(4 if q else 3): curve_(a, 'rotation_quaternion' if q else 'rotation_euler', j, Q[:, i, j])
            curve_(a, 'hide_render', None, H[:, i].astype(float), True)
        s.rays = R[1:-1]
        for p, (b, path_) in enumerate(s.props):
            y = np.array([v[p] for v in V]); b.animation_data_create(); a = b.animation_data.action or bpy.data.actions.new('p'); b.animation_data.action = a
            for j in range(y.shape[1]): curve_(a, path_, j if y.shape[1] > 1 else None, y[:, j])
    def only(s, o, things):   # this lamp shines on these alone
        c = bpy.data.collections.new('only'); [c.objects.link(x) for x in things]; o.light_linking.receiver_collection = c; return o
    def light(s, o): s.prop(o.data, 'energy'); return o
    def haze(s):   # the air may clear up during a shot: haze()(k)
        N = [m.node_tree.nodes for m in bpy.data.materials if m.use_nodes]; A = [(x['fogtop'], FOG['top']) for x in N if 'fogtop' in x] + [(x['misttop'], FOG['mist'][2]) for x in N if 'misttop' in x]
        for m in bpy.data.materials:
            for q in ('fogtop', 'misttop'):
                if m.use_nodes and q in m.node_tree.nodes: s.prop(m.node_tree, f'nodes["{q}"].inputs[1].default_value')
        def set_(k):
            for n, v in A: n.inputs[1].default_value = v * k
        return set_
    def gain(s, *H):
        for h in H: s.prop(h.m.node_tree, 'nodes["gain"].outputs[0].default_value')
    def cam(s, c): s.prop(c.data, 'lens'); s.prop(c.data, 'dof.focus_distance'); return c
    def render(s, blur=True):
        r = s.scene.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'; r.image_settings.color_mode = 'RGB'; r.use_motion_blur = blur and not arg('noblur'); r.motion_blur_shutter = float(arg('shutter', .8)); s.scene.frame_start, s.scene.frame_end = 1, s.n; d = os.path.join(OUT, '..', 'fr' if not arg('look') else 'look', s.name); os.makedirs(d, exist_ok=True); json.dump(getattr(s, 'rays', []), open(os.path.join(d, 'rays.json'), 'w'))
        if arg('look'): F = [int(x) for x in str(arg('look')).split(',')]
        else: a, b, c = ([int(x) for x in str(arg('frames', f'0:{s.n}:1')).split(':')] + [1])[:3]; F = range(a, min(b, s.n), c)
        t0 = time.time(); k = 0
        for f in F:
            p = os.path.join(d, f'{f:04d}.exr')
            if os.path.exists(p) and not arg('look') and not arg('again'): continue
            s.scene.frame_set(f + 1); s.before(f) if hasattr(s, 'before') else None; r.filepath = p; bpy.ops.render.render(write_still=True); k += 1
        print('DONE', s.name, k, 'pictures', round((time.time() - t0) / max(k, 1), 2), 's each')
