# The songs of the later regions, written and played here: plucked strings, bamboo flute, marimba, drums, a soft string
# section and a room. A song is a few bars per section, written as notes on a grid; tails that ring past the end are
# folded onto the start, so it loops without a seam.
#   py tools/music.py [blossom coast town swamp sky]      needs ffmpeg; writes assets/music/<region>.mp3 and prints the
#   row for MUSIC in game.js (bpm, off, root)
import math, os, re, subprocess, sys
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'music'); RNG = np.random.default_rng(7)
LOUD, EQ = -16.3, [0, 5, 7, 2, -4, -2.5, 1.5, 9, 12, 6]   # the loudness and the balance (dB from low to high) of the pack's five songs
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(s): k = N[s[0]]; i = 1; k += {'#': 1, 'b': -1}.get(s[1], 0); i += s[1] in '#b'; return k + 12 * (int(s[i:]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
def noise(n): return RNG.standard_normal(n)
def band(x, lo, hi): f = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (lo / np.maximum(q, 1)) ** 4) * 1 / (1 + (q / hi) ** 4); return np.fft.irfft(f, len(x))


# ---------------------------------------------------------------- instruments: (midi note, seconds held, loudness) -> sound
def pluck(m, d, v, bright=1.0, ring=1.0, pos=.18, n=16):   # a struck string: every overtone fades at its own pace
    f = hz(m); L = min(3.2, .5 + 2.2 * ring * (220 / f) ** .4); t = T(L); y = np.zeros(len(t)); K = min(n, int(11000 / f))
    for k in range(1, K + 1): a = math.sin(math.pi * k * pos) / k ** (1.35 / bright); fk = f * k * math.sqrt(1 + .00022 * k * k); y += a * np.sin(2 * math.pi * fk * t * (1 + .0012 * np.exp(-t * 30) * 4)) * np.exp(-t * (1.5 + .85 * k ** 1.25) / ring)
    p = band(noise(int(.02 * SR)), 900, 6000) * np.linspace(1, 0, int(.02 * SR)) ** 2; y[:len(p)] += p * .22 * bright; return y * v * .55
def koto(m, d, v): return pluck(m, d, v, 1.05, 1.0, .16)
def shami(m, d, v):   # shamisen: short, dry, a slap of the plectrum on the skin
    y = pluck(m, d, v, 1.45, .42, .09, 22); t = T(.09); s = np.sin(2 * math.pi * 210 * t) * np.exp(-t * 60) * .5 + band(noise(len(t)), 700, 3500) * np.exp(-t * 90) * .35; y[:len(s)] += s * v * .5; return y * 1.15
def flute(m, d, v):
    f = hz(m); L = d + .16; t = T(L); vib = .0055 * np.clip((t - .22) * 3, 0, 1) * np.sin(2 * math.pi * 5.1 * t); sc = -.028 * np.exp(-t * 26); ph = 2 * math.pi * np.cumsum(f * (1 + vib + sc)) / SR
    e = np.minimum(1, t / .055) * np.where(t > d, np.exp(-(t - d) * 26), 1) * (1 - .12 * np.exp(-t * 9)); y = np.sin(ph) + .34 * np.sin(2 * ph + .4) + .13 * np.sin(3 * ph) + .05 * np.sin(4 * ph); br = band(noise(len(t)), f * .9, f * 3.2) * (.11 + .5 * np.exp(-t * 34)); return (y + br) * e * v * .34
def marimba(m, d, v): f = hz(m); t = T(.9); return (np.sin(2 * math.pi * f * t) * np.exp(-t * 5.4) + .3 * np.sin(2 * math.pi * f * 3.93 * t) * np.exp(-t * 17) + .1 * np.sin(2 * math.pi * f * 9.2 * t) * np.exp(-t * 48)) * v * .62
def kalimba(m, d, v): f = hz(m); t = T(1.6); return (np.sin(2 * math.pi * f * t) * np.exp(-t * 3) + .22 * np.sin(2 * math.pi * f * 5.42 * t) * np.exp(-t * 14) + .09 * np.sin(2 * math.pi * f * 2 * t) * np.exp(-t * 5)) * v * .55
def bell(m, d, v): f = hz(m); t = T(3); return sum(a * np.sin(2 * math.pi * f * r * t) * np.exp(-t * k) for a, r, k in ((1, 1, 1.3), (.5, 2.01, 2.1), (.35, 2.76, 2.6), (.2, 5.4, 5), (.12, 8.1, 9))) * v * .3
def bass(m, d, v): f = hz(m); t = T(d + .12); e = np.minimum(1, t / .006) * np.exp(-t * 1.7) * np.where(t > d, np.exp(-(t - d) * 40), 1); return np.tanh((np.sin(2 * math.pi * f * t) + .42 * np.sin(4 * math.pi * f * t) * np.exp(-t * 5) + .16 * np.sin(6 * math.pi * f * t) * np.exp(-t * 9)) * 1.3) * e * v * .55
def strings(m, d, v):
    f = hz(m); L = d + .5; t = T(L); y = np.zeros(len(t)); K = min(14, int(7000 / f))
    for c in (-.0042, .0005, .0047):
        w = 2 * math.pi * f * (1 + c) * t + .012 * np.sin(2 * math.pi * 4.6 * t + c * 900) * 6
        for k in range(1, K + 1): y += np.sin(k * w + k * c * 400) / k ** 1.75
    return y * np.minimum(1, t / .28) * np.where(t > d, np.exp(-(t - d) * 7), 1) * v * .15
def taiko(m, d, v): t = T(.9); f = 52 + 62 * np.exp(-t * 26); y = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 5.2); n = band(noise(len(t)), 60, 900) * np.exp(-t * 46); return np.tanh((y + n * .7) * 1.5) * v * .75
def tom(m, d, v): t = T(.4); f = 150 + 90 * np.exp(-t * 34); return (np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 13) + band(noise(len(t)), 200, 2200) * np.exp(-t * 60) * .5) * v * .5
def rim(m, d, v): t = T(.09); return (np.sin(2 * math.pi * 1650 * t) + .6 * np.sin(2 * math.pi * 1080 * t)) * np.exp(-t * 85) * v * .34
def hat(m, d, v): t = T(.07); return band(noise(len(t)), 7000, 15000) * np.exp(-t * 70) * v * .4
def shaker(m, d, v): t = T(.11); return band(noise(len(t)), 5200, 11000) * np.minimum(1, t / .03) * np.exp(-t * 34) * v * .42
def clap(m, d, v): t = T(.2); e = sum(np.where(t > o, np.exp(-(t - o) * k), 0) for o, k in ((0, 190), (.011, 190), (.023, 34))); return band(noise(len(t)), 900, 3400) * e * v * .42
def drip(m, d, v): t = T(.16); f = hz(m) * (1 + 1.1 * np.minimum(1, t / .09) ** 2); return np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * np.minimum(1, t / .004) * v * .3
def frog(m, d, v): t = T(.24); f = hz(m) * (1 + .1 * np.sin(math.pi * t / .24)); return np.tanh(np.sin(2 * math.pi * np.cumsum(f) / SR) * 2.4) * (.5 + .5 * np.sin(2 * math.pi * 46 * t)) * np.sin(math.pi * t / .24) ** .6 * v * .13
def chime(m, d, v): t = T(1.4); return sum(np.sin(2 * math.pi * hz(m + k) * r * t) * np.exp(-t * 4) for k, r in ((0, 1), (0, 2.74), (0, 5.1))) * v * .1
INST = {f.__name__: f for f in (koto, shami, flute, marimba, kalimba, bell, bass, strings, taiko, tom, rim, hat, shaker, clap, drip, frog, chime)}
PAN = dict(koto=-.28, shami=.22, flute=.1, marimba=-.35, kalimba=.35, bell=.4, hat=.3, shaker=-.4, rim=.35, clap=.12, tom=-.2, drip=.5, frog=-.5, chime=.45); WET = dict(koto=.3, shami=.2, flute=.42, marimba=.24, kalimba=.4, bell=.5, strings=.4, taiko=.22, tom=.25, rim=.3, clap=.25, bass=.04, hat=.1, shaker=.12, drip=.6, frog=.5, chime=.6)


class Song:
    def __init__(s, bpm, bars, beats=4, swing=0): s.bpm, s.bars, s.beats, s.sw = bpm, bars, beats, swing; s.b = 60 / bpm; s.len = int(round(bars * beats * s.b * SR)); s.dry = np.zeros((s.len + SR * 4, 2)); s.wet = np.zeros_like(s.dry); s.cache = {}
    def hit(s, inst, at, m, d=.5, v=1.0, pan=None):   # at, d in beats from the start of the song
        k = (inst, m, round(d, 3)); y = s.cache.get(k)
        if y is None: y = s.cache[k] = INST[inst](m, d * s.b, 1.0)
        i = int(round((at % (s.bars * s.beats)) * s.b * SR)) + int(RNG.uniform(0, .004) * SR); p = PAN.get(inst, 0) if pan is None else pan; l, r = math.cos((p + 1) * math.pi / 4), math.sin((p + 1) * math.pi / 4); v *= RNG.uniform(.92, 1.04); w = WET.get(inst, .2)
        q = y * v; e = min(len(q), len(s.dry) - i); s.dry[i:i + e, 0] += q[:e] * l; s.dry[i:i + e, 1] += q[:e] * r; s.wet[i:i + e, 0] += q[:e] * l * w; s.wet[i:i + e, 1] += q[:e] * r * w
    def play(s, inst, bar, text, step=.5, v=1.0, up=0, pan=None):   # text: notes on a grid, '-' holds, '.' rests, '+' joins a chord, '!' louder, '|' is only for the eye
        tk = text.replace('|', ' ').split(); i = 0
        while i < len(tk):
            n = 1
            if tk[i] not in '.-':
                while i + n < len(tk) and tk[i + n] == '-': n += 1
                w = v * (1.25 if '!' in tk[i] else 1); at = bar * s.beats + i * step + (s.sw * step if step <= .25 and i % 2 else 0)
                for j, q in enumerate(tk[i].replace('!', '').split('+')): s.hit(inst, at + j * .012, (60 if q == 'x' else midi(q) + up), n * step * .96, w, pan)
            i += n
    def drum(s, inst, bars, text, v=1.0, step=.25):   # one bar of x (hit), o (soft), . (nothing), repeated over the bars
        t = text.replace(' ', '').replace('|', '')
        for b in bars:
            for i, c in enumerate(t):
                if c in 'xo': s.hit(inst, b * s.beats + i * step + (s.sw * step if i % 2 else 0), 60, .25, v * (1 if c == 'x' else .5))
    def mix(s, name, room=1.5):
        n = int(room * SR); t = np.arange(n) / SR; ir = np.stack([band(noise(n), 180, 5200) * np.exp(-t * 4.6 / room) for _ in (0, 1)], 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0)); L = len(s.wet) + n; M = 1 << (L - 1).bit_length()
        w = np.stack([np.fft.irfft(np.fft.rfft(s.wet[:, c], M) * np.fft.rfft(ir[:, c], M), M)[:L] for c in (0, 1)], 1); x = np.zeros((L, 2)); x[:len(s.dry)] = s.dry; x += w * .9; y = x[:s.len].copy(); rest = x[s.len:]
        while len(rest): k = min(len(rest), s.len); y[:k] += rest[:k]; rest = rest[k:]
        q = np.fft.rfftfreq(len(y), 1 / SR); eq = 10 ** (np.interp(np.log10(np.maximum(q, 20)), np.log10([20, 45, 90, 160, 420, 1000, 2600, 6000, 11000, 16000]), EQ) / 20); y = np.stack([np.fft.irfft(np.fft.rfft(y[:, c]) * eq, len(y)) for c in (0, 1)], 1)
        y /= np.percentile(np.abs(y), 99.7) * 1.18; y = np.tanh(y * 1.05) * .86; raw = (y * 32767).astype('<i2').tobytes(); f = os.path.join(OUT, name + '.mp3'); src = ['ffmpeg', '-y', '-hide_banner', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']
        loud = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(src + ['-af', 'ebur128', '-f', 'null', '-'], input=raw, capture_output=True, check=True).stderr.decode())[-1])   # as loud as the pack's songs
        subprocess.run(src + ['-af', f'volume={LOUD - loud:.2f}dB', '-c:a', 'libmp3lame', '-b:a', '96k', f], input=raw, capture_output=True, check=True); print(name, f'{s.len / SR:.1f} s', os.path.getsize(f) // 1024, 'KB')


def arp(s, inst, bar, chords, pat, step, v, up=0):   # chords: one per bar, "F3 A3 C4 F4 A4"; pat: which of its notes, '.' rests
    for b, c in enumerate(chords):
        q = c.split(); p = pat.split()
        for i, k in enumerate(p):
            if k != '.': k = int(k); s.hit(inst, (bar + b) * s.beats + i * step, midi(q[k % len(q)]) + 12 * (k // len(q)) + up, step * 1.9, v * (1.15 if i % 4 == 0 else .88))


def blossom():   # Kiraz Bahçesi: a garden in the morning. F major, unhurried
    s = Song(98, 32); A = ['F3 C4 F4 A4 C5', 'D3 A3 D4 F4 A4', 'Bb2 F3 Bb3 D4 F4', 'C3 G3 C4 E4 G4', 'F3 C4 F4 A4 C5', 'A2 E3 A3 C4 E4', 'Bb2 F3 Bb3 D4 F4', 'C3 G3 C4 D4 G4']; B = ['D3 A3 D4 F4 A4', 'A2 E3 A3 C4 E4', 'Bb2 F3 Bb3 D4 F4', 'F3 C4 F4 A4 C5', 'G2 D3 G3 Bb3 D4', 'C3 G3 C4 E4 G4', 'F3 C4 F4 A4 C5', 'C3 G3 C4 E4 G4']
    ma = 'A5 - G5 A5 C6 - A5 - | D6 - C6 A5 G5 - A5 - | F5 - G5 A5 D5 - F5 G5 | G5 - - - C5 - . . | A5 - G5 A5 C6 - D6 - | C6 - A5 G5 A5 - - - | D5 F5 G5 A5 G5 - F5 - | G5 - - - - - . .'
    ma2 = 'A5 - G5 A5 C6 - A5 - | D6 - F6 D6 C6 - A5 - | Bb5 - A5 G5 F5 - D5 F5 | G5 - A5 - C6 - . . | A5 - C6 D6 F6 - D6 - | C6 - A5 C6 A5 - G5 - | F5 - G5 A5 D5 - G5 - | F5 - - - - - . .'
    mb = 'D5 - F5 - A5 - F5 A5 | C6 - - - A5 - G5 - | F5 - D5 - F5 - G5 A5 | A5 - - - - - C5 D5 | D5 - G5 - Bb5 - A5 G5 | E5 - G5 - C6 - Bb5 G5 | A5 - F5 - C5 - F5 - | G5 - - - . . . .'
    for b0, ch in ((0, A), (8, A), (16, B), (24, A)): arp(s, 'koto', b0, ch, '0 1 2 3 4 3 2 1', .5, .5)
    for b0, ch in ((8, A), (16, B), (24, A)):
        for i, c in enumerate(ch): q = c.split(); r = midi(q[0]) - (12 if midi(q[0]) > 45 else 0); s.hit('bass', (b0 + i) * 4, r, 1.4, .7); s.hit('bass', (b0 + i) * 4 + 2.5, r + (7 if i % 2 else 0), .9, .5)
    s.play('flute', 0, ma, .5, .8); s.play('flute', 8, ma2, .5, .85); s.play('koto', 16, mb, .5, .95, 0, .15); s.play('flute', 24, ma2, .5, .85); s.play('kalimba', 24, ma, .5, .3, 12)
    for b0, ch in ((16, B), (24, A)):
        for i, c in enumerate(ch): [s.hit('strings', (b0 + i) * 4, midi(q) + 12, 3.8, .55, p) for q, p in zip(c.split()[1:4], (-.5, 0, .5))]
    s.drum('taiko', range(8, 32), 'x....... ..o.....', .42); s.drum('rim', range(4, 32), '....o... ....o.o.', .5); s.drum('shaker', range(8, 32), 'o.o.x.o. o.o.x.o.', .5); s.drum('chime', range(0, 32, 4), 'x...............', 1.1); [s.hit('bell', b * 4, midi('F6'), 2, .4) for b in (0, 16)]
    s.mix('blossom', 1.8); return dict(bpm=98, root=5)


def coast():   # Mercan Kıyısı: sun on the water. G major, a rolling beat
    s = Song(116, 32); A = ['G3 B3 D4 G4', 'E3 G3 B3 E4', 'C3 E3 G3 C4', 'D3 F#3 A3 D4'] * 2; B = ['C3 E3 G3 C4', 'D3 F#3 A3 D4', 'B2 D3 F#3 B3', 'E3 G3 B3 E4', 'C3 E3 G3 C4', 'D3 F#3 A3 D4', 'G3 B3 D4 G4', 'D3 F#3 A3 D4']
    ma = 'D5 . . B4 . . D5 . E5 . D5 . B4 . . . | G4 . . A4 . . B4 . D5 - - . B4 . A4 . | G4 . . E4 . . G4 . A4 . B4 . A4 . G4 . | A4 - - - - . . . D5 . E5 . . . . .'
    mb = 'E5 - - G5 - - E5 - D5 - C5 - D5 - E5 - | F#5 - - D5 - - A4 - - - . . A4 - B4 - | D5 - - F#5 - - D5 - B4 - A4 - B4 - D5 - | E5 - - - - - - - . . . . D5 - E5 - | G5 - - E5 - - C5 - E5 - G5 - A5 - G5 - | F#5 - - A5 - - F#5 - D5 - E5 - F#5 - D5 - | G5 - - - - - B5 - A5 - G5 - E5 - D5 - | A5 - - - - - - - . . . . . . . .'
    for b0, ch in ((0, A), (8, A), (16, B), (24, A)): arp(s, 'marimba', b0, ch, '0 . 2 3 . 1 2 . 3 . 2 1 . 2 3 .', .25, .52, 12)
    for b0, ch in ((4, A[4:]), (8, A), (16, B), (24, A)):
        for i, c in enumerate(ch): r = midi(c.split()[0]) - 12; [s.hit('bass', (b0 + i) * 4 + a, r + k, d, .72) for a, k, d in ((0, 0, .7), (1.5, 0, .4), (2, 7, .4), (3, 12, .3), (3.5, 7, .3))]
    s.play('flute', 8, ma, .25, .85, 12); s.play('flute', 12, ma, .25, .85, 12); s.play('flute', 16, mb, .25, .8, 0); s.play('kalimba', 0, ma, .25, .75, 12); s.play('kalimba', 4, ma, .25, .75, 12); s.play('kalimba', 24, ma, .25, .7, 12); s.play('kalimba', 28, ma, .25, .7, 12); s.play('flute', 28, ma, .25, .75, 12)
    for b0, ch in ((16, B), (24, A)):
        for i, c in enumerate(ch): [s.hit('strings', (b0 + i) * 4, midi(q) + 12, 3.8, .45, p) for q, p in zip(c.split()[:3], (-.5, 0, .5))]
    s.drum('shaker', range(0, 32), 'o.oxo.oxo.oxo.ox', .55); s.drum('tom', range(4, 32), 'x..x..x...x.x...', .62); s.drum('clap', range(8, 32), '....x.......x...', .4); s.drum('taiko', range(8, 32), 'x.....o.x.......', .4); s.drum('rim', range(16, 32), '..o..o....o..o..', .5); s.drum('drip', range(3, 32, 4), '............x.o.', .8)
    s.mix('coast', 1.2); return dict(bpm=116, root=7)


def town():   # Fener Şehri: a street feast at night. A minor, shamisen over festival drums
    s = Song(112, 32); R = 'A4! . A4 C5 D5 . E5 D5 C5 . A4 . G4 A4 . . | A4! . A4 C5 D5 . E5 G5 E5 . D5 . C5 D5 . . | F4! . F4 A4 C5 . D5 C5 A4 . G4 . F4 G4 . . | E4! . E4 G4 B4 . D5 B4 G4 . E5 . D5 B4 . .'
    H = 'E5 - - - A5 - G5 - E5 - D5 - E5 - - - | G5 - - - E5 - D5 - C5 - D5 - A4 - - - | C5 - - - D5 - E5 - A5 - G5 - E5 - D5 - | E5 - - - - - - - . . . . B4 - D5 -'; H2 = 'A5 - - - C6 - B5 - A5 - G5 - E5 - - - | G5 - A5 - G5 - E5 - D5 - C5 - D5 - E5 - | F5 - - - E5 - D5 - C5 - A4 - C5 - D5 - | E5 - - - - - D5 - B4 - - - . . . .'
    C_ = ['A2', 'A2', 'F2', 'E2']; D_ = ['D3', 'A2', 'Bb2', 'E2']
    for b in (0, 4, 8, 12, 24, 28): s.play('shami', b, R, .25, .8)
    s.play('shami', 16, 'D5 . A4 . D5 . F5 . E5 . D5 . C5 . A4 . | C5 . A4 . E5 . A4 . G5 . E5 . D5 . C5 . | Bb4 . D5 . F5 . D5 . A5 . F5 . E5 . D5 . | E5 . B4 . E5 . G#5 . B5 . G#5 . E5 . B4 . | D5 . A4 . D5 . F5 . A5 . F5 . D5 . A4 . | A5 . E5 . C5 . E5 . A5 . G5 . E5 . C5 . | F5 . D5 . Bb4 . D5 . F5 . A5 . G5 . F5 . | E5 E5 G#5 G#5 B5 B5 G#5 G#5 E6 . . . . . . .', .25, .78)
    s.play('flute', 8, H, .25, .8, 12); s.play('flute', 12, H2, .25, .8, 0); s.play('flute', 24, H, .25, .85, 12); s.play('flute', 28, H2, .25, .85, 0); s.play('koto', 24, H, .25, .4); s.play('koto', 16, 'A4+D5+F5 . . . . . . . A4+C5+E5 . . . . . . . | A4+C5+E5 . . . . . . . . . . . . . . . | Bb4+D5+F5 . . . . . . . . . . . . . . . | B4+E5+G#5 . . . . . . . . . . . . . . .', .25, .6); s.play('koto', 20, 'A4+D5+F5 . . . . . . . . . . . . . . . | A4+C5+E5 . . . . . . . . . . . . . . . | Bb4+D5+F5 . . . . . . . . . . . . . . . | B4+E5+G#5 . . . . . . . . . . . . . . .', .25, .6)
    for b in range(2, 32): r = midi((D_ if 16 <= b < 24 else C_)[b % 4]); [s.hit('bass', b * 4 + a, r + k, d, .78) for a, k, d in ((0, 0, .4), (.75, 0, .2), (1.5, 12, .3), (2, 0, .4), (2.75, 7, .2), (3.5, 10, .3))]
    s.drum('taiko', range(0, 32), 'x...x..xx...x...', .55); s.drum('tom', range(4, 32), '......x...x...xx', .55); s.drum('rim', range(0, 32), '..x...x...x.x.x.', .6); s.drum('hat', range(8, 32), 'o.x.o.x.o.x.o.x.', .7); s.drum('clap', [*range(8, 16), *range(24, 32)], '....x.......x..o', .5); [s.hit('bell', b * 4, midi('A5'), 2, .45) for b in (0, 8, 16, 24)]
    for b in range(16, 24): [s.hit('strings', b * 4, midi(q), 3.8, .5, p) for q, p in zip((('D4', 'F4', 'A4'), ('C4', 'E4', 'A4'), ('D4', 'F4', 'Bb4'), ('E4', 'G#4', 'B4'))[b % 4], (-.5, 0, .5))]
    s.mix('town', 1.1); return dict(bpm=112, root=0)


def swamp():   # Zehirli Bataklık: something listens. D with the dark second step, slow
    s = Song(84, 24, swing=.12); K = 'D5 . . . Eb5 . D5 . . . A4 . . . Bb4 . | A4 . . . . . . . G4 . A4 . . . . . | D5 . . . Eb5 . G5 . . . Eb5 . D5 . . . | Bb4 . A4 . . . . . . . . . . . . .'; K2 = 'G4 . . . A4 . Bb4 . . . D5 . . . Eb5 . | D5 . . . Bb4 . . . A4 . . . G4 . . . | Eb4 . . . G4 . . . Bb4 . A4 . G4 . . . | A4 . . . . . . . . . . . . . . .'
    F_ = 'D4 - - - - - Eb4 - D4 - - - A3 - - - | Bb3 - - - A3 - - - G3 - - - - - . . | G3 - - - A3 - Bb3 - D4 - - - Eb4 - - - | D4 - - - - - - - - - - - . . . .'
    for b in range(0, 24, 4): s.play('kalimba', b, K if b % 8 == 0 else K2, .25, .72)
    for b in (8, 12, 20): s.play('flute', b, F_, .25, .7, 12)
    for b in (4, 16): s.play('koto', b, 'D3+A3+D4 . . . . . . . . . . . . . . . | G3+Bb3+D4 . . . . . . . . . . . . . . . | Eb3+G3+Bb3 . . . . . . . . . . . . . . . | A2+E3+A3 . . . . . . . . . . . . . . .', .25, .7)
    for b in (8, 12, 20): s.play('marimba', b, 'D3 . A3 . D4 . A3 . Eb4 . A3 . D4 . A3 . | G3 . D4 . G4 . D4 . Bb4 . A4 . G4 . D4 . | Eb3 . Bb3 . Eb4 . Bb3 . G4 . Eb4 . Bb3 . G3 . | A3 . E4 . A4 . E4 . Bb4 . A4 . E4 . A3 .', .25, .5)
    for b in range(24): r = midi(('D2', 'G2', 'Eb2', 'A2')[b % 4]); s.hit('bass', b * 4, r + (12 if r < 40 else 0), 2.6, .62); s.hit('bass', b * 4 + 2.75, r + 12 + (7 if r < 40 else 0), .7, .4); [s.hit('strings', b * 4, r + k, 3.9, .5, p) for k, p in ((12, -.4), (19, .4))]
    s.drum('taiko', range(0, 24), 'x..o......x.....', .4); s.drum('rim', range(2, 24), '....x.....o...x.', .45); s.drum('shaker', range(4, 24), '..o...o...o...o.', .5); s.drum('tom', range(8, 24), '..........x..x..', .4)
    for b, a, m in ((1, 2.5, 'A5'), (3, 1, 'D6'), (3, 1.5, 'G5'), (6, 3, 'Bb5'), (9, 1.5, 'D6'), (11, 3.25, 'A5'), (14, .5, 'G5'), (15, 2, 'D6'), (18, 2.5, 'A5'), (19, 3, 'Eb6'), (22, 1, 'D6'), (23, 2, 'G5')): s.hit('drip', b * 4 + a, midi(m), .2, 1.0)
    for b, a, m in ((2, 3, 'D3'), (2, 3.5, 'D3'), (7, 2, 'F3'), (7, 2.5, 'D3'), (10, 3, 'D3'), (13, 1, 'F3'), (13, 1.5, 'F3'), (17, 3, 'D3'), (21, 2, 'F3'), (21, 2.5, 'D3')): s.hit('frog', b * 4 + a, midi(m), .3, 1.0)
    [s.hit('bell', b * 4, midi('D5'), 3, .4) for b in (0, 8, 16)]; s.mix('swamp', 2.4); return dict(bpm=84, root=-2)


def sky():   # Bulut Tapınağı: above the storm. D major with the raised fourth, wide and fast
    s = Song(128, 40); A = ['D3 A3 D4 F#4 A4', 'E3 B3 E4 G#4 B4', 'B2 F#3 B3 D4 F#4', 'A2 E3 A3 C#4 E4', 'G2 D3 G3 B3 D4', 'A2 E3 A3 C#4 E4', 'B2 F#3 B3 D4 F#4', 'A2 E3 A3 C#4 E4']; B = ['G2 D3 G3 B3 D4', 'A2 E3 A3 C#4 E4', 'F#2 C#3 F#3 A3 C#4', 'B2 F#3 B3 D4 F#4', 'G2 D3 G3 B3 D4', 'A2 E3 A3 C#4 E4', 'D3 A3 D4 F#4 A4', 'A2 E3 A3 C#4 E4']
    ma = 'A5 - - - F#5 - A5 - | B5 - - - G#5 - E5 - | F#5 - - - D5 - F#5 - | E5 - - - - - A4 B4 | D5 - - - B4 - D5 - | E5 - - - C#5 - E5 - | F#5 - - - A5 - B5 - | A5 - - - - - . .'; mb = 'D6 - - B5 - - A5 - | C#6 - - A5 - - E5 - | A5 - - F#5 - - C#5 - | D5 - F#5 - B5 - - - | D6 - - B5 - - G5 - | E6 - - C#6 - - A5 - | F#6 - - - E6 - D6 - | E6 - - - - - . .'
    P1 = '0 2 3 4 3 2 1 2 0 2 3 4 5 4 3 2'
    for b0, ch in ((0, A), (8, A), (16, B), (24, A), (32, B)): arp(s, 'koto', b0, ch, P1, .25, .4, 12)
    for b0, ch in ((8, A), (16, B), (24, A), (32, B)):
        for i, c in enumerate(ch): r = midi(c.split()[0]); r -= 12 if r > 43 else 0; [s.hit('bass', (b0 + i) * 4 + a, r + k, .42, .7) for a, k in ((0, 0), (.5, 0), (1.5, 0), (2, 12), (2.5, 0), (3.5, 7))]
    for b0, ch in ((0, A), (8, A), (16, B), (24, A), (32, B)):
        for i, c in enumerate(ch): [s.hit('strings', (b0 + i) * 4, midi(q) + 12, 3.9, .5 if b0 else .4, p) for q, p in zip(c.split()[1:4], (-.6, 0, .6))]
    s.play('flute', 8, ma, .5, .8); s.play('flute', 16, mb, .5, .85); s.play('kalimba', 24, ma, .5, .7, 12); s.play('flute', 28, ' '.join(ma.replace('|', ' ').split()[32:]), .5, .8); s.play('flute', 32, mb, .5, .9); s.play('bell', 32, mb, .5, .3)
    s.drum('taiko', range(4, 40), 'x..x..x.x..x..x.', .5); s.drum('tom', range(16, 40), '....x..x....x.xx', .55); s.drum('hat', range(8, 40), 'x.oxx.oxx.oxx.ox', .55); s.drum('clap', range(16, 40), '....x.......x...', .42); s.drum('chime', range(0, 40, 4), 'x...............', 1.2); [s.hit('bell', b * 4, midi('D6'), 3, .5) for b in (0, 8, 16, 24, 32)]
    [s.hit('taiko', b * 4 + a, 60, .3, v) for b in (15, 31) for a, v in ((2, .4), (2.5, .5), (3, .6), (3.25, .6), (3.5, .75), (3.75, .8))]; s.mix('sky', 2.0); return dict(bpm=128, root=2)


if __name__ == '__main__':
    for n in sys.argv[1:] or ('blossom', 'coast', 'town', 'swamp', 'sky'): print('   ', n, globals()[n]())
