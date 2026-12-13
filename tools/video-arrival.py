import cv2,numpy as np,subprocess
cap=cv2.VideoCapture('src.mp4')
W,H=1280,720
ys=(np.arange(H)/H)[:,None].astype(np.float32); xs=(np.arange(W)/W)[None,:].astype(np.float32)
# línea de contacto de las ruedas a lo largo del tiempo (medida en el video)
T=[0,1,2,3,4,8]; Y0=[0.52,0.535,0.57,0.595,0.605,0.61]
def smooth(a,b,x):
  t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# atenuación del piso hacia los costados: el marmolado se apaga lejos del auto
side=np.clip(1-np.abs(xs-0.58)/0.48,0,1)**0.8
ink=np.array([13,10,8],np.float32)  # BGR de #080A0D
proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','24','-i','-',
  '-c:v','ffv1','-pix_fmt','bgr0','lossless.mkv'],stdin=subprocess.PIPE)
i=0
while True:
  ok,f=cap.read()
  if not ok: break
  t=i/24; i+=1
  f=f.astype(np.float32)
  f[20:92,0:120]=0  # tapar "45%"
  y0=np.interp(t,T,Y0)
  w=smooth(y0+0.005,y0+0.045,ys)  # 0 en el auto, 1 en el piso
  # neutralizar el tinte: llevar el piso hacia gris (luminancia)
  lum=(0.114*f[...,0]+0.587*f[...,1]+0.299*f[...,2])[...,None]
  f=f*(1-0.9*w[...,None])+lum*(0.9*w[...,None])
  # bajar 40 % la intensidad del reflejo y apagar el piso hacia los bordes
  gain=1-w*(0.4+0.45*(1-side))
  f=f*gain[...,None]
  # negro del video -> color exacto del fondo del sitio
  f=f*(1-ink/255)+ink
  proc.stdin.write(np.clip(f,0,255).astype(np.uint8).tobytes())
proc.stdin.close(); proc.wait(); print('frames',i)
