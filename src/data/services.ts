/**
 * Catálogo de servicios de Dr Detail.
 * Fuente: catálogo original del negocio (PDF). Todo el contenido se transcribió
 * sin agregar precios, garantías ni duraciones que no figuren en el catálogo.
 *
 * Para editar un servicio, modificá su objeto. Para agregar uno nuevo, sumalo al
 * array `services` con un `id` único y su imagen en /public/img/servicios/.
 */

export type CategoryId = 'detallado' | 'pintura' | 'proteccion' | 'cristales' | 'interior' | 'especiales';

/** Grupos de preguntas que se muestran en el paso 3 del configurador. */
export type ConditionGroup = 'paint' | 'interior' | 'ceramic' | 'glass';

export interface IncludeGroup {
  title: string;
  items: string[];
}

export interface Service {
  id: string;
  name: string;
  short: string;
  category: CategoryId;
  image: string;
  imageAlt: string;
  /** ¿En qué consiste? */
  consists: string[];
  /** ¿Cuándo se aconseja? (solo si figura en el catálogo) */
  recommended?: string[];
  /** ¿Cómo se realiza? Pasos en orden */
  process?: string[];
  /** Lo que incluye (paquetes de detallado y motos) */
  includes?: IncludeGroup[];
  benefits: string[];
  /** Duración de la protección, solo si está documentada */
  duration?: string;
  /** Opcionales mencionados en el catálogo */
  extras?: string[];
  conditions: ConditionGroup[];
  keywords: string;
}

export const categories: { id: CategoryId; label: string }[] = [
  { id: 'detallado', label: 'Detallado' },
  { id: 'pintura', label: 'Pintura' },
  { id: 'proteccion', label: 'Protección' },
  { id: 'cristales', label: 'Ópticas y vidrios' },
  { id: 'interior', label: 'Interior' },
  { id: 'especiales', label: 'Venta y motos' },
];

export const services: Service[] = [
  {
    id: 'detallado-standard',
    name: 'Detallado Standard',
    short: 'Lavado y acondicionamiento completo de carrocería, interiores y motor.',
    category: 'detallado',
    image: 'img/servicios/standard.webp',
    imageAlt: 'Limpieza del volante con microfibra durante un detallado interior',
    consists: [
      'Un detallado integral que combina el lavado exterior completo con snow foam, la limpieza del motor y una limpieza y desinfección cuidada de todo el interior, terminando con el acondicionamiento de plásticos, cueros y cubiertas.',
    ],
    includes: [
      {
        title: 'Carrocería',
        items: [
          'Lavado exterior completo con shampoo alcalino (snow foam)',
          'Lavado de motor con agentes desengrasantes',
          'Limpieza detallada a pincel de burletes y plásticos externos',
          'Limpieza detallada de ruedas (colocadas)',
          'Limpieza de vidrios con desincrustante ácido',
          'Limpieza detallada de guardabarros',
        ],
      },
      {
        title: 'Interiores',
        items: [
          'Aspirado, limpieza y desinfección de tapizados y alfombras',
          'Limpieza de paneles, puertas, torpedo y consola central',
          'Limpieza detallada de vidrios internos',
          'Limpieza detallada de plásticos internos',
        ],
      },
      {
        title: 'Acondicionamiento',
        items: [
          'Encerado a máquina con cera líquida',
          'Revitalizador de plásticos internos y externos',
          'Acondicionador para cubiertas',
          'Perfume para telas y tapizados',
          'Acondicionador de cueros',
        ],
      },
    ],
    benefits: [
      'Exterior, motor e interior resueltos en un mismo servicio',
      'Tapizados y alfombras aspirados, limpios y desinfectados',
      'Encerado a máquina y plásticos revitalizados',
    ],
    conditions: ['interior'],
    keywords: 'lavado completo snow foam motor interior aspirado encerado cera liquida',
  },
  {
    id: 'detallado-premium',
    name: 'Detallado Premium',
    short: 'El detallado más completo: ruedas fuera del vehículo, vapor, techo y cera carnaúba.',
    category: 'detallado',
    image: 'img/servicios/premium.webp',
    imageAlt: 'Limpieza a pincel del panel de puerta durante un detallado premium',
    consists: [
      'La versión más profunda del detallado. Suma la limpieza de ruedas fuera del vehículo, guardabarros con vapor, emblemas y parrillas, techo interior y cinturones de seguridad, con revitalizadores premium y cera carnaúba en pasta.',
    ],
    includes: [
      {
        title: 'Carrocería',
        items: [
          'Lavado exterior completo con shampoo alcalino (snow foam)',
          'Lavado de motor con agentes desengrasantes',
          'Limpieza detallada a pincel de burletes y plásticos externos',
          'Limpieza detallada de emblemas y parrillas',
          'Limpieza detallada de ruedas (fuera del vehículo)',
          'Limpieza detallada de guardabarros con vapor',
          'Limpieza de vidrios con desincrustante ácido',
        ],
      },
      {
        title: 'Interiores',
        items: [
          'Aspirado, limpieza y desinfección de alfombras, tapizados y techo',
          'Limpieza de paneles, puertas, torpedo y consola central',
          'Limpieza detallada de plásticos internos',
          'Limpieza detallada de vidrios internos',
          'Limpieza de cinturones de seguridad',
        ],
      },
      {
        title: 'Acondicionamiento',
        items: [
          'Revitalizador premium de plásticos externos',
          'Revitalizador premium de plásticos internos',
          'Acondicionador para cueros',
          'Perfume para telas y tapizados',
          'Cera carnaúba en pasta 3M (1 mes de protección)',
          'Sellador acrílico para neumáticos',
        ],
      },
    ],
    benefits: [
      'Ruedas desmontadas para una limpieza a fondo',
      'Guardabarros con vapor, techo y cinturones incluidos',
      'Cera carnaúba en pasta 3M y sellador acrílico para neumáticos',
    ],
    duration: 'Cera carnaúba en pasta 3M: 1 mes de protección, según el catálogo.',
    conditions: ['interior'],
    keywords: 'completo ruedas vapor techo cinturones carnauba 3m emblemas parrillas',
  },
  {
    id: 'tratamiento-acrilico',
    name: 'Tratamiento Acrílico',
    short: 'Una capa extra de protección que aporta dureza y brillo a la pintura.',
    category: 'proteccion',
    image: 'img/servicios/acrilico.webp',
    imageAlt: 'Frente de un auto rojo con pintura brillante',
    consists: [
      'El objetivo de este tratamiento es dotar a la laca o barniz original del vehículo de una capa extra de protección superficial.',
      'El sellador acrílico se adhiere por contacto a la pintura del vehículo, aportando dureza y brillo.',
    ],
    process: [
      'Lavado profundo y detallado de todo el vehículo con shampoo alcalino (snow foam).',
      'Descontaminación de la pintura con claybar y agente lubricante.',
      'Opcionalmente, un paso de corrección y abrillantado de la pintura si así lo requiere.',
      'Aplicación del sellador acrílico y curado por el tiempo que requiere.',
    ],
    benefits: [
      'Capa extra de protección sobre la laca original',
      'Aporta dureza y brillo a la pintura',
    ],
    duration: 'Según el fabricante, 6 meses de protección (con mantenimiento adecuado).',
    extras: ['Corrección y abrillantado previo de la pintura, si el vehículo lo requiere.'],
    conditions: ['paint'],
    keywords: 'sellador acrilico proteccion brillo laca barniz claybar',
  },
  {
    id: 'abrillantado-3-en-1',
    name: 'Abrillantado 3 en 1',
    short: 'Pule, abrillanta y encera en un solo paso para renovar el brillo original.',
    category: 'pintura',
    image: 'img/servicios/abrillantado.webp',
    imageAlt: 'Detailer puliendo la carrocería con máquina rotoorbital',
    consists: [
      'El objetivo es renovar el brillo de la pintura original del vehículo, haciendo una pequeña corrección de la superficie de la laca con una sola pasada de máquina.',
      'Se utiliza una pasta 3 en 1 que pule, abrillanta y encera en un solo paso.',
    ],
    recommended: [
      'Cuando la pintura denota cierta opacidad, falta de brillo y muy leve daño superficial (rayas, manchas, etc.).',
    ],
    process: [
      'Lavado profundo y detallado de todo el vehículo con shampoo alcalino (snow foam).',
      'Descontaminación de la pintura con claybar y agente lubricante.',
      'Protección de todas las partes sensibles de la carrocería con cinta de enmascarar automotriz.',
      'Aplicación de pasta de pulir 3 en 1 con máquina rotoorbital hasta lograr la corrección deseada.',
      'Acondicionamiento del vehículo con productos de primera calidad.',
    ],
    benefits: [
      'Recupera el brillo de la pintura original',
      'Corrige daños superficiales muy leves',
      'Pule, abrillanta y encera en un solo paso',
    ],
    conditions: ['paint'],
    keywords: 'pulido brillo opaco rayas manchas cera rotoorbital',
  },
  {
    id: 'correccion-de-pintura',
    name: 'Corrección de Pintura',
    short: 'Remueve rayones, swirls, manchas y hologramas cuidando la laca.',
    category: 'pintura',
    image: 'img/servicios/correccion.webp',
    imageAlt: 'Detailer corrigiendo la pintura de un auto negro con pulidora',
    consists: [
      'Se trabaja sobre la pintura sana del vehículo para remover la mayor cantidad de defectos que pudiera tener: rayones, swirls, manchas, piel de durazno, hologramas, etc.',
      'Siempre considerando que la laca es la principal protección de la pintura del vehículo y debe ser resguardada.',
    ],
    recommended: [
      'Cuando la pintura presenta un daño considerable que no puede ser removido por un simple abrillantado superficial.',
      'Si el defecto es grave, puede ser necesario incluso un lijado previo.',
    ],
    process: [
      'Lavado profundo y detallado de todo el vehículo con shampoo alcalino (snow foam).',
      'Descontaminación de la pintura con claybar y agente lubricante.',
      'Protección de todas las partes sensibles de la carrocería con cinta de enmascarar automotriz.',
      'Aplicación de pasta de pulir con máquina rotoorbital hasta lograr la corrección deseada.',
      'Pasta de finish o brillo para dar el acabado final.',
      'Acondicionamiento del vehículo con productos de primera calidad.',
    ],
    benefits: [
      'Remueve la mayor cantidad posible de defectos',
      'Trabajo que resguarda la laca original',
      'Acabado final con pasta de finish',
    ],
    conditions: ['paint'],
    keywords: 'rayones swirls hologramas piel de durazno manchas pulido lijado',
  },
  {
    id: 'pulido-de-opticas',
    name: 'Pulido de Ópticas',
    short: 'Recupera la transparencia de faros dañados por los rayos UV.',
    category: 'cristales',
    image: 'img/servicios/opticas.webp',
    imageAlt: 'Óptica delantera de un auto verde con reflejos de luz',
    consists: [
      'Tratamiento que se realiza en los faros con el objetivo de recuperar la transparencia del acrílico o policarbonato dañado por los rayos UV.',
    ],
    recommended: [
      'Cuando el recubrimiento de fábrica de los faros se dañó por la radiación solar, o sufrieron daños leves en la superficie, al punto de que ya no iluminan como debieran.',
    ],
    process: [
      'Enmascarado de la periferia del faro a tratar.',
      'Lijado en 6 etapas, utilizando distintos granos de mayor a menor.',
      'Pulido a máquina en 2 pasos.',
      'Aplicación de un sellador cerámico protector.',
    ],
    benefits: [
      'Faros más transparentes',
      'Mejor iluminación',
      'Terminación con sellador cerámico protector',
    ],
    duration: 'El sellador cerámico protector ofrece 1 año de garantía, según el catálogo.',
    conditions: ['glass'],
    keywords: 'faros opticas opacas amarillas uv policarbonato luces',
  },
  {
    id: 'pulido-de-vidrios',
    name: 'Pulido de Vidrios',
    short: 'Remueve sarro y rayas superficiales y mejora la transparencia.',
    category: 'cristales',
    image: 'img/servicios/vidrios.webp',
    imageAlt: 'Vidrios laterales brillantes de un vehículo negro en el estudio',
    consists: [
      'El objetivo es remover marcas de sarro y rayas superficiales, y mejorar la transparencia del vidrio, muchas veces dañado por la fricción con burletes o escobillas.',
    ],
    process: [
      'Lavado y descontaminación de los vidrios a restaurar con desincrustante ácido.',
      'Protección de las zonas sensibles.',
      'Corrección y nivelación del vidrio con máquina pulidora, pad de fieltro y pasta de pulir a base de óxido de cerio.',
      'Enjuague con abundante agua y secado.',
    ],
    benefits: [
      'Elimina marcas de sarro',
      'Reduce rayas superficiales de burletes y escobillas',
      'Mejora la transparencia',
    ],
    extras: ['Sellador cerámico impermeabilizante con efecto hidrorrepelente activo.'],
    conditions: ['glass'],
    keywords: 'vidrios parabrisas sarro rayas escobillas oxido de cerio hidrorrepelente',
  },
  {
    id: 'ceramico-0km',
    name: 'Tratamiento Cerámico 0 km',
    short: 'Protección cerámica desde el primer minuto para vehículos nuevos.',
    category: 'proteccion',
    image: 'img/servicios/ceramico-0km.webp',
    imageAlt: 'Aplicación de sellador cerámico sobre la carrocería',
    consists: [
      'Un tratamiento cerámico siempre tiene el objetivo de brindar una protección extra de máxima calidad a la pintura del vehículo, resguardando las características originales de la pintura de fábrica.',
      'Se utilizan compuestos basados en óxido de silicio. También se pueden aplicar selladores cerámicos en ruedas, plásticos, faros, cueros, vidrios e inclusive motores.',
    ],
    recommended: [
      'En vehículos nuevos se aconseja colocar un sellador cerámico desde el primer minuto.',
      'La mayoría de los 0 km ya fueron rodados o expuestos a agresiones (intemperie, lavado con cepillo, roces, incluso daños leves) antes de ser entregados.',
    ],
    process: [
      'Lavado profundo y detallado con shampoo alcalino (snow foam).',
      'Descontaminación de la pintura con claybar, agentes lubricantes y removedores de brea o sarro si corresponde.',
      'Opcionalmente, correcciones de pintura y/o abrillantado si fueran necesarias.',
      'Colocación del sellador cerámico en toda la superficie y curado durante el tiempo requerido.',
    ],
    benefits: [
      'Protege la pintura de fábrica desde el inicio',
      'Compuestos basados en óxido de silicio',
      'Aplicable también en ruedas, plásticos, faros, cueros, vidrios y motores',
    ],
    duration: 'Protección de 1 a 3 años. Los selladores ofrecen hasta 6 meses, 1 año o hasta 3 años, según el producto.',
    conditions: ['ceramic'],
    keywords: 'ceramico 0km nuevo sellador oxido de silicio proteccion',
  },
  {
    id: 'tratamiento-ceramico',
    name: 'Tratamiento Cerámico',
    short: 'Protección de máxima calidad para 0 km, repintados o vehículos con kilómetros.',
    category: 'proteccion',
    image: 'img/servicios/ceramico.webp',
    imageAlt: 'Mano con guante aplicando sellador cerámico sobre pintura brillante',
    consists: [
      'Un tratamiento cerámico siempre tiene el objetivo de brindar una protección extra de máxima calidad a la pintura del vehículo, resguardando las características originales de la pintura de fábrica.',
      'Se utilizan compuestos basados en óxido de silicio. También se pueden aplicar selladores cerámicos en ruedas, plásticos, faros, cueros, vidrios e inclusive motores.',
    ],
    recommended: [
      'Siempre es aconsejable: ya sea un vehículo 0 km, un vehículo repintado o uno que ya tiene kilómetros recorridos.',
      'Siempre es mejor prevenir que curar, y el sellador cerámico cumple esa función.',
    ],
    process: [
      'Lavado profundo y detallado con shampoo alcalino (snow foam).',
      'Descontaminación de la pintura con claybar, agentes lubricantes y removedores de brea o sarro si corresponde.',
      'Correcciones de pintura y/o abrillantado para eliminar defectos.',
      'Colocación del sellador cerámico en toda la superficie y curado durante el tiempo requerido.',
    ],
    benefits: [
      'Protección extra de máxima calidad',
      'Resguarda las características de la pintura original',
      'Apto para 0 km, repintados o vehículos usados',
    ],
    duration: 'Protección de 1 a 3 años. Los selladores ofrecen hasta 6 meses, 1 año o hasta 3 años, según el producto.',
    conditions: ['ceramic', 'paint'],
    keywords: 'ceramico sellador oxido de silicio proteccion repintado usado',
  },
  {
    id: 'higienizacion-interna',
    name: 'Higienización Interna y Limpieza de Tapizados',
    short: 'Limpieza y desinfección profunda de tapizados de tela, pana o cuero.',
    category: 'interior',
    image: 'img/servicios/interiores.webp',
    imageAlt: 'Desinfección del interior de un auto con máquina de vapor',
    consists: [
      'El objetivo es realizar una limpieza y una desinfección profundas en los tapizados del vehículo.',
    ],
    recommended: [
      'Cuando los tapizados sufrieron algún tipo de daño por derrames de líquidos, alimentos, roces, grasitud de animales, etc.',
      'Un lavado profundo de las telas logra una desinfección y un acabado óptimo.',
    ],
    process: [
      'Limpieza de tapizados de tela, pana o cuero con productos de primera calidad.',
      'Trabajo con cepillos y brochas, junto con agentes limpiadores de máxima efectividad.',
      'Máquina extractora de líquidos y máquina de vapor para la desinfección.',
    ],
    benefits: [
      'Desinfección profunda con vapor',
      'Extracción de líquidos y suciedad de las telas',
      'Apto para tela, pana o cuero',
    ],
    extras: ['Selladores cerámicos para cueros o protectores impermeabilizantes de telas.'],
    conditions: ['interior'],
    keywords: 'tapizados asientos manchas olor mascotas pelos vapor cuero tela pana',
  },
  {
    id: 'preparacion-para-la-venta',
    name: 'Preparación para la Venta',
    short: 'La mejor versión de tu vehículo para venderlo más rápido y mejor.',
    category: 'especiales',
    image: 'img/servicios/preventa.webp',
    imageAlt: 'Consola central y palanca de cambios de un interior impecable',
    consists: [
      'Siempre que necesites vender un vehículo, te aconsejamos consultar por este tratamiento. Permite aumentar el valor de venta de la unidad y reducir el tiempo de publicación.',
      'Un vehículo bien presentado se vende más rápido y a mejor precio.',
    ],
    recommended: ['Siempre que vayas a vender tu vehículo.'],
    process: [
      'Lavado profundo y detallado de cada pieza y cada rincón: carrocería, motor, bajos, pasaruedas, llantas e interiores.',
      'Descontaminación de la pintura con claybar, agentes lubricantes y removedores de brea o sarro si corresponde.',
      'Corrección de defectos de pintura con técnicas y productos de pulido y abrillantado. De ser necesario, pequeños retoques de pintura con color original.',
      'Remoción de calcos o insignias no originales y de polarizados viejos o degradados.',
      'Acondicionamiento completo.',
    ],
    benefits: [
      'Ayuda a aumentar el valor de venta',
      'Reduce el tiempo de publicación',
      'Presenta la mejor versión posible del vehículo',
    ],
    conditions: ['paint', 'interior'],
    keywords: 'venta vender preventa valor publicacion calcos polarizado retoques',
  },
  {
    id: 'detailing-de-motos',
    name: 'Detailing de Motos',
    short: 'Detallado premium, correcciones y selladores también para motocicletas.',
    category: 'especiales',
    image: 'img/servicios/motos.webp',
    imageAlt: 'Carenado de una motocicleta deportiva',
    consists: [
      'Ofrecemos el servicio de detallado premium también para motocicletas.',
      'De ser necesario, también realizamos correcciones y abrillantado de la pintura con pulido a máquina rotativa o rotoorbital, pads y pulimentos de primera calidad.',
    ],
    includes: [
      {
        title: 'Detallado',
        items: [
          'Lavado exterior con espuma (snow foam)',
          'Limpieza de plásticos y gomas',
          'Limpieza de ruedas',
          'Limpieza de la correa',
          'Limpieza de la suspensión',
          'Limpieza del carenado',
          'Limpieza de la burbuja',
          'Limpieza del asiento',
          'Protección básica de los plásticos',
          'Limpieza detallada del escape',
        ],
      },
    ],
    recommended: [
      'Las pinturas de las motos se comportan igual que las de los vehículos de 4 ruedas, por eso se recomiendan selladores cerámicos después de trabajos de corrección o abrillantado.',
    ],
    benefits: [
      'Detallado premium pensado para motos',
      'Correcciones y abrillantado de pintura',
      'Selladores para pintura, plásticos, faros o llantas',
    ],
    duration: 'Selladores con protección por hasta 6 meses, 1 año o hasta 3 años (con mantenimiento adecuado), según el producto.',
    conditions: ['paint', 'ceramic'],
    keywords: 'moto motocicleta carenado burbuja escape cadena correa',
  },
];

export const serviceById = (id: string) => services.find((s) => s.id === id);

/** Filas de la comparación Standard vs Premium (transcriptas del catálogo). */
export const comparison: { area: string; label: string; standard: string | boolean; premium: string | boolean }[] = [
  { area: 'Carrocería', label: 'Lavado exterior con snow foam', standard: true, premium: true },
  { area: 'Carrocería', label: 'Lavado de motor con desengrasantes', standard: true, premium: true },
  { area: 'Carrocería', label: 'Burletes y plásticos externos a pincel', standard: true, premium: true },
  { area: 'Carrocería', label: 'Emblemas y parrillas', standard: false, premium: true },
  { area: 'Carrocería', label: 'Ruedas', standard: 'Colocadas', premium: 'Fuera del vehículo' },
  { area: 'Carrocería', label: 'Guardabarros', standard: 'Limpieza detallada', premium: 'Con vapor' },
  { area: 'Carrocería', label: 'Vidrios con desincrustante ácido', standard: true, premium: true },
  { area: 'Interiores', label: 'Aspirado, limpieza y desinfección', standard: 'Tapizados y alfombras', premium: 'Alfombras, tapizados y techo' },
  { area: 'Interiores', label: 'Paneles, puertas, torpedo y consola', standard: true, premium: true },
  { area: 'Interiores', label: 'Plásticos y vidrios internos', standard: true, premium: true },
  { area: 'Interiores', label: 'Cinturones de seguridad', standard: false, premium: true },
  { area: 'Acondicionamiento', label: 'Revitalizador de plásticos', standard: 'Internos y externos', premium: 'Premium, internos y externos' },
  { area: 'Acondicionamiento', label: 'Acondicionador de cueros', standard: true, premium: true },
  { area: 'Acondicionamiento', label: 'Perfume para telas y tapizados', standard: true, premium: true },
  { area: 'Acondicionamiento', label: 'Cera', standard: 'Encerado a máquina con cera líquida', premium: 'Carnaúba en pasta 3M (1 mes de protección)' },
  { area: 'Acondicionamiento', label: 'Neumáticos', standard: 'Acondicionador para cubiertas', premium: 'Sellador acrílico' },
];
