import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { services, type ConditionGroup } from '../data/services';
import { UNSURE_ID } from '../data/quote';

export interface QuoteState {
  step: number;
  vehicle: { type: string; brand: string; model: string; year: string; color: string; condition: string };
  services: string[];
  answers: Record<string, string[]>;
  details: string;
  customer: { name: string; phone: string; time: string; date: string; comments: string };
}

const KEY = 'drdetail-quote-v1';

export const emptyQuote: QuoteState = {
  step: 0,
  vehicle: { type: '', brand: '', model: '', year: '', color: '', condition: '' },
  services: [],
  answers: {},
  details: '',
  customer: { name: '', phone: '', time: '', date: '', comments: '' },
};

function load(): QuoteState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyQuote;
    const parsed = JSON.parse(raw) as Partial<QuoteState>;
    return {
      ...emptyQuote,
      ...parsed,
      vehicle: { ...emptyQuote.vehicle, ...parsed.vehicle },
      customer: { ...emptyQuote.customer, ...parsed.customer },
      services: Array.isArray(parsed.services) ? parsed.services : [],
      answers: parsed.answers ?? {},
    };
  } catch {
    return emptyQuote;
  }
}

interface Ctx {
  q: QuoteState;
  setStep: (n: number) => void;
  setVehicle: (k: keyof QuoteState['vehicle'], v: string) => void;
  setCustomer: (k: keyof QuoteState['customer'], v: string) => void;
  toggleService: (id: string) => void;
  setAnswer: (qid: string, value: string[]) => void;
  setDetails: (v: string) => void;
  /** Agrega un servicio desde otra sección y lleva al usuario al configurador */
  requestQuote: (serviceId?: string) => void;
  reset: () => void;
  toast: string | null;
  activeGroups: ConditionGroup[];
}

const QuoteContext = createContext<Ctx | null>(null);

export function QuoteProvider({ children }: { children: ReactNode }) {
  const [q, setQ] = useState<QuoteState>(load);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(q));
    } catch {
      /* almacenamiento no disponible: el formulario sigue funcionando en memoria */
    }
  }, [q]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggleService = useCallback((id: string) => {
    setQ((s) => {
      let list = s.services.includes(id) ? s.services.filter((x) => x !== id) : [...s.services, id];
      // "No sé" es excluyente con el resto
      if (id === UNSURE_ID && list.includes(UNSURE_ID)) list = [UNSURE_ID];
      else if (id !== UNSURE_ID) list = list.filter((x) => x !== UNSURE_ID);
      return { ...s, services: list };
    });
  }, []);

  const requestQuote = useCallback((serviceId?: string) => {
    if (serviceId) {
      setQ((s) => ({
        ...s,
        services:
          serviceId === UNSURE_ID
            ? [UNSURE_ID]
            : s.services.includes(serviceId)
              ? s.services
              : [...s.services.filter((x) => x !== UNSURE_ID), serviceId],
        step: s.step > 1 ? s.step : s.vehicle.type ? 1 : 0,
      }));
      const name = services.find((x) => x.id === serviceId)?.name;
      if (name) setToast(`Agregamos “${name}” a tu solicitud`);
    }
    requestAnimationFrame(() => {
      document.getElementById('presupuesto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const activeGroups = useMemo(() => {
    const set = new Set<ConditionGroup>();
    q.services.forEach((id) => services.find((s) => s.id === id)?.conditions.forEach((c) => set.add(c)));
    const order: ConditionGroup[] = ['paint', 'interior', 'ceramic', 'glass'];
    return order.filter((g) => set.has(g));
  }, [q.services]);

  const value: Ctx = {
    q,
    setStep: (n) => setQ((s) => ({ ...s, step: n })),
    setVehicle: (k, v) => setQ((s) => ({ ...s, vehicle: { ...s.vehicle, [k]: v } })),
    setCustomer: (k, v) => setQ((s) => ({ ...s, customer: { ...s.customer, [k]: v } })),
    toggleService,
    setAnswer: (qid, value) => setQ((s) => ({ ...s, answers: { ...s.answers, [qid]: value } })),
    setDetails: (v) => setQ((s) => ({ ...s, details: v })),
    requestQuote,
    reset: () => setQ(emptyQuote),
    toast,
    activeGroups,
  };

  return <QuoteContext.Provider value={value}>{children}</QuoteContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useQuote() {
  const c = useContext(QuoteContext);
  if (!c) throw new Error('useQuote fuera de QuoteProvider');
  return c;
}
