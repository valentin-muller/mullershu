#!/usr/bin/env python3
"""A kézi rajzokat (óra, pizza, üdítő) és a három nyilat vektorizálja: rajzok.png -> assets/rajz-*.svg, nyil-*.svg.
Futtatás a tároló gyökeréből: python3 .impeccable/pizza-workshop/source/rajzok.py"""
import cv2, numpy as np, os
here = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(here, '../../../blog/pizza-workshop/assets')
INK, K = '#2f1a12', 3
src = cv2.imread(f'{here}/rajzok.png')
boxes = {'rajz-ora': (90, 120, 400, 440), 'rajz-pizza': (520, 160, 500, 400), 'rajz-udito': (1080, 120, 360, 440),
         'nyil-bal': (130, 620, 320, 280), 'nyil-kozep': (680, 620, 180, 280), 'nyil-jobb': (1080, 620, 340, 280)}
def curve(cnt):
    p = cnt[:, 0, :].astype(float)
    if len(p) < 14: return None
    w = np.exp(-0.5*(np.arange(-6, 7)/2.6)**2); w /= w.sum()
    q = np.stack([np.convolve(np.r_[p[-6:, i], p[:, i], p[:6, i]], w, 'valid') for i in (0, 1)], 1)
    a = cv2.approxPolyDP(q.astype(np.float32)[:, None, :], 1.6, True)[:, 0, :]/K
    m = len(a)
    if m < 4: return None
    d = f'M{a[0][0]:.1f} {a[0][1]:.1f}'
    for i in range(m):
        p0, p1, p2, p3 = a[i-1], a[i], a[(i+1) % m], a[(i+2) % m]
        c1, c2 = p1+(p2-p0)/6, p2-(p3-p1)/6
        d += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*c1, *c2, *p2)
    return d+'Z', (a[:, 0].min(), a[:, 1].min(), a[:, 0].max(), a[:, 1].max())
for name, (x, y, w, h) in boxes.items():
    r = cv2.GaussianBlur(cv2.resize(src[y:y+h, x:x+w], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC), (0, 0), 1.4)
    m = (cv2.cvtColor(r, cv2.COLOR_BGR2GRAY) < 140).astype(np.uint8)*255
    cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    ps = [c for c in (curve(c) for c in cs if cv2.contourArea(c) > 90) if c]
    x0, y0 = min(p[1][0] for p in ps)-1, min(p[1][1] for p in ps)-1
    W, H = max(p[1][2] for p in ps)+1-x0, max(p[1][3] for p in ps)+1-y0
    out = f'{assets}/{name}.svg'
    open(out, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {W:.0f} {H:.0f}"><path fill="{INK}" fill-rule="evenodd" d="{"".join(p[0] for p in ps)}"/></svg>\n')
    print(name, f'{W:.0f}x{H:.0f}', os.path.getsize(out))
