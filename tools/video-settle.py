"""Frenado final del video de llegada (hero).

En el clip original las ruedas siguen girando hasta el último cuadro aunque el
auto ya está prácticamente estacionado. Este paso NO regenera el video: remapea
el tiempo del tramo final para que la reproducción desacelere de forma continua
hasta detenerse exactamente en el último cuadro original (el mismo que se usa
como imagen final). Así el giro de las ruedas, el leve avance del auto y los
reflejos se frenan juntos y el cuadro estacionado queda completamente quieto.

Los cuadros intermedios de la cámara lenta se generan con flujo óptico (DIS)
entre cuadros vecinos, para que no haya saltos.

Uso:  python3 tools/video-settle.py lossless.mkv salida/
  - lossless.mkv: salida de tools/video-arrival.py (1280x720, 24 fps, 192 cuadros)
  - genera salida/arrival.mp4, salida/arrival.webm y salida/arrival-final.webp
"""
import os
import subprocess
import sys

import cv2
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
FPS = 24
T0 = 4.5  # hasta acá el video se reproduce a velocidad normal
D = 5.5  # duración del frenado (segundos de salida)

cap = cv2.VideoCapture(SRC)
frames = []
while True:
    ok, f = cap.read()
    if not ok:
        break
    frames.append(f)
N = len(frames)
H, W = frames[0].shape[:2]
s_end = (N - 1) / FPS
span = s_end - T0
q = D / span  # derivada inicial = 1 → empalma sin salto con la velocidad normal

gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gray = [None] * N
flows = {}


def g(i):
    if gray[i] is None:
        gray[i] = cv2.cvtColor(frames[i], cv2.COLOR_BGR2GRAY)
    return gray[i]


def flow(a, b):
    if (a, b) not in flows:
        flows[(a, b)] = dis.calc(g(a), g(b), None)
    return flows[(a, b)]


def sample(s):
    x = s * FPS
    i = int(np.floor(x + 1e-6))
    fr = x - i
    if i >= N - 1:
        return frames[N - 1]
    if fr < 1e-3:
        return frames[i]
    if fr > 1 - 1e-3:
        return frames[i + 1]
    fw, bw = flow(i, i + 1), flow(i + 1, i)
    a = cv2.remap(frames[i], gx - fr * fw[..., 0], gy - fr * fw[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    b = cv2.remap(frames[i + 1], gx - (1 - fr) * bw[..., 0], gy - (1 - fr) * bw[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(a, 1 - fr, b, fr, 0)


total = int(round((T0 + D) * FPS)) + 1
os.makedirs(OUT, exist_ok=True)
tmp = os.path.join(OUT, '_settle.mkv')
p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
                      '-i', '-', '-c:v', 'ffv1', '-pix_fmt', 'bgr0', tmp], stdin=subprocess.PIPE)
for n in range(total):
    t = n / FPS
    if t <= T0:
        s = t
    else:
        u = min((t - T0) / D, 1.0)
        s = T0 + span * (1 - (1 - u) ** q)
    p.stdin.write(np.ascontiguousarray(sample(s)).tobytes())
p.stdin.close()
p.wait()

subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21',
                '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(OUT, 'arrival.mp4')], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-an', '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0',
                '-row-mt', '1', '-pix_fmt', 'yuv420p', os.path.join(OUT, 'arrival.webm')], check=True)
cv2.imwrite(os.path.join(OUT, 'arrival-final.webp'), frames[N - 1], [cv2.IMWRITE_WEBP_QUALITY, 86])
os.remove(tmp)
print('cuadros', total, 'duración', total / FPS)
