# VOLT — Snippets por sección

Fragmentos listos para copiar en las páginas de la demo. Todos usan las clases y tokens de `css/styles.css`; la lógica de carrito, filtros y modal vive en `js/app.js`.

> Los iconos son SVG inline para no depender de librerías. Puedes sustituirlos por los de tu set manteniendo `aria-hidden="true"` y el tamaño del contenedor.

---

## 1. Header + navegación móvil

```html
<header class="site-header">
  <div class="container header__inner">
    <a class="brand" href="index.html">
      <span class="brand__mark" aria-hidden="true">V</span>
      <span class="brand__word">VOLT<span class="brand__dot">.</span></span>
    </a>

    <nav class="nav" aria-label="Navegación principal">
      <a class="nav__link" href="index.html" aria-current="page">Inicio</a>
      <a class="nav__link" href="catalog.html">Catálogo</a>
      <a class="nav__link" href="index.html#envios">Envíos</a>
      <a class="nav__link" href="mailto:hola@volt.store">Contacto</a>
    </nav>

    <div class="header__actions">
      <form class="search" role="search" action="catalog.html" method="get">
        <label class="sr-only" for="header-search">Buscar gorras</label>
        <input class="search__input" id="header-search" type="search" name="q" placeholder="Buscar gorras…" autocomplete="off">
        <button class="search__btn" type="submit" aria-label="Buscar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </button>
      </form>

      <a class="icon-btn" data-cart-link href="cart.html" aria-label="Carrito, vacío">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
        <span class="cart-count" data-cart-count hidden>0</span>
      </a>

      <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="mobile-nav" aria-label="Abrir menú">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
    </div>
  </div>

  <nav class="mobile-nav" id="mobile-nav" aria-label="Navegación móvil" hidden>
    <a class="mobile-nav__link" href="index.html" aria-current="page">Inicio</a>
    <a class="mobile-nav__link" href="catalog.html">Catálogo</a>
    <a class="mobile-nav__link" href="index.html#envios">Envíos</a>
    <a class="mobile-nav__link" href="mailto:hola@volt.store">Contacto</a>
  </nav>
</header>
```

`app.js` actualiza `[data-cart-count]`, `[data-cart-link]` y el `aria-label` del carrito. El botón `[data-nav-toggle]` controla `#mobile-nav`.

---

## 2. Hero

```html
<section class="hero" aria-labelledby="hero-title">
  <div class="container hero__inner">
    <div class="hero__copy">
      <p class="eyebrow"><span class="dot"></span> Drop SS26 · En stock</p>
      <h1 class="hero__title" id="hero-title">Tu cabeza.<br>Nuestro <span class="text-gold">voltaje.</span></h1>
      <p class="hero__lead">Gorras de edición limitada, drops cortos y envío gratis. Sin ruido, sin reventa: solo las piezas que aguantan la calle.</p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--lg" href="catalog.html">Ver catálogo</a>
        <a class="btn btn--ghost btn--lg" href="#featured">Más vendidas</a>
      </div>
      <ul class="hero__stats">
        <li class="stat"><span class="stat__value">6</span><span class="stat__label">Modelos</span></li>
        <li class="stat"><span class="stat__value">$0</span><span class="stat__label">Envío</span></li>
        <li class="stat"><span class="stat__value">30d</span><span class="stat__label">Devolución</span></li>
      </ul>
    </div>

    <div class="hero__media">
      <div class="hero__frame">
        <img src="assets/img/cap-lima.svg" alt="Gorra VOLT Neon Grid trucker en color azul" width="400" height="400" fetchpriority="high">
      </div>
      <span class="sticker" aria-hidden="true">Nuevo<br>drop</span>
      <span class="hero__price">Desde $34.99</span>
    </div>
  </div>
</section>
```

---

## 3. Tarjeta de producto

HTML equivalente al que genera `productCard()`:

```html
<article class="product-card" data-id="neon-grid">
  <div class="product-card__media">
    <img src="assets/img/cap-lima.svg" alt="Gorra VOLT Neon Grid trucker en color azul" width="400" height="400" loading="lazy" decoding="async">
    <span class="badge badge--blue">Nuevo</span>
    <button class="btn btn--sm product-card__quick" type="button" data-quick-view="neon-grid" aria-label="Vista rápida de Neon Grid Trucker">Vista rápida</button>
  </div>
  <div class="product-card__body">
    <div class="product-card__row">
      <h3 class="product-card__title">
        <a class="product-card__link" href="product.html?id=neon-grid">Neon Grid Trucker</a>
      </h3>
      <p class="product-card__price">$39.99</p>
    </div>
    <p class="product-card__meta">Azul · Trucker</p>
    <div class="product-card__foot">
      <span class="swatch" style="--sw:#2f6fed" title="Azul"></span>
      <span class="rating" aria-label="Calificación 4.9 de 5, 84 reseñas">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" fill="currentColor"/></svg>
        4.9 <span>(84)</span>
      </span>
    </div>
  </div>
</article>
```

Para una variante con descuento, añade `<s>$48.00</s>` dentro de `.product-card__price`.

---

## 4. Filtros del catálogo

```html
<aside class="catalog__sidebar" aria-label="Filtros del catálogo">
  <div class="filters">
    <div class="filters__head">
      <h2 class="filters__title">Filtros</h2>
      <button class="filters__clear" type="button" data-clear-filters>Limpiar</button>
    </div>

    <fieldset class="filters__group">
      <legend class="filters__legend">Categoría</legend>
      <label class="check">
        <input type="checkbox" data-filter="cat" value="snapback">
        <span class="check__box" aria-hidden="true"></span>
        <span>Snapback</span>
        <span class="check__count">2</span>
      </label>
      <label class="check">
        <input type="checkbox" data-filter="cat" value="trucker">
        <span class="check__box" aria-hidden="true"></span>
        <span>Trucker</span>
        <span class="check__count">1</span>
      </label>
    </fieldset>

    <fieldset class="filters__group">
      <legend class="filters__legend">Color</legend>
      <label class="swatch-check">
        <input type="checkbox" data-filter="color" value="Azul">
        <span class="swatch" style="--sw:#2f6fed" aria-hidden="true"></span>
        <span class="swatch-check__label">Azul</span>
        <span class="check__count">1</span>
      </label>
    </fieldset>

    <fieldset class="filters__group">
      <legend class="filters__legend">Precio</legend>
      <select class="select" data-filter="price" aria-label="Filtrar por precio">
        <option value="all">Todos los precios</option>
        <option value="under35">Menos de $35.00</option>
        <option value="35-40">$35.00 – $40.00</option>
        <option value="over40">Más de $40.00</option>
      </select>
    </fieldset>
  </div>
</aside>
```

En la demo el panel se duplica en el drawer móvil (`[data-filters-mobile]`) y se genera desde `filterPanelHTML()`. Los controles con `data-filter="cat|color|price|sort"` son los que escucha `bindCatalogEvents()`.

---

## 5. Modal de vista rápida

```html
<dialog class="modal" id="quick-view" aria-labelledby="qv-title">
  <button class="icon-btn modal__close" type="button" data-qv-close aria-label="Cerrar vista rápida">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
  </button>

  <div class="modal__grid">
    <div class="modal__media">
      <img id="qv-img" src="assets/img/cap-lima.svg" alt="" width="400" height="400">
    </div>
    <div class="modal__body">
      <p class="eyebrow" id="qv-cat"></p>
      <h2 class="modal__title" id="qv-title">Vista rápida</h2>
      <p class="modal__price" id="qv-price"></p>
      <p class="modal__desc" id="qv-desc"></p>
      <fieldset class="sizes" id="qv-sizes"></fieldset>

      <div class="modal__actions">
        <div class="qty" id="qv-qty">
          <button class="qty__btn" type="button" data-qty-minus aria-label="Quitar una unidad">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>
          </button>
          <input class="qty__input" type="number" min="1" max="10" value="1" aria-label="Cantidad">
          <button class="qty__btn" type="button" data-qty-plus aria-label="Añadir una unidad">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>
        <button class="btn btn--primary" type="button" data-qv-add>Añadir</button>
      </div>

      <a class="section__link" id="qv-link" href="catalog.html">Ver ficha completa</a>
    </div>
  </div>
</dialog>
```

El modal se abre con `dialog.showModal()` desde `[data-quick-view]`. Al cerrar, `app.js` devuelve el foco al botón que lo abrió.

---

## 6. Resumen del carrito

```html
<aside class="summary" aria-labelledby="cart-summary-title">
  <h2 class="summary__title" id="cart-summary-title">Resumen del pedido</h2>
  <p class="summary__note" id="cart-count-label">0 artículos</p>

  <div class="summary__row">
    <span>Subtotal</span>
    <span id="cart-subtotal">$0.00</span>
  </div>
  <div class="summary__row summary__row--discount" id="cart-discount-row" hidden>
    <span>Descuento</span>
    <span id="cart-discount">−$0.00</span>
  </div>
  <div class="summary__row">
    <span>Envío</span>
    <span>Gratis</span>
  </div>
  <div class="summary__row summary__row--total">
    <span>Total</span>
    <span id="cart-total">$0.00</span>
  </div>

  <p class="summary__note">Impuestos incluidos. Envío gratis · 3–5 días hábiles.</p>

  <form class="promo" id="promo-form" novalidate>
    <label class="field__label" for="promo-input">Cupón de descuento</label>
    <div class="promo__form">
      <input class="field__input" id="promo-input" name="promo" placeholder="VOLT10" autocomplete="off">
      <button class="btn btn--sm" type="submit">Aplicar</button>
    </div>
    <p class="promo__msg" id="promo-msg" role="status" aria-live="polite" hidden></p>
  </form>

  <a class="btn btn--primary btn--block btn--lg" href="checkout.html">Ir al checkout</a>
  <a class="btn btn--ghost btn--block" href="catalog.html">Seguir comprando</a>
</aside>
```

`render()` en `initCartPage()` rellena `#cart-items`, `#cart-subtotal`, `#cart-discount`, `#cart-total` y `#cart-count-label`.

---

## 7. Estado vacío

```html
<div class="empty">
  <div class="empty__icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>
  </div>
  <h2 class="empty__title">Tu carrito está vacío</h2>
  <p class="empty__text">Todavía no agregaste ninguna gorra. El próximo drop no se espera solo.</p>
  <a class="btn btn--primary" href="catalog.html">Ver catálogo</a>
</div>
```

Para el catálogo sin resultados, cambia el icono por la lupa, el título por “Sin resultados” y añade un botón `data-clear-filters`.

---

## 8. Campo de formulario con error accesible

```html
<div class="field field--full">
  <label class="field__label" for="email">Email</label>
  <input class="field__input" id="email" name="email" type="email" autocomplete="email" placeholder="hola@correo.com" aria-describedby="email-error">
  <p class="field__error" id="email-error" role="alert" hidden></p>
</div>
```

Helper de validación usado en el checkout:

```js
function setFieldError(input, message) {
  const field = input.closest(".field");
  if (!field) return;

  const error = field.querySelector(".field__error");
  field.classList.toggle("is-invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");

  if (error) {
    error.setAttribute("role", "alert");
    error.textContent = message || "";
    error.hidden = !message;
  }
}
```

Al corregir el campo se limpia el error:

```js
form.addEventListener("input", (event) => {
  const input = event.target;
  if (input.matches(".field__input") && input.getAttribute("aria-invalid") === "true") {
    setFieldError(input, "");
  }
});
```

---

## 9. Toast

```html
<div class="toasts" id="toasts" role="status" aria-live="polite"></div>
```

`toast(message)` crea el nodo, lo inserta en `#toasts` y lo elimina después de unos segundos. Se usa para “añadido al carrito”, cupón aplicado y confirmación del pedido.
