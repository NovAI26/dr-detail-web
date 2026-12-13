import { useEffect, useState } from 'react';
import { contact, whatsappLink } from '../data/contact';
import { instagramPhotos } from '../data/gallery';
import { services } from '../data/services';
import { useQuote } from '../state/quote';
import { HexCeilingCanvas } from './HexCeilingCanvas';
import { Lightbox } from './Lightbox';
import { Arrow, Check, Instagram, Mail, Pin, WhatsApp } from './icons';

/** Activa la clase .in en los elementos .reveal al entrar en pantalla. */
export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export function Ticker() {
  const names = services.map((s) => s.name);
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[...names, ...names].map((n, i) => (
          <span key={i}>{n}</span>
        ))}
      </div>
    </div>
  );
}

/** Franja de transición con el techo de luces encendiéndose al aparecer. */
export function HexStrip() {
  return (
    <div className="hex-strip" aria-hidden="true">
      <HexCeilingCanvas options={{ pitch: 0.5, horizon: 1.25, reflection: 0, walls: false, cols: 14, rows: 18, igniteDuration: 1.6 }} igniteOn="view" />
    </div>
  );
}

export function InstagramSection() {
  const [lb, setLb] = useState<number | null>(null);
  return (
    <section className="section" id="instagram" aria-labelledby="ig-title">
      <div className="wrap">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Instagram</p>
            <h2 className="display h2" id="ig-title">
              Cada vehículo, una nueva historia.
            </h2>
          </div>
          <p className="lead">Seguí el día a día del estudio: tratamientos, resultados y novedades.</p>
        </div>
        <div className="ig-mosaic reveal">
          {instagramPhotos.map((p, i) => (
            <button key={p.src} className="ig-tile" onClick={() => setLb(i)} aria-label={`Ampliar: ${p.alt}`} style={{ border: 0, padding: 0 }}>
              <img src={p.src} alt={p.alt} loading="lazy" width={464} height={540} />
            </button>
          ))}
        </div>
        <div className="ig-cta">
          <a className="ig-handle" href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
            {contact.instagramHandle}
          </a>
          <a className="btn btn-ghost" href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
            <Instagram /> Seguinos en Instagram
          </a>
        </div>
      </div>
      {lb !== null && <Lightbox photos={instagramPhotos} index={lb} onClose={() => setLb(null)} onIndex={setLb} />}
    </section>
  );
}

export function FinalCTA() {
  const { requestQuote } = useQuote();
  return (
    <section className="final" id="contacto" aria-labelledby="final-title">
      <HexCeilingCanvas options={{ pitch: 0.28, horizon: 0.62, reflection: 0.3, igniteDuration: 2 }} igniteOn="view" />
      <div className="wrap">
        <img className="final-logo reveal" src="img/logo.webp" alt="Dr Detail Premium Detailing" width={566} height={366} loading="lazy" />
        <h2 className="display reveal" id="final-title">
          Tu vehículo merece su mejor versión.
        </h2>
        <p className="lead reveal">Contanos qué necesita y te ayudamos a elegir el tratamiento ideal.</p>
        <div className="hero-ctas reveal">
          <button className="btn btn-primary" onClick={() => requestQuote()}>
            Solicitá tu presupuesto <Arrow />
          </button>
          <a className="btn btn-wa" href={whatsappLink('Hola, Dr Detail! Quisiera hacer una consulta.')} target="_blank" rel="noopener noreferrer">
            <WhatsApp /> Contactanos por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <img src="img/logo.webp" alt="Dr Detail Premium Detailing" width={130} height={84} style={{ width: 130, height: 'auto', marginBottom: '1rem' }} loading="lazy" />
            <p style={{ margin: 0, maxWidth: '36ch' }}>“{contact.slogan}”</p>
          </div>
          <div>
            <h3>Contacto</h3>
            <ul>
              <li>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">
                  <WhatsApp size={18} /> {contact.whatsappDisplay}
                </a>
              </li>
              <li>
                <a href={`mailto:${contact.email}`}>
                  <Mail size={18} /> {contact.email}
                </a>
              </li>
              <li>
                <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
                  <Instagram size={18} /> {contact.instagramHandle}
                </a>
              </li>
              <li style={{ display: 'flex', gap: '.6rem', alignItems: 'center', minHeight: 40 }}>
                <Pin size={18} /> {contact.city}, {contact.region}
              </li>
            </ul>
          </div>
          <div>
            <h3>Navegación</h3>
            <ul>
              <li>
                <a href="#servicios">Servicios</a>
              </li>
              <li>
                <a href="#ceramico">Tratamiento cerámico</a>
              </li>
              <li>
                <a href="#instagram">Trabajos</a>
              </li>
              <li>
                <a href="#presupuesto">Presupuesto</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="foot-bottom fine">
          <span>
            © {new Date().getFullYear()} {contact.brand} · {contact.city}
          </span>
          <span>Las fotos de servicios provienen del catálogo y pueden ser ilustrativas. La limpieza interactiva y las gotas son imágenes digitales ilustrativas, no trabajos reales de clientes. Precios solo mediante presupuesto personalizado.</span>
          <span>
            Vehículo 3D basado en “Car Concept” de Khronos Group (a partir de un modelo de Unity Fan), licencia{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{ minHeight: 0, display: 'inline', textDecoration: 'underline' }}>
              CC BY 4.0
            </a>
            ; logos removidos y materiales modificados.
          </span>
        </div>
      </div>
    </footer>
  );
}

export function MobileBar() {
  const { requestQuote } = useQuote();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => {
      const vh = window.innerHeight;
      const inView = (el: Element | null) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top < vh - 40 && r.bottom > 40;
      };
      // se oculta sobre el configurador, las zonas interactivas y el pie de página
      const hide = inView(document.getElementById('presupuesto')) || [...document.querySelectorAll('[data-hide-bar], footer')].some(inView);
      setShow(window.scrollY > vh * 0.8 && !hide);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className={`mobile-bar ${show ? 'show' : ''}`} aria-hidden={!show}>
      <button className="btn btn-primary" onClick={() => requestQuote()} tabIndex={show ? 0 : -1}>
        Solicitá tu presupuesto
      </button>
      <a className="btn btn-wa wa-icon" href={whatsappLink('Hola, Dr Detail! Quisiera hacer una consulta.')} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp" tabIndex={show ? 0 : -1}>
        <WhatsApp size={22} />
      </a>
    </div>
  );
}

export function Toast() {
  const { toast } = useQuote();
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      <Check /> {toast}
    </div>
  );
}
