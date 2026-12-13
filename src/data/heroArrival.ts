/**
 * Llegada del auto en el hero.
 * Video sin transparencia (fondo negro): el negro se llevó al color exacto del sitio
 * (#080A0D) y los bordes se funden con máscaras CSS. Se reproduce una vez, sin audio,
 * y se congela en el último cuadro.
 * Fuente: Porsche_driving_and_parking_625102f9.mp4 (texto "45%" tapado, sin audio).
 */
export const heroArrival = {
  /** H.264, compatible con todos los navegadores */
  mp4: 'video/arrival.mp4' as string | null,
  /** VP9, más liviano (Chrome, Firefox, Android) */
  webm: 'video/arrival.webm' as string | null,
  /** primer cuadro, liviano: se ve al instante mientras carga el video */
  poster: 'video/arrival-poster.webp' as string | null,
  /** último cuadro: reducir movimiento, ahorro de datos o si no puede reproducirse */
  finalFrame: 'video/arrival-final.webp' as string | null,
  /** demora antes de empezar, para que el techo empiece a encenderse primero (ms) */
  delay: 500,
};
