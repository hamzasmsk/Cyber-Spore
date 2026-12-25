# py one.py AD out.png w f1,f2,...   finished pictures of a short film at a bigger size, side by side
import sys; AD, out, w, F = sys.argv[1], sys.argv[2], int(sys.argv[3]), [int(x) for x in sys.argv[4].split(',')]; sys.argv = ['adcut.py', AD]
import adcut, cv2, numpy as np
cv2.imwrite(out, np.hstack([cv2.resize(adcut.frame(f), (w, w * 16 // 9), interpolation=cv2.INTER_AREA) for f in F]))
