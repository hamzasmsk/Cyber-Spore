# every picture a short film needs at 60 a second, and which of them are not there: py missing.py S P L N
import os, sys, ads, cv2
def gaps(ad):
    need, out = {}, {}
    for f in range(ads.A[ad]['n']): n, k = ads.at(ad, f); need.setdefault(n, {}).setdefault(k, []).append(f)
    for n, K in need.items():
        real = n not in ads.LEN and n not in ads.U and n not in ads.FILM_T; m = [k for k in K if not os.path.exists(f'../gf/{n}/{k:04d}.jpg' if real else f'../fr/{n}/{k:04d}.exr')]; twice = [k for k, F in K.items() if len(F) > 1]
        if m or twice: out[n] = f'{len(m)} of {len(K)} missing {sorted(m)[:4]}' + (f', shown more than once {twice[:4]}' if twice else '')
    return out
if __name__ == '__main__':
    for ad in sys.argv[1:]: g = gaps(ad); print(ad, g if g else 'complete')
