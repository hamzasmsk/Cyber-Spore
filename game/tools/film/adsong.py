# The sound of the three short films and of the store page's video (S). Recorded instruments only: a guitar, a bass, a drum, a few strings.
#   py adsong.py L|P|N|S out.wav
import math, os, sys, subprocess, re, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from band import *
from level import *
import ads, song3
AD = sys.argv[1]; END = ads.A[AD]['n'] / 60; LOOP = ads.A[AD].get('loop'); LEN = int((END + 3) * SR); PI = ROOT + 'Packs/Instruments/'; Z = lambda d, n, ms: [(m, f'{PI}{d}/{n} ({i}).wav') for i, m in enumerate(ms, 1)]
GT = Voice(Z('Guitar/Classical Acoustic', 'Classical Acoustic', range(40, 85, 4))); BA = Voice(Z('Bass/Acoustic', 'Acoustic Bass', range(28, 65, 4))); SS = Voice([(m, f'{PI}Orchestral/Strings Section/OSTR {n}.wav') for m, n in zip(range(36, 97, 6), 'C1 F1 C2 F2 C3 F3 C4 F4 C5 F5 C6'.split())], True)
J = lambda n, a=1, b=8: [f'{n} HQ Jazz #{i}' for i in range(a, b + 1)]; SKIN, BODY, RIMD = Drum(J('Tom 4', 2), .82), Drum(['SFX Big Tom'], .92), Drum(J('Snare Side', 2, 6))
gtr, bas, orc, win, drm, fxs = (Bus(LEN) for _ in range(6)); PAD = 1.5; DR = .85
def pluck(t, n, v=1., d=.9, pan=0., wet=.35, rel=.3): [gtr.put(GT.note(midi(m), d, v * R.uniform(.94, 1.04), rel=rel), t + i * .012, 1., pan, wet) for i, m in enumerate(n.split())]
def line(t0, text, step, v=1., pan=0., wet=.35, ring=.3, rel=.25):   # '-' holds, '.' rests
    tk = text.replace('|', ' ').split(); i = 0
    while i < len(tk):
        k = 1
        if tk[i] not in '.-':
            while i + k < len(tk) and tk[i + k] == '-': k += 1
            gtr.put(GT.note(midi(tk[i]), k * step + ring, v * R.uniform(.93, 1.05), rel=rel), t0 + i * step + R.normal(0, .003), 1., pan, wet)
        i += k
def chord(t, notes, v=.9, d=1.2, gap=.016, rel=.4): [gtr.put(GT.note(midi(n), d, v * R.uniform(.92, 1.05), rel=rel), t + i * gap, 1., 0, .35) for i, n in enumerate(notes.split())]
def low(t, n, d, v=.95): bas.put(BA.note(midi(n), d, v, rel=.15), t, 1., 0, .08)
def drum(t, v=1.): drm.put(SKIN.hit(v), t, .50 * DR, 0, .38); drm.put(BODY.hit(v), t + .002, .32 * DR, 0, .38)
def rim(t, v=.6, pan=.06): drm.put(RIMD.hit(v), t, .096 * DR, pan, .4)
def strings(t, notes, d, v0=.3, v1=None, att=.35, rel=.5):
    v1 = v0 if v1 is None else v1; q = notes.split(); n = int((d + rel) * SR); e = np.interp(np.arange(n) / SR, [0, d, d + rel], [v0, v1, v1])
    for m, p in zip(q, np.linspace(-.45, .45, len(q)) if len(q) > 1 else [0.]): y = SS.note(midi(m), d, 1., rel=rel, att=att); orc.put(y * e[:len(y), None] * PAD, t, 1., p, .42)
FC = {}
def fx(n, t, v=.5, r=1., pan=0., wet=.35, lo=None, hi=None, cut=None):
    if (n, r, lo, hi, cut) not in FC:
        x = trim(load(find(n)), .01); x = x[onset(x, .06):]; x = rd(x, np.arange(int(len(x) / r) - 4) * r) if r != 1 else x; x = tone(x, lo, hi) if lo or hi else x; x = x / np.abs(x).max(); x[:20] *= np.linspace(0, 1, 20)[:, None]
        if cut: k = int(cut * SR); x = x[:k].copy(); x[-k // 3:] *= np.linspace(1, 0, len(x[-k // 3:]))[:, None] ** 2
        FC[n, r, lo, hi, cut] = x
    fxs.put(FC[n, r, lo, hi, cut], t, .5 * v, pan, wet)
if AD == 'L':   # a waltz; the star plays it
    S = song3.STEP; T0 = .6; bar = lambda k: T0 + 1.2 * k
    CH = [('D2', 'D3 A3 F#4'), ('B1', 'B2 F#3 D4'), ('G1', 'G2 D3 B3'), ('A1', 'A2 E3 C#4'), ('D2', 'D3 A3 F#4'), ('B1', 'B2 F#3 D4'), ('G1', 'G2 D3 B3'), ('E2', 'E3 B3 G4'), ('A1', 'A2 E3 C#4'), ('D2', 'D3 A3 F#4'), ('G1', 'G2 D3 B3'), ('D2', 'D3 A3 F#4'), ('E2', 'E3 B3 G4'), ('A1', 'A2 E3 C#4')]
    for k, b in enumerate(song3.BARS):
        for st, n in b.items(): L_ = [q for q in b if q > st]; pluck(bar(k) + st * S, n, 1.02, ((L_[0] if L_ else 6) - st) * S + .35)
    for k, (r_, c) in enumerate(CH):
        t = bar(k) % END if k == 13 else bar(k); c = c; q = c.split(); g = .34 if k < 9 else .22
        low(t, r_, 1.0, .85); [chord(t + 2 * S * i, ' '.join(q[1:]), g, .30, .006, .12) for i in (1, 2) if k not in (9, 13)]
        if k >= 2: strings(t, c, 1.15, .13 + .014 * min(k, 8) if k not in (9, 13) else .16, None, .20, .25)
        if 4 <= k <= 8 or 11 <= k <= 12: drum(t, .55)
        elif 1 <= k <= 3: drum(t, .34)
    t = bar(10); line(t - 2 * S, 'F#5 G5 | A5 - B5 - A5 G5', S, .9); drum(t + .10, .6); drum(t + .42, .8)                                                             # the name falls into its place
    line(bar(11), 'F#5 - D5 F#5 A5 - | G5 - E5 G5 - .', S, .95); line(bar(13), 'E5 - C#5', S, .8); line(bar(13) + 3 * S - END, 'A4 - C#5', S, .8)
    [fx('MA MetalPoker Strike', x, .26, 1.25, p) for x, p in ((816 / 60 + .10, .2), (954 / 60 + .10, -.2))]                                      # the two cuts; the star is caught
if AD == 'P':   # one song that never stops: the guitar alone, then a bass and a drum, then everybody; it opens at the blow
    ACC, MEL_, DR_ = 0.42, 0.98, 1.0
    def turn(t, beats, ns, v):   # the hand that keeps going: low, middle, high, middle
        q = ns.split(); [pluck(t + .2 * i, q[(0, 1, 2, 1)[i % 4]], v * (1. if i % 4 == 0 else .8), .5, (-.25, .1, .3, .1)[i % 4], .35, .2) for i in range(2 * beats)]
    turn(0, 7, 'D3 A3 F#4', ACC); turn(2.8, 7, 'B2 F#3 D4', ACC); turn(5.6, 3, 'G2 D3 B3', ACC); turn(6.8, 3, 'A2 E3 C#4', ACC); turn(8.8, 4, 'D3 A3 F#4', ACC); turn(10.4, 4, 'B2 F#3 D4', ACC); turn(12.0, 3, 'G2 D3 B3', ACC)
    line(0, 'D5 - A4 D5 E5 F#5 - E5 D5 - - - A4 C#5', .2, MEL_); line(2.8, 'D5 - B4 D5 E5 F#5 - E5 D5 - - - D5 E5', .2, MEL_ * 1.06); line(5.6, 'G5 - F#5 G5 A5 B5 A5 - B5 - C#6 -', .2, MEL_ * 1.12)
    [low(2.8 + .8 * k, 'B1', .72, .8) for k in range(3)]; low(5.2, 'B1', .36, .8); [low(5.6 + .4 * k, n, .36, .88) for k, n in enumerate('G1 G1 G1 A1 A1 A1'.split())]
    drum(2.0, .55 * DR_); [drum(2.8 + .8 * k, .5 * DR_) for k in range(2)]; drum(4.8, .7 * DR_); [drum(5.6 + .4 * k, (.48 + .05 * k) * DR_) for k in range(6)]
    strings(2.8, 'B2 F#3 D4', 2.75, .12, .20, .5, .2); strings(5.6, 'G2 D3 B3', 1.18, .22, .28, .15, .12); strings(6.8, 'A2 E3 C#4', 1.18, .28, .40, .10, .08)
    drum(8.0, 1.0 * DR_); low(8.0, 'D2', .8, 1.); chord(8.0, 'D3 A3 D4 F#4 A4 D5', .95, 1.1, .018); strings(8.0, 'D3 A3 F#4', .78, .38, .30, .04, .12); pluck(8.0, 'D6', .9, 1.0)
    t = 8.8; line(t, 'D5 - A4 D5 E5 F#5 - E5 D5 - F#5 - G5 A5 - - | B5 - A5 F#5 - E5 F#5 - D5 - - - - -', .2, 1.0)
    for i, (r_, c) in enumerate((('D2', 'D3 A3 F#4'), ('B1', 'B2 F#3 D4'), ('G1', 'G2 D3 B3'))): a = t + 1.6 * i; drum(a, .6 * DR_); drum(a + .8, .4 * DR_); low(a, r_, .75); low(a + .8, r_, .7, .8); strings(a, c, 1.55, .26, None, .12, .2)
    drum(13.6, .6 * DR_); low(13.6, 'D2', .8); chord(13.6, 'D3 A3 D4 F#4', .8, .9, .02, .5); strings(13.6, 'D3 A3 F#4', .7, .26, .14, .06, .35)
if AD == 'N':
    N1, N2, N3 = 3.2, 6.4, 9.2
    # the lamp goes out
    fx('MA Lock Snap 01', .47, .5, 1., -.4, .25); line(0, 'D5 . A4 B4', .4, .62, ring=.6); pluck(1.30, 'D4', .5, .5)
    LANDS = [(1.82, 'A4', 0), (2.57, 'B4', -.35), (2.77, 'D5', .4), (2.97, 'E5', -.6), (3.17, 'F#5', .6)]
    for a, n, p in LANDS: pluck(a, n, .8, .8, p * .5); rim(a, .5, p)
    strings(1.8, 'D3 A3', 1.3, .06, .20, .8, .2)
    # the fight on the table
    for i, (a, n) in enumerate(zip((.62, .82, 1.02, 1.22, 1.42, 1.57, 1.72, 1.84), 'D5 E5 F#5 A5 B5 A5 F#5 E5'.split())): pluck(N1 + a, n, .92, .5, (-1) ** i * .15)
    for a, r_ in ((0, 'D2'), (.8, 'G1')): drum(N1 + a, .62); low(N1 + a, r_, .7); rim(N1 + a + .4, .42)
    strings(N1, 'D3 A3', .75, .20, .24, .1, .1); strings(N1 + .8, 'G2 D3', .62, .24, .34, .1, .06)
    a = N1 + 2.02; drum(a, 1.25); low(a, 'D2', .6, 1.); strings(a, 'D2 A2', .5, .46, .20, .02, .2); line(N1 + 2.30, 'A4 D5 F#5', .10, .8, ring=.05, rel=.1)
    a = N1 + 2.76; drum(a, 1.1); low(a, 'G1', .5, 1.); chord(a, 'G3 D4 G4 B4', .95, .8, .008); strings(a, 'G2 D3 B3', .42, .40, .26, .03, .2); fx('MA Coins Drop 01', a + .22, .36, 1., .15)
    # the night runs by: the song
    t = N2; line(t, 'D5 - A4 D5 E5 F#5 - E5 D5 - F#5 - G5 A5', .2, 1.0)
    for a, r_, c, d in ((0, 'D2', 'D3 A3 F#4', 1.5), (1.6, 'B1', 'B2 F#3 D4', 1.1)): drum(t + a, .62); rim(t + a + .8, .5); low(t + a, r_, d - .1); strings(t + a, c, d, .24, .30, .12, .2)
    drum(t + 2.4, .45); fx('MA Coins Rattle 01', t + 1.5, .20, 1., .2, .3)
    # the morning; the clock; into the telephone
    t = N3; pluck(t, 'B5', .7, .5); strings(t, 'G3 D4', .55, .16, .12, .1, .06); [fx('FPC Triangle', t + .60 + a, .34, 1., -.35, .3, None, None, .22) for a in (0, .24, .48)]; [rim(t + .60 + .03 * i, .5, p) for i, p in enumerate((-.5, .1, .5))]
    for i, (a, n) in enumerate(zip((1.26, 1.36, 1.46, 1.56, 1.66), 'F#5 E5 D5 B4 A4'.split())): pluck(t + a, n, .8, .35, (i - 2) * .12)
    line(t + 1.80, 'D4 F#4 A4 D5 F#5 A5', .10, .7, ring=.3); fx('MA Coins Clap', t + 1.82, .34, 1., .1); strings(t + 1.7, 'A3 E4', .72, .08, .26, .3, .1)
    a = t + 2.60; low(a, 'D2', 1.3, .85); chord(a, 'D3 A3 D4 F#4', .75, 1.2, .02); strings(a, 'D3 A3 F#4', 2.1, .20, .16, .15, .3); line(a + .2, '. D5 A4 D5 E5 F#5 - - -', .2, .8)
    # what they earned
    a = 844 / 60; drum(a, .9); low(a, 'G1', 1.1); chord(a, 'G3 D4 G4 B4', .9, 1.0); fx('MA Coins Drop 02', a + .06, .46, 1., 0.); strings(a, 'G2 D3 B3', 1.2, .28, None, .06, .2); line(a + .2, 'B5 - A5 F#5 - E5 F#5 -', .2, .95)
    b = a + 1.6; drum(b, .7); low(b, 'D2', 1.8); strings(b, 'D3 A3 F#4', 1.7, .28, .15, .1, .5); line(b, 'D5 - - A4 D5 - - -', .2, .9); drum(16.07, .75); chord(16.07, 'D3 A3 D4 F#4', .75, 1.3, .02, .5)
if AD == 'S':   # the long film's song on the store page's time line
    WW = Voice(Z('Orchestral/Woodwind Section', 'Woodwind section', range(36, 97, 6)), True); at = lambda s, t=0.: ads.A['S']['src'][s] / 60 + t
    def winds(t0, text, step, v):   # one breath from note to note
        tk = text.split(); i = 0; tied = False
        while i < len(tk):
            k = 1
            if tk[i] in '.-': tied = False
            else:
                while i + k < len(tk) and tk[i + k] == '-': k += 1
                d = k * step; win.put(WW.note(midi(tk[i]), d + .03, v * R.uniform(.95, 1.04), rel=.14, skip=.10 if tied else 0, att=.05 if tied else .03, vib=.09 if d > .5 else 0), t0 + i * step - (.014 if tied else 0), 1., .05, .4); tied = True
            i += k
    def bar(t0, root, c, v=1., d=1.6): drum(t0, .62 * v); low(t0, root, min(1.4, d - .1), .95 * v); strings(t0, c, d - .05, .28 * v, None, .10, .22)
    # the star stands in the air; it goes through them; the picture turns into the game
    strings(0, 'A5', 1.12, .06, .26, .35, .06); strings(0, 'D3 A3', 1.12, .10, .22, .35, .06); line(0., 'D4 - F4 -', .2, .6, ring=.3)
    drum(1.2, .95); low(1.2, 'Bb1', .75); strings(1.2, 'Bb2 F3 D4', .75, .32, None, .05, .1); low(2.0, 'C2', .7); strings(2.0, 'C3 G3 E4', .75, .32, None, .06, .1); line(1.2, 'F4 G4 A4 C5', .4, .9, ring=.1)
    # the real game, four lands: the song in the minor
    t = 2.8; line(t, 'D5 - A4 D5 E5 F5 - E5 D5 - F5 - G5 A5 - - G5 - E5 G5 A5 C6 - .', .2, 1.05); bar(t, 'D2', 'D3 A3 F4', 1.05); bar(t + 1.6, 'Bb1', 'Bb2 F3 D4', 1.05); bar(t + 3.2, 'C2', 'C3 G3 E4', 1.05, 1.5)
    # the bosses: each comes on the first beat, the blow in the real game falls on the third
    t = 7.6; drum(t, .95); low(t, 'D2', .7, 1.); strings(t, 'D3 A3 D4 F4', .72, .46, .34, .02, .1); chord(t, 'D3 A3 D4 F4', .8, .5, .006, .2)
    for t, (r1, c1, m1), (r2, c2, m2) in ((8.4, ('Bb1', 'Bb2 F3 D4', 'D4 F4 D4 F4'), ('C2', 'C3 G3 E4', 'G4 E4 C5 .')), (10.0, ('G1', 'G2 D3 Bb3', 'D4 G4 D4 G4'), ('A1', 'A2 E3 C#4', 'A4 E4 C#5 .')), (11.6, ('Bb1', 'Bb2 F3 D4', 'F4 Bb4 F4 Bb4'), ('A1', 'A2 E3 C#4 G4', 'C#5 E5 A5 .'))):
        drum(t, .85); low(t, r1, .7); strings(t, c1, .72, .34, .28, .03, .1); line(t, m1, .2, .85, ring=.08, rel=.12); a = t + .8; drum(a + .12, 1.05); low(a + .12, r2, .6, 1.); strings(a + .10, c2, .58, .42, .24, .02, .15); chord(a + .12, c2, .8, .5, .006, .2); line(a + .2, m2, .2, .8, ring=.1, rel=.12)
    # three cards; one is taken
    t = 13.2; strings(t, 'D3 A3 F#4', 1.0, .22, .20, .10, .15); low(t, 'D2', .95, .85); [gtr.put(GT.note(midi(n), 1.1, .8, rel=.4), t + .06 + .09 * i, 1., p, .45) for i, (n, p) in enumerate((('A4', -.4), ('D5', 0), ('F#5', .4)))]; drum(t + 1.0, .7); low(t + 1.0, 'G1', .55); chord(t + 1.0, 'G3 D4 G4 B4', .85, .6, .01); strings(t + 1.0, 'G2 D3 B3', .55, .30, None, .05, .15)
    # every press a step up
    t = 14.8; low(t, 'A1', 1.4); strings(t, 'A2 E3 C#4', 1.5, .16, .34, .15, .12); drum(t, .55); [gtr.put(GT.note(midi(n), .45, .82 + .03 * i, rel=.2), t + .2 + i * .2, 1., 0, .35) for i, n in enumerate('A3 C#4 E4 A4 B4 C#5 E5'.split())]
    # weapons, squad, costumes, village
    for i, (r_, c, m) in enumerate((('G1', 'G2 D3 B3', 'G5 - F#5 D5'), ('A1', 'A2 E3 C#4', 'E5 - F#5 A5'), ('B1', 'B2 F#3 D4', 'F#5 - E5 D5'), ('G1', 'G2 D3 B3', 'B4 D5 E5 G5'))): t = 16.4 + .8 * i; drum(t, .62 if i % 2 == 0 else .5); low(t, r_, .7); strings(t, c, .75, .26, None, .06, .12); line(t, m, .2, .98)
    # ten lands, one on every beat: the song in full
    t = 19.6; line(t, 'D5 - A4 D5 E5 F#5 - E5 D5 - F#5 - G5 A5 - - B5 - A5 F#5 - E5 F#5 A5', .2, 1.06)
    for i, (r_, c) in enumerate((('D2', 'D3 A3 F#4'), ('B1', 'B2 F#3 D4'), ('G1', 'G2 D3 B3'))):
        a = t + 1.6 * i; low(a, r_, .75); low(a + .8, r_, .7, .8); strings(a, c, 1.52, .27 + .03 * i, None, .08, .2); [drum(a + .8 * k, .62 + .04 * i) for k in range(2)]; 
    # up the dragon's back; the leap; silence; the blow
    t = at('K'); [drum(t + d, .8 + .1 * i) for i, d in enumerate((.8, 1.2))]; line(t + .8, 'D4 F4 A4', .2, .95, ring=.06, rel=.12); low(t + .8, 'D2', .55); strings(t + .8, 'D3 A3 F4', .62, .30, .44, .04, .1)
    strings(t + 1.75, 'D5 A5', .92, .10, .30, .3, .08); h = t + 2.80; drum(h, 1.25); low(h, 'D2', .34, 1.); strings(h, 'D3 A3', .34, .50, .30, .02, .1); chord(h, 'D3 A3 D4', .95, .4, .006, .15)
    t = 1608 / 60; line(t, 'D5 F5 A5', .2, 1.); drum(t, .6); low(t, 'D2', .7); strings(t, 'D3 A3 F4', .72, .26, None, .08, .1); drum(t + .8, 1.); chord(t + .8, 'G3 D4 G4 B4 D5', .9, 1.1); low(t + .8, 'G1', 1.1, 1.); strings(t + .8, 'G2 D3 B3', .9, .34, .20, .03, .5)
    # ten lights come home; the lantern burns; the name
    t = at('I'); [gtr.put(GT.note(midi(n), 1.0, .55 + .04 * i, rel=.4), t + .30 + i * .13, 1., (-1) ** i * (.4 - .03 * i), .45) for i, n in enumerate('D4 F#4 G4 A4 B4 D5 F#5 G5 A5 D6'.split())]; g = t + 1.6; fx('MA Lighter Flick 01', g - .13, .7, .8, wet=.4)
    SONG = 'D5 - A4 D5 E5 F#5 - E5 F#5 - E5 - C#5 E5 D5 - - - - - - .'; line(g, SONG, .2, 1.1); winds(g, SONG, .2, 1.1 * .62); bar(g, 'D2', 'D3 A3 F#4', 1.08); drum(g + 1.6, .66); low(g + 1.6, 'A1', 1.05); strings(g + 1.6, 'A2 E3 C#4', 1.15, .30, None, .10, .15)
    s = g + 2.8; drum(s, .85); low(s, 'D2', 1.5); strings(s, 'D3 A3 F#4', 1.4, .32, .14, .06, .3); chord(s, 'D3 A3 D4 F#4', .85, 1.5, .022, .4); fx('MA MetalPoker Strike', s, .6, .7, .3, .5)
# ---------------------------------------------------------------- the room and the loudness
if AD == 'S':   # nobody breathes before the last blow
    sec = np.arange(LEN) / SR; a, b = at('K', 1.50), at('K', 1.74); still = 1 - np.clip((sec - a) / .20, 0, 1) * np.clip((b - sec) / .004, 0, 1)
    for q in (gtr, bas, orc, win, drm): q.dry *= still[:, None]; q.wet *= still[:, None]
MIX = dict(gtr=1.25, bas=1.05, orc=1., win=1., drm=1., fxs=1.); BUS = dict(gtr=gtr, bas=bas, orc=orc, win=win, drm=drm, fxs=fxs); x = sum(b.dry * MIX[k] for k, b in BUS.items()) + room(sum(b.wet * MIX[k] for k, b in BUS.items()), 'IMP library_sideways_front', 200, 7500) * .9
q = np.fft.rfftfreq(LEN, 1 / SR); EQ = [(10, -40), (26, -14), (42, -3.5), (70, -.6), (180, -1.), (320, -1.6), (900, 0), (2600, 1.6), (6000, 3.), (12000, 3.5), (18000, 1.)]; x = np.fft.irfft(np.fft.rfft(x, axis=0) * 10 ** (np.interp(np.log10(np.maximum(q, 10)), np.log10([a for a, _ in EQ]), [b for _, b in EQ]) / 20)[:, None], LEN, axis=0)
n = int(END * SR)
if LOOP: tail = x[n:].copy(); x = x[:n]; x[:len(tail)] += tail[:n]   # what still rings at the end rings on at the beginning
else: x = x[:n]; fd = int((.30 if AD == 'S' else .35) * SR); x[-fd:] *= np.cos(np.linspace(0, np.pi / 2, fd))[:, None] ** 1.2
x = x / np.percentile(np.abs(x), 99.9) * .7; x = comp(x, .32, 1.5)
for _ in range(3): l = lufs(x)[0]; x = limit(x * 10 ** ((-14.5 - l) / 20))
print(AD, round(END, 2), 's; loudness, range, peak:', lufs(x))
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
