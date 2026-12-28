# Sound lab, step 2: rate every sound in the library for each game slot (throw, hit, crit, kill, coin, boom) with
# LAION CLAP (laion/larger_clap_general: how well a sound matches a text description) plus measured features
# (length, attack, brightness, high-frequency fizz). Setup once (CPU is fine, ~1.5 GB model download):
#   python3 -m venv /tmp/alab && /tmp/alab/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchaudio
#   /tmp/alab/bin/pip install transformers librosa soundfile numpy
# Run: python3 -I tools/audio/fetch_packs.py LIB  ->  /tmp/alab/bin/python -I tools/audio/score.py LIB game OUT/scores.json
#      -> /tmp/alab/bin/python -I tools/audio/pick.py OUT/scores.json OUT/clips.npz bench-data.js report.txt
# pick.py writes the data file of the Ses Tezgahi page, where a person listens and chooses (the model only shortlists).
#   venv/bin/python -I score.py <sfxlib dir> <game dir> <out json>
import sys, os, json, base64, subprocess, glob, tempfile
import numpy as np, librosa, torch
from transformers import ClapModel, ClapProcessor

LIB, GAME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 48000
MULTI = ['37-hitspunches/hit.mp3', '8-wet-squish-slurp-impacts/im.mp3', 'medieval-sound-effects-weapon-impacts/medieval-weapons-impacts.ogg',
         'punch/montage-sfx-20130922%40135506.ogg', 'air-whoosh/whoosh2_0.wav']

def load(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

CACHE = os.path.join(os.path.dirname(OUT), 'clips.npz')
clips = []   # (id, samples)
if os.path.exists(CACHE):
    z = np.load(CACHE, allow_pickle=True); clips = list(zip(z['ids'].tolist(), list(z['xs'])))
else:
    for rel in open(os.path.join(LIB, 'list.txt')).read().split('\n'):
        if not rel: continue
        x = load(os.path.join(LIB, rel))
        if len(x) < 200: continue
        if any(rel.endswith(m.split('/')[-1]) and rel.startswith(m.split('/')[0]) for m in MULTI):
            for k, (a, b) in enumerate(librosa.effects.split(x, top_db=32, frame_length=1024, hop_length=256)):
                if b - a > SR * 0.03: clips.append((f'{rel}#{k}', x[max(0, a - 200): b + 2000]))
        else:
            clips.append((rel, x))
    # the game's current sounds, for comparison
    txt = open(os.path.join(GAME, 'assets/sfx.js')).read(); data = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
    for name, b64 in data.items():
        with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as t: t.write(base64.b64decode(b64)); p = t.name
        clips.append(('GAME:' + name, load(p)))
    xs = np.empty(len(clips), dtype=object); xs[:] = [c[1] for c in clips]
    np.savez(CACHE, ids=np.array([c[0] for c in clips], dtype=object), xs=xs)
print('clips', len(clips), flush=True)

def feats(x):
    x = x / (np.abs(x).max() + 1e-9)
    env = np.abs(x); nz = np.where(env > 0.05)[0]
    dur = (nz[-1] - nz[0]) / SR if len(nz) else 0
    att = (np.argmax(env) - (nz[0] if len(nz) else 0)) / SR
    S = np.abs(np.fft.rfft(x[: SR] * np.hanning(min(len(x), SR)) if len(x) >= SR else np.pad(x, (0, SR - len(x))) * np.hanning(SR)))
    f = np.fft.rfftfreq(SR, 1 / SR); E = S ** 2 + 1e-12
    cen = float((f * E).sum() / E.sum()); hf = float(E[f > 6000].sum() / E.sum()); lf = float(E[f < 300].sum() / E.sum())
    return {'dur': round(float(dur), 3), 'att': round(float(att), 4), 'cen': round(cen), 'hf': round(hf, 3), 'lf': round(lf, 3)}

emb = lambda o: o if torch.is_tensor(o) else o.pooler_output   # transformers 5 returns an output object
m = ClapModel.from_pretrained('laion/larger_clap_general').eval(); proc = ClapProcessor.from_pretrained('laion/larger_clap_general')
PROMPTS = {
    'hit':   ['a short punchy impact sound of a weapon hitting a monster in a video game', 'a satisfying meaty hit sound effect', 'a crisp soft thwack'],
    'crit':  ['a heavy sharp slash impact in an action game', 'a powerful critical hit sound effect with a crunch'],
    'throw': ['a quick whoosh of a ninja star thrown through the air', 'a short swish of a blade cutting the air'],
    'kill':  ['a satisfying pop when an enemy is defeated in a mobile game', 'a cute squishy pop sound effect', 'a short poof as a monster disappears'],
    'coin':  ['a bright short coin pickup chime in a mobile game', 'a sparkly gem collect sound'],
    'boom':  ['a small punchy explosion in a game', 'a short fiery blast'],
}
NEG = ['harsh noisy static', 'an annoying high pitched beep', 'a loud long explosion', 'a person speaking', 'music', 'a long reverberant noise', 'glass shattering']
with torch.no_grad():
    ti = proc(text=sum(PROMPTS.values(), []) + NEG, return_tensors='pt', padding=True)
    T = emb(m.get_text_features(**ti)); T = T / T.norm(dim=-1, keepdim=True)
names = sum([[k] * len(v) for k, v in PROMPTS.items()], []) + ['neg'] * len(NEG)
res = []
B = 16
for i in range(0, len(clips), B):
    batch = clips[i:i + B]
    aud = [c[1][: SR * 4] for c in batch]
    with torch.no_grad():
        ai = proc(audio=aud, sampling_rate=SR, return_tensors='pt', padding=True)
        A = emb(m.get_audio_features(**ai)); A = A / A.norm(dim=-1, keepdim=True)
        sim = (A @ T.T).numpy()
    for (cid, x), s in zip(batch, sim):
        neg = float(np.max([s[j] for j, n in enumerate(names) if n == 'neg']))
        role = {k: round(float(np.mean([s[j] for j, n in enumerate(names) if n == k])), 4) for k in PROMPTS}
        res.append({'id': cid, 'neg': round(neg, 4), 'role': role, **feats(x)})
    print(i + len(batch), flush=True)
json.dump(res, open(OUT, 'w'))
print('done', len(res))
