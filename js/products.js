(function () {
  const {
    COMMERCIAL_WORKFLOW_STEPS,
    formatPriceInr,
    getCommercialProducts,
    escapeHtml,
    safeImageUrl,
    ICONS,
    renderHeader,
    renderFooter,
    renderBenchGrid,
  } = window.IEDC;
  const auth = window.IEDCAuth;

  renderHeader("products");
  renderFooter();
  renderBenchGrid("prod-grid-backdrop");

  (function startSlowHeroTyping() {
    const el = document.getElementById("products-hero-heading");
    if (!el) return;
    const prefixText = "Student hardware ";
    const accentText = "live for buyers.";
    const fullText = prefixText + accentText;
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    el.classList.add("typing-host");
    el.innerHTML =
      `<span class="sr-only">${escapeHtml(fullText)}</span>` +
      `<span class="typing-ghost" aria-hidden="true">${escapeHtml(prefixText)}<span class="text-lab">${escapeHtml(accentText)}</span></span>` +
      `<span class="typing-overlay" aria-hidden="true"><span class="prod-typed-prefix"></span><span class="prod-typed-accent text-lab"></span><span class="typing-caret is-blinking"></span></span>`;

    const prefixNode = el.querySelector(".prod-typed-prefix");
    const accentNode = el.querySelector(".prod-typed-accent");
    const caretEl = el.querySelector(".typing-caret");
    if (!prefixNode || !accentNode || !caretEl) return;

    let idx = 0;
    let timerId = 0;

    function tick() {
      idx += 1;
      const shown = fullText.slice(0, idx);
      if (idx <= prefixText.length) {
        prefixNode.textContent = shown;
        accentNode.textContent = "";
      } else {
        prefixNode.textContent = prefixText;
        accentNode.textContent = shown.slice(prefixText.length);
      }

      if (idx < fullText.length) {
        const ch = fullText[idx - 1];
        const delay = ch === " " ? 135 : ch === "." ? 280 : 95;
        timerId = window.setTimeout(tick, delay);
      } else {
        caretEl.classList.add("is-blinking");
        timerId = window.setTimeout(() => {
          el.classList.remove("typing-host");
          el.innerHTML = `${escapeHtml(prefixText)}<span class="text-lab">${escapeHtml(accentText)}</span>`;
        }, 1200);
      }
    }

    timerId = window.setTimeout(tick, 260);
    window.addEventListener(
      "beforeunload",
      () => {
        if (timerId) window.clearTimeout(timerId);
      },
      { once: true }
    );
  })();

  const elProdCount = document.getElementById("prod-count");
  const elStockCount = document.getElementById("prod-stock-count");
  const elOrdersCount = document.getElementById("prod-orders-count");
  const workflowMount = document.getElementById("prod-workflow-specimen");
  const searchInput = document.getElementById("prod-search");
  const domainSelect = document.getElementById("prod-domain-filter");
  const availSelect = document.getElementById("prod-avail-filter");
  const sortSelect = document.getElementById("prod-sort-filter");
  const resultsCountEl = document.getElementById("prod-results-count");
  const gridEl = document.getElementById("products-catalog-grid");
  const ordersMount = document.getElementById("products-orders-mount");
  const orderDialog = document.getElementById("product-order-dialog");
  const orderBody = document.getElementById("product-order-body");

  const filterState = {
    query: "",
    domain: "All",
    availability: "All",
    sort: "featured",
  };

  function getCatalogProducts() {
    const all = auth ? auth.getAllProjects() : window.IEDC.HARDWARE_PROJECTS;
    return getCommercialProducts(all);
  }

  function renderHeroMetrics() {
    const products = getCatalogProducts();
    const orders = auth && auth.getProductOrders ? auth.getProductOrders() : [];
    const totalStock = products.reduce(
      (sum, item) => sum + Number((item.product && item.product.stockCount) || 0),
      0
    );
    if (elProdCount) elProdCount.textContent = String(products.length).padStart(2, "0");
    if (elStockCount) elStockCount.textContent = String(totalStock).padStart(2, "0");
    if (elOrdersCount) elOrdersCount.textContent = String(orders.length).padStart(2, "0");
  }

  function renderWorkflowSpecimen() {
    if (!workflowMount || !Array.isArray(COMMERCIAL_WORKFLOW_STEPS)) return;
    workflowMount.innerHTML = COMMERCIAL_WORKFLOW_STEPS.map(
      (step, idx) => `
        <div class="flex items-start justify-between gap-4 px-4 py-3 ${idx === COMMERCIAL_WORKFLOW_STEPS.length - 1 ? "bg-lab-soft/45" : ""}">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-mono text-[0.6875rem] font-semibold ${idx >= 2 ? "text-copper" : "text-lab"}">${escapeHtml(step.step)}</span>
              <span class="font-heading text-sm font-semibold text-foreground">${escapeHtml(step.title)}</span>
            </div>
            <p class="mt-0.5 text-xs text-muted-foreground">${escapeHtml(step.detail)}</p>
          </div>
          <span class="shrink-0 rounded-xs border px-2 py-0.5 font-mono text-[0.6875rem] ${
            idx === COMMERCIAL_WORKFLOW_STEPS.length - 1
              ? "border-lab/30 bg-card text-lab"
              : "border-border bg-background text-muted-foreground"
          }">${idx === COMMERCIAL_WORKFLOW_STEPS.length - 1 ? "Live" : "Stage"}</span>
        </div>
      `
    ).join("");
  }

  function populateDomainSelect(products) {
    if (!domainSelect) return;
    const domains = Array.from(new Set(products.map((p) => p.domain))).sort();
    domainSelect.innerHTML =
      '<option value="All">All Domains</option>' +
      domains
        .map(
          (d) =>
            `<option value="${escapeHtml(d)}" ${filterState.domain === d ? "selected" : ""}>${escapeHtml(d)}</option>`
        )
        .join("");
  }

  function getFilteredProducts() {
    const q = filterState.query.trim().toLowerCase();
    const list = getCatalogProducts().filter((item) => {
      const prod = item.product || {};
      if (filterState.domain !== "All" && item.domain !== filterState.domain) {
        return false;
      }
      if (
        filterState.availability !== "All" &&
        prod.availability !== filterState.availability
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        prod.sku,
        prod.productTitle,
        item.title,
        item.tagline,
        item.domain,
        item.primaryPlatform,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if (filterState.sort === "price-asc") {
      return list
        .slice()
        .sort((a, b) => Number(a.product.priceInr) - Number(b.product.priceInr));
    }
    if (filterState.sort === "price-desc") {
      return list
        .slice()
        .sort((a, b) => Number(b.product.priceInr) - Number(a.product.priceInr));
    }
    return list;
  }

  function renderCatalogGrid() {
    if (!gridEl) return;
    const products = getFilteredProducts();
    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${products.length} commercial product${products.length === 1 ? "" : "s"}`;
    }

    if (products.length === 0) {
      gridEl.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <p class="font-heading text-lg font-semibold text-foreground">No matching commercial products</p>
          <p class="max-w-md text-sm text-muted-foreground">Try clearing your search or switching domain and availability filters.</p>
          <button type="button" id="prod-reset-btn" class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted">
            Reset Filters
          </button>
        </div>
      `;
      const resetBtn = document.getElementById("prod-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          filterState.query = "";
          filterState.domain = "All";
          filterState.availability = "All";
          filterState.sort = "featured";
          if (searchInput) searchInput.value = "";
          if (domainSelect) domainSelect.value = "All";
          if (availSelect) availSelect.value = "All";
          if (sortSelect) sortSelect.value = "featured";
          renderCatalogGrid();
        });
      }
      return;
    }

    gridEl.innerHTML = products
      .map((item) => {
        const prod = item.product;
        const isInStock = prod.availability === "In Stock" && prod.stockCount > 0;
        const highlights = (prod.highlights || []).slice(0, 3);
        return `
          <article class="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-2xs transition-colors hover:border-lab/40">
            <div>
              <div class="relative aspect-16/10 w-full overflow-hidden border-b border-border bg-muted">
                <img
                  src="${escapeHtml(safeImageUrl(item.coverImage))}"
                  alt="${escapeHtml(prod.productTitle || item.title)}"
                  class="hover-zoom-media h-full w-full object-cover"
                  loading="lazy"
                />
                <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                  <span class="inline-flex items-center rounded-xs border border-border bg-card/95 px-2 py-0.5 font-mono text-[0.6875rem] font-medium text-foreground shadow-2xs">
                    ${escapeHtml(prod.sku)}
                  </span>
                </div>
                <div class="absolute top-2.5 right-2.5">
                  <span class="inline-flex items-center rounded-xs border px-2 py-0.5 text-xs font-medium shadow-2xs ${
                    isInStock
                      ? "border-lab/30 bg-card/95 text-lab"
                      : "border-copper/30 bg-card/95 text-copper"
                  }">
                    ${escapeHtml(prod.availability)}
                  </span>
                </div>
              </div>

              <div class="flex flex-col gap-4 p-5">
                <div>
                  <div class="flex items-center justify-between gap-2 font-mono text-[0.6875rem]">
                    <span class="text-lab">${escapeHtml(prod.validationStatus || "Commercial Validated")}</span>
                    <span class="text-muted-foreground">${escapeHtml(item.domain)}</span>
                  </div>
                  <h3 class="mt-1 font-heading text-lg leading-snug font-bold text-foreground">
                    ${escapeHtml(prod.productTitle || item.title)}
                  </h3>
                  <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                    ${escapeHtml(item.tagline)}
                  </p>
                </div>

                ${
                  highlights.length > 0
                    ? `
                  <ul class="space-y-1.5 border-t border-border/80 pt-3">
                    ${highlights
                      .map(
                        (h) => `
                        <li class="flex items-start gap-2 text-xs text-muted-foreground">
                          <span aria-hidden="true" class="mt-1.5 size-1.5 shrink-0 rounded-full bg-lab"></span>
                          <span>${escapeHtml(h)}</span>
                        </li>
                      `
                      )
                      .join("")}
                  </ul>
                `
                    : ""
                }
              </div>
            </div>

            <div class="flex flex-col gap-3 border-t border-border bg-background/60 p-5">
              <div class="flex items-end justify-between gap-3">
                <div>
                  <span class="block font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Unit Price</span>
                  <div class="flex items-baseline gap-1.5">
                    <span class="font-heading text-2xl font-bold tabular-nums text-foreground">${escapeHtml(formatPriceInr(prod.priceInr))}</span>
                    <span class="text-xs text-muted-foreground">${escapeHtml(prod.unitLabel || "per unit")}</span>
                  </div>
                </div>
                <div class="text-right font-mono text-xs">
                  <span class="block font-semibold ${isInStock ? "text-lab" : "text-copper"}">
                    ${isInStock ? `${prod.stockCount} in stock` : "Made to Order"}
                  </span>
                  <span class="text-[0.6875rem] text-muted-foreground">${escapeHtml(prod.leadTime || "Lab ready")}</span>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  data-buy-slug="${escapeHtml(item.slug)}"
                  class="js-buy-product inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  ${ICONS.shoppingBag("size-3.5 shrink-0")}
                  <span>Order Product</span>
                </button>
                <a
                  href="project.html?slug=${encodeURIComponent(item.slug)}"
                  class="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-lab/40 hover:text-lab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Specs &amp; BOM</span>
                  ${ICONS.arrowUpRight("size-3.5 shrink-0")}
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    gridEl.querySelectorAll(".js-buy-product").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-buy-slug") || "";
        openOrderDialog(slug);
      });
    });
  }

  function renderOrdersLedger() {
    if (!ordersMount || !auth || typeof auth.getProductOrders !== "function") return;
    const orders = auth.getProductOrders();

    if (orders.length === 0) {
      ordersMount.innerHTML = `
        <div class="rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center">
          <p class="font-heading text-base font-semibold text-foreground">No buyer orders placed yet</p>
          <p class="mt-1 text-xs text-muted-foreground">Select any commercial hardware product above and click “Order Product” to place a verified order.</p>
        </div>
      `;
      return;
    }

    ordersMount.innerHTML = `
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        ${orders
          .map(
            (ord) => `
          <div class="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/70 p-4 shadow-2xs">
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2 border-b border-border/80 pb-2">
                <span class="font-mono text-xs font-semibold text-lab">${escapeHtml(ord.id)}</span>
                <span class="rounded-xs border border-lab/30 bg-lab-soft px-2 py-0.5 font-mono text-[0.6875rem] font-medium text-lab">${escapeHtml(ord.status)}</span>
              </div>
              <h3 class="font-heading text-sm font-bold text-foreground">${escapeHtml(ord.productTitle)}</h3>
              <p class="font-mono text-xs text-muted-foreground">
                ${escapeHtml(ord.sku)} · Qty ${escapeHtml(ord.quantity)} · <strong class="text-foreground">${escapeHtml(formatPriceInr(ord.totalInr))}</strong>
              </p>
              <p class="text-xs text-muted-foreground">
                Buyer: ${escapeHtml(ord.buyerName)} (${escapeHtml(ord.buyerEmail)})
              </p>
            </div>
            <div class="flex items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-xs">
              <span class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(String(ord.createdAt || "").slice(0, 10))}</span>
              <button
                type="button"
                data-cancel-order="${escapeHtml(ord.id)}"
                class="js-cancel-order inline-flex h-7 cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 text-xs font-medium text-destructive hover:bg-muted"
              >
                Cancel Order
              </button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    ordersMount.querySelectorAll(".js-cancel-order").forEach((btn) => {
      btn.addEventListener("click", () => {
        const orderId = btn.getAttribute("data-cancel-order") || "";
        if (orderId && auth.cancelProductOrder) {
          auth.cancelProductOrder(orderId);
          refreshAll();
        }
      });
    });
  }

  function openOrderDialog(slug) {
    if (!orderDialog || !orderBody) return;
    const item = getCatalogProducts().find((p) => p.slug === slug);
    if (!item || !item.product) return;
    const prod = item.product;
    const user = auth ? auth.getUser() : null;
    const maxQty =
      prod.availability === "In Stock" && prod.stockCount > 0
        ? Math.min(20, prod.stockCount)
        : 20;

    let placedOrder = null;
    let formError = "";

    function renderDialog(qtyVal) {
      const qty = Math.max(1, Math.min(maxQty, Number(qtyVal) || 1));
      const total = qty * Number(prod.priceInr || 0);

      if (placedOrder) {
        orderBody.innerHTML = `
          <div class="flex items-center justify-between border-b border-border bg-background px-5 py-4">
            <div class="flex items-center gap-2">
              ${ICONS.checkCircle("size-4 text-lab")}
              <h3 id="order-dialog-title" class="font-heading text-base font-bold text-foreground">Commercial Order Confirmed</h3>
            </div>
            <button type="button" id="order-close-btn" aria-label="Close dialog" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground">
              ${ICONS.x("size-4")}
            </button>
          </div>
          <div class="space-y-4 p-5 text-sm">
            <div class="rounded-lg border border-lab/30 bg-lab-soft/45 p-4">
              <p class="font-mono text-xs font-semibold text-lab">${escapeHtml(placedOrder.id)} · ${escapeHtml(placedOrder.sku)}</p>
              <p class="mt-1 font-heading text-base font-bold text-foreground">${escapeHtml(placedOrder.productTitle)}</p>
              <p class="mt-1 text-xs text-muted-foreground">
                Quantity: ${escapeHtml(placedOrder.quantity)} · Total Payable: <strong class="text-foreground">${escapeHtml(formatPriceInr(placedOrder.totalInr))}</strong>
              </p>
            </div>
            <p class="text-xs leading-relaxed text-muted-foreground">
              Inventory has been updated live. Coordinate pickup or invoice settlement with the IEDC Hardware Lab team at Institute of Engineering and Management (GN-34/2, Sector V, Bidhannagar, Kolkata 700091).
            </p>
            <div class="flex justify-end gap-2 pt-1">
              <button type="button" id="order-done-btn" class="inline-flex h-9 cursor-pointer items-center rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-lab">
                Done
              </button>
            </div>
          </div>
        `;
        const closeFn = () => {
          if (typeof orderDialog.close === "function") orderDialog.close();
          else orderDialog.removeAttribute("open");
        };
        const closeBtn = document.getElementById("order-close-btn");
        const doneBtn = document.getElementById("order-done-btn");
        if (closeBtn) closeBtn.addEventListener("click", closeFn);
        if (doneBtn) doneBtn.addEventListener("click", closeFn);
        return;
      }

      orderBody.innerHTML = `
        <div class="flex items-center justify-between border-b border-border bg-background px-5 py-4">
          <div>
            <span class="font-mono text-[0.6875rem] uppercase tracking-wider text-copper">${escapeHtml(prod.sku)} · Commercial Checkout</span>
            <h3 id="order-dialog-title" class="font-heading text-base font-bold text-foreground">${escapeHtml(prod.productTitle || item.title)}</h3>
          </div>
          <button type="button" id="order-close-btn" aria-label="Close dialog" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground">
            ${ICONS.x("size-4")}
          </button>
        </div>

        <form id="product-order-form" novalidate class="space-y-4 p-5">
          ${
            formError
              ? `<div role="alert" class="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">${escapeHtml(formError)}</div>`
              : ""
          }
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <label for="ord-qty" class="block text-xs font-medium text-foreground">Quantity (Max ${maxQty})</label>
              <input id="ord-qty" name="quantity" type="number" min="1" max="${maxQty}" value="${qty}" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
            <div class="rounded-lg border border-border bg-background px-3.5 py-2 flex flex-col justify-center">
              <span class="font-mono text-[0.6875rem] text-muted-foreground">Order Total</span>
              <span id="ord-total-display" class="font-heading text-lg font-bold tabular-nums text-lab">${escapeHtml(formatPriceInr(total))}</span>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <label for="ord-name" class="block text-xs font-medium text-foreground">Buyer Name <span class="text-copper">*</span></label>
              <input id="ord-name" name="buyerName" required value="${escapeHtml((user && user.name) || "")}" placeholder="Full Name" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
            <div class="space-y-1.5">
              <label for="ord-email" class="block text-xs font-medium text-foreground">Email Address <span class="text-copper">*</span></label>
              <input id="ord-email" name="buyerEmail" type="email" required value="${escapeHtml((user && user.email) || "")}" placeholder="buyer@iem.edu.in" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
          </div>

          <div class="space-y-1.5">
            <label for="ord-dept" class="block text-xs font-medium text-foreground">Department / Organization</label>
            <input id="ord-dept" name="buyerDepartment" value="${escapeHtml((user && user.department) || "")}" placeholder="e.g. ECE Lab / Robotics Startup" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
          </div>

          <div class="space-y-1.5">
            <label for="ord-notes" class="block text-xs font-medium text-foreground">Delivery / Configuration Notes (Optional)</label>
            <textarea id="ord-notes" name="notes" rows="2" placeholder="Specify firmware band, voltage rating, or campus pickup slot..." class="w-full rounded-lg border border-input bg-background p-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <span class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(prod.warranty || "IEDC verified build")}</span>
            <button type="submit" class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-lab">
              ${ICONS.shoppingBag("size-3.5")}
              <span>Confirm Product Order</span>
            </button>
          </div>
        </form>
      `;

      const closeBtn = document.getElementById("order-close-btn");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          if (typeof orderDialog.close === "function") orderDialog.close();
          else orderDialog.removeAttribute("open");
        });
      }

      const qtyInput = document.getElementById("ord-qty");
      const totalEl = document.getElementById("ord-total-display");
      if (qtyInput && totalEl) {
        qtyInput.addEventListener("input", () => {
          const val = Math.max(1, Math.min(maxQty, Number(qtyInput.value) || 1));
          totalEl.textContent = formatPriceInr(val * Number(prod.priceInr || 0));
        });
      }

      const form = document.getElementById("product-order-form");
      if (form) {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (!auth || typeof auth.placeProductOrder !== "function") return;
          const fd = new FormData(form);
          const res = auth.placeProductOrder({
            slug: item.slug,
            quantity: fd.get("quantity"),
            buyerName: fd.get("buyerName"),
            buyerEmail: fd.get("buyerEmail"),
            buyerDepartment: fd.get("buyerDepartment"),
            notes: fd.get("notes"),
          });
          if (!res.ok) {
            formError = res.error;
            renderDialog(fd.get("quantity"));
            return;
          }
          placedOrder = res.order;
          refreshAll();
          renderDialog(qty);
        });
      }
    }

    renderDialog(1);
    if (typeof orderDialog.showModal === "function") {
      orderDialog.showModal();
    } else {
      orderDialog.setAttribute("open", "");
    }
  }

  function refreshAll() {
    renderHeroMetrics();
    populateDomainSelect(getCatalogProducts());
    renderCatalogGrid();
    renderOrdersLedger();
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      filterState.query = searchInput.value;
      renderCatalogGrid();
    });
  }
  if (domainSelect) {
    domainSelect.addEventListener("change", () => {
      filterState.domain = domainSelect.value;
      renderCatalogGrid();
    });
  }
  if (availSelect) {
    availSelect.addEventListener("change", () => {
      filterState.availability = availSelect.value;
      renderCatalogGrid();
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      filterState.sort = sortSelect.value;
      renderCatalogGrid();
    });
  }

  renderWorkflowSpecimen();
  refreshAll();

  const urlParams = new URLSearchParams(window.location.search);
  const buySlug = urlParams.get("buy");
  if (buySlug) {
    openOrderDialog(buySlug);
  }

  if (auth) {
    auth.subscribe(() => {
      renderHeader("products");
      refreshAll();
    });
  }
})();
