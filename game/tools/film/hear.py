# A look at the sound: how loud every part is, what colours it has; py hear.py file.wav out.png
import sys, wave, numpy as np, cv2
w = wave.open(sys.argv[1]); SR = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768.; m = x.mean(1); sys.path.insert(0, 'src'); import edit
N = 4096; H = 735; win = np.hanning(N); K = (len(m) - N) // H; F = np.array([np.abs(np.fft.rfft(m[i * H:i * H + N] * win)) for i in range(K)]); q = np.fft.rfftfreq(N, 1 / SR); E = np.geomspace(30, 16000, 241); S = np.zeros((240, K))
for i in range(240): a = np.searchsorted(q, E[i]); b = max(a + 1, np.searchsorted(q, E[i + 1])); S[i] = np.sqrt((F[:, a:b] ** 2).mean(1))
D = 20 * np.log10(S + 1e-6); D = np.clip((D - D.max() + 75) / 75, 0, 1); I = cv2.applyColorMap((D[::-1] * 255).astype(np.uint8), cv2.COLORMAP_INFERNO); I = cv2.resize(I, (1800, 480), interpolation=cv2.INTER_AREA)
r = np.array([20 * np.log10(np.sqrt((m[i:i + SR // 5] ** 2).mean()) + 1e-6) for i in range(0, len(m) - SR // 5, SR // 20)]); G = np.zeros((200, 1800, 3), np.uint8); X = np.linspace(0, 1799, len(r)); Y = np.clip((-r) / 45 * 199, 0, 199); cv2.polylines(G, [np.stack([X, Y], 1).astype(np.int32)], False, (120, 220, 255), 2)
for db in (-10, -20, -30): cv2.line(G, (0, int(-db / 45 * 199)), (1799, int(-db / 45 * 199)), (60, 60, 60), 1); cv2.putText(G, str(db), (2, int(-db / 45 * 199) - 2), 0, .4, (150, 150, 150), 1)
for n, f in edit.CUT:
    p = int(f / edit.END * 1800)
    for J in (I, G): cv2.line(J, (p, 0), (p, J.shape[0]), (255, 255, 255), 1)
    cv2.putText(G, n, (p + 2, 194 if n[0] == 'T' else 182), 0, .42, (255, 255, 255), 1)
cv2.imwrite(sys.argv[2], np.vstack([I, G]))
for k, (n, f) in enumerate(edit.CUT):
    e = edit.CUT[k + 1][1] if k + 1 < len(edit.CUT) else edit.END; s = m[int(f / 60 * SR):int(e / 60 * SR)]; P = np.abs(np.fft.rfft(s)) ** 2; qq = np.fft.rfftfreq(len(s), 1 / SR); t = P.sum(); b = [10 * np.log10(P[(qq >= a) & (qq < c)].sum() / t + 1e-9) for a, c in ((20, 80), (80, 250), (250, 800), (800, 2500), (2500, 8000), (8000, 16000))]; print(f'{n:5s} {20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9):6.1f} dB   ' + ' '.join(f'{v:6.1f}' for v in b))
