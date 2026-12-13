/**
 * Reseñas de Google de Dr Detail.
 * Transcriptas textualmente de capturas del Perfil de Empresa de Google (13/12/2026).
 * No editar el texto. Las marcadas como `excerpt` son extractos: el texto completo
 * no era visible en las capturas.
 * No hay enlaces individuales por reseña: cada tarjeta abre el perfil.
 */
export interface Review {
  author: string;
  rating: number;
  text: string;
  date?: string;
  excerpt?: boolean;
}

export const googleProfile = {
  url: 'https://share.google/etxw1Mp0JOW2vcgHL',
  /** Completar cuando se confirmen (no inventar): calificación promedio y total de reseñas */
  rating: null as number | null,
  count: null as number | null,
};

export const reviews: Review[] = [
  {
    author: 'Ignacio Andrés Lizarraga',
    rating: 5,
    text: 'Excelente el trabajo que hizo con el auto. Lo dejó como nuevo, tanto fuera por dentro. Limpieza + corrección de rayones + pulido y abrillantado. Muy prolijo y en los días que me había dicho. Lo recomiendo.',
  },
  {
    author: 'Joaquin Freije',
    rating: 5,
    text: 'Increíble el trabajo, dejó mi Punto Sporting como si fuese nuevo, hizo todas las correcciones que me esperaba y más. El cerámico impecable, las ópticas lo mejor de todo. Volvería sin dudarlo.',
  },
  {
    author: 'lucho Di Meglio',
    rating: 5,
    text: 'Impecable trabajo, está en todos los detalles, excelente atención y profesionalismo. 10 puntos.',
  },
  {
    author: 'Tomi Benedetti',
    rating: 5,
    text: 'Muy buen trabajo, te orienta y asesora con el post-mantenimiento para no desperdiciar el trabajo realizado. y tambien muy buen precio a comparación de los demás en la ciudad, se valora.',
  },
  {
    author: 'Daiana Baumgaertner',
    rating: 5,
    text: 'Excelente laburo de Pablo, estuvo en todos los detalles y la entrega fue en tiempo y forma ! Me dejó el c3 hermoso , me mejoró detalle de pintura , restauración de Opticas y volante …súper recomendable ..',
    excerpt: true,
  },
  {
    author: 'Federico Emanuel Muñiz',
    rating: 5,
    text: 'Recomiendo el trabajo y el profesionalismo de Dr. Detail. Llevé mi vehículo afectado por la inundación y al retirarlo me hizo acordar a cuando lo retiré de la agencia 0km. Si queres dejar tu auto nuevo, llámalo a Pablo y pedile un turno. Gracias 🙌',
  },
  {
    author: 'Silvia Perez',
    rating: 5,
    text: 'Impecable , muy profesional y sin duda una persona idónea e integra. Un placer haberlo encontrado , puso luz en nuestra desolación tras la inundacion en Bahia recuperando nuestra querida Vity ! Muy agradecidos por tanto 🙌 !',
  },
  {
    author: 'Karina Dietrich',
    rating: 5,
    text: 'Excelente trabajo. Puntualidad y atención. No se si se ve mucho en la foto pero está el trabajo a la derecha y a la izquierda como estaba antes',
  },
  {
    author: 'Alejandro Striebeck Lote 113',
    rating: 5,
    text: 'Muy buen lugar, atención y servicio, realmente recomendable! Encima muy bien con los precios!',
  },
  {
    author: 'Mariano Daniel Tadin',
    rating: 5,
    text: 'Muy prolijo y dedicado, lleve mi bmw para un tratamiento y realmente note un cambio. Gracias pablo. …',
    excerpt: true,
  },
];
