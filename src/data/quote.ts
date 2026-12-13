import type { ConditionGroup } from './services';

export const vehicleTypes = [
  { id: 'auto', label: 'Auto' },
  { id: 'suv', label: 'SUV' },
  { id: 'camioneta', label: 'Camioneta' },
  { id: 'utilitario', label: 'Utilitario' },
  { id: 'moto', label: 'Moto' },
] as const;

export const UNSURE_ID = 'no-se';

export interface Question {
  id: string;
  label: string;
  type: 'multi' | 'single';
  options: string[];
}

export const conditionGroups: Record<ConditionGroup, { title: string; questions: Question[] }> = {
  paint: {
    title: 'Pintura',
    questions: [
      {
        id: 'paint_issues',
        label: '¿Qué notás en la pintura?',
        type: 'multi',
        options: ['Rayones', 'Pintura opaca', 'Swirls / marcas circulares', 'Manchas', 'Ninguno de estos'],
      },
      { id: 'paint_repainted', label: '¿Tiene paneles repintados?', type: 'single', options: ['Sí', 'No', 'No sé'] },
      {
        id: 'paint_previous',
        label: '¿Tuvo tratamientos anteriores?',
        type: 'single',
        options: ['Sí, acrílico o cera', 'Sí, cerámico', 'No', 'No sé'],
      },
    ],
  },
  interior: {
    title: 'Interior',
    questions: [
      { id: 'int_upholstery', label: 'Tapizado', type: 'single', options: ['Tela', 'Pana', 'Cuero', 'Mixto'] },
      {
        id: 'int_issues',
        label: '¿Qué hay que resolver?',
        type: 'multi',
        options: ['Manchas', 'Pelos de mascota', 'Olores', 'Ninguno de estos'],
      },
      {
        id: 'int_state',
        label: 'Estado general del interior',
        type: 'single',
        options: ['Bueno', 'Regular', 'Muy sucio'],
      },
    ],
  },
  ceramic: {
    title: 'Protección cerámica',
    questions: [
      {
        id: 'cer_previous',
        label: '¿Tiene protección cerámica previa?',
        type: 'single',
        options: ['Sí', 'No', 'No sé'],
      },
      {
        id: 'cer_duration',
        label: 'Duración de protección que te interesa',
        type: 'single',
        options: ['6 meses', '1 año', 'Hasta 3 años', 'Que me asesoren'],
      },
    ],
  },
  glass: {
    title: 'Ópticas y vidrios',
    questions: [
      {
        id: 'glass_issues',
        label: '¿Qué notás en ópticas o vidrios?',
        type: 'multi',
        options: ['Ópticas opacas', 'Rayas superficiales', 'Marcas de sarro / agua', 'Otro daño visible'],
      },
    ],
  },
};

export const unsureQuestion: Question = {
  id: 'unsure_goals',
  label: '¿Qué te gustaría mejorar?',
  type: 'multi',
  options: ['Brillo de la pintura', 'Rayas o marcas', 'Interior y tapizados', 'Proteger la pintura', 'Ópticas o vidrios', 'Prepararlo para vender'],
};

export const contactTimes = ['Mañana', 'Mediodía', 'Tarde', 'Noche', 'Cualquier horario'];
