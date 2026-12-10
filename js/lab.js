(function () {
  const {
    HARDWARE_DOMAINS,
    siteConfig,
    escapeHtml,
    ICONS,
    renderHeader,
    renderFooter,
    renderBenchGrid,
    renderLabPipeline,
    initBenchBookingForm,
  } = window.IEDC;

  renderHeader("lab");
  renderFooter();
  renderBenchGrid("lab-grid-backdrop");

  const TIME_SLOTS = [
    "09:00 – 11:00",
    "11:30 – 13:30",
    "14:00 – 16:00",
    "16:30 – 18:30",
  ];

  const STATUS_STYLE_MAP = {
    Available: {
      badge: "border-lab/30 bg-lab-soft/60 text-lab",
      dot: "bg-lab",
    },
    Authorized: {
      badge: "border-lab/30 bg-lab-soft/60 text-lab",
      dot: "bg-lab",
    },
    Approved: {
      badge: "border-lab/30 bg-lab-soft/60 text-lab",
      dot: "bg-lab",
    },
    "Training Required": {
      badge: "border-copper/35 bg-copper-soft/80 text-copper",
      dot: "bg-copper",
    },
    "Pending Approval": {
      badge: "border-copper/35 bg-copper-soft/80 text-copper",
      dot: "bg-copper",
    },
    "Pending Review": {
      badge: "border-copper/35 bg-copper-soft/80 text-copper",
      dot: "bg-copper",
    },
    "Coordinator Approval": {
      badge: "border-destructive/35 bg-destructive/5 text-destructive",
      dot: "bg-destructive",
    },
    Occupied: {
      badge: "border-destructive/35 bg-destructive/5 text-destructive",
      dot: "bg-copper",
    },
  };

  function getStatusStyle(status) {
    return (
      STATUS_STYLE_MAP[status] || {
        badge: "border-border bg-secondary text-muted-foreground",
        dot: "bg-muted-foreground",
      }
    );
  }

  function statusPillHtml(status) {
    const s = getStatusStyle(status);
    return `
      <span class="inline-flex items-center gap-1.5 rounded-xs border px-2 py-0.5 font-mono text-[0.6875rem] font-medium ${s.badge}">
        <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full ${s.dot}"></span>
        <span>${escapeHtml(status)}</span>
      </span>
    `;
  }

  function scrollToElement(el) {
    if (!el) return;
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function wireDialogClose(dialog) {
    if (!dialog || dialog.dataset.closeWired === "1") return;
    dialog.dataset.closeWired = "1";
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  const elLoc = document.getElementById("lab-location");
  if (elLoc) elLoc.textContent = siteConfig.location;

  const bays = Array.isArray(siteConfig.labBays) ? siteConfig.labBays : [];
  const equipmentCatalog = Array.isArray(siteConfig.equipmentCatalog)
    ? siteConfig.equipmentCatalog
    : [];
  const labComponents = Array.isArray(siteConfig.labComponents)
    ? siteConfig.labComponents
    : [];

  // 1. Live Hero Metrics & Station Console
  function syncHeroMetrics() {
    const openBays = bays.filter((b) => b.status === "Available").length;
    const baysEl = document.getElementById("lab-bays-count");
    if (baysEl) {
      baysEl.textContent = `${String(openBays).padStart(2, "0")} / ${String(bays.length).padStart(2, "0")}`;
    }
    const instrEl = document.getElementById("lab-instrument-count");
    if (instrEl) {
      instrEl.textContent = String(equipmentCatalog.length).padStart(2, "0");
    }
    const bookings = window.IEDCAuth ? window.IEDCAuth.getBookings() : [];
    const bkEl = document.getElementById("lab-bookings-count");
    if (bkEl) {
      bkEl.textContent = String(bookings.length).padStart(2, "0");
    }
  }

  function selectStationAndBook(groupTitle, toolName) {
    initBenchBookingForm("lab-booking-form-mount", {
      initialGroup: groupTitle,
      onSuccess() {
        renderBookingAuthBanner();
        syncHeroMetrics();
        renderActiveBookings();
        syncSlotMatrix();
      },
    });
    if (toolName) {
      const toolSel = document.getElementById("lab-booking-form-mount-tool");
      if (toolSel) toolSel.value = toolName;
    }
    bindBookingSlotSync();
    syncSlotMatrix();

    scrollToElement(document.getElementById("book"));
    const mountEl = document.getElementById("lab-booking-form-mount");
    if (mountEl && window.IEDCMotion) {
      window.IEDCMotion.animateSwap(mountEl, { y: 8, duration: 0.3 });
    }
  }

  function openStationModal(bay) {
    const dialog = document.getElementById("station-detail-dialog");
    const body = document.getElementById("station-modal-body");
    if (!dialog || !body || !bay) return;
    wireDialogClose(dialog);

    body.innerHTML = `
      <div class="flex items-start justify-between gap-4 border-b border-border bg-background px-5 py-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-xs font-semibold text-lab">${escapeHtml(bay.code)}</span>
            ${statusPillHtml(bay.status)}
            <span class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(bay.locationTag)}</span>
          </div>
          <h3 id="station-modal-title" class="mt-1.5 font-heading text-lg font-bold text-foreground">${escapeHtml(bay.title)}</h3>
        </div>
        <button type="button" data-close-modal aria-label="Close station drawer" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground">
          ${ICONS.x("size-4")}
        </button>
      </div>

      <div class="grid gap-5 p-5 sm:grid-cols-2">
        <div>
          <h4 class="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Station Equipment</h4>
          <ul class="mt-2.5 flex flex-col gap-2">
            ${(bay.equipment || [])
              .map(
                (eq) => `
              <li class="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
                <span class="size-1.5 shrink-0 rounded-full bg-lab"></span>
                <span>${escapeHtml(eq)}</span>
              </li>
            `
              )
              .join("")}
          </ul>
        </div>
        <div>
          <h4 class="font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Supported Workflows</h4>
          <ul class="mt-2.5 flex flex-col gap-2">
            ${(bay.capabilities || [])
              .map(
                (cap) => `
              <li class="flex items-start gap-2 text-xs text-foreground">
                ${ICONS.check("mt-0.5 size-3.5 shrink-0 text-lab")}
                <span>${escapeHtml(cap)}</span>
              </li>
            `
              )
              .join("")}
          </ul>
          <div class="mt-4 rounded-lg border border-copper/30 bg-copper-soft/50 p-3 text-xs text-foreground">
            <span class="block font-mono text-[0.6875rem] font-semibold uppercase text-copper">Safety &amp; Clearance (${escapeHtml(bay.clearance)})</span>
            <p class="mt-1 leading-relaxed text-muted-foreground">${escapeHtml(bay.safetyNote)}</p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-5 py-3.5">
        <span class="font-mono text-xs text-muted-foreground">2-hour windows · 09:00–18:30</span>
        <div class="flex items-center gap-2">
          <button type="button" data-close-modal class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-muted">Close</button>
          <button type="button" id="modal-reserve-station-btn" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-lab">
            <span>Reserve This Station</span>
            ${ICONS.arrowRight("size-3.5")}
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => dialog.close());
    });
    const reserveBtn = document.getElementById("modal-reserve-station-btn");
    if (reserveBtn) {
      reserveBtn.addEventListener("click", () => {
        dialog.close();
        selectStationAndBook(bay.title);
      });
    }

    if (typeof dialog.showModal === "function") dialog.showModal();
    if (window.IEDCMotion) window.IEDCMotion.animateDialogOpen(dialog);
  }

  function renderBayConsole() {
    const bayRosterEl = document.getElementById("lab-bay-roster");
    if (!bayRosterEl) return;

    const bayIcons = [
      ICONS.circuitBoard("size-4"),
      ICONS.activity("size-4"),
      ICONS.box("size-4"),
    ];

    bayRosterEl.innerHTML = bays
      .map((bay, idx) => {
        const previewTools = (bay.equipment || []).slice(0, 2).join(" · ");
        return `
          <button
            type="button"
            data-bay-idx="${idx}"
            data-bay-group="${escapeHtml(bay.title)}"
            class="group flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-background/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div class="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" class="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-lab transition-colors group-hover:border-lab/40 group-hover:bg-lab group-hover:text-white">
                ${bayIcons[idx % bayIcons.length]}
              </span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[0.6875rem] font-semibold text-lab">${escapeHtml(bay.code)}</span>
                  <span class="truncate font-heading text-sm font-semibold text-foreground transition-colors group-hover:text-lab">${escapeHtml(bay.shortLabel || bay.title)}</span>
                </div>
                <p class="mt-0.5 truncate font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(previewTools)}</p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-2.5">
              ${statusPillHtml(bay.status)}
              <span class="hidden text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-lab sm:inline-flex">
                ${ICONS.chevronRight("size-4")}
              </span>
            </div>
          </button>
        `;
      })
      .join("");

    bayRosterEl.querySelectorAll("[data-bay-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bay = bays[Number(btn.getAttribute("data-bay-idx"))];
        if (bay) openStationModal(bay);
      });
    });
  }

  // 2. Explore the Makerspace — Equipment Directory
  const equipCatTabsEl = document.getElementById("equipment-cat-tabs");
  const equipStatusEl = document.getElementById("equipment-status-filter");
  const equipSearchEl = document.getElementById("equipment-search");
  const equipGridEl = document.getElementById("equipment-directory-grid");

  const EQUIP_CATEGORIES = [
    "All",
    "PCB Development",
    "Electronics Testing",
    "Fabrication",
  ];
  const equipFilter = { category: "All", status: "All", query: "" };
  let equipMounted = false;

  function openEquipmentModal(item) {
    const dialog = document.getElementById("equipment-detail-dialog");
    const body = document.getElementById("equipment-modal-body");
    if (!dialog || !body || !item) return;
    wireDialogClose(dialog);

    const specRows = Object.entries(item.specs || {})
      .map(
        ([k, v]) => `
        <div class="flex items-center justify-between gap-4 border-b border-border/70 py-2 text-xs last:border-b-0">
          <dt class="font-mono text-muted-foreground">${escapeHtml(k)}</dt>
          <dd class="font-mono font-medium text-right text-foreground">${escapeHtml(v)}</dd>
        </div>
      `
      )
      .join("");

    body.innerHTML = `
      <div class="flex items-center justify-between gap-4 border-b border-border bg-background px-5 py-3.5">
        <div class="min-w-0 font-mono text-xs text-muted-foreground">
          <span>Lab</span> <span class="text-border">/</span>
          <span>${escapeHtml(item.category)}</span> <span class="text-border">/</span>
          <span class="font-medium text-foreground">${escapeHtml(item.manufacturer)}</span>
        </div>
        <button type="button" data-close-modal aria-label="Close equipment manual" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground">
          ${ICONS.x("size-4")}
        </button>
      </div>

      <div class="grid gap-5 p-5 md:grid-cols-12">
        <div class="flex flex-col gap-3 md:col-span-5">
          <div class="aspect-16/10 overflow-hidden rounded-lg border border-border bg-muted">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="h-full w-full object-cover" />
          </div>
          <div class="rounded-lg border border-border bg-background p-3.5">
            <span class="block font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Quick-Start Operating Note</span>
            <p class="mt-1 text-xs leading-relaxed text-foreground">${escapeHtml(item.tutorial)}</p>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-4 md:col-span-7">
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-xs text-lab">${escapeHtml(item.model)}</span>
              ${statusPillHtml(item.status)}
            </div>
            <h3 id="equipment-modal-title" class="mt-1 font-heading text-xl font-bold text-foreground">${escapeHtml(item.name)}</h3>
            <dl class="mt-3 rounded-lg border border-border bg-background px-3.5 py-1">
              ${specRows}
              <div class="flex items-center justify-between gap-4 py-2 text-xs">
                <dt class="font-mono text-muted-foreground">Clearance Tier</dt>
                <dd class="font-mono font-medium text-lab">${escapeHtml(item.clearance)}</dd>
              </div>
            </dl>
            <div class="mt-3 rounded-lg border border-copper/30 bg-copper-soft/50 px-3.5 py-2.5 text-xs">
              <span class="font-mono text-[0.6875rem] font-semibold uppercase text-copper">Safety Instruction: </span>
              <span class="text-foreground">${escapeHtml(item.safety)}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
            <button type="button" data-close-modal class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">Close</button>
            <button type="button" id="eq-modal-book-btn" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-lab">
              ${ICONS.calendarCheck("size-3.5")}
              <span>Reserve Instrument</span>
            </button>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-close-modal]").forEach((b) => {
      b.addEventListener("click", () => dialog.close());
    });
    const bookBtn = document.getElementById("eq-modal-book-btn");
    if (bookBtn) {
      bookBtn.addEventListener("click", () => {
        dialog.close();
        selectStationAndBook(item.bayTitle, item.name);
      });
    }

    if (typeof dialog.showModal === "function") dialog.showModal();
    if (window.IEDCMotion) window.IEDCMotion.animateDialogOpen(dialog);
  }

  function renderEquipmentDirectory() {
    if (equipCatTabsEl) {
      equipCatTabsEl.innerHTML = EQUIP_CATEGORIES.map((cat) => {
        const active = equipFilter.category === cat;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${active ? "true" : "false"}"
            data-eq-cat="${escapeHtml(cat)}"
            class="inline-flex h-8 cursor-pointer items-center rounded-sm border px-3 font-mono text-xs transition-colors ${
              active
                ? "border-lab bg-lab text-white"
                : "border-border bg-background text-muted-foreground hover:border-input hover:text-foreground"
            }"
          >${escapeHtml(cat)}</button>
        `;
      }).join("");

      equipCatTabsEl.querySelectorAll("[data-eq-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          equipFilter.category = btn.getAttribute("data-eq-cat") || "All";
          renderEquipmentDirectory();
        });
      });
    }

    if (!equipGridEl) return;

    const q = equipFilter.query.trim().toLowerCase();
    const visible = equipmentCatalog.filter((item) => {
      if (equipFilter.category !== "All" && item.category !== equipFilter.category) {
        return false;
      }
      if (equipFilter.status !== "All" && item.status !== equipFilter.status) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.manufacturer} ${item.model} ${item.category} ${item.bayTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (visible.length === 0) {
      equipGridEl.innerHTML = `
        <div class="col-span-full flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p class="font-heading text-sm font-semibold text-foreground">No instruments match this filter</p>
          <p class="text-xs text-muted-foreground">Try resetting category or availability filters to inspect all 9 makerspace instruments.</p>
          <button type="button" id="eq-reset-btn" class="mt-2 inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">Reset Filters</button>
        </div>
      `;
      const rst = document.getElementById("eq-reset-btn");
      if (rst) {
        rst.addEventListener("click", () => {
          equipFilter.category = "All";
          equipFilter.status = "All";
          equipFilter.query = "";
          if (equipStatusEl) equipStatusEl.value = "All";
          if (equipSearchEl) equipSearchEl.value = "";
          renderEquipmentDirectory();
        });
      }
      return;
    }

    equipGridEl.innerHTML = visible
      .map((item) => {
        const firstSpecs = Object.entries(item.specs || {}).slice(0, 2);
        return `
          <article class="group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-2xs transition-colors hover:border-lab/40">
            <div>
              <div class="relative aspect-16/10 overflow-hidden border-b border-border bg-muted">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" class="hover-zoom-media h-full w-full object-cover" />
                <div class="absolute top-2.5 left-2.5">
                  ${statusPillHtml(item.status)}
                </div>
              </div>
              <div class="p-4">
                <div class="flex items-center justify-between gap-2 font-mono text-[0.6875rem] text-muted-foreground">
                  <span class="truncate">${escapeHtml(item.manufacturer)} · ${escapeHtml(item.model)}</span>
                </div>
                <h3 class="mt-1 font-heading text-base font-bold text-foreground">${escapeHtml(item.name)}</h3>
                <dl class="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-2.5 text-[0.6875rem]">
                  ${firstSpecs
                    .map(
                      ([k, v]) => `
                    <div class="min-w-0">
                      <dt class="truncate font-mono text-muted-foreground">${escapeHtml(k)}</dt>
                      <dd class="truncate font-mono font-medium text-foreground">${escapeHtml(v)}</dd>
                    </div>
                  `
                    )
                    .join("")}
                </dl>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 border-t border-border/80 bg-background/60 px-4 py-2.5">
              <button
                type="button"
                data-inspect-eq="${escapeHtml(item.id)}"
                class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-foreground transition-colors hover:text-lab"
              >
                <span>Specs &amp; Manual</span>
                ${ICONS.externalLink("size-3")}
              </button>
              <button
                type="button"
                data-book-eq="${escapeHtml(item.id)}"
                class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border border-border bg-card px-2.5 font-mono text-[0.6875rem] font-medium text-lab transition-colors hover:border-lab hover:bg-lab hover:text-white"
              >
                <span>Book Slot</span>
                ${ICONS.arrowRight("size-3")}
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    equipGridEl.querySelectorAll("[data-inspect-eq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = equipmentCatalog.find(
          (e) => e.id === btn.getAttribute("data-inspect-eq")
        );
        if (item) openEquipmentModal(item);
      });
    });

    equipGridEl.querySelectorAll("[data-book-eq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = equipmentCatalog.find(
          (e) => e.id === btn.getAttribute("data-book-eq")
        );
        if (item) selectStationAndBook(item.bayTitle, item.name);
      });
    });

    if (equipMounted && window.IEDCMotion) {
      window.IEDCMotion.animateSwap(equipGridEl, {
        staggerChildren: true,
        childSelector: "article",
        y: 10,
        duration: 0.3,
        stagger: 0.03,
      });
      window.IEDCMotion.bindTactile(equipGridEl);
      window.IEDCMotion.refreshScroll();
    }
    equipMounted = true;
  }

  if (equipStatusEl) {
    equipStatusEl.addEventListener("change", (e) => {
      equipFilter.status = e.target.value;
      renderEquipmentDirectory();
    });
  }
  if (equipSearchEl) {
    equipSearchEl.addEventListener("input", (e) => {
      equipFilter.query = e.target.value || "";
      renderEquipmentDirectory();
    });
  }

  // 3. Component Inventory & Part Request Modal
  const invTabsEl = document.getElementById("inventory-cat-tabs");
  const invSearchEl = document.getElementById("inventory-search");
  const invMountEl = document.getElementById("component-inventory-mount");
  const invRequestsEl = document.getElementById("component-requests-mount");

  const INV_CATEGORIES = [
    "All",
    "Microcontrollers",
    "Sensors",
    "Power Electronics",
    "Motors",
    "Connectivity",
    "Passive Components",
  ];
  const invFilter = { category: "All", query: "" };

  function openComponentRequestModal(component) {
    const dialog = document.getElementById("component-request-dialog");
    const body = document.getElementById("component-request-body");
    if (!dialog || !body || !component) return;
    wireDialogClose(dialog);

    const isReusable = component.assetType === "Reusable Asset";
    body.innerHTML = `
      <div class="flex items-center justify-between gap-4 border-b border-border bg-background px-5 py-3.5">
        <div>
          <span class="font-mono text-[0.6875rem] uppercase tracking-wider text-lab">${escapeHtml(component.assetType)}</span>
          <h3 id="comp-req-title" class="font-heading text-base font-bold text-foreground">Request ${escapeHtml(component.name)}</h3>
        </div>
        <button type="button" data-close-modal aria-label="Close component request dialog" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground">
          ${ICONS.x("size-4")}
        </button>
      </div>
      <form id="component-req-form" class="space-y-4 p-5">
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1">
            <label for="comp-req-qty" class="block text-xs font-medium text-foreground">Quantity (Max ${component.quantity})</label>
            <input id="comp-req-qty" name="quantity" type="number" min="1" max="${component.quantity}" value="1" required class="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </div>
          <div class="space-y-1">
            <label for="comp-req-proj" class="block text-xs font-medium text-foreground">Project ID / Title <span class="text-copper">*</span></label>
            <input id="comp-req-proj" name="projectTitle" required placeholder="e.g. IEDC-2026-PRJ-003" class="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </div>
        </div>
        <div class="space-y-1">
          <label for="comp-req-purpose" class="block text-xs font-medium text-foreground">Intended Usage <span class="text-copper">*</span></label>
          <input id="comp-req-purpose" name="purpose" required placeholder="e.g. Sensor interface test on STM32 carrier PCB" class="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </div>
        ${
          isReusable
            ? `
          <div class="space-y-1">
            <label for="comp-req-return" class="block text-xs font-medium text-foreground">Expected Return Date</label>
            <input id="comp-req-return" name="returnDate" type="date" value="2026-05-05" class="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </div>
        `
            : ""
        }
        <div class="flex items-center justify-end gap-2 border-t border-border pt-3">
          <button type="button" data-close-modal class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">Cancel</button>
          <button type="submit" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-lab px-4 text-xs font-medium text-white hover:bg-lab/90">
            ${ICONS.plusCircle("size-3.5")}
            <span>Submit Request</span>
          </button>
        </div>
      </form>
    `;

    body.querySelectorAll("[data-close-modal]").forEach((b) => {
      b.addEventListener("click", () => dialog.close());
    });

    const form = document.getElementById("component-req-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!window.IEDCAuth) return;
        const fd = new FormData(form);
        window.IEDCAuth.addComponentRequest({
          componentId: component.id,
          componentName: component.name,
          assetType: component.assetType,
          quantity: fd.get("quantity"),
          projectTitle: fd.get("projectTitle"),
          purpose: fd.get("purpose"),
          returnDate: fd.get("returnDate") || "",
        });
        dialog.close();
        renderComponentRequests();
      });
    }

    if (typeof dialog.showModal === "function") dialog.showModal();
    if (window.IEDCMotion) window.IEDCMotion.animateDialogOpen(dialog);
  }

  function renderComponentRequests() {
    if (!invRequestsEl || !window.IEDCAuth) return;
    const reqs = window.IEDCAuth.getComponentRequests();
    if (reqs.length === 0) {
      invRequestsEl.innerHTML = "";
      return;
    }
    invRequestsEl.innerHTML = `
      <div class="rounded-xl border border-border bg-background p-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <span class="font-mono text-xs font-semibold text-foreground">Your Component Issue Requests (${reqs.length})</span>
          <span class="font-mono text-[0.6875rem] text-muted-foreground">Coordinator sign-off at Locker B</span>
        </div>
        <div class="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          ${reqs
            .map(
              (r) => `
            <div class="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3 text-xs">
              <div>
                <div class="flex items-center justify-between gap-2">
                  ${statusPillHtml(r.status || "Pending Review")}
                  <span class="font-mono text-[0.6875rem] tabular-nums text-muted-foreground">Qty ${escapeHtml(r.quantity)}</span>
                </div>
                <p class="mt-1.5 font-heading font-semibold text-foreground">${escapeHtml(r.componentName)}</p>
                <p class="mt-0.5 truncate text-muted-foreground">${escapeHtml(r.projectTitle)} · ${escapeHtml(r.purpose)}</p>
              </div>
              <div class="flex items-center justify-between border-t border-border/70 pt-2 font-mono text-[0.6875rem] text-muted-foreground">
                <span>${r.returnDate ? "Due " + escapeHtml(r.returnDate) : escapeHtml(r.assetType)}</span>
                <button type="button" data-cancel-req="${escapeHtml(r.id)}" class="cursor-pointer font-sans text-xs text-muted-foreground hover:text-destructive">Cancel</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    invRequestsEl.querySelectorAll("[data-cancel-req]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.IEDCAuth.cancelComponentRequest(
          btn.getAttribute("data-cancel-req") || ""
        );
        renderComponentRequests();
      });
    });
  }

  function renderInventorySection() {
    if (invTabsEl) {
      invTabsEl.innerHTML = INV_CATEGORIES.map((cat) => {
        const active = invFilter.category === cat;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${active ? "true" : "false"}"
            data-inv-cat="${escapeHtml(cat)}"
            class="inline-flex h-8 cursor-pointer items-center rounded-sm border px-2.5 font-mono text-xs transition-colors ${
              active
                ? "border-lab bg-lab text-white"
                : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
            }"
          >${escapeHtml(cat)}</button>
        `;
      }).join("");
      invTabsEl.querySelectorAll("[data-inv-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          invFilter.category = btn.getAttribute("data-inv-cat") || "All";
          renderInventorySection();
        });
      });
    }

    if (!invMountEl) return;
    const q = invFilter.query.trim().toLowerCase();
    const visible = labComponents.filter((c) => {
      if (invFilter.category !== "All" && c.category !== invFilter.category) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.partNumber} ${c.category} ${c.specs}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (visible.length === 0) {
      invMountEl.innerHTML = `
        <div class="rounded-xl border border-dashed border-border bg-background p-8 text-center text-xs text-muted-foreground">
          No stock parts matched “${escapeHtml(invFilter.query)}”. Clear search to inspect all lab components.
        </div>
      `;
      return;
    }

    invMountEl.innerHTML = `
      <div class="overflow-hidden rounded-xl border border-border bg-background">
        <div class="hidden grid-cols-12 gap-3 border-b border-border bg-card px-4 py-2.5 font-mono text-[0.6875rem] uppercase tracking-wider text-muted-foreground md:grid">
          <div class="col-span-4">Component &amp; Part No.</div>
          <div class="col-span-2">Category / Type</div>
          <div class="col-span-3">Specification</div>
          <div class="col-span-1 text-right">Stock</div>
          <div class="col-span-2 text-right">Action</div>
        </div>
        <div class="divide-y divide-border">
          ${visible
            .map((c) => {
              const isLow = c.quantity <= 4;
              return `
              <div class="grid items-center gap-3 px-4 py-3.5 md:grid-cols-12">
                <div class="min-w-0 md:col-span-4">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-heading text-sm font-semibold text-foreground">${escapeHtml(c.name)}</span>
                  </div>
                  <div class="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] text-muted-foreground">
                    <code class="rounded-xs bg-card px-1.5 py-0.5 text-foreground">${escapeHtml(c.partNumber)}</code>
                    <span>·</span>
                    <span>${escapeHtml(c.binLocation)}</span>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5 md:col-span-2">
                  <span class="rounded-xs border border-border bg-card px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">${escapeHtml(c.assetType)}</span>
                </div>
                <p class="text-xs leading-relaxed text-muted-foreground md:col-span-3">${escapeHtml(c.specs)}</p>
                <div class="font-mono text-xs font-semibold tabular-nums md:col-span-1 md:text-right ${isLow ? "text-copper" : "text-lab"}">
                  ${c.quantity} ${escapeHtml(c.unit)}
                </div>
                <div class="flex md:col-span-2 md:justify-end">
                  <button
                    type="button"
                    data-req-comp="${escapeHtml(c.id)}"
                    class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-lab hover:bg-lab hover:text-white"
                  >
                    ${ICONS.plusCircle("size-3.5")}
                    <span>Request Part</span>
                  </button>
                </div>
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;

    invMountEl.querySelectorAll("[data-req-comp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const comp = labComponents.find(
          (c) => c.id === btn.getAttribute("data-req-comp")
        );
        if (comp) openComponentRequestModal(comp);
      });
    });
  }

  if (invSearchEl) {
    invSearchEl.addEventListener("input", (e) => {
      invFilter.query = e.target.value || "";
      renderInventorySection();
    });
  }

  // 4. Capabilities Pipeline, Booking Slot Availability & Active Reservations
  renderLabPipeline(
    "lab-pipeline-steps",
    "How student prototypes move from KiCad schematics to verified portfolio builds."
  );

  const params = new URLSearchParams(window.location.search);
  const requestedTool = params.get("tool") || undefined;
  const bookingStatusEl = document.getElementById("booking-auth-status");

  function renderBookingAuthBanner() {
    if (!bookingStatusEl) return;
    const auth = window.IEDCAuth;
    const isCloud = auth && auth.isCloudEnabled ? auth.isCloudEnabled() : false;
    const user = auth ? auth.getUser() : null;
    const bookings = auth ? auth.getBookings() : [];

    if (user) {
      const idStatus = user.idVerificationStatus || "Not Submitted";
      bookingStatusEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="font-medium text-foreground">Booking as ${escapeHtml(user.name)} (${escapeHtml(user.department)}) · <span class="font-mono text-xs text-lab">${escapeHtml(idStatus)}</span></p>
            <p class="mt-0.5 text-muted-foreground">${bookings.length} active reservation${bookings.length === 1 ? "" : "s"} ${isCloud ? "synced in Cloud Firestore" : "in your workbench"}.</p>
          </div>
          <a href="profile.html?tab=bookings" class="inline-flex h-7 items-center gap-1 rounded-sm border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">
            <span>Manage All</span>
            ${ICONS.externalLink("size-3")}
          </a>
        </div>
      `;
    } else {
      bookingStatusEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-muted-foreground">${isCloud ? "Sign in to sync bench reservations to Cloud Firestore." : "Sign in or submit right away in local demo mode."}</p>
          <a href="login.html" class="inline-flex h-7 items-center rounded-sm border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">Sign In</a>
        </div>
      `;
    }
  }

  function syncSlotMatrix() {
    const grid = document.getElementById("booking-slot-availability");
    const summaryEl = document.getElementById("slot-matrix-summary");
    if (!grid) return;

    const toolEl = document.getElementById("lab-booking-form-mount-tool");
    const dateEl = document.getElementById("lab-booking-form-mount-date");
    const slotEl = document.getElementById("lab-booking-form-mount-slot");

    const curTool = (toolEl && toolEl.value) || "";
    const curDate = (dateEl && dateEl.value) || "2026-04-20";
    const curSlot = (slotEl && slotEl.value) || TIME_SLOTS[0];
    const existing = window.IEDCAuth ? window.IEDCAuth.getBookings() : [];

    let freeCount = 0;
    grid.innerHTML = TIME_SLOTS.map((slot) => {
      const taken = existing.some(
        (b) => b.date === curDate && b.slot === slot && (!curTool || b.toolName === curTool)
      );
      if (!taken) freeCount += 1;
      const selected = slot === curSlot;
      return `
        <button
          type="button"
          data-pick-slot="${escapeHtml(slot)}"
          class="flex cursor-pointer flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
            selected
              ? "border-lab bg-lab-soft/45 text-foreground"
              : "border-border bg-background/70 text-foreground hover:border-input"
          }"
        >
          <span class="font-mono text-xs font-semibold tabular-nums">${escapeHtml(slot)}</span>
          <span class="mt-0.5 inline-flex items-center gap-1 font-mono text-[0.625rem] ${taken ? "text-copper" : "text-lab"}">
            <span class="size-1.5 rounded-full ${taken ? "bg-copper" : "bg-lab"}"></span>
            <span>${taken ? "Occupied (Waitlist)" : "Available"}</span>
          </span>
        </button>
      `;
    }).join("");

    if (summaryEl) {
      summaryEl.textContent = `${freeCount} / ${TIME_SLOTS.length} open on ${curDate}`;
    }

    grid.querySelectorAll("[data-pick-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-pick-slot");
        if (slotEl && chosen) {
          slotEl.value = chosen;
          slotEl.dispatchEvent(new Event("change", { bubbles: true }));
        }
        syncSlotMatrix();
      });
    });
  }

  function bindBookingSlotSync() {
    ["lab-booking-form-mount-tool", "lab-booking-form-mount-date", "lab-booking-form-mount-slot", "lab-booking-form-mount-group"].forEach(
      (id) => {
        const el = document.getElementById(id);
        if (el && el.dataset.slotSynced !== "1") {
          el.dataset.slotSynced = "1";
          el.addEventListener("change", () => {
            if (id === "lab-booking-form-mount-group") {
              setTimeout(() => {
                bindBookingSlotSync();
                syncSlotMatrix();
              }, 0);
            } else {
              syncSlotMatrix();
            }
          });
        }
      }
    );
  }

  let reschedulingBookingId = null;

  function renderActiveBookings() {
    const root = document.getElementById("lab-active-bookings");
    if (!root || !window.IEDCAuth) return;
    const list = window.IEDCAuth.getBookings();
    if (list.length === 0) {
      root.innerHTML = "";
      return;
    }
    root.innerHTML = `
      <div class="rounded-xl border border-border bg-card p-5 shadow-2xs">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <h3 class="font-heading text-sm font-semibold text-foreground">Active Lab Reservations (${list.length})</h3>
          <a href="profile.html?tab=bookings" class="font-mono text-xs text-lab hover:underline">Full History &rarr;</a>
        </div>
        <div class="mt-3 divide-y divide-border">
          ${list
            .slice(0, 4)
            .map((bk) => {
              const isEditing = reschedulingBookingId === bk.id;
              return `
              <div class="flex flex-col gap-2 py-3 first:pt-1 last:pb-0">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-heading text-sm font-semibold text-foreground">${escapeHtml(bk.toolName)}</span>
                      ${statusPillHtml(bk.status || "Confirmed")}
                    </div>
                    <p class="mt-0.5 font-mono text-xs text-muted-foreground">${escapeHtml(bk.date)} · ${escapeHtml(bk.slot)} · ${escapeHtml(bk.projectNote || bk.equipmentGroup)}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <button type="button" data-resched-btn="${escapeHtml(bk.id)}" class="cursor-pointer rounded-sm border border-border bg-background px-2.5 py-1 text-xs font-medium hover:border-lab hover:text-lab">Reschedule</button>
                    <button type="button" data-cancel-bk="${escapeHtml(bk.id)}" class="cursor-pointer rounded-sm border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground hover:border-destructive/50 hover:text-destructive">Cancel</button>
                  </div>
                </div>
                ${
                  isEditing
                    ? `
                  <form data-resched-form="${escapeHtml(bk.id)}" class="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-border bg-background p-2.5">
                    <input type="date" name="date" value="${escapeHtml(bk.date)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-xs" />
                    <select name="slot" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-xs">
                      ${TIME_SLOTS.map((s) => `<option value="${escapeHtml(s)}" ${s === bk.slot ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
                    </select>
                    <button type="submit" class="inline-flex h-8 cursor-pointer items-center rounded-sm bg-lab px-3 text-xs font-medium text-white">Save</button>
                    <button type="button" data-resched-cancel class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 text-xs">Close</button>
                  </form>
                `
                    : ""
                }
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;

    root.querySelectorAll("[data-cancel-bk]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await window.IEDCAuth.cancelBenchBooking(
          btn.getAttribute("data-cancel-bk") || ""
        );
        syncHeroMetrics();
        renderBookingAuthBanner();
        renderActiveBookings();
        syncSlotMatrix();
      });
    });

    root.querySelectorAll("[data-resched-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-resched-btn");
        reschedulingBookingId = reschedulingBookingId === id ? null : id;
        renderActiveBookings();
      });
    });

    root.querySelectorAll("[data-resched-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        reschedulingBookingId = null;
        renderActiveBookings();
      });
    });

    root.querySelectorAll("[data-resched-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = form.getAttribute("data-resched-form") || "";
        const fd = new FormData(form);
        await window.IEDCAuth.rescheduleBenchBooking(
          id,
          fd.get("date"),
          fd.get("slot")
        );
        reschedulingBookingId = null;
        renderActiveBookings();
        syncSlotMatrix();
      });
    });
  }

  // 5. Safety & Certification Centre
  function renderSafetySection() {
    const protocolsEl = document.getElementById("safety-protocols-grid");
    const matrixEl = document.getElementById("safety-matrix-mount");
    const noteEl = document.getElementById("safety-member-note");
    const protocols = siteConfig.safetyProtocols || [];
    const matrix = siteConfig.safetyMatrix || [];
    const user = window.IEDCAuth ? window.IEDCAuth.getUser() : null;
    const isVerified = user && user.idVerificationStatus === "Verified";

    if (noteEl && user) {
      noteEl.textContent = `${user.name} · ${user.clearanceLevel || "Member"} (${user.idVerificationStatus || "Not Submitted"})`;
    }

    if (protocolsEl) {
      protocolsEl.innerHTML = protocols
        .map(
          (p, i) => `
          <div class="rounded-xl border border-border bg-background/75 p-4">
            <span class="font-mono text-[0.6875rem] font-semibold text-lab">0${i + 1}</span>
            <h3 class="mt-1 font-heading text-sm font-semibold text-foreground">${escapeHtml(p.title)}</h3>
            <p class="mt-1 text-xs leading-relaxed text-muted-foreground">${escapeHtml(p.detail)}</p>
          </div>
        `
        )
        .join("");
    }

    if (matrixEl) {
      matrixEl.innerHTML = matrix
        .map((row) => {
          const displayStatus =
            isVerified && row.status === "Training Required"
              ? "Authorized"
              : row.status;
          return `
            <div class="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
              <div>
                <p class="text-sm font-medium text-foreground">${escapeHtml(row.equipment)}</p>
                <p class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(row.requirement)}</p>
              </div>
              ${statusPillHtml(displayStatus)}
            </div>
          `;
        })
        .join("");
    }
  }

  // 6. 6-Step Multi-Step Submission Portal
  const emailLink = document.getElementById("coordinator-email");
  if (emailLink) {
    emailLink.textContent = siteConfig.coordinatorEmail;
    emailLink.href = `mailto:${siteConfig.coordinatorEmail}`;
  }

  const copyCoordBtn = document.getElementById("copy-coordinator-email");
  if (copyCoordBtn) {
    copyCoordBtn.innerHTML = `${ICONS.copy("size-3")}<span>Copy Email</span>`;
    copyCoordBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(siteConfig.coordinatorEmail);
        copyCoordBtn.innerHTML = `${ICONS.check("size-3 text-lab")}<span>Copied</span>`;
        setTimeout(() => {
          copyCoordBtn.innerHTML = `${ICONS.copy("size-3")}<span>Copy Email</span>`;
        }, 1400);
      } catch {
        // Ignore
      }
    });
  }

  const WIZARD_STEPS = [
    { step: "01", title: "Project Overview", desc: "Title, domain, stage, tagline & problem statement" },
    { step: "02", title: "Team Information", desc: "Lead builder, department, semester & faculty mentor" },
    { step: "03", title: "Technical Stack", desc: "Platform MCU, sensors, firmware stack & key metrics" },
    { step: "04", title: "Documentation", desc: "GitHub repository, schematic/PCB & CAD file links" },
    { step: "05", title: "Build Evidence", desc: "Bench architecture notes, validation lessons & photo" },
    { step: "06", title: "Review & Publish", desc: "Verify dossier details & generate archive ID" },
  ];

  const user = window.IEDCAuth ? window.IEDCAuth.getUser() : null;
  const wizardDraft = {
    title: "",
    domain: HARDWARE_DOMAINS[0] || "Robotics",
    status: "Prototype",
    year: 2026,
    tagline: "",
    problemStatement: "",
    teamLeader: (user && user.name) || "",
    department: (user && user.department) || "ECE",
    semester: "S6 · IEDC",
    mentor: "Dr. Suresh Babu",
    primaryPlatform: "",
    sensors: "",
    softwareStack: "",
    keySpecLabel: "Control Loop",
    keySpecValue: "",
    githubUrl: "",
    schematicUrl: "",
    cadUrl: "",
    demoVideoUrl: "",
    architectureSummary: "",
    lessonsLearned: "",
    coverImage: "images/projects/autonomous-warehouse-rover.jpg",
    agreedOriginal: false,
  };

  let currentStep = 0;
  let publishedResult = null;
  let activeToolkitTab = "live";
  let wizardMounted = false;

  const VALIDATE_CMD = "npm run validate && npm run check:js";
  const PROJECT_TEMPLATE = `{
  slug: "your-build-slug",
  title: "Build Name — Short Hardware Subtitle",
  tagline: "One-line summary of the prototype and key platform.",
  domain: "Embedded",
  year: 2026,
  semester: "S6 ECE",
  status: "Prototype",
  primaryPlatform: "STM32F4 + Custom 2-Layer PCB",
  coverImage: "images/projects/your-build-slug.jpg",
  galleryImages: [{ src: "images/projects/your-build-slug.jpg", caption: "Bench prototype." }],
  problemStatement: "…",
  architectureSummary: "…",
  lessonsLearned: "…",
  keySpecs: [{ label: "Supply Rail", value: "5V / 2A" }],
  bom: [{ partName: "STM32F411", partNumber: "STM32F411CEU6", category: "Compute", quantity: 1 }],
  team: [{ name: "Your Name", role: "Hardware & Firmware", department: "ECE", batchYear: 2026 }],
  links: { github: "https://github.com/iedc-college/your-build-slug" }
}`;

  function renderSubmissionStepsRail() {
    const stepsRoot = document.getElementById("submission-steps");
    if (!stepsRoot) return;
    stepsRoot.innerHTML = WIZARD_STEPS.map((st, idx) => {
      const isActive = idx === currentStep;
      const isDone = idx < currentStep || Boolean(publishedResult);
      return `
        <button
          type="button"
          data-jump-step="${idx}"
          class="flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
            isActive
              ? "border-lab bg-card shadow-2xs"
              : "border-border/80 bg-card/60 hover:border-input hover:bg-card"
          }"
        >
          <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-sm font-mono text-[0.6875rem] font-semibold tabular-nums ${
            isActive
              ? "bg-lab text-white"
              : isDone
                ? "bg-lab-soft text-lab"
                : "bg-background text-muted-foreground"
          }">${st.step}</span>
          <div class="min-w-0 flex-1">
            <span class="block font-heading text-xs font-semibold text-foreground">${escapeHtml(st.title)}</span>
            <span class="block truncate text-[0.6875rem] text-muted-foreground">${escapeHtml(st.desc)}</span>
          </div>
          ${isDone && !isActive ? ICONS.check("size-3.5 shrink-0 text-lab") : ""}
        </button>
      `;
    }).join("");

    stepsRoot.querySelectorAll("[data-jump-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.getAttribute("data-jump-step"));
        if (target <= currentStep || publishedResult) {
          currentStep = target;
          renderToolkitTabs();
        }
      });
    });
  }

  function renderWizardBodyHtml() {
    if (publishedResult) {
      return `
        <div role="status" aria-live="polite" class="space-y-4">
          <div class="flex flex-col gap-2 rounded-xl border border-lab/35 bg-lab-soft/45 p-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="inline-flex items-center gap-2 font-mono text-xs font-semibold text-lab">
                ${ICONS.checkCircle("size-4")}
                <span>TRACKING ID · ${escapeHtml(publishedResult.trackingId || "IEDC-2026-PRJ")}</span>
              </div>
              ${statusPillHtml(publishedResult.trackingStatus || "Published")}
            </div>
            <h3 class="font-heading text-lg font-bold text-foreground">Published “${escapeHtml(publishedResult.title)}”</h3>
            <p class="text-xs leading-relaxed text-muted-foreground">
              Your dossier is live inside ${escapeHtml(publishedResult.domain)} (${escapeHtml(publishedResult.year)}) and searchable via Quick Find.
            </p>
            <div class="flex flex-wrap gap-2 pt-2">
              <a href="project.html?slug=${encodeURIComponent(publishedResult.slug)}" class="inline-flex h-9 items-center gap-1.5 rounded-md bg-lab px-3.5 text-xs font-medium text-white hover:bg-lab/90">
                <span>Inspect Dossier</span>
                ${ICONS.arrowUpRight("size-3.5")}
              </a>
              <a href="index.html#works" class="inline-flex h-9 items-center rounded-md border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted">Browse Archive</a>
              <button type="button" id="wizard-new-btn" class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-background px-3.5 text-xs font-medium hover:bg-muted">Submit Another Build</button>
            </div>
          </div>
        </div>
      `;
    }

    const inputCls =
      "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
    const textCls =
      "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

    let fieldsHtml = "";
    if (currentStep === 0) {
      fieldsHtml = `
        <div class="space-y-1.5">
          <label for="wiz-title" class="block text-xs font-medium">Project Title <span class="text-copper">*</span></label>
          <input id="wiz-title" name="title" required value="${escapeHtml(wizardDraft.title)}" placeholder="e.g. Vayu-2 Telemetry Gimbal" class="${inputCls}" />
        </div>
        <div class="grid gap-3.5 sm:grid-cols-3">
          <div class="space-y-1.5">
            <label for="wiz-domain" class="block text-xs font-medium">Category / Domain</label>
            <select id="wiz-domain" name="domain" class="${inputCls}">
              ${HARDWARE_DOMAINS.map((d) => `<option value="${escapeHtml(d)}" ${d === wizardDraft.domain ? "selected" : ""}>${escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
          <div class="space-y-1.5">
            <label for="wiz-status" class="block text-xs font-medium">Development Stage</label>
            <select id="wiz-status" name="status" class="${inputCls}">
              ${["Prototype", "Deployed", "Award Winner"].map((s) => `<option value="${s}" ${s === wizardDraft.status ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="space-y-1.5">
            <label for="wiz-year" class="block text-xs font-medium">Cohort Year</label>
            <select id="wiz-year" name="year" class="${inputCls} font-mono">
              ${[2026, 2025, 2024].map((y) => `<option value="${y}" ${y === Number(wizardDraft.year) ? "selected" : ""}>${y}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="space-y-1.5">
          <label for="wiz-tagline" class="block text-xs font-medium">One-Line Summary <span class="text-copper">*</span></label>
          <input id="wiz-tagline" name="tagline" required value="${escapeHtml(wizardDraft.tagline)}" placeholder="Closed-loop 2-axis tracker with CAN-FD telemetry at 400 Hz" class="${inputCls}" />
        </div>
        <div class="space-y-1.5">
          <label for="wiz-problem" class="block text-xs font-medium">Problem Statement &amp; Solution Goal <span class="text-copper">*</span></label>
          <textarea id="wiz-problem" name="problemStatement" rows="3" required placeholder="Describe the campus or physical engineering problem solved..." class="${textCls}">${escapeHtml(wizardDraft.problemStatement)}</textarea>
        </div>
      `;
    } else if (currentStep === 1) {
      fieldsHtml = `
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-leader" class="block text-xs font-medium">Team Leader <span class="text-copper">*</span></label>
            <input id="wiz-leader" name="teamLeader" required value="${escapeHtml(wizardDraft.teamLeader)}" placeholder="Full Name" class="${inputCls}" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-dept" class="block text-xs font-medium">Department</label>
            <input id="wiz-dept" name="department" value="${escapeHtml(wizardDraft.department)}" placeholder="e.g. ECE / ME / EEE" class="${inputCls}" />
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-sem" class="block text-xs font-medium">Semester / Batch</label>
            <input id="wiz-sem" name="semester" value="${escapeHtml(wizardDraft.semester)}" placeholder="e.g. S6 ECE" class="${inputCls} font-mono" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-mentor" class="block text-xs font-medium">Faculty Mentor</label>
            <input id="wiz-mentor" name="mentor" value="${escapeHtml(wizardDraft.mentor)}" placeholder="e.g. Dr. Suresh Babu" class="${inputCls}" />
          </div>
        </div>
      `;
    } else if (currentStep === 2) {
      fieldsHtml = `
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-platform" class="block text-xs font-medium">Microcontroller / Platform <span class="text-copper">*</span></label>
            <input id="wiz-platform" name="primaryPlatform" required value="${escapeHtml(wizardDraft.primaryPlatform)}" placeholder="e.g. STM32G431 + 4-Layer PCB" class="${inputCls}" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-sensors" class="block text-xs font-medium">Sensors &amp; Actuators</label>
            <input id="wiz-sensors" name="sensors" value="${escapeHtml(wizardDraft.sensors)}" placeholder="e.g. RPLIDAR A2M12, INA219, TMC2209" class="${inputCls}" />
          </div>
        </div>
        <div class="space-y-1.5">
          <label for="wiz-sw" class="block text-xs font-medium">Firmware / Software Tools</label>
          <input id="wiz-sw" name="softwareStack" value="${escapeHtml(wizardDraft.softwareStack)}" placeholder="e.g. FreeRTOS, KiCad 8, Fusion 360, ROS 2" class="${inputCls}" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-mlabel" class="block text-xs font-medium">Measured Metric Label</label>
            <input id="wiz-mlabel" name="keySpecLabel" value="${escapeHtml(wizardDraft.keySpecLabel)}" class="${inputCls}" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-mval" class="block text-xs font-medium">Measured Benchmark Value <span class="text-copper">*</span></label>
            <input id="wiz-mval" name="keySpecValue" required value="${escapeHtml(wizardDraft.keySpecValue)}" placeholder="e.g. 96.4% efficiency at 120W" class="${inputCls} font-mono" />
          </div>
        </div>
      `;
    } else if (currentStep === 3) {
      fieldsHtml = `
        <div class="space-y-1.5">
          <label for="wiz-gh" class="block text-xs font-medium">GitHub / Git Repository URL</label>
          <input id="wiz-gh" name="githubUrl" type="url" value="${escapeHtml(wizardDraft.githubUrl)}" placeholder="https://github.com/iedc-college/..." class="${inputCls} font-mono" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-sch" class="block text-xs font-medium">KiCad / Schematic Link</label>
            <input id="wiz-sch" name="schematicUrl" type="url" value="${escapeHtml(wizardDraft.schematicUrl)}" placeholder="https://..." class="${inputCls} font-mono" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-cad" class="block text-xs font-medium">CAD / STEP / STL Link</label>
            <input id="wiz-cad" name="cadUrl" type="url" value="${escapeHtml(wizardDraft.cadUrl)}" placeholder="https://..." class="${inputCls} font-mono" />
          </div>
        </div>
      `;
    } else if (currentStep === 4) {
      const coverPresets = [
        { label: "Rover Bench", src: "images/projects/autonomous-warehouse-rover.jpg" },
        { label: "PCB CNC Mill", src: "images/projects/stm32-cnc-pcb-mill.jpg" },
        { label: "Solar Inverter", src: "images/projects/mppt-solar-micro-inverter.jpg" },
        { label: "FPGA Bench", src: "images/projects/artix7-fpga-dsp-analyzer.jpg" },
      ];
      fieldsHtml = `
        <div class="space-y-1.5">
          <label for="wiz-arch" class="block text-xs font-medium">Hardware Architecture &amp; Test Results <span class="text-copper">*</span></label>
          <textarea id="wiz-arch" name="architectureSummary" rows="3" required placeholder="Summarize PCB layers, power tree, firmware timing, and bench test measurements..." class="${textCls}">${escapeHtml(wizardDraft.architectureSummary)}</textarea>
        </div>
        <div class="space-y-1.5">
          <label for="wiz-lessons" class="block text-xs font-medium">Key Lessons Learned</label>
          <input id="wiz-lessons" name="lessonsLearned" value="${escapeHtml(wizardDraft.lessonsLearned)}" placeholder="What changed between Rev-A and verified bench sign-off?" class="${inputCls}" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="wiz-video" class="block text-xs font-medium">Demo Video URL (Optional)</label>
            <input id="wiz-video" name="demoVideoUrl" type="url" value="${escapeHtml(wizardDraft.demoVideoUrl)}" placeholder="https://..." class="${inputCls} font-mono" />
          </div>
          <div class="space-y-1.5">
            <label for="wiz-cover" class="block text-xs font-medium">Bench Photo Thumbnail</label>
            <select id="wiz-cover" name="coverImage" class="${inputCls}">
              ${coverPresets.map((p) => `<option value="${p.src}" ${p.src === wizardDraft.coverImage ? "selected" : ""}>${p.label}</option>`).join("")}
            </select>
          </div>
        </div>
      `;
    } else {
      fieldsHtml = `
        <div class="rounded-lg border border-border bg-background p-4 text-xs space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <span class="font-heading text-sm font-bold text-foreground">${escapeHtml(wizardDraft.title || "Untitled Prototype")}</span>
            ${statusPillHtml(wizardDraft.status)}
          </div>
          <p class="text-muted-foreground">${escapeHtml(wizardDraft.tagline)}</p>
          <dl class="grid grid-cols-2 gap-2 pt-1 font-mono text-[0.6875rem]">
            <div><dt class="text-muted-foreground">Domain</dt><dd class="text-foreground">${escapeHtml(wizardDraft.domain)}</dd></div>
            <div><dt class="text-muted-foreground">Platform</dt><dd class="text-foreground">${escapeHtml(wizardDraft.primaryPlatform)}</dd></div>
            <div><dt class="text-muted-foreground">Lead &amp; Mentor</dt><dd class="text-foreground">${escapeHtml(wizardDraft.teamLeader || "Builder")} · ${escapeHtml(wizardDraft.mentor)}</dd></div>
            <div><dt class="text-muted-foreground">${escapeHtml(wizardDraft.keySpecLabel)}</dt><dd class="text-lab">${escapeHtml(wizardDraft.keySpecValue)}</dd></div>
          </dl>
        </div>
        <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background p-3 text-xs">
          <input id="wiz-agree" type="checkbox" ${wizardDraft.agreedOriginal ? "checked" : ""} class="mt-0.5 size-4 accent-lab" />
          <span class="text-muted-foreground">I confirm this prototype was built and bench-tested at IEDC Hardware Lab and all schematic/firmware credits are accurate.</span>
        </label>
      `;
    }

    const progressPct = Math.round(((currentStep + 1) / WIZARD_STEPS.length) * 100);
    return `
      <form id="lab-wizard-form" novalidate class="space-y-4">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-mono font-semibold text-lab">Step ${WIZARD_STEPS[currentStep].step} / 06 — ${escapeHtml(WIZARD_STEPS[currentStep].title)}</span>
          <span class="font-mono text-muted-foreground">${progressPct}%</span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
          <div class="h-full bg-lab transition-[width] duration-300" style="width:${progressPct}%"></div>
        </div>
        <div id="wizard-err-banner" class="hidden items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive"></div>
        <div class="space-y-4 pt-1">${fieldsHtml}</div>
        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            id="wizard-prev-btn"
            ${currentStep === 0 ? "disabled" : ""}
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
          >
            ${ICONS.arrowLeft("size-3.5")}
            <span>Previous</span>
          </button>
          ${
            currentStep < WIZARD_STEPS.length - 1
              ? `
            <button type="submit" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-lab">
              <span>Continue to ${WIZARD_STEPS[currentStep + 1].step}</span>
              ${ICONS.arrowRight("size-3.5")}
            </button>
          `
              : `
            <button type="submit" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-lab px-4 text-xs font-medium text-white hover:bg-lab/90">
              ${ICONS.plusCircle("size-3.5")}
              <span>Publish Prototype Dossier</span>
            </button>
          `
          }
        </div>
      </form>
    `;
  }

  function persistCurrentWizardFields(form) {
    if (!form) return;
    const fd = new FormData(form);
    for (const [k, v] of fd.entries()) {
      wizardDraft[k] = typeof v === "string" ? v : v;
    }
    const agreeEl = document.getElementById("wiz-agree");
    if (agreeEl) wizardDraft.agreedOriginal = agreeEl.checked;
  }

  function validateCurrentWizardStep() {
    if (currentStep === 0) {
      if (!wizardDraft.title.trim()) return "Enter a project title.";
      if (!wizardDraft.tagline.trim()) return "Enter a one-line summary.";
      if (!wizardDraft.problemStatement.trim()) return "Enter the problem statement.";
    } else if (currentStep === 1) {
      if (!wizardDraft.teamLeader.trim()) return "Enter the team leader name.";
    } else if (currentStep === 2) {
      if (!wizardDraft.primaryPlatform.trim()) return "Enter your primary MCU or board platform.";
      if (!wizardDraft.keySpecValue.trim()) return "Enter a measured benchmark metric value.";
    } else if (currentStep === 4) {
      if (!wizardDraft.architectureSummary.trim()) return "Summarize the architecture and test outcome.";
    } else if (currentStep === 5) {
      if (!wizardDraft.agreedOriginal) return "Please confirm the originality & bench-test declaration.";
    }
    return "";
  }

  function renderToolkitTabs() {
    renderSubmissionStepsRail();
    const toolkitRoot = document.getElementById("submission-toolkit");
    if (!toolkitRoot) return;

    const tabDefs = [
      { id: "live", label: "6-Step Portal" },
      { id: "validate", label: "Verify CLI" },
      { id: "template", label: "data.js Template" },
    ];

    toolkitRoot.innerHTML = `
      <div class="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/85 px-4 py-3 sm:px-5">
          <div class="inline-flex items-center gap-2 font-mono text-xs font-medium text-foreground">
            ${ICONS.terminal("size-3.5 text-lab")}
            <span>Dossier Submission Console</span>
          </div>
          <div role="tablist" aria-label="Submission toolkit options" class="flex flex-wrap gap-1.5">
            ${tabDefs
              .map((t) => {
                const sel = t.id === activeToolkitTab;
                return `
                  <button
                    type="button"
                    role="tab"
                    aria-selected="${sel ? "true" : "false"}"
                    data-tk-tab="${t.id}"
                    class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border px-3 font-mono text-xs transition-colors ${
                      sel
                        ? "border-lab bg-lab text-white"
                        : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
                    }"
                  >${t.id === "live" ? ICONS.plusCircle("size-3.5") : ""}<span>${t.label}</span></button>
                `;
              })
              .join("")}
          </div>
        </div>

        <div id="tk-panel-live" class="${activeToolkitTab === "live" ? "p-5 sm:p-6" : "hidden"}">
          ${renderWizardBodyHtml()}
        </div>

        <div id="tk-panel-validate" class="${activeToolkitTab === "validate" ? "p-5 sm:p-6" : "hidden"}">
          <div class="space-y-3">
            <p class="text-xs leading-relaxed text-muted-foreground">Run this validation check before committing direct changes to <code class="rounded bg-muted px-1 py-0.5 font-mono text-foreground">js/data.js</code>:</p>
            <div class="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-3">
              <code class="overflow-x-auto font-mono text-xs text-foreground">${escapeHtml(VALIDATE_CMD)}</code>
              <button type="button" id="copy-cli-cmd" class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted">
                ${ICONS.copy("size-3")}
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>

        <div id="tk-panel-template" class="${activeToolkitTab === "template" ? "p-5 sm:p-6" : "hidden"}">
          <div class="flex flex-col gap-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[0.6875rem] text-muted-foreground">js/data.js → HARDWARE_PROJECTS</span>
              <button type="button" id="copy-template-btn" class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted">
                ${ICONS.copy("size-3")}
                <span>Copy Template</span>
              </button>
            </div>
            <pre class="max-h-72 overflow-auto overscroll-contain rounded-lg border border-border bg-background p-3.5 font-mono text-[0.6875rem] leading-relaxed text-foreground"><code>${escapeHtml(PROJECT_TEMPLATE)}</code></pre>
          </div>
        </div>
      </div>
    `;

    const wizardForm = document.getElementById("lab-wizard-form");
    const prevBtn = document.getElementById("wizard-prev-btn");
    const errEl = document.getElementById("wizard-err-banner");
    const newBtn = document.getElementById("wizard-new-btn");

    if (newBtn) {
      newBtn.addEventListener("click", () => {
        publishedResult = null;
        currentStep = 0;
        wizardDraft.title = "";
        wizardDraft.tagline = "";
        wizardDraft.problemStatement = "";
        wizardDraft.agreedOriginal = false;
        renderToolkitTabs();
      });
    }

    if (prevBtn && wizardForm) {
      prevBtn.addEventListener("click", () => {
        persistCurrentWizardFields(wizardForm);
        if (currentStep > 0) {
          currentStep -= 1;
          renderToolkitTabs();
        }
      });
    }

    if (wizardForm) {
      wizardForm.addEventListener("submit", (e) => {
        e.preventDefault();
        persistCurrentWizardFields(wizardForm);
        const err = validateCurrentWizardStep();
        if (err) {
          if (errEl) {
            errEl.innerHTML = `${ICONS.alertCircle("size-3.5 shrink-0")}<span>${escapeHtml(err)}</span>`;
            errEl.classList.remove("hidden");
            errEl.classList.add("flex");
          }
          return;
        }
        if (currentStep < WIZARD_STEPS.length - 1) {
          currentStep += 1;
          renderToolkitTabs();
          return;
        }
        if (window.IEDCAuth) {
          publishedResult = window.IEDCAuth.addSubmittedBuild(wizardDraft);
          renderToolkitTabs();
        }
      });
    }

    toolkitRoot.querySelectorAll("[data-tk-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (wizardForm) persistCurrentWizardFields(wizardForm);
        const nextTab = btn.getAttribute("data-tk-tab") || "live";
        if (nextTab !== activeToolkitTab) {
          activeToolkitTab = nextTab;
          renderToolkitTabs();
        }
      });
    });

    const cliBtn = document.getElementById("copy-cli-cmd");
    if (cliBtn) {
      cliBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(VALIDATE_CMD);
          cliBtn.innerHTML = `${ICONS.check("size-3 text-lab")}<span>Copied</span>`;
          setTimeout(() => {
            cliBtn.innerHTML = `${ICONS.copy("size-3")}<span>Copy</span>`;
          }, 1400);
        } catch {
          // Ignore
        }
      });
    }

    const tplBtn = document.getElementById("copy-template-btn");
    if (tplBtn) {
      tplBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(PROJECT_TEMPLATE);
          tplBtn.innerHTML = `${ICONS.check("size-3 text-lab")}<span>Copied</span>`;
          setTimeout(() => {
            tplBtn.innerHTML = `${ICONS.copy("size-3")}<span>Copy Template</span>`;
          }, 1400);
        } catch {
          // Ignore
        }
      });
    }

    if (wizardMounted && window.IEDCMotion) {
      const visiblePanel = toolkitRoot.querySelector(`#tk-panel-${activeToolkitTab}`);
      if (visiblePanel) {
        window.IEDCMotion.animateSwap(visiblePanel, { y: 6, duration: 0.25 });
      }
      window.IEDCMotion.bindTactile(toolkitRoot);
      window.IEDCMotion.refreshScroll();
    }
    wizardMounted = true;
  }

  // Initial Mount Sequence
  syncHeroMetrics();
  renderBayConsole();
  renderEquipmentDirectory();
  renderInventorySection();
  renderComponentRequests();
  renderSafetySection();
  renderBookingAuthBanner();
  initBenchBookingForm("lab-booking-form-mount", {
    initialGroup: requestedTool,
    onSuccess() {
      renderBookingAuthBanner();
      syncHeroMetrics();
      renderActiveBookings();
      syncSlotMatrix();
    },
  });
  bindBookingSlotSync();
  syncSlotMatrix();
  renderActiveBookings();
  renderToolkitTabs();

  if (window.IEDCAuth) {
    window.IEDCAuth.subscribe(() => {
      renderHeader("lab");
      syncHeroMetrics();
      renderBookingAuthBanner();
      renderActiveBookings();
      syncSlotMatrix();
      renderComponentRequests();
      renderSafetySection();
    });
  }
})();
