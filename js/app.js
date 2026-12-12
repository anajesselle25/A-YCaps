/**
 * VOLT — app.js
 * Lógica de tienda: catálogo, filtros, búsqueda, ficha, carrito, checkout simulado y WhatsApp.
 */
(() => {
  "use strict";

  const CFG = window.VOLT_CONFIG;
  const FALLBACK_PRODUCTS = window.VOLT_PRODUCTS || [];
  const MAX_QTY = CFG.maxQty;
  const CART_KEY = "volt.cart.v1";
  const WHATSAPP_PHONE = "584120000000";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const money = new Intl.NumberFormat(CFG.locale, {
    style: "currency",
    currency: CFG.currency,
  });
  const formatMoney = (value) => money.format(value);

  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (char) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[char];
    });

  const debounce = (fn, wait = 200) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  const CATEGORY_LABEL = Object.fromEntries(
    CFG.categories.map((category) => [category.id, category.label])
  );

  const state = {
    products: [],
    byId: new Map(),
    filters: {
      q: "",
      cats: new Set(),
      colors: new Set(),
      price: "all",
      sort: "price-asc",
    },
  };

  const ICONS = {
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" fill="currentColor" stroke="none"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
  };

  const icon = (name, className = "") =>
    `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;

  /* ========================================================================
     Carrito (localStorage)
     ======================================================================== */
  const Cart = (() => {
    let items = [];

    const keyOf = (item) => `${item.id}::${item.size}`;

    const clampQty = (value) => {
      const parsed = Number.parseInt(value, 10);
      return Math.min(MAX_QTY, Math.max(1, Number.isNaN(parsed) ? 1 : parsed));
    };

    function sanitize(raw) {
      if (!Array.isArray(raw)) return [];
      const merged = new Map();
      for (const entry of raw) {
        if (!entry || typeof entry.id !== "string") continue;
        const product = state.byId.get(entry.id);
        if (!product) continue;
        const size = product.sizes.includes(entry.size) ? entry.size : product.sizes[0];
        const key = `${entry.id}::${size}`;
        const qty = clampQty(entry.qty);
        const previous = merged.get(key);
        merged.set(key, {
          id: entry.id,
          size,
          qty: clampQty((previous ? previous.qty : 0) + qty),
        });
      }
      return [...merged.values()];
    }

    function persist() {
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(items));
      } catch (error) {
        console.warn("[VOLT] No se pudo guardar el carrito:", error);
      }
      updateCartCount();
      document.dispatchEvent(new CustomEvent("volt:cartchange"));
    }

    return {
      KEY: CART_KEY,
      load() {
        try {
          const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
          items = sanitize(raw);
        } catch {
          items = [];
        }
        return items;
      },
      all: () => items,
      key: keyOf,
      count: () => items.reduce((total, item) => total + item.qty, 0),
      subtotal: () =>
        items.reduce((total, item) => {
          const product = state.byId.get(item.id);
          return total + (product ? product.price * item.qty : 0);
        }, 0),
      add(id, size, qty = 1) {
        const product = state.byId.get(id);
        if (!product) return false;
        const chosenSize = product.sizes.includes(size) ? size : product.sizes[0];
        const key = `${id}::${chosenSize}`;
        const existing = items.find((item) => keyOf(item) === key);
        if (existing) {
          existing.qty = clampQty(existing.qty + qty);
        } else {
          items.push({ id, size: chosenSize, qty: clampQty(qty) });
        }
        persist();
        return true;
      },
      setQty(key, qty) {
        const item = items.find((entry) => keyOf(entry) === key);
        if (!item) return;
        item.qty = clampQty(qty);
        persist();
      },
      remove(key) {
        items = items.filter((item) => keyOf(item) !== key);
        persist();
      },
      clear() {
        items = [];
        persist();
      },
    };
  })();

  function updateCartCount() {
    const count = Cart.count();
    $$("[data-cart-count]").forEach((element) => {
      element.textContent = count > 99 ? "99+" : String(count);
      element.hidden = count === 0;
    });
    $$("[data-cart-link]").forEach((element) => {
      element.setAttribute(
        "aria-label",
        count === 0
          ? "Carrito, vacío"
          : `Carrito, ${count} ${count === 1 ? "artículo" : "artículos"}`
      );
    });
  }

  /* ========================================================================
     Toasts y cantidad
     ======================================================================== */
  function toast(message) {
    const region = $("#toasts");
    if (!region) return;
    const element = document.createElement("div");
    element.className = "toast";
    element.innerHTML = `${icon("check")}<span>${esc(message)}</span>`;
    region.append(element);
    window.setTimeout(() => {
      element.classList.add("is-leaving");
      window.setTimeout(() => element.remove(), 240);
    }, 3200);
  }

  function setupQty(root) {
    if (!root) return { get: () => 1, set: () => {} };
    const input = $(".qty__input", root);
    const minus = $("[data-qty-minus]", root);
    const plus = $("[data-qty-plus]", root);

    const clamp = (value) => Math.min(MAX_QTY, Math.max(1, Number.parseInt(value, 10) || 1));

    const refresh = () => {
      if (minus) minus.disabled = Number(input.value) <= 1;
      if (plus) plus.disabled = Number(input.value) >= MAX_QTY;
    };

    const set = (value) => {
      input.value = clamp(value);
      refresh();
    };

    minus?.addEventListener("click", () => set(Number(input.value) - 1));
    plus?.addEventListener("click", () => set(Number(input.value) + 1));
    input?.addEventListener("change", () => set(input.value));
    refresh();

    return {
      get: () => clamp(input.value),
      set,
    };
  }

  /* ========================================================================
     Carga de productos y render de tarjetas
     ======================================================================== */
  async function loadProducts() {
    try {
      const response = await fetch("js/data/products.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Catálogo vacío");
      return data;
    } catch {
      return FALLBACK_PRODUCTS;
    }
  }

  function badgeClass(badge) {
    if (badge === "Nuevo" || badge === "Best seller") return "badge--blue";
    if (badge === "Drop limitado" || badge === "Pro") return "badge--gold";
    return "";
  }

  function skeletonCards(count) {
    return Array.from(
      { length: count },
      () => `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton skeleton-card__media"></div>
          <div class="skeleton-card__body">
            <span class="skeleton skeleton-line skeleton-line--lg"></span>
            <span class="skeleton skeleton-line"></span>
            <span class="skeleton skeleton-line skeleton-line--sm"></span>
            <span class="skeleton skeleton-line skeleton-line--xs"></span>
          </div>
        </div>`
    ).join("");
  }

  function productCard(product) {
    const compare = product.compareAt ? `<s>${formatMoney(product.compareAt)}</s>` : "";
    return `
      <article class="product-card" data-id="${esc(product.id)}">
        <div class="product-card__media">
          <img src="${esc(product.image)}" alt="${esc(product.alt)}" width="400" height="400" loading="lazy" decoding="async">
          ${product.badge ? `<span class="badge ${badgeClass(product.badge)}">${esc(product.badge)}</span>` : ""}
          <button class="btn btn--sm product-card__quick" type="button" data-quick-view="${esc(product.id)}" aria-label="Vista rápida de ${esc(product.name)}">Vista rápida</button>
        </div>
        <div class="product-card__body">
          <div class="product-card__row">
            <h3 class="product-card__title">
              <a class="product-card__link" href="product.html?id=${encodeURIComponent(product.id)}">${esc(product.name)}</a>
            </h3>
            <p class="product-card__price">${formatMoney(product.price)}${compare}</p>
          </div>
          <p class="product-card__meta">${esc(product.color)} · ${esc(CATEGORY_LABEL[product.category] || product.category)}</p>
          <div class="product-card__foot">
            <span class="swatch" style="--sw:${esc(product.colorHex)}" title="${esc(product.color)}"></span>
            <span class="rating" aria-label="Calificación ${product.rating} de 5, ${product.reviews} reseñas">${icon("star")} ${product.rating.toFixed(1)} <span>(${product.reviews})</span></span>
          </div>
        </div>
      </article>`;
  }

  /* ========================================================================
     Header / navegación móvil
     ======================================================================== */
  function initHeader() {
    const toggle = $("[data-nav-toggle]");
    const panel = $("#mobile-nav");
    if (!toggle || !panel) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      panel.hidden = !open;
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    panel.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ========================================================================
     Home
     ======================================================================== */
  function initHome() {
    const featured = $("[data-featured-grid]");
    if (featured) {
      featured.innerHTML = state.products.slice(0, 4).map(productCard).join("");
    }

    const categories = $("[data-category-grid]");
    if (categories) {
      const visible = ["snapback", "trucker", "dad-hat", "5-panel"];
      categories.innerHTML = visible
        .map((id, index) => {
          const count = state.products.filter((product) => product.category === id).length;
          return `
            <a class="category-card" href="catalog.html?cat=${encodeURIComponent(id)}">
              <span class="category-card__index" aria-hidden="true">0${index + 1}</span>
              <span class="category-card__name">${esc(CATEGORY_LABEL[id])}</span>
              <span class="category-card__count">${count} ${count === 1 ? "modelo" : "modelos"}</span>
              <span class="category-card__arrow">${icon("arrow")}</span>
            </a>`;
        })
        .join("");
    }
  }

  /* ========================================================================
     Catálogo: filtros, búsqueda y orden
     ======================================================================== */
  function initCatalog() {
    const grid = $("#catalog-grid");
    if (!grid) return;

    grid.innerHTML = skeletonCards(state.products.length || 6);

    readFiltersFromURL();
    renderFilterPanels();
    bindCatalogEvents();
    renderCatalog();
  }

  function readFiltersFromURL() {
    const params = new URLSearchParams(window.location.search);
    const validCats = new Set(CFG.categories.map((category) => category.id));
    const validColors = new Set(state.products.map((product) => product.color));
    const validPrices = new Set(["all", "under35", "35-40", "over40"]);
    const validSorts = new Set(["price-asc", "price-desc"]);

    state.filters.q = (params.get("q") || "").trim();
    state.filters.cats = new Set(
      (params.get("cat") || "").split(",").filter((value) => validCats.has(value))
    );
    state.filters.colors = new Set(
      (params.get("color") || "").split(",").filter((value) => validColors.has(value))
    );
    state.filters.price = validPrices.has(params.get("price")) ? params.get("price") : "all";
    state.filters.sort = validSorts.has(params.get("sort")) ? params.get("sort") : "price-asc";
  }

  function syncURL() {
    if (!["http:", "https:"].includes(window.location.protocol)) return;
    const params = new URLSearchParams();
    if (state.filters.q) params.set("q", state.filters.q);
    if (state.filters.cats.size) params.set("cat", [...state.filters.cats].join(","));
    if (state.filters.colors.size) params.set("color", [...state.filters.colors].join(","));
    if (state.filters.price !== "all") params.set("price", state.filters.price);
    if (state.filters.sort !== "price-asc") params.set("sort", state.filters.sort);
    const query = params.toString();
    try {
      history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    } catch {
      /* file:// o navegador restrictivo */
    }
  }

  function filterPanelHTML() {
    const catCounts = {};
    const colorCounts = {};
    for (const product of state.products) {
      catCounts[product.category] = (catCounts[product.category] || 0) + 1;
      colorCounts[product.color] = (colorCounts[product.color] || 0) + 1;
    }

    const categories = CFG.categories
      .map(
        (category) => `
        <label class="check">
          <input type="checkbox" data-filter="cat" value="${esc(category.id)}" ${state.filters.cats.has(category.id) ? "checked" : ""}>
          <span class="check__box" aria-hidden="true"></span>
          <span>${esc(category.label)}</span>
          <span class="check__count">${catCounts[category.id] || 0}</span>
        </label>`
      )
      .join("");

    const colors = Object.keys(colorCounts)
      .map((color) => {
        const product = state.products.find((item) => item.color === color);
        return `
          <label class="swatch-check">
            <input type="checkbox" data-filter="color" value="${esc(color)}" ${state.filters.colors.has(color) ? "checked" : ""}>
            <span class="swatch" style="--sw:${esc(product.colorHex)}" aria-hidden="true"></span>
            <span class="swatch-check__label">${esc(color)}</span>
            <span class="check__count">${colorCounts[color]}</span>
          </label>`;
      })
      .join("");

    return `
      <div class="filters">
        <div class="filters__head">
          <h2 class="filters__title">Filtros</h2>
          <button class="filters__clear" type="button" data-clear-filters>Limpiar</button>
        </div>
        <fieldset class="filters__group">
          <legend class="filters__legend">Categoría</legend>
          ${categories}
        </fieldset>
        <fieldset class="filters__group">
          <legend class="filters__legend">Color</legend>
          ${colors}
        </fieldset>
        <fieldset class="filters__group">
          <legend class="filters__legend">Precio</legend>
          <select class="select" data-filter="price" aria-label="Filtrar por precio">
            <option value="all">Todos los precios</option>
            <option value="under35">Menos de ${formatMoney(35)}</option>
            <option value="35-40">${formatMoney(35)} – ${formatMoney(40)}</option>
            <option value="over40">Más de ${formatMoney(40)}</option>
          </select>
        </fieldset>
      </div>`;
  }

  function renderFilterPanels() {
    const desktop = $("[data-filters-desktop]");
    const mobile = $("[data-filters-mobile]");
    const html = filterPanelHTML();
    if (desktop) desktop.innerHTML = html;
    if (mobile) mobile.innerHTML = html;
    syncFilterUI();
  }

  function syncFilterUI() {
    $$("[data-filter]").forEach((element) => {
      const type = element.dataset.filter;
      if (type === "cat") element.checked = state.filters.cats.has(element.value);
      if (type === "color") element.checked = state.filters.colors.has(element.value);
      if (type === "price") element.value = state.filters.price;
      if (type === "sort") element.value = state.filters.sort;
    });

    const search = $("#catalog-search");
    if (search && search.value !== state.filters.q) search.value = state.filters.q;
  }

  function bindCatalogEvents() {
    const search = $("#catalog-search");
    if (search) {
      search.value = state.filters.q;
      search.addEventListener(
        "input",
        debounce(() => {
          state.filters.q = search.value.trim();
          renderCatalog();
        }, 180)
      );
    }

    document.addEventListener("change", (event) => {
      const control = event.target.closest("[data-filter]");
      if (!control || !$("#catalog-grid")) return;
      const filter = control.dataset.filter;
      const value = control.value;

      if (filter === "cat") {
        if (control.checked) state.filters.cats.add(value);
        else state.filters.cats.delete(value);
      }
      if (filter === "color") {
        if (control.checked) state.filters.colors.add(value);
        else state.filters.colors.delete(value);
      }
      if (filter === "price") state.filters.price = value;
      if (filter === "sort") state.filters.sort = value;

      syncFilterUI();
      renderCatalog();
    });

    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-clear-filters]")) clearFilters();
      const remove = event.target.closest("[data-remove-filter]");
      if (remove) removeFilter(remove.dataset.removeFilter);
    });

    const dialog = $("#filters-dialog");
    $("[data-open-filters]")?.addEventListener("click", () => {
      syncFilterUI();
      dialog?.showModal();
      document.body.classList.add("has-dialog");
    });
    $("[data-close-filters]")?.addEventListener("click", () => dialog?.close());
    $("[data-apply-filters]")?.addEventListener("click", () => dialog?.close());
    dialog?.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog?.addEventListener("close", () => document.body.classList.remove("has-dialog"));
  }

  function clearFilters() {
    state.filters.q = "";
    state.filters.cats.clear();
    state.filters.colors.clear();
    state.filters.price = "all";
    syncFilterUI();
    renderCatalog();
  }

  function removeFilter(token) {
    const [type, value] = String(token).split(":");
    if (type === "q") state.filters.q = "";
    if (type === "cat") state.filters.cats.delete(value);
    if (type === "color") state.filters.colors.delete(value);
    if (type === "price") state.filters.price = "all";
    syncFilterUI();
    renderCatalog();
  }

  function getFilteredProducts() {
    const { q, cats, colors, price, sort } = state.filters;
    const term = q.toLowerCase();

    const list = state.products.filter((product) => {
      const haystack = [
        product.name,
        product.color,
        product.description,
        CATEGORY_LABEL[product.category] || product.category,
      ]
        .join(" ")
        .toLowerCase();

      const matchesQuery = !term || haystack.includes(term);
      const matchesCategory = cats.size === 0 || cats.has(product.category);
      const matchesColor = colors.size === 0 || colors.has(product.color);
      let matchesPrice = true;
      if (price === "under35") matchesPrice = product.price < 35;
      if (price === "35-40") matchesPrice = product.price >= 35 && product.price <= 40;
      if (price === "over40") matchesPrice = product.price > 40;

      return matchesQuery && matchesCategory && matchesColor && matchesPrice;
    });

    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    return sorted;
  }

  function activeFiltersHTML() {
    const chips = [];
    if (state.filters.q) {
      chips.push({ token: "q:", label: `“${state.filters.q}”` });
    }
    state.filters.cats.forEach((id) => {
      chips.push({ token: `cat:${id}`, label: CATEGORY_LABEL[id] || id });
    });
    state.filters.colors.forEach((color) => {
      chips.push({ token: `color:${color}`, label: color });
    });
    if (state.filters.price !== "all") {
      const labels = {
        under35: `Menos de ${formatMoney(35)}`,
        "35-40": `${formatMoney(35)} – ${formatMoney(40)}`,
        over40: `Más de ${formatMoney(40)}`,
      };
      chips.push({ token: `price:${state.filters.price}`, label: labels[state.filters.price] });
    }

    return chips
      .map(
        (chip) => `
        <span class="chip">
          ${esc(chip.label)}
          <button type="button" data-remove-filter="${esc(chip.token)}" aria-label="Quitar filtro ${esc(chip.label)}">${icon("close")}</button>
        </span>`
      )
      .join("");
  }

  function renderCatalog() {
    const grid = $("#catalog-grid");
    const empty = $("#catalog-empty");
    const count = $("#catalog-count");
    const chips = $("#active-filters");
    if (!grid) return;

    const list = getFilteredProducts();

    grid.innerHTML = list.map(productCard).join("");
    grid.hidden = list.length === 0;
    grid.setAttribute("aria-busy", "false");

    if (empty) {
      empty.hidden = list.length !== 0;
      empty.innerHTML = `
        <div class="empty__icon">${icon("search")}</div>
        <h2 class="empty__title">Sin resultados</h2>
        <p class="empty__text">No encontramos gorras con esos filtros. Prueba con otra búsqueda o quita alguno.</p>
        <button class="btn btn--primary" type="button" data-clear-filters>Limpiar filtros</button>`;
    }

    if (count) {
      count.innerHTML = `<strong>${list.length}</strong> ${list.length === 1 ? "producto" : "productos"}`;
    }
    if (chips) chips.innerHTML = activeFiltersHTML();

    const mobileCount = $("[data-filter-count]");
    if (mobileCount) mobileCount.textContent = String(list.length);

    syncURL();
  }

  /* ========================================================================
     Vista rápida (modal)
     ======================================================================== */
  function initQuickView() {
    const dialog = $("#quick-view");
    if (!dialog) return;

    let current = null;
    const qty = setupQty($("#qv-qty"));

    const open = (id) => {
      const product = state.byId.get(id);
      if (!product) return;
      current = product;

      $("#qv-img").src = product.image;
      $("#qv-img").alt = product.alt;
      $("#qv-cat").textContent = `${CATEGORY_LABEL[product.category] || product.category} · ${product.color}`;
      $("#qv-title").textContent = product.name;
      $("#qv-price").innerHTML = `${formatMoney(product.price)}${product.compareAt ? ` <s>${formatMoney(product.compareAt)}</s>` : ""}`;
      $("#qv-desc").textContent = product.description;
      $("#qv-link").href = `product.html?id=${encodeURIComponent(product.id)}`;
      $("#qv-sizes").innerHTML = `
        <legend>Talla</legend>
        <div class="size-row">
          ${product.sizes
            .map(
              (size, index) => `
              <label class="size">
                <input type="radio" name="qv-size" value="${esc(size)}" ${index === 0 ? "checked" : ""}>
                <span>${esc(size)}</span>
              </label>`
            )
            .join("")}
        </div>`;
      qty.set(1);
      dialog.showModal();
      document.body.classList.add("has-dialog");
    };

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-quick-view]");
      if (trigger) open(trigger.dataset.quickView);
    });

    $("[data-qv-close]", dialog)?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("has-dialog");
      current = null;
    });

    $("[data-qv-add]", dialog)?.addEventListener("click", () => {
      if (!current) return;
      const size = $("input[name='qv-size']:checked", dialog)?.value || current.sizes[0];
      Cart.add(current.id, size, qty.get());
      toast(`${current.name} se añadió al carrito.`);
      dialog.close();
    });
  }

  /* ========================================================================
     Ficha de producto
     ======================================================================== */
  function initProduct() {
    const root = $("#pdp-root");
    if (!root) return;

    const id = new URLSearchParams(window.location.search).get("id");
    const product = state.byId.get(id);

    if (!product) {
      document.title = "Producto no encontrado — A&Y Caps";
      root.innerHTML = `
        <div class="empty">
          <h1 class="empty__title">No encontramos esa gorra</h1>
          <p class="empty__text">Puede que el enlace esté roto o que el producto ya no esté disponible.</p>
          <a class="btn btn--primary" href="catalog.html">Volver al catálogo</a>
        </div>`;
      const relatedSection = $("#related-section");
      if (relatedSection) relatedSection.hidden = true;
      return;
    }

    document.title = `${product.name} — A&Y Caps`;
    const compare = product.compareAt ? `<s>${formatMoney(product.compareAt)}</s>` : "";

    root.innerHTML = `
      <nav aria-label="Migas de pan">
        <ol class="breadcrumb">
          <li><a href="index.html">Inicio</a></li>
          <li><a href="catalog.html">Catálogo</a></li>
          <li><a href="catalog.html?cat=${encodeURIComponent(product.category)}">${esc(CATEGORY_LABEL[product.category] || product.category)}</a></li>
          <li><span aria-current="page">${esc(product.name)}</span></li>
        </ol>
      </nav>

      <div class="pdp">
        <div class="pdp__media">
          ${product.badge ? `<span class="badge ${badgeClass(product.badge)}">${esc(product.badge)}</span>` : ""}
          <img src="${esc(product.image)}" alt="${esc(product.alt)}" width="400" height="400">
        </div>

        <div class="pdp__info">
          <p class="eyebrow"><span class="dot"></span>${esc(product.color)} · ${esc(CATEGORY_LABEL[product.category] || product.category)}</p>
          <h1 class="pdp__title">${esc(product.name)}</h1>
          <p class="pdp__price">${formatMoney(product.price)}${compare}</p>
          <p class="pdp__rating">
            <span class="rating">${icon("star")} ${product.rating.toFixed(1)}</span>
            <span>${product.reviews} reseñas</span>
            <span aria-hidden="true">·</span>
            <span>${product.stock} en stock</span>
          </p>
          <p class="pdp__desc">${esc(product.description)}</p>

          <form class="pdp__form" id="pdp-form" novalidate>
            <fieldset class="sizes">
              <legend>Talla</legend>
              <div class="size-row">
                ${product.sizes
                  .map(
                    (size, index) => `
                    <label class="size">
                      <input type="radio" name="size" value="${esc(size)}" ${index === 0 ? "checked" : ""}>
                      <span>${esc(size)}</span>
                    </label>`
                  )
                  .join("")}
              </div>
            </fieldset>

            <div class="pdp__buy">
              <div class="qty" id="pdp-qty">
                <button class="qty__btn" type="button" data-qty-minus aria-label="Quitar una unidad">${icon("minus")}</button>
                <input class="qty__input" type="number" min="1" max="${MAX_QTY}" value="1" aria-label="Cantidad">
                <button class="qty__btn" type="button" data-qty-plus aria-label="Añadir una unidad">${icon("plus")}</button>
              </div>
              <button class="btn btn--primary btn--lg" type="submit">Añadir al carrito</button>
            </div>
          </form>

          <ul class="pdp__perks">
            <li class="perk">${icon("refresh")} Devoluciones sin costo por 30 días</li>
            <li class="perk">${icon("shield")} Pago simulado, sin cargos reales</li>
          </ul>

          <details class="accordion">
            <summary>Detalles del producto</summary>
            <div class="accordion__body">
              <ul>${product.details.map((detail) => `<li>${esc(detail)}</li>`).join("")}</ul>
            </div>
          </details>
          <details class="accordion">
            <summary>Cambios y devoluciones</summary>
            <div class="accordion__body">
              <p>Puedes cambiar o devolver tu gorra sin costo dentro de los primeros 30 días.</p>
            </div>
          </details>
        </div>
      </div>`;

    const form = $("#pdp-form");
    const qty = setupQty($("#pdp-qty"));

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const size = new FormData(form).get("size") || product.sizes[0];
      Cart.add(product.id, size, qty.get());
      toast(`${product.name} se añadió al carrito.`);
    });

    const relatedSection = $("#related-section");
    const relatedGrid = $("#related-grid");
    if (relatedSection && relatedGrid) {
      const related = state.products
        .filter((item) => item.id !== product.id)
        .sort((a, b) => (a.category === product.category ? -1 : 1))
        .slice(0, 4);
      relatedGrid.setAttribute("aria-busy", "false");
      if (related.length) {
        relatedGrid.innerHTML = related.map(productCard).join("");
        relatedSection.hidden = false;
      } else {
        relatedSection.hidden = true;
      }
    }
  }

  /* ========================================================================
     Carrito (página) + botón de pedido por WhatsApp
     ======================================================================== */
  function lineHTML(item) {
    const product = state.byId.get(item.id);
    if (!product) return "";
    const key = Cart.key(item);
    return `
      <li class="line" data-key="${esc(key)}">
        <div class="line__media">
          <a href="product.html?id=${encodeURIComponent(product.id)}" tabindex="-1" aria-hidden="true">
            <img src="${esc(product.image)}" alt="" width="96" height="96" loading="lazy">
          </a>
        </div>
        <div class="line__info">
          <a class="line__title" href="product.html?id=${encodeURIComponent(product.id)}">${esc(product.name)}</a>
          <p class="line__meta">Talla ${esc(item.size)} · ${esc(product.color)}</p>
          <div class="line__controls">
            <div class="qty">
              <button class="qty__btn" type="button" data-line-minus aria-label="Quitar una unidad de ${esc(product.name)}">${icon("minus")}</button>
              <input class="qty__input" type="number" min="1" max="${MAX_QTY}" value="${item.qty}" data-line-input aria-label="Cantidad de ${esc(product.name)}">
              <button class="qty__btn" type="button" data-line-plus aria-label="Añadir una unidad de ${esc(product.name)}">${icon("plus")}</button>
            </div>
            <button class="link-danger" type="button" data-line-remove>Eliminar</button>
          </div>
        </div>
        <p class="line__price">${formatMoney(product.price * item.qty)}</p>
      </li>`;
  }

  function initCartPage() {
    const list = $("#cart-items");
    if (!list) return;

    const render = () => {
      const items = Cart.all();
      const hasItems = items.length > 0;

      $("#cart-layout").hidden = !hasItems;
      $("#cart-empty").hidden = hasItems;
      if (!hasItems) return;

      list.innerHTML = items.map(lineHTML).join("");

      const subtotal = Cart.subtotal();
      $("#cart-subtotal").textContent = formatMoney(subtotal);
      $("#cart-total").textContent = formatMoney(subtotal);
      $("#cart-count-label").textContent = `${Cart.count()} ${Cart.count() === 1 ? "artículo" : "artículos"}`;
    };

    list.addEventListener("click", (event) => {
      const row = event.target.closest(".line");
      if (!row) return;
      const key = row.dataset.key;
      const item = Cart.all().find((entry) => Cart.key(entry) === key);
      if (!item) return;

      if (event.target.closest("[data-line-plus]")) Cart.setQty(key, item.qty + 1);
      if (event.target.closest("[data-line-minus]")) Cart.setQty(key, item.qty - 1);
      if (event.target.closest("[data-line-remove]")) {
        Cart.remove(key);
        toast("Producto eliminado del carrito.");
      }
    });

    list.addEventListener("change", (event) => {
      if (!event.target.matches("[data-line-input]")) return;
      const row = event.target.closest(".line");
      Cart.setQty(row.dataset.key, event.target.value);
    });

    $("#whatsapp-order-btn")?.addEventListener("click", () => {
      const items = Cart.all();
      if (!items.length) {
        toast("Tu carrito está vacío.");
        return;
      }

      const lines = [
        "Hola *A&Y Caps*, quiero hacer el siguiente pedido desde el carrito:",
        "",
      ];

      for (const item of items) {
        const product = state.byId.get(item.id);
        if (!product) continue;
        lines.push(
          `• *${item.qty}x* ${product.name} (Talla: ${item.size}) - ${formatMoney(product.price * item.qty)}`
        );
      }

      const total = formatMoney(Cart.subtotal());
      lines.push("", `*Total a pagar:* ${total}`);

      const waUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join("\n"))}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    });

    document.addEventListener("volt:cartchange", render);
    render();
  }

  /* ========================================================================
     Checkout simulado
     ======================================================================== */
  function initCheckout() {
    const form = $("#checkout-form");
    if (!form) return;

    let orderPlaced = false;

    const renderSummary = () => {
      if (orderPlaced) return;
      const items = Cart.all();
      const hasItems = items.length > 0;
      $("#checkout-layout").hidden = !hasItems;
      $("#checkout-empty").hidden = hasItems;
      if (!hasItems) return;

      $("#checkout-items").innerHTML = items
        .map((item) => {
          const product = state.byId.get(item.id);
          if (!product) return "";
          return `
            <div class="mini-line">
              <div class="mini-line__media">
                <img src="${esc(product.image)}" alt="" width="46" height="46" loading="lazy">
                <span class="mini-line__qty">${item.qty}</span>
              </div>
              <div class="mini-line__name">${esc(product.name)}<span>Talla ${esc(item.size)}</span></div>
              <span class="mini-line__price">${formatMoney(product.price * item.qty)}</span>
            </div>`;
        })
        .join("");

      const subtotal = Cart.subtotal();
      $("#co-subtotal").textContent = formatMoney(subtotal);
      $("#co-total").textContent = formatMoney(subtotal);
      $("#co-count").textContent = `${Cart.count()} ${Cart.count() === 1 ? "artículo" : "artículos"}`;
      const checkoutTotal = $("#checkout-total");
      if (checkoutTotal) checkoutTotal.textContent = formatMoney(subtotal);
    };

    document.addEventListener("volt:cartchange", renderSummary);
    renderSummary();

    const cardNumber = $("#card-number");
    cardNumber?.addEventListener("input", () => {
      const digits = cardNumber.value.replace(/\D/g, "").slice(0, 16);
      cardNumber.value = digits.replace(/(.{4})/g, "$1 ").trim();
    });

    const cardExp = $("#card-exp");
    cardExp?.addEventListener("input", () => {
      const digits = cardExp.value.replace(/\D/g, "").slice(0, 4);
      cardExp.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    });

    $("#card-cvc")?.addEventListener("input", (event) => {
      event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
    });

    const cardFields = $("#card-fields");
    const updatePayment = () => {
      const method = new FormData(form).get("payment");
      if (cardFields) {
        cardFields.hidden = method !== "card";
        if (method !== "card") {
          $$(".field__input", cardFields).forEach((input) => setFieldError(input, ""));
        }
      }
    };
    $$("input[name='payment']", form).forEach((radio) =>
      radio.addEventListener("change", updatePayment)
    );
    updatePayment();

    form.addEventListener("input", (event) => {
      const input = event.target;
      if (input.matches(".field__input") && input.getAttribute("aria-invalid") === "true") {
        setFieldError(input, "");
      }
    });

    form.addEventListener("change", (event) => {
      const input = event.target;
      if (input.matches(".field__input")) setFieldError(input, "");
      if (input === form.elements.terms) {
        const termsError = $("#terms-error");
        if (termsError) termsError.hidden = input.checked;
        input.setAttribute("aria-invalid", String(!input.checked));
        input.closest(".field")?.classList.toggle("is-invalid", !input.checked);
      }
    });

    const steps = $$(".step");
    form.addEventListener("focusin", (event) => {
      const section = event.target.closest(".form-section");
      if (!section) return;
      const index = Number(section.dataset.step || 1) - 1;
      steps.forEach((step, stepIndex) => {
        step.classList.toggle("is-active", stepIndex === index);
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!Cart.count()) {
        toast("Tu carrito está vacío. Agrega una gorra para continuar.");
        return;
      }
      const errors = validateCheckout(form);
      if (errors.length) {
        errors[0].focus();
        errors[0].scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }

      const email = String(new FormData(form).get("email")).trim();
      const total = Cart.subtotal();
      const orderId = `VLT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      const submit = $("#place-order");

      submit.disabled = true;
      submit.textContent = "Procesando…";

      window.setTimeout(() => {
        orderPlaced = true;
        $("#order-id").textContent = orderId;
        $("#order-email").textContent = email;
        $("#order-total").textContent = formatMoney(total);
        $("#checkout-layout").hidden = true;
        $("#checkout-empty").hidden = true;
        $("#order-success").hidden = false;
        $("#order-success-title").focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
        Cart.clear();
        toast("Pedido confirmado. Revisa tu correo (demo).");
      }, 900);
    });
  }

  function setFieldError(input, message) {
    const field = input.closest(".field");
    if (!field) return;
    const error = $(".field__error", field);
    field.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (error) {
      error.setAttribute("role", "alert");
      error.textContent = message || "";
      error.hidden = !message;
    }
  }

  function validateCheckout(form) {
    const data = new FormData(form);
    const errors = [];
    const payment = data.get("payment");

    const check = (name, condition, message) => {
      const input = form.elements[name];
      if (!input) return;
      setFieldError(input, condition ? "" : message);
      if (!condition) errors.push(input);
    };

    check(
      "email",
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(data.get("email") || "").trim()),
      "Ingresa un email válido (ej. hola@correo.com)."
    );
    check("firstName", String(data.get("firstName") || "").trim().length >= 2, "Escribe tu nombre.");
    check("lastName", String(data.get("lastName") || "").trim().length >= 2, "Escribe tus apellidos.");
    check("address", String(data.get("address") || "").trim().length >= 5, "Ingresa una dirección válida.");
    check("city", String(data.get("city") || "").trim().length >= 2, "Ingresa tu ciudad.");
    check("zip", /^[A-Za-z0-9 -]{3,10}$/.test(String(data.get("zip") || "").trim()), "Ingresa un código postal válido.");
    check("country", Boolean(data.get("country")), "Selecciona tu país.");

    if (payment === "card") {
      check(
        "cardName",
        String(data.get("cardName") || "").trim().length >= 3,
        "Escribe el nombre tal como aparece en la tarjeta."
      );
      check(
        "cardNumber",
        String(data.get("cardNumber") || "").replace(/\s/g, "").length === 16,
        "La tarjeta simulada debe tener 16 dígitos."
      );
      const exp = String(data.get("cardExp") || "");
      const [month, year] = exp.split("/");
      const validExp =
        /^\d{2}\/\d{2}$/.test(exp) &&
        Number(month) >= 1 &&
        Number(month) <= 12 &&
        Number(year) >= 26;
      check("cardExp", validExp, "Usa el formato MM/AA (válido desde 2026).");
      check("cardCvc", /^\d{3,4}$/.test(String(data.get("cardCvc") || "")), "El CVC debe tener 3 o 4 dígitos.");
    }

    const terms = form.elements.terms;
    const termsError = $("#terms-error");
    if (terms && termsError) {
      termsError.hidden = terms.checked;
      terms.setAttribute("aria-invalid", String(!terms.checked));
      terms.closest(".field")?.classList.toggle("is-invalid", !terms.checked);
      if (!terms.checked) errors.push(terms);
    }

    return errors;
  }

  /* ========================================================================
     Globales y bootstrap
     ======================================================================== */
  function initGlobals() {
    window.addEventListener("storage", (event) => {
      if (event.key !== Cart.KEY) return;
      Cart.load();
      document.dispatchEvent(new CustomEvent("volt:cartchange"));
    });

    $$("[data-year]").forEach((element) => {
      element.textContent = String(new Date().getFullYear());
    });
  }

  async function init() {
    const page = document.body.dataset.page;

    if (page === "catalog") {
      const grid = $("#catalog-grid");
      if (grid && !grid.children.length) grid.innerHTML = skeletonCards(6);
    }

    initHeader();
    initGlobals();

    state.products = await loadProducts();
    state.byId = new Map(state.products.map((product) => [product.id, product]));

    Cart.load();
    updateCartCount();

    if (page === "home") initHome();
    if (page === "catalog") initCatalog();
    if (page === "product") initProduct();
    if (page === "cart") initCartPage();
    if (page === "checkout") initCheckout();

    if (page === "home" || page === "catalog" || page === "product") {
      initQuickView();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();