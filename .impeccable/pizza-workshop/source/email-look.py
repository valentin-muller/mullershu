#!/usr/bin/env python3
"""A kampánylevél két jellegzetes elemét teszi weben használhatóvá:
  1. a kézírásos jegyzeteket és nyilakat vektorizálja (note-*.svg, arrow-*.svg);
  2. az árcédula tépett papírját felirat nélkül adja vissza (az ár élő HTML-szöveg).
Emellett az illusztráció hátterét pontosan a lap színére (#f5f1e8) hozza.
Futtatás a tároló gyökeréből: python3 .impeccable/pizza-workshop/source/email-look.py
Utána: node .impeccable/pizza-workshop/source/optimize.cjs"""
import cv2, numpy as np, os
here = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(here, '../../../blog/pizza-workshop/assets')
INK = '#2f1a12'
PAGE = np.array([0xe8, 0xf1, 0xf5], float)  # BGR

# --- 1. kézírás ---
src = cv2.imread(f'{here}/email-pizza-reference.jpg')
K = 6
notes = {'1': (30, 868, 300, 115), '2': (490, 338, 190, 180), '3': (490, 45, 185, 165)}
stray = {'1': lambda b: False, '2': lambda b: b[2] < 20 and b[1] > 100, '3': lambda b: b[2] < 56 and b[1] > 92}
is_arrow = {'1': lambda b: b[0] > 208 and b[2]-b[0] > 40, '2': lambda b: b[1] > 110 and b[2]-b[0] > 50, '3': lambda b: b[1] > 90 and b[2]-b[0] > 50}

def curve(cnt):
    p = cnt[:, 0, :].astype(float)
    if len(p) < 10: return None
    w = np.exp(-0.5*(np.arange(-6, 7)/2.6)**2); w /= w.sum()
    q = np.stack([np.convolve(np.r_[p[-6:, i], p[:, i], p[:6, i]], w, 'valid') for i in (0, 1)], 1)
    a = cv2.approxPolyDP(q.astype(np.float32)[:, None, :], 1.7, True)[:, 0, :]/K
    m = len(a)
    if m < 4: return None
    d = f'M{a[0][0]:.1f} {a[0][1]:.1f}'
    for i in range(m):
        p0, p1, p2, p3 = a[i-1], a[i], a[(i+1) % m], a[(i+2) % m]
        c1, c2 = p1+(p2-p0)/6, p2-(p3-p1)/6
        d += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*c1, *c2, *p2)
    return d+'Z', (a[:, 0].min(), a[:, 1].min(), a[:, 0].max(), a[:, 1].max())

for k, (x, y, w, h) in notes.items():
    r = cv2.GaussianBlur(cv2.resize(src[y:y+h, x:x+w], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC), (0, 0), 2.0)
    sat = r.max(2).astype(int)-r.min(2)
    m = ((cv2.cvtColor(r, cv2.COLOR_BGR2GRAY) < 135) & (sat < 75)).astype(np.uint8)*255
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); H, W = m.shape
    for i in range(1, n):
        X, Y, ww, hh, area = st[i]
        if area < 160 or X == 0 or Y == 0 or X+ww >= W or Y+hh >= H: m[lab == i] = 0
    cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    parts = [c for c in (curve(c) for c in cs if cv2.contourArea(c) > 120) if c and not stray[k](c[1])]
    arrow = [p for p in parts if is_arrow[k](p[1])]; words = [p for p in parts if not is_arrow[k](p[1])]
    for name, ps in (('note', words), ('arrow', arrow)):
        x0, y0 = min(p[1][0] for p in ps)-1, min(p[1][1] for p in ps)-1
        x1, y1 = max(p[1][2] for p in ps)+1, max(p[1][3] for p in ps)+1
        # a nyíl helye a felirathoz képest a két viewBox különbségéből olvasható ki
        box = f'{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}'
        open(f'{assets}/{name}-{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><path fill="{INK}" fill-rule="evenodd" d="{"".join(p[0] for p in ps)}"/></svg>\n')
        print(name, k, box, os.path.getsize(f'{assets}/{name}-{k}.svg'))

# --- 2. tépett papír felirat nélkül ---
im = cv2.imread(f'{here}/email-arcedula.png', cv2.IMREAD_UNCHANGED); rgb, a = im[..., :3], im[..., 3]
m = np.zeros(a.shape, np.uint8); m[56:392, 120:600] = 255
base = np.full(rgb.shape, np.median(np.concatenate([rgb[100:340, 70:145].reshape(-1, 3), rgb[100:340, 575:640].reshape(-1, 3)]), 0))
grain = rgb.astype(float)-cv2.GaussianBlur(rgb, (0, 0), 14).astype(float)
strip = np.clip(grain[110:340, 60:140], -3, 3)
tile = np.concatenate([strip, strip[:, ::-1]], 1); tile = np.concatenate([tile, tile[::-1]], 0)
H, W = a.shape; g = np.tile(tile, (H//tile.shape[0]+1, W//tile.shape[1]+1, 1))[:H, :W]
f = cv2.GaussianBlur(m, (0, 0), 16).astype(float)[..., None]/255
out = rgb*(1-f)+np.clip(base+g, 0, 255)*f
ys, xs = np.where(a > 8)
cv2.imwrite(f'{here}/paper-blank.png', np.dstack([out, a]).astype(np.uint8)[ys.min():ys.max()+1, xs.min():xs.max()+1])

# --- 3. illusztráció a lap színén, látható téglalap nélkül ---
art = cv2.imread(f'{here}/pizza-illustration.png').astype(float)
bg = np.median(np.concatenate([art[:40].reshape(-1, 3), art[-40:].reshape(-1, 3)]), 0)
d = cv2.GaussianBlur(np.abs(art-bg).max(2), (0, 0), 1.2)
t = np.clip((d-4)/8, 0, 1)[..., None]; t = t*t*(3-2*t)
cv2.imwrite(f'{here}/pizza-illustration-page.png', (PAGE*(1-t)+art*t).round().astype(np.uint8))
