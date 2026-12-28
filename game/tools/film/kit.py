# The film set: models of cubes, light, air, camera; everything moves by functions of time that are written into keyframes.
import bpy, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(HERE, '..', 'm'); OUT = os.path.join(HERE, '..', 'out')
sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(n, d=None):
    if '--' + n in argv: i = argv.index('--' + n); return argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith('--') else True
    return d
def lin(c):
    if isinstance(c, str): c = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c[:3]) + (1.,)

def reset(w=1080, h=1920, fps=60, samples=64, scale=100):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = w, h, int(scale), fps
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    c = s.cycles; c.device = 'GPU'; c.samples = int(samples); c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_use_gpu = True
    c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 2; c.transparent_max_bounces = 28; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; r.use_persistent_data = True; r.film_transparent = False
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 30; return s

FOG = {}
def fog(color, near, far, top=1., power=1.3, mist=None): FOG.update(color=lin(color), near=near, far=far, top=top, power=power, mist=mist)   # mist = (height where it is thick, height where it ends, how thick, colour or None)
_mat = {}
def mat(kind='toy', rough=.62, metal=0., spec=.35, bevel=.2, glow=1., fogged=True, tint=None, key=None):
    k = key or (kind, rough, metal, spec, bevel, glow, fogged, tint)
    if k in _mat: return _mat[k]
    m = bpy.data.materials.new(str(k)[:60]); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); n = lambda t, **a: (lambda x: ([setattr(x, q, v) for q, v in a.items()], x)[1])(N.new(t))
    col = n('ShaderNodeAttribute', attribute_name='col'); emi = n('ShaderNodeAttribute', attribute_name='emi'); uv = n('ShaderNodeUVMap', uv_map='uv'); sep = n('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sep.inputs[0])
    def mth(op, a, b=None, c=None, clamp=False):
        x = n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    comb = n('ShaderNodeCombineXYZ'); comb.inputs[2].default_value = 1.
    for i in (0, 1):   # every face is a cube's: its rim leans outwards and catches the light
        q = mth('MULTIPLY_ADD', sep.outputs[i], 2., -1.); e = mth('MULTIPLY', mth('SUBTRACT', mth('ABSOLUTE', q), 1 - bevel), 1 / bevel, clamp=True); L.new(mth('MULTIPLY_ADD', mth('MULTIPLY', mth('SIGN', q), mth('POWER', e, 1.6)), .34, .5), comb.inputs[i])
    nm = n('ShaderNodeNormalMap', uv_map='uv'); L.new(comb.outputs[0], nm.inputs['Color'])
    b = n('ShaderNodeBsdfPrincipled'); L.new(nm.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    c = col.outputs['Color']
    if tint:
        mx = n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1.; L.new(c, mx.inputs[6]); mx.inputs[7].default_value = tint; c = mx.outputs[2]
    L.new(c, b.inputs['Base Color']); L.new(c, b.inputs['Emission Color']); L.new(mth('MULTIPLY', emi.outputs['Fac'], glow), b.inputs['Emission Strength']); out = n('ShaderNodeOutputMaterial'); res = b.outputs[0]
    if fogged and FOG: res = air(N, L, n, mth, res)
    L.new(res, out.inputs[0]); m.cycles.emission_sampling = 'NONE'; _mat[k] = m; return m
def mistk(mth, much, d): o = mth('MULTIPLY', d, much); o.node.name = 'misttop'; return o
def air(N, L, n, mth, res):   # the air between: colour by distance, no noise
    cd = n('ShaderNodeCameraData'); t = mth('POWER', mth('MULTIPLY', mth('SUBTRACT', cd.outputs['View Distance'], FOG['near']), 1 / (FOG['far'] - FOG['near']), clamp=True), FOG['power']); lp = n('ShaderNodeLightPath'); t = mth('MULTIPLY', t, FOG['top']); t.node.name = 'fogtop'; t = mth('MULTIPLY', t, lp.outputs['Is Camera Ray'])
    e = n('ShaderNodeEmission'); e.name = 'fogcol'; e.inputs[0].default_value = FOG['color']
    if FOG.get('mist'):
        lo, hi, much, mc = FOG['mist']; g = n('ShaderNodeNewGeometry'); s = n('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); h = mth('MULTIPLY', mth('MULTIPLY', mth('POWER', mth('MULTIPLY', mth('SUBTRACT', hi, s.outputs[2]), 1 / (hi - lo), clamp=True), 1.4), mistk(mth, much, mth('MULTIPLY', mth('SUBTRACT', cd.outputs['View Distance'], FOG['near'] * .55), 1 / (FOG['near'] * 1.6), clamp=True))), lp.outputs['Is Camera Ray']); e2 = n('ShaderNodeEmission'); e2.name = 'mistcol'; e2.inputs[0].default_value = lin(mc) if mc else FOG['color']; m2 = n('ShaderNodeMixShader'); L.new(h, m2.inputs[0]); L.new(res, m2.inputs[1]); L.new(e2.outputs[0], m2.inputs[2]); res = m2.outputs[0]
    mx = n('ShaderNodeMixShader'); L.new(t, mx.inputs[0]); L.new(res, mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); return mx.outputs[0]

_mesh = {}
def mesh(name, material=None):
    k = (name, material.name if material else '')
    if k in _mesh: return _mesh[k]
    d = np.load(os.path.join(M, name + '.npz')); P, C, E = d['P'], d['C'], d['E']; nf = len(C); me = bpy.data.meshes.new(name); me.vertices.add(nf * 4); me.vertices.foreach_set('co', P.ravel()); me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', np.arange(nf * 4, dtype=np.int32)); me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(0, nf * 4, 4, dtype=np.int32))
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', np.tile(np.array([0, 0, 1, 0, 1, 1, 0, 1], np.float32), nf)); a = me.attributes.new('col', 'FLOAT_COLOR', 'FACE'); a.data.foreach_set('color', np.concatenate([C, np.ones((nf, 1), np.float32)], 1).ravel()); e = me.attributes.new('emi', 'FLOAT', 'FACE'); e.data.foreach_set('value', E); me.update(); me.validate()
    me.materials.append(material or mat()); _mesh[k] = me; return me
def add(name, loc=(0, 0, 0), rot=(0, 0, 0), s=1., material=None, parent=None, tag=None):
    o = bpy.data.objects.new(tag or (name if isinstance(name, str) else name.name), mesh(name, material) if isinstance(name, str) else name); o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s) if isinstance(s, (int, float)) else s; o.parent = parent; bpy.context.scene.collection.objects.link(o); return o
def empty(loc=(0, 0, 0), parent=None): o = bpy.data.objects.new('e', None); o.location = loc; o.parent = parent; bpy.context.scene.collection.objects.link(o); return o

def sky(stops, strength=1., light=None):   # a gradient from below to above: [(height -1..1, colour)]; light = how strongly it lights the set
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear(); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; L.new(sp.outputs[2], mr.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], cr.inputs[0]); e = cr.color_ramp.elements; stops = sorted(stops)
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = (p + 1) / 2; x.color = lin(c)
    bg = N.new('ShaderNodeBackground'); L.new(cr.outputs[0], bg.inputs[0]); lp = N.new('ShaderNodeLightPath'); mx = N.new('ShaderNodeMix'); mx.inputs[2].default_value = strength if light is None else light; mx.inputs[3].default_value = strength; L.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); L.new(mx.outputs[0], bg.inputs[1]); o = N.new('ShaderNodeOutputWorld'); L.new(bg.outputs[0], o.inputs[0]); return bg
def sky2(A, B, strength=1., light=.5):   # a sky that can turn into another one: move the value of its node 'turn' from 0 to 1
    bg = sky(A, strength, light); w = bpy.context.scene.world; N, L = w.node_tree.nodes, w.node_tree.links; ra = next(x for x in N if x.type == 'VALTORGB'); rb = N.new('ShaderNodeValToRGB'); L.new(ra.inputs[0].links[0].from_socket, rb.inputs[0]); e = rb.color_ramp.elements; B = sorted(B)
    while len(e) < len(B): e.new(.5)
    for x, (p, c) in zip(e, B): x.position = (p + 1) / 2; x.color = lin(c)
    v = N.new('ShaderNodeValue'); v.name = 'turn'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(v.outputs[0], mx.inputs[0]); L.new(ra.outputs[0], mx.inputs[6]); L.new(rb.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], bg.inputs[0]); return w.node_tree, v
def sun(rot, color='fff0d8', power=4., soft=2.): d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = lin(color)[:3]; d.angle = math.radians(soft); o = bpy.data.objects.new('sun', d); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.scene.collection.objects.link(o); return o
def lamp(loc, color='ffb45a', power=300., size=.4, parent=None): d = bpy.data.lights.new('lamp', 'POINT'); d.energy = power; d.color = lin(color)[:3]; d.shadow_soft_size = size; o = bpy.data.objects.new('lamp', d); o.location = loc; o.parent = parent; bpy.context.scene.collection.objects.link(o); return o
def area(loc, look, color='ffffff', power=500., size=4.): d = bpy.data.lights.new('area', 'AREA'); d.energy = power; d.color = lin(color)[:3]; d.size = size; o = bpy.data.objects.new('area', d); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o

def camera(lens=35, fstop=None): c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; c.clip_end = 2000; c.clip_start = .02; o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; o.rotation_mode = 'QUATERNION'; c.dof.use_dof = fstop is not None; c.dof.aperture_fstop = fstop or 2.8; return o
def aim(o, loc, look, roll=0., focus=None, lens=None):
    loc, look = Vector(loc), Vector(look); o.location = loc; o.rotation_quaternion = (look - loc).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), roll); o.data.dof.focus_distance = (loc - Vector(focus)).length if focus is not None else (look - loc).length
    if lens: o.data.lens = lens
def still(name): s = bpy.context.scene; s.render.filepath = os.path.join(OUT, name); bpy.ops.render.render(write_still=True)
