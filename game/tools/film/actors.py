# Heroes, monsters, bosses, weapons, coins, the letters, the lantern in pieces
import sys
from world import *
HERO = ['NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Shade', 'Master', 'Shogun', 'FoxMask', 'Panda', 'Sakura', 'KnightGold', 'NightCat', 'SamuraiBlue', 'CoralSam', 'SnakeSha', 'StormMonk']
MON = {'forest': ['Slime3', 'Mushroom', 'Snake2', 'Butterfly'], 'blossom': ['Cicek', 'Daru', 'Kitsu', 'Kasa', 'Koi'], 'grass': ['Bamboo', 'KappaGreen', 'Racoon', 'SpiderRed', 'BlueBat'], 'coast': ['Yengec', 'Yildiz', 'Balon', 'Denizana', 'Kaplumba'], 'sand': ['Lizard', 'Mole', 'Reptile2', 'YellowsBat', 'Skull'], 'town': ['Kedi', 'Fare', 'Kagit', 'Cayd', 'Karga'], 'snow': ['Slime', 'AxolotBlue', 'Octopus2', 'Eye', 'SkullBlue'], 'swamp': ['Zehirk', 'Sinek', 'Isirgan', 'Camur', 'Salya'], 'ash': ['Flam', 'Spirit2', 'Cyclope', 'Beast2', 'LanternRed'], 'sky': ['Bulutcuk', 'Gelin', 'Can', 'Turna', 'Aslan']}
def fig(p, n, f): return middle(carve(spr(f'{p}_{n}_d{f}'), spr(f'{p}_{n}_u{f}'), spr(f'{p}_{n}_l{f}')))
def captain(m):   # his eyes, as on the icon: two pale spots in the dark of the mask
    V, C, E = m['V'], m['C'].copy(), m['E'].copy(); front = V[:, 1].min(); zs = V[(np.abs(V[:, 0]) <= 3) & (V[:, 1] <= front + 2) & (lum(C) < .2)][:, 2]; z = int(np.median(zs)) if len(zs) else 7
    for s in (-1, 1): q = (V[:, 0] - (s > 0) * 0 == s * 3 - (s < 0) * 0) & (V[:, 2] >= z) & (V[:, 2] <= z + 1) & (V[:, 1] <= front + 2); C[q] = hexc('fff6e0'); E[q] = .55
    return dict(m, C=C, E=E)
def heroes(names):
    for n in names:
        for f in range(4):
            m = fig('h', n, f); m = captain(m) if n == 'NinjaBlue' else glow(m, lambda C, V: (C[:, 0] > .7) & (C[:, 1] < .4), 5.) if n == 'Shade' else m; save(f'h_{n}{f}', m)
def monsters(names):
    for n in names:
        m = fig('m', n, 0)
        if n in ('Flam', 'Spirit2', 'LanternRed', 'Cayd'): m = glow(m, lambda C, V: C.max(1) > .75, 1.2)
        save('m_' + n, m)
def bosses(names):
    big = {'Raiden': 1.1, 'Ryu': 1.1}
    for n in names:
        fr = [k for k in atlas() if k.startswith(f'b_{n}_') and k.split('_')[-1].isdigit()] + [k for k in (f'b_{n}_t0', f'b_{n}_t1') if k in atlas()]
        ms = [puff(spr(k), k=big.get(n, 1.25), inner=.95) for k in fr]; lo = min(m['V'][:, 2].min() for m in ms); h, w = spr(fr[0]).shape[:2]
        for k, m in zip(fr, ms):
            m = dict(m, V=m['V'] - np.array([w // 2, 0, lo])); hot = {'Hortlak': lambda C, V: (C[:, 0] > .9) & (C[:, 1] > .55) & (C[:, 2] < .62), 'Nekomata': lambda C, V: (C[:, 2] > .8) & (C[:, 0] < .75) | ((C[:, 0] > .9) & (C[:, 1] > .7)), 'Kyubi': lambda C, V: (C[:, 2] > .85) & (C[:, 0] < .78), 'GiantFlam': lambda C, V: C[:, 0] > .8, 'Raiden': lambda C, V: (C[:, 0] > .95) & (C[:, 1] > .75) & (C[:, 2] < .6), 'GiantSpirit': lambda C, V: C[:, 2] > .8}.get(n)
            save('b_' + k[2:].replace('_', ''), glow(m, hot, 1.4) if hot else m)
WEAPON = [('Shuriken', 'p_Shuriken_0'), ('Kunai', 'p_Kunai_0'), ('Arrow', 'p_Arrow_0'), ('BigKunai', 'p_BigKunai_0'), ('Magic', 'p_ShurikenMagic_0'), ('Ice', 'p_IceSpike_0'), ('Fireball', 'p_Fireball_0'), ('Orb', 'p_EnergyBall_0'), ('Plasma', 'p_Plasma_0'), ('Laser', 'p_Laser_0'), ('Katana', 'p_Katana_0'), ('Rail', 'p_Rail_0'), ('Drone', 'p_Drone_0'), ('Kusari', 'p_Kusari_0'), ('Dragon', 'p_Dragon_0'), ('Raijin', 'p_Raijin_0'), ('Chakram', 'p_Chakram_0'), ('Void', 'p_Void_0'), ('Ryujin', 'p_Ryujin_0'), ('Sakura', 'p_Sakura_0'), ('Scythe', 'p_Scythe_0')]
def weapons():
    hot = {'Magic': 1.2, 'Ice': .5, 'Fireball': 3., 'Orb': 1.6, 'Plasma': 1.6, 'Laser': 1.8, 'Katana': .8, 'Rail': .8, 'Dragon': 1.4, 'Void': 1.2, 'Ryujin': .35, 'Sakura': .8, 'Chakram': .2, 'Scythe': .3}
    for n, k in WEAPON:
        m = middle(puff(spr(k), k=.75, inner=.5, back=1., flat=.4), False); save('w_' + n, glow(m, lambda C, V: C.max(1) > .55, hot[n]) if n in hot else m)
    # the shuriken of the close shots: thick steel with an edge, a hole in the middle
    star()
def star(R=40, r0=13.5):   # four points of steel: each blade is bright on one side of its ridge and dark on the other
    K = Clay((-R - 1, -5, -R - 1), (R + 1, 5, R + 1)); s, e, d = K.stuff('26304a 43527a 7c90b8 b8c8e4 e8f0ff ffffff', .05), K.stuff('d8ecff f4faff ffffff', .9), K.stuff('1a2036 2a3352'); X, Y, Z = K.X, K.Y, K.Z; q = r0 * .7071; best = np.full(K.n, -99.); side = np.zeros(K.n)
    for i in range(4):
        c, n = [(1, 0), (0, 1), (-1, 0), (0, -1)][i]; u, v = X * c + Z * n, -X * n + Z * c; lim = np.where(u >= q, (R - u) * q / (R - q), u) - np.abs(v); m = lim > best; best = np.where(m, lim, best); side = np.where(m, np.sign(v), side)
    hole = np.hypot(X, Z); K.put((best >= 0) & (hole > 5) & (np.abs(Y) <= np.clip(best * .62 + .8, .8, 4.2)), s, np.where(side > 0, 1.2, -1.1)); K.paint((best < 1.5), e, .4); K.paint((hole < 9.5) & (np.abs(Y) > 1.5), d); save('w_star', K.model(soft=.35, rough=.06), .065)
def small():
    for i in range(1): save('s_coin', middle(puff(np.array(Image.open(GAME + '/assets/ui/coin.png').convert('RGBA')), k=.5, inner=.3, back=1., flat=.5), False))
    save('s_gem', glow(middle(puff(spr('gem_icon'), k=1.2, back=1.), False), lambda C, V: C[:, 2] > .6, .5))
    for n, c in (('white', 'ffffff'), ('gold', 'ffc848'), ('red', 'e2443e'), ('green', '58b858'), ('blue', '4a9ce0'), ('pink', 'f4a8c2'), ('violet', '9058c4'), ('dark', '1c1a2c'), ('stone', '8a8c9c')): save('s_' + n, dict(V=np.array([[0, 0, 0]]), C=np.array([hexc(c)]), E=np.zeros(1)), 0)
    save('s_spark', dict(V=np.array([[0, 0, 0]]), C=np.array([hexc('ffd880')]), E=np.array([9.])), 0); save('s_star', dict(V=np.array([[0, 0, 0]]), C=np.array([hexc('dce4ff')]), E=np.array([3.])), 0)
    save('s_petal', dict(V=np.array([[0, 0, 0], [1, 0, 0], [0, 0, 1]]), C=np.stack([hexc('fbcad8'), hexc('f4a8c2'), hexc('ffe4ee')]), E=np.zeros(3)), 0); save('s_leaf', dict(V=np.array([[0, 0, 0], [1, 0, 0], [2, 0, 1]]), C=np.stack([hexc('7cc450'), hexc('58a044'), hexc('b0e070')]), E=np.zeros(3)), 0)
    K = Clay((-60, -4, -60), (60, 4, 60)); m = K.stuff('dfe6ff eef2ff ffffff', 1.5); X, Z = K.X, K.Z; q = np.hypot(X, Z); K.put((q < 56) & (np.abs(K.Y) < 2), m, (N3(X, X * 0, Z, 16) - .6) * 4); save('s_moon', K.model(soft=.1, rough=.1), .01)
def letters():
    import build_feature as BF
    for s in ('SHURIKEN', 'SQUAD'):
        px, w = BF.text_px(s); px = set(px); xs = sorted({x for x, y in px}); cur, groups = [], []
        for x in range(min(xs), max(xs) + 2):
            if x in xs: cur.append(x)
            elif cur: groups.append(cur); cur = []
        for i, g in enumerate(groups):
            k = 5; K = Clay((-4, -8, -8), (len(g) * k + 3, 9, 9 * k + 4)); f, e = K.stuff('f7931a ffc531 fff3c4'), K.stuff('150a1c 24122c'); g0 = g[0]
            for x, y in px:
                if x not in g: continue
                x0, z0 = (x - g0) * k, (-1 - y) * k; K.put(K.box((x0 - 3, -4, z0 - 6), (x0 + k + 2, 8, z0 + k + 2)), e, 0, over=False)
            for x, y in px:
                if x not in g: continue
                x0, z0 = (x - g0) * k, (-1 - y) * k; K.occ[K.box((x0, -6, z0), (x0 + k - 1, 5, z0 + k - 1))] = 1; q = K.box((x0, -6, z0), (x0 + k - 1, 5, z0 + k - 1)); K.mat[q] = f; h = (K.Z[q]) / (8 * k); K.lv[q] = np.where(h > .70, 1, np.where(h > .32, 0, -1))
            m = K.model(soft=.0, rough=0); w_ = len(g) * k; save(f'x_{s}{i}', dict(m, V=m['V'] - np.array([w_ // 2, 0, 0])), .02); print('LETTER', s, i, 'left', g0 * k + w_ // 2, 'of', w * k)
def pieces(n=34):   # the lantern's paper in shards, each a model of its own around its middle; and what is left hanging
    m = lantern().model(soft=.2, rough=.12); V = m['V']; paper = (V[:, 2] >= 3) & (V[:, 2] < 38) & (np.hypot(V[:, 0], V[:, 1]) > 9); r = np.random.default_rng(4); a = r.random(n) * 6.28; S = np.stack([np.cos(a) * 15, np.sin(a) * 15, 3 + 35 * (np.arange(n) + r.random(n) * .8) / n], 1); near_ = np.argmin(((V[:, None, :] - S[None]) ** 2).sum(-1), 1); rest = {k: v[~paper] for k, v in m.items()}; top = rest['V'][:, 2] >= 30; save('lf_rest', {k: v[top] for k, v in rest.items()}); save('lf_low', {k: v[~top] for k, v in rest.items()}); out = []
    for i in range(n):
        q = paper & (near_ == i)
        if q.sum() < 4: continue
        c = V[q].mean(0).round().astype(int); save(f'lf_{len(out)}', dict(V=V[q] - c, C=m['C'][q], E=m['E'][q])); out.append((c * .1).tolist())
    json.dump(out, open('../m/lf.json', 'w')); print(len(out), 'pieces')
JOBS = {'h1': lambda: heroes(HERO[:8]), 'h2': lambda: heroes(HERO[8:]), 'm1': lambda: monsters(sum([MON[l] for l in LANDS[:5]], [])), 'm2': lambda: monsters(sum([MON[l] for l in LANDS[5:]], [])),
        'b1': lambda: bosses(['Ryu', 'Raiden', 'Daruma']), 'b2': lambda: bosses(['Kyubi', 'Heike', 'Kraken']), 'b3': lambda: bosses(['Nekomata', 'Hortlak', 'Orochi']), 'b4': lambda: bosses(['Lotus', 'GiantFrog', 'GiantBamboo', 'TenguRed', 'GiantFlam', 'DemonCyclop', 'GiantSpirit', 'GiantSlime2', 'GiantRacoon', 'GiantRacoonGold', 'TenguBlue']), 'misc': lambda: (weapons(), small(), letters(), pieces()), 'pieces': lambda: pieces(), 'star': lambda: star()}
if __name__ == '__main__': JOBS[sys.argv[1]]()
