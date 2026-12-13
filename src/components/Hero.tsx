import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HexCeilingCanvas } from './HexCeilingCanvas';
import { HeroArrival } from './HeroArrival';
import { prefersReducedMotion } from '../lib/hexCeiling';
import { useQuote } from '../state/quote';
import { contact } from '../data/contact';
import { Arrow } from './icons';

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const { requestQuote } = useQuote();

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    // en celulares el texto aparece de inmediato (sin esperar la intro)
    const mobileComp = window.matchMedia('(max-width: 900px) and (orientation: portrait)').matches;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      if (mobileComp) {
        tl.fromTo('.hero-glint', { backgroundPosition: '130% 0', opacity: 0 }, { backgroundPosition: '-30% 0', opacity: 1, duration: 2.6, ease: 'power2.inOut' }, 2.0);
      } else {
        tl.fromTo('.hero-glint', { backgroundPosition: '130% 0', opacity: 0 }, { backgroundPosition: '-30% 0', opacity: 1, duration: 2.6, ease: 'power2.inOut' }, 2.0)
        .from('.hero-kicker > *', { opacity: 0, y: 12, stagger: 0.08, duration: 0.7 }, 2.2)
        .from('.hero h1 .line > span', { yPercent: 115, duration: 1.1, stagger: 0.12, ease: 'expo.out' }, 2.35)
        .from('.hero-sub', { opacity: 0, y: 18, duration: 0.9 }, 2.9)
        .from('.hero-ctas > *', { opacity: 0, y: 18, stagger: 0.1, duration: 0.8 }, 3.05)
          .from('.hero-meta, .scroll-cue', { opacity: 0, duration: 1 }, 3.3);
      }

      // Reflejo de luz periódico que recorre el piso brillante del estudio
      gsap.to('.hero-glint', {
        keyframes: [{ backgroundPosition: '130% 0', duration: 0 }, { backgroundPosition: '-30% 0', duration: 3.2, ease: 'power2.inOut' }],
        repeat: -1,
        repeatDelay: 5,
        delay: 7,
      });

      // Respuesta al scroll
      gsap.to('.hero-content', {
        yPercent: -18,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="inicio" ref={root} aria-labelledby="hero-title">
      <HexCeilingCanvas
        className="hero-ceiling"
        igniteOn="load"
        delay={250}
        scrollTarget={root}
        options={{ igniteDuration: 2.3, vanishX: 0.64, horizon: 0.5, walls: false }}
      />
      <HeroArrival />
      <div className="hero-glint" aria-hidden="true" />
      <div className="hero-vignette" aria-hidden="true" />
      <div className="hero-content wrap">
        <div className="hero-kicker">
          <span>{contact.city}</span>
          <span className="dot" aria-hidden="true" />
          <span>Estética automotriz premium</span>
        </div>
        <h1 className="display" id="hero-title">
          <span className="line">
            <span>La perfección</span>
          </span>
          <span className="line">
            <span>está en los</span>
          </span>
          <span className="line">
            <span className="accent">detalles.</span>
          </span>
        </h1>
        <p className="hero-sub">Estética automotriz premium en Bahía Blanca. Restauramos, protegemos y realzamos cada detalle de tu vehículo.</p>
        <div className="hero-ctas">
          <button className="btn btn-primary" onClick={() => requestQuote()}>
            Solicitá tu presupuesto <Arrow />
          </button>
          <a className="btn btn-ghost" href="#servicios">
            Explorá nuestros servicios
          </a>
        </div>
      </div>
      <div className="hero-meta" aria-hidden="true">
        <div>
          <strong>+300</strong> clientes satisfechos
        </div>
        <div>
          <strong>NASIOL</strong> Partner
        </div>
      </div>
      <div className="scroll-cue" aria-hidden="true" />
    </section>
  );
}
