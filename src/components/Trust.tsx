import { useEffect, useRef, useState } from 'react';
import { trust } from '../data/contact';
import { googleProfile, reviews, type Review } from '../data/reviews';
import { prefersReducedMotion } from '../lib/hexCeiling';
import { Arrow, Star } from './icons';

/** Contador que sube hasta el valor cuando entra en pantalla */
function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(prefersReducedMotion() ? to : 0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = ref.current!;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1600);
          setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);
  return <span ref={ref}>{n}</span>;
}

const Stars = ({ value = 5, size = 16 }: { value?: number; size?: number }) => (
  <span className="tr-stars" aria-label={`${value} de 5 estrellas`}>
    {Array.from({ length: 5 }, (_, i) => (
      <span key={i} style={{ opacity: i < Math.round(value) ? 1 : 0.25 }}>
        <Star size={size} />
      </span>
    ))}
  </span>
);

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

const GoogleG = () => (
  <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

function ReviewCard({ r, hidden }: { r: Review; hidden?: boolean }) {
  return (
    <a className="rv-card" href={googleProfile.url} target="_blank" rel="noopener noreferrer" tabIndex={hidden ? -1 : 0} aria-label={`Reseña de ${r.author} en Google, 5 estrellas. Abrir el perfil de Dr Detail en Google`}>
      <span className="rv-top">
        <span className="rv-avatar" aria-hidden="true">
          {initials(r.author)}
        </span>
        <span className="rv-who">
          <strong>{r.author}</strong>
          <span className="rv-gold">
            <Stars value={r.rating} size={13} />
          </span>
        </span>
      </span>
      <span className="rv-text">“{r.text}”</span>
      <span className="rv-foot">
        <GoogleG /> Reseña publicada en Google{r.excerpt ? ' · extracto' : ''}
      </span>
    </a>
  );
}

/** Cinta continua de reseñas: avanza sola, se pausa al interactuar y se puede arrastrar */
function ReviewsMarquee({ items }: { items: Review[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vp = viewport.current!;
    const tr = track.current!;
    const reduced = prefersReducedMotion();
    let x = 0;
    let raf = 0;
    let last = performance.now();
    let paused = false;
    let resumeAt = 0;
    let drag: { x0: number; start: number } | null = null;
    let moved = false;
    const half = () => tr.scrollWidth / 2;
    const apply = () => {
      const h = half();
      if (h > 0) x = ((x % h) + h) % h;
      tr.style.transform = `translate3d(${-x}px,0,0)`;
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused && !drag && now > resumeAt && !reduced) {
        x += 34 * dt;
        apply();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const pause = () => (paused = true);
    const play = () => {
      paused = false;
      resumeAt = performance.now() + 600;
    };
    const down = (e: PointerEvent) => {
      drag = { x0: e.clientX, start: x };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x0) > 6) {
        if (!moved) vp.setPointerCapture(e.pointerId);
        moved = true;
      }
      x = drag.start - (e.clientX - drag.x0);
      apply();
    };
    const up = () => {
      drag = null;
      resumeAt = performance.now() + 3000;
    };
    vp.addEventListener('mouseenter', pause);
    vp.addEventListener('mouseleave', play);
    vp.addEventListener('focusin', pause);
    vp.addEventListener('focusout', play);
    vp.addEventListener('pointerdown', down);
    vp.addEventListener('pointermove', move);
    vp.addEventListener('pointerup', up);
    vp.addEventListener('pointercancel', up);
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        moved = false;
      }
    };
    vp.addEventListener('click', click, true);
    return () => {
      vp.removeEventListener('click', click, true);
      cancelAnimationFrame(raf);
      vp.removeEventListener('mouseenter', pause);
      vp.removeEventListener('mouseleave', play);
      vp.removeEventListener('focusin', pause);
      vp.removeEventListener('focusout', play);
      vp.removeEventListener('pointerdown', down);
      vp.removeEventListener('pointermove', move);
      vp.removeEventListener('pointerup', up);
      vp.removeEventListener('pointercancel', up);
    };
  }, [items]);

  return (
    <div className="rv-viewport" ref={viewport} role="region" aria-label="Reseñas de clientes en Google" tabIndex={0}>
      <div className="rv-track" ref={track}>
        {[...items, ...items].map((r, i) => (
          <div key={i} className="rv-slot" aria-hidden={i >= items.length}>
            <ReviewCard r={r} hidden={i >= items.length} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Trust() {
  const hasRating = googleProfile.rating != null && googleProfile.count != null;
  return (
    <section className="section trust" id="confianza" aria-labelledby="trust-title">
      <div className="wrap">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Reseñas en Google</p>
            <h2 className="display h2" id="trust-title">
              Los resultados hablan por nosotros.
            </h2>
          </div>
          <p className="lead">Experiencias reales de quienes confiaron en Dr Detail.</p>
        </div>

        <div className="tr-band reveal">
          <div className="tr-stat">
            <span className="tr-big">
              +<Counter to={trust.customers} />
            </span>
            <span className="tr-cap">Clientes satisfechos</span>
          </div>
          <div className="tr-stat">
            {hasRating ? (
              <span className="tr-big">{googleProfile.rating!.toLocaleString('es-AR', { minimumFractionDigits: 1 })}</span>
            ) : (
              <span className="rv-gold">
                <Stars size={22} />
              </span>
            )}
            <span className="tr-cap">
              {hasRating ? `${googleProfile.count} reseñas en Google` : 'Opiniones de clientes en Google'}
            </span>
          </div>
          <div className="tr-stat">
            <span className="tr-big tr-word">NASIOL</span>
            <span className="tr-cap">Partner de la marca</span>
          </div>
        </div>

        {reviews.length > 0 && (
          <div className="rv-wrap">
            <ReviewsMarquee items={reviews} />
            <p className="fine rv-note">Selección de reseñas publicadas en Google por nuestros clientes, transcriptas textualmente. No es un feed en vivo.</p>
          </div>
        )}

        {googleProfile.url && (
          <a className="btn btn-ghost tr-cta" href={googleProfile.url} target="_blank" rel="noopener noreferrer">
            Ver todas las reseñas en Google <Arrow />
          </a>
        )}
      </div>
    </section>
  );
}
