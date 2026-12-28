# The sound of the film: the lantern's song on a guitar, three times (alone at night, on the way through the lands, in full in the morning), with a bass, one drum and soft strings under it.
#   py score.py out.wav
# Every instrument is a recording (band.py). A thing in the picture is heard only where it matters: the lantern breaking, the flint that lights it again, the star that lands on the name. Where time stands still, the music stops as well.
import re, subprocess, sys, wave
import edit
from band import *
END = edit.END / 60; LEN = int((END + 3) * SR); PI = ROOT + 'Packs/Instruments/'
at = lambda s, t=0.: edit.S[s] / 60 + t
def zones(folder, name, notes): return [(m, f'{PI}{folder}/{name} ({i}).wav') for i, m in enumerate(notes, 1)]
jazz = lambda n, a: [f'{n} HQ Jazz #{i}' for i in range(a, 9 if n == 'Tom 4' else 7)]
GT = Voice(zones('Guitar/Classical Acoustic', 'Classical Acoustic', range(40, 85, 4)))
BA = Voice(zones('Bass/Acoustic', 'Acoustic Bass', range(28, 65, 4)))
WW = Voice(zones('Orchestral/Woodwind Section', 'Woodwind section', range(36, 97, 6)), True)
SS = Voice([(m, f'{PI}Orchestral/Strings Section/OSTR {n}.wav') for m, n in zip(range(36, 97, 6), 'C1 F1 C2 F2 C3 F3 C4 F4 C5 F5 C6'.split())], True)
SKIN, BODY, RIM = Drum(jazz('Tom 4', 2), .82), Drum(['SFX Big Tom'], .92), Drum(jazz('Snare Side', 2))
gtr, bas, orc, win, drm, fxs = (Bus(LEN) for _ in range(6))

def notes(text):   # 'D5 - A4 .' : '-' holds the note before it, '.' is a rest; gives (place, length, note)
    tk = text.split(); i = 0
    while i < len(tk):
        k = 1
        while tk[i] not in '.-' and i + k < len(tk) and tk[i + k] == '-': k += 1
        yield i, k, tk[i]; i += k
def pluck(t0, text, step, v=1., ring=.3, rel=.25):
    for i, k, n in notes(text):
        if n not in '.-': gtr.put(GT.note(midi(n), k * step + ring, v * R.uniform(.93, 1.05), rel=rel), t0 + i * step + R.normal(0, .003), 1., 0, .35)
def blow(t0, text, step, v):   # the woodwinds: one breath from note to note
    tied = False
    for i, k, n in notes(text):
        if n in '.-': tied = False; continue
        d = k * step; win.put(WW.note(midi(n), d + .03, v * R.uniform(.95, 1.04), rel=.14, skip=.10 if tied else 0, att=.05 if tied else .03, vib=.09 if d > .5 else 0), t0 + i * step - (.014 if tied else 0), 1., .05, .4); tied = True
def strum(t, c, v=.9, d=1.2, gap=.016, rel=.4):
    for i, n in enumerate(c.split()): gtr.put(GT.note(midi(n), d, v * R.uniform(.92, 1.05), rel=rel), t + i * gap, 1., 0, .35)
def low(t, n, d, v=.95): bas.put(BA.note(midi(n), d, v, rel=.15), t, 1., 0, .08)
def drum(t, v=1.): drm.put(SKIN.hit(v), t, .425, 0, .38); drm.put(BODY.hit(v), t + .002, .272, 0, .38)
def rim(t, v=.6): drm.put(RIM.hit(v), t, .204, .06, .4)
def strings(t, c, d, v0=.3, v1=None, att=.35, rel=.5):   # a held chord that swells or fades from v0 to v1
    c = c.split(); n = int((d + rel) * SR); v1 = v0 if v1 is None else v1; e = np.interp(np.arange(n) / SR, [0, d, d + rel], [v0, v1, v1]) * 1.5
    for m, p in zip(c, np.linspace(-.45, .45, len(c)) if len(c) > 1 else [0.]): y = SS.note(midi(m), d, 1., rel=rel, att=att); orc.put(y * e[:len(y), None], t, 1., p, .42)
def thing(name, t, v, r=1., pan=0., wet=.4):   # something in the picture
    x = trim(load(find(name)), .01); x = x[onset(x, .06):]; x = rd(x, np.arange(int(len(x) / r) - 4) * r) if r != 1 else x; x = x / np.abs(x).max(); x[:20] *= np.linspace(0, 1, 20)[:, None]; fxs.put(x, t, .5 * v, pan, wet)
def bar(t, root, c, v=1., d=1.6): drum(t, .62 * v); rim(t + .8, .55 * v); low(t, root, min(1.4, d - .1), .95 * v); strings(t, c, d - .05, .28 * v, None, .10, .22)

# A  night: the song, one guitar; the lantern flickers four times
t = at('A'); pluck(t, 'D5 - A4 D5 E5 F#5 - E5 D5 - F#5 - G5 A5 - -', .2); pluck(t, 'D3 - - - - - - - B2 - - - - - - -', .2, .6)
strings(t + .8, 'D3 A3', 2.3, .10, .20, 1.); strings(t + 3.2, 'Bb2 F3', 1.5, .20, .36, .3, .15); pluck(t + 3.2, 'D4 D4 Eb4 E4', .4, .65)
# B  it bursts; ten lights leave, a note each; two red eyes
t = at('B'); drum(t, 1.); thing('MA CarboardBox Kick 02', t, 1., .9); thing('MA Wood Drop 01', t + .01, .8, .9, .05)
for i, n in enumerate('D6 C6 A5 G5 F5 D5 C5 A4 G4 F4'.split()): gtr.put(GT.note(midi(n), 1.4, .62 - .2 * i / 10, rel=.6), t + .34 + i * .075, 1., (-1) ** i * (.1 + .5 * i / 10), .5)
strings(t + 1.2, 'D2 D3', 1.7, .10, .30, .6, .3); pluck(t + 2.0, 'D3 Eb3', .4, .85)
# C  over ten lands: every light that comes down is a note; the dragon takes one
t = at('C')
for k, (n, c, d) in enumerate((('D2', 'A3 F4', 1.6), ('Bb1', 'Bb3 F4', 1.6), ('F2', 'A3 F4', 1.6), ('C2', 'G3 E4', 1.3))): low(t + k * 1.6, n, 1.45); strings(t + k * 1.6, c, d - .05, .22 + .03 * k, None, .22, .25); drum(t + k * 1.6, .5)
for k, n in enumerate('D4 F4 G4 A4 C5 D5 F5 G5 A5 D6'.split()): gtr.put(GT.note(midi(n), 1.1, 1.05, rel=.4), t + .4 + .6 * k, 1., (-.2, .2)[k % 2], .4)
strings(t + 6.1, 'D3 D4', .95, .16, .56, .3, .3); drum(t + 6.52, .9)
# D  morning: one after the other they land; the star turns on a finger; off they run
t = at('D')
for d, c in ((.4, 'D3 A3 D4 F4'), (.8, 'F3 C4 F4 A4'), (1.2, 'G3 D4 G4 B4')): drum(t + d, .8); strum(t + d, c, .85, .34, .010, .14)
strings(t + 1.6, 'A2 A3', 1.45, .14, .40, .4, .12); drum(t + 2.4, .35); drum(t + 2.8, .5)
# E  the horde; the throw; time stands still; they burst
t = at('E'); drum(t, .9); rim(t + .8); low(t, 'D2', .7); low(t + .8, 'D2', .6); strings(t, 'D3 A3', 1.45, .30, .34, .06, .10); pluck(t, 'D4 - F4 G4 A4 - G4 F4', .2, .9, .10, .12)
strings(t + 1.75, 'A5', 1.3, .10, .24, .4, .10)
drum(t + 3.2, .95); rim(t + 4.0); low(t + 3.2, 'Bb1', .75); low(t + 4.0, 'C2', .7); strings(t + 3.2, 'Bb2 F3 D4', .75, .32, None, .06, .1); strings(t + 4.0, 'C3 G3 E4', .75, .32, None, .06, .1); pluck(t + 3.2, 'F4 G4 A4 C5', .4, .9, .1)
# F  the real game: the song in the minor
t = at('E', 4.8); pluck(t, 'D5 - A4 D5 E5 F5 - E5 D5 - F5 - G5 A5 - - G5 - E5 G5 A5 C6 - .', .2, 1.05); bar(t, 'D2', 'D3 A3 F4', 1.05); bar(t + 1.6, 'Bb1', 'Bb2 F3 D4', 1.05); bar(t + 3.2, 'C2', 'C3 G3 E4', 1.05, 1.4)
# G  the four who guard the lights: four chords, each a step higher
for s, n, c in (('G0', 'D2', 'D3 A3 D4 F4'), ('G1', 'Eb2', 'Eb3 Bb3 Eb4 F#4'), ('G2', 'E2', 'E3 B3 E4 G4'), ('G3', 'F2', 'F3 C4 F4 Ab4')): t = at(s) + .02; drum(t, .95); low(t, n, .55, 1.); strings(t, c, .46, .50, .34, .02, .2); strum(t, c, .7, .35, .006, .2)
# H  the last stairs: one note grows; the dragon breaks through
t = at('H'); strings(t, 'D3', 1.42, .12, .55, .5, .10); drum(t + 1.6, 1.); strings(t + 1.6, 'D3 D4 A4', 1.5, .8, .8 * .62, .04, .15); strum(t + 1.6, 'D3 A3 D4', .8, 1.2, .010, .4); low(t + 1.6, 'D2', 1.4, 1.); drum(t + 2.4, .45); drum(t + 2.8, .55)
# K  up its back; the leap; silence; the blow
t = at('K')
for i in range(4): drum(t + i * .4, .65 + .07 * i)
pluck(t, 'D4 F4 G4 A4 C5 D5 F5', .2, .95, .06, .12); low(t, 'D2', .7); low(t + .8, 'D2', .6); strings(t, 'D3 A3', 1.3, .26, .44, .06, .25); strings(t + 1.75, 'D5 A5', .92, .10, .30, .3, .08)
t += 2.8; drum(t, 1.25); low(t, 'D2', .5, 1.); strings(t, 'D3 A3', .5, .50, .30, .02, .3); strum(t, 'D3 A3 D4', .95, .5, .006, .3)
# the last blow in the real game
t = 2256 / 60; pluck(t, 'D5 F5 A5', .2); drum(t, .6); low(t, 'D2', .7); strings(t, 'D3 A3 F4', .72, .26, None, .08, .1); drum(t + .8, 1.); strum(t + .8, 'G3 D4 G4 B4 D5', .9, 1.1); low(t + .8, 'G1', 1.1, 1.); strings(t + .8, 'G2 D3 B3', .9, .34, .20, .03, .5)
# I  ten lights come home, a note each; the lantern burns; the song in full, guitar and woodwinds; the star lands on the name
t = at('I')
for i, n in enumerate('D4 F#4 G4 A4 B4 D5 F#5 G5 A5 D6'.split()): gtr.put(GT.note(midi(n), 1.0, .55 + .04 * i, rel=.4), t + .30 + i * .13, 1., (-1) ** i * (.4 - .03 * i), .45)
g = t + 1.6; SONG = 'D5 - A4 D5 E5 F#5 - E5 D5 - F#5 - G5 A5 - - B5 - A5 F#5 - E5 F#5 - D5 - - - - - - -'; thing('MA Lighter Flick 01', g - .13, .7, .8); pluck(g, SONG, .2, 1.1); blow(g, SONG, .2, 1.1 * .62)
for i, (n, c) in enumerate((('D2', 'D3 A3 F#4'), ('B1', 'B2 F#3 D4'), ('G1', 'G2 D3 B3'))): bar(g + i * 1.6, n, c, 1.08)
s = g + 4.8; drum(s, .8); low(s, 'D2', 1.7); strings(s, 'D3 A3 F#4', 1.7, .30, .16, .10, .3); strum(s, 'D3 A3 D4 F#4', .8, 1.7, .022, .4); thing('MA MetalPoker Strike', t + 5.60, .6, .7, .3, .5)

# ---------------------------------------------------------------- the silences, the room, the loudness
sec = np.arange(LEN) / SR; still = np.ones(LEN)
for a, b, soft in ((at('E', 1.60), at('E', 1.74), .10), (at('K', 1.50), at('K', 1.74), .20)): still *= 1 - np.clip((sec - a) / soft, 0, 1) * np.clip((b - sec) / .004, 0, 1)
for b in (gtr, bas, orc, win, drm): b.dry *= still[:, None]; b.wet *= still[:, None]
MIX = ((gtr, 1.25), (bas, 1.05), (orc, 1.), (win, 1.), (drm, 1.), (fxs, 1.)); x = sum(b.dry * v for b, v in MIX) + room(sum(b.wet * v for b, v in MIX), 'IMP library_sideways_front', 200, 7500) * .9
EQ = [(10, -40), (26, -14), (42, -3.5), (70, -.6), (180, -1.), (320, -1.6), (900, 0), (2600, 1.6), (6000, 3.), (12000, 3.5), (18000, 1.)]; q = np.fft.rfftfreq(LEN, 1 / SR); x = np.fft.irfft(np.fft.rfft(x, axis=0) * 10 ** (np.interp(np.log10(np.maximum(q, 10)), np.log10([a for a, _ in EQ]), [b for _, b in EQ]) / 20)[:, None], LEN, axis=0)
def comp(x, th, ratio, rel=.14):   # evens the loud and the quiet out a little
    p = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(1323) / 1323, 'same') + 1e-12); g = np.where(p > th, (p / th) ** (1 / ratio - 1), 1); a = math.exp(-1 / (rel * SR / 64)); G = g[::64].copy()
    for i in range(1, len(G)): G[i] = min(G[i], a * G[i - 1] + (1 - a) * G[i]) if G[i] < G[i - 1] else a * G[i - 1] + (1 - a) * G[i]
    return x * np.interp(np.arange(len(x)), np.arange(len(G)) * 64, G)[:, None]
def limit(x, top=.80):   # nothing goes over the edge
    k = 32; p = np.abs(x).max(1); n = len(p) // k * k; b = p[:n].reshape(-1, k).max(1); b = np.concatenate([b, [b[-1]] * (1 + (len(p) > n))]); c = np.lib.stride_tricks.sliding_window_view(np.pad(b, (8, 8), 'edge'), 17).max(1); g = np.minimum(1, top / np.maximum(c, 1e-9)); G = g.copy()
    for i in range(1, len(G)): G[i] = min(g[i], G[i - 1] + .004)
    G = np.minimum(np.convolve(np.pad(G, (4, 4), 'edge'), np.ones(9) / 9, 'valid'), g * 1.02); return np.clip(x * np.interp(np.arange(len(x)), np.arange(len(G)) * k + k / 2, G)[:, None], -.95, .95)
def loud(x):   # loudness, range, peak
    e = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True).stderr.decode(); return [float(re.findall(k, e)[-1]) for k in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+(-?[\d.]+)', r'Peak:\s+(-?[\d.]+)')]
x = x[:int(END * SR)]; f = int(.30 * SR); x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 1.2; x = comp(x / np.percentile(np.abs(x), 99.9) * .7, .32, 1.5)
for _ in range(3): x = limit(x * 10 ** ((-14.5 - loud(x)[0]) / 20))
print('loudness, range, peak:', loud(x))
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
