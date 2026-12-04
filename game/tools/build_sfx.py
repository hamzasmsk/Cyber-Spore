# Replaces the combat sounds (throws, hits, kills, blasts) in assets/sfx.js with sounds from Juhani Junkala's "The Essential Retro Video Game Sound
# Effects Collection [512 sounds]" (CC0, https://opengameart.org/content/512-sound-effects-8-bit-style) - the same
# composer as the music, so effects and tracks share one chiptune palette.
#   python3 tools/build_sfx.py <folder of the unzipped collection>
# Each sound is trimmed, given a short fade-out, gently low-passed (6.5 kHz: 8-bit square waves are bright), matched
# to the loudness (RMS) of the sound it replaces so the mix levels in game.js stay valid, and stored as mono mp3.
import os, sys, json, base64, subprocess, tempfile
import numpy as np
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = sys.argv[1]
PICK = {   # game sound name: file in the collection (softest, shortest of each kind, measured by spectrum and length)
    'throw': 'Weapons/Single Shot Sounds/sfx_weapon_singleshot15.wav',
    'throw2': 'Weapons/Single Shot Sounds/sfx_weapon_singleshot11.wav',
    'throw_fire': 'Weapons/Single Shot Sounds/sfx_weapon_singleshot21.wav',
    'throw_magic': 'Weapons/Single Shot Sounds/sfx_weapon_singleshot15.wav',
    'hit': 'General Sounds/Simple Damage Sounds/sfx_damage_hit4.wav',
    'hit2': 'General Sounds/Simple Damage Sounds/sfx_damage_hit2.wav',
    'hit3': 'General Sounds/Simple Damage Sounds/sfx_damage_hit6.wav',
    'hit_ice': 'General Sounds/Simple Damage Sounds/sfx_damage_hit8.wav',
    'hit_fire': 'Explosions/Shortest/sfx_exp_shortest_soft7.wav',
    'kill': 'Movement/Jumping and Landing/sfx_movement_jump17_landing.wav',   # a soft thud: the explosion's noise burst grated at a few kills a second
    'boom': 'Explosions/Shortest/sfx_exp_shortest_soft9.wav',
}
def pcm(data_or_path, is_b64=False):
    with tempfile.NamedTemporaryFile(suffix='.mp3' if is_b64 else '', delete=False) as t:
        if is_b64: t.write(base64.b64decode(data_or_path)); p = t.name
        else: p = data_or_path
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
rms = lambda x: float(np.sqrt(np.mean(x ** 2)) + 1e-9)
path = os.path.join(G, 'assets/sfx.js')
txt = open(path).read(); data = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
for name, rel in PICK.items():
    x = pcm(os.path.join(SRC, rel))
    a = np.abs(x); idx = np.where(a > a.max() * 0.02)[0]; x = x[max(0, idx[0] - 40): idx[-1] + 1].copy()
    n = min(len(x), int(0.03 * 44100)); x[-n:] *= np.linspace(1, 0, n)          # short fade-out, no click
    ref = rms(pcm(data[name], True)) if name in data else 0.12
    x = x * (ref / rms(x)); pk = np.abs(x).max()
    if pk > 0.95: x *= 0.95 / pk                                                    # never above full scale
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as t: t.write(x.astype(np.float32).tobytes()); fp = t.name
    mp3 = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', fp, '-af', 'lowpass=f=6500', '-b:a', '64k', '-f', 'mp3', '-'], capture_output=True, check=True).stdout
    data[name] = base64.b64encode(mp3).decode()
    print(f'{name:12s} <- {rel.split("/")[-1]}  ({len(x) / 44100:.2f}s)')
open(path, 'w').write('window.SFXDATA=' + json.dumps(data, separators=(',', ':')) + ';\n')
print('assets/sfx.js updated')
