import { useEffect, useRef } from 'react';
import { HexCeiling, prefersReducedMotion, type HexCeilingOptions } from '../lib/hexCeiling';

interface Props {
  className?: string;
  options?: HexCeilingOptions;
  /** 'load' enciende al montar; 'view' enciende al entrar en pantalla */
  igniteOn?: 'load' | 'view';
  delay?: number;
  /** Rango de scroll (en px de la sección) que mueve la cámara */
  scrollTarget?: React.RefObject<HTMLElement | null>;
}

export function HexCeilingCanvas({ className, options, igniteOn = 'view', delay = 0, scrollTarget }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let hc: HexCeiling;
    try {
      hc = new HexCeiling(canvas, options);
    } catch {
      canvas.classList.add('hex-fallback');
      return;
    }
    const reduced = prefersReducedMotion();
    let timer = 0;
    const fire = () => {
      if (reduced) hc.lightAll();
      else timer = window.setTimeout(() => hc.ignite(), delay);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        hc.setVisible(entry.isIntersecting);
        if (entry.isIntersecting && igniteOn === 'view') fire();
      },
      { threshold: 0.15 },
    );
    io.observe(canvas);
    if (igniteOn === 'load') fire();

    const ro = new ResizeObserver(() => hc.resize());
    ro.observe(canvas);

    let ticking = false;
    const onScroll = () => {
      if (ticking || reduced) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const el = scrollTarget?.current ?? canvas;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        // progreso: 0 cuando la sección está centrada, -1..1 al entrar/salir
        const p = scrollTarget ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height))) : (vh / 2 - (r.top + r.height / 2)) / vh;
        hc.setScroll(scrollTarget ? p : Math.max(-0.6, Math.min(0.6, p)) * 0.5);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      hc.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
