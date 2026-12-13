/**
 * Datos de contacto y marca de Dr Detail.
 * Editá este archivo para actualizar teléfono, email, redes o textos de confianza.
 */
export const contact = {
  brand: 'Dr Detail Premium Detailing',
  shortBrand: 'Dr Detail',
  city: 'Bahía Blanca',
  region: 'Buenos Aires, Argentina',
  slogan: 'Detalles que brillan. Cuidados que impresionan.',
  /** Número en formato internacional sin "+" ni espacios, usado para wa.me */
  whatsappNumber: '5492914622755',
  whatsappDisplay: '+54 9 291 462-2755',
  email: 'pavlo_bahia@hotmail.com',
  instagramUrl: 'https://www.instagram.com/doctordetail.autocare/',
  instagramHandle: '@doctordetail.autocare',
  /**
   * URL de las reseñas de Google. Dejar en null hasta confirmarla con el negocio:
   * mientras sea null, el botón de reseñas no se muestra.
   */
  googleReviewsUrl: 'https://share.google/etxw1Mp0JOW2vcgHL' as string | null,
} as const;

/** Datos de confianza tal como los declara el negocio en su perfil de Instagram. */
export const trust = {
  customers: 300,
  googleStars: 5,
  partner: 'NASIOL Partner',
};

export const whatsappLink = (text?: string) =>
  `https://wa.me/${contact.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
