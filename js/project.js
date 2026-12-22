(function () {
  const {
    HARDWARE_PROJECTS,
    siteConfig,
    getProjectBySlug,
    getFeaturedProject,
    getRelatedProjects,
    getAdjacentProjects,
    escapeHtml,
    safeHref,
    safeImageUrl,
    ICONS,
    statusBadgeHtml,
    saveButtonHtml,
    bindSaveButtons,
    renderProjectCardHtml,
    renderHeader,
    renderFooter,
  } = window.IEDC;

  renderHeader("works");
  renderFooter();

  if (window.IEDCAuth) {
    window.IEDCAuth.subscribe(() => {
      renderHeader("works");
      if (missingSlug && !getProjectBySlug(missingSlug, HARDWARE_PROJECTS)) {
        const foundLater = getProjectBySlug(
          missingSlug,
          window.IEDCAuth.getAllProjects()
        );
        if (foundLater) {
          window.location.reload();
        }
      }
      const buildersList = document.getElementById("project-builders-list");
      const activeProj =
        requestedSlug
          ? getProjectBySlug(requestedSlug, window.IEDCAuth.getAllProjects())
          : null;
      if (buildersList && activeProj && Array.isArray(activeProj.team)) {
        buildersList.innerHTML = renderProjectBuildersItems(activeProj.team);
      }
    });
  }

  function renderProjectBuildersItems(team) {
    const renderAvatars = window.IEDC && window.IEDC.renderTeamAvatarsHtml;
    const resolveMember = window.IEDC && window.IEDC.resolveTeamMemberProfile;
    return (Array.isArray(team) ? team : [])
      .map((member) => {
        const resolved = resolveMember ? resolveMember(member) : member;
        const ghUrl =
          resolved.githubUrl &&
          safeHref(resolved.githubUrl, { httpOnly: true, fallback: "" });
        const avatarHtml = renderAvatars
          ? renderAvatars([member], { sizeClass: "size-9", max: 1 })
          : "";
        return `
        <li class="flex items-center justify-between gap-3 border-b border-border pb-2.5 last:border-b-0 last:pb-0">
          <div class="flex min-w-0 items-center gap-3">
            ${avatarHtml}
            <div class="flex min-w-0 flex-col gap-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="truncate text-sm font-medium text-foreground">${escapeHtml(member.name)}</span>
                ${
                  member.uid
                    ? `<span class="rounded-xs border border-lab/30 bg-lab-soft/45 px-1.5 py-0.5 font-mono text-[10px] font-medium text-lab">Tagged</span>`
                    : ""
                }
              </div>
              <span class="truncate text-xs text-muted-foreground">${escapeHtml(member.role)}</span>
              <span class="font-mono text-[0.6875rem] tabular-nums text-muted-foreground">${escapeHtml(member.department)} · Batch ${escapeHtml(member.batchYear)}</span>
            </div>
          </div>
          ${
            ghUrl
              ? `<a href="${escapeHtml(ghUrl)}" target="_blank" rel="noopener noreferrer" class="shrink-0 text-xs font-medium text-lab hover:underline">GitHub</a>`
              : ""
          }
        </li>
      `;
      })
      .join("");
  }

  const allProjects = window.IEDCAuth
    ? window.IEDCAuth.getAllProjects()
    : HARDWARE_PROJECTS;
  const params = new URLSearchParams(window.location.search);
  const requestedSlug = params.get("slug");
  const currentUser = window.IEDCAuth ? window.IEDCAuth.getUser() : null;
  const isDevAdmin = Boolean(
    window.IEDCAuth &&
      typeof window.IEDCAuth.isDeveloperAdmin === "function" &&
      window.IEDCAuth.isDeveloperAdmin(currentUser)
  );
  let matched = requestedSlug
    ? getProjectBySlug(requestedSlug, allProjects)
    : null;
  if (!matched && requestedSlug && window.IEDCAuth && currentUser) {
    const allIncludingPending = window.IEDCAuth.getAllProjects({
      includeHidden: true,
      includeUnapproved: true,
    });
    const candidate = getProjectBySlug(requestedSlug, allIncludingPending);
    if (
      candidate &&
      (isDevAdmin ||
        candidate.authorUid === (currentUser.uid || currentUser.id))
    ) {
      matched = candidate;
    }
  }
  const missingSlug = requestedSlug && !matched ? requestedSlug : "";
  const project = matched || getFeaturedProject(allProjects);
  const root = document.getElementById("project-detail-root");

  if (!root) return;
  if (!project) {
    root.innerHTML = `
      <div class="mx-auto max-w-lg py-16">
        <div class="rounded-xl border border-dashed border-border bg-card p-8 text-center shadow-xs">
          <div class="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-lab/30 bg-lab-soft text-lab">
            ${ICONS.circuitBoard("size-6")}
          </div>
          <h1 class="font-heading text-2xl font-bold text-foreground">No Hardware Dossier Available</h1>
          <p class="mt-2 text-sm text-muted-foreground">
            ${missingSlug ? `No published hardware build matches "${escapeHtml(missingSlug)}".` : "The hardware archive currently has no published student builds yet."}
          </p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            <a href="lab.html#submit" class="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-lab">Submit First Build</a>
            <a href="index.html#works" class="inline-flex h-10 items-center rounded-md border border-border bg-background px-5 text-sm font-medium hover:bg-muted">Back to Archive</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  document.title = `${project.title} | ${siteConfig.shortName}`;

  const images =
    project.galleryImages && project.galleryImages.length > 0
      ? project.galleryImages
      : [{ src: project.coverImage, caption: project.title }];

  const externalLinks = [
    project.links.github && {
      label: "Source & Firmware",
      href: safeHref(project.links.github, { httpOnly: true, fallback: "" }),
      primary: true,
      icon: ICONS.code2("size-3.5"),
    },
    project.links.schematic && {
      label: "Schematics / PCB",
      href: safeHref(project.links.schematic, { httpOnly: true, fallback: "" }),
      primary: false,
      icon: ICONS.circuitBoard("size-3.5"),
    },
    project.links.cad && {
      label: "CAD / STL",
      href: safeHref(project.links.cad, { httpOnly: true, fallback: "" }),
      primary: false,
      icon: ICONS.box("size-3.5"),
    },
    project.links.demoVideo && {
      label: "Demo Video",
      href: safeHref(project.links.demoVideo, { httpOnly: true, fallback: "" }),
      primary: false,
      icon: ICONS.video("size-3.5"),
    },
  ].filter((item) => item && item.href);

  const missingHtml = missingSlug
    ? `
      <div role="status" class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-copper/35 bg-copper-soft px-4 py-3 text-sm text-foreground">
        <span>Build “${escapeHtml(missingSlug)}” was not found — showing featured lab prototype instead.</span>
        <a href="index.html#works" class="text-xs font-semibold text-lab underline underline-offset-4">Browse all builds</a>
      </div>
    `
    : "";

  const categories = Array.from(new Set(project.bom.map((b) => b.category)));
  const categoryCounts = project.bom.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  const totalUnits = project.bom.reduce((sum, item) => sum + item.quantity, 0);

  const { prev, next } = getAdjacentProjects(project.slug, allProjects);
  const related = getRelatedProjects(project, 3, allProjects);

  root.innerHTML = `
    ${missingHtml}

    <div class="flex flex-col gap-4.5">
      <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2 text-[0.8125rem] text-muted-foreground">
        <a href="index.html#works" class="transition-colors hover:text-foreground hover:underline">All Builds</a>
        <span aria-hidden="true">/</span>
        <a href="index.html?domain=${encodeURIComponent(project.domain)}#works" class="transition-colors hover:text-foreground hover:underline">${escapeHtml(project.domain)}</a>
        <span aria-hidden="true">/</span>
        <span class="font-medium text-foreground">${escapeHtml(project.title)}</span>
      </nav>

      <div class="flex flex-col justify-between gap-5 border-b border-border pb-7 lg:flex-row lg:items-end">
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center rounded-xs border border-lab/30 bg-lab-soft px-2 py-0.5 text-xs font-medium text-lab">${escapeHtml(project.domain)}</span>
            ${statusBadgeHtml(project.status, false)}
            <span class="font-mono text-xs tabular-nums text-muted-foreground">${escapeHtml(project.year)} · ${escapeHtml(project.semester)}</span>
          </div>
          <h1 class="font-heading text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] font-bold">${escapeHtml(project.title)}</h1>
          <p class="max-w-3xl text-[1.0625rem] leading-relaxed text-muted-foreground">${escapeHtml(project.tagline)}</p>
        </div>

        <div class="flex flex-col items-start gap-2 lg:items-end">
          <div class="flex flex-wrap items-center gap-2">
            ${(() => {
              const cu = window.IEDCAuth ? window.IEDCAuth.getUser() : null;
              const isOwn = Boolean(cu && project.authorUid && (cu.uid === project.authorUid || cu.id === project.authorUid));
              const canResubmit = isOwn && project.trackingStatus !== "Approved" && project.trackingStatus !== "Published";
              return canResubmit
                ? `<button
                    type="button"
                    id="resubmit-dossier-btn"
                    class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-sm border border-copper/40 bg-copper-soft/55 px-2.5 py-1 font-mono text-xs font-medium text-copper shadow-2xs transition-colors hover:bg-copper hover:text-white disabled:opacity-60"
                  >
                    ${ICONS.rotateCcw("size-3.5")}
                    <span>Re-submit</span>
                  </button>
                  <a
                    href="lab.html?resubmit=${encodeURIComponent(project.slug)}#submit"
                    class="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs transition-colors hover:border-lab/40 hover:text-lab"
                  >
                    <span>Edit &amp; Re-submit</span>
                  </a>`
                : "";
            })()}
            ${saveButtonHtml(project.slug, project.title, true)}
            <button
              type="button"
              id="copy-dossier-link"
              class="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted"
            >
              ${ICONS.link2("size-3.5")}
              <span>Copy Link</span>
            </button>
          </div>
          <p id="resubmit-dossier-status" role="status" aria-live="polite" class="hidden font-mono text-[11px]"></p>
          ${
            externalLinks.length > 0
              ? `
            <div class="flex flex-wrap gap-2">
              ${externalLinks
                .map(
                  (item) => `
                <a
                  href="${escapeHtml(item.href)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                    item.primary
                      ? "bg-primary text-primary-foreground hover:bg-lab"
                      : "border border-border bg-card text-foreground shadow-2xs hover:bg-muted"
                  }"
                >
                  ${item.icon}
                  <span>${escapeHtml(item.label)}</span>
                </a>
              `
                )
                .join("")}
            </div>
          `
              : ""
          }
        </div>
      </div>
    </div>

    <div class="grid gap-8 lg:grid-cols-12">
      <div class="lg:col-span-8">
        <figure class="overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
          <div class="relative aspect-16/10 w-full overflow-hidden bg-muted">
            <img
              id="gallery-main-img"
              src="${escapeHtml(safeImageUrl(images[0].src))}"
              alt="${escapeHtml(images[0].caption || project.title)}"
              width="1280"
              height="720"
              fetchpriority="high"
              class="h-full w-full object-cover transition-opacity duration-150"
            />
            <button
              type="button"
              id="gallery-zoom-btn"
              aria-label="Inspect prototype photo fullscreen"
              class="absolute right-3 bottom-3 z-10 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-sm border border-white/25 bg-foreground/85 px-2.5 text-xs font-medium text-card backdrop-blur-xs transition-colors hover:bg-lab hover:text-white"
            >
              ${ICONS.maximize2("size-3.5")}
              <span>Inspect</span>
            </button>
          </div>
          <figcaption id="gallery-main-caption" class="border-t border-border bg-background px-4 py-2.5 text-xs text-pretty text-muted-foreground">${escapeHtml(images[0].caption)}</figcaption>
        </figure>

        ${
          images.length > 1
            ? `
          <div class="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            ${images
              .map(
                (img, idx) => `
                <button
                  type="button"
                  data-gallery-idx="${idx}"
                  aria-label="View image ${idx + 1}: ${escapeHtml(img.caption)}"
                  aria-pressed="${idx === 0 ? "true" : "false"}"
                  class="relative aspect-16/10 cursor-pointer overflow-hidden rounded-md border bg-muted transition-[opacity,border-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    idx === 0
                      ? "border-lab opacity-100 ring-1 ring-lab"
                      : "border-border opacity-75 hover:opacity-100"
                  }"
                >
                  <img src="${escapeHtml(safeImageUrl(img.src))}" alt="${escapeHtml(img.caption)}" width="320" height="180" class="h-full w-full object-cover" />
                </button>
              `
              )
              .join("")}
          </div>
        `
            : ""
        }
      </div>

      <aside class="flex flex-col gap-4 lg:col-span-4">
        ${
          project.projectType === "commercial" && project.product
            ? `
          <div class="flex flex-col gap-3 rounded-xl border border-copper/35 bg-copper-soft/50 p-5 shadow-2xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[0.6875rem] font-semibold uppercase tracking-wider text-copper">Commercial Product Listing</span>
              <span class="rounded-xs border border-border bg-card px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">${escapeHtml(project.product.sku)}</span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-heading text-2xl font-bold tabular-nums text-foreground">${Number(project.product.priceInr || 0) > 0 ? `₹${escapeHtml(Number(project.product.priceInr || 0).toLocaleString("en-IN"))}` : "On Request"}</span>
              <span class="font-mono text-xs font-medium text-lab">${escapeHtml(project.product.availability === "In Stock" ? `${project.product.stockCount} in stock` : project.product.availability)}</span>
            </div>
            <p class="text-xs text-muted-foreground">${escapeHtml(project.product.leadTime || "Lab validated hardware")} · ${escapeHtml(project.product.warranty || "IEDC support")}</p>
            <a href="products.html?buy=${encodeURIComponent(project.slug)}" class="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
              ${ICONS.shoppingBag("size-3.5")}
              <span>${Number(project.product.priceInr || 0) > 0 ? "Order Product in Marketplace" : "Request Product in Marketplace"}</span>
            </a>
          </div>
        `
            : `
          <div class="flex flex-col gap-1.5 rounded-xl border border-border bg-background/75 p-4">
            <span class="font-mono text-[0.6875rem] font-medium uppercase tracking-wider text-lab">Academic Evaluation &amp; Archive</span>
            <p class="text-xs text-muted-foreground">${escapeHtml((project.academicReview && project.academicReview.outcome) || "Non-Commercial Student Repository & Showcase")}</p>
          </div>
        `
        }
        <div class="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs">
          <h2 class="font-heading text-base font-semibold text-foreground">Key Specifications</h2>
          <div class="rounded-md border border-border bg-background px-3 py-2">
            <div class="text-xs text-muted-foreground">Primary Platform</div>
            <div class="font-mono text-sm font-medium text-foreground">${escapeHtml(project.primaryPlatform)}</div>
          </div>
          <dl class="flex flex-col gap-3">
            ${project.keySpecs
              .map(
                (spec) => `
                <div class="flex items-baseline justify-between gap-4 border-b border-border pb-2 last:border-b-0 last:pb-0">
                  <dt class="text-xs text-muted-foreground">${escapeHtml(spec.label)}</dt>
                  <dd class="text-right font-mono text-xs font-medium tabular-nums text-foreground">${escapeHtml(spec.value)}</dd>
                </div>
              `
              )
              .join("")}
          </dl>
        </div>

        <div class="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs">
          <h2 class="font-heading text-base font-semibold text-foreground">Student Builders</h2>
          <ul id="project-builders-list" class="flex flex-col gap-3">
            ${renderProjectBuildersItems(project.team)}
          </ul>
          ${
            project.mentor
              ? `<div class="border-t border-border pt-3 text-xs text-muted-foreground"><strong class="font-medium text-foreground">Mentor:</strong> ${escapeHtml(project.mentor)}</div>`
              : ""
          }
        </div>
      </aside>
    </div>

    <section class="grid gap-5 md:grid-cols-3">
      <div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-2xs">
        <h2 class="font-heading text-lg font-semibold text-foreground">Problem Statement</h2>
        <p class="text-sm leading-relaxed text-muted-foreground">${escapeHtml(project.problemStatement)}</p>
      </div>
      <div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-2xs">
        <h2 class="font-heading text-lg font-semibold text-foreground">System Architecture</h2>
        <p class="text-sm leading-relaxed text-muted-foreground">${escapeHtml(project.architectureSummary)}</p>
      </div>
      <div class="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-2xs">
        <h2 class="font-heading text-lg font-semibold text-foreground">Bench Findings &amp; Iterations</h2>
        <p class="text-sm leading-relaxed text-muted-foreground">${escapeHtml(project.lessonsLearned)}</p>
      </div>
    </section>

    <section class="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-2xs">
      <div class="flex flex-col gap-4 border-b border-border pb-4">
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div class="flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h2 id="bom-title" class="font-heading text-xl font-semibold text-foreground">Bill of Materials (BOM)</h2>
              <span class="font-mono text-xs tabular-nums text-lab">${project.bom.length} items · ${totalUnits} units</span>
            </div>
            <p class="text-xs text-muted-foreground">Key electronic and mechanical components used in this revision.</p>
          </div>
          <button
            type="button"
            id="copy-bom-md"
            class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted"
          >
            ${ICONS.fileSpreadsheet("size-3.5")}
            <span>Copy BOM</span>
          </button>
        </div>

        <div id="bom-filter-tabs" role="tablist" aria-label="Filter bill of materials by category" class="scroll-fade-inline flex flex-nowrap gap-1.5 overflow-x-auto sm:flex-wrap">
          <button
            type="button"
            role="tab"
            aria-selected="true"
            data-bom-cat="All"
            class="h-8 flex-none cursor-pointer rounded-sm border border-lab bg-lab px-2.5 font-mono text-xs tabular-nums text-white"
          >All (${project.bom.length})</button>
          ${categories
            .map(
              (cat) => `
            <button
              type="button"
              role="tab"
              aria-selected="false"
              data-bom-cat="${escapeHtml(cat)}"
              class="h-8 flex-none cursor-pointer rounded-sm border border-border bg-background px-2.5 font-mono text-xs tabular-nums text-muted-foreground hover:border-input hover:text-foreground"
            >${escapeHtml(cat)} (${categoryCounts[cat] || 0})</button>
          `
            )
            .join("")}
        </div>
      </div>

      <span id="bom-copy-status" class="sr-only" aria-live="polite"></span>

      <div tabindex="0" role="region" aria-labelledby="bom-title" class="bom-table-container scroll-fade-inline overflow-x-auto rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <table class="bom-responsive-table w-full text-sm tabular-nums">
          <thead class="bg-background">
            <tr class="border-b border-border">
              <th class="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Component</th>
              <th class="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Part Number</th>
              <th class="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Category</th>
              <th class="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground">Qty</th>
              <th class="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground">Notes</th>
            </tr>
          </thead>
          <tbody id="bom-tbody"></tbody>
        </table>
      </div>
    </section>

    <nav aria-label="Case study pagination" class="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
      <a href="project.html?slug=${encodeURIComponent(prev.slug)}" class="flex flex-col gap-1 rounded-lg border border-border bg-card px-5 py-4 transition-colors hover:border-lab">
        <span class="font-mono text-xs text-muted-foreground">← Previous Build</span>
        <span class="font-heading text-base font-semibold text-foreground">${escapeHtml(prev.title)}</span>
      </a>
      <a href="project.html?slug=${encodeURIComponent(next.slug)}" class="flex flex-col items-end gap-1 rounded-lg border border-border bg-card px-5 py-4 text-right transition-colors hover:border-lab">
        <span class="font-mono text-xs text-muted-foreground">Next Build →</span>
        <span class="font-heading text-base font-semibold text-foreground">${escapeHtml(next.title)}</span>
      </a>
    </nav>

    <section class="flex flex-col gap-5 pt-2">
      <div class="flex items-center justify-between gap-4">
        <h2 class="font-heading text-xl font-semibold text-foreground">Related Lab Builds</h2>
        <a href="index.html#works" class="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs hover:bg-muted">Back to Portfolio</a>
      </div>
      <div id="related-grid" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        ${related.map((item) => renderProjectCardHtml(item, {})).join("")}
      </div>
    </section>

    <dialog id="image-lightbox" class="lab-dialog m-auto w-[min(72rem,94vw)] overflow-hidden rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl" aria-labelledby="lightbox-title">
      <div class="flex items-center justify-between gap-4 border-b border-border bg-background px-4 py-3">
        <div class="flex min-w-0 items-center gap-3">
          <span id="lightbox-title" class="truncate text-[0.8125rem] font-semibold">${escapeHtml(project.title)}</span>
          ${
            images.length > 1
              ? `<span id="lightbox-counter" class="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">1 / ${images.length}</span>`
              : ""
          }
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <button type="button" id="lightbox-zoom-btn" aria-pressed="false" aria-label="Zoom in 2x to inspect details" class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-sm border border-border bg-card px-2 font-mono text-xs tabular-nums hover:bg-muted">
            ${ICONS.zoomIn("size-3.5")}
            <span>1×</span>
          </button>
          ${
            images.length > 1
              ? `
            <button type="button" id="lightbox-prev" aria-label="Previous image" class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border border-border bg-card hover:bg-muted">${ICONS.chevronLeft("size-4")}</button>
            <button type="button" id="lightbox-next" aria-label="Next image" class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border border-border bg-card hover:bg-muted">${ICONS.chevronRight("size-4")}</button>
          `
              : ""
          }
          <button type="button" id="lightbox-close" aria-label="Close fullscreen preview" class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground">
            ${ICONS.x("size-4")}
          </button>
        </div>
      </div>
      <div id="lightbox-stage" class="relative flex h-[min(70dvh,42rem)] w-full cursor-zoom-in items-center justify-center overflow-hidden overscroll-contain bg-muted">
        <img id="lightbox-img" src="${escapeHtml(safeImageUrl(images[0].src))}" alt="${escapeHtml(images[0].caption || project.title)}" class="h-full w-full object-contain transition-transform duration-200 ease-[var(--ease-out-expo)]" />
      </div>
      <div class="flex items-center justify-between gap-4 border-t border-border bg-background px-4 py-2.5 text-xs text-muted-foreground">
        <span id="lightbox-caption" class="text-pretty">${escapeHtml(images[0].caption)}</span>
        <span class="hidden shrink-0 font-mono text-[0.6875rem] sm:inline">Click photo to toggle zoom</span>
      </div>
    </dialog>
  `;

  bindSaveButtons(root);

  // Copy dossier link
  const resubmitBtn = document.getElementById("resubmit-dossier-btn");
  const resubmitStatusEl = document.getElementById("resubmit-dossier-status");
  if (resubmitBtn && window.IEDCAuth && typeof window.IEDCAuth.resubmitBuild === "function") {
    resubmitBtn.addEventListener("click", async () => {
      resubmitBtn.disabled = true;
      resubmitBtn.innerHTML = `${ICONS.rotateCcw("size-3.5")}<span>Re-submitting…</span>`;
      if (resubmitStatusEl) {
        resubmitStatusEl.classList.add("hidden");
      }
      const res = await window.IEDCAuth.resubmitBuild(project.slug);
      resubmitBtn.disabled = false;
      resubmitBtn.innerHTML = `${ICONS.rotateCcw("size-3.5")}<span>Re-submit</span>`;
      if (resubmitStatusEl) {
        resubmitStatusEl.classList.remove("hidden", "text-lab", "text-destructive");
        if (res && res.ok) {
          resubmitStatusEl.classList.add("text-lab");
          resubmitStatusEl.textContent = "Re-submitted to Supabase for Developer Admin approval.";
        } else {
          resubmitStatusEl.classList.add("text-destructive");
          resubmitStatusEl.textContent = (res && res.error) || "Unable to re-submit project.";
        }
      }
    });
  }

  const copyLinkBtn = document.getElementById("copy-dossier-link");
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyLinkBtn.innerHTML = `${ICONS.check("size-3.5 text-lab")}<span>Link Copied</span>`;
        setTimeout(() => {
          copyLinkBtn.innerHTML = `${ICONS.link2("size-3.5")}<span>Copy Link</span>`;
        }, 1600);
      } catch {
        // Ignore clipboard errors
      }
    });
  }

  // Gallery + Lightbox Zoom & Navigation
  let activeImageIdx = 0;
  let isZoomed = false;
  const mainImg = document.getElementById("gallery-main-img");
  const mainCaption = document.getElementById("gallery-main-caption");
  const zoomOpenBtn = document.getElementById("gallery-zoom-btn");
  const lightbox = document.getElementById("image-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxZoomBtn = document.getElementById("lightbox-zoom-btn");
  const lightboxStage = document.getElementById("lightbox-stage");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  function setGalleryIndex(idx) {
    activeImageIdx = (idx + images.length) % images.length;
    const item = images[activeImageIdx];
    root.querySelectorAll("[data-gallery-idx]").forEach((b, bIdx) => {
      const sel = bIdx === activeImageIdx;
      b.setAttribute("aria-pressed", sel ? "true" : "false");
      b.className = `relative aspect-16/10 cursor-pointer overflow-hidden rounded-md border bg-muted transition-[opacity,border-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        sel ? "border-lab opacity-100 ring-1 ring-lab" : "border-border opacity-75 hover:opacity-100"
      }`;
    });
    if (mainImg && mainCaption) {
      const reduced = window.IEDCMotion?.isReducedMotion();
      if (window.gsap && !reduced && mainImg.src) {
        window.gsap.to(mainImg, {
          opacity: 0.2,
          scale: 0.99,
          duration: 0.12,
          ease: "power2.in",
          overwrite: "auto",
          onComplete() {
            mainImg.src = safeImageUrl(item.src);
            mainImg.alt = item.caption || project.title;
            mainCaption.textContent = item.caption || "";
            window.gsap.to(mainImg, {
              opacity: 1,
              scale: 1,
              duration: 0.26,
              ease: "power3.out",
              clearProps: "transform,opacity",
            });
          },
        });
      } else {
        mainImg.src = safeImageUrl(item.src);
        mainImg.alt = item.caption || project.title;
        mainCaption.textContent = item.caption || "";
      }
    }
    if (lightboxImg) {
      lightboxImg.src = safeImageUrl(item.src);
      lightboxImg.alt = item.caption || project.title;
    }
    if (lightboxCaption) lightboxCaption.textContent = item.caption || "";
    if (lightboxCounter)
      lightboxCounter.textContent = `${activeImageIdx + 1} / ${images.length}`;
  }

  let lightboxPanX = null;
  let lightboxPanY = null;
  if (lightboxImg && lightboxStage && window.gsap) {
    lightboxPanX = window.gsap.quickTo(lightboxImg, "x", { duration: 0.35, ease: "power3.out" });
    lightboxPanY = window.gsap.quickTo(lightboxImg, "y", { duration: 0.35, ease: "power3.out" });
    lightboxStage.addEventListener(
      "pointermove",
      (e) => {
        if (!isZoomed || window.IEDCMotion?.isReducedMotion()) return;
        const r = lightboxStage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = window.gsap.utils.clamp(-0.5, 0.5, (e.clientX - r.left) / r.width - 0.5);
        const ny = window.gsap.utils.clamp(-0.5, 0.5, (e.clientY - r.top) / r.height - 0.5);
        lightboxPanX(-nx * r.width * 0.42);
        lightboxPanY(-ny * r.height * 0.42);
      },
      { passive: true }
    );
  }

  function applyZoom(zoom) {
    isZoomed = zoom;
    if (!lightboxImg || !lightboxStage || !lightboxZoomBtn) return;
    if (window.gsap && !window.IEDCMotion?.isReducedMotion()) {
      window.gsap.to(lightboxImg, {
        scale: isZoomed ? 1.65 : 1,
        x: isZoomed ? undefined : 0,
        y: isZoomed ? undefined : 0,
        duration: 0.32,
        ease: "power3.out",
        overwrite: "auto",
      });
    } else {
      lightboxImg.style.transform = isZoomed ? "scale(1.6)" : "scale(1)";
    }
    lightboxStage.classList.toggle("cursor-zoom-out", isZoomed);
    lightboxStage.classList.toggle("cursor-zoom-in", !isZoomed);
    lightboxZoomBtn.setAttribute("aria-pressed", isZoomed ? "true" : "false");
    lightboxZoomBtn.innerHTML = isZoomed
      ? `${ICONS.zoomOut("size-3.5")}<span>2×</span>`
      : `${ICONS.zoomIn("size-3.5")}<span>1×</span>`;
  }

  function closeLightbox() {
    if (!lightbox) return;
    if (window.IEDCMotion?.closeDialog) window.IEDCMotion.closeDialog(lightbox);
    else lightbox.close();
  }

  root.querySelectorAll("[data-gallery-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setGalleryIndex(Number(btn.getAttribute("data-gallery-idx")));
    });
  });

  if (zoomOpenBtn && lightbox && typeof lightbox.showModal === "function") {
    zoomOpenBtn.addEventListener("click", () => {
      applyZoom(false);
      setGalleryIndex(activeImageIdx);
      lightbox.showModal();
      if (window.IEDCMotion) window.IEDCMotion.animateDialogOpen(lightbox);
    });
    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    if (lightboxZoomBtn)
      lightboxZoomBtn.addEventListener("click", () => applyZoom(!isZoomed));
    if (lightboxStage)
      lightboxStage.addEventListener("click", () => applyZoom(!isZoomed));
    if (lightboxPrev)
      lightboxPrev.addEventListener("click", () => {
        applyZoom(false);
        setGalleryIndex(activeImageIdx - 1);
      });
    if (lightboxNext)
      lightboxNext.addEventListener("click", () => {
        applyZoom(false);
        setGalleryIndex(activeImageIdx + 1);
      });
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.open || images.length <= 1) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        applyZoom(false);
        setGalleryIndex(activeImageIdx - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        applyZoom(false);
        setGalleryIndex(activeImageIdx + 1);
      }
    });
  }

  // BOM Filtering, Markdown Copy & Part Copy
  const bomTbody = document.getElementById("bom-tbody");
  const bomCopyStatus = document.getElementById("bom-copy-status");
  const copyBomMdBtn = document.getElementById("copy-bom-md");
  let activeBomCat = "All";

  function getVisibleBomRows() {
    return activeBomCat === "All"
      ? project.bom
      : project.bom.filter((item) => item.category === activeBomCat);
  }

  function renderBomRows() {
    if (!bomTbody) return;
    const rows = getVisibleBomRows();
    bomTbody.innerHTML = rows
      .map(
        (item) => `
        <tr class="border-b border-border last:border-b-0 hover:bg-muted/45">
          <td data-label="Component" class="px-3 py-2.5 font-medium text-foreground">${escapeHtml(item.partName)}</td>
          <td data-label="Part Number" class="px-3 py-2.5 whitespace-nowrap">
            <div class="inline-flex items-center gap-1.5">
              <code class="rounded-xs bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">${escapeHtml(item.partNumber)}</code>
              <button
                type="button"
                data-copy-part="${escapeHtml(item.partNumber)}"
                aria-label="Copy part number ${escapeHtml(item.partNumber)}"
                class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                ${ICONS.copy("size-3")}
              </button>
            </div>
          </td>
          <td data-label="Category" class="px-3 py-2.5 whitespace-nowrap">
            <span class="inline-flex items-center rounded-xs border border-border bg-card px-2 py-0.5 text-xs font-medium">${escapeHtml(item.category)}</span>
          </td>
          <td data-label="Qty" class="px-3 py-2.5 text-right font-mono">${escapeHtml(item.quantity)}</td>
          <td data-label="Notes" class="px-3 py-2.5 text-xs text-muted-foreground">${escapeHtml(item.notes || "—")}</td>
        </tr>
      `
      )
      .join("");

    bomTbody.querySelectorAll("[data-copy-part]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const part = btn.getAttribute("data-copy-part") || "";
        try {
          await navigator.clipboard.writeText(part);
          btn.innerHTML = ICONS.check("size-3 text-lab");
          btn.setAttribute("aria-label", `Copied ${part}`);
          if (bomCopyStatus) {
            bomCopyStatus.textContent = `Copied part number ${part} to clipboard.`;
          }
          setTimeout(() => {
            if (btn.isConnected) {
              btn.innerHTML = ICONS.copy("size-3");
              btn.setAttribute("aria-label", `Copy part number ${part}`);
            }
          }, 1200);
        } catch {
          // Ignore clipboard restrictions
        }
      });
    });
    if (renderBomRows._mounted && window.IEDCMotion) {
      window.IEDCMotion.animateSwap(bomTbody, {
        staggerChildren: true,
        childSelector: "tr",
        y: 6,
        duration: 0.24,
        stagger: 0.02,
      });
      window.IEDCMotion.refreshScroll();
    }
    renderBomRows._mounted = true;
  }

  root.querySelectorAll("[data-bom-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeBomCat = btn.getAttribute("data-bom-cat") || "All";
      root.querySelectorAll("[data-bom-cat]").forEach((b) => {
        const sel = b === btn;
        b.setAttribute("aria-selected", sel ? "true" : "false");
        b.className = `h-8 flex-none cursor-pointer rounded-sm border px-2.5 font-mono text-xs tabular-nums ${
          sel
            ? "border-lab bg-lab text-white"
            : "border-border bg-background text-muted-foreground hover:border-input hover:text-foreground"
        }`;
      });
      renderBomRows();
    });
  });

  if (copyBomMdBtn) {
    copyBomMdBtn.addEventListener("click", async () => {
      const rows = getVisibleBomRows();
      const header = "| Component | Part Number | Category | Qty | Notes |";
      const divider = "| --- | --- | --- | ---: | --- |";
      const lines = rows.map(
        (item) =>
          `| ${item.partName} | \`${item.partNumber}\` | ${item.category} | ${item.quantity} | ${item.notes || "—"} |`
      );
      const md = [header, divider, ...lines].join("\n");
      try {
        await navigator.clipboard.writeText(md);
        copyBomMdBtn.innerHTML = `${ICONS.check("size-3.5 text-lab")}<span>Copied Markdown</span>`;
        if (bomCopyStatus) {
          bomCopyStatus.textContent = `Copied ${rows.length} BOM rows as Markdown table.`;
        }
        setTimeout(() => {
          copyBomMdBtn.innerHTML = `${ICONS.fileSpreadsheet("size-3.5")}<span>Copy BOM</span>`;
        }, 1500);
      } catch {
        // Ignore clipboard errors
      }
    });
  }

  renderBomRows();
})();
