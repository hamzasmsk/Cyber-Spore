# Pick the finalists per sound slot from scores.json and write the bench data file (base64 mp3, loudness-matched).
#   venv/bin/python -I pick.py <scores.json> <clips.npz> <out bench-data.js> <report.txt>
import sys, json, base64, subprocess, tempfile, collections
import numpy as np

SC, CL, OUT, REP = sys.argv[1:5]
SR = 48000
res = json.load(open(SC))
z = np.load(CL, allow_pickle=True); X = dict(zip(z['ids'].tolist(), list(z['xs'])))

# slot: label, description, CLAP role, duration window (s), how many, game sound for "current", level, pitch jitter
SLOTS = [
    ('throw', 'Atış', 'kaptanın her fırlatışı', 'throw', (0.04, 0.45), 6, 'GAME:throw', 0.05, 0.05),
    ('hit', 'Vuruş', 'mermi düşmana değince', 'hit', (0.03, 0.30), 7, 'GAME:hit', 0.091, 0.07),
    ('crit', 'Kritik vuruş', 'kritik isabet, daha güçlü', 'crit', (0.05, 0.45), 6, 'GAME:hit', 0.128, 0.05),
    ('kill', 'Öldürme', 'düşman yok olunca', 'kill', (0.05, 0.50), 7, 'GAME:kill', 0.117, 0.04),
    ('boom', 'Patlama', 'ateş topu ve bombacı patlaması', 'boom', (0.12, 1.5), 6, 'GAME:boom', 0.24, 0.08),
]
import re
# what each slot may be made of (file and folder names): CLAP alone happily called a footstep a throw
KW = {'throw': r'swish|swing|whoosh|woosh|throw|knife|blade|air',
      'hit': r'hit|punch|impact|slam|thud|knock|chop|stab|slice|flesh',
      'crit': r'hit|punch|impact|slam|metal|chop|stab|slice|crunch',
      'kill': r'pop|bubble|squish|splat|poof|crunch|break|squash|slime',
      'boom': r'explo|boom|blast|bomb'}
TARGET_RMS = 0.12   # every candidate is matched to the same loudness, so the choice is about character, not volume

def clean(x, dmax):
    a = np.abs(x); idx = np.where(a > a.max() * 0.02)[0]
    x = x[max(0, idx[0] - 48): idx[-1] + 1].copy()
    x = x[: int(dmax * 1.6 * SR)]
    n = min(len(x), int(0.03 * SR)); x[-n:] *= np.linspace(1, 0, n)
    act = x[np.abs(x) > np.abs(x).max() * 0.05]
    r = np.sqrt(np.mean(act ** 2)) if len(act) else 1e-3
    x = x * (TARGET_RMS / max(r, 1e-4)); pk = np.abs(x).max()
    if pk > 0.95: x *= 0.95 / pk
    return x

def mp3(x):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as t: t.write(x.astype(np.float32).tobytes()); fp = t.name
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', fp, '-ar', '44100', '-b:a', '64k', '-f', 'mp3', '-'], capture_output=True, check=True).stdout

roles, rep = [], []
for key, label, desc, role, (d0, d1), n, cur, gain, jit in SLOTS:
    cands = [r for r in res if not r['id'].startswith('GAME:') and re.search(KW[key], r['id'], re.I) and d0 <= r['dur'] <= d1 and r['att'] < (0.05 if role in ('hit', 'crit', 'kill') else 0.12)]
    for r in cands:
        r['_s'] = r['role'][role] - 0.6 * r['neg'] - (0.08 if r['hf'] > 0.25 else 0)   # bright fizz is what grates at many per second
    cands.sort(key=lambda r: -r['_s'])
    per = collections.Counter(); chosen = []; stems = set()
    for r in cands:
        pack = r['id'].split('/')[0]; base, _, frag = r['id'].split('/')[-1].partition('#'); stem = base.rsplit('.', 1)[0].lower() + frag
        if stem in stems or per[pack] >= (4 if key == 'boom' else 2): continue   # the 16-bit pack ships every sound as both .wav and .ogg
        per[pack] += 1; stems.add(stem); chosen.append(r)
        if len(chosen) >= n: break
    curr = next(r for r in res if r['id'] == cur)
    items = [{'id': f'{key}_cur', 'name': 'Şu anki', 'from': 'oyundaki ses', 'current': True, 'src': 'data:audio/mpeg;base64,' + base64.b64encode(mp3(clean(X[cur], d1))).decode()}]
    rep.append(f'== {label}  (current {cur}: score {curr["role"][role] - 0.6 * curr["neg"]:.3f})')
    for i, r in enumerate(chosen):
        nm = r['id'].split('/')[-1].split('#')[0].rsplit('.', 1)[0][:28]
        items.append({'id': f'{key}_{i}', 'name': f'{label[0]}{i + 1}', 'from': f'{r["id"].split("/")[0]} · {nm}', 'file': r['id'],
                      'src': 'data:audio/mpeg;base64,' + base64.b64encode(mp3(clean(X[r['id']], d1))).decode()})
        rep.append(f'{label[0]}{i + 1} {r["_s"]:.3f} dur {r["dur"]} cen {r["cen"]} hf {r["hf"]}  {r["id"]}')
    roles.append({'key': key, 'label': label, 'desc': desc, 'gain': gain, 'jitter': jit, 'items': items})
open(OUT, 'w').write('window.BENCH=' + json.dumps({'music': 'music.mp3', 'roles': roles}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(REP, 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
