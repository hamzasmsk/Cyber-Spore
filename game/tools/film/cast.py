# Who plays in the film, put together from their pieces
from kit import *
def spline3(P):   # a smooth way through points, measured in length: at(s) -> place, and its length
    P = np.array(P, float); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); n = 40 * (len(P) - 1); t = np.linspace(0, len(P) - 1 - 1e-6, n); k = t.astype(int); u = (t - k)[:, None]; a, b, c, d = Q[k], Q[k + 1], Q[k + 2], Q[k + 3]
    C = .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3); S = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    return (lambda s: np.stack([np.interp(s, S, C[:, i]) for i in range(3)], -1)), S[-1]
def face_to(d, up=(0, 0, 1), roll=0.):   # turns something that looks along -y so that it looks along d
    d = Vector(d).normalized(); u = Vector(up); r = d.cross(u); r = r.normalized() if r.length > 1e-4 else Vector((1, 0, 0)); u = r.cross(d).normalized(); m = Matrix((-r, -d, u)).transposed(); q = m.to_quaternion(); return q @ Quaternion((0, 1, 0), roll)
class Dragon:
    STEP = 1.28
    def __init__(s, n=70, material=None, scale=1.):
        s.n, s.k = n, scale; s.m = material; s.head = empty(); s.head.rotation_mode = 'QUATERNION'; s.skull = add('d_head', material=material, parent=s.head); s.jaw = add('d_jaw', (0, 1.2, -.8), material=material, parent=s.head); s.jaw.data = s.jaw.data.copy(); s.jaw.data.transform(Matrix.Translation((0, -1.2, .8)))
        s.rings = [add('d_ring' if i % 2 == 0 else 'd_ringb', material=material) for i in range(n)]; s.tail = add('d_tail', material=material); s.paws = [add('d_paw', material=material) for _ in range(4)]; s.wh = [[add('d_whisk', material=material) for _ in range(9)] for _ in range(2)]
        for o in s.rings + s.paws + [s.tail] + s.wh[0] + s.wh[1]: o.rotation_mode = 'QUATERNION'
    def pose(s, way, at, t=0., mouth=0., look=None, up=(0, 0, 1), sway=.12, lift=0., thick=lambda u: 1.):
        """way(s) = place along the path, at = how far the head has come; the body follows behind."""
        k = s.k; P = lambda q: way(np.array(q)); h = P(at); d = P(at) - P(at - 1.2 * k); d = Vector(look) - Vector(h) if look is not None else Vector(d); s.head.location = h; s.head.rotation_quaternion = face_to(d, up, math.sin(t * 1.7) * sway * .5); s.head.scale = (k,) * 3; s.jaw.rotation_euler = (mouth, 0, 0)
        for i, o in enumerate(s.rings):
            q = at - (1.9 + i * s.STEP) * k; p = P(q); d = P(q + .6 * k) - P(q - .6 * k); w = s.size(i / s.n) * thick(i / s.n); o.location = p + np.array([0, 0, math.sin(t * 2.2 - i * .22) * lift]); o.rotation_quaternion = face_to(d, up); o.scale = (k * w, k, k * w)
        q = at - (1.9 + s.n * s.STEP) * k; s.tail.location = P(q); s.tail.rotation_quaternion = face_to(P(q + .6) - P(q - .6), up); s.tail.scale = (k * s.size(1),) * 3
        for j, o in enumerate(s.paws):
            i = (7, 7, 30, 30)[j]; r = s.rings[min(i, s.n - 1)]; side = -1 if j % 2 else 1; o.location = Vector(r.location) + r.rotation_quaternion @ Vector((side * 1.35 * k, 0, -.3 * k)); o.rotation_quaternion = r.rotation_quaternion @ Euler((math.sin(t * 1.9 + j) * .25 + .2, side * -.5, side * .25)).to_quaternion(); o.scale = (k, k, k)
        R = s.head.rotation_quaternion
        for j, side in enumerate((-1, 1)):
            p = Vector((side * 1.6, -3.7, -.1)); a = .5
            for i, o in enumerate(s.wh[j]):
                a2 = a + math.sin(t * 3 - i * .7 + j) * .28; dv = Vector((side * math.cos(a2 * .7), -math.sin(a2 * .5) * .6 + i * .16, math.sin(a2 * 1.3 - i * .35) * .7)).normalized(); c = p + dv * .42; o.location = s.head.location + R @ (c * k); o.rotation_quaternion = R @ face_to(dv); w = 1 - i * .075; o.scale = (k * w, k, k * w); p = p + dv * .84
    def size(s, u): return (.80 + .20 * min(1, u / .10)) * (1 - max(0, (u - .45) / .55) ** 1.4 * .62)
    def all(s): return [s.head, s.skull, s.jaw, s.tail] + s.rings + s.paws + s.wh[0] + s.wh[1]
