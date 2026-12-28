# py seqclip.py ne no   the pictures that the telephone in the room shows: every picture of a clip -> ../seq/<name>/0000.jpg
import sys, os, cv2; from multiprocessing import Pool; H = os.path.dirname(os.path.abspath(__file__))
def one(n):
    d = f'{H}/../seq/{n}'; os.makedirs(d, exist_ok=True); c = cv2.VideoCapture(f'{H}/../g/{n}-tr.mp4'); k = 0
    while True:
        ok, p = c.read()
        if not ok: return n, k
        cv2.imwrite(f'{d}/{k:04d}.jpg', p, [cv2.IMWRITE_JPEG_QUALITY, 97, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111]); k += 1
if __name__ == '__main__':
    with Pool(3) as p: print(p.map(one, sys.argv[1:]))
