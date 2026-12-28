# py crop.py AD out.png f x0 y0 x1 y1 [scale]   a part of a finished picture, close up
import sys; AD, out, f = sys.argv[1], sys.argv[2], int(sys.argv[3]); x0, y0, x1, y1 = [int(v) for v in sys.argv[4:8]]; s = float(sys.argv[8]) if len(sys.argv) > 8 else 1.; sys.argv = ['adcut.py', AD]
import adcut, cv2; cv2.imwrite(out, cv2.resize(adcut.frame(f)[y0:y1, x0:x1], None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC))
