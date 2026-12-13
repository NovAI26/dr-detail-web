import { useEffect, useState } from 'react';
import { whatsappLink } from '../data/contact';
import { useQuote } from '../state/quote';
import { WhatsApp } from './icons';

const links = [
  { href: '#transformacion', label: 'Transformación' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#instagram', label: 'Trabajos' },
  { href: '#presupuesto', label: 'Presupuesto' },
  { href: '#contacto', label: 'Contacto' },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { requestQuote } = useQuote();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  return (
    <>
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap">
          <a href="#inicio" className="nav-logo" aria-label="Dr Detail Premium Detailing, ir al inicio">
            <img src="img/logo.webp" alt="Dr Detail Premium Detailing" width={68} height={44} />
          </a>
          <nav aria-label="Principal">
            <ul className="nav-links">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="nav-actions">
            <button className="btn btn-primary btn-sm nav-cta" onClick={() => requestQuote()}>
              Solicitá tu presupuesto
            </button>
            <button className="menu-btn" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(true)}>
              <span />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div className="drawer" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="drawer-top">
            <img src="img/logo.webp" alt="" width={68} height={44} style={{ height: 44, width: 'auto' }} />
            <button className="close-btn" aria-label="Cerrar menú" onClick={() => setOpen(false)} autoFocus>
              ×
            </button>
          </div>
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <button
            className="btn btn-primary"
            onClick={() => {
              setOpen(false);
              requestQuote();
            }}
          >
            Solicitá tu presupuesto
          </button>
          <a className="btn btn-wa" href={whatsappLink('Hola, Dr Detail! Quisiera hacer una consulta.')} target="_blank" rel="noopener noreferrer">
            <WhatsApp /> Contactanos por WhatsApp
          </a>
        </div>
      )}
    </>
  );
}
