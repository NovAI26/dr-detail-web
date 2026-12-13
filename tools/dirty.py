import cv2, numpy as np
rng=np.random.default_rng(7)
clean=cv2.imread('tools/out/clean.png')[:,:,:3].astype(np.float32)/255
m=cv2.imread('tools/out/mask.png')[:,:,:3].astype(np.float32)/255
H,W=clean.shape[:2]
b,g,r=m[...,0],m[...,1],m[...,2]
paint=((r>0.5)&(g<0.3)&(b<0.3)).astype(np.float32)
glass=((g>0.5)&(r<0.3)).astype(np.float32)
wheel=((b>0.5)&(r<0.3)&(g<0.3)).astype(np.float32)
light=((r>0.8)&(g>0.8)&(b>0.8)).astype(np.float32)
car=((m.sum(2))>0.15).astype(np.float32)
other=np.clip(car-paint-glass-wheel-light,0,1)
def feather(x,s=0.8): return cv2.GaussianBlur(x,(0,0),s)
paint,glass,wheel,light,other,car=[feather(x) for x in (paint,glass,wheel,light,other,car)]

def fbm(scale,oct=5,seed=0):
  rr=np.random.default_rng(seed); out=np.zeros((H,W),np.float32); amp=1; tot=0
  for o in range(oct):
    sh=(max(2,int(H/scale*2**o)),max(2,int(W/scale*2**o)))
    n=rr.random(sh).astype(np.float32)
    out+=cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC)*amp; tot+=amp; amp*=0.5
  out/=tot; return (out-out.min())/(out.max()-out.min())

# altura relativa dentro del auto por columna (0 arriba, 1 abajo)
ys=np.arange(H)[:,None].astype(np.float32)
cm=car>0.5
top=np.where(cm.any(0),cm.argmax(0),H).astype(np.float32)
bot=np.where(cm.any(0),H-1-cm[::-1].argmax(0),0).astype(np.float32)
top=cv2.GaussianBlur(top[None,:],(0,0),25)[0]; bot=cv2.GaussianBlur(bot[None,:],(0,0),25)[0]
v=np.clip((ys-top[None,:])/np.maximum(1,(bot-top)[None,:]),0,1)

# 1) pintura opaca: reflejos apagados y velados
blur=cv2.GaussianBlur(clean,(0,0),5)
lum=clean.mean(2,keepdims=True)
dull=clean*0.22+blur*0.3
dust_col=np.array([0.33,0.37,0.41],np.float32)  # BGR: polvo gris-beige
dust_amt=0.26+0.24*fbm(260,5,1)+0.2*v**1.5
dirty=clean.copy()
P=paint[...,None]
dirty=dirty*(1-P)+P*(dull*(1-dust_amt[...,None])+dust_col*dust_amt[...,None]*(0.55+0.45*fbm(40,4,2))[...,None])

# 2) vidrios con película de polvo y vetas
streak=cv2.resize(rng.random((8,W//6)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
gl_amt=0.26+0.2*fbm(120,4,3)+0.1*streak
Gm=glass[...,None]
dirty=dirty*(1-Gm)+Gm*(cv2.GaussianBlur(clean,(0,0),3)*(1-gl_amt[...,None])+np.array([0.42,0.45,0.47],np.float32)*gl_amt[...,None])

# 3) ruedas con polvo de freno y barro
Wm=wheel[...,None]
bd=0.32+0.25*fbm(60,4,4)
dirty=dirty*(1-Wm)+Wm*(clean*0.75*(1-bd[...,None])+np.array([0.16,0.19,0.22],np.float32)*bd[...,None])

# 4) ópticas y resto: velo
L=(light+other)[...,None]
dirty=dirty*(1-L)+L*(cv2.GaussianBlur(clean,(0,0),2)*0.55+np.array([0.30,0.33,0.36],np.float32)*0.35)

# 5) barro seco en la parte baja: espesor + relieve
mudn=fbm(90,6,5)
spl=fbm(14,3,6)
thick=np.clip((mudn*0.8+spl*0.45) - (1.42-1.05*v**2.4),0,1)
thick+=np.clip(spl-0.86,0,1)*3.0*(v>0.5)  # salpicaduras

# salpicaduras proyectadas por las ruedas sobre los paneles cercanos
nlab,lab,stats,cents=cv2.connectedComponentsWithStats((wheel>0.5).astype(np.uint8))
spray=np.zeros((H,W),np.float32)
for i in range(1,nlab):
  x,y,w,h,area=stats[i]
  if area<2000: continue
  cx,cy=cents[i]; R=max(w,h)/2
  for k in range(380):
    ang=rng.uniform(-np.pi*0.95,-np.pi*0.05)  # arco superior
    d=R*rng.uniform(0.95,1.75)**1.0
    px=int(cx+np.cos(ang)*d*1.15); py=int(cy+np.sin(ang)*d*0.9)
    if 0<=px<W and 0<=py<H:
      rr=rng.uniform(0.5,1.8)*(1.7-d/R*0.6)
      cv2.circle(spray,(px,py),max(1,int(rr)),float(rng.uniform(0.5,1)),-1,cv2.LINE_AA)
k=np.zeros((9,9),np.float32); cv2.line(k,(1,7),(7,1),1.0,1); k/=k.sum()
spray=cv2.filter2D(spray,-1,k)*1.8
spray=cv2.GaussianBlur(spray,(0,0),0.5)*np.clip(paint+other,0,1)
thick=np.clip(thick*2.2+spray*0.55,0,1)*car
thick=np.maximum(thick, np.clip(fbm(50,5,8)*1.4-0.75,0,1)*wheel*0.8)
thick=cv2.GaussianBlur(thick,(0,0),0.8)
mud_col=np.array([0.20,0.27,0.34],np.float32)*(0.75+0.5*fbm(25,3,9))[...,None]  # marrón (BGR)
gy=cv2.Sobel(thick,cv2.CV_32F,0,1,ksize=3); gx=cv2.Sobel(thick,cv2.CV_32F,1,0,ksize=3)
shade=np.clip(1-0.9*gy-0.3*gx,0.55,1.5)[...,None]
a=np.clip(thick*1.05,0,0.88)[...,None]
dirty=dirty*(1-a)+mud_col*shade*a
# borde seco más claro del barro
edge=np.clip(cv2.GaussianBlur(thick,(0,0),2)-thick,0,1)*3
dirty+=edge[...,None]*np.array([0.10,0.12,0.13],np.float32)*car[...,None]

# 6) manchas de agua (anillos minerales) en pintura y vidrio
st=np.zeros((H,W),np.float32)
area=(paint+glass)>0.5
pts=np.argwhere(area)
for k in range(240):
  y,x=pts[rng.integers(len(pts))]
  rad=int(rng.uniform(3,13)); ax=(rad,int(rad*rng.uniform(0.7,1.1)))
  cv2.ellipse(st,(int(x),int(y)),ax,rng.uniform(0,180),0,360,float(rng.uniform(0.35,0.8)),1,cv2.LINE_AA)
  if rng.random()<0.4: cv2.ellipse(st,(int(x),int(y)),(max(1,rad//2),max(1,rad//2)),0,0,360,0.25,-1,cv2.LINE_AA)
st=cv2.GaussianBlur(st,(0,0),0.7)*(paint+glass)*(0.5+0.5*(1-v))
dirty+=st[...,None]*np.array([0.30,0.31,0.30],np.float32)*0.38

# 7) grano fino
gr=(rng.random((H,W)).astype(np.float32)-0.5)*0.035*car
dirty+=gr[...,None]
dirty=np.clip(dirty,0,1)
cv2.imwrite('tools/out/dirty.png',(dirty*255).astype(np.uint8))
cv2.imwrite('tools/out/carmask.png',(np.clip(car,0,1)*255).astype(np.uint8))
print('ok')
