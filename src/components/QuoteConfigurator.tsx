import { useMemo, useRef, useState } from 'react';
import { services } from '../data/services';
import { conditionGroups, contactTimes, unsureQuestion, vehicleTypes, UNSURE_ID, type Question } from '../data/quote';
import { contact } from '../data/contact';
import { useQuote } from '../state/quote';
import { buildMessage, conditionLines, formatDate, quoteUrl, serviceNames } from '../lib/whatsapp';
import { Arrow, Check, Info, WhatsApp } from './icons';

const STEPS = ['Vehículo', 'Servicios', 'Estado', 'Tus datos', 'Resumen'];
const thisYear = new Date().getFullYear();
const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

function Seg({ name, options, value, onChange, multi }: { name: string; options: string[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean }) {
  const exclusive = 'Ninguno de estos';
  return (
    <div className="seg">
      {options.map((o) => (
        <label key={o}>
          <input
            type={multi ? 'checkbox' : 'radio'}
            name={name}
            checked={value.includes(o)}
            onChange={() => {
              if (!multi) return onChange([o]);
              if (o === exclusive) return onChange(value.includes(o) ? [] : [o]);
              const base = value.filter((x) => x !== exclusive);
              onChange(base.includes(o) ? base.filter((x) => x !== o) : [...base, o]);
            }}
          />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
}

function QuestionField({ q }: { q: Question }) {
  const { q: state, setAnswer } = useQuote();
  return (
    <div className="field">
      <fieldset>
        <legend>
          {q.label} <span className="opt">{q.type === 'multi' ? '(podés elegir varias)' : ''}</span>
        </legend>
        <Seg name={q.id} options={q.options} value={state.answers[q.id] ?? []} onChange={(v) => setAnswer(q.id, v)} multi={q.type === 'multi'} />
      </fieldset>
    </div>
  );
}

export function QuoteConfigurator() {
  const { q, setStep, setVehicle, setCustomer, toggleService, setDetails, activeGroups, reset } = useQuote();
  const [touched, setTouched] = useState<Record<number, boolean>>({});
  const [opened, setOpened] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const step = q.step;

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    const v = q.vehicle;
    if (!v.type) e.type = 'Elegí el tipo de vehículo.';
    if (!v.brand.trim()) e.brand = 'Ingresá la marca.';
    if (!v.model.trim()) e.model = 'Ingresá el modelo.';
    const y = Number(v.year);
    if (!v.year) e.year = 'Ingresá el año.';
    else if (!/^\d{4}$/.test(v.year) || y < 1930 || y > thisYear + 1) e.year = `Ingresá un año válido (1930–${thisYear + 1}).`;
    if (!v.condition) e.condition = 'Indicá si es nuevo o usado.';
    if (!q.services.length) e.services = 'Elegí al menos un servicio o la opción “No sé”.';
    const c = q.customer;
    if (c.name.trim().length < 2) e.name = 'Ingresá tu nombre y apellido.';
    const digits = c.phone.replace(/\D/g, '');
    if (!digits) e.phone = 'Ingresá tu número de WhatsApp.';
    else if (digits.length < 8 || digits.length > 15) e.phone = 'Revisá el número: incluí la característica (ej. 291 462 2755).';
    if (c.date && c.date < todayISO()) e.date = 'Elegí una fecha a partir de hoy.';
    return e;
  }, [q]);

  const stepFields: string[][] = [['type', 'brand', 'model', 'year', 'condition'], ['services'], [], ['name', 'phone', 'date'], []];
  const stepValid = (i: number) => stepFields[i].every((f) => !errors[f]);
  const allValid = [0, 1, 2, 3].every(stepValid);
  const showErr = (f: string, i: number) => (touched[i] ? errors[f] : undefined);

  const go = (n: number) => {
    setStep(n);
    setOpened(false);
    requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top < 60 || top > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + top - 100, behavior: 'smooth' });
      el.querySelector<HTMLElement>('h3')?.focus();
    });
  };
  const next = () => {
    setTouched((t) => ({ ...t, [step]: true }));
    if (stepValid(step)) go(step + 1);
    else
      requestAnimationFrame(() => {
        panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], .err')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
  };
  const canJump = (i: number) => i <= step || [...Array(i).keys()].every(stepValid);

  const message = useMemo(() => buildMessage(q, activeGroups), [q, activeGroups]);
  const isMoto = q.vehicle.type === 'moto';
  const unsure = q.services.includes(UNSURE_ID);

  const input = (k: 'brand' | 'model' | 'color', label: string, ph: string, required = true) => (
    <div className="field">
      <label htmlFor={`v-${k}`}>
        {label} {!required && <span className="opt">(opcional)</span>}
      </label>
      <input
        id={`v-${k}`}
        className="input"
        value={q.vehicle[k]}
        placeholder={ph}
        autoComplete="off"
        aria-invalid={!!showErr(k, 0)}
        aria-describedby={showErr(k, 0) ? `e-${k}` : undefined}
        onChange={(e) => setVehicle(k, e.target.value)}
      />
      {showErr(k, 0) && (
        <div className="err" id={`e-${k}`}>
          {errors[k]}
        </div>
      )}
    </div>
  );

  return (
    <section className="section quote" id="presupuesto" aria-labelledby="quote-title">
      <div className="wrap">
        <div className="section-head split">
          <div>
            <p className="eyebrow">Presupuesto personalizado</p>
            <h2 className="display h2" id="quote-title">
              Armá tu solicitud.
            </h2>
          </div>
          <p className="lead">En cinco pasos reunimos todo lo que necesitamos para evaluar tu vehículo. Al final se abre WhatsApp con tu mensaje listo para enviar.</p>
        </div>

        <div className="quote-shell">
          <nav aria-label="Pasos del presupuesto">
            <ol className="stepper">
              {STEPS.map((s, i) => (
                <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''}>
                  <button onClick={() => canJump(i) && go(i)} disabled={!canJump(i)} aria-current={i === step ? 'step' : undefined}>
                    <span className="num">0{i + 1}</span>
                    <span className="txt">{s}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="panel" ref={panelRef}>
            {step === 0 && (
              <div>
                <h3 tabIndex={-1}>Tu vehículo</h3>
                <p className="lead">Contanos qué vehículo vamos a cuidar.</p>
                <div className="field-grid">
                  <div className="field full">
                    <fieldset>
                      <legend>Tipo de vehículo</legend>
                      <div className="seg" aria-invalid={!!showErr('type', 0)}>
                        {vehicleTypes.map((t) => (
                          <label key={t.id}>
                            <input type="radio" name="vtype" checked={q.vehicle.type === t.id} onChange={() => setVehicle('type', t.id)} />
                            <span>{t.label}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {showErr('type', 0) && <div className="err">{errors.type}</div>}
                  </div>
                  {input('brand', 'Marca', isMoto ? 'Ej.: BMW' : 'Ej.: Volkswagen')}
                  {input('model', 'Modelo', isMoto ? 'Ej.: S 1000 RR' : 'Ej.: Taos')}
                  <div className="field">
                    <label htmlFor="v-year">Año</label>
                    <input
                      id="v-year"
                      className="input"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder={`Ej.: ${thisYear - 3}`}
                      value={q.vehicle.year}
                      aria-invalid={!!showErr('year', 0)}
                      aria-describedby={showErr('year', 0) ? 'e-year' : undefined}
                      onChange={(e) => setVehicle('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    />
                    {showErr('year', 0) && (
                      <div className="err" id="e-year">
                        {errors.year}
                      </div>
                    )}
                  </div>
                  {input('color', 'Color', 'Ej.: Gris platino', false)}
                  <div className="field full">
                    <fieldset>
                      <legend>Estado</legend>
                      <Seg name="vcond" options={['Nuevo (0 km)', 'Usado']} value={q.vehicle.condition ? [q.vehicle.condition] : []} onChange={(v) => setVehicle('condition', v[0])} />
                    </fieldset>
                    {showErr('condition', 0) && <div className="err">{errors.condition}</div>}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h3 tabIndex={-1}>¿Qué servicios te interesan?</h3>
                <p className="lead">Podés elegir uno o varios. Si no estás seguro, elegí “No sé” y te asesoramos.</p>
                <div className="pick-grid" role="group" aria-label="Servicios">
                  {services.map((s) => {
                    const on = q.services.includes(s.id);
                    return (
                      <button key={s.id} type="button" className="pick" aria-pressed={on} onClick={() => toggleService(s.id)}>
                        <img src={s.image} alt="" loading="lazy" width={64} height={64} />
                        <span>
                          <strong>{s.name}</strong>
                          <small>{s.short}</small>
                        </span>
                        <span className="box">{on && <Check size={14} />}</span>
                      </button>
                    );
                  })}
                  <button type="button" className="pick unsure" aria-pressed={unsure} onClick={() => toggleService(UNSURE_ID)}>
                    <span className="q-ico" aria-hidden="true">
                      ?
                    </span>
                    <span>
                      <strong>No sé qué tratamiento necesita mi vehículo.</strong>
                      <small>Te recomendamos el ideal según su estado.</small>
                    </span>
                    <span className="box">{unsure && <Check size={14} />}</span>
                  </button>
                </div>
                {isMoto && !q.services.includes('detailing-de-motos') && !unsure && (
                  <p className="notice info">
                    <Info /> Elegiste moto: el servicio indicado es “Detailing de Motos”.
                    <button className="text-link" onClick={() => toggleService('detailing-de-motos')}>
                      Agregarlo
                    </button>
                  </p>
                )}
                {showErr('services', 1) && <div className="err">{errors.services}</div>}
              </div>
            )}

            {step === 2 && (
              <div>
                <h3 tabIndex={-1}>Estado del vehículo</h3>
                <p className="lead">Estas respuestas nos ayudan a evaluar el trabajo. Todas son opcionales.</p>
                {unsure && (
                  <div className="cond-group">
                    <QuestionField q={unsureQuestion} />
                  </div>
                )}
                {activeGroups.map((g) => (
                  <div className="cond-group" key={g}>
                    <h4>{conditionGroups[g].title}</h4>
                    {conditionGroups[g].questions.map((qq) => (
                      <QuestionField key={qq.id} q={qq} />
                    ))}
                  </div>
                ))}
                <div className="cond-group">
                  <div className="field">
                    <label htmlFor="details">
                      Información adicional <span className="opt">(opcional)</span>
                    </label>
                    <textarea
                      id="details"
                      className="input"
                      placeholder="Ej.: tiene un rayón en la puerta trasera, el faro derecho está más opaco…"
                      value={q.details}
                      onChange={(e) => setDetails(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 tabIndex={-1}>Tus datos</h3>
                <p className="lead">Te respondemos por WhatsApp con el presupuesto.</p>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="c-name">Nombre y apellido</label>
                    <input
                      id="c-name"
                      className="input"
                      autoComplete="name"
                      value={q.customer.name}
                      aria-invalid={!!showErr('name', 3)}
                      aria-describedby={showErr('name', 3) ? 'e-name' : undefined}
                      onChange={(e) => setCustomer('name', e.target.value)}
                    />
                    {showErr('name', 3) && (
                      <div className="err" id="e-name">
                        {errors.name}
                      </div>
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="c-phone">WhatsApp</label>
                    <input
                      id="c-phone"
                      className="input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="Ej.: 291 462 2755"
                      value={q.customer.phone}
                      aria-invalid={!!showErr('phone', 3)}
                      aria-describedby={showErr('phone', 3) ? 'e-phone' : undefined}
                      onChange={(e) => setCustomer('phone', e.target.value.replace(/[^\d\s+()-]/g, ''))}
                    />
                    {showErr('phone', 3) && (
                      <div className="err" id="e-phone">
                        {errors.phone}
                      </div>
                    )}
                  </div>
                  <div className="field full">
                    <fieldset>
                      <legend>
                        Horario preferido de contacto <span className="opt">(opcional)</span>
                      </legend>
                      <Seg name="ctime" options={contactTimes} value={q.customer.time ? [q.customer.time] : []} onChange={(v) => setCustomer('time', v[0] === q.customer.time ? '' : v[0])} />
                    </fieldset>
                  </div>
                  <div className="field">
                    <label htmlFor="c-date">
                      Fecha preferida <span className="opt">(opcional)</span>
                    </label>
                    <input
                      id="c-date"
                      className="input"
                      type="date"
                      min={todayISO()}
                      value={q.customer.date}
                      aria-invalid={!!showErr('date', 3)}
                      aria-describedby="h-date"
                      onChange={(e) => setCustomer('date', e.target.value)}
                    />
                    <div className="help" id="h-date">
                      Es solo una preferencia: no es un turno confirmado. Dr Detail te confirma la disponibilidad.
                    </div>
                    {showErr('date', 3) && <div className="err">{errors.date}</div>}
                  </div>
                  <div className="field full">
                    <label htmlFor="c-comments">
                      Comentarios <span className="opt">(opcional)</span>
                    </label>
                    <textarea id="c-comments" className="input" value={q.customer.comments} onChange={(e) => setCustomer('comments', e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <h3 tabIndex={-1}>Revisá tu solicitud</h3>
                <p className="lead">Podés editar cualquier sección antes de enviarla.</p>
                <div className="summary">
                  <div className="sum-block">
                    <h4>Vehículo</h4>
                    <button className="text-link" onClick={() => go(0)}>
                      Editar
                    </button>
                    <ul>
                      <li>
                        {vehicleTypes.find((t) => t.id === q.vehicle.type)?.label} · {q.vehicle.brand} {q.vehicle.model} · {q.vehicle.year}
                      </li>
                      {q.vehicle.color && (
                        <li>
                          <span>Color:</span> {q.vehicle.color}
                        </li>
                      )}
                      <li>
                        <span>Estado:</span> {q.vehicle.condition}
                      </li>
                    </ul>
                  </div>
                  <div className="sum-block">
                    <h4>Servicios</h4>
                    <button className="text-link" onClick={() => go(1)}>
                      Editar
                    </button>
                    <ul>
                      {serviceNames(q).map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="sum-block">
                    <h4>Estado del vehículo</h4>
                    <button className="text-link" onClick={() => go(2)}>
                      Editar
                    </button>
                    <ul>
                      {conditionLines(q, activeGroups).length ? (
                        conditionLines(q, activeGroups).map((l) => <li key={l}>{l}</li>)
                      ) : (
                        <li>
                          <span>Sin detalles adicionales.</span>
                        </li>
                      )}
                    </ul>
                  </div>
                  <div className="sum-block">
                    <h4>Contacto</h4>
                    <button className="text-link" onClick={() => go(3)}>
                      Editar
                    </button>
                    <ul>
                      <li>
                        {q.customer.name} · {q.customer.phone}
                      </li>
                      {q.customer.time && (
                        <li>
                          <span>Horario:</span> {q.customer.time}
                        </li>
                      )}
                      {q.customer.date && (
                        <li>
                          <span>Fecha preferida:</span> {formatDate(q.customer.date)} (a confirmar)
                        </li>
                      )}
                      {q.customer.comments && (
                        <li>
                          <span>Comentarios:</span> {q.customer.comments}
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                <details className="preview">
                  <summary>Ver el mensaje que se va a enviar</summary>
                  <pre>{message}</pre>
                </details>

                {!allValid && (
                  <p className="notice">
                    <Info /> Faltan datos obligatorios. Revisá los pasos marcados antes de enviar.
                  </p>
                )}

                {opened && (
                  <div className="sent-box" role="status">
                    <h4>Abrimos WhatsApp con tu mensaje listo.</h4>
                    <p style={{ margin: 0, color: 'var(--muted)' }}>Tu solicitud todavía no se envió: revisala y tocá enviar en WhatsApp.</p>
                    <ul>
                      <li>En la misma conversación podés adjuntar fotos de tu vehículo: ayudan a evaluar el trabajo.</li>
                      <li>Si WhatsApp no se abrió, escribinos al {contact.whatsappDisplay}.</li>
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="panel-nav">
              {step > 0 ? (
                <button className="btn btn-ghost" onClick={() => go(step - 1)}>
                  Volver
                </button>
              ) : (
                <span />
              )}
              {step < 4 ? (
                <button className="btn btn-primary" onClick={next}>
                  Continuar <Arrow />
                </button>
              ) : (
                <a
                  className="btn btn-wa"
                  href={allValid ? quoteUrl(message) : undefined}
                  aria-disabled={!allValid}
                  style={allValid ? undefined : { opacity: 0.4, pointerEvents: 'none' }}
                  onClick={() => setOpened(true)}
                >
                  <WhatsApp /> Enviar solicitud por WhatsApp
                </a>
              )}
            </div>
            {step === 4 && (
              <p className="fine" style={{ marginTop: '1rem' }}>
                ¿Querés empezar de nuevo?{' '}
                {confirmReset ? (
                  <>
                    ¿Seguro?{' '}
                    <button
                      className="text-link"
                      onClick={() => {
                        reset();
                        setTouched({});
                        setOpened(false);
                        setConfirmReset(false);
                      }}
                    >
                      Sí, borrar todo
                    </button>{' '}
                    ·{' '}
                    <button className="text-link" onClick={() => setConfirmReset(false)}>
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button className="text-link" onClick={() => setConfirmReset(true)}>
                    Borrar formulario
                  </button>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
