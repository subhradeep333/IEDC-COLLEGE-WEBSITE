(function () {
  const {
    HARDWARE_PROJECTS,
    siteConfig,
    escapeHtml,
    safeImageUrl,
    formatPriceInr,
    ICONS,
    renderHeader,
    renderFooter,
  } = window.IEDC;
  const auth = window.IEDCAuth;

  renderHeader("admin");
  renderFooter();

  let unsubAdminRealtime = null;

  function stopAdminRealtime() {
    if (typeof unsubAdminRealtime === "function") {
      unsubAdminRealtime();
      unsubAdminRealtime = null;
    }
  }

  if (auth) {
    auth.subscribe(() => {
      renderHeader("admin");
      const u = auth.getUser();
      const uid = u ? u.uid || u.id : "";
      if (state.loadedForUid && (!u || uid !== state.loadedForUid)) {
        state.loadedForUid = "";
        stopAdminRealtime();
      }
      render();
    });
  }

  window.addEventListener("beforeunload", stopAdminRealtime, { once: true });

  const root = document.getElementById("admin-root");
  if (!root || !auth) return;

  const urlTab = new URLSearchParams(window.location.search).get("tab");
  const VALID_TABS = ["overview", "reviews", "users", "projects", "ops", "settings"];

  const state = {
    activeTab: VALID_TABS.includes(urlTab) ? urlTab : "overview",
    loadedForUid: "",
    loading: false,
    actionMsg: "",
    errorMsg: "",
    pendingStudents: [],
    reviewError: "",
    needsEmailVerification: false,
    users: [],
    userSearch: "",
    userRoleFilter: "all",
    bookings: [],
    orders: [],
    allowlists: { faculty: [], admins: [] },
    projectSearch: "",
    projectTypeFilter: "all",
  };

  async function loadAdminWorkspace(uid) {
    if (!uid || state.loading) return;
    state.loading = true;
    state.loadedForUid = uid;
    state.errorMsg = "";
    render();

    try {
      const fetchAll = Promise.all([
        auth.listPendingStudentVerifications(),
        auth.adminListUsers(),
        auth.adminListAllBookings(),
        auth.adminListProductOrders(),
        auth.adminListAllowlists(),
      ]);
      const [revRes, usersRes, bkRes, ordRes, allowRes] = await Promise.race([
        fetchAll,
        new Promise((_, reject) =>
          window.setTimeout(
            () => reject(new Error("Timed out syncing admin workspace from Supabase.")),
            10000
          )
        ),
      ]);

      state.pendingStudents = revRes.ok ? revRes.students || [] : [];
      state.reviewError = revRes.ok ? "" : revRes.error || "";
      state.needsEmailVerification = Boolean(revRes.needsEmailVerification);

      state.users = usersRes.ok ? usersRes.users || [] : [];
      if (!usersRes.ok && usersRes.error) state.errorMsg = usersRes.error;

      state.bookings = bkRes.ok ? bkRes.bookings || [] : [];
      state.orders = ordRes.ok ? ordRes.orders || [] : auth.getProductOrders();
      state.allowlists = allowRes.ok
        ? { faculty: allowRes.faculty || [], admins: allowRes.admins || [] }
        : { faculty: [], admins: auth.DEVELOPER_ADMIN_EMAILS || [] };
    } catch (err) {
      state.errorMsg = (err && err.message) || "Failed to load admin console data.";
    } finally {
      state.loading = false;
      startAdminRealtime();
      render();
    }
  }

  function startAdminRealtime() {
    stopAdminRealtime();
    if (!auth || typeof auth.subscribeAdminRealtime !== "function") return;
    unsubAdminRealtime = auth.subscribeAdminRealtime({
      onUsers(rows) {
        state.users = rows;
        state.pendingStudents = rows.filter(
          (r) => r && r.idVerificationStatus === "Pending Review"
        );
        renderPreserveInputFocus();
      },
      onOrders(rows) {
        state.orders = rows;
        renderPreserveInputFocus();
      },
      onProjects() {
        renderPreserveInputFocus();
      },
      onFacultyAllowlist(emails) {
        state.allowlists = Object.assign({}, state.allowlists, { faculty: emails });
        renderPreserveInputFocus();
      },
      onAdminAllowlist(emails) {
        state.allowlists = Object.assign({}, state.allowlists, { admins: emails });
        renderPreserveInputFocus();
      },
    });
  }

  function renderPreserveInputFocus() {
    const active = document.activeElement;
    const activeId = active && active.id ? active.id : "";
    const selStart =
      active && typeof active.selectionStart === "number" ? active.selectionStart : null;
    const selEnd =
      active && typeof active.selectionEnd === "number" ? active.selectionEnd : null;
    render();
    if (activeId === "admin-proj-search" || activeId === "admin-user-search") {
      const nextEl = document.getElementById(activeId);
      if (nextEl) {
        nextEl.focus();
        if (selStart !== null && selEnd !== null && typeof nextEl.setSelectionRange === "function") {
          nextEl.setSelectionRange(selStart, selEnd);
        }
      }
    }
  }

  function renderSignedOutGate() {
    root.innerHTML = `
      <div class="mx-auto max-w-lg rounded-2xl border border-border/90 bg-card p-8 text-center shadow-xs">
        <div class="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-lab/30 bg-lab-soft text-lab">
          ${ICONS.shieldCheck("size-6")}
        </div>
        <h1 class="font-heading text-2xl font-bold text-foreground">Developer Admin Control Panel</h1>
        <p class="mt-2 text-sm text-muted-foreground">
          Sign in with an authorized IEDC Developer Admin account to manage student ID verifications, user roles, project listings, lab bookings, and website configuration.
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a href="login.html?role=developer" class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-lab">Sign In as Developer Admin</a>
          <a href="developers.html" class="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium hover:bg-muted">Back to Developers</a>
        </div>
      </div>
    `;
  }

  function renderAccessDenied(user) {
    root.innerHTML = `
      <div class="mx-auto max-w-lg rounded-2xl border border-destructive/35 bg-card p-8 text-center shadow-xs">
        <div class="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-xl border border-destructive/35 bg-destructive/5 text-destructive">
          ${ICONS.alertCircle("size-6")}
        </div>
        <h1 class="font-heading text-2xl font-bold text-foreground">Developer Admin Access Required</h1>
        <p class="mt-2 text-sm text-muted-foreground">
          You are signed in as <span class="font-mono text-foreground">${escapeHtml(user.email || user.name)}</span>. Full website administration is restricted to authorized IEDC Developer Admins.
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a href="profile.html" class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-lab">Open Member Workbench</a>
          <a href="index.html" class="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium hover:bg-muted">Return Home</a>
        </div>
      </div>
    `;
  }

  function renderOverviewTab(allProjects, settings) {
    const submittedCount = auth.getSubmittedBuilds().length;
    const commercialCount = allProjects.filter((p) => p.projectType === "commercial").length;
    const hiddenCount = (settings.hiddenBuiltinSlugs || []).length;
    const facultyCount = state.users.filter((u) => u.accountType === "faculty").length;
    const adminCount = state.users.filter((u) => u.developerAdmin || (auth.DEVELOPER_ADMIN_EMAILS || []).includes(String(u.email || "").toLowerCase())).length;

    const pendingProjCount = allProjects.filter(
      (p) => (p.trackingStatus || "Pending Review") === "Pending Review"
    ).length;

    return `
      <div class="grid gap-6 lg:grid-cols-12">
        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-7 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 class="font-heading text-lg font-semibold text-foreground">System Control Summary</h2>
              <p class="text-xs text-muted-foreground">Live posture across student verifications, catalog state, and lab portals.</p>
            </div>
            <button type="button" id="admin-refresh-all" class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">
              ${ICONS.rotateCcw("size-3.5")}
              <span>Sync All</span>
            </button>
          </div>

          <dl class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-xl border border-border bg-background p-4">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Announcement Banner</dt>
              <dd class="mt-1 font-heading text-base font-semibold ${settings.banner.enabled ? "text-lab" : "text-muted-foreground"}">${settings.banner.enabled ? "Live on Site" : "Disabled"}</dd>
              <p class="mt-1 truncate text-xs text-muted-foreground">${escapeHtml(settings.banner.message || "No active site banner message.")}</p>
            </div>
            <div class="rounded-xl border border-border bg-background p-4">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Portal Intake Toggles</dt>
              <dd class="mt-1 font-mono text-xs text-foreground">Submissions: <strong class="${settings.submissionsOpen !== false ? "text-lab" : "text-copper"}">${settings.submissionsOpen !== false ? "OPEN" : "PAUSED"}</strong></dd>
              <p class="mt-1 font-mono text-[11px] text-muted-foreground">Featured slug: ${escapeHtml(settings.featuredSlug || "default")}</p>
            </div>
            <div class="rounded-xl border border-border bg-background p-4">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Portfolio &amp; Marketplace</dt>
              <dd class="mt-1 font-heading text-base font-semibold text-foreground">${allProjects.length} Active (${commercialCount} Commercial)</dd>
              <p class="mt-1 font-mono text-[11px] text-muted-foreground">${pendingProjCount} pending review · ${submittedCount} submitted · ${hiddenCount} hidden</p>
            </div>
            <div class="rounded-xl border border-border bg-background p-4">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Accounts &amp; Authority</dt>
              <dd class="mt-1 font-heading text-base font-semibold text-foreground">${state.users.length} Registered Members</dd>
              <p class="mt-1 font-mono text-[11px] text-muted-foreground">${facultyCount} faculty · ${adminCount} developer admins</p>
            </div>
          </dl>
        </section>

        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-5 space-y-4">
          <h2 class="border-b border-border pb-3 font-heading text-lg font-semibold text-foreground">Quick Governance Actions</h2>
          <div class="space-y-2.5">
            <button type="button" data-admin-jump="reviews" class="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-lab/40 hover:bg-muted">
              <div>
                <p class="font-heading text-sm font-semibold text-foreground">Faculty ID Review Queue</p>
                <p class="text-xs text-muted-foreground">Approve or reject uploaded College ID cards (${state.pendingStudents.length} pending)</p>
              </div>
              <span class="font-mono text-xs font-semibold text-lab">${state.pendingStudents.length}</span>
            </button>
            <button type="button" data-admin-jump="users" class="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-lab/40 hover:bg-muted">
              <div>
                <p class="font-heading text-sm font-semibold text-foreground">Approve Faculty &amp; Member Roles</p>
                <p class="text-xs text-muted-foreground">Manage clearances, facultyApproved &amp; allowlists</p>
              </div>
              ${ICONS.chevronRight("size-4 text-muted-foreground")}
            </button>
            <button type="button" data-admin-jump="projects" class="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-lab/40 hover:bg-muted">
              <div>
                <p class="font-heading text-sm font-semibold text-foreground">Control Projects &amp; Pricing</p>
                <p class="text-xs text-muted-foreground">Promote commercial products, hide/delete, edit stock</p>
              </div>
              ${ICONS.chevronRight("size-4 text-muted-foreground")}
            </button>
            <button type="button" data-admin-jump="settings" class="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-lab/40 hover:bg-muted">
              <div>
                <p class="font-heading text-sm font-semibold text-foreground">Site Banner &amp; Lab Bay Status</p>
                <p class="text-xs text-muted-foreground">Publish campus notices &amp; station availability</p>
              </div>
              ${ICONS.chevronRight("size-4 text-muted-foreground")}
            </button>
          </div>
        </section>
      </div>
    `;
  }

  function renderReviewsTab() {
    return `
      <section class="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div>
            <h2 class="flex items-center gap-2 font-heading text-lg font-semibold">
              ${ICONS.shieldCheck("size-4 text-lab")}
              <span>Student College ID Verifications (Faculty Parity Control)</span>
            </h2>
            <p class="mt-1 text-xs text-muted-foreground">
              Full parity with faculty reviewers: inspect College ID uploads, verify roll numbers, and grant Bench Verified clearance.
            </p>
          </div>
          <button type="button" id="admin-refresh-reviews" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">
            ${ICONS.rotateCcw("size-3.5")}
            <span>Refresh Queue</span>
          </button>
        </div>

        ${
          state.reviewError
            ? `<div role="alert" class="rounded-xl border border-destructive/35 bg-destructive/5 p-4 text-xs text-destructive">${escapeHtml(state.reviewError)}</div>`
            : state.pendingStudents.length === 0
              ? `<div class="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No pending Student College ID submissions right now.</div>`
              : `<div class="space-y-4">
                ${state.pendingStudents
                  .map(
                    (st) => `
                  <article class="faculty-review-card rounded-xl border border-border bg-background p-4">
                    <div class="space-y-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="font-heading text-base font-semibold text-foreground">${escapeHtml(st.name)}</h3>
                        <span class="rounded bg-copper-soft px-2 py-0.5 font-mono text-[11px] font-medium text-copper">Pending Review</span>
                      </div>
                      <p class="font-mono text-xs text-muted-foreground">${escapeHtml(st.department)} ’${escapeHtml(String(st.batchYear || 2027).slice(-2))} · ${escapeHtml(st.email)}</p>
                      <p class="font-mono text-xs text-foreground">Roll / ID No: <strong>${escapeHtml(st.collegeIdNumber || "—")}</strong></p>
                      <div class="space-y-1.5 pt-2">
                        <label for="admin-review-note-${escapeHtml(st.id)}" class="block text-xs font-medium text-foreground">Coordinator / Admin Note (Optional)</label>
                        <input id="admin-review-note-${escapeHtml(st.id)}" type="text" maxlength="240" placeholder="e.g. Verified against campus roll list" class="h-9 w-full rounded-lg border border-input bg-card px-3 text-xs outline-none focus-visible:border-ring" />
                      </div>
                      <div class="flex flex-wrap gap-2 pt-2">
                        <button type="button" data-admin-review="${escapeHtml(st.id)}" data-decision="Verified" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-lab px-3.5 text-xs font-medium text-white hover:bg-lab/90">
                          ${ICONS.check("size-3.5")}
                          <span>Approve &amp; Verify</span>
                        </button>
                        <button type="button" data-admin-review="${escapeHtml(st.id)}" data-decision="Rejected" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-3.5 text-xs font-medium text-destructive hover:bg-muted">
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
  }

  function renderUsersTab(currentUser) {
    const q = state.userSearch.trim().toLowerCase();
    const currentUid = currentUser.uid || currentUser.id;
    const visibleUsers = state.users.filter((u) => {
      if (state.userRoleFilter === "students" && u.accountType === "faculty") return false;
      if (state.userRoleFilter === "faculty" && u.accountType !== "faculty") return false;
      if (state.userRoleFilter === "admins" && !u.developerAdmin && !(auth.DEVELOPER_ADMIN_EMAILS || []).includes(String(u.email || "").toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return `${u.name || ""} ${u.email || ""} ${u.department || ""} ${u.collegeIdNumber || ""} ${u.clearanceLevel || ""}`
        .toLowerCase()
        .includes(q);
    });

    const CLEARANCES = [
      "Orientation Pending",
      "Safety Inducted",
      "Bench Verified",
      "Senior Builder",
      "Lab Coordinator",
    ];

    return `
      <div class="grid gap-6 lg:grid-cols-12">
        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-8 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 class="font-heading text-lg font-semibold">Website Members &amp; Role Control (${visibleUsers.length})</h2>
              <p class="text-xs text-muted-foreground">Promote faculty reviewers, edit clearances, or grant/revoke Developer Admin access.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input id="admin-user-search" type="search" value="${escapeHtml(state.userSearch)}" placeholder="Search name, email, roll…" class="h-9 rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:border-ring" />
              <select id="admin-user-filter" class="h-9 rounded-md border border-input bg-background px-2.5 text-xs outline-none">
                <option value="all" ${state.userRoleFilter === "all" ? "selected" : ""}>All Roles</option>
                <option value="students" ${state.userRoleFilter === "students" ? "selected" : ""}>Students</option>
                <option value="faculty" ${state.userRoleFilter === "faculty" ? "selected" : ""}>Faculty</option>
                <option value="admins" ${state.userRoleFilter === "admins" ? "selected" : ""}>Developer Admins</option>
              </select>
            </div>
          </div>

          ${
            visibleUsers.length === 0
              ? `<p class="py-8 text-center text-sm text-muted-foreground">No member records match this filter.</p>`
              : `<div class="space-y-3">
                ${visibleUsers
                  .map((u) => {
                    const uid = u.uid || u.id;
                    const isSelf = uid === currentUid;
                    const isFac = u.accountType === "faculty";
                    const isDev = Boolean(u.developerAdmin || (auth.DEVELOPER_ADMIN_EMAILS || []).includes(String(u.email || "").toLowerCase()));
                    return `
                  <div class="rounded-xl border border-border bg-background p-4 space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-heading text-sm font-semibold text-foreground">${escapeHtml(u.name || "Member")}</span>
                          <span class="rounded bg-card px-1.5 py-0.5 font-mono text-[10px] border border-border">${escapeHtml(isFac ? "Faculty" : "Student")}</span>
                          ${isFac && u.facultyApproved ? `<span class="rounded bg-lab-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-lab">Faculty Approved</span>` : ""}
                          ${isDev ? `<span class="rounded bg-copper-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-copper">Developer Admin</span>` : ""}
                          ${isSelf ? `<span class="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">You</span>` : ""}
                        </div>
                        <p class="font-mono text-[11px] text-muted-foreground">${escapeHtml(u.email || "")} · ${escapeHtml(u.department || "ECE")} ’${escapeHtml(String(u.batchYear || 2026).slice(-2))}${u.collegeIdNumber ? ` · ID: ${escapeHtml(u.collegeIdNumber)}` : ""}</p>
                      </div>
                      <span class="font-mono text-[11px] text-lab">ID Status: ${escapeHtml(u.idVerificationStatus || "Not Submitted")}</span>
                    </div>

                    <div class="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                      <select data-user-clearance="${escapeHtml(uid)}" aria-label="Clearance level for ${escapeHtml(u.name)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                        ${CLEARANCES.map((c) => `<option value="${escapeHtml(c)}" ${c === u.clearanceLevel ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
                      </select>

                      <select data-user-type="${escapeHtml(uid)}" aria-label="Account type for ${escapeHtml(u.name)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                        <option value="student" ${!isFac ? "selected" : ""}>Student</option>
                        <option value="faculty" ${isFac ? "selected" : ""}>Faculty</option>
                      </select>

                      ${
                        isFac
                          ? `<button type="button" data-toggle-faculty="${escapeHtml(uid)}" data-next-val="${u.facultyApproved ? "0" : "1"}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 text-xs font-medium hover:border-lab/40 hover:text-lab">${u.facultyApproved ? "Revoke Faculty Approval" : "Approve Faculty"}</button>`
                          : ""
                      }

                      ${
                        !isSelf
                          ? `<button type="button" data-toggle-dev="${escapeHtml(uid)}" data-next-val="${u.developerAdmin ? "0" : "1"}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 text-xs font-medium hover:border-lab/40 hover:text-lab">${u.developerAdmin ? "Revoke Dev Admin" : "Grant Dev Admin"}</button>
                             <button type="button" data-delete-user="${escapeHtml(uid)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-destructive/35 bg-destructive/5 px-2.5 text-xs text-destructive hover:bg-muted">Remove</button>`
                          : ""
                      }
                    </div>
                  </div>
                `;
                  })
                  .join("")}
              </div>`
          }
        </section>

        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-4 space-y-5">
          <div>
            <h2 class="font-heading text-lg font-semibold">Supabase Allowlists</h2>
            <p class="mt-1 text-xs text-muted-foreground">Pre-authorize faculty emails or additional developer admins in Supabase RLS.</p>
          </div>

          <div class="space-y-3 rounded-xl border border-border bg-background p-4">
            <p class="font-mono text-xs font-semibold text-lab">Faculty Allowlist (${state.allowlists.faculty.length})</p>
            <form id="admin-add-faculty-form" class="flex gap-1.5">
              <input id="admin-add-faculty-email" type="email" required placeholder="prof@iem.edu.in" class="h-8 min-w-0 flex-1 rounded-sm border border-input bg-card px-2.5 text-xs outline-none" />
              <button type="submit" class="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-sm bg-lab px-3 text-xs font-medium text-white hover:bg-lab/90">Add</button>
            </form>
            <ul class="space-y-1.5">
              ${
                state.allowlists.faculty.length === 0
                  ? `<li class="text-[11px] text-muted-foreground">No extra allowlist emails stored yet.</li>`
                  : state.allowlists.faculty
                      .map(
                        (em) => `
                  <li class="flex items-center justify-between gap-2 rounded-sm border border-border bg-card px-2.5 py-1.5 font-mono text-[11px]">
                    <span class="truncate">${escapeHtml(em)}</span>
                    <button type="button" data-rm-allowlist="faculty" data-allowlist-email="${escapeHtml(em)}" class="cursor-pointer text-muted-foreground hover:text-destructive">Remove</button>
                  </li>
                `
                      )
                      .join("")
              }
            </ul>
          </div>

          <div class="space-y-3 rounded-xl border border-border bg-background p-4">
            <p class="font-mono text-xs font-semibold text-copper">Developer Admin Allowlist</p>
            <p class="text-[11px] text-muted-foreground">Built-in core devs: ${(auth.DEVELOPER_ADMIN_EMAILS || []).map(escapeHtml).join(", ")}</p>
            <form id="admin-add-admin-form" class="flex gap-1.5">
              <input id="admin-add-admin-email" type="email" required placeholder="dev@iem.edu.in" class="h-8 min-w-0 flex-1 rounded-sm border border-input bg-card px-2.5 text-xs outline-none" />
              <button type="submit" class="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-sm bg-primary px-3 text-xs font-medium text-white hover:bg-lab">Add</button>
            </form>
            <ul class="space-y-1.5">
              ${state.allowlists.admins
                .filter((em) => !(auth.DEVELOPER_ADMIN_EMAILS || []).includes(em))
                .map(
                  (em) => `
                <li class="flex items-center justify-between gap-2 rounded-sm border border-border bg-card px-2.5 py-1.5 font-mono text-[11px]">
                  <span class="truncate">${escapeHtml(em)}</span>
                  <button type="button" data-rm-allowlist="admin" data-allowlist-email="${escapeHtml(em)}" class="cursor-pointer text-muted-foreground hover:text-destructive">Remove</button>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
        </section>
      </div>
    `;
  }

  function renderProjectsTab(settings, mode) {
    const isProductsTab = mode === "products";
    const all = auth.getAllProjects({ includeHidden: true, includeUnapproved: true });
    const submittedSlugs = new Set(auth.getSubmittedBuilds().map((p) => p.slug));
    const hiddenSet = new Set(settings.hiddenBuiltinSlugs || []);
    const selectedList = Array.isArray(settings.selectedSlugs) ? settings.selectedSlugs : [];
    const selectedSet = new Set(selectedList);
    const pq = state.projectSearch.trim().toLowerCase();

    const visible = all.filter((p) => {
      const pType = p.projectType === "commercial" ? "commercial" : "normal";
      if (isProductsTab && pType !== "commercial") return false;
      if (!isProductsTab && pType !== "normal") return false;
      if (!pq) return true;
      return `${p.title} ${p.slug} ${p.domain} ${p.primaryPlatform} ${p.authorName || ""}`
        .toLowerCase()
        .includes(pq);
    });

    return `
      <section class="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 class="font-heading text-lg font-semibold">${isProductsTab ? `Commercial Products Control (${visible.length})` : `Regular Projects Control (${visible.length})`}</h2>
            <p class="text-xs text-muted-foreground">${
              isProductsTab
                ? "Review and approve Commercialized Products, manage On-Request / pricing details, and pin Homepage Spotlights."
                : "Review and approve Regular Student Projects, feature Homepage Spotlights, and curate Selected Builds."
            }</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="admin-proj-search" type="search" value="${escapeHtml(state.projectSearch)}" placeholder="${isProductsTab ? "Search products or slug…" : "Search projects or slug…"}" class="h-9 rounded-md border border-input bg-background px-3 text-xs outline-none" />
            <a href="lab.html?type=${isProductsTab ? "commercial" : "normal"}#submit" class="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-lab">
              ${ICONS.plusCircle("size-3.5")}
              <span>${isProductsTab ? "Submit Product" : "Submit Project"}</span>
            </a>
          </div>
        </div>

        ${(() => {
          const approvedPool = all.filter(
            (p) =>
              p &&
              p.slug &&
              !hiddenSet.has(p.slug) &&
              (!p.trackingStatus ||
                p.trackingStatus === "Approved" ||
                p.trackingStatus === "Published")
          );
          const spotlightProj = settings.featuredSlug
            ? approvedPool.find((p) => p.slug === settings.featuredSlug) || null
            : null;
          return `
            <div class="flex flex-col gap-3 rounded-xl border border-lab/30 bg-lab-soft/35 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <p class="font-mono text-xs font-semibold uppercase tracking-wider text-lab">Homepage Spotlight</p>
                <p class="mt-0.5 text-xs text-muted-foreground">
                  ${
                    spotlightProj
                      ? `Currently featuring <strong class="text-foreground">${escapeHtml(spotlightProj.title)}</strong> on the homepage hero &amp; Build of the Month.`
                      : "Auto-selecting the latest approved build. Pick a project below to pin it to the Homepage Spotlight."
                  }
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <select id="admin-proj-spotlight" aria-label="Homepage Spotlight project" class="h-9 rounded-md border border-input bg-card px-2.5 text-xs text-foreground outline-none">
                  <option value="">Auto (Latest Approved Build)</option>
                  ${approvedPool
                    .map(
                      (p) =>
                        `<option value="${escapeHtml(p.slug)}" ${settings.featuredSlug === p.slug ? "selected" : ""}>${escapeHtml(p.title)}</option>`
                    )
                    .join("")}
                </select>
                ${
                  settings.featuredSlug
                    ? `<button type="button" id="admin-clear-spotlight" class="inline-flex h-9 cursor-pointer items-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted">Clear</button>`
                    : ""
                }
              </div>
            </div>
          `;
        })()}

        <div class="space-y-3">
          ${(() => {
            const pendingQueue = visible.filter(
              (p) => (p.trackingStatus || "Pending Review") === "Pending Review"
            );
            if (pendingQueue.length === 0) return "";
            return `
              <div class="rounded-xl border border-copper/40 bg-copper-soft/35 p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="font-mono text-xs font-semibold text-copper">${isProductsTab ? `Pending Product Submissions (${pendingQueue.length})` : `Pending Project Submissions (${pendingQueue.length})`}</p>
                  <span class="font-mono text-[11px] text-muted-foreground">Approve to publish to index &amp; marketplace</span>
                </div>
                <div class="space-y-2">
                  ${pendingQueue
                    .map(
                      (p) => `
                    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                      <div class="flex min-w-0 items-center gap-3">
                        <img src="${escapeHtml(safeImageUrl(p.coverImage))}" alt="${escapeHtml(p.title)}" class="aspect-16/10 shrink-0 rounded-sm border border-border object-cover" style="width:3.5rem" />
                        <div class="min-w-0">
                          <p class="truncate font-heading text-sm font-semibold text-foreground">${escapeHtml(p.title)}</p>
                          <p class="truncate font-mono text-[11px] text-muted-foreground">${p.projectType === "commercial" ? "Commercialized" : "Regular Project"} · ${escapeHtml(p.domain)}${p.authorName ? ` · By ${escapeHtml(p.authorName)}` : ""}</p>
                        </div>
                      </div>
                      <div class="flex shrink-0 items-center gap-2">
                        <button type="button" data-proj-quick-approve="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm bg-lab px-3 text-xs font-medium text-white hover:bg-lab/90">
                          ${ICONS.check("size-3.5")}
                          <span>Approve &amp; Publish</span>
                        </button>
                        <button type="button" data-proj-quick-reject="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border border-destructive/40 bg-destructive/5 px-3 text-xs font-medium text-destructive hover:bg-muted">
                          ${ICONS.x("size-3.5")}
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `;
          })()}
          ${visible
            .map((p) => {
              const isSubmitted = submittedSlugs.has(p.slug);
              const isHidden = hiddenSet.has(p.slug);
              const isCommercial = p.projectType === "commercial";
              const isFeatured = settings.featuredSlug ? settings.featuredSlug === p.slug : Boolean(p.featured);
              const isSelected = selectedSet.has(p.slug);
              const approvalStatus = p.trackingStatus || "Pending Review";
              const approvalCls =
                approvalStatus === "Approved" || approvalStatus === "Published"
                  ? "bg-lab-soft text-lab"
                  : approvalStatus === "Rejected"
                    ? "bg-destructive/5 text-destructive"
                    : "bg-copper-soft text-copper";
              const price = (p.product && p.product.priceInr) || 0;
              const stock = (p.product && p.product.stockCount) ?? 0;

              return `
            <div class="rounded-xl border ${isHidden ? "border-destructive/35 bg-destructive/5" : "border-border bg-background"} p-4 space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0 flex-1">
                  <img src="${escapeHtml(safeImageUrl(p.coverImage))}" alt="${escapeHtml(p.title)}" class="aspect-16/10 shrink-0 rounded-sm border border-border object-cover" style="width:4.5rem" />
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <a href="project.html?slug=${encodeURIComponent(p.slug)}" class="font-heading text-sm font-semibold text-foreground hover:text-lab">${escapeHtml(p.title)}</a>
                      <span class="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">${isCommercial ? "Commercialized" : "Regular Project"}</span>
                      <span class="rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${approvalCls}">${escapeHtml(approvalStatus)}</span>
                      ${isFeatured ? `<span class="rounded bg-lab-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-lab">Homepage Spotlight</span>` : ""}
                      ${isSelected ? `<span class="rounded bg-copper-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-copper">Selected Build</span>` : ""}
                      ${isHidden ? `<span class="rounded bg-destructive/5 px-1.5 py-0.5 font-mono text-[10px] text-destructive">Hidden</span>` : ""}
                    </div>
                    <p class="font-mono text-[11px] text-muted-foreground">${escapeHtml(p.slug)} · ${escapeHtml(p.domain)} · ${escapeHtml(p.primaryPlatform)}${p.authorName ? ` · By ${escapeHtml(p.authorName)}` : ""}</p>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                <select data-proj-approval="${escapeHtml(p.slug)}" aria-label="Approval status" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                  ${["Pending Review", "Approved", "Rejected"].map((st) => `<option value="${st}" ${approvalStatus === st ? "selected" : ""}>${st}</option>`).join("")}
                </select>
                <select data-proj-type="${escapeHtml(p.slug)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                  <option value="normal" ${!isCommercial ? "selected" : ""}>Regular Project</option>
                  <option value="commercial" ${isCommercial ? "selected" : ""}>Commercialized Project</option>
                </select>
                <select data-proj-status="${escapeHtml(p.slug)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                  ${["Prototype", "Deployed", "Award Winner"].map((s) => `<option value="${s}" ${p.status === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
                ${
                  isCommercial
                    ? `
                  <input type="number" min="100" step="50" data-proj-price="${escapeHtml(p.slug)}" value="${escapeHtml(price)}" aria-label="Price INR" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]" style="width:5.5rem" />
                  <input type="number" min="0" data-proj-stock="${escapeHtml(p.slug)}" value="${escapeHtml(stock)}" aria-label="Stock quantity" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]" style="width:4rem" />
                  <button type="button" data-save-proj="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm bg-lab px-2.5 text-xs font-medium text-white hover:bg-lab/90">Save Price/Stock</button>
                `
                    : ""
                }
                <button type="button" data-feature-proj="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border ${isFeatured ? "border-lab/40 bg-lab-soft text-lab" : "border-border bg-card hover:border-lab/40 hover:text-lab"} px-2.5 text-xs font-medium">${isFeatured ? "Homepage Spotlight ✓" : "Homepage Spotlight"}</button>
                <button type="button" data-toggle-selected="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border ${isSelected ? "border-copper/40 bg-copper-soft text-copper" : "border-border bg-card hover:border-copper/40 hover:text-copper"} px-2.5 text-xs font-medium">${isSelected ? "Selected ✓" : "Add to Selected"}</button>
                <button type="button" data-hide-proj="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted">${isHidden ? "Restore to Site" : "Hide from Site"}</button>
                ${
                  isSubmitted
                    ? `<button type="button" data-del-proj="${escapeHtml(p.slug)}" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-destructive/35 bg-destructive/5 px-2.5 text-xs text-destructive hover:bg-muted">Delete Permanently</button>`
                    : ""
                }
              </div>
            </div>
          `;
            })
            .join("")}
        </div>
      </section>
    `;
  }

  function renderOpsTab() {
    return `
      <div class="space-y-6">
        <section class="rounded-2xl border border-border bg-card p-6 space-y-4">
          <h2 class="border-b border-border pb-3 font-heading text-lg font-semibold">Commercial Product Orders (${state.orders.length})</h2>
          ${
            state.orders.length === 0
              ? `<p class="text-sm text-muted-foreground">No commercial marketplace orders placed yet.</p>`
              : `<div class="space-y-3">
                ${state.orders
                  .map(
                    (ord) => `
                  <div class="rounded-xl border border-border bg-background p-3.5 space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <p class="font-mono text-[11px] font-semibold text-lab">${escapeHtml(ord.id)} · ${escapeHtml(ord.sku || "")}</p>
                        <p class="font-heading text-sm font-semibold text-foreground">${escapeHtml(ord.productTitle)}</p>
                        <p class="font-mono text-[11px] text-muted-foreground">${escapeHtml(ord.buyerName)} (${escapeHtml(ord.buyerEmail)}) · Qty ${escapeHtml(ord.quantity)} · ${Number(ord.totalInr || 0) > 0 ? escapeHtml(formatPriceInr(ord.totalInr)) : "On Request"}</p>
                      </div>
                      <button type="button" data-admin-del-ord="${escapeHtml(ord.id)}" class="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-sm border border-border px-2 text-xs text-muted-foreground hover:text-destructive">Cancel</button>
                    </div>
                    <div class="flex items-center gap-2">
                      <select data-admin-ord-status="${escapeHtml(ord.id)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                        ${["Pending", "Confirmed", "Dispatched", "Cancelled"].map((s) => `<option value="${s}" ${ord.status === s ? "selected" : ""}>${s}</option>`).join("")}
                      </select>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
          }
        </section>
      </div>
    `;
  }

  function renderSettingsTab(settings) {
    const bays = Array.isArray(siteConfig.labBays) ? siteConfig.labBays : [];
    const bayOverrides = settings.labBayStatuses || {};

    const pendingProjCount = allProjects.filter(
      (p) => (p.trackingStatus || "Pending Review") === "Pending Review"
    ).length;

    return `
      <div class="grid gap-6 lg:grid-cols-12">
        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-7 space-y-5">
          <div>
            <h2 class="font-heading text-lg font-semibold">Global Website Controls &amp; Announcement Banner</h2>
            <p class="mt-1 text-xs text-muted-foreground">Publish site-wide campus announcements and toggle lab intake portals in real time.</p>
          </div>

          <form id="admin-site-settings-form" class="space-y-4">
            <label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background p-3 text-xs font-medium">
              <input id="set-banner-enabled" type="checkbox" ${settings.banner.enabled ? "checked" : ""} class="size-4 accent-lab" />
              <span>Enable Site-Wide Top Announcement Banner</span>
            </label>

            <div class="grid gap-3.5 sm:grid-cols-3">
              <div class="space-y-1">
                <label for="set-banner-tone" class="block text-xs font-medium">Banner Tone</label>
                <select id="set-banner-tone" class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-none">
                  <option value="info" ${settings.banner.tone !== "warning" ? "selected" : ""}>Lab Notice (Teal)</option>
                  <option value="warning" ${settings.banner.tone === "warning" ? "selected" : ""}>Important Alert (Copper)</option>
                </select>
              </div>
              <div class="space-y-1">
                <label for="set-banner-cta" class="block text-xs font-medium">Optional Link Label</label>
                <input id="set-banner-cta" type="text" maxlength="80" value="${escapeHtml(settings.banner.ctaLabel || "")}" placeholder="e.g. View Products" class="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none" />
              </div>
              <div class="space-y-1">
                <label for="set-banner-href" class="block text-xs font-medium">Optional Link URL</label>
                <input id="set-banner-href" type="text" maxlength="300" value="${escapeHtml(settings.banner.href || "")}" placeholder="products.html" class="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs outline-none" />
              </div>
            </div>

            <div class="space-y-1">
              <label for="set-banner-msg" class="block text-xs font-medium">Announcement Message</label>
              <input id="set-banner-msg" type="text" maxlength="280" value="${escapeHtml(settings.banner.message || "")}" placeholder="e.g. Hardware Expo S6 submissions close Friday 18:00 — verify your student ID first." class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none" />
            </div>

            <div>
              <label class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background p-3 text-xs font-medium">
                <input id="set-sub-open" type="checkbox" ${settings.submissionsOpen !== false ? "checked" : ""} class="size-4 accent-lab" />
                <span>Allow Project Submissions</span>
              </label>
            </div>

            <button type="submit" class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground hover:bg-lab">
              ${ICONS.checkCircle("size-4")}
              <span>Save Website Controls</span>
            </button>
          </form>
        </section>

        <section class="rounded-2xl border border-border bg-card p-6 lg:col-span-5 space-y-5">
          <div class="space-y-3">
            <div>
              <h2 class="font-heading text-lg font-semibold">Homepage Selected Builds</h2>
              <p class="mt-1 text-xs text-muted-foreground">Builds pinned to the <strong>Selected Builds</strong> section on <code class="font-mono">index.html</code>.</p>
            </div>
            ${(() => {
              const selSlugs = Array.isArray(settings.selectedSlugs) ? settings.selectedSlugs : [];
              if (selSlugs.length === 0) {
                return `<p class="rounded-lg border border-dashed border-border bg-background p-3 text-xs text-muted-foreground">No builds pinned yet. Open <strong>Projects &amp; Products</strong> and click <strong>Add to Selected</strong> on any build.</p>`;
              }
              const allMap = new Map(auth.getAllProjects({ includeHidden: true, includeUnapproved: true }).map((p) => [p.slug, p]));
              return `<div class="space-y-2">${selSlugs
                .map((slug, idx) => {
                  const proj = allMap.get(slug);
                  return `<div class="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <div class="min-w-0">
                      <p class="font-mono text-[10px] text-copper">0${idx + 1}</p>
                      <p class="truncate text-xs font-medium text-foreground">${escapeHtml(proj ? proj.title : slug)}</p>
                    </div>
                    <button type="button" data-toggle-selected="${escapeHtml(slug)}" class="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-sm border border-border bg-card px-2 text-[11px] text-muted-foreground hover:text-destructive">Remove</button>
                  </div>`;
                })
                .join("")}</div>`;
            })()}
          </div>

          <div class="border-t border-border pt-4">
            <h2 class="font-heading text-lg font-semibold">Live Lab Station Status</h2>
            <p class="mt-1 text-xs text-muted-foreground">Override bay availability shown on the Lab OS console (<code class="font-mono">lab.html</code>).</p>
          </div>
          <div class="space-y-2.5">
            ${bays
              .map((bay) => {
                const overrideVal = bayOverrides[bay.code] || "";
                return `
              <div class="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
                <div class="min-w-0">
                  <p class="font-mono text-[11px] font-semibold text-lab">${escapeHtml(bay.code)}</p>
                  <p class="truncate text-xs font-medium text-foreground">${escapeHtml(bay.title)}</p>
                </div>
                <select data-bay-status="${escapeHtml(bay.code)}" class="h-8 rounded-sm border border-input bg-card px-2 font-mono text-[11px]">
                  <option value="" ${!overrideVal ? "selected" : ""}>Default (${escapeHtml(bay.status)})</option>
                  <option value="Available" ${overrideVal === "Available" ? "selected" : ""}>Available</option>
                  <option value="Occupied" ${overrideVal === "Occupied" ? "selected" : ""}>Occupied</option>
                  <option value="Training Required" ${overrideVal === "Training Required" ? "selected" : ""}>Training Required</option>
                </select>
              </div>
            `;
              })
              .join("")}
          </div>
        </section>
      </div>
    `;
  }

  function render() {
    const user = auth.getUser();
    if (!user) {
      renderSignedOutGate();
      return;
    }
    if (!auth.canManageSpotlight(user)) {
      renderAccessDenied(user);
      return;
    }
    const isDevAdmin = auth.isDeveloperAdmin(user);

    const myUid = user.uid || user.id;
    if (state.loadedForUid !== myUid && !state.loading) {
      loadAdminWorkspace(myUid);
    }

    const settings = auth.getSiteSettings();
    const allProjects = auth.getAllProjects({ includeHidden: true, includeUnapproved: true });
    const regularProjects = allProjects.filter((p) => p.projectType !== "commercial");
    const commercialProducts = allProjects.filter((p) => p.projectType === "commercial");
    const pendingRegularCount = regularProjects.filter(
      (p) => (p.trackingStatus || "Pending Review") === "Pending Review"
    ).length;
    const pendingCommercialCount = commercialProducts.filter(
      (p) => (p.trackingStatus || "Pending Review") === "Pending Review"
    ).length;

    const tabDefs = [
      { id: "overview", label: "Overview" },
      { id: "reviews", label: `Student ID Reviews (${state.pendingStudents.length})` },
      ...(isDevAdmin ? [{ id: "users", label: `Users & Faculty (${state.users.length})` }] : []),
      {
        id: "projects",
        label:
          pendingRegularCount > 0
            ? `Projects (${regularProjects.length} · ${pendingRegularCount} Pending)`
            : `Projects (${regularProjects.length})`,
      },
      {
        id: "products",
        label:
          pendingCommercialCount > 0
            ? `Products (${commercialProducts.length} · ${pendingCommercialCount} Pending)`
            : `Products (${commercialProducts.length})`,
      },
      { id: "ops", label: `Orders (${state.orders.length})` },
      { id: "settings", label: "Site Controls" },
    ];

    let panelHtml = "";
    if (state.activeTab === "overview") panelHtml = renderOverviewTab(allProjects, settings);
    else if (state.activeTab === "reviews") panelHtml = renderReviewsTab();
    else if (state.activeTab === "users" && isDevAdmin) panelHtml = renderUsersTab(user);
    else if (state.activeTab === "projects") panelHtml = renderProjectsTab(settings, "projects");
    else if (state.activeTab === "products") panelHtml = renderProjectsTab(settings, "products");
    else if (state.activeTab === "ops") panelHtml = renderOpsTab();
    else panelHtml = renderSettingsTab(settings);

    root.innerHTML = `
      <section class="mb-6 rounded-2xl border border-border/90 bg-card p-6 sm:p-8">
        <div class="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-copper-soft px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-copper">${isDevAdmin ? "Developer Admin Console" : "Faculty Review Console"}</span>
              <span class="rounded bg-lab-soft px-2 py-0.5 font-mono text-[11px] font-medium text-lab">${isDevAdmin ? "Full Website + Faculty Control" : "ID & Project Review + Spotlight"}</span>
            </div>
            <h1 class="mt-2 font-heading text-2xl font-bold text-foreground sm:text-3xl">${escapeHtml(user.name)}</h1>
            <p class="mt-1 font-mono text-xs text-muted-foreground">${escapeHtml(user.email || "")} · ${state.loading ? "Syncing live records…" : "Real-time Supabase sync active"}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <a href="profile.html" class="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">Member Workbench</a>
            <a href="developers.html" class="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted">Developer Monograph</a>
          </div>
        </div>
      </section>

      ${
        state.actionMsg
          ? `<div role="status" class="mb-5 flex items-center justify-between gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 px-4 py-3 text-xs font-medium text-foreground"><span>${escapeHtml(state.actionMsg)}</span><button type="button" id="admin-dismiss-msg" class="cursor-pointer font-mono text-[11px] underline">Dismiss</button></div>`
          : ""
      }
      ${
        state.errorMsg
          ? `<div role="alert" class="mb-5 rounded-lg border border-destructive/35 bg-destructive/5 px-4 py-3 text-xs text-destructive">${escapeHtml(state.errorMsg)}</div>`
          : ""
      }

      <div role="tablist" aria-label="Developer admin controls" class="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-border bg-secondary/70 p-1">
        ${tabDefs
          .map((t) => {
            const sel = t.id === state.activeTab;
            return `
            <button type="button" role="tab" aria-selected="${sel ? "true" : "false"}" data-admin-tab="${t.id}" class="inline-flex min-h-9 cursor-pointer items-center rounded-lg px-3.5 text-xs font-medium transition-colors ${sel ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"}">
              ${escapeHtml(t.label)}
            </button>
          `;
          })
          .join("")}
      </div>

      <div id="admin-tab-panel">${panelHtml}</div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const dismissBtn = document.getElementById("admin-dismiss-msg");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        state.actionMsg = "";
        render();
      });
    }

    root.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-admin-tab") || "overview";
        try {
          window.history.replaceState(null, "", `admin.html?tab=${state.activeTab}`);
        } catch {
          // Ignore
        }
        render();
      });
    });

    root.querySelectorAll("[data-admin-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-admin-jump") || "overview";
        render();
      });
    });

    const syncAllBtn = document.getElementById("admin-refresh-all");
    if (syncAllBtn) {
      syncAllBtn.addEventListener("click", () => {
        const u = auth.getUser();
        if (u) loadAdminWorkspace(u.uid || u.id);
      });
    }

    const revBtn = document.getElementById("admin-refresh-reviews");
    if (revBtn) {
      revBtn.addEventListener("click", () => {
        const u = auth.getUser();
        if (u) loadAdminWorkspace(u.uid || u.id);
      });
    }

    // Student ID verification decisions (Faculty Parity)
    root.querySelectorAll("[data-admin-review]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetUid = btn.getAttribute("data-admin-review") || "";
        const decision = btn.getAttribute("data-decision") || "Rejected";
        const noteEl = document.getElementById(`admin-review-note-${targetUid}`);
        const res = await auth.reviewStudentIdVerification(targetUid, {
          decision,
          note: noteEl ? noteEl.value : "",
        });
        if (!res.ok) {
          state.errorMsg = res.error;
          render();
          return;
        }
        state.pendingStudents = state.pendingStudents.filter((s) => (s.id || s.uid) !== targetUid);
        state.actionMsg = `Student ID marked as ${decision}.`;
        const u = auth.getUser();
        if (u) loadAdminWorkspace(u.uid || u.id);
      });
    });

    // User filters & mutations
    const userSearchEl = document.getElementById("admin-user-search");
    if (userSearchEl) {
      userSearchEl.addEventListener("input", () => {
        state.userSearch = userSearchEl.value || "";
        render();
        const nextInp = document.getElementById("admin-user-search");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
        }
      });
    }
    const userFilterEl = document.getElementById("admin-user-filter");
    if (userFilterEl) {
      userFilterEl.addEventListener("change", () => {
        state.userRoleFilter = userFilterEl.value;
        render();
      });
    }

    root.querySelectorAll("[data-user-clearance]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const uid = sel.getAttribute("data-user-clearance") || "";
        const res = await auth.adminUpdateUser(uid, { clearanceLevel: sel.value });
        state.actionMsg = res.ok ? `Clearance updated to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    root.querySelectorAll("[data-user-type]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const uid = sel.getAttribute("data-user-type") || "";
        const res = await auth.adminUpdateUser(uid, { accountType: sel.value });
        state.actionMsg = res.ok ? `Account type updated to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    root.querySelectorAll("[data-toggle-faculty]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = btn.getAttribute("data-toggle-faculty") || "";
        const nextVal = btn.getAttribute("data-next-val") === "1";
        const res = await auth.adminUpdateUser(uid, { facultyApproved: nextVal });
        state.actionMsg = res.ok ? (nextVal ? "Faculty reviewer approved." : "Faculty approval revoked.") : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    root.querySelectorAll("[data-toggle-dev]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = btn.getAttribute("data-toggle-dev") || "";
        const nextVal = btn.getAttribute("data-next-val") === "1";
        const res = await auth.adminUpdateUser(uid, { developerAdmin: nextVal });
        state.actionMsg = res.ok ? (nextVal ? "Developer Admin role granted." : "Developer Admin role revoked.") : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    root.querySelectorAll("[data-delete-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = btn.getAttribute("data-delete-user") || "";
        const res = await auth.adminDeleteUser(uid);
        state.actionMsg = res.ok ? "Member record removed." : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    // Allowlists
    const facForm = document.getElementById("admin-add-faculty-form");
    if (facForm) {
      facForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const em = document.getElementById("admin-add-faculty-email")?.value || "";
        const res = await auth.adminModifyAllowlist("faculty", em, "add");
        state.actionMsg = res.ok ? `Added ${em} to faculty allowlist.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    }
    const admForm = document.getElementById("admin-add-admin-form");
    if (admForm) {
      admForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const em = document.getElementById("admin-add-admin-email")?.value || "";
        const res = await auth.adminModifyAllowlist("admin", em, "add");
        state.actionMsg = res.ok ? `Added ${em} to admin allowlist.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    }
    root.querySelectorAll("[data-rm-allowlist]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const listType = btn.getAttribute("data-rm-allowlist");
        const em = btn.getAttribute("data-allowlist-email") || "";
        const res = await auth.adminModifyAllowlist(listType, em, "remove");
        state.actionMsg = res.ok ? `Removed ${em} from allowlist.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });

    // Projects control
    const projSearchEl = document.getElementById("admin-proj-search");
    if (projSearchEl) {
      projSearchEl.addEventListener("input", () => {
        state.projectSearch = projSearchEl.value || "";
        render();
        const next = document.getElementById("admin-proj-search");
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }
    const projTypeEl = document.getElementById("admin-proj-type");
    if (projTypeEl) {
      projTypeEl.addEventListener("change", () => {
        state.projectTypeFilter = projTypeEl.value;
        render();
      });
    }

    root.querySelectorAll("[data-proj-quick-approve]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-proj-quick-approve") || "";
        const res = await auth.adminUpdateProject(slug, { trackingStatus: "Approved" });
        state.actionMsg = res.ok ? `Approved & published ${slug} to the database.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-proj-quick-reject]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-proj-quick-reject") || "";
        const res = await auth.adminUpdateProject(slug, { trackingStatus: "Rejected" });
        state.actionMsg = res.ok ? `Marked ${slug} as Rejected.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-proj-approval]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const slug = sel.getAttribute("data-proj-approval") || "";
        const res = await auth.adminUpdateProject(slug, { trackingStatus: sel.value });
        state.actionMsg = res.ok ? `Approval status for ${slug} updated to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-proj-type]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const slug = sel.getAttribute("data-proj-type") || "";
        const res = await auth.adminUpdateProject(slug, { projectType: sel.value });
        state.actionMsg = res.ok ? `Updated classification for ${slug}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-proj-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const slug = sel.getAttribute("data-proj-status") || "";
        const res = await auth.adminUpdateProject(slug, { status: sel.value });
        state.actionMsg = res.ok ? `Status for ${slug} set to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-save-proj]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-save-proj") || "";
        const safeSlug =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(slug)
            : slug.replace(/["\\]/g, "\\$&");
        const priceEl = root.querySelector(`[data-proj-price="${safeSlug}"]`);
        const stockEl = root.querySelector(`[data-proj-stock="${safeSlug}"]`);
        const res = await auth.adminUpdateProject(slug, {
          priceInr: priceEl ? Number(priceEl.value) : undefined,
          stockCount: stockEl ? Number(stockEl.value) : undefined,
        });
        state.actionMsg = res.ok ? `Saved commercial price & inventory for ${slug}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    const spotlightSel = document.getElementById("admin-proj-spotlight");
    if (spotlightSel) {
      spotlightSel.addEventListener("change", async () => {
        const slug = spotlightSel.value || "";
        const res = await auth.updateSiteSettings({ featuredSlug: slug });
        state.actionMsg = res.ok
          ? slug
            ? `Homepage Spotlight updated to ${slug}.`
            : "Homepage Spotlight reset to Auto (Latest Approved Build)."
          : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    }

    const clearSpotlightBtn = document.getElementById("admin-clear-spotlight");
    if (clearSpotlightBtn) {
      clearSpotlightBtn.addEventListener("click", async () => {
        const res = await auth.updateSiteSettings({ featuredSlug: "" });
        state.actionMsg = res.ok ? "Homepage Spotlight cleared." : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    }

    root.querySelectorAll("[data-feature-proj]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-feature-proj") || "";
        const curFeatured = (auth.getSiteSettings && auth.getSiteSettings().featuredSlug) || "";
        const nextSlug = curFeatured === slug ? "" : slug;
        const res = await auth.updateSiteSettings({ featuredSlug: nextSlug });
        state.actionMsg = res.ok
          ? nextSlug
            ? `Homepage Spotlight updated to ${nextSlug}.`
            : "Homepage Spotlight cleared."
          : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-toggle-selected]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-toggle-selected") || "";
        const curSettings = auth.getSiteSettings();
        const curList = Array.isArray(curSettings.selectedSlugs)
          ? curSettings.selectedSlugs.slice()
          : [];
        const exists = curList.includes(slug);
        if (!exists && curList.length >= 6) {
          state.errorMsg = "You can pin up to 6 builds in the Selected Builds section. Remove one first.";
          state.actionMsg = "";
          render();
          return;
        }
        const nextList = exists
          ? curList.filter((s) => s !== slug)
          : [...curList, slug];
        const res = await auth.updateSiteSettings({ selectedSlugs: nextList });
        state.actionMsg = res.ok
          ? exists
            ? `Removed ${slug} from Selected Builds.`
            : `Added ${slug} to homepage Selected Builds.`
          : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-hide-proj]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-hide-proj") || "";
        const res = await auth.adminToggleHideProject(slug);
        state.actionMsg = res.ok ? (res.hidden ? `Hidden ${slug} from public gallery.` : `Restored ${slug} to public gallery.`) : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });

    root.querySelectorAll("[data-del-proj]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slug = btn.getAttribute("data-del-proj") || "";
        const res = await auth.deleteSubmittedBuild(slug);
        if (res && res.ok === false) {
          state.actionMsg = "";
          state.errorMsg = res.error || "Unable to delete project from Supabase.";
        } else {
          state.errorMsg = "";
          state.actionMsg = `Deleted submitted project ${slug}.`;
        }
        render();
      });
    });

    // Ops: Bookings & Orders
    root.querySelectorAll("[data-admin-bk-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.getAttribute("data-admin-bk-status") || "";
        const res = await auth.adminUpdateBookingStatus(id, sel.value);
        state.actionMsg = res.ok ? `Reservation status updated to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });
    root.querySelectorAll("[data-admin-del-bk]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-admin-del-bk") || "";
        await auth.cancelBenchBooking(id);
        state.bookings = state.bookings.filter((b) => b.id !== id);
        state.actionMsg = "Bench reservation cancelled.";
        render();
      });
    });
    root.querySelectorAll("[data-admin-ord-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.getAttribute("data-admin-ord-status") || "";
        const res = await auth.adminUpdateOrderStatus(id, sel.value);
        state.actionMsg = res.ok ? `Order ${id} updated to ${sel.value}.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        const u = auth.getUser();
        if (u && res.ok) loadAdminWorkspace(u.uid || u.id);
        else render();
      });
    });
    root.querySelectorAll("[data-admin-del-ord]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-admin-del-ord") || "";
        auth.cancelProductOrder(id);
        state.orders = state.orders.filter((o) => o.id !== id);
        state.actionMsg = `Order ${id} cancelled and stock restored.`;
        render();
      });
    });

    // Site settings
    const settingsForm = document.getElementById("admin-site-settings-form");
    if (settingsForm) {
      settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const res = await auth.updateSiteSettings({
          banner: {
            enabled: Boolean(document.getElementById("set-banner-enabled")?.checked),
            tone: document.getElementById("set-banner-tone")?.value || "info",
            ctaLabel: document.getElementById("set-banner-cta")?.value || "",
            href: document.getElementById("set-banner-href")?.value || "",
            message: document.getElementById("set-banner-msg")?.value || "",
          },
          submissionsOpen: Boolean(document.getElementById("set-sub-open")?.checked),
        });
        state.actionMsg = res.ok ? "Live website settings saved." : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    }

    root.querySelectorAll("[data-bay-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const code = sel.getAttribute("data-bay-status") || "";
        const cur = Object.assign({}, auth.getSiteSettings().labBayStatuses || {});
        if (sel.value) cur[code] = sel.value;
        else delete cur[code];
        const res = await auth.updateSiteSettings({ labBayStatuses: cur });
        state.actionMsg = res.ok ? `Updated ${code} bay status.` : "";
        state.errorMsg = res.ok ? "" : res.error;
        render();
      });
    });
  }

  render();
})();
