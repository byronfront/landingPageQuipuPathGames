# Quipu Path Games — sitio estático

## Estructura

| Ruta | Contenido |
|------|-----------|
| `index.html` | Entrada del sitio |
| `css/` | Hojas de estilo (`styles.css`) |
| `js/` | `i18n.js` (idiomas), `carousel.js` (carrusel hero) |
| `locales/` | Diccionarios `en.json`, `es.json` y `ru.json` |
| `assets/` | Imágenes, favicon, cursores SVG |
| `docs/` | Material de apoyo: guion de vídeo, prompts de imagen, glosario ES |

Convención habitual para sitios estáticos: **HTML en la raíz**, recursos en subcarpetas por tipo (`css`, `js`, `assets`).

## Idioma (i18n)

- El idioma se guarda en `localStorage` bajo la clave `quipu-lang`.
- Si no hay valor guardado, se usa el idioma del navegador (`es*` → español, `ru*` → ruso; si no, inglés).
- Los textos visibles usan el atributo `data-i18n` con rutas tipo `nav.about` que apuntan a claves en el JSON.
- El carrusel usa `data-slide-key` (por ejemplo `keyArt`) para rellenar `data-caption` y `alt` desde `carousel.captions` y `carousel.alts`.
- **`file://`:** el navegador bloquea `fetch()` a los `.json` (CORS). Por eso existe **`js/locales-bundle.js`**, generado desde los JSON. Sin abrir un servidor, los idiomas funcionan gracias a ese script (cárgalo antes que `i18n.js`, como en `index.html`).
- Tras editar cualquier `locales/*.json`, regenera el bundle: **`node build-locales-bundle.js`**.

Para añadir un idioma: copiar `en.json`, traducir, registrar el código en `SUPPORTED` dentro de `js/i18n.js`, ampliar el bundle en `build-locales-bundle.js` y añadir un botón en el header si aplica.

## Cómo previsualizar

Servir la carpeta con un servidor HTTP local (los `fetch` a `locales/*.json` no funcionan bien con `file://`):

```bash
cd /ruta/al/proyecto && python3 -m http.server 8080
```

Abrir `http://localhost:8080`.

Con **`http://`** los JSON se cargan por red; si falla el `fetch`, se intenta el mismo contenido desde `locales-bundle.js`.

## Code review / buenas prácticas aplicadas

- **i18n**: textos fuera del HTML en JSON; `lang` y `document.title` actualizados al cambiar idioma; conmutador de idioma con `aria-pressed` y etiquetas `aria-label` descriptivas.
- **Accesibilidad**: enlace “Skip to main content”; región viva del carrusel; flechas y puntos con etiquetas traducibles; `prefers-reduced-motion` desactiva scroll suave y autoplay del carrusel.
- **Rendimiento**: `defer` en scripts, orden `i18n` → `carousel` para que el carrusel arranque cuando ya existen cadenas; `fetchpriority` en la imagen hero.
- **CSS**: cursores personalizados con `a:any-link` para ganar especificidad frente a estilos del agente de usuario.

## Licencia y marcas

El **código fuente** de este repositorio se publica bajo la [**Apache License 2.0**](https://www.apache.org/licenses/LICENSE-2.0); el texto completo está en el archivo `LICENSE` en la raíz. Esa licencia regula el uso, copia y modificación del **código**; **no** sustituye el registro ni la defensa de marcas ante la ley aplicable.

**Marcas y nombres comerciales.** Los nombres **Quipu Path Games** y los **títulos comerciales de videojuegos** publicados bajo esta marca son propiedad de su titular. Nada en la licencia del código otorga derecho a usar esos nombres como marca de terceros, ni a implicar patrocinio o afiliación. Quedan prohibidos el uso como marca, dominio, nombre de producto o cuenta en redes que pueda generar confusión, salvo permiso expreso por escrito del titular.

**Ideas y concepto.** La licencia no pretende ceder derechos sobre ideas generales, diseño de juego o documentación más allá de lo que cubre el **texto y archivos concretos** incluidos en el repositorio bajo los términos de la licencia del código. Para reutilización amplia de guiones, arte o material de `docs/`, contacta al titular.

## Posibles mejoras futuras

- Sustituir `fetch` + JSON por un build (Vite, Eleventy) si el sitio crece.
- Añadir `hreflang` y URLs absolutas si hay dominio de producción fijo.
- Meta `description` traducible (hoy solo inglés en el HTML).
