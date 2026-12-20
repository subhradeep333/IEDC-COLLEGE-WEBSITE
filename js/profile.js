(function () {
  const {
    siteConfig,
    escapeHtml,
    safeImageUrl,
    ICONS,
    renderHeader,
    renderFooter,
    initBenchBookingForm,
    initBuildSubmissionForm,
  } = window.IEDC;
  const auth = window.IEDCAuth;

  renderHeader(null);
  renderFooter();

  const root = document.getElementById("profile-root");
  if (!root || !auth) return;

  const TAB_ALIASES = {
    overview: "overview",
    reviews: "reviews",
    saved: "saved",
    submissions: "submissions",
    prototypes: "submissions",
    bookings: "bookings",
    settings: "settings",
    profile: "settings",
  };
  const params = new URLSearchParams(window.location.search);
  const reqTab = (params.get("tab") || "").toLowerCase();
  let activeTab = TAB_ALIASES[reqTab] || "overview";
  let savedQuery = "";
  let reschedulingBookingId = null;
  let showInlineIdForm = false;
  let pendingProfileAvatar = null;
  let pendingProfileDraft = null;
  let isSavingProfile = false;
  let spotlightMsg = "";
  let spotlightError = "";
  let settingsMsg = "";
  let idFormError = "";
  let idFormSuccess = "";
  let idSubmitting = false;
  let pendingIdNumber = "";
  let pendingIdUpload = {
    dataUrl: "",
    fileName: "",
    byteSize: 0,
  };
  let verifyMsg = "";
  let verifyErr = "";
  let reviewState = {
    loading: false,
    loadedForUid: "",
    error: "",
    needsEmailVerification: false,
    needsApproval: false,
    students: [],
    actionMsg: "",
  };

  const TIME_SLOTS = [
    "09:00 – 11:00",
    "11:30 – 13:30",
    "14:00 – 16:00",
    "16:30 – 18:30",
  ];

  function getIdStatusMeta(status) {
    if (status === "Verified") {
      return {
        label: "ID Verified",
        cls: "border border-lab/30 bg-lab-soft text-lab",
        note: "Your campus enrollment has been verified by lab coordinators.",
      };
    }
    if (status === "Pending Review") {
      return {
        label: "ID Pending Review",
        cls: "border border-copper/30 bg-copper-soft text-copper",
        note: "Your uploaded college ID card is queued for coordinator review.",
      };
    }
    if (status === "Rejected") {
      return {
        label: "ID Resubmission Needed",
        cls: "border border-destructive/40 bg-destructive/5 text-destructive",
        note: "Your previous ID upload could not be verified. Upload a clearer photo below.",
      };
    }
    return {
      label: "ID Not Submitted",
      cls: "border border-border bg-secondary text-muted-foreground",
      note: "Upload your college ID card to complete student verification.",
    };
  }

  function getInitials(name) {
    return String(name || "")
      .replace(/^(Dr\.|Prof\.)\s+/i, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => (p[0] || "").toUpperCase())
      .join("");
  }

  function closeModal(dialog) {
    if (!dialog) return;
    if (window.IEDCMotion && typeof window.IEDCMotion.closeDialog === "function") {
      window.IEDCMotion.closeDialog(dialog);
    } else {
      dialog.close();
    }
  }

  function openIdPreviewModal(user) {
    const dialog = document.getElementById("profile-id-modal");
    const body = document.getElementById("profile-id-modal-body");
    const closeBtn = document.getElementById("profile-id-modal-close");
    if (!dialog || !body || !user || !user.idCardImage) return;

    if (dialog.dataset.wired !== "1") {
      dialog.dataset.wired = "1";
      if (closeBtn) closeBtn.addEventListener("click", () => closeModal(dialog));
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) closeModal(dialog);
      });
    }

    const idMeta = getIdStatusMeta(user.idVerificationStatus || "Not Submitted");
    body.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-mono text-foreground">Roll / ID: <strong>${escapeHtml(user.collegeIdNumber || "—")}</strong></span>
          <span class="rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium ${idMeta.cls}">${escapeHtml(idMeta.label)}</span>
        </div>
        <div class="overflow-hidden rounded-lg border border-border bg-muted p-3">
          <img src="${escapeHtml(safeImageUrl(user.idCardImage))}" alt="Submitted college ID card" class="mx-auto max-h-72 rounded-sm border border-border bg-white object-contain" />
        </div>
        <p class="text-xs text-muted-foreground">${escapeHtml(idMeta.note)}</p>
      </div>
    `;
    if (typeof dialog.showModal === "function") dialog.showModal();
    if (window.IEDCMotion) window.IEDCMotion.animateDialogOpen(dialog);
  }

  function switchTab(nextTab, focusSelector) {
    activeTab = TAB_ALIASES[nextTab] || "overview";
    settingsMsg = "";
    try {
      window.history.replaceState(null, "", `profile.html?tab=${activeTab}`);
    } catch {
      // Ignore under restricted origin
    }
    render();
    if (focusSelector) {
      requestAnimationFrame(() => {
        const el = root.querySelector(focusSelector);
        if (el) el.focus();
      });
    }
  }

  function renderSignedOut() {
    const savedSlugs = auth.getSavedSlugs();
    const isCloud = auth.isCloudEnabled ? auth.isCloudEnabled() : false;

    root.innerHTML = `
      <div class="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div class="studio-surface-card studio-crosshair rounded-xl border border-border bg-card p-6 sm:p-10 lg:col-span-8">
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-lab/30 bg-lab-soft px-2.5 py-1 font-mono text-[0.6875rem] font-medium text-lab">
              <span aria-hidden="true" class="bp-pulse-node inline-block size-2 rounded-full bg-lab"></span>
              <span>LAB OPERATIONAL</span>
            </span>
            <span class="font-mono text-xs text-muted-foreground">IEDC Hardware Lab · Workbench Portal</span>
          </div>

          <h1 class="mt-4 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Student &amp; Faculty Workbench
          </h1>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Track prototype dossiers from draft to archive, manage 2-hour oscilloscope and reflow bench reservations, inspect borrowed instruments, and keep bookmarked KiCad builds organized.
          </p>

          ${
            savedSlugs.length > 0
              ? `
            <div role="status" class="mt-6 flex items-start gap-2.5 rounded-lg border border-lab/30 bg-lab-soft/45 p-3.5 text-xs">
              ${ICONS.bookmark("mt-0.5 size-4 shrink-0 text-lab", true)}
              <div>
                <p class="font-semibold text-foreground">${savedSlugs.length} guest bookmark${savedSlugs.length === 1 ? "" : "s"} queued</p>
                <p class="mt-0.5 text-muted-foreground">Sign in to sync your bookmarked hardware builds into your workbench.</p>
              </div>
            </div>
          `
              : ""
          }

          <div class="mt-7 flex flex-wrap items-center gap-3">
            <a href="login.html" class="hero-cta-btn inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-lab">
              ${ICONS.logIn("size-4")}
              <span>Sign In to Workbench</span>
            </a>
            <a href="signup.html" class="hero-cta-btn inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-background px-5 py-2 text-sm font-medium text-foreground shadow-2xs transition-colors hover:border-lab/40 hover:text-lab">
              <span>Create Lab Account</span>
            </a>
          </div>

          ${
            !isCloud
              ? `
          <div class="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
            Running in local browser storage mode. Sign in or register a student or faculty account above to unlock bench bookings, prototype submissions, and reference bookmarks.
          </div>
          `
              : `
          <div class="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
            Synced with <strong class="font-medium text-foreground">Firebase Auth &amp; Cloud Firestore</strong>. Sign in above to restore your saved builds, bookings, and clearance status.
          </div>
          `
          }
        </div>

        <aside class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col justify-between gap-5 lg:col-span-4">
          <div class="space-y-4">
            <span class="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-copper">Workbench Capabilities</span>
            <h2 class="font-heading text-lg font-bold text-foreground">Everything your lab build needs</h2>
            <ul class="space-y-3 text-xs text-muted-foreground">
              <li class="flex items-start gap-2.5">
                ${ICONS.circuitBoard("mt-0.5 size-4 shrink-0 text-lab")}
                <span><strong class="font-medium text-foreground">Prototype Submissions:</strong> Draft, document, and publish KiCad PCBs or robotics builds.</span>
              </li>
              <li class="flex items-start gap-2.5">
                ${ICONS.calendarCheck("mt-0.5 size-4 shrink-0 text-lab")}
                <span><strong class="font-medium text-foreground">Bench Reservations:</strong> Book oscilloscopes, SMD reflow, and Bambu 3D printers.</span>
              </li>
              <li class="flex items-start gap-2.5">
                ${ICONS.shieldCheck("mt-0.5 size-4 shrink-0 text-copper")}
                <span><strong class="font-medium text-foreground">ID &amp; Safety Clearance:</strong> Upload college ID and track coordinator approval.</span>
              </li>
              <li class="flex items-start gap-2.5">
                ${ICONS.bookmark("mt-0.5 size-4 shrink-0 text-lab", true)}
                <span><strong class="font-medium text-foreground">Reference Library:</strong> Keep schematics and BOMs pinned from Works Archive.</span>
              </li>
            </ul>
          </div>
          <a href="lab.html" class="inline-flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3 font-mono text-xs font-medium text-lab transition-colors hover:border-lab/45">
            <span>Inspect Makerspace Equipment</span>
            ${ICONS.arrowRight("size-3.5")}
          </a>
        </aside>
      </div>
    `;

    if (window.IEDCMotion) {
      window.IEDCMotion.bindTactile(root);
      window.IEDCMotion.refreshScroll();
    }
  }

  function renderIdFormHtml(user, isCompact) {
    const idStatus = user.idVerificationStatus || "Not Submitted";
    const idMeta = getIdStatusMeta(idStatus);
    const canSubmitId =
      user.accountType !== "faculty" &&
      (idStatus === "Not Submitted" || idStatus === "Rejected");

    return `
      <div class="space-y-3">
        ${
          idFormSuccess
            ? `<div role="status" class="flex items-center gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 p-3 text-xs font-medium text-foreground">${ICONS.checkCircle("size-4 shrink-0 text-lab")}<span>${escapeHtml(idFormSuccess)}</span></div>`
            : ""
        }
        ${
          idFormError
            ? `<div role="alert" class="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs font-medium text-destructive">${ICONS.alertCircle("size-4 shrink-0")}<span>${escapeHtml(idFormError)}</span></div>`
            : ""
        }
        ${
          canSubmitId
            ? `
          <form id="profile-id-form" class="space-y-3 ${isCompact ? "border-t border-border pt-3" : ""}">
            <div class="grid gap-3 ${isCompact ? "" : "sm:grid-cols-2"}">
              <div class="space-y-1">
                <label for="profile-id-number" class="block text-xs font-medium text-foreground">College ID / Roll Number</label>
                <input id="profile-id-number" name="collegeIdNumber" type="text" required maxlength="40" value="${escapeHtml(pendingIdNumber || user.collegeIdNumber || "")}" placeholder="e.g. 12024054006058" class="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <div class="space-y-1">
                <label for="profile-id-file" class="block text-xs font-medium text-foreground">ID Card Photo (JPG/PNG/WebP)</label>
                <input id="profile-id-file" type="file" accept="image/jpeg,image/png,image/webp" class="h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-muted-foreground" />
              </div>
            </div>
            ${
              pendingIdUpload.dataUrl
                ? `<p class="font-mono text-[0.6875rem] text-lab">Optimized ${escapeHtml(pendingIdUpload.fileName)} (${Math.max(1, Math.round(pendingIdUpload.byteSize / 1024))} KB) — ready to submit.</p>`
                : ""
            }
            <button type="submit" ${idSubmitting ? "disabled" : ""} class="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-lab px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-lab/90 disabled:opacity-60">
              ${ICONS.shieldCheck("size-3.5")}
              <span>${idSubmitting ? "Uploading…" : "Submit College ID for Review"}</span>
            </button>
          </form>
        `
            : `<p class="text-xs text-muted-foreground">${escapeHtml(idMeta.note)}</p>`
        }
      </div>
    `;
  }

  function renderMakerspaceNowCard() {
    const bays = Array.isArray(siteConfig.labBays) ? siteConfig.labBays : [];
    const catalog = Array.isArray(siteConfig.equipmentCatalog)
      ? siteConfig.equipmentCatalog
      : [];

    const rowsHtml = bays
      .map((bay) => {
        const bayItems = catalog.filter((eq) => eq.bayTitle === bay.title);
        const isAvailable = bay.status === "Available";
        const countLabel =
          bayItems.length > 0
            ? `${bayItems.filter((eq) => eq.status === "Available").length} / ${bayItems.length} open`
            : bay.status || "Operational";
        const ratio =
          bayItems.length > 0
            ? Math.max(0.15, Math.min(1, bayItems.filter((eq) => eq.status === "Available").length / bayItems.length))
            : isAvailable
              ? 1
              : 0.4;
        return `
          <a href="lab.html#inventory" class="group block rounded-lg border border-transparent p-2 -mx-2 transition-colors hover:border-border hover:bg-background">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-medium text-muted-foreground transition-colors group-hover:text-foreground">${escapeHtml(bay.shortLabel || bay.title)}</span>
              <span class="font-mono font-semibold tabular-nums ${isAvailable ? "text-foreground" : "text-copper"}">${escapeHtml(countLabel)}</span>
            </div>
            <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div data-lab-bar-ratio="${ratio.toFixed(2)}" class="h-full origin-left rounded-full ${isAvailable ? "bg-lab" : "bg-copper"}" style="transform: scaleX(${ratio.toFixed(2)})"></div>
            </div>
          </a>
        `;
      })
      .join("");

    return `
      <section aria-labelledby="heading-availability" class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col gap-4">
        <header class="flex items-center justify-between gap-2 border-b border-border pb-3">
          <div class="flex items-center gap-2">
            <span aria-hidden="true" class="bp-pulse-node size-2 rounded-full bg-lab"></span>
            <h2 id="heading-availability" class="font-heading text-sm font-bold text-foreground">IEDC Lab Status Now</h2>
          </div>
          <span class="font-mono text-xs tabular-nums text-lab">09:00 – 18:30</span>
        </header>

        <div class="flex flex-col gap-2.5">
          ${rowsHtml}
        </div>

        <a href="lab.html#equipment" class="mt-1 inline-flex items-center justify-between border-t border-border pt-3 font-mono text-[0.6875rem] font-medium text-lab hover:underline">
          <span>${catalog.length > 0 ? `Explore ${catalog.length} lab instruments` : "Open Lab &amp; Equipment"}</span>
          ${ICONS.arrowRight("size-3.5")}
        </a>
      </section>
    `;
  }

  function renderSignedIn(user) {
    const allProjects = auth.getAllProjects();
    const savedSlugs = auth.getSavedSlugs();
    const savedProjects = allProjects.filter((p) => savedSlugs.includes(p.slug));
    const submittedBuilds = auth.getSubmittedBuilds();
    const mySubmittedBuilds = auth.getMySubmittedBuilds
      ? auth.getMySubmittedBuilds()
      : submittedBuilds;
    const taggedCollaborations = auth.getTaggedProjectsForMember
      ? auth.getTaggedProjectsForMember(user.uid || user.id)
      : [];
    const savedNotes = auth.getSavedNotes ? auth.getSavedNotes() : {};
    const bookings = auth.getBookings();
    const componentRequests = auth.getComponentRequests ? auth.getComponentRequests() : [];
    const productOrders = auth.getProductOrders ? auth.getProductOrders() : [];
    const formatPriceInr = (window.IEDC && window.IEDC.formatPriceInr) || ((n) => `₹${Number(n || 0)}`);
    const isAdmin = auth.isDeveloperAdmin ? auth.isDeveloperAdmin(user) : false;
    const isFaculty = user.accountType === "faculty";
    const canReviewIds = isFaculty || isAdmin;
    const canAccessSpotlight = isFaculty || isAdmin;
    const canEditSpotlight = auth.canManageSpotlight
      ? auth.canManageSpotlight(user)
      : isAdmin;

    if (!canReviewIds && (activeTab === "reviews" || activeTab === "spotlight")) {
      activeTab = "overview";
    }

    const commercialCount = mySubmittedBuilds.filter((b) => b.projectType === "commercial").length;
    const academicCount = mySubmittedBuilds.length - commercialCount;
    const nextBooking = bookings[0] || null;
    const nextReq = componentRequests[0] || null;

    const tabDefs = [
      { id: "overview", label: "Overview" },
      ...(canReviewIds
        ? [
            {
              id: "reviews",
              label:
                reviewState.students.length > 0
                  ? `Student ID Reviews (${reviewState.students.length})`
                  : "Student ID Reviews",
            },
            {
              id: "spotlight",
              label: "Homepage Spotlight",
            },
          ]
        : []),
      { id: "submissions", label: `My Prototypes (${mySubmittedBuilds.length})` },
      { id: "bookings", label: `Bench Bookings (${bookings.length})` },
      { id: "saved", label: `Future Builds (${savedProjects.length})` },
      { id: "settings", label: "Profile & Clearance" },
    ];

    if (
      canReviewIds &&
      activeTab === "reviews" &&
      !reviewState.loading &&
      reviewState.loadedForUid !== (user.uid || user.id)
    ) {
      loadPendingReviews(user.uid || user.id);
    }

    let panelHtml = "";

    if (activeTab === "overview") {
      const idStatus = user.idVerificationStatus || "Not Submitted";
      const idMeta = getIdStatusMeta(idStatus);
      const canSubmitId =
        !isFaculty && (idStatus === "Not Submitted" || idStatus === "Rejected");

      const clearanceStatusBadge = isFaculty
        ? `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium border border-lab/30 bg-lab-soft text-lab">${user.facultyApproved || isAdmin ? "Approved" : "Pending Approval"}</span>`
        : `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium ${idMeta.cls}">${escapeHtml(idMeta.label)}</span>`;

      const secondClearanceBadge = isFaculty
        ? `<span class="inline-flex items-center rounded-full border border-lab/30 bg-lab-soft px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-lab">${escapeHtml(user.designation || "Faculty Advisor")}</span>`
        : `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium ${
            user.clearanceLevel && user.clearanceLevel !== "Orientation Pending"
              ? "border border-lab/30 bg-lab-soft text-lab"
              : "border border-copper/30 bg-copper-soft text-copper"
          }">${escapeHtml(user.clearanceLevel || "Orientation Pending")}</span>`;

      panelHtml = `
        <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <!-- Left 8 Columns: Prototypes, Active Gear/Bookings, Bookmarked Builds -->
          <div class="flex flex-col gap-6 lg:col-span-8">

            <!-- Card 1: My Prototypes & Submissions -->
            <section aria-labelledby="heading-prototypes" class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col gap-4">
              <header class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  ${ICONS.circuitBoard("size-4.5 text-lab")}
                  <h2 id="heading-prototypes" class="font-heading text-lg font-bold text-foreground">My Prototypes &amp; Submissions</h2>
                </div>
                <button type="button" data-goto-tab="submissions" class="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium text-lab hover:underline">
                  <span>${submittedBuilds.length > 0 ? `View all ${submittedBuilds.length}` : "Submit build"}</span>
                  ${ICONS.arrowRight("size-3.5")}
                </button>
              </header>

              ${
                submittedBuilds.length === 0
                  ? `
                <div class="flex flex-col justify-between gap-4 rounded-lg border border-dashed border-border bg-background/80 p-5 sm:flex-row sm:items-center">
                  <div class="space-y-1">
                    <p class="font-heading text-sm font-semibold text-foreground">Ready to log your current semester hardware?</p>
                    <p class="text-xs leading-relaxed text-muted-foreground">Publish schematics, BOM details, and test telemetry directly into the IEDC archive or Commercial Products catalog.</p>
                  </div>
                  <button type="button" data-goto-tab="submissions" class="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                    ${ICONS.plusCircle("size-3.5")}
                    <span>Publish Prototype</span>
                  </button>
                </div>
              `
                  : `
                <div class="divide-y divide-border">
                  ${submittedBuilds
                    .slice(0, 4)
                    .map((b) => {
                      const isComm = b.projectType === "commercial";
                      const approvalStatus = b.trackingStatus || "Pending Review";
                      const approvalCls =
                        approvalStatus === "Approved" || approvalStatus === "Published"
                          ? "border border-lab/30 bg-lab-soft text-lab"
                          : approvalStatus === "Rejected"
                            ? "border border-destructive/35 bg-destructive/5 text-destructive"
                            : "border border-copper/30 bg-copper-soft text-copper";
                      const typeBadgeCls = isComm
                        ? "border border-copper/30 bg-copper-soft text-copper"
                        : "border border-border bg-card text-foreground";
                      const typeBadgeLbl = isComm ? "Commercialized Project" : "Regular Project";
                      return `
                        <div class="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
                          <div class="flex min-w-0 flex-col gap-1">
                            <div class="flex flex-wrap items-center gap-2">
                              <a href="project.html?slug=${encodeURIComponent(b.slug)}" class="font-heading text-sm font-semibold text-foreground transition-colors hover:text-lab">${escapeHtml(b.title)}</a>
                              <span class="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[0.625rem] font-medium ${typeBadgeCls}">${escapeHtml(typeBadgeLbl)}</span>
                              <span class="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[0.625rem] font-medium ${approvalCls}">${escapeHtml(approvalStatus)}</span>
                            </div>
                            <p class="truncate text-xs text-muted-foreground">${escapeHtml(b.domain)} · ${escapeHtml(b.primaryPlatform)} · ${escapeHtml(b.tagline)}</p>
                          </div>
                          <div class="flex shrink-0 items-center gap-3">
                            <span class="font-mono text-xs tabular-nums text-muted-foreground">${escapeHtml(b.semester || b.year)}</span>
                            <a href="project.html?slug=${encodeURIComponent(b.slug)}" class="inline-flex min-h-8 items-center rounded-md border border-border bg-background px-3 py-1 font-mono text-xs font-medium text-foreground transition-colors hover:border-lab/40 hover:text-lab">
                              Inspect
                            </a>
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
              }

              ${
                productOrders.length > 0
                  ? `
                <div class="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-xs">
                  <span class="font-mono text-muted-foreground">
                    <strong class="font-semibold text-foreground">${productOrders.length}</strong> commercial order${productOrders.length === 1 ? "" : "s"} active (${escapeHtml(productOrders[0].productTitle)})
                  </span>
                  <button type="button" data-goto-tab="submissions" class="cursor-pointer font-mono font-medium text-lab hover:underline">Manage Orders &rarr;</button>
                </div>
              `
                  : ""
              }
            </section>

            <!-- Card 2: Active Gear & Bench Reservations -->
            <section aria-labelledby="heading-bookings" class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col gap-5">
              <header class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  ${ICONS.calendarCheck("size-4.5 text-lab")}
                  <h2 id="heading-bookings" class="font-heading text-lg font-bold text-foreground">Active Gear &amp; Bench Reservations</h2>
                </div>
                <button type="button" data-goto-tab="bookings" class="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium text-lab hover:underline">
                  <span>Schedule slot</span>
                  ${ICONS.arrowRight("size-3.5")}
                </button>
              </header>

              ${
                bookings.length === 0
                  ? `
                <div class="rounded-lg border border-dashed border-border bg-background/80 p-5 text-xs text-muted-foreground">
                  No 2-hour oscilloscope, reflow, or 3D printer slots booked yet.
                  <button type="button" data-goto-tab="bookings" class="ml-1.5 cursor-pointer font-mono font-medium text-lab hover:underline">Reserve a bench slot &rarr;</button>
                </div>
              `
                  : `
                <div class="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
                  ${bookings
                    .slice(0, 4)
                    .map(
                      (bk) => `
                    <article class="flex h-full flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4">
                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <h3 class="truncate font-heading text-sm font-semibold text-foreground">${escapeHtml(bk.toolName)}</h3>
                          <p class="mt-0.5 truncate text-xs text-muted-foreground">${escapeHtml(bk.equipmentGroup)}</p>
                        </div>
                        <span class="inline-flex shrink-0 items-center rounded-full border border-lab/30 bg-lab-soft px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-lab">${escapeHtml(bk.status || "Confirmed")}</span>
                      </div>
                      <p class="line-clamp-1 text-xs text-muted-foreground">${escapeHtml(bk.projectNote)}</p>
                      <div class="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                        <span class="font-mono text-xs tabular-nums text-foreground">${escapeHtml(bk.date)} · ${escapeHtml(bk.slot)}</span>
                        <button type="button" data-cancel-booking="${escapeHtml(bk.id)}" class="cursor-pointer font-mono text-[0.6875rem] text-muted-foreground hover:text-destructive">Cancel</button>
                      </div>
                    </article>
                  `
                    )
                    .join("")}
                </div>
              `
              }

              <!-- Borrowed Lab Gear & Component Requests -->
              <div class="rounded-lg border border-border bg-background/80 p-4 flex flex-col gap-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-heading text-xs font-semibold text-foreground">Borrowed Lab Gear &amp; Component Requests (${componentRequests.length})</span>
                  <a href="lab.html#inventory" class="font-mono text-[0.6875rem] font-medium text-lab hover:underline">Locker B Inventory &rarr;</a>
                </div>
                ${
                  componentRequests.length === 0
                    ? `<p class="text-xs text-muted-foreground">No components or test leads checked out. Request microcontrollers, sensors, or analyzers from the Lab Inventory.</p>`
                    : `
                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    ${componentRequests
                      .slice(0, 4)
                      .map(
                        (req) => `
                      <div class="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3.5 py-2.5">
                        <div class="min-w-0">
                          <p class="truncate text-xs font-semibold text-foreground">${escapeHtml(req.componentName)}</p>
                          <p class="truncate font-mono text-[0.6875rem] tabular-nums text-muted-foreground">${escapeHtml(req.projectTitle)} · Qty ${escapeHtml(String(req.quantity))}</p>
                        </div>
                        <span class="shrink-0 font-mono text-[0.6875rem] font-medium tabular-nums ${req.status === "Approved" ? "text-lab" : "text-copper"}">
                          ${req.returnDate ? `Due ${escapeHtml(req.returnDate)}` : escapeHtml(req.status || "Pending")}
                        </span>
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                `
                }
              </div>
            </section>

            <!-- Card 3: Bookmarked Reference Builds -->
            <section aria-labelledby="heading-bookmarks" class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col gap-4">
              <header class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  ${ICONS.bookmark("size-4.5 text-lab", true)}
                  <h2 id="heading-bookmarks" class="font-heading text-lg font-bold text-foreground">Bookmarked Reference Builds</h2>
                </div>
                <div class="flex items-center gap-4">
                  ${
                    savedProjects.length > 0
                      ? `<button type="button" data-goto-tab="saved" class="cursor-pointer font-mono text-xs text-muted-foreground hover:text-foreground">Manage (${savedProjects.length})</button>`
                      : ""
                  }
                  <a href="index.html#works" class="inline-flex items-center gap-1 font-mono text-xs font-medium text-lab hover:underline">
                    <span>Works Archive</span>
                    ${ICONS.arrowRight("size-3.5")}
                  </a>
                </div>
              </header>

              ${
                savedProjects.length === 0
                  ? `
                <div class="rounded-lg border border-dashed border-border bg-background/80 p-5 text-xs text-muted-foreground">
                  No reference prototypes bookmarked yet. Click <strong>Save</strong> on any hardware dossier in the
                  <a href="index.html#works" class="font-medium text-lab underline underline-offset-4">Works Archive</a> to pin it here.
                </div>
              `
                  : `
                <div class="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
                  ${savedProjects
                    .slice(0, 4)
                    .map(
                      (p) => `
                    <a href="project.html?slug=${encodeURIComponent(p.slug)}" class="profile-interactive-card group flex h-full flex-col justify-between gap-2.5 rounded-lg border border-border bg-background p-4 transition-colors hover:border-lab/45 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <header class="flex items-start justify-between gap-2">
                        <h3 class="font-heading text-sm font-semibold text-foreground transition-colors group-hover:text-lab">${escapeHtml(p.title)}</h3>
                        <span class="shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-lab">${ICONS.arrowUpRight("size-3.5")}</span>
                      </header>
                      <p class="line-clamp-2 text-xs text-muted-foreground">${escapeHtml(p.tagline)}</p>
                      <span class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(p.domain)} · ${escapeHtml(p.primaryPlatform)}</span>
                    </a>
                  `
                    )
                    .join("")}
                </div>
              `
              }
            </section>
          </div>

          <!-- Right 4 Columns: Student Identity, Clearance & Live Lab Status -->
          <aside aria-label="Member profile and lab clearance" class="flex flex-col gap-6 lg:col-span-4">
            <article class="studio-surface-card studio-crosshair rounded-xl border border-border bg-card p-6 flex flex-col gap-5">
              <div class="flex items-start gap-4">
                ${
                  user.avatarImage && safeImageUrl(user.avatarImage)
                    ? `<img src="${escapeHtml(safeImageUrl(user.avatarImage))}" alt="${escapeHtml(user.name)}" class="size-14 shrink-0 rounded-lg border border-lab/30 object-cover" />`
                    : `<div aria-hidden="true" class="flex size-14 shrink-0 items-center justify-center rounded-lg border border-lab/30 bg-lab-soft font-heading text-lg font-bold text-lab">${escapeHtml(getInitials(user.name))}</div>`
                }
                <div class="min-w-0 flex flex-col gap-0.5">
                  <h2 class="truncate font-heading text-lg font-bold text-foreground">${escapeHtml(user.name)}</h2>
                  <p class="text-xs text-muted-foreground">${
                    isFaculty
                      ? `${escapeHtml(user.designation || "Faculty Advisor")} · ${escapeHtml(user.department)}`
                      : `${escapeHtml(user.role || "Student Builder")} · ${escapeHtml(user.department)} ’${escapeHtml(String(user.batchYear || 2027).slice(-2))}`
                  }</p>
                  <p class="truncate font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(user.email)}</p>
                </div>
              </div>

              <p class="text-sm leading-relaxed text-muted-foreground">
                ${escapeHtml(user.focus || "Prototyping embedded systems and custom PCBs in the campus IEDC hardware lab.")}
              </p>

              <!-- Lab Clearance & Verification Inset -->
              <div class="flex flex-col gap-3 rounded-lg border border-border bg-background/85 p-4">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-heading text-xs font-semibold text-foreground">Lab Clearance Status</span>
                  ${
                    canSubmitId
                      ? `<button type="button" id="toggle-inline-id-btn" class="cursor-pointer font-mono text-[0.6875rem] font-medium text-lab hover:underline">${showInlineIdForm ? "Hide form" : "Upload ID"}</button>`
                      : ""
                  }
                </div>

                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-foreground">
                    ${ICONS.user("size-3.5 text-muted-foreground")}
                    <span>${isFaculty ? "Official Email" : "College ID"}</span>
                  </div>
                  ${clearanceStatusBadge}
                </div>

                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-foreground">
                    ${ICONS.shieldCheck("size-3.5 text-muted-foreground")}
                    <span>${isFaculty ? "Role" : "ESD Clearance"}</span>
                  </div>
                  ${secondClearanceBadge}
                </div>

                ${
                  isFaculty || isAdmin
                    ? `
                  <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                    <span class="font-mono text-[0.6875rem] text-muted-foreground">${isAdmin ? "Developer Admin" : `Faculty: ${escapeHtml(user.facultyIdNumber || "—")}`}</span>
                    <button type="button" data-goto-tab="reviews" class="cursor-pointer font-mono text-xs font-medium text-lab hover:underline">Review Student IDs &rarr;</button>
                  </div>
                `
                    : `
                  <div class="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                    <span class="font-mono text-[0.6875rem] tabular-nums text-muted-foreground">Roll: ${escapeHtml(user.collegeIdNumber || "Not set")}</span>
                    ${
                      user.idCardImage
                        ? `<button type="button" id="open-id-modal-btn" class="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium text-lab hover:underline">${ICONS.eye("size-3.5")}<span>View ID</span></button>`
                        : `<button type="button" data-goto-tab="settings" class="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-medium text-lab hover:underline">Submit ID &rarr;</button>`
                    }
                  </div>
                  ${showInlineIdForm || idFormSuccess || idFormError ? renderIdFormHtml(user, true) : ""}
                `
                }

                ${
                  verifyMsg
                    ? `<div role="status" class="rounded-md border border-lab/35 bg-lab-soft/45 p-2.5 text-xs font-medium text-foreground">${escapeHtml(verifyMsg)}</div>`
                    : ""
                }
                ${
                  verifyErr
                    ? `<div role="alert" class="rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs font-medium text-destructive">${escapeHtml(verifyErr)}</div>`
                    : ""
                }
              </div>

              <footer class="flex items-center justify-between gap-3 pt-1">
                <button type="button" id="overview-edit-profile-btn" class="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                  ${ICONS.settings("size-3.5")}
                  <span>Edit Profile</span>
                </button>
                <button type="button" id="overview-signout-btn" class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-muted">
                  ${ICONS.logOut("size-3.5")}
                  <span>Sign Out</span>
                </button>
              </footer>
            </article>

            ${renderMakerspaceNowCard()}
          </aside>
        </div>
      `;
    } else if (activeTab === "reviews" && canReviewIds) {
      panelHtml = `
        <section class="studio-surface-card rounded-xl border border-border bg-card p-6 sm:p-8">
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 class="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                ${ICONS.shieldCheck("size-4 text-lab")}
                <span>Pending Student ID Verifications</span>
              </h2>
              <p class="mt-1 text-xs text-muted-foreground">
                Inspect submitted student College ID cards against roll numbers and approve bench access.
              </p>
            </div>
            <button type="button" id="refresh-reviews-btn" class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
              ${ICONS.rotateCcw("size-3.5")}
              <span>Refresh Queue</span>
            </button>
          </div>

          ${
            reviewState.actionMsg
              ? `<div role="status" class="mb-5 flex items-center gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 p-3 text-xs font-medium text-foreground">${ICONS.checkCircle("size-4 text-lab")}<span>${escapeHtml(reviewState.actionMsg)}</span></div>`
              : ""
          }

          ${
            reviewState.loading
              ? `<p class="py-8 text-center text-sm text-muted-foreground">Loading pending student ID submissions…</p>`
              : reviewState.error
                ? `
                <div role="alert" class="space-y-3 rounded-xl border border-border bg-background p-5 text-sm">
                  <div class="flex items-start gap-2.5 text-destructive">
                    ${ICONS.alertCircle("mt-0.5 size-4 shrink-0")}
                    <div>
                      <p class="font-semibold">Faculty verification setup required</p>
                      <p class="mt-0.5 text-xs text-muted-foreground">${escapeHtml(reviewState.error)}</p>
                    </div>
                  </div>
                  ${
                    reviewState.needsEmailVerification
                      ? `
                    <div class="flex flex-wrap gap-2">
                      <button type="button" id="faculty-resend-verify-btn" class="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-muted">Resend Verification Link</button>
                      <button type="button" id="faculty-refresh-verify-btn" class="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-lab px-3 text-xs font-medium text-white hover:bg-lab/90">I’ve Verified — Refresh</button>
                    </div>
                  `
                      : ""
                  }
                </div>
              `
                : reviewState.students.length === 0
                  ? `<div class="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">All caught up — no pending Student College ID submissions in the review queue.</div>`
                  : `<div class="space-y-4">
                    ${reviewState.students
                      .map(
                        (st) => `
                      <article class="faculty-review-card rounded-xl border border-border bg-background p-4">
                        <div class="space-y-2">
                          <div class="flex flex-wrap items-center gap-2">
                            <h3 class="font-heading text-base font-semibold text-foreground">${escapeHtml(st.name)}</h3>
                            <span class="rounded-full bg-copper-soft px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-copper">Pending Review</span>
                          </div>
                          <p class="font-mono text-xs text-muted-foreground">${escapeHtml(st.department)} ’${escapeHtml(String(st.batchYear || 2027).slice(-2))} · ${escapeHtml(st.email)}</p>
                          <p class="font-mono text-xs text-foreground">Roll / ID No: <strong>${escapeHtml(st.collegeIdNumber || "—")}</strong></p>
                          ${
                            st.idSubmittedAt
                              ? `<p class="font-mono text-[0.6875rem] text-muted-foreground">Submitted ${escapeHtml(String(st.idSubmittedAt).slice(0, 10))}</p>`
                              : ""
                          }
                          <div class="space-y-1.5 pt-2">
                            <label for="review-note-${escapeHtml(st.id)}" class="block text-xs font-medium text-foreground">Coordinator Note (Optional)</label>
                            <input id="review-note-${escapeHtml(st.id)}" type="text" maxlength="240" placeholder="e.g. Verified against campus ID roll list" class="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                          </div>
                          <div class="flex flex-wrap gap-2 pt-2">
                            <button type="button" data-review-uid="${escapeHtml(st.id)}" data-review-decision="Verified" class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md bg-lab px-3.5 text-xs font-medium text-white hover:bg-lab/90">
                              ${ICONS.check("size-3.5")}
                              <span>Approve &amp; Verify</span>
                            </button>
                            <button type="button" data-review-uid="${escapeHtml(st.id)}" data-review-decision="Rejected" class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-3.5 text-xs font-medium text-destructive hover:bg-muted">
                              ${ICONS.x("size-3.5")}
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                        <div class="flex items-center justify-center rounded-lg border border-border bg-muted p-3">
                          ${
                            st.idCardImage && safeImageUrl(st.idCardImage)
                              ? `<img src="${escapeHtml(safeImageUrl(st.idCardImage))}" alt="College ID card for ${escapeHtml(st.name)}" class="id-card-preview-img rounded-sm border border-border bg-white" />`
                              : `<span class="text-xs text-muted-foreground">No ID image attached</span>`
                          }
                        </div>
                      </article>
                    `
                      )
                      .join("")}
                  </div>`
          }
        </section>
      `;
    } else if (activeTab === "spotlight" && canAccessSpotlight) {
      const siteSettings = auth.getSiteSettings ? auth.getSiteSettings() : {};
      const featuredSlug = String(siteSettings.featuredSlug || "").trim();
      const selectedList = Array.isArray(siteSettings.selectedSlugs)
        ? siteSettings.selectedSlugs
        : [];
      const selectedSet = new Set(selectedList);
      const publishedBuilds = auth.getAllProjects ? auth.getAllProjects() : [];

      panelHtml = `
        <section class="studio-surface-card rounded-xl border border-border bg-card p-6 sm:p-8">
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 class="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
                ${ICONS.star("size-4 text-copper")}
                <span>Homepage Spotlight &amp; Selected Builds</span>
              </h2>
              <p class="mt-1 text-xs text-muted-foreground">
                Choose the main featured <strong>Homepage Spotlight</strong> build and pin up to 6 builds to the <strong>Selected Builds</strong> showcase. Accessible to Developer Admins and approved Faculty.
              </p>
            </div>
            <span class="rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              ${selectedList.length} / 6 Selected
            </span>
          </div>

          ${
            spotlightMsg
              ? `<div role="status" class="mb-4 flex items-center gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 p-3 text-xs font-medium text-foreground">${ICONS.checkCircle("size-4 text-lab")}<span>${escapeHtml(spotlightMsg)}</span></div>`
              : ""
          }
          ${
            spotlightError
              ? `<div role="alert" class="mb-4 flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs font-medium text-destructive">${ICONS.alertCircle("size-4")}<span>${escapeHtml(spotlightError)}</span></div>`
              : ""
          }

          ${
            !canEditSpotlight
              ? `
                <div class="rounded-xl border border-copper/35 bg-copper-soft/40 p-5 text-sm">
                  <p class="font-semibold text-foreground">Faculty approval required</p>
                  <p class="mt-1 text-xs text-muted-foreground">
                    Your faculty account must be approved (and email verified in cloud mode) before modifying the Homepage Spotlight.
                  </p>
                </div>
              `
              : publishedBuilds.length === 0
                ? `
                  <div class="rounded-xl border border-dashed border-border p-8 text-center">
                    <p class="text-sm font-medium text-foreground">No published builds available yet</p>
                    <p class="mt-1 text-xs text-muted-foreground">Once student or faculty builds are approved, you can pin them to the Homepage Spotlight here.</p>
                  </div>
                `
                : `
                  <div class="space-y-3">
                    ${publishedBuilds
                      .map((p) => {
                        const isSpotlight = featuredSlug ? featuredSlug === p.slug : Boolean(p.featured);
                        const isSelected = selectedSet.has(p.slug);
                        return `
                          <article class="flex flex-col gap-3 rounded-xl border ${isSpotlight ? "border-lab/45 bg-lab-soft/20" : "border-border bg-background"} p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div class="min-w-0">
                              <div class="flex flex-wrap items-center gap-1.5">
                                <a href="project.html?slug=${encodeURIComponent(p.slug)}" class="font-heading text-sm font-semibold text-foreground hover:text-lab">${escapeHtml(p.title)}</a>
                                ${isSpotlight ? `<span class="rounded bg-lab-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-lab">Homepage Spotlight</span>` : ""}
                                ${isSelected ? `<span class="rounded bg-copper-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-copper">Selected Build</span>` : ""}
                              </div>
                              <p class="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                ${escapeHtml(p.domain)} · ${escapeHtml(p.primaryPlatform || "Custom")}${p.authorName ? ` · By ${escapeHtml(p.authorName)}` : ""}
                              </p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2 shrink-0">
                              <button type="button" data-profile-spotlight="${escapeHtml(p.slug)}" ${isSpotlight ? "disabled" : ""} class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border ${isSpotlight ? "border-lab/40 bg-lab text-white" : "border-border bg-card text-foreground hover:border-lab hover:text-lab"} px-3 text-xs font-medium disabled:opacity-80">
                                ${ICONS.star("size-3")}
                                <span>${isSpotlight ? "Current Spotlight" : "Set Spotlight"}</span>
                              </button>
                              <button type="button" data-profile-selected="${escapeHtml(p.slug)}" class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border ${isSelected ? "border-copper/40 bg-copper text-white" : "border-border bg-card text-foreground hover:border-copper hover:text-copper"} px-3 text-xs font-medium">
                                <span>${isSelected ? "Remove Selected" : "Pin to Selected"}</span>
                              </button>
                            </div>
                          </article>
                        `;
                      })
                      .join("")}
                  </div>
                `
          }
        </section>
      `;
    } else if (activeTab === "submissions") {
      panelHtml = `
        <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
          <section class="studio-surface-card rounded-xl border border-border bg-card p-6 lg:col-span-7 flex flex-col gap-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="font-heading text-lg font-bold text-foreground">Submit a Project</h2>
                <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Use our unified project registration form to choose between a <strong>Regular Project</strong> or a <strong>Commercialized Project</strong>. Your submission and approval status appear on the right.
                </p>
              </div>
              <a href="lab.html#submit" class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                ${ICONS.plusCircle("size-4")}
                <span>Submit a Project</span>
              </a>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="rounded-lg border border-border bg-background p-4 space-y-1">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-lab">Option 1</p>
                <p class="font-heading text-sm font-semibold text-foreground">Regular Project</p>
                <p class="text-xs text-muted-foreground">Academic, research, prototype, software, AI/ML, IoT, and robotics innovations.</p>
              </div>
              <div class="rounded-lg border border-border bg-background p-4 space-y-1">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-copper">Option 2</p>
                <p class="font-heading text-sm font-semibold text-foreground">Commercialized Project</p>
                <p class="text-xs text-muted-foreground">Marketable physical products, manufactured items, software products, and digital solutions.</p>
              </div>
            </div>
          </section>

          <div class="space-y-6 lg:col-span-5">
            <section class="studio-surface-card rounded-xl border border-border bg-card p-6">
              <h2 class="mb-4 font-heading text-lg font-bold text-foreground">Your Prototype Submissions (${mySubmittedBuilds.length})</h2>
              ${
                mySubmittedBuilds.length === 0
                  ? `<p class="text-sm text-muted-foreground">No builds submitted by you yet. Complete the dossier form on the left with project photos and tagged team members to publish one live.</p>`
                  : `<ul class="space-y-3">
                    ${mySubmittedBuilds
                      .map((b) => {
                        const isComm = b.projectType === "commercial";
                        const approvalStatus = b.trackingStatus || "Pending Review";
                        const approvalCls =
                          approvalStatus === "Approved" || approvalStatus === "Published"
                            ? "border border-lab/30 bg-lab-soft text-lab"
                            : approvalStatus === "Rejected"
                              ? "border border-destructive/35 bg-destructive/5 text-destructive"
                              : "border border-copper/30 bg-copper-soft text-copper";
                        const imgCount = Array.isArray(b.gallery) ? b.gallery.length : b.coverImage ? 1 : 0;
                        const prodBadge = isComm
                          ? `<span class="mt-1 inline-flex items-center gap-1 rounded-full border border-copper/30 bg-copper-soft px-2 py-0.5 font-mono text-[0.625rem] font-medium text-copper">Commercialized${b.product && b.product.priceInr > 0 ? ` · ${escapeHtml(formatPriceInr(b.product.priceInr))}` : " · Price on Request"}</span>`
                          : `<span class="mt-1 inline-flex items-center rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[0.625rem] font-medium text-foreground">Regular Project</span>`;
                        const statusBadge = `<span class="mt-1 inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[0.625rem] font-medium ${approvalCls}">${escapeHtml(approvalStatus)}</span>`;
                        return `
                      <li class="rounded-lg border border-border bg-background p-3.5">
                        <div class="flex items-start justify-between gap-2.5">
                          ${
                            b.coverImage && safeImageUrl(b.coverImage)
                              ? `<a href="project.html?slug=${encodeURIComponent(b.slug)}" class="size-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted"><img src="${escapeHtml(safeImageUrl(b.coverImage))}" alt="${escapeHtml(b.title)}" class="h-full w-full object-cover" /></a>`
                              : ""
                          }
                          <div class="min-w-0 flex-1">
                            <a href="project.html?slug=${encodeURIComponent(b.slug)}" class="block truncate font-heading text-sm font-semibold text-foreground hover:text-lab">${escapeHtml(b.title)}</a>
                            <p class="font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(b.domain)} · ${escapeHtml(b.primaryPlatform)}${imgCount ? ` · ${imgCount} photo${imgCount === 1 ? "" : "s"}` : ""}</p>
                            <div class="flex flex-wrap items-center gap-1.5">${prodBadge}${statusBadge}</div>
                          </div>
                          <button type="button" data-delete-build="${escapeHtml(b.slug)}" aria-label="Delete ${escapeHtml(b.title)}" class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-destructive">${ICONS.trash2("size-3.5")}</button>
                        </div>
                      </li>
                    `;
                      })
                      .join("")}
                  </ul>`
              }
            </section>

            <section class="studio-surface-card rounded-xl border border-border bg-card p-6">
              <div class="mb-3 flex items-center justify-between gap-2">
                <h2 class="font-heading text-lg font-bold text-foreground">Tagged Collaborations (${taggedCollaborations.length})</h2>
                <span class="rounded-full bg-lab-soft px-2 py-0.5 font-mono text-[0.625rem] font-medium text-lab">Team Member</span>
              </div>
              ${
                taggedCollaborations.length === 0
                  ? `<p class="text-sm text-muted-foreground">When a Project Lead tags your account while submitting a hardware build, it appears here automatically.</p>`
                  : `<ul class="space-y-2.5">
                    ${taggedCollaborations
                      .map((proj) => {
                        const myTeamEntry = Array.isArray(proj.team)
                          ? proj.team.find((m) => m && m.uid === (user.uid || user.id))
                          : null;
                        return `
                      <li class="rounded-lg border border-border bg-background p-3">
                        <a href="project.html?slug=${encodeURIComponent(proj.slug)}" class="block truncate font-heading text-sm font-semibold text-foreground hover:text-lab">${escapeHtml(proj.title)}</a>
                        <p class="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">Lead: ${escapeHtml(proj.authorName || (proj.team && proj.team[0] && proj.team[0].name) || "Student Lead")}${myTeamEntry && myTeamEntry.role ? ` · Your Role: ${escapeHtml(myTeamEntry.role)}` : ""}</p>
                      </li>
                    `;
                      })
                      .join("")}
                  </ul>`
              }
            </section>

            <section class="studio-surface-card rounded-xl border border-border bg-card p-6">
              <div class="mb-4 flex items-center justify-between gap-2">
                <h2 class="font-heading text-lg font-bold text-foreground">Product Orders (${productOrders.length})</h2>
                <a href="products.html" class="font-mono text-xs font-medium text-lab hover:underline">Marketplace &rarr;</a>
              </div>
              ${
                productOrders.length === 0
                  ? `<p class="text-sm text-muted-foreground">No commercial product orders placed yet. Browse <a href="products.html" class="font-medium text-lab underline underline-offset-4">Products</a> to reserve a unit.</p>`
                  : `<ul class="space-y-3">
                    ${productOrders
                      .map(
                        (ord) => `
                      <li class="rounded-lg border border-border bg-background p-3.5">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <p class="font-mono text-[0.6875rem] font-semibold text-lab">${escapeHtml(ord.id)} · ${escapeHtml(ord.sku || "")}</p>
                            <a href="project.html?slug=${encodeURIComponent(ord.slug)}" class="block truncate font-heading text-sm font-semibold text-foreground hover:text-lab">${escapeHtml(ord.productTitle)}</a>
                            <p class="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">Qty ${escapeHtml(String(ord.quantity))} · ${escapeHtml(formatPriceInr(ord.totalInr))}</p>
                          </div>
                          <button type="button" data-cancel-product-order="${escapeHtml(ord.id)}" class="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-sm border border-border px-2 text-xs text-muted-foreground hover:text-destructive">Cancel</button>
                        </div>
                      </li>
                    `
                      )
                      .join("")}
                  </ul>`
              }
            </section>
          </div>
        </div>
      `;
    } else if (activeTab === "bookings") {
      panelHtml = `
        <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
          <section class="studio-surface-card rounded-xl border border-border bg-card p-6 lg:col-span-6">
            <h2 class="mb-4 font-heading text-lg font-bold text-foreground">Reserve Bench Equipment</h2>
            <div id="profile-booking-mount"></div>
          </section>

          <section class="studio-surface-card rounded-xl border border-border bg-card p-6 lg:col-span-6">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 class="font-heading text-lg font-bold text-foreground">Active Bench Reservations (${bookings.length})</h2>
              <a href="lab.html#inventory" class="font-mono text-xs font-medium text-lab hover:underline">Parts &amp; Gear &rarr;</a>
            </div>
            ${
              bookings.length === 0
                ? `<p class="text-sm text-muted-foreground">No bench equipment reserved yet. Pick an instrument and 2-hour window on the left.</p>`
                : `<ul class="space-y-3">
                  ${bookings
                    .map((bk) => {
                      const isEditing = reschedulingBookingId === bk.id;
                      return `
                      <li class="rounded-lg border border-border bg-background p-3.5">
                        <div class="flex items-start justify-between gap-3">
                          <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                              <p class="font-heading text-sm font-semibold text-foreground">${escapeHtml(bk.toolName)}</p>
                              <span class="rounded-full border border-lab/30 bg-lab-soft px-2 py-0.5 font-mono text-[0.625rem] font-medium text-lab">${escapeHtml(bk.status || "Confirmed")}</span>
                            </div>
                            <p class="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(bk.date)} · ${escapeHtml(bk.slot)} · ${escapeHtml(bk.equipmentGroup)}</p>
                            <p class="mt-1 text-xs text-muted-foreground">${escapeHtml(bk.projectNote)}</p>
                          </div>
                          <div class="flex shrink-0 items-center gap-1.5">
                            <button type="button" data-resched-btn="${escapeHtml(bk.id)}" class="inline-flex h-7 cursor-pointer items-center rounded-sm border border-border bg-card px-2 text-xs text-foreground hover:border-lab/45 hover:text-lab">Reschedule</button>
                            <button type="button" data-cancel-booking="${escapeHtml(bk.id)}" class="inline-flex h-7 cursor-pointer items-center rounded-sm border border-border bg-card px-2 text-xs text-muted-foreground hover:text-destructive">Cancel</button>
                          </div>
                        </div>
                        ${
                          isEditing
                            ? `
                          <form data-resched-form="${escapeHtml(bk.id)}" class="mt-3 grid gap-2 border-t border-border pt-3 sm:grid-cols-3">
                            <input name="date" type="date" required value="${escapeHtml(bk.date)}" class="h-8 rounded-md border border-input bg-card px-2 font-mono text-xs" />
                            <select name="slot" class="h-8 rounded-md border border-input bg-card px-2 font-mono text-xs">
                              ${TIME_SLOTS.map((s) => `<option value="${escapeHtml(s)}" ${s === bk.slot ? "selected" : ""}>${escapeHtml(s)}</option>`).join("")}
                            </select>
                            <div class="flex items-center gap-1.5">
                              <button type="submit" class="inline-flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md bg-lab px-2.5 text-xs font-medium text-white hover:bg-lab/90">Save</button>
                              <button type="button" data-resched-cancel class="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-card px-2.5 text-xs">Back</button>
                            </div>
                          </form>
                        `
                            : ""
                        }
                      </li>
                    `;
                    })
                    .join("")}
                </ul>`
            }
          </section>
        </div>
      `;
    } else if (activeTab === "saved") {
      const sq = savedQuery.trim().toLowerCase();
      const filteredSaved = !sq
        ? savedProjects
        : savedProjects.filter((p) =>
            `${p.title} ${p.domain} ${p.primaryPlatform} ${p.tagline}`
              .toLowerCase()
              .includes(sq)
          );

      panelHtml = `
        <section class="studio-surface-card rounded-xl border border-border bg-card p-6 flex flex-col gap-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="font-heading text-lg font-bold text-foreground">Bookmarked Reference Builds (${savedProjects.length})</h2>
              <p class="text-xs text-muted-foreground">Saved schematics, KiCad projects, and enclosure CAD files from the IEDC hardware archive.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              ${
                savedProjects.length > 0
                  ? `<input id="saved-filter-input" type="search" value="${escapeHtml(savedQuery)}" placeholder="Filter saved builds…" aria-label="Filter saved builds" class="h-9 w-52 rounded-md border border-input bg-background px-3 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />`
                  : ""
              }
              <a href="index.html#works" class="inline-flex min-h-9 items-center rounded-md border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted">Browse Works Archive</a>
            </div>
          </div>

          ${
            savedProjects.length === 0
              ? `<p class="rounded-lg border border-dashed border-border bg-background/80 p-8 text-center text-sm text-muted-foreground">No saved builds yet. Use <strong>Save for Future Build</strong> on any peer project card or dossier page to bookmark it for your next lab build.</p>`
              : filteredSaved.length === 0
                ? `<p class="rounded-lg border border-dashed border-border bg-background/80 p-8 text-center text-xs text-muted-foreground">No saved builds matched “${escapeHtml(savedQuery)}”.</p>`
                : `<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                ${filteredSaved
                  .map((p) => {
                    const noteVal = savedNotes[p.slug] || "";
                    const isMine =
                      user && p.authorUid && p.authorUid === (user.uid || user.id);
                    const authorLabel = p.authorName || (p.team && p.team[0] && p.team[0].name) || "IEDC Builder";
                    return `
                  <article class="profile-interactive-card flex flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4">
                    <div class="space-y-2.5">
                      <div class="flex items-start gap-3">
                        ${
                          p.coverImage && safeImageUrl(p.coverImage)
                            ? `<a href="project.html?slug=${encodeURIComponent(p.slug)}" class="size-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted"><img src="${escapeHtml(safeImageUrl(p.coverImage))}" alt="${escapeHtml(p.title)}" class="h-full w-full object-cover" /></a>`
                            : ""
                        }
                        <div class="min-w-0 flex-1">
                          <div class="flex flex-wrap items-center justify-between gap-1 font-mono text-[0.6875rem] text-muted-foreground">
                            <span class="text-lab">${escapeHtml(p.domain)}</span>
                            <span class="rounded border border-border px-1.5 py-0.5 text-[10px]">${isMine ? "Yours" : "Peer Build"}</span>
                          </div>
                          <a href="project.html?slug=${encodeURIComponent(p.slug)}" class="mt-1 block truncate font-heading text-base font-semibold text-foreground hover:text-lab">${escapeHtml(p.title)}</a>
                          <p class="truncate font-mono text-[10px] text-muted-foreground">By ${escapeHtml(authorLabel)} · ${escapeHtml(p.year)}</p>
                        </div>
                      </div>
                      <p class="line-clamp-2 text-xs text-muted-foreground">${escapeHtml(p.tagline)}</p>
                      <div class="space-y-1 rounded-md border border-border/80 bg-card p-2">
                        <label class="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Future Build Note</label>
                        <div class="flex items-center gap-1.5">
                          <input type="text" data-future-note-input="${escapeHtml(p.slug)}" value="${escapeHtml(noteVal)}" placeholder="Parts or changes for your build…" class="h-7 min-w-0 flex-1 rounded-sm border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:border-ring" />
                          <button type="button" data-save-future-note="${escapeHtml(p.slug)}" class="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-sm bg-lab px-2 text-[11px] font-medium text-white hover:bg-lab/90">Save</button>
                        </div>
                      </div>
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <span class="truncate font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(p.primaryPlatform)}</span>
                      <div class="flex shrink-0 items-center gap-1.5">
                        <button type="button" data-unsave-slug="${escapeHtml(p.slug)}" class="inline-flex h-7 cursor-pointer items-center rounded-sm border border-border px-2 text-xs text-muted-foreground hover:text-destructive">Remove</button>
                        <a href="lab.html#inventory" class="inline-flex h-7 items-center rounded-sm border border-border px-2 text-xs font-medium text-foreground hover:bg-muted">Inventory</a>
                        <a href="project.html?slug=${encodeURIComponent(p.slug)}" class="inline-flex h-7 items-center rounded-sm bg-lab px-2.5 text-xs font-medium text-white hover:bg-lab/90">Inspect</a>
                      </div>
                    </div>
                  </article>
                `;
                  })
                  .join("")}
              </div>`
          }
        </section>
      `;
    } else if (activeTab === "settings") {
      const idStatus = user.idVerificationStatus || "Not Submitted";
      const idMeta = getIdStatusMeta(idStatus);
      panelHtml = `
        <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
          <section class="studio-surface-card rounded-xl border border-border bg-card p-6 sm:p-8 lg:col-span-7">
            <h2 class="mb-5 flex items-center gap-2 font-heading text-lg font-bold text-foreground">
              ${ICONS.settings("size-4 text-lab")}
              <span>Member Profile &amp; Lab Preferences</span>
            </h2>
            ${
              settingsMsg
                ? `<div role="status" class="mb-4 flex items-center gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 p-3 text-xs font-medium text-foreground">${ICONS.checkCircle("size-4 text-lab")}<span>${escapeHtml(settingsMsg)}</span></div>`
                : ""
            }
            ${(() => {
              const draft = pendingProfileDraft || {};
              const previewAvatar = pendingProfileAvatar !== null ? pendingProfileAvatar : user.avatarImage;
              const nameVal = draft.name !== undefined ? draft.name : user.name;
              const roleVal = draft.role !== undefined ? draft.role : user.role;
              const deptVal = draft.department !== undefined ? draft.department : user.department;
              const batchVal = draft.batchYear !== undefined ? draft.batchYear : user.batchYear;
              const githubVal = draft.githubUrl !== undefined ? draft.githubUrl : (user.githubUrl || "");
              const focusVal = draft.focus !== undefined ? draft.focus : user.focus;
              return `
            <div class="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-background p-4">
              ${
                previewAvatar && safeImageUrl(previewAvatar)
                  ? `<img src="${escapeHtml(safeImageUrl(previewAvatar))}" alt="${escapeHtml(nameVal)}" class="size-14 shrink-0 rounded-lg border border-lab/30 object-cover" />`
                  : `<div aria-hidden="true" class="flex size-14 shrink-0 items-center justify-center rounded-lg border border-lab/30 bg-lab-soft font-heading text-xl font-bold text-lab">${escapeHtml(getInitials(nameVal))}</div>`
              }
              <div class="min-w-0 flex-1 space-y-2">
                <div>
                  <p class="text-sm font-semibold text-foreground">Profile Picture</p>
                  <p class="text-xs text-muted-foreground">Upload a square or portrait photo (JPEG, PNG, or WebP). Saved when you click Save Profile Changes.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <label for="profile-avatar-input" class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                    <span>${previewAvatar ? "Change Photo" : "Upload Photo"}</span>
                  </label>
                  <input id="profile-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" />
                  ${
                    previewAvatar
                      ? `<button type="button" id="profile-avatar-remove-btn" class="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:text-destructive">Remove</button>`
                      : ""
                  }
                </div>
              </div>
            </div>
            <form id="profile-settings-form" class="space-y-4">
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <label for="set-name" class="block text-sm font-medium text-foreground">Full Name</label>
                  <input id="set-name" name="name" required value="${escapeHtml(nameVal)}" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
                <div class="space-y-1.5">
                  <label for="set-role" class="block text-sm font-medium text-foreground">Lab Role</label>
                  <input id="set-role" name="role" value="${escapeHtml(roleVal)}" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <label for="set-dept" class="block text-sm font-medium text-foreground">Department</label>
                  <select id="set-dept" name="department" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                    ${(() => {
                      const list = (window.IEDC && Array.isArray(window.IEDC.IEM_DEPARTMENTS)) ? window.IEDC.IEM_DEPARTMENTS : [];
                      const cur = String(deptVal || "").trim();
                      const options = cur && !list.includes(cur) ? [cur, ...list] : list;
                      return options.map((d) => `<option value="${escapeHtml(d)}" ${d === cur ? "selected" : ""}>${escapeHtml(d)}</option>`).join("");
                    })()}
                  </select>
                </div>
                <div class="space-y-1.5">
                  <label for="set-batch" class="block text-sm font-medium text-foreground">Batch Year</label>
                  <input id="set-batch" name="batchYear" type="number" value="${escapeHtml(batchVal)}" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
              </div>
              <div class="space-y-1.5">
                <label for="set-github" class="block text-sm font-medium text-foreground">GitHub Profile URL</label>
                <input id="set-github" name="githubUrl" type="url" value="${escapeHtml(githubVal)}" placeholder="https://github.com/…" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <div class="space-y-1.5">
                <label for="set-focus" class="block text-sm font-medium text-foreground">Primary Hardware Focus</label>
                <input id="set-focus" name="focus" value="${escapeHtml(focusVal)}" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <button type="submit" ${isSavingProfile ? "disabled" : ""} class="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-lab disabled:opacity-60">
                ${isSavingProfile ? "Saving Profile…" : "Save Profile Changes"}
              </button>
            </form>
              `;
            })()}
          </section>

          <section class="studio-surface-card rounded-xl border border-border bg-card p-6 sm:p-8 lg:col-span-5 flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 font-heading text-lg font-bold text-foreground">
                ${ICONS.shieldCheck("size-4 text-lab")}
                <span>Clearance &amp; ID Verification</span>
              </h2>
              <span class="rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium ${isFaculty || isAdmin ? "border border-lab/30 bg-lab-soft text-lab" : idMeta.cls}">
                ${isAdmin ? "Developer Admin" : isFaculty ? (user.facultyApproved ? "Approved Faculty" : "Faculty Account") : escapeHtml(idMeta.label)}
              </span>
            </div>

            ${
              user.collegeIdNumber
                ? `<p class="font-mono text-xs text-foreground">ID / Roll No: <strong>${escapeHtml(user.collegeIdNumber)}</strong></p>`
                : ""
            }
            ${
              user.idCardImage && safeImageUrl(user.idCardImage)
                ? `
              <div class="overflow-hidden rounded-lg border border-border bg-muted p-2.5">
                <img src="${escapeHtml(safeImageUrl(user.idCardImage))}" alt="Uploaded college ID card" class="mx-auto max-h-48 rounded-sm border border-border bg-white object-contain" />
              </div>
            `
                : ""
            }
            ${isFaculty ? `<p class="text-xs text-muted-foreground">Faculty accounts verify via official institution email.</p>` : renderIdFormHtml(user, false)}
          </section>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="flex flex-col gap-6">
        <!-- Dashboard Title & Quick Actions Header -->
        <section aria-label="Workbench overview header" class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div class="flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-3">
              <h1 class="font-heading text-[clamp(1.75rem,3vw,2.35rem)] leading-tight font-bold tracking-[-0.02em] text-foreground">
                ${isAdmin ? "Developer Admin Workbench" : isFaculty ? "Faculty Workbench" : "Student Workbench"}
              </h1>
              <span role="status" class="inline-flex items-center gap-1.5 rounded-full border border-lab/30 bg-lab-soft px-2.5 py-1 font-mono text-[0.6875rem] font-medium text-lab">
                <span aria-hidden="true" class="bp-pulse-node inline-block size-2 rounded-full bg-lab"></span>
                <span>Lab Operational</span>
              </span>
              ${
                isAdmin
                  ? `<span class="inline-flex items-center gap-1.5 rounded-full border border-copper/35 bg-copper-soft px-2.5 py-1 font-mono text-[0.6875rem] font-medium text-copper">Developer Admin</span>`
                  : ""
              }
            </div>
            <p class="text-sm text-muted-foreground">
              Welcome back, ${escapeHtml(user.name)} · ${escapeHtml(user.department || "ECE")} ’${escapeHtml(String(user.batchYear || 2027).slice(-2))} · ${escapeHtml(siteConfig.location)}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            ${
              isAdmin
                ? `<a href="admin.html" class="hero-cta-btn inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-copper/40 bg-copper-soft px-4 py-2 text-xs font-medium text-copper shadow-2xs transition-colors hover:bg-card">${ICONS.shieldCheck("size-4")}<span>Admin Control Panel</span></a>`
                : ""
            }
            <button type="button" id="wb-quick-book" class="hero-cta-btn inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-2xs transition-colors hover:border-lab/40 hover:text-lab">
              ${ICONS.calendarCheck("size-4 text-lab")}
              <span>Reserve Bench Slot</span>
            </button>
            <button type="button" id="wb-quick-submit" class="hero-cta-btn inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-lab">
              ${ICONS.plusCircle("size-4")}
              <span>Submit New Prototype</span>
            </button>
          </div>
        </section>

        <!-- Glanceable 4-Card Metrics Strip -->
        <section id="profile-metrics-strip" aria-label="Lab activity metrics" class="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button type="button" data-goto-tab="bookings" class="studio-surface-card profile-metric-card flex h-full cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-xs text-muted-foreground">Active Bench Bookings</span>
              ${ICONS.calendarCheck("size-4 text-lab")}
            </div>
            <div class="flex items-baseline gap-2">
              <span data-wb-counter="${bookings.length}" class="font-heading text-2xl font-bold tabular-nums text-foreground">${bookings.length}</span>
              <span class="text-xs text-muted-foreground">${bookings.length === 1 ? "upcoming slot" : "upcoming slots"}</span>
            </div>
            <p class="truncate font-mono text-xs tabular-nums text-lab">
              ${nextBooking ? `Next: ${escapeHtml(nextBooking.toolName)} · ${escapeHtml(nextBooking.slot.split(" ")[0])}` : "Reserve a 2-hour slot"}
            </p>
          </button>

          <button type="button" data-goto-tab="submissions" class="studio-surface-card profile-metric-card flex h-full cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-xs text-muted-foreground">Prototype Submissions</span>
              ${ICONS.circuitBoard("size-4 text-lab")}
            </div>
            <div class="flex items-baseline gap-2">
              <span data-wb-counter="${mySubmittedBuilds.length}" class="font-heading text-2xl font-bold tabular-nums text-foreground">${mySubmittedBuilds.length}</span>
              <span class="text-xs text-muted-foreground">${mySubmittedBuilds.length === 1 ? "hardware build" : "hardware builds"}</span>
            </div>
            <p class="truncate font-mono text-xs tabular-nums text-muted-foreground">
              ${commercialCount} Commercial · ${academicCount} Academic
            </p>
          </button>

          <a href="lab.html#inventory" class="studio-surface-card profile-metric-card flex h-full flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-xs text-muted-foreground">Checked-Out Lab Gear</span>
              ${ICONS.wrench("size-4 text-lab")}
            </div>
            <div class="flex items-baseline gap-2">
              <span data-wb-counter="${componentRequests.length}" class="font-heading text-2xl font-bold tabular-nums text-foreground">${componentRequests.length}</span>
              <span class="text-xs text-muted-foreground">${componentRequests.length === 1 ? "requested item" : "instruments / parts"}</span>
            </div>
            <p class="truncate font-mono text-xs tabular-nums text-muted-foreground">
              ${nextReq ? (nextReq.returnDate ? `Due ${escapeHtml(nextReq.returnDate)}` : `${escapeHtml(nextReq.status || "Pending")} · Locker B`) : "Request parts at Locker B"}
            </p>
          </a>

          <button type="button" data-goto-tab="saved" class="studio-surface-card profile-metric-card flex h-full cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-xs text-muted-foreground">Bookmarked Builds</span>
              ${ICONS.bookmark("size-4 text-lab", true)}
            </div>
            <div class="flex items-baseline gap-2">
              <span data-wb-counter="${savedProjects.length}" class="font-heading text-2xl font-bold tabular-nums text-foreground">${savedProjects.length}</span>
              <span class="text-xs text-muted-foreground">${savedProjects.length === 1 ? "reference project" : "reference projects"}</span>
            </div>
            <p class="font-mono text-xs text-muted-foreground">From Works Archive</p>
          </button>
        </section>

        <!-- Segmented Workbench Navigation Tabs -->
        <div class="flex flex-col gap-6">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="tablist" aria-label="Workbench sections" class="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary/70 p-1">
              ${tabDefs
                .map((t) => {
                  const sel = t.id === activeTab;
                  return `
                    <button
                      type="button"
                      role="tab"
                      aria-selected="${sel ? "true" : "false"}"
                      tabindex="${sel ? "0" : "-1"}"
                      data-profile-tab="${t.id}"
                      class="inline-flex min-h-9 cursor-pointer items-center rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        sel
                          ? "border-border bg-card text-foreground shadow-2xs"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }"
                    >${escapeHtml(t.label)}</button>
                  `;
                })
                .join("")}
            </div>
          </div>

          <div id="profile-tab-panel" role="tabpanel">${panelHtml}</div>
        </div>
      </div>
    `;

    // GSAP Motion: Initial entrance counters, makerspace bars, and swap polish
    if (window.gsap && !window.IEDCMotion?.isReducedMotion()) {
      const gsap = window.gsap;
      if (!render._mounted) {
        const cards = root.querySelectorAll(".profile-metric-card");
        if (cards.length) {
          gsap.from(cards, {
            y: 12,
            opacity: 0,
            duration: 0.4,
            stagger: 0.055,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        }
        root.querySelectorAll("[data-wb-counter]").forEach((el) => {
          const target = Number.parseInt(el.getAttribute("data-wb-counter") || "0", 10);
          if (!Number.isFinite(target) || target <= 0) return;
          const proxy = { v: 0 };
          gsap.to(proxy, {
            v: target,
            duration: 0.72,
            ease: "power2.out",
            onUpdate() {
              el.textContent = String(Math.round(proxy.v));
            },
            onComplete() {
              el.textContent = String(target);
            },
          });
        });
      }
      root.querySelectorAll("[data-lab-bar-ratio]").forEach((bar) => {
        const targetRatio = Number.parseFloat(bar.getAttribute("data-lab-bar-ratio") || "1");
        gsap.fromTo(
          bar,
          { scaleX: 0.08 },
          { scaleX: targetRatio, duration: 0.65, ease: "power3.out" }
        );
      });
    }

    if (render._mounted && window.IEDCMotion) {
      const panelEl = document.getElementById("profile-tab-panel");
      if (panelEl) window.IEDCMotion.animateSwap(panelEl, { y: 8, duration: 0.28 });
    }
    if (window.IEDCMotion) {
      window.IEDCMotion.bindTactile(root);
      window.IEDCMotion.refreshScroll();
    }
    render._mounted = true;

    // Bind Workbench Header Actions
    const quickBookBtn = document.getElementById("wb-quick-book");
    if (quickBookBtn) {
      quickBookBtn.addEventListener("click", () => switchTab("bookings"));
    }
    const quickSubmitBtn = document.getElementById("wb-quick-submit");
    if (quickSubmitBtn) {
      quickSubmitBtn.addEventListener("click", () => switchTab("submissions"));
    }

    // Bind Tab Switchers + Keyboard Arrows
    const tabBtns = Array.from(root.querySelectorAll("[data-profile-tab]"));
    tabBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        switchTab(btn.getAttribute("data-profile-tab") || "overview");
      });
      btn.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabBtns.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabBtns.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          const nextId = tabBtns[nextIdx].getAttribute("data-profile-tab") || "overview";
          const safeNextId =
            typeof CSS !== "undefined" && typeof CSS.escape === "function"
              ? CSS.escape(nextId)
              : nextId.replace(/["\\]/g, "\\$&");
          switchTab(nextId, `[data-profile-tab="${safeNextId}"]`);
        }
      });
    });

    root.querySelectorAll("[data-goto-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.getAttribute("data-goto-tab") || "overview");
      });
    });

    const editProfileBtn = document.getElementById("overview-edit-profile-btn");
    if (editProfileBtn) {
      editProfileBtn.addEventListener("click", () => switchTab("settings", "#set-name"));
    }

    const signOutBtn = document.getElementById("overview-signout-btn");
    if (signOutBtn) {
      signOutBtn.addEventListener("click", async () => {
        await auth.signOut();
        renderHeader(null);
        render();
      });
    }

    const openIdModalBtn = document.getElementById("open-id-modal-btn");
    if (openIdModalBtn) {
      openIdModalBtn.addEventListener("click", () => openIdPreviewModal(user));
    }

    const toggleInlineIdBtn = document.getElementById("toggle-inline-id-btn");
    if (toggleInlineIdBtn) {
      toggleInlineIdBtn.addEventListener("click", () => {
        showInlineIdForm = !showInlineIdForm;
        render();
      });
    }

    // Bind Saved Builds Tab Filter & Removal
    const savedFilterInput = document.getElementById("saved-filter-input");
    if (savedFilterInput) {
      savedFilterInput.addEventListener("input", (e) => {
        savedQuery = e.target.value || "";
        const caret = savedFilterInput.selectionStart || savedQuery.length;
        render();
        const nextInput = document.getElementById("saved-filter-input");
        if (nextInput) {
          nextInput.focus();
          try {
            nextInput.setSelectionRange(caret, caret);
          } catch {
            // Ignore selection errors
          }
        }
      });
    }

    root.querySelectorAll("[data-unsave-slug]").forEach((btn) => {
      btn.addEventListener("click", () => {
        auth.toggleSavedBuild(btn.getAttribute("data-unsave-slug") || "");
        renderHeader(null);
        render();
      });
    });

    root.querySelectorAll("[data-save-future-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-save-future-note") || "";
        const safeSlug =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(slug)
            : slug.replace(/["\\]/g, "\\$&");
        const inputEl = root.querySelector(`[data-future-note-input="${safeSlug}"]`);
        if (inputEl && auth.setSavedNote) {
          auth.setSavedNote(slug, inputEl.value || "");
          render();
        }
      });
    });

    root.querySelectorAll("[data-future-note-input]").forEach((inputEl) => {
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const slug = inputEl.getAttribute("data-future-note-input") || "";
          if (auth.setSavedNote) {
            auth.setSavedNote(slug, inputEl.value || "");
            render();
          }
        }
      });
    });

    root.querySelectorAll("[data-delete-build]").forEach((btn) => {
      btn.addEventListener("click", () => {
        auth.deleteSubmittedBuild(btn.getAttribute("data-delete-build") || "");
        render();
      });
    });

    root.querySelectorAll("[data-cancel-booking]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await auth.cancelBenchBooking(
          btn.getAttribute("data-cancel-booking") || ""
        );
        render();
      });
    });

    root.querySelectorAll("[data-resched-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-resched-btn");
        reschedulingBookingId = reschedulingBookingId === id ? null : id;
        render();
      });
    });

    root.querySelectorAll("[data-resched-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        reschedulingBookingId = null;
        render();
      });
    });

    root.querySelectorAll("[data-resched-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = form.getAttribute("data-resched-form") || "";
        const fd = new FormData(form);
        if (auth.rescheduleBenchBooking) {
          await auth.rescheduleBenchBooking(id, fd.get("date"), fd.get("slot"));
        }
        reschedulingBookingId = null;
        render();
      });
    });

    root.querySelectorAll("[data-cancel-product-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (auth.cancelProductOrder) {
          auth.cancelProductOrder(
            btn.getAttribute("data-cancel-product-order") || ""
          );
          render();
        }
      });
    });

    if (activeTab === "submissions") {
      initBuildSubmissionForm("profile-submit-mount", {
        onSuccess: () => render(),
      });
    }

    if (activeTab === "bookings") {
      initBenchBookingForm("profile-booking-mount", {
        onSuccess: () => render(),
      });
    }

    // Faculty Verification & Queue Actions
    const resendVerifyBtn = document.getElementById("faculty-resend-verify-btn");
    if (resendVerifyBtn && auth.resendVerificationEmail) {
      resendVerifyBtn.addEventListener("click", async () => {
        verifyMsg = "";
        verifyErr = "";
        const res = await auth.resendVerificationEmail();
        if (res.ok) verifyMsg = res.message;
        else verifyErr = res.error;
        render();
      });
    }

    const refreshVerifyBtn = document.getElementById("faculty-refresh-verify-btn");
    if (refreshVerifyBtn && auth.refreshAuthSession) {
      refreshVerifyBtn.addEventListener("click", async () => {
        verifyMsg = "";
        verifyErr = "";
        const res = await auth.refreshAuthSession();
        if (!res.ok) {
          verifyErr = res.error;
        } else if (res.emailVerified) {
          verifyMsg = "Official faculty email verified.";
          reviewState.loadedForUid = "";
        } else {
          verifyErr =
            "Email is not marked verified yet. Open the link in your official inbox and try again.";
        }
        render();
      });
    }

    const refreshReviewsBtn = document.getElementById("refresh-reviews-btn");
    if (refreshReviewsBtn) {
      refreshReviewsBtn.addEventListener("click", () => {
        reviewState.actionMsg = "";
        loadPendingReviews(user.uid || user.id);
      });
    }

    root.querySelectorAll("[data-review-uid]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const studentUid = btn.getAttribute("data-review-uid") || "";
        const decision = btn.getAttribute("data-review-decision") || "Rejected";
        const noteEl = document.getElementById(`review-note-${studentUid}`);
        const note = noteEl ? noteEl.value : "";
        const res = await auth.reviewStudentIdVerification(studentUid, {
          decision,
          note,
        });
        if (!res.ok) {
          reviewState.error = res.error;
          render();
          return;
        }
        reviewState.students = reviewState.students.filter(
          (s) => (s.id || s.uid) !== studentUid
        );
        reviewState.actionMsg =
          decision === "Verified"
            ? "Student College ID verified and bench clearance upgraded."
            : "Student College ID marked for resubmission.";
        render();
      });
    });

    // College ID Card Upload & Submission
    const profileIdNumEl = document.getElementById("profile-id-number");
    if (profileIdNumEl) {
      profileIdNumEl.addEventListener("input", () => {
        pendingIdNumber = profileIdNumEl.value || "";
      });
    }

    const profileIdFileEl = document.getElementById("profile-id-file");
    if (profileIdFileEl) {
      profileIdFileEl.addEventListener("change", async (e) => {
        const curNumEl = document.getElementById("profile-id-number");
        if (curNumEl) pendingIdNumber = curNumEl.value || "";
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        idFormError = "";
        idFormSuccess = "";
        const res = await auth.compressIdCardImage(file);
        if (!res.ok) {
          idFormError = res.error || "Invalid ID card image.";
          pendingIdUpload = { dataUrl: "", fileName: "", byteSize: 0 };
        } else {
          pendingIdUpload = {
            dataUrl: res.dataUrl,
            fileName: file.name || "college-id.jpg",
            byteSize: res.byteSize,
          };
        }
        render();
      });
    }

    const profileIdForm = document.getElementById("profile-id-form");
    if (profileIdForm) {
      profileIdForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (idSubmitting) return;
        const numInput = document.getElementById("profile-id-number");
        const idNum = String(numInput ? numInput.value : pendingIdNumber).trim();
        pendingIdNumber = idNum;
        idFormError = "";
        idFormSuccess = "";

        if (idNum.length < 2) {
          idFormError = "Enter your College ID / Roll Number.";
          render();
          return;
        }
        if (!pendingIdUpload.dataUrl) {
          idFormError = "Choose your College ID card photo before submitting.";
          render();
          return;
        }

        idSubmitting = true;
        render();
        const res = await auth.submitIdVerification({
          collegeIdNumber: idNum,
          idCardImage: pendingIdUpload.dataUrl,
        });
        idSubmitting = false;

        if (!res.ok) {
          idFormError = res.error || "Unable to submit College ID.";
        } else {
          pendingIdNumber = "";
          pendingIdUpload = { dataUrl: "", fileName: "", byteSize: 0 };
          showInlineIdForm = false;
          idFormSuccess = "College ID submitted for coordinator review.";
        }
        render();
      });
    }

    function captureProfileDraft() {
      const form = document.getElementById("profile-settings-form");
      if (!form) return;
      const fd = new FormData(form);
      pendingProfileDraft = {
        name: String(fd.get("name") || ""),
        role: String(fd.get("role") || ""),
        department: String(fd.get("department") || ""),
        batchYear: String(fd.get("batchYear") || ""),
        githubUrl: String(fd.get("githubUrl") || ""),
        focus: String(fd.get("focus") || ""),
      };
    }

    // Profile Avatar Upload & Remove (staged locally until Save Profile Changes)
    const avatarInput = document.getElementById("profile-avatar-input");
    if (avatarInput && auth.compressAvatarImage) {
      avatarInput.addEventListener("change", async () => {
        const file = avatarInput.files && avatarInput.files[0];
        if (!file) return;
        captureProfileDraft();
        const compressed = await auth.compressAvatarImage(file);
        if (!compressed || !compressed.ok) {
          settingsMsg = (compressed && compressed.error) || "Could not process profile picture.";
          render();
          return;
        }
        pendingProfileAvatar = compressed.dataUrl;
        settingsMsg = "Photo staged. Click 'Save Profile Changes' to save all changes.";
        render();
      });
    }

    const avatarRemoveBtn = document.getElementById("profile-avatar-remove-btn");
    if (avatarRemoveBtn) {
      avatarRemoveBtn.addEventListener("click", () => {
        captureProfileDraft();
        pendingProfileAvatar = "";
        settingsMsg = "Photo removal staged. Click 'Save Profile Changes' to save all changes.";
        render();
      });
    }

    // Profile Settings Form — sends 1 final backend request for all changes
    const settingsForm = document.getElementById("profile-settings-form");
    if (settingsForm) {
      settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSavingProfile) return;
        const fd = new FormData(settingsForm);
        const name = String(fd.get("name") || "").trim();
        if (!name) return;

        const patch = {
          name,
          role: String(fd.get("role") || "").trim() || "Student Builder",
          department: String(fd.get("department") || "").trim() || "ECE",
          batchYear: Number(fd.get("batchYear")) || 2027,
          githubUrl: String(fd.get("githubUrl") || "").trim() || undefined,
          focus: String(fd.get("focus") || "").trim(),
        };
        if (pendingProfileAvatar !== null) {
          patch.avatarImage = pendingProfileAvatar;
        }

        isSavingProfile = true;
        render();

        const res = await auth.updateProfile(patch);
        isSavingProfile = false;
        if (res && res.ok !== false) {
          pendingProfileAvatar = null;
          pendingProfileDraft = null;
          settingsMsg = "Lab member profile updated.";
        } else {
          settingsMsg = (res && res.error) || "Unable to update profile.";
        }
        renderHeader(null);
        render();
      });
    }

    root.querySelectorAll("[data-profile-spotlight]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-profile-spotlight") || "";
        if (!slug || !auth.updateSiteSettings) return;
        spotlightError = "";
        spotlightMsg = "";
        const res = await auth.updateSiteSettings({ featuredSlug: slug });
        if (res && res.ok) {
          spotlightMsg = `Homepage Spotlight updated to ${slug}.`;
        } else {
          spotlightError = (res && res.error) || "Unable to update Homepage Spotlight.";
        }
        render();
      });
    });

    root.querySelectorAll("[data-profile-selected]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-profile-selected") || "";
        if (!slug || !auth.updateSiteSettings || !auth.getSiteSettings) return;
        spotlightError = "";
        spotlightMsg = "";
        const curSettings = auth.getSiteSettings();
        const curList = Array.isArray(curSettings.selectedSlugs)
          ? curSettings.selectedSlugs.slice()
          : [];
        const exists = curList.includes(slug);
        if (!exists && curList.length >= 6) {
          spotlightError = "You can pin up to 6 builds in Selected Builds. Remove one first.";
          render();
          return;
        }
        const nextList = exists
          ? curList.filter((s) => s !== slug)
          : [...curList, slug];
        const res = await auth.updateSiteSettings({ selectedSlugs: nextList });
        if (res && res.ok) {
          spotlightMsg = exists
            ? `Removed ${slug} from Selected Builds.`
            : `Pinned ${slug} to homepage Selected Builds.`;
        } else {
          spotlightError = (res && res.error) || "Unable to update Selected Builds.";
        }
        render();
      });
    });
  }

  async function loadPendingReviews(uid) {
    if (!auth.listPendingStudentVerifications) return;
    reviewState.loading = true;
    reviewState.error = "";
    reviewState.needsEmailVerification = false;
    reviewState.needsApproval = false;
    reviewState.loadedForUid = uid;
    render();

    let res;
    try {
      res = await Promise.race([
        auth.listPendingStudentVerifications(),
        new Promise((_, reject) =>
          window.setTimeout(
            () => reject(new Error("Timed out loading pending student ID reviews.")),
            10000
          )
        ),
      ]);
    } catch (err) {
      res = { ok: false, error: (err && err.message) || "Unable to load pending ID reviews." };
    }
    reviewState.loading = false;
    if (!res.ok) {
      reviewState.error = res.error || "Unable to load pending ID reviews.";
      reviewState.needsEmailVerification = Boolean(res.needsEmailVerification);
      reviewState.needsApproval = Boolean(res.needsApproval);
      reviewState.students = [];
    } else {
      reviewState.students = res.students || [];
    }
    render();
  }

  function render() {
    if (auth.isReady && !auth.isReady()) {
      root.innerHTML = `
        <div class="studio-surface-card rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">
          Connecting to your Firebase lab workbench…
        </div>
      `;
      return;
    }
    const user = auth.getUser();
    if (!user) {
      renderSignedOut();
    } else {
      renderSignedIn(user);
    }
  }

  auth.subscribe(() => {
    renderHeader(null);
    render();
  });

  render();
})();
