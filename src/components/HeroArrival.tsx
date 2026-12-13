import { useEffect, useRef, useState } from 'react';
import { heroArrival } from '../data/heroArrival';
import { prefersReducedMotion } from '../lib/hexCeiling';

/**
 * Reproduce una sola vez la llegada del auto y se queda en el último cuadro.
 * Con "reducir movimiento", ahorro de datos o si el navegador no puede
 * reproducirlo (por ejemplo, modo de bajo consumo en iPhone), muestra el cuadro final.
 */
export function HeroArrival() {
  const { mp4, webm, finalFrame, poster, delay } = heroArrival;
  // composición dedicada para celulares y tablets en vertical
  const [mobileComp] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 900px) and (orientation: portrait)').matches);
  const hasVideo = !!(mp4 || webm);
  const [still, setStill] = useState(false);
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const clip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!hasVideo || prefersReducedMotion() || nav.connection?.saveData) {
      setStill(true);
      return;
    }
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    // En escritorio, el auto arranca alineado con el punto de fuga del techo (64 % / 50 %)
    // y la toma se desliza a su encuadre final antes de estacionar. Solo traslación: sin escalar.
    let raf = 0;
    const el = clip.current;
    const hero = el?.closest('.hero') as HTMLElement | null;
    let delta = { x: 0, y: 0 };
    const measure = () => {
      if (!el || !hero || hero.clientWidth <= 900) return (delta = { x: 0, y: 0 });
      const prev = el.style.transform;
      el.style.transform = 'none';
      const h = hero.getBoundingClientRect();
      const c = el.getBoundingClientRect();
      el.style.transform = prev;
      const ax = c.left + c.width * 0.62; // punto de llegada del auto en el video
      const ay = c.top + c.height * 0.43;
      delta = { x: (h.left + h.width * 0.64 - ax) * 0.7, y: (h.top + h.height * 0.5 - ay) * 0.7 };
    };
    const ease = (x: number) => {
      const k = Math.min(1, Math.max(0, (x - 0.6) / 3.7));
      return k * k * (3 - 2 * k);
    };
    const track = () => {
      const k = ease(v.currentTime);
      if (el) el.style.transform = `translate3d(${(delta.x * (1 - k)).toFixed(1)}px, ${(delta.y * (1 - k)).toFixed(1)}px, 0)`;
      if (k < 1 && !v.ended) raf = requestAnimationFrame(track);
    };
    measure();
    if (el) el.style.transform = `translate3d(${delta.x}px, ${delta.y}px, 0)`;
    const t = window.setTimeout(() => {
      if (mobileComp && !v.paused) {
        setShown(true);
        return;
      }
      v.play()
        .then(() => {
          setShown(true);
          raf = requestAnimationFrame(track);
        })
        .catch(() => {
          if (el) el.style.transform = '';
          setStill(true);
        });
    }, delay);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [hasVideo, delay, mobileComp]);

  if (!hasVideo && !finalFrame) return null;

  return (
    <div className="hero-arrival" aria-hidden="true">
      <div ref={clip} className={`hero-arrival-clip ${shown || still || mobileComp ? 'on' : ''}`}>
        {still ? (
          finalFrame && <img src={finalFrame} alt="" decoding="async" width={1280} height={720} />
        ) : (
          <video
            ref={ref}
            muted
            playsInline
            autoPlay={mobileComp}
            preload="auto"
            poster={mobileComp && poster ? poster : undefined}
            disablePictureInPicture
            disableRemotePlayback
            onError={() => setStill(true)}
          >
            {webm && <source src={webm} type="video/webm" />}
            {mp4 && <source src={mp4} type="video/mp4" />}
          </video>
        )}
      </div>
    </div>
  );
}
