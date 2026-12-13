import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/hexCeiling';
import { useQuote } from '../state/quote';
import { Arrow, Hand, Info } from './icons';

const IMG_W = 1320;
const IMG_H = 710;
const DONE_AT = 88;

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => (i.decode ? i.decode().catch(() => undefined) : Promise.resolve()).then(() => res(i));
    i.onerror = rej;
    i.src = src;
  });

/**
 * "Limpiá el auto vos mismo": la versión sucia se borra con un pincel suave y deja
 * ver la versión detallada del mismo render (misma cámara, misma luz).
 */
export function CleanReveal() {
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);
  const api = useRef<{ complete: () => void; reset: () => void } | null>(null);
  const { requestQuote } = useQuote();

  useEffect(() => {
    const el = stage.current!;
    const cv = view.current!;
    const fc = fx.current!;
    const ctx = cv.getContext('2d')!;
    const fctx = fc.getContext('2d')!;
    const reduced = prefersReducedMotion();
    const mask = document.createElement('canvas');
    const mctx = mask.getContext('2d')!;
    const probe = document.createElement('canvas');
    probe.width = 75;
    probe.height = 60;
    const pctx = probe.getContext('2d', { willReadFrequently: true })!;
    let dirty: HTMLImageElement | null = null;
    let carMask: HTMLImageElement | null = null;
    let carPix: Uint8Array | null = null;
    let carCount = 1;
    let W = 0;
    let H = 0;
    let raf = 0;
    let lastTouch = 0;
    let finishing = -1;
    let finished = false;
    let disposed = false;

    const size = () => {
      const r = el.getBoundingClientRect();
      const k = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.min(IMG_W, Math.round(r.width * k));
      const nh = Math.round((nw * IMG_H) / IMG_W);
      if (nw === W) return;
      // conservar lo ya limpiado al cambiar de tamaño
      const old = W ? (() => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        c.getContext('2d')!.drawImage(mask, 0, 0);
        return c;
      })() : null;
      W = nw;
      H = nh;
      for (const c of [cv, fc, mask]) {
        c.width = W;
        c.height = H;
      }
      if (old) mctx.drawImage(old, 0, 0, W, H);
      draw();
    };

    const draw = () => {
      if (!dirty) return;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(dirty, 0, 0, W, H);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    };

    const brushR = () => W * 0.05;

    const dab = (x: number, y: number, strength = 0.55) => {
      const r = brushR();
      const g = mctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${strength})`);
      g.addColorStop(0.55, `rgba(255,255,255,${strength * 0.75})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      mctx.fillStyle = g;
      mctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const stroke = (x0: number, y0: number, x1: number, y1: number, strength?: number) => {
      const d = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.max(1, Math.ceil(d / (brushR() * 0.22)));
      for (let i = 1; i <= n; i++) dab(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, strength);
      lastTouch = performance.now();
      draw();
      kick();
    };

    let lastProbe = 0;
    const measure = (force = false) => {
      if (!carPix || finished) return;
      const now = performance.now();
      if (!force && now - lastProbe < 180) return;
      lastProbe = now;
      pctx.clearRect(0, 0, 75, 60);
      pctx.drawImage(mask, 0, 0, 75, 60);
      const d = pctx.getImageData(0, 0, 75, 60).data;
      let clean = 0;
      for (let i = 0; i < carPix.length; i++) if (carPix[i] && d[i * 4 + 3] > 150) clean++;
      const p = Math.min(100, Math.round((clean / carCount) * 100));
      setPct(p);
      if (p >= DONE_AT) complete();
    };

    // Reflejo que recorre la pintura recién limpiada
    const drawFx = (now: number) => {
      fctx.globalCompositeOperation = 'source-over';
      fctx.clearRect(0, 0, W, H);
      if (!carMask) return false;
      let band = -1;
      let width = 0.12;
      let alpha = 0.3; // brillo del reflejo móvil (suave, sin efecto cromado)
      if (finishing >= 0) {
        // reflejo cinematográfico lento sobre la pintura ya pulida
        const s = (now - finishing) / 2400;
        if (s > 1) {
          finishing = -1;
          return false;
        }
        const e = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
        band = -0.25 + 1.5 * e;
        width = 0.16;
        alpha = 0.32 * Math.sin(Math.PI * s);
      } else if (now - lastTouch < 3500 && !reduced) {
        band = ((now / 2600) % 1) * 1.6 - 0.3;
      } else return false;
      const x = band * W;
      const g = fctx.createLinearGradient(x - W * width, 0, x + W * width, H * 0.35);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, `rgba(200,240,255,${alpha * 0.5})`);
      g.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.55, `rgba(200,240,255,${alpha * 0.5})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      fctx.fillStyle = g;
      fctx.fillRect(0, 0, W, H);
      fctx.globalCompositeOperation = 'destination-in';
      fctx.drawImage(mask, 0, 0);
      fctx.drawImage(carMask, 0, 0, W, H);
      return true;
    };

    const loop = (now: number) => {
      raf = 0;
      if (finishing >= 0) {
        // llenado suave final de la máscara
        const s = Math.min(1, (now - finishing) / 700);
        mctx.fillStyle = `rgba(255,255,255,${0.08 + s * 0.3})`;
        mctx.fillRect(0, 0, W, H);
        draw();
      }
      const more = drawFx(now);
      if (more || finishing >= 0) kick();
    };
    const kick = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(loop);
    };

    const complete = () => {
      if (finished) return;
      finished = true;
      setPct(100);
      setDone(true);
      if (reduced) {
        mctx.fillStyle = '#fff';
        mctx.fillRect(0, 0, W, H);
        draw();
        return;
      }
      finishing = performance.now();
      kick();
    };

    const reset = () => {
      finished = false;
      finishing = -1;
      mctx.clearRect(0, 0, W, H);
      fctx.clearRect(0, 0, W, H);
      setPct(0);
      setDone(false);
      draw();
    };
    api.current = { complete, reset };

    // Puntero / touch con posición exacta y trazos continuos
    let down = false;
    let last: [number, number] | null = null;
    const toCanvas = (cx: number, cy: number): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H];
    };
    const moveRing = (e: PointerEvent, show: boolean) => {
      const rg = ring.current;
      if (!rg) return;
      const r = el.getBoundingClientRect();
      rg.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
      rg.style.width = rg.style.height = `${(brushR() / W) * r.width * 2}px`;
      rg.classList.toggle('on', show);
    };
    const onDown = (e: PointerEvent) => {
      if (!dirty || finished) return;
      down = true;
      el.setPointerCapture(e.pointerId);
      last = toCanvas(e.clientX, e.clientY);
      dab(...last);
      draw();
      moveRing(e, true);
    };
    const onMove = (e: PointerEvent) => {
      moveRing(e, down || e.pointerType === 'mouse');
      if (!down || !last) return;
      const evs = e.getCoalescedEvents?.() ?? [e];
      for (const ev of evs.length ? evs : [e]) {
        const p = toCanvas(ev.clientX, ev.clientY);
        stroke(last[0], last[1], p[0], p[1]);
        last = p;
      }
      measure();
    };
    const onUp = (e: PointerEvent) => {
      down = false;
      last = null;
      moveRing(e, e.pointerType === 'mouse');
      measure(true);
    };
    const onLeave = () => ring.current?.classList.remove('on');
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);

    // Indicación automática: el anillo recorre el capot en "S" para mostrar el gesto,
    // pero NO limpia nada (la pintura limpia solo aparece cuando la persona interactúa)
    let previewed = false;
    const preview = () => {
      if (previewed || reduced || finished) return;
      previewed = true;
      const pts = [
        [0.12, 0.33],
        [0.26, 0.27],
        [0.42, 0.33],
        [0.34, 0.45],
        [0.2, 0.47],
      ];
      const start = performance.now();
      const dur = 1700;
      const rg = ring.current;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        const f = t * (pts.length - 1);
        const i = Math.min(pts.length - 2, Math.floor(f));
        const k = f - i;
        const x = (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k) * W;
        const y = (pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k) * H;
        if (rg && !down) {
          const r = el.getBoundingClientRect();
          rg.style.transform = `translate(${(x / W) * r.width}px, ${(y / H) * r.height}px)`;
          rg.style.width = rg.style.height = `${(brushR() / W) * r.width * 2}px`;
          rg.classList.toggle('on', t < 1);
        }
        if (t < 1 && !disposed && !down && !finished) requestAnimationFrame(step);
        else if (!down) rg?.classList.remove('on');
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && ready()) window.setTimeout(preview, 500);
      },
      { threshold: 0.6 },
    );
    const ready = () => !!dirty;

    // Se precargan y decodifican las tres imágenes; la escena recién se muestra
    // cuando la versión sucia ya está pintada en el canvas (nunca se ve la limpia antes).
    Promise.all([loadImg('img/limpieza/dirty.webp'), loadImg('img/limpieza/mask.png'), loadImg('img/limpieza/clean.webp')])
      .then(([d, m]) => {
        if (disposed) return;
        dirty = d;
        carMask = m;
        // píxeles que pertenecen al auto (para medir el progreso solo sobre él)
        pctx.drawImage(m, 0, 0, 75, 60);
        const md = pctx.getImageData(0, 0, 75, 60).data;
        carPix = new Uint8Array(75 * 60);
        carCount = 0;
        for (let i = 0; i < carPix.length; i++) {
          carPix[i] = md[i * 4 + 3] > 128 ? 1 : 0;
          carCount += carPix[i];
        }
        carCount = Math.max(1, carCount);
        size();
        draw();
        setReady(true);
        io.observe(el);
      })
      .catch(() => {
        // si la versión sucia no carga, la escena queda oculta (sin destello de la limpia)
      });

    const ro = new ResizeObserver(size);
    ro.observe(el);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section className="clean-sec" id="transformacion" aria-labelledby="clean-title">
      <div className="wrap clean-head">
        <p className="eyebrow">Experiencia interactiva</p>
        <h2 className="display h2" id="clean-title">
          La diferencia está en cada detalle.
        </h2>
        <p className="clean-lead">
          <Hand size={18} /> Deslizá el dedo sobre el vehículo y descubrí la transformación.
        </p>
      </div>
      <div
        className={`clean-stage ${ready ? 'ready' : ''} ${done ? 'done' : ''}`}
        ref={stage}
        role="img"
        aria-label="Simulación interactiva: un auto negro cubierto de polvo y barro que se limpia al deslizar el dedo o el mouse"
        data-hide-bar
      >
        <img src="img/limpieza/clean.webp" alt="" width={IMG_W} height={IMG_H} decoding="async" draggable={false} />
        <canvas ref={view} aria-hidden="true" />
        <canvas ref={fx} className="clean-fx" aria-hidden="true" />
        <div className="clean-ring" ref={ring} aria-hidden="true" />
      </div>
      <div className="wrap clean-hud">
        <div className="clean-meter" aria-live="polite">
          <span className="clean-num">{pct}%</span>
          <span className="clean-track">
            <span style={{ width: `${pct}%` }} />
          </span>
          <span className="clean-label">{done ? 'Acabado detallado' : pct > 0 ? 'Limpiando' : 'Sin limpiar'}</span>
        </div>
        <div className="clean-actions">
          <button className="clean-btn" onClick={() => api.current?.complete()} disabled={done}>
            Limpiar por completo
          </button>
          <span className="clean-sep" aria-hidden="true" />
          <button className="clean-btn" onClick={() => api.current?.reset()} disabled={pct === 0}>
            Volver a empezar
          </button>
        </div>
        {done && (
          <div className="clean-cta">
            <button className="btn btn-primary" onClick={() => requestQuote()}>
              Quiero este resultado en mi vehículo <Arrow />
            </button>
          </div>
        )}
        <p className="fine clean-note">
          <Info size={14} /> Transformación digital ilustrativa sobre un vehículo de concepto en 3D. No es un resultado real de un cliente.
        </p>
      </div>
    </section>
  );
}
