import { Studio, type Shot } from '../src/three/studio';
const p = new URLSearchParams(location.search);
const c = document.getElementById('c') as HTMLCanvasElement;
c.style.width = (p.get('w') ?? '1200') + 'px';
c.style.height = (p.get('h') ?? '800') + 'px';
const live = p.get('live') === '1';
const s = new Studio(c, { still: !live, alpha: !!p.get('layer'), modelUrl: p.get('model') ?? '/tools/car.glb' });
(window as any).studio = s;
s.load().then(() => {
  (window as any).ready = true;
  if (live) s.play();
  else {
    const shot = (p.get('shot') ?? 'hero') as Shot;
    if (p.get('layer')) s.layerPass(shot, p.get('layer') as 'car' | 'mirror');
    else if (p.get('mask') === '1') s.maskPass(shot);
    else s.still(shot);
  }
});
