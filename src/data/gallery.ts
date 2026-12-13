/**
 * Fotos reales del estudio tomadas del Instagram de Dr Detail.
 * Las patentes se difuminaron y se quitaron los íconos de Instagram.
 * Para producción conviene reemplazarlas por los originales en alta resolución.
 */
export interface Photo {
  src: string;
  alt: string;
  caption: string;
  shape?: 'tall' | 'wide' | 'close';
}

const g = (id: string) => `img/galeria/${id}.webp`;


export const instagramPhotos: Photo[] = [
  { src: g('5182-3-2'), alt: 'Auto blanco deportivo con el capot abierto', caption: '' },
  { src: g('5182-2-0'), alt: 'Vano motor de un auto rojo con el capot abierto', caption: '' },
  { src: g('5182-2-1'), alt: 'SUV gris en exterior, vista de tres cuartos', caption: '' },
  { src: g('5182-2-2'), alt: 'Frente de un auto blanco', caption: '' },
  { src: g('5182-3-1'), alt: 'Lateral de un crossover rojo y su llanta', caption: '' },
  { src: g('5181-1-2'), alt: 'Auto blanco en el estudio con luces hexagonales', caption: '' },
  { src: g('5181-2-0'), alt: 'Camioneta dorada bajo el techo de luces del estudio', caption: '' },
  { src: g('5181-0-1'), alt: 'Auto blanco en el estudio', caption: '' },
];
