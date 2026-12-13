import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/hexCeiling';
import { useQuote } from '../state/quote';
import { Arrow } from './icons';

interface Drop {
  x: number;
  y: number;
  r: number;
  v: number; // velocidad a lo largo de la pendiente (px/s)
  hold: number; // segundos antes de que una gota grande empiece a deslizar
  trail: number;
}

const BG = 'img/macro-paint-3d.webp';

/**
 * Gotas hidrofóbicas sobre pintura con tratamiento cerámico.
 * Cada gota refracta el fondo (como una lente convexa: imagen invertida y reducida),
 * tiene sombra de contacto, borde oscuro, cáustica inferior y reflejo especular.
 * Las gotas grandes se deslizan siguiendo la pendiente y absorben a las chicas.
 */
function useWater(ref: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduced = prefersReducedMotion();
    const img = new Image();
    img.src = BG;
    let W = 0;
    let H = 0;
    let k = 1;
    let drops: Drop[] = [];
    let raf = 0;
    let visible = false;
    let last = 0;
    let mergeT = 0;
    // pendiente de la carrocería en la foto: hacia abajo y apenas a la izquierda
    const dir = { x: -0.22, y: 0.975 };

    const spawn = (y?: number, small = false): Drop => {
      const r = small ? 1.6 + Math.random() * 2.2 : 2 + Math.pow(Math.random(), 2.4) * 13;
      return { x: Math.random() * W, y: y ?? Math.random() * H, r: r * k, v: 0, hold: 2 + Math.random() * 10, trail: 0 };
    };

    const setup = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.round(r.width * dpr);
      H = Math.round(r.height * dpr);
      c.width = W;
      c.height = H;
      k = (r.width / 520) * dpr;
      const n = Math.min(170, Math.round((r.width * r.height) / 1500));
      drops = [];
      let tries = 0;
      while (drops.length < n && tries++ < n * 20) {
        const d = spawn();
        if (!drops.some((o) => Math.hypot(o.x - d.x, o.y - d.y) < (o.r + d.r) * 1.15)) drops.push(d);
      }
      draw();
    };

    // fondo con encuadre "cover"
    const cover = () => {
      const s = Math.max(W / img.width, H / img.height);
      const w = img.width * s;
      const h = img.height * s;
      return { s, ox: (W - w) / 2, oy: (H - h) / 2, w, h };
    };

    const drawDrop = (d: Drop, cv: ReturnType<typeof cover>) => {
      const moving = d.v > 0;
      const rx = d.r;
      const ry = d.r * (moving ? 1.22 : 1);
      const ang = Math.atan2(dir.y, dir.x) - Math.PI / 2;
      // rastro húmedo de una gota que se desliza
      if (d.trail > 2) {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(ang);
        const g = ctx.createLinearGradient(0, -d.trail, 0, 0);
        g.addColorStop(0, 'rgba(160,200,220,0)');
        g.addColorStop(1, 'rgba(160,200,220,0.10)');
        ctx.fillStyle = g;
        ctx.fillRect(-rx * 0.55, -d.trail, rx * 1.1, d.trail);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(ang);
      // sombra de contacto (luz desde arriba)
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(rx * 0.12, ry * 0.28, rx * 1.02, ry * 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
      // lente: el entorno invertido y reducido dentro de la gota
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      ctx.rotate(-ang);
      const zoom = 0.32;
      const span = (rx * 2) / zoom;
      ctx.scale(-1, -1);
      const sx = (d.x - cv.ox) / cv.s;
      const sy = (d.y - cv.oy) / cv.s;
      const srcSpan = span / cv.s;
      ctx.drawImage(img, sx - srcSpan / 2, sy - srcSpan / 2, srcSpan, srcSpan, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
      // borde oscuro por refracción total + leve tinte frío
      const rim = ctx.createRadialGradient(0, -ry * 0.1, rx * 0.35, 0, 0, Math.max(rx, ry));
      rim.addColorStop(0, 'rgba(0,0,0,0)');
      rim.addColorStop(0.72, 'rgba(0,8,14,0.18)');
      rim.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // cáustica: la luz concentrada sale por el lado inferior
      const ca = ctx.createRadialGradient(0, ry * 0.55, 0, 0, ry * 0.55, rx * 0.7);
      ca.addColorStop(0, 'rgba(210,245,255,0.42)');
      ca.addColorStop(1, 'rgba(210,245,255,0)');
      ctx.fillStyle = ca;
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.5, rx * 0.62, ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      // reflejos especulares de las luces del estudio
      if (rx > 1.6 * k) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.34, -ry * 0.42, rx * 0.2, ry * 0.11, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(200,240,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(rx * 0.28, -ry * 0.5, rx * 0.08, ry * 0.05, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const draw = () => {
      if (!img.complete || !img.width) return;
      const cv = cover();
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, cv.ox, cv.oy, cv.w, cv.h);
      drops.sort((a, b) => a.y - b.y);
      for (const d of drops) drawDrop(d, cv);
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.hold -= dt;
        if (d.r > 7.5 * k && d.hold <= 0) {
          // aceleración suave, con freno por adherencia (tensión superficial)
          d.v = Math.min(70 * k, d.v + (d.r / k) * 4.2 * k * dt);
          if (Math.random() < 0.004) d.v *= 0.3; // se "engancha" un instante
        }
        if (d.v > 0) {
          d.x += dir.x * d.v * dt;
          d.y += dir.y * d.v * dt;
          d.trail = Math.min(90 * k, d.trail + d.v * dt * 0.7);
          // deja micro gotas detrás
          if (Math.random() < dt * 1.2 && drops.length < 220) {
            const t = spawn(d.y - d.r * 1.6, true);
            t.x = d.x - dir.x * d.r * 1.6 + (Math.random() - 0.5) * d.r;
            drops.push(t);
            d.r *= 0.985;
          }
          for (let j = 0; j < drops.length; j++) {
            if (j === i) continue;
            const o = drops[j];
            const dx = o.x - d.x;
            const dy = o.y - d.y;
            if (dx * dx + dy * dy < (d.r + o.r) * (d.r + o.r) * 0.8) {
              d.r = Math.min(16 * k, Math.sqrt(d.r * d.r + o.r * o.r * 0.9));
              drops.splice(j, 1);
              if (j < i) i--;
              break;
            }
          }
        } else if (Math.random() < dt * 0.04 && d.r < 9 * k) {
          d.r += 0.25 * k; // condensación lenta
        }
        if (d.y - d.r > H + 20) {
          drops.splice(i, 1);
          i--;
        }
      }
      // las gotas que se tocan se unen (tensión superficial)
      mergeT += dt;
      if (mergeT > 0.4) {
        mergeT = 0;
        for (let i = 0; i < drops.length; i++)
          for (let j = i + 1; j < drops.length; j++) {
            const a = drops[i];
            const b = drops[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.95) {
              const big = a.r >= b.r ? a : b;
              big.r = Math.min(16 * k, Math.sqrt(a.r * a.r + b.r * b.r));
              drops.splice(big === a ? j : i, 1);
              j = drops.length;
              i--;
              break;
            }
          }
      }
      // mantener la superficie poblada con gotas nuevas arriba
      while (drops.length < Math.min(170, (W * H) / (1500 * Math.min(window.devicePixelRatio || 1, 2) ** 2))) {
        drops.push(spawn(-10 * k - Math.random() * H * 0.2));
      }
      draw();
      if (visible) raf = requestAnimationFrame(step);
    };

    img.onload = () => {
      setup();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduced && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(c);
    let rw = 0;
    const ro = new ResizeObserver(() => {
      const w = c.clientWidth;
      if (Math.abs(w - rw) > 30) {
        rw = w;
        if (img.complete && img.width) setup();
      }
    });
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [ref]);
}

export function Ceramic() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { requestQuote } = useQuote();
  useWater(canvas);

  return (
    <section className="section cer" id="ceramico" aria-labelledby="cer-title">
      <div className="wrap cer-grid">
        <div className="cer-visual" data-hide-bar>
          <img src={BG} alt="" aria-hidden="true" loading="lazy" width={960} height={1200} />
          <canvas ref={canvas} role="img" aria-label="Gotas de agua que se forman y se deslizan sobre pintura negra brillante" />
          <span className="cer-tag">Efecto hidrofóbico · animación ilustrativa</span>
        </div>
        <div className="cer-text reveal">
          <p className="eyebrow">Tratamiento cerámico</p>
          <h2 className="display h2" id="cer-title">
            El brillo se ve. La protección se siente.
          </h2>
          <p className="lead" style={{ marginTop: '1.4rem' }}>
            Un tratamiento cerámico brinda una protección extra de máxima calidad a la pintura y busca resguardar las características originales de fábrica. Siempre es mejor prevenir que curar.
          </p>
          <div className="facts">
            <div className="fact">
              <b>SiO₂</b>
              <p>
                <strong>Compuestos basados en óxido de silicio.</strong> Se colocan en toda la superficie del vehículo y se dejan curar el tiempo requerido.
              </p>
            </div>
            <div className="fact">
              <b>1–3</b>
              <p>
                <strong>Años de protección, según el catálogo.</strong> Los selladores ofrecen protección por hasta 6 meses, 1 año o hasta 3 años, dependiendo del producto.
              </p>
            </div>
            <div className="fact">
              <b>+</b>
              <p>
                <strong>No solo la pintura.</strong> También se pueden aplicar selladores cerámicos en ruedas, plásticos, faros, cueros, vidrios e inclusive motores.
              </p>
            </div>
          </div>
          <div className="hero-ctas">
            <button className="btn btn-primary" onClick={() => requestQuote('tratamiento-ceramico')}>
              Cotizar tratamiento cerámico <Arrow />
            </button>
            <button className="btn btn-ghost" onClick={() => requestQuote('ceramico-0km')}>
              Tengo un 0 km
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
