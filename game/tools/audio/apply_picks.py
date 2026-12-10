# Sound lab, last step: put the sounds chosen on the Ses Tezgahi page into assets/sfx.js, prepared exactly as the
# page played them (trimmed, 30 ms fade-out, matched to one loudness), so the game sounds like what was approved.
# The levels and pitch spread the page used live in SFXMAP in game.js.
#   /tmp/alab/bin/python -I tools/audio/apply_picks.py <library dir from fetch_packs.py>
import os, sys, json, base64, subprocess, tempfile
import numpy as np, librosa
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
LIB = sys.argv[1]
SR = 48000
TARGET_RMS = 0.12   # same as tools/audio/pick.py
P16 = 'sfx-the-ultimate-2017-16-bit-mini-pack/SFX-%20The%20Ultimate%202017%2016%20bit%20Mini%20pack_x/SFX- The Ultimate 2017 16 bit Mini pack'
# picks from 1 Dec 2026: name -> (file, segment of a multi-sound file or None, longest length kept (s), semitones)
NEW = {
    'throw':       ('swishes-sound-pack/swishes_x/swishes/swish-5.wav', None, 0.45, 0),
    'throw2':      ('swishes-sound-pack/swishes_x/swishes/swish-5.wav', None, 0.45, 3),    # kunai / arrows: lighter
    'throw_fire':  ('swishes-sound-pack/swishes_x/swishes/swish-5.wav', None, 0.45, -3),   # fireball: heavier
    'throw_magic': ('swishes-sound-pack/swishes_x/swishes/swish-5.wav', None, 0.45, 2),
    'kill':        ('8-wet-squish-slurp-impacts/im.mp3', 18, 0.5, 0),
    'boom':        (P16 + '/Explosion2/Ogg/Explosion2__003.ogg', None, 1.5, 0),
}
LEVEL_ONLY = ['hit', 'hit2', 'hit3', 'hit_ice', 'hit_fire']   # kept, matched to the approved hit's loudness

def load(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def clean(x, dmax):   # tools/audio/pick.py clean()
    a = np.abs(x); idx = np.where(a > a.max() * 0.02)[0]
    x = x[max(0, idx[0] - 48): idx[-1] + 1].copy()
    x = x[: int(dmax * 1.6 * SR)]
    n = min(len(x), int(0.03 * SR)); x[-n:] *= np.linspace(1, 0, n)
    act = x[np.abs(x) > np.abs(x).max() * 0.05]
    r = np.sqrt(np.mean(act ** 2)) if len(act) else 1e-3
    x = x * (TARGET_RMS / max(r, 1e-4)); pk = np.abs(x).max()
    if pk > 0.95: x *= 0.95 / pk
    return x

def mp3(x, semi=0):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as t: t.write(x.astype(np.float32).tobytes()); fp = t.name
    sr = int(round(SR * 2 ** (semi / 12)))   # pitch by resampling (shorter and higher, like a faster playback)
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', fp, '-ar', '44100', '-b:a', '64k', '-f', 'mp3', '-'], capture_output=True, check=True).stdout

path = os.path.join(G, 'assets/sfx.js')
txt = open(path).read(); data = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
for name, (rel, seg, dmax, semi) in NEW.items():
    x = load(os.path.join(LIB, rel))
    if seg is not None:
        a, b = librosa.effects.split(x, top_db=32, frame_length=1024, hop_length=256)[seg]
        x = x[max(0, a - 200): b + 2000]
    data[name] = base64.b64encode(mp3(clean(x, dmax), semi)).decode()
    print(f'{name:12s} <- {rel.split("/")[-1]}{"#" + str(seg) if seg is not None else ""} {semi:+d} st')
for name in LEVEL_ONLY:
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as t: t.write(base64.b64decode(data[name])); p = t.name
    data[name] = base64.b64encode(mp3(clean(load(p), 0.3))).decode()
    print(f'{name:12s} loudness matched')
open(path, 'w').write('window.SFXDATA=' + json.dumps(data, separators=(',', ':')) + ';\n')
print('assets/sfx.js updated')
