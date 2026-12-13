# Assets visuales: qué se usa hoy y qué conviene producir

## Qué usa hoy el sitio

| Sección | Asset | Origen |
|---|---|---|
| Hero | Techo de luces hexagonales animado en canvas (`src/lib/hexCeiling.ts`) | Código propio; no usa imágenes |
| Limpieza interactiva | `img/limpieza/clean.webp`, `dirty.webp`, `mask.png` | `clean` es un render de la escena 3D. `dirty` es una composición hecha **sobre ese mismo render**, así que coinciden píxel a píxel. `mask` es la silueta del auto |
| Cerámico | `img/macro-paint-3d.webp` + gotas animadas en canvas | Macro renderizado del capot, con profundidad de campo y grading. Las gotas refractan el fondo en tiempo real |

Todo esto es **imagen ilustrativa** y el sitio lo aclara: no se presenta como trabajo real de un cliente.

## Cómo regenerar los renders

1. `npm run dev`
2. Abrí `http://localhost:5173/tools/render.html?w=1500&h=1200&shot=clean`: plano limpio.
3. Agregá `&mask=1` para la máscara por materiales (rojo pintura, verde vidrio, azul ruedas).
4. Guardá las capturas como `tools/out/clean.png` y `tools/out/mask.png`, y corré:
   `python3 tools/dirty.py` (requiere `opencv-python` y `numpy`).
5. Exportá `clean`, `dirty` y la máscara a `public/img/limpieza/` en WebP o PNG.

Planos disponibles: `hero`, `clean`, `macro`. Las imágenes de `public/img/limpieza/` están recortadas a 1320×710 (x 150–1470, y 300–1010 del render de 1500×1200).

## Upgrade recomendado: fotografía o CGI de producción

Si el negocio quiere reemplazar el 3D por material propio o generado a medida, estas son las especificaciones exactas.

### 1. Estudio cinematográfico con luces hexagonales (hero)
- Video de 6–10 s, en loop limpio, en 1920×1080 y en 1080×1920 (mobile). H.264/MP4 de 4–6 Mbps y WebM VP9. Póster en JPG/WebP.
- Estudio oscuro con techo de tubos LED hexagonales encendiéndose de adelante hacia atrás. Piso negro brillante con reflejo.
- Vehículo oscuro (negro o grafito) en tres cuartos de frente, con cámara baja (40–60 cm), dolly-in lento y barrido de luz sobre el capot.
- Acentos de luz cian (#00C8EF) y rojo (#F52B20) bajos y controlados.
- Encuadre con aire a la izquierda (desktop) o arriba (mobile) para el texto.

### 2. Vehículo oscuro en tres cuartos de frente: par sucio y limpio
- **Una sola sesión, en trípode, sin mover cámara, auto ni luces.**
- 3000×2400 px (5:4) en RAW. El auto completo ocupa el 80–85 % del ancho.
- Toma A: el auto sucio de verdad (polvo de ruta, barro seco en paneles bajos, marcas de agua, vidrios y llantas sucios).
- Toma B: el mismo auto después del detallado.
- Alinear en post (Photoshop: *Auto-Align Layers*) y exportar dos WebP de 1500×1200, más una máscara PNG con transparencia del auto.
- Si la toma real no es posible, generar B y componer A sobre B con el mismo proceso de `tools/dirty.py`.
- Las patentes van difuminadas o reemplazadas por una placa neutra.

### 3. Macro hidrofóbico
- Macro real (lente de 100 mm) de agua perlando sobre pintura negra con cerámico, en 2400×3000 px.
- Luces del estudio reflejadas en las gotas. Profundidad de campo corta.
- Ideal: un clip de 5–8 s con gotas deslizándose, en 1080×1350, MP4 y WebM.

### Prompt base para generación por IA (uso ilustrativo)
> Photorealistic automotive commercial still, glossy black unbadged sports coupe, front three-quarter low angle, dark detailing studio with a ceiling of white hexagonal LED tube lights reflected sharply on the hood, black glossy epoxy floor with mirror reflection, subtle cyan and red accent strip lights near the floor, cinematic contrast, 35mm, f/4, no logos, no license plate text, no people.

Para el par sucio/limpio, generá **solo** la versión limpia y componé la sucia sobre ella. Dos generaciones separadas no coinciden.

## Llegada del auto al estudio (hero), pendiente

El reproductor ya está programado en `src/components/HeroArrival.tsx`. Se activa al completar las rutas en `src/data/heroArrival.ts`. Mientras estén vacías, el hero muestra solo el techo de luces.

**Qué hace falta: un clip propio o con licencia de uso comercial**, renderizado o filmado para este encuadre. El sitio no genera el auto, solo lo reproduce sobre el techo animado.

### Archivos (por cada versión, escritorio y mobile)
| Archivo | Formato | Para qué |
|---|---|---|
| `arrival-desktop.webm` / `arrival-mobile.webm` | WebM VP9 **con canal alfa** (yuva420p), 2–4 Mbps | Chrome, Edge, Firefox, Android |
| `arrival-desktop.mp4` / `arrival-mobile.mp4` | HEVC **con alfa** (`hvc1`, exportado desde After Effects, Final Cut o Apple Compressor) | Safari en iPhone, iPad y Mac |
| `arrival-desktop-final.webp` / `arrival-mobile-final.webp` | Último cuadro en WebP con transparencia | Movimiento reducido, ahorro de datos o si no reproduce |

Ponelos en `public/video/` y escribí las rutas (por ejemplo `video/arrival-desktop.webm`) en `heroArrival.ts`.

### Especificación del clip
- **Escritorio:** 1920×1080, 24 o 30 fps, 6 s, sin audio. Punto de fuga del techo en **x = 1229 px, y = 540 px** (64 % / 50 %). El auto entra por ahí.
- **Mobile:** 1080×1920, 6 s, punto de fuga en **x = 540, y = 960** (centro). Al estacionar, el auto debe quedar entre el 25 % y el 45 % del alto de pantalla, porque el texto ocupa la mitad inferior.
- **Fondo transparente.** Solo el auto, su sombra de contacto y un reflejo tenue en el piso. Sin techo, paredes ni piso visibles: el techo animado del sitio queda detrás.
- **Secuencia:**
  - 0–1 s: vacío.
  - 1–2 s: dos faros en el punto de fuga.
  - 2–4,5 s: avance con ruedas girando, siguiendo el eje del pasillo.
  - 4,5–6 s: giro suave a tres cuartos de frente, frenado, faros que bajan y barrido de luz sobre la carrocería.
  - El último cuadro queda fijo.
- **Encuadre final en escritorio:** el auto entero entre el 55 % y el 97 % del ancho, apoyado alrededor del 85 % del alto, sin pisar la columna del texto (0–50 %).
- **Iluminación:** reflejos de tubos hexagonales blancos sobre el capot y el parabrisas, y acentos sutiles cian (#00C8EF) y rojo (#F52B20) bajos.
- **Vehículo:** grafito metalizado. Si se usa un modelo de marca real (por ejemplo, Porsche 911 GT3), el material tiene que ser propio o con licencia que permita uso publicitario. Conviene no mostrar logos legibles, para que no parezca una asociación con la marca.

### Cómo producirlo
1. **3D (recomendado):** un modelo licenciado de alta calidad, renderizado en Blender (Cycles) o Unreal con fondo transparente, usando una cámara que copie la perspectiva del techo. Exportar una secuencia PNG con alfa y codificar:
   `ffmpeg -framerate 30 -i f_%04d.png -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 3M -an arrival-desktop.webm`
2. **Video filmado:** grabar el auto entrando al estudio real con la cámara fija, recortarlo con rotoscopia y exportar con alfa. Lleva más trabajo de post.

## Ajustes finales (frenado del video y reflejos)

- `public/video/arrival.mp4` / `arrival.webm` (10 s): generados con `tools/video-settle.py` a partir de la salida de `tools/video-arrival.py`. Hasta los 4,5 s el clip corre a velocidad normal; después la reproducción desacelera de forma continua (cuadros intermedios por flujo óptico) y se detiene exactamente en el último cuadro original, así las ruedas frenan junto con el auto y el cuadro estacionado queda quieto. `arrival-final.webp` y `arrival-poster.webp` no cambian.
- `public/img/limpieza/clean.webp`: reflejos corregidos con `tools/clean-highlights.py` a partir del render original. Separa la pintura (negro con el sombreado de las curvas) de la capa de reflejo y solo modifica esta última: ~50 % menos intensidad en capot, parabrisas, techo y guardabarros superiores, líneas más finas y de borde suave, sin halo difuso. El lateral y las llantas casi no se tocan. El reflejo móvil del canvas (`CleanReveal.tsx`) también es más suave.
