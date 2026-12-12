# VOLT — Tienda de gorras (demo)

Demo de e-commerce de gorras con identidad **streetwear azul y dorado**. Está construida con **HTML, CSS y JavaScript puro**: sin frameworks, sin dependencias y sin paso de build.

- **Marca:** VOLT
- **Paleta:** azul `#0a1428` / `#2f6fed`, dorado `#f5b301`
- **Moneda:** USD, formato `en-US` (`$34.99`)
- **Envío:** gratis en todos los pedidos (demo)
- **Catálogo:** 6 productos mock con ilustraciones SVG locales
- **Checkout:** simulado, sin cargos reales ni backend

---

## Cómo ejecutarlo

Desde la carpeta `volt-caps`:

```bash
python -m http.server 4173
```

Abre <http://localhost:4173/>.

> Se recomienda usar un servidor local porque el catálogo se carga con `fetch()` desde `js/data/products.json`. Si abres `index.html` con `file://`, la app usa `js/data.js` como fallback, pero algunos navegadores bloquean `fetch` en ese protocolo.

También puedes usar cualquier servidor estático:

```bash
npx serve .
# o
php -S localhost:4173
```

---

## Estructura

```text
volt-caps/
├─ index.html                  # Home: hero, marquee, destacados, categorías, beneficios
├─ catalog.html                # Catálogo: filtros, búsqueda, orden, drawer móvil
├─ product.html                # Ficha de producto: galería, tallas, cantidad, acordeones
├─ cart.html                   # Carrito: líneas, cantidades, cupón, resumen
├─ checkout.html               # Checkout simulado: formulario, pago, confirmación
├─ README.md
├─ SNIPPETS.md                 # Snippets reutilizables por sección
├─ css/
│  └─ styles.css               # Tokens, componentes, responsive y accesibilidad
├─ js/
│  ├─ app.js                   # Carrito, filtros, búsqueda, modal, PDP y checkout
│  ├─ data.js                  # Configuración + catálogo fallback (file://)
│  └─ data/
│     └─ products.json         # Fuente principal del catálogo mock
└─ assets/
   └─ img/
      ├─ cap-negro.svg
      ├─ cap-lima.svg
      ├─ cap-violeta.svg
      ├─ cap-grafito.svg
      ├─ cap-hueso.svg
      ├─ cap-blanco.svg
      └─ favicon.svg
```

---

## Páginas y flujo

| Página | Ruta | Qué incluye |
| --- | --- | --- |
| Home | `index.html` | Hero, marquee, 4 destacados, categorías, beneficios, newsletter y footer |
| Catálogo | `catalog.html` | Filtros por categoría/color/precio, búsqueda con debounce, orden, chips activos, estado vacío y skeleton |
| Producto | `product.html` | Detalle por `?id=`, selector de talla, cantidad, acordeones, relacionados y estado 404 |
| Carrito | `cart.html` | Líneas editables, eliminar, cupón `VOLT10`, resumen y estado vacío |
| Checkout | `checkout.html` | Contacto, envío, pago con tarjeta o transferencia, validación y confirmación |

Flujo principal:

```text
Home → Catálogo → Vista rápida / Ficha → Carrito → Checkout → Confirmación
```

El carrito se conserva entre páginas y recargas mediante `localStorage`.

---

## Carrito y checkout

Claves de almacenamiento:

| Clave | Contenido |
| --- | --- |
| `volt.cart.v1` | Array de líneas `{ id, size, qty }` |
| `volt.promo.v1` | Cupón aplicado `{ code: "VOLT10" }` |

Reglas implementadas:

- Cada línea se identifica por `id::talla`; las líneas duplicadas se fusionan.
- La cantidad se limita a `maxQty` (10).
- El cupón **`VOLT10`** aplica **10% de descuento** sobre el subtotal.
- El envío siempre es gratis.
- Los impuestos están incluidos en el precio mostrado; no se añaden cargos.
- Al confirmar el pedido se muestra un ID tipo `VLT-XXXXXX`, se vacía el carrito y se elimina el cupón.
- No se envían datos a ningún servidor: el pago es una simulación.

Para reiniciar la demo desde la consola del navegador:

```js
localStorage.removeItem("volt.cart.v1");
localStorage.removeItem("volt.promo.v1");
location.reload();
```

---

## Datos y configuración

La configuración vive en `js/data.js`:

```js
window.VOLT_CONFIG = {
  brand: "VOLT",
  locale: "en-US",
  currency: "USD",
  maxQty: 10,
  shipping: { free: true, label: "Gratis", eta: "3–5 días hábiles" },
  promo: { code: "VOLT10", rate: 0.1, label: "10% de descuento" },
  categories: [/* ... */],
};
```

Cada producto de `js/data/products.json` tiene esta forma:

```json
{
  "id": "volt-classic",
  "name": "VOLT Classic 6-Panel",
  "price": 34.99,
  "compareAt": null,
  "color": "Negro",
  "colorHex": "#1c1c1e",
  "category": "6-panel",
  "badge": "Best seller",
  "image": "assets/img/cap-negro.svg",
  "alt": "Gorra VOLT Classic de 6 paneles en color negro",
  "description": "…",
  "details": ["…"],
  "sizes": ["Ajustable"],
  "rating": 4.8,
  "reviews": 126,
  "stock": 18,
  "createdAt": "2026-02-10"
}
```

> Si cambias el catálogo, actualiza **`products.json`** y el fallback **`data.js`**. El orden de `createdAt` alimenta el orden “Novedades”.

---

## Decisiones de diseño

- **Mobile first de verdad:** el layout se probó a 390 px, 768 px y 1440 px.
- **Skeletons con altura reservada:** el catálogo incluye 6 tarjetas skeleton estáticas para evitar layout shift (CLS) mientras llega el JSON.
- **Ilustraciones locales:** las 6 gorras son SVG propios; no hay imágenes externas ni fuentes web.
- **Componentes reutilizables:** tarjetas, badges, botones, campos, chips, modal, drawer, resumen y estados vacíos comparten clases y tokens.
- **Una sola fuente de estilos:** `css/styles.css` contiene tokens, componentes y media queries; no hay CSS inline salvo variables puntuales de color.

---

## Accesibilidad

- Enlace “Saltar al contenido” y landmarks (`header`, `nav`, `main`, `footer`).
- Foco visible en enlaces, botones, inputs y tarjetas.
- Diálogos nativos `<dialog>` con `showModal()`, cierre con `Escape` y botón de cierre.
- Etiquetas explícitas en formularios, `aria-describedby` para errores y `role="alert"` en mensajes de validación.
- Los errores se limpian al corregir el campo; el foco se mueve al primer error al enviar.
- `aria-live` para contador de resultados, toasts y mensajes del cupón.
- Menú móvil con `aria-expanded`, `aria-controls` y etiqueta dinámica.
- Contraste revisado; el texto secundario usa `--muted` / `--muted-2` sobre fondos oscuros.
- Respeto a `prefers-reduced-motion` para animaciones y transiciones.

---

## Rendimiento y calidad

Medición local con Lighthouse (Chrome headless, servidor `python -m http.server`):

| Página | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Home | 99 | 100 | 100 | 100 |
| Catálogo | 99 | 100 | 100 | 100 |
| Producto | 100 | 100 | 100 | 100 |

Notas:

- Los puntajes de “minify CSS/JS” y cache no aplican a una demo estática sin build; se dejan como mejora de producción.
- No hay errores de consola en los flujos probados.
- El catálogo reserva espacio con skeletons para mantener CLS en 0.

---

## Checklist de aceptación

- [x] Home, catálogo, producto, carrito y checkout cargan sin errores.
- [x] Navegación desktop y menú móvil funcionan.
- [x] Búsqueda, filtros por categoría/color/precio, orden y chips activos.
- [x] Filtros sincronizados con la URL (`?q=`, `?cat=`, `?color=`, `?price=`, `?sort=`).
- [x] Vista rápida y ficha de producto con talla y cantidad.
- [x] Agregar, editar cantidad y eliminar líneas del carrito.
- [x] Carrito persistente tras recargar y sincronizado entre pestañas.
- [x] Cupón `VOLT10` con descuento y persistencia hasta el checkout.
- [x] Checkout con validación, tarjeta simulada y confirmación.
- [x] El pedido confirmado vacía el carrito y el cupón.
- [x] Estados vacíos en catálogo, carrito y checkout.
- [x] Estado 404 para producto inexistente.
- [x] Layout sin overflow horizontal a 390, 768 y 1440 px.
- [x] Foco, teclado, etiquetas, alertas y contraste revisados.
- [x] Lighthouse: 100 en accesibilidad, buenas prácticas y SEO.

---

## Roadmap (fuera del alcance de la demo)

1. Backend real de catálogo, stock y pedidos.
2. Pasarela de pago real (Stripe / Mercado Pago) y webhooks.
3. Cuentas de usuario, historial de pedidos y direcciones.
4. Búsqueda con índice y filtros facetados del lado del servidor.
5. Optimización de imágenes (AVIF/WebP) y CDN.
6. Tests E2E (Playwright) y pruebas de regresión visual.
7. Panel de administración para drops y cupones.
8. Internacionalización y selector de moneda/idioma.

---

## Créditos

Proyecto de ejemplo. Los nombres de productos, precios, reseñas y pedidos son ficticios. Las gorras están ilustradas con SVG locales y el checkout no procesa pagos reales.
