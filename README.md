# Dr Detail Premium Detailing: sitio web

Sitio de una sola página para **Dr Detail Premium Detailing** (Bahía Blanca). Está hecho con React, TypeScript, Vite y GSAP. No usa backend ni APIs pagas: las solicitudes de presupuesto se envían por WhatsApp (click-to-chat).

## Requisitos

- Node.js 20 o superior
- npm

```bash
npm install
npm run dev       # servidor local en http://localhost:5173
npm run build     # genera la versión final en /dist
npm run preview   # sirve /dist localmente para revisarla
```

## Dónde editar el contenido

Todo el contenido editable está centralizado en `src/data/`.

| Qué cambiar | Archivo |
|---|---|
| WhatsApp, email, Instagram, slogan, URL de reseñas de Google | `src/data/contact.ts` |
| Datos de confianza (+300 clientes, 5 estrellas, NASIOL) | `src/data/contact.ts` → `trust` |
| Los 12 servicios: textos, pasos, beneficios, duración, foto | `src/data/services.ts` |
| Tabla comparativa Standard vs Premium | `src/data/services.ts` → `comparison` |
| Categorías del catálogo | `src/data/services.ts` → `categories` |
| Preguntas del paso 3 del configurador | `src/data/quote.ts` |
| Fotos del bloque de Instagram | `src/data/gallery.ts` |

### Cambiar el número de WhatsApp

En `src/data/contact.ts`:

```ts
whatsappNumber: '5492914622755',      // formato internacional, sin + ni espacios
whatsappDisplay: '+54 9 291 462-2755', // cómo se muestra en pantalla
```

Todos los botones de WhatsApp y el mensaje del presupuesto usan este dato.

### Video del hero (llegada del auto)

- Archivos: `public/video/arrival.webm`, `arrival.mp4` y `arrival-final.webp`. Se configuran en `src/data/heroArrival.ts`.
- Origen: el video que nos pasaron, con el texto "45 %" tapado, sin audio y con el negro llevado al color exacto del sitio (#080A0D). Así el video se funde con el fondo, y los bordes se disuelven con máscaras CSS.
- Se reproduce una sola vez y se congela en el último cuadro. Con movimiento reducido, ahorro de datos o si el navegador bloquea la reproducción automática, muestra el último cuadro fijo.
- Procesado con `tools/video-arrival.py` (OpenCV + ffmpeg): tapa el "45 %", neutraliza el tinte del piso, baja un 40 % el reflejo y apaga el marmolado hacia los costados, sin tocar el auto. Después se codifica a MP4 y WebM.
- En escritorio, la toma arranca alineada con el punto de fuga del techo y se desliza a su lugar antes de estacionar (solo traslación, sin escalar).
- Versión anterior, solo con ffmpeg:
  `ffmpeg -i fuente.mp4 -an -vf "drawbox=x=0:y=20:w=120:h=72:color=black@1:t=fill,lutrgb=r='val*247/255+8':g='val*245/255+10':b='val*242/255+13',format=yuv420p" -c:v libx264 -crf 21 -movflags +faststart arrival.mp4`

### Reseñas de Google (sección "Los resultados hablan por nosotros")

1. Cargá la URL del perfil verificado en `googleReviewsUrl` (`src/data/contact.ts`). Con eso aparece el botón "Ver todas las reseñas en Google".
2. En `src/data/reviews.ts`:
   - poné `verified: true`, `rating` (por ejemplo `4.9`) y `count` (cantidad total de reseñas), tal como figuran en Google;
   - agregá reseñas reales en `reviews` (nombre visible, estrellas, texto o extracto textual y fecha).
3. Con al menos una reseña aparece la cinta animada. Avanza sola, se pausa al pasar el mouse o al tocarla, y se puede arrastrar con el dedo. Debajo aclara que es una selección y no un feed en vivo.

No uses texto inventado ni editado. Si en algún momento se quiere un feed en vivo, hace falta la API de Google Places, que requiere una clave y facturación de Google Cloud.

### Botón "Enviar solicitud por WhatsApp"

Es un enlace estándar `https://wa.me/5492914622755?text=…`, con el mensaje codificado con `encodeURIComponent` (`src/lib/whatsapp.ts`). Se abre en la misma pestaña, sin ventanas ni pasos intermedios. En el celular abre la app de WhatsApp; en una computadora, la página de WhatsApp desde la que se sigue a la app o a WhatsApp Web. El navegador o el sistema pueden pedir confirmación para abrir la app: eso no depende del sitio.

### Agregar el link de reseñas de Google

Cuando el negocio confirme la URL de su perfil de Google, cargala en `googleReviewsUrl` (`src/data/contact.ts`). Mientras sea `null`, el botón "Ver reseñas" no aparece.

### Editar o agregar un servicio

Cada servicio de `src/data/services.ts` tiene estos campos:

- `id`: identificador único sin espacios. También se usa en el mensaje de WhatsApp.
- `name`, `short`: el nombre y una descripción corta.
- `category`: una de las categorías de `categories`.
- `image`: la ruta de la foto en `public/img/servicios/`.
- `consists`, `recommended`, `process`, `includes`, `benefits`, `extras`: las secciones del detalle. Si un campo opcional no está, su sección no se muestra.
- `duration`: la duración de la protección. **Cargala solo si está documentada.**
- `conditions`: qué preguntas se muestran en el paso 3 (`paint`, `interior`, `ceramic`, `glass`).
- `keywords`: palabras extra para el buscador.

El servicio nuevo aparece solo en el catálogo, en el buscador y en el configurador.

### Escena 3D y efectos visuales

- **Hero:** techo de luces LED hexagonales animado en canvas (`src/lib/hexCeiling.ts`), con un reflejo de luz sutil que recorre el piso. No usa fotos ni 3D.
- **Escena 3D (solo herramienta):** `src/three/studio.ts` + `tools/car.glb` se usan para renderizar las imágenes de la limpieza interactiva. No se cargan en el sitio publicado.
- **Limpieza interactiva:** `src/components/CleanReveal.tsx`, con imágenes en `public/img/limpieza/`.
- **Cerámico:** `src/components/Ceramic.tsx` (gotas en canvas) sobre `img/macro-paint-3d.webp`.
- Cómo regenerar los renders, y las especificaciones para reemplazarlos por fotografía o video de producción: **ver `ASSETS.md`**.
- Crédito del modelo 3D (obligatorio, ya incluido en el pie de página): "Car Concept" de Khronos Group, a partir de un modelo de Unity Fan, bajo licencia CC BY 4.0. Se le removieron los logos.

### Fotos

- Usá WebP de hasta unos 1200 px de lado y alrededor de 200 KB.
- Las fotos del bloque de Instagram (`public/img/galeria/`) son recortes de la grilla de Instagram en baja resolución, ampliados a 2x. Ya tienen las patentes difuminadas y los íconos de Instagram quitados. **Para producción conviene pedirle al negocio los originales en alta resolución**, difuminar las patentes y reemplazar los archivos con el mismo nombre.
- Las fotos de servicios vienen del catálogo PDF y pueden ser ilustrativas. El sitio ya lo aclara.

## Cómo funciona el presupuesto

1. El configurador tiene 5 pasos: vehículo, servicios, estado, datos y resumen. Se guarda en `localStorage`, así que no se pierde al navegar ni al recargar la página.
2. El botón **Cotizar** de cualquier servicio lo agrega a la solicitud y lleva al configurador.
3. El paso 3 muestra solo las preguntas que corresponden a los servicios elegidos.
4. El botón final abre `https://wa.me/5492914622755?text=...` con el mensaje armado y codificado. Los campos vacíos no se incluyen.
5. El sitio **no** dice que la solicitud se envió: le pide al cliente que la envíe en WhatsApp y que adjunte fotos ahí.
6. La fecha preferida se aclara como "a confirmar". No hay reserva de turnos ni integración con calendarios.

## Deploy en Cloudflare Pages

### Opción A: desde un repositorio de Git (recomendada)

1. Subí este proyecto a GitHub o GitLab.
2. En Cloudflare, andá a **Workers & Pages → Create → Pages → Connect to Git** y elegí el repositorio.
3. Configuración de build:
   - Framework preset: **Vite** (o "None")
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Variable de entorno (opcional): `NODE_VERSION = 20`
4. Tocá **Save and Deploy**. Cada push a la rama principal vuelve a publicar el sitio.

### Opción B: subida directa

```bash
npm run build
npx wrangler pages deploy dist --project-name dr-detail
```

O en el panel: **Workers & Pages → Create → Pages → Upload assets** y arrastrá la carpeta `dist`.

### Dominio propio

En el proyecto de Pages: **Custom domains → Set up a custom domain**. Después de conectar el dominio, agregá en `index.html` una etiqueta `<link rel="canonical" href="https://tu-dominio/">` y pasá a URLs absolutas `og:image` y el `image`/`logo` del JSON-LD.

`public/_headers` define el cache de imágenes y assets en Cloudflare.

## Accesibilidad y rendimiento

- Con `prefers-reduced-motion`, las luces se muestran encendidas sin animación y se desactivan los movimientos.
- Las animaciones en Canvas se pausan cuando salen de pantalla.
- Las imágenes debajo del hero se cargan con lazy loading.
- Formularios con labels, mensajes de error asociados, `inputmode` correctos y foco visible.
- Si Canvas no está disponible, se muestra un fondo estático.

## Antes de publicar: datos por confirmar con el negocio

- URL de las reseñas de Google.
- Fotos originales en alta resolución de los trabajos.
- Si se quiere reemplazar el vehículo 3D por material propio: ver `ASSETS.md`.
- Que las fotos del catálogo se puedan usar en la web.
- Dirección del estudio y horarios, si quieren mostrarlos (no figuran en el material).
