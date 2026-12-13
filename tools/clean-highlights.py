"""Corrige los reflejos de la versión limpia del auto (sección de limpieza).

Los reflejos del techo de luces están horneados en el render, así que se corrigen
en la imagen, como si se separaran las dos capas del material:
  - "pintura": el negro profundo con el sombreado de las curvas (piso local de luminancia)
  - "especular": lo que el reflejo suma por encima de esa pintura
Solo se modifica la capa especular, y solo dentro de la máscara del auto:
  - intensidad ~50 % menor en capot, parabrisas, techo y guardabarros superiores
    (el lateral, que ya tenía la intensidad buscada, casi no se toca)
  - las líneas gruesas se afinan y sus bordes se suavizan (menos "cromado")
  - se quita el halo difuso alrededor de las líneas (efecto bloom)
La pintura base no se oscurece y el color se conserva (el reflejo se resta en
forma neutra, como luz blanca).

Uso: python3 tools/clean-highlights.py render-limpio.webp mask.png salida.webp
"""
import sys

import cv2
import numpy as np

src, maskp, out = sys.argv[1:4]
img = cv2.imread(src).astype(np.float32) / 255
H, W = img.shape[:2]

a = cv2.imread(maskp, cv2.IMREAD_UNCHANGED)[..., 3]
a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
a = cv2.GaussianBlur(a, (0, 0), 5)

ys = (np.arange(H, dtype=np.float32) / H)[:, None]
xs = (np.arange(W, dtype=np.float32) / W)[None, :]
# fuerza por zona: carrocería superior completa; lateral y zócalos, apenas
upper = 1 - np.clip((ys - 0.44) / 0.16, 0, 1)
side = np.clip((xs - 0.6) / 0.08, 0, 1) * np.clip((ys - 0.28) / 0.06, 0, 1)
# llantas: se dejan como están (no son pintura)
def ell(cx, cy, rx, ry):
    return np.clip(1.15 - ((xs - cx) / rx) ** 2 - ((ys - cy) / ry) ** 2, 0, 1)
wheels = np.clip(ell(0.555, 0.56, 0.085, 0.2) + ell(0.915, 0.42, 0.05, 0.17), 0, 1)
strength = a * np.clip(upper * (1 - 0.9 * side) + 0.2, 0, 1) * (1 - wheels)

L = img @ np.array([0.114, 0.587, 0.299], np.float32)

# pintura: piso local de luminancia (sin las líneas de reflejo), suavizado
base = cv2.erode(L, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
base = cv2.GaussianBlur(base, (0, 0), 6)
base = np.minimum(base, L)
spec = L - base  # lo que suma el reflejo

# 1) halo/bloom: componente difusa ancha alrededor de las líneas
halo = cv2.GaussianBlur(spec, (0, 0), 9)
core = np.clip(spec - 0.6 * halo, 0, None)
# 2) afinar: los bordes de cada línea bajan más que el centro
s = np.clip(core / 0.7, 0, 1)
thin = core * s ** 0.45
# 3) bordes más suaves y ~50 % de intensidad
thin = 0.6 * thin + 0.4 * cv2.GaussianBlur(thin, (0, 0), 1.1)
spec_new = thin * 0.62

spec_out = spec * (1 - strength) + spec_new * strength
delta = (spec - spec_out)[..., None]  # luz blanca que se quita
res = np.clip(img - delta, 0, 1)
# conservar el negro de la pintura (nunca por debajo del piso original)
res = np.maximum(res, img * (base / np.maximum(L, 1e-4))[..., None] * 0.98)
cv2.imwrite(out, np.clip(res * 255 + 0.5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])


def stats(name, x0, x1, y0, y1, LL):
    m = np.zeros((H, W), bool)
    m[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True
    m &= a > 0.5
    v = LL[m]
    return f'{name}: p97 {np.percentile(v, 97):.2f}  >0.5 {100 * (v > 0.5).mean():.1f}%  mediana {np.median(v):.3f}'


Lr = res @ np.array([0.114, 0.587, 0.299], np.float32)
for z in [('capot', .06, .48, .27, .48), ('parabrisas/techo', .25, .75, .13, .27), ('guardabarros', .45, .62, .22, .35), ('lateral', .62, .9, .3, .48)]:
    print('antes  ', stats(*z, L))
    print('después', stats(*z, Lr))
