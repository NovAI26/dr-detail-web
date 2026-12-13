import { contact } from '../data/contact';
import { conditionGroups, unsureQuestion, vehicleTypes, UNSURE_ID } from '../data/quote';
import { services, type ConditionGroup } from '../data/services';
import type { QuoteState } from '../state/quote';

const line = (label: string, value?: string) => (value && value.trim() ? `${label}: ${value.trim()}` : '');

export function formatDate(iso: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

/** Arma las respuestas del paso 3 que corresponden a los servicios elegidos. */
export function conditionLines(q: QuoteState, groups: ConditionGroup[]): string[] {
  const out: string[] = [];
  const isUnsure = q.services.includes(UNSURE_ID);
  if (isUnsure) {
    const v = q.answers[unsureQuestion.id];
    if (v?.length) out.push(`${unsureQuestion.label.replace(/[¿?]/g, '')}: ${v.join(', ')}`);
  }
  groups.forEach((g) => {
    conditionGroups[g].questions.forEach((qq) => {
      const v = q.answers[qq.id];
      if (v?.length) out.push(`${conditionGroups[g].title} · ${qq.label.replace(/[¿?]/g, '')}: ${v.join(', ')}`);
    });
  });
  if (q.details.trim()) out.push(`Información adicional: ${q.details.trim()}`);
  return out;
}

export function serviceNames(q: QuoteState) {
  return q.services.map((id) =>
    id === UNSURE_ID ? 'No sé qué tratamiento necesita mi vehículo (necesito asesoramiento)' : services.find((s) => s.id === id)?.name ?? id,
  );
}

export function buildMessage(q: QuoteState, groups: ConditionGroup[]): string {
  const blocks: string[] = ['Hola, Dr Detail! Quisiera solicitar un presupuesto.'];
  const block = (title: string, lines: string[]) => {
    const filled = lines.filter(Boolean);
    if (filled.length) blocks.push([title, ...filled].join('\n'));
  };
  const typeLabel = vehicleTypes.find((t) => t.id === q.vehicle.type)?.label ?? '';

  block('DATOS DEL CLIENTE', [line('Nombre', q.customer.name), line('Teléfono', q.customer.phone), line('Horario de contacto', q.customer.time)]);
  block('DATOS DEL VEHÍCULO', [
    line('Tipo', typeLabel),
    line('Marca', q.vehicle.brand),
    line('Modelo', q.vehicle.model),
    line('Año', q.vehicle.year),
    line('Color', q.vehicle.color),
    line('Estado', q.vehicle.condition),
  ]);
  block('SERVICIOS SOLICITADOS', serviceNames(q).map((n) => `• ${n}`));
  block('DETALLES DEL VEHÍCULO', conditionLines(q, groups).map((l) => `• ${l}`));
  block('FECHA PREFERIDA', [q.customer.date ? `${formatDate(q.customer.date)} (a confirmar)` : '']);
  block('OBSERVACIONES', [q.customer.comments.trim()]);
  blocks.push('Muchas gracias!');
  return blocks.join('\n\n');
}

export const quoteUrl = (msg: string) => `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(msg)}`;
