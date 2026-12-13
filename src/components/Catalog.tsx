import { useEffect, useMemo, useState } from 'react';
import { categories, comparison, services, serviceById, type CategoryId, type Service } from '../data/services';
import { useQuote } from '../state/quote';
import { Arrow, Check, Minus, Search } from './icons';

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const catLabel = (id: CategoryId) => categories.find((c) => c.id === id)?.label ?? '';

function ServiceModal({ service, onClose }: { service: Service; onClose: () => void }) {
  const { requestQuote } = useQuote();
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', k);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <article className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-close">
          <button onClick={onClose} aria-label="Cerrar detalle" autoFocus>
            ×
          </button>
        </div>
        <div className="modal-media">
          <img src={service.image} alt={service.imageAlt} />
        </div>
        <div className="modal-body">
          <p className="eyebrow">{catLabel(service.category)}</p>
          <h2 className="display" id="modal-title">
            {service.name}
          </h2>
          <p className="lead">{service.short}</p>

          <div className="modal-section">
            <h3>¿En qué consiste?</h3>
            {service.consists.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          {service.includes && (
            <div className="modal-section">
              <h3>Qué incluye</h3>
              <div className="inc-groups">
                {service.includes.map((g) => (
                  <div key={g.title}>
                    <h4>{g.title}</h4>
                    <ul className="checks">
                      {g.items.map((i) => (
                        <li key={i}>
                          <Check className="yes" /> {i}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {service.recommended && (
            <div className="modal-section">
              <h3>¿Cuándo se aconseja?</h3>
              {service.recommended.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          )}

          {service.process && (
            <div className="modal-section">
              <h3>¿Cómo se realiza?</h3>
              <ol className="proc">
                {service.process.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="modal-section">
            <h3>Beneficios</h3>
            <ul className="checks">
              {service.benefits.map((b) => (
                <li key={b}>
                  <Check className="yes" /> {b}
                </li>
              ))}
            </ul>
          </div>

          {service.extras && (
            <div className="modal-section">
              <h3>Opcional</h3>
              {service.extras.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          )}

          {service.duration && (
            <div className="modal-section">
              <h3>Duración de la protección</h3>
              <div className="duration">
                <p>{service.duration}</p>
              </div>
            </div>
          )}

          <p className="fine">El valor se informa con un presupuesto personalizado según el vehículo y su estado. Imagen ilustrativa del catálogo.</p>

          <div className="modal-cta">
            <button
              className="btn btn-primary"
              onClick={() => {
                onClose();
                requestQuote(service.id);
              }}
            >
              Pedir presupuesto <Arrow />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function Comparison() {
  const { requestQuote } = useQuote();
  return (
    <div className="compare" aria-labelledby="cmp-title">
      <div className="section-head split">
        <div>
          <p className="eyebrow">Comparador</p>
          <h3 className="display h2" id="cmp-title" style={{ fontSize: 'clamp(1.7rem,4.6vw,3.2rem)' }}>
            Standard o Premium.
          </h3>
        </div>
        <p className="lead">Los dos incluyen carrocería, motor e interior. El Premium suma ruedas fuera del vehículo, vapor, techo, cinturones, emblemas y cera carnaúba en pasta.</p>
      </div>
      <div className="compare-head">
        <div className="compare-pkg">
          <h3>Detallado Standard</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => requestQuote('detallado-standard')}>
            Elegir
          </button>
        </div>
        <div className="compare-pkg premium">
          <h3>Detallado Premium</h3>
          <button className="btn btn-primary btn-sm" onClick={() => requestQuote('detallado-premium')}>
            Elegir
          </button>
        </div>
      </div>
      <div className="compare-rows" role="table" aria-label="Comparación de Detallado Standard y Premium">
        {comparison.map((r, i) => {
          const header = i === 0 || comparison[i - 1].area !== r.area;
          const diff = r.standard !== r.premium;
          const cell = (v: string | boolean, cls: string, who: string) => (
            <div className={`cell ${cls}`} role="cell">
              <span className="sr-only">{who}: </span>
              {v === true ? (
                <>
                  <Check className="yes" /> <span>Incluido</span>
                </>
              ) : v === false ? (
                <>
                  <Minus className="no" /> <span style={{ color: 'var(--dim)' }}>No incluido</span>
                </>
              ) : (
                <span>{v}</span>
              )}
            </div>
          );
          return (
            <div key={r.label} role="rowgroup">
              {header && (
                <div className="compare-area" role="row">
                  <span role="columnheader">{r.area}</span>
                </div>
              )}
              <div className={`compare-row ${diff ? 'diff' : ''}`} role="row">
                <div className="label" role="rowheader">
                  {r.label}
                </div>
                {cell(r.standard, 's', 'Standard')}
                {cell(r.premium, 'p', 'Premium')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Catalog() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const { requestQuote } = useQuote();

  const list = useMemo(() => {
    const q = norm(query.trim());
    return services.filter(
      (s) => (cat === 'all' || s.category === cat) && (!q || norm(`${s.name} ${s.short} ${s.keywords} ${catLabel(s.category)}`).includes(q)),
    );
  }, [query, cat]);

  const open = openId ? serviceById(openId) : undefined;

  return (
    <section className="section" id="servicios" aria-labelledby="svc-title">
      <div className="wrap">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Catálogo de servicios</p>
            <h2 className="display h2" id="svc-title">
              Doce tratamientos. Un mismo estándar.
            </h2>
          </div>
          <p className="lead">Encontrá el tratamiento que necesita tu vehículo, mirá cómo se realiza y pedí tu presupuesto personalizado.</p>
        </div>

        <div className="catalog-tools">
          <label className="search">
            <span className="sr-only">Buscar servicio</span>
            <Search />
            <input type="search" placeholder="Buscar: rayones, faros, tapizados…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="chips" role="group" aria-label="Filtrar por categoría">
            <button className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>
              Todos
            </button>
            {categories.map((c) => (
              <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {list.length} servicios
        </p>
        {list.length ? (
          <div className="svc-grid">
            {list.map((s) => (
              <article className="svc" key={s.id}>
                <div className="svc-media">
                  <img src={s.image} alt={s.imageAlt} loading="lazy" width={600} height={450} />
                  <span className="svc-num">{String(services.indexOf(s) + 1).padStart(2, '0')}</span>
                  <span className="svc-cat">{catLabel(s.category)}</span>
                </div>
                <div className="svc-body">
                  <h3>{s.name}</h3>
                  <p>{s.short}</p>
                  {s.duration && <span className="svc-tag">{s.duration.split('.')[0]}.</span>}
                  <div className="svc-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setOpenId(s.id)}>
                      Ver detalle
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => requestQuote(s.id)}>
                      Cotizar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            No encontramos servicios con “{query}”.{' '}
            <button className="text-link" onClick={() => requestQuote('no-se')}>
              Contanos qué necesita tu vehículo
            </button>{' '}
            y te asesoramos.
          </div>
        )}
        <p className="fine photo-note">Las fotografías de servicios provienen del catálogo de Dr Detail y pueden ser ilustrativas. Los precios se informan únicamente con presupuesto personalizado.</p>

        <Comparison />
      </div>
      {open && <ServiceModal service={open} onClose={() => setOpenId(null)} />}
    </section>
  );
}
