(function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeHref(rawUrl, options) {
    const opts = options || {};
    const fallback = opts.fallback !== undefined ? opts.fallback : "#";
    const val = String(rawUrl ?? "").trim();
    if (!val || /[\u0000-\u001F\u007F]/.test(val)) return fallback;
    if (opts.allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(val)) {
      return val;
    }
    if (val.startsWith("//") || val.includes("\\")) return fallback;
    if (/^https?:\/\//i.test(val)) {
      try {
        const parsed = new URL(val);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return parsed.href;
        }
      } catch {
        return fallback;
      }
      return fallback;
    }
    // Allow relative paths/fragments only if no URI scheme precedes slash/query/hash
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) return fallback;
    if (opts.httpOnly) return fallback;
    return val;
  }

  function safeImageUrl(rawUrl, fallback) {
    const fb = fallback !== undefined ? fallback : "";
    const val = String(rawUrl ?? "").trim();
    if (!val || /[\u0000-\u001F\u007F]/.test(val)) return fb;
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
      return val;
    }
    if (
      /^images\/[a-zA-Z0-9/_.-]+$/.test(val) &&
      !val.includes("..") &&
      !val.includes("\\")
    ) {
      return val;
    }
    if (/^https?:\/\//i.test(val)) {
      try {
        const parsed = new URL(val);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return parsed.href;
        }
      } catch {
        return fb;
      }
    }
    return fb;
  }

  function svgIcon(paths, cls) {
    const c = cls || "size-4 shrink-0";
    return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  const ICONS = {
    cpu: (c) =>
      svgIcon(
        '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
        c
      ),
    search: (c) =>
      svgIcon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', c),
    x: (c) => svgIcon('<path d="M18 6 6 18M6 6l12 12"/>', c),
    menu: (c) => svgIcon('<path d="M4 6h16M4 12h16M4 18h16"/>', c),
    arrowUpRight: (c) => svgIcon('<path d="M7 17 17 7M7 7h10v10"/>', c),
    arrowDownRight: (c) => svgIcon('<path d="m7 7 10 10M17 7v10H7"/>', c),
    arrowRight: (c) => svgIcon('<path d="M5 12h14m-7-7 7 7-7 7"/>', c),
    arrowLeft: (c) => svgIcon('<path d="m12 19-7-7 7-7M19 12H5"/>', c),
    bookmark: (c, filled) =>
      `<svg class="${c || "size-3.5 shrink-0"}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
    check: (c) => svgIcon('<polyline points="20 6 9 17 4 12"/>', c),
    copy: (c) =>
      svgIcon(
        '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
        c
      ),
    link2: (c) =>
      svgIcon(
        '<path d="M9 17H7A5 5 0 0 1 7 7h2m6 0h2a5 5 0 1 1 0 10h-2m-7-5h8"/>',
        c
      ),
    wrench: (c) =>
      svgIcon(
        '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
        c
      ),
    compass: (c) =>
      svgIcon(
        '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
        c
      ),
    calendarCheck: (c) =>
      svgIcon(
        '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18m-9 6 2 2 4-4"/>',
        c
      ),
    plusCircle: (c) =>
      svgIcon(
        '<circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/>',
        c
      ),
    logIn: (c) =>
      svgIcon(
        '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
        c
      ),
    logOut: (c) =>
      svgIcon(
        '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
        c
      ),
    user: (c) =>
      svgIcon(
        '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        c
      ),
    shieldCheck: (c) =>
      svgIcon(
        '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        c
      ),
    checkCircle: (c) =>
      svgIcon(
        '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
        c
      ),
    alertCircle: (c) =>
      svgIcon(
        '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
        c
      ),
    maximize2: (c) =>
      svgIcon(
        '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
        c
      ),
    zoomIn: (c) =>
      svgIcon(
        '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
        c
      ),
    zoomOut: (c) =>
      svgIcon(
        '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/>',
        c
      ),
    chevronLeft: (c) => svgIcon('<path d="m15 18-6-6 6-6"/>', c),
    chevronRight: (c) => svgIcon('<path d="m9 18 6-6-6-6"/>', c),
    fileSpreadsheet: (c) =>
      svgIcon(
        '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2m4 0h2M8 17h2m4 0h2"/>',
        c
      ),
    trash2: (c) =>
      svgIcon(
        '<path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
        c
      ),
    rotateCcw: (c) =>
      svgIcon(
        '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
        c
      ),
    eye: (c) =>
      svgIcon(
        '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
        c
      ),
    eyeOff: (c) =>
      svgIcon(
        '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49m-6.41-.679a3 3 0 0 1-4.242-4.242m7.562 7.562A10.723 10.723 0 0 1 12 19c-5 0-9.27-3.11-11-7.5a10.723 10.723 0 0 1 4.187-4.96M2 2l20 20"/>',
        c
      ),
    keyRound: (c) =>
      svgIcon(
        '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
        c
      ),
    terminal: (c) =>
      svgIcon('<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>', c),
    code2: (c) =>
      svgIcon(
        '<path d="m18 16 4-4-4-4M6 8l-4 4 4 4m8.5-12-5 16"/>',
        c
      ),
    circuitBoard: (c) =>
      svgIcon(
        '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M11 9h4a2 2 0 0 0 2-2V3"/><circle cx="9" cy="9" r="2"/><path d="M7 21v-4a2 2 0 0 1 2-2h4"/><circle cx="15" cy="15" r="2"/>',
        c
      ),
    box: (c) =>
      svgIcon(
        '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
        c
      ),
    video: (c) =>
      svgIcon(
        '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
        c
      ),
    settings: (c) =>
      svgIcon(
        '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
        c
      ),
    externalLink: (c) =>
      svgIcon(
        '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        c
      ),
    cog: (c) =>
      svgIcon(
        '<path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M12 2v2m0 18v-2m4.93-15.07-1.41 1.41M8.48 15.52l-1.41 1.41M20 12h2M2 12h2m13.07 4.93 1.41 1.41M6.34 6.34l1.41 1.41"/>',
        c
      ),
    sigma: (c) =>
      svgIcon('<path d="M18 7V4H6l6 8-6 8h12v-3"/>', c),
    activity: (c) =>
      svgIcon(
        '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
        c
      ),
    github: (c) =>
      svgIcon(
        '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
        c
      ),
    mail: (c) =>
      svgIcon(
        '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        c
      ),
    layers: (c) =>
      svgIcon(
        '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
        c
      ),
    shoppingBag: (c) =>
      svgIcon(
        '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        c
      ),
    tag: (c) =>
      svgIcon(
        '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        c
      ),
    upload: (c) =>
      svgIcon(
        '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
        c
      ),
    image: (c) =>
      svgIcon(
        '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
        c
      ),
    users: (c) =>
      svgIcon(
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        c
      ),
  };

  function statusBadgeHtml(status, overlay) {
    const base =
      "inline-flex items-center rounded-xs border px-2 py-0.5 text-xs font-medium leading-tight whitespace-nowrap";
    if (status === "Award Winner") {
      return `<span class="${base} ${
        overlay
          ? "border-copper/40 bg-card/95 text-copper backdrop-blur-xs shadow-2xs"
          : "border-copper/30 bg-copper-soft text-copper"
      }">Award Winner</span>`;
    }
    if (status === "Deployed") {
      return `<span class="${base} ${
        overlay
          ? "border-lab/30 bg-card/95 text-lab backdrop-blur-xs shadow-2xs"
          : "border-lab/25 bg-lab-soft text-lab"
      }">Deployed</span>`;
    }
    return `<span class="${base} ${
      overlay
        ? "border-border bg-card/95 text-muted-foreground backdrop-blur-xs shadow-2xs"
        : "border-border bg-card text-muted-foreground"
    }">Prototype</span>`;
  }

  function saveButtonHtml(slug, title, showLabel) {
    const saved = window.IEDCAuth ? window.IEDCAuth.isSaved(slug) : false;
    const label = showLabel
      ? saved
        ? "Saved for Future Build"
        : "Save for Future Build"
      : saved
        ? "Saved"
        : "Save";
    return `
      <button
        type="button"
        data-save-slug="${escapeHtml(slug)}"
        data-save-title="${escapeHtml(title)}"
        data-show-label="${showLabel ? "1" : "0"}"
        aria-pressed="${saved ? "true" : "false"}"
        aria-label="${saved ? `Remove ${escapeHtml(title)} from future build list` : `Save ${escapeHtml(title)} for future build`}"
        class="js-save-build inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          showLabel ? "min-h-[34px] shadow-2xs " : ""
        }${
          saved
            ? "border-lab/40 bg-lab-soft/60 text-lab"
            : "border-border bg-card text-muted-foreground hover:border-lab/40 hover:text-lab"
        }"
      >
        ${ICONS.bookmark("size-3.5 shrink-0", saved)}
        ${showLabel ? `<span>${label}</span>` : `<span class="hidden sm:inline">${label}</span>`}
      </button>
    `;
  }

  function updateSaveButtonEl(btn) {
    if (!btn) return;
    const slug = btn.getAttribute("data-save-slug") || "";
    const title = btn.getAttribute("data-save-title") || "";
    const showLabel = btn.getAttribute("data-show-label") === "1";
    const nowSaved = window.IEDCAuth ? window.IEDCAuth.isSaved(slug) : false;

    btn.setAttribute("aria-pressed", nowSaved ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      nowSaved
        ? `Remove ${title} from future build list`
        : `Save ${title} for future build`
    );
    btn.className = `js-save-build inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      showLabel ? "min-h-[34px] shadow-2xs " : ""
    }${
      nowSaved
        ? "border-lab/40 bg-lab-soft/60 text-lab"
        : "border-border bg-card text-muted-foreground hover:border-lab/40 hover:text-lab"
    }`;
    const label = showLabel
      ? nowSaved
        ? "Saved for Future Build"
        : "Save for Future Build"
      : nowSaved
        ? "Saved"
        : "Save";
    btn.innerHTML = `${ICONS.bookmark("size-3.5 shrink-0", nowSaved)}${
      showLabel
        ? `<span>${label}</span>`
        : `<span class="hidden sm:inline">${label}</span>`
    }`;
  }

  let saveSyncSubscribed = false;

  function bindSaveButtons(rootEl) {
    const scope = rootEl || document;
    scope.querySelectorAll(".js-save-build").forEach((btn) => {
      if (btn.dataset.boundSave === "1") return;
      btn.dataset.boundSave = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!window.IEDCAuth) return;
        const slug = btn.getAttribute("data-save-slug") || "";
        window.IEDCAuth.toggleSavedBuild(slug);
        updateSaveButtonEl(btn);
      });
    });

    if (!saveSyncSubscribed && window.IEDCAuth) {
      saveSyncSubscribed = true;
      window.IEDCAuth.subscribe(() => {
        document.querySelectorAll(".js-save-build").forEach(updateSaveButtonEl);
      });
    }
  }

  function resolveTeamMemberProfile(member) {
    const m = member || {};
    const auth = window.IEDCAuth;
    const directory =
      auth && typeof auth.getRegisteredMembers === "function"
        ? auth.getRegisteredMembers()
        : [];
    const uid = String(m.uid || "").trim();
    const nameKey = String(m.name || "").trim().toLowerCase();
    const match =
      directory.find((d) => uid && String(d.uid || d.id || "") === uid) ||
      directory.find(
        (d) => nameKey && String(d.name || "").trim().toLowerCase() === nameKey
      ) ||
      null;
    const avatarImage = safeImageUrl(
      (match && match.avatarImage) || m.avatarImage || "",
      ""
    );
    const rawGithub = (match && match.githubUrl) || m.githubUrl || "";
    const githubUrl = safeHref(rawGithub, { httpOnly: true, fallback: "" });
    return {
      name: String(m.name || (match && match.name) || "Builder"),
      role: String(m.role || (match && match.role) || ""),
      avatarImage,
      githubUrl,
      uid: uid || (match && (match.uid || match.id)) || "",
    };
  }

  function renderTeamAvatarsHtml(team, { sizeClass = "size-6", max = 5 } = {}) {
    const list = Array.isArray(team) ? team.slice(0, max) : [];
    if (list.length === 0) return "";
    const items = list
      .map((member) => {
        const info = resolveTeamMemberProfile(member);
        const initials = escapeHtml((info.name[0] || "B").toUpperCase());
        const title = info.githubUrl
          ? `${info.name} — Open GitHub profile`
          : info.role
            ? `${info.name} (${info.role})`
            : info.name;
        const avatarInner = info.avatarImage
          ? `<img src="${escapeHtml(info.avatarImage)}" alt="${escapeHtml(info.name)}" class="${sizeClass} rounded-full border border-border object-cover" />`
          : `<span aria-hidden="true" class="inline-flex ${sizeClass} items-center justify-center rounded-full border border-lab/30 bg-lab-soft font-mono text-[10px] font-semibold text-lab">${initials}</span>`;

        if (info.githubUrl) {
          return `<a href="${escapeHtml(info.githubUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}" class="inline-flex shrink-0 rounded-full transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">${avatarInner}</a>`;
        }
        return `<span title="${escapeHtml(title)}" class="inline-flex shrink-0 rounded-full">${avatarInner}</span>`;
      })
      .join("");
    const extra = Array.isArray(team) && team.length > max ? team.length - max : 0;
    const extraHtml =
      extra > 0
        ? `<span class="inline-flex ${sizeClass} items-center justify-center rounded-full border border-border bg-muted font-mono text-[10px] font-medium text-muted-foreground">+${extra}</span>`
        : "";
    return `<div class="inline-flex flex-wrap items-center gap-1.5">${items}${extraHtml}</div>`;
  }

  function renderProjectCardHtml(project, options) {
    const opts = options || {};
    const isCommercial = project.projectType === "commercial" && project.product;
    const formatPrice =
      window.IEDC && typeof window.IEDC.formatPriceInr === "function"
        ? window.IEDC.formatPriceInr
        : (n) => `₹${Number(n) || 0}`;
    const commercialBarHtml = isCommercial
      ? `
        <div class="flex items-center justify-between gap-2 rounded-sm border border-copper/30 bg-copper-soft/50 px-2.5 py-1.5 text-xs">
          <span class="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] font-semibold text-copper">
            ${ICONS.tag("size-3 shrink-0")}
            <span>${escapeHtml(formatPrice(project.product.priceInr))}</span>
          </span>
          <span class="font-mono text-[0.6875rem] text-foreground">
            ${escapeHtml(
              project.product.availability === "In Stock"
                ? `${project.product.stockCount} in stock`
                : project.product.availability
            )}
          </span>
        </div>
      `
      : "";
    const specsHtml =
      project.keySpecs && project.keySpecs.length > 0
        ? `
        <dl class="hidden grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 @[540px]:grid">
          ${project.keySpecs
            .slice(0, 2)
            .map(
              (spec) => `
              <div class="min-w-0">
                <dt class="truncate text-[0.6875rem] text-muted-foreground">${escapeHtml(spec.label)}</dt>
                <dd class="truncate font-mono text-xs font-medium tabular-nums text-foreground">${escapeHtml(spec.value)}</dd>
              </div>
            `
            )
            .join("")}
        </dl>
      `
        : "";

    return `
      <article class="project-card-container group flex flex-col animate-enter ${escapeHtml(opts.className || "")}">
        <div class="project-card-layout">
          <a
            href="project.html?slug=${encodeURIComponent(project.slug)}"
            class="project-card-media relative block aspect-16/10 w-full overflow-hidden rounded-md border border-border bg-muted shadow-2xs outline-none transition-colors duration-150 group-hover:border-lab/45 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
          >
            <img
              src="${escapeHtml(safeImageUrl(project.coverImage))}"
              alt="${escapeHtml(project.title)}"
              width="1280"
              height="720"
              ${opts.priority ? 'fetchpriority="high"' : 'loading="lazy"'}
              class="hover-zoom-media h-full w-full object-cover"
            />
            <div class="absolute top-2.5 left-2.5">
              <span class="inline-flex items-center rounded-xs border border-border bg-card/95 px-2 py-0.5 text-xs font-medium text-foreground shadow-2xs backdrop-blur-xs">
                ${escapeHtml(project.domain)}
              </span>
            </div>
            <div class="absolute top-2.5 right-2.5">
              ${statusBadgeHtml(project.status, true)}
            </div>
          </a>

          <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
            <a
              href="project.html?slug=${encodeURIComponent(project.slug)}"
              class="flex min-w-0 flex-1 flex-col gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
            >
              <div class="flex min-w-0 flex-col gap-1.5">
                <div class="flex items-center justify-between gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                  <span class="truncate">${escapeHtml(project.primaryPlatform)}</span>
                  <span class="shrink-0">${escapeHtml(project.year)}</span>
                </div>
                <h3 class="project-card-title font-heading text-lg leading-snug font-semibold text-foreground transition-colors duration-150 group-hover:text-lab">
                  ${escapeHtml(project.title)}
                </h3>
                <p class="line-clamp-2 text-sm leading-relaxed text-pretty text-muted-foreground">
                  ${escapeHtml(project.tagline)}
                </p>
              </div>
              ${specsHtml}
              ${commercialBarHtml}
            </a>

            <div class="flex flex-col gap-2">
              <hr class="border-border" />
              <div class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <div class="flex min-w-0 items-center gap-2">
                  ${renderTeamAvatarsHtml(project.team, { sizeClass: "size-6", max: 4 })}
                  <span class="truncate tabular-nums">
                    ${escapeHtml(project.semester)}
                  </span>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  ${saveButtonHtml(project.slug, project.title, false)}
                  ${
                    isCommercial
                      ? `
                    <a
                      href="products.html?buy=${encodeURIComponent(project.slug)}"
                      class="inline-flex items-center gap-1 rounded-xs font-medium text-copper transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>Product</span>
                      ${ICONS.arrowUpRight("size-3.5")}
                    </a>
                  `
                      : `
                    <a
                      href="project.html?slug=${encodeURIComponent(project.slug)}"
                      class="inline-flex items-center gap-1 rounded-xs font-medium text-foreground transition-colors duration-150 hover:text-lab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Case Study
                      ${ICONS.arrowUpRight("size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5")}
                    </a>
                  `
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  const QUICK_DESTINATIONS = [
    {
      id: "dest-selected",
      label: "Selected Builds",
      description: "Flagship prototypes with interactive subsystem callouts",
      href: "index.html#selected",
      kind: "section",
    },
    {
      id: "dest-works",
      label: "All Lab Works",
      description: "Filter all builds by discipline, year, or status",
      href: "index.html#works",
      kind: "section",
    },
    {
      id: "dest-products",
      label: "Commercial Products Marketplace",
      description: "Browse validated student hardware products, pricing, inventory & orders",
      href: "products.html",
      kind: "route",
    },
    {
      id: "dest-capabilities",
      label: "Lab Capabilities & Workflow",
      description: "PCB prototyping, test bench instrumentation, CNC & 3D print",
      href: "index.html#capabilities",
      kind: "section",
    },
    {
      id: "dest-lab",
      label: "Hardware Lab & Submission Guide",
      description: "Equipment roster and steps to publish your student build",
      href: "lab.html#submit",
      kind: "route",
    },
    {
      id: "dest-developers",
      label: "Website Developers & Credits",
      description: "Meet the student web engineers behind the IEDC Hardware Lab site",
      href: "developers.html",
      kind: "route",
    },
    {
      id: "dest-profile",
      label: "Lab Member Profile & Workbench",
      description: "Manage saved prototypes and submissions",
      href: "profile.html",
      kind: "route",
    },
    {
      id: "dest-login",
      label: "Sign In / Create Lab Account",
      description: "Sign in or register a student or faculty lab account",
      href: "login.html",
      kind: "route",
    },
    /* TEMPORARILY COMMENTED OUT: 6-Digit OTP UI disabled
    {
      id: "dest-otp-verify",
      label: "6-Digit OTP Verification",
      description: "Interactive 3+3 pill verification flow for student & faculty access",
      href: "verify-otp.html",
      kind: "route",
    },
    */
    {
      id: "dest-admin",
      label: "Developer Admin Control Panel",
      description: "Website controls, faculty ID review queue, user roles & catalog administration",
      href: "admin.html",
      kind: "route",
    },
  ];

  function ensureCommandDialog() {
    let dialog = document.getElementById("command-finder-dialog");
    if (dialog) return dialog;

    dialog = document.createElement("dialog");
    dialog.id = "command-finder-dialog";
    dialog.className =
      "lab-dialog m-auto w-[min(38rem,94vw)] overflow-hidden rounded-xl border border-border bg-card p-0 text-foreground shadow-xl";
    dialog.setAttribute("aria-label", "Quick Build & Part Finder");
    dialog.innerHTML = `
      <div class="flex items-center gap-2.5 border-b border-border bg-background px-4 py-3">
        ${ICONS.search("size-4 shrink-0 text-muted-foreground")}
        <input
          id="cmd-search-input"
          type="search"
          autocomplete="off"
          spellcheck="false"
          placeholder="Search builds, STM32, Artix-7, BOM part, or student…"
          aria-label="Search hardware builds and parts"
          class="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          id="cmd-close-btn"
          aria-label="Close finder"
          class="shrink-0 cursor-pointer rounded-xs border border-border bg-card px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground transition-colors hover:border-input hover:text-foreground"
        >
          ESC
        </button>
      </div>
      <div id="cmd-results" role="listbox" aria-label="Search results" class="max-h-[min(26rem,65dvh)] overflow-y-auto overscroll-contain bg-card p-2"></div>
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background px-4 py-2 text-[0.6875rem] text-muted-foreground">
        <span class="inline-flex items-center gap-1.5">
          ${ICONS.cpu("size-3 text-lab")}
          <span>Tap or use ↑↓ + Enter to open</span>
        </span>
        <span id="cmd-count-footer" class="font-mono tabular-nums"></span>
      </div>
    `;
    document.body.appendChild(dialog);

    const input = document.getElementById("cmd-search-input");
    const resultsEl = document.getElementById("cmd-results");
    const closeBtn = document.getElementById("cmd-close-btn");
    const countFooter = document.getElementById("cmd-count-footer");
    let activeIdx = 0;
    let currentItems = [];

    function renderList() {
      const q = (input.value || "").trim().toLowerCase();
      const allProjects = window.IEDCAuth
        ? window.IEDCAuth.getAllProjects()
        : window.IEDC.HARDWARE_PROJECTS;

      if (countFooter) {
        countFooter.textContent = `${allProjects.length} builds indexed`;
      }

      const matchingProjects = !q
        ? allProjects
        : allProjects.filter((project) => {
            const haystack = [
              project.title,
              project.tagline,
              project.domain,
              project.primaryPlatform,
              String(project.year),
              project.semester,
              ...project.team.map((m) => m.name),
              ...project.bom.map((b) => b.partName + " " + b.partNumber),
            ]
              .join(" ")
              .toLowerCase();
            return haystack.includes(q);
          });

      const matchingDest = !q
        ? QUICK_DESTINATIONS
        : QUICK_DESTINATIONS.filter((d) =>
            (d.label + " " + d.description).toLowerCase().includes(q)
          );

      currentItems = [
        ...matchingProjects.map((p) => ({
          href: `project.html?slug=${encodeURIComponent(p.slug)}`,
        })),
        ...matchingDest.map((d) => ({ href: d.href })),
      ];

      if (currentItems.length === 0) {
        activeIdx = 0;
        resultsEl.innerHTML = `
          <div class="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <p class="font-heading text-sm font-semibold text-foreground">No matching builds or parts</p>
            <p class="text-xs text-muted-foreground">Try an MCU like STM32, ESP32, RP2040, Artix-7, or a student name.</p>
            <button type="button" id="cmd-clear-empty" class="mt-1 inline-flex h-7 items-center rounded-sm border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">Clear search</button>
          </div>
        `;
        const clr = document.getElementById("cmd-clear-empty");
        if (clr) {
          clr.addEventListener("click", () => {
            input.value = "";
            renderList();
            input.focus();
          });
        }
        return;
      }

      if (activeIdx >= currentItems.length) activeIdx = currentItems.length - 1;

      const projHtml =
        matchingProjects.length > 0
          ? `
          <div class="flex flex-col gap-1">
            <div class="px-2.5 py-1 font-mono text-[0.6875rem] text-muted-foreground">
              Hardware Builds (${matchingProjects.length})
            </div>
            ${matchingProjects
              .map((project, idx) => {
                const isActive = activeIdx === idx;
                return `
                  <button
                    type="button"
                    role="option"
                    aria-selected="${isActive ? "true" : "false"}"
                    data-cmd-idx="${idx}"
                    class="flex w-full cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors duration-100 ${
                      isActive
                        ? "bg-lab-soft text-foreground"
                        : "text-foreground hover:bg-muted/70"
                    }"
                  >
                    <div class="relative size-10 shrink-0 overflow-hidden rounded-sm border border-border bg-muted">
                      <img src="${escapeHtml(safeImageUrl(project.coverImage))}" alt="" width="40" height="40" class="h-full w-full object-cover" />
                    </div>
                    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span class="truncate font-heading text-sm font-semibold">${escapeHtml(project.title)}</span>
                      <div class="flex items-center gap-2 font-mono text-[0.6875rem] tabular-nums text-muted-foreground">
                        <span class="truncate">${escapeHtml(project.primaryPlatform)}</span>
                        <span aria-hidden="true">·</span>
                        <span class="shrink-0">${escapeHtml(project.year)}</span>
                      </div>
                    </div>
                    <span class="hidden shrink-0 rounded-xs border border-border bg-card px-2 py-0.5 text-[0.6875rem] font-medium sm:inline-flex">${escapeHtml(project.domain)}</span>
                    ${ICONS.arrowUpRight(`size-4 shrink-0 ${isActive ? "text-lab" : "text-muted-foreground"}`)}
                  </button>
                `;
              })
              .join("")}
          </div>
        `
          : "";

      const destHtml =
        matchingDest.length > 0
          ? `
          <div class="flex flex-col gap-1 border-t border-border pt-2">
            <div class="px-2.5 py-1 font-mono text-[0.6875rem] text-muted-foreground">
              Lab Sections &amp; Guides
            </div>
            ${matchingDest
              .map((dest, dIdx) => {
                const flatIdx = matchingProjects.length + dIdx;
                const isActive = activeIdx === flatIdx;
                const icon =
                  dest.kind === "route"
                    ? ICONS.wrench("size-4")
                    : ICONS.compass("size-4");
                return `
                  <button
                    type="button"
                    role="option"
                    aria-selected="${isActive ? "true" : "false"}"
                    data-cmd-idx="${flatIdx}"
                    class="flex w-full cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors duration-100 ${
                      isActive
                        ? "bg-lab-soft text-foreground"
                        : "text-foreground hover:bg-muted/70"
                    }"
                  >
                    <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-lab">
                      ${icon}
                    </span>
                    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span class="text-sm font-medium">${escapeHtml(dest.label)}</span>
                      <span class="truncate text-xs text-muted-foreground">${escapeHtml(dest.description)}</span>
                    </div>
                  </button>
                `;
              })
              .join("")}
          </div>
        `
          : "";

      resultsEl.innerHTML = `<div class="flex flex-col gap-3">${projHtml}${destHtml}</div>`;

      resultsEl.querySelectorAll("[data-cmd-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.getAttribute("data-cmd-idx"));
          if (currentItems[i]) {
            dialog.close();
            window.location.href = currentItems[i].href;
          }
        });
      });
    }

    input.addEventListener("input", () => {
      activeIdx = 0;
      renderList();
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && currentItems.length > 0) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % currentItems.length;
        renderList();
      } else if (e.key === "ArrowUp" && currentItems.length > 0) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
        renderList();
      } else if (e.key === "Enter" && currentItems[activeIdx]) {
        e.preventDefault();
        const href = currentItems[activeIdx].href;
        dialog.close();
        window.location.href = href;
      }
    });

    const closeFinderDialog = () => {
      if (window.IEDCMotion && typeof window.IEDCMotion.closeDialog === "function") {
        window.IEDCMotion.closeDialog(dialog);
      } else {
        dialog.close();
      }
    };

    closeBtn.addEventListener("click", closeFinderDialog);
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeFinderDialog();
    });

    dialog.openFinder = function () {
      input.value = "";
      activeIdx = 0;
      renderList();
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      }
      if (window.IEDCMotion) {
        window.IEDCMotion.animateDialogOpen(dialog);
      }
      input.focus();
    };

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.open) {
          closeFinderDialog();
        } else {
          dialog.openFinder();
        }
      }
    });

    return dialog;
  }

  let headerScrollRaf = 0;
  let headerListenersBound = false;
  let activeDrawerController = null;

  function syncScrollHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    header.classList.toggle("is-scrolled", scrollTop > 10);

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress =
      maxScroll > 20 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
    header.style.setProperty("--scroll-progress", progress.toFixed(4));
  }

  function renderLogoBadge({ logoPath, title, monogram, sizeClass, isFooter = false }) {
    const safeLogo = safeImageUrl(logoPath || "");
    const safeMonogram = escapeHtml(monogram || "");
    const safeTitle = escapeHtml(title || "");
    const isSmall = sizeClass === "size-8";
    const heightCss = isFooter ? "2.75rem" : isSmall ? "2rem" : "2.25rem";
    const padCss = isFooter ? "3px 6px" : "2px 5px";
    const fallbackStyle = isFooter
      ? "display:none;min-width:2.75rem;height:2.75rem;padding:0 0.5rem;font-size:0.75rem;letter-spacing:0.08em;"
      : "display:none;font-size:0.625rem;letter-spacing:0.06em;";
    const imgStyle = `height:${heightCss};width:auto;background:#ffffff;padding:${padCss};`;
    const fallbackMarkup = `<span data-college-logo-fallback class="inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-card font-mono font-semibold text-muted-foreground" style="${fallbackStyle}" title="${safeTitle} logo slot">${safeMonogram}</span>`;

    if (!safeLogo) {
      return fallbackMarkup.replace("display:none;", "");
    }

    return `
      <span class="inline-flex shrink-0 items-center">
        <img
          src="${escapeHtml(safeLogo)}"
          alt="${safeTitle} logo"
          data-logo-fallback
          class="shrink-0 rounded-md border border-border object-contain"
          style="${imgStyle}"
        />
        ${fallbackMarkup}
      </span>
    `;
  }

  function bindLogoFallbacks(root) {
    if (!root) return;
    root.querySelectorAll("img[data-logo-fallback]").forEach((img) => {
      if (img.dataset.fallbackBound === "1") return;
      img.dataset.fallbackBound = "1";
      img.addEventListener("error", () => {
        img.style.display = "none";
        if (img.nextElementSibling) {
          img.nextElementSibling.style.display = "inline-flex";
        }
      });
    });
  }

  function renderInstitutionLogos(sizeClass, { isFooter = false } = {}) {
    const { siteConfig } = window.IEDC;
    const collegeBadge = renderLogoBadge({
      logoPath: siteConfig.collegeLogo,
      title: siteConfig.collegeName,
      monogram: siteConfig.collegeShortName || "IEM",
      sizeClass,
      isFooter,
    });
    const universityBadge = renderLogoBadge({
      logoPath: siteConfig.universityLogo,
      title: siteConfig.universityName,
      monogram: siteConfig.universityShortName || "UEM",
      sizeClass,
      isFooter,
    });
    return `<span class="inline-flex shrink-0 items-center gap-2">${collegeBadge}${universityBadge}</span>`;
  }

  function renderHeader(activeKey) {
    const header = document.getElementById("site-header");
    if (!header) return;

    const { siteConfig } = window.IEDC;
    const auth = window.IEDCAuth;
    const user = auth ? auth.getUser() : null;
    const isAdmin = Boolean(
      user && auth && auth.isDeveloperAdmin && auth.isDeveloperAdmin(user)
    );
    const savedSlugs = auth ? auth.getSavedSlugs() : [];
    const siteSettings =
      auth && typeof auth.getSiteSettings === "function"
        ? auth.getSiteSettings()
        : null;
    const banner = siteSettings && siteSettings.banner ? siteSettings.banner : null;
    const currentPath = window.location.pathname;
    const isProfile = currentPath.endsWith("profile.html");
    const isMac = /Mac|iPhone|iPad|iPod/i.test(
      navigator.platform || navigator.userAgent || ""
    );
    const shortcutHint = isMac ? "⌘K" : "Ctrl K";

    const headerSig = JSON.stringify([
      activeKey || "",
      currentPath,
      user ? user.uid || user.id || "" : "",
      user ? user.name || "" : "",
      user ? user.avatarImage || "" : "",
      isAdmin,
      savedSlugs.length,
      banner ? [Boolean(banner.enabled), banner.tone || "", banner.message || "", banner.ctaLabel || "", banner.href || ""] : null,
    ]);
    if (header.dataset.renderSig === headerSig) {
      return;
    }
    header.dataset.renderSig = headerSig;

    const desktopLinks = siteConfig.navLinks
      .map((item) => {
        const isActive = item.key === activeKey;
        return `
          <a
            href="${item.href}"
            data-nav-key="${escapeHtml(item.key)}"
            ${isActive ? 'aria-current="page"' : ""}
            class="nav-link ${isActive ? "is-active" : ""}"
          >
            ${escapeHtml(item.label)}
          </a>
        `;
      })
      .join("");

    const mobileLinks = siteConfig.navLinks
      .map((item, idx) => {
        const isActive = item.key === activeKey;
        return `
          <a
            href="${item.href}"
            data-nav-key="${escapeHtml(item.key)}"
            ${isActive ? 'aria-current="page"' : ""}
            class="drawer-link drawer-nav-item flex min-h-11 items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              isActive ? "is-active" : ""
            }"
          >
            <span class="inline-flex min-w-0 items-center gap-2.5">
              <span class="font-mono text-[0.6875rem] tabular-nums text-muted-foreground">0${idx + 1}</span>
              <span class="truncate">${escapeHtml(item.label)}</span>
            </span>
            ${ICONS.chevronRight("size-3.5 shrink-0 text-muted-foreground")}
          </a>
        `;
      })
      .join("");

    const authDesktopHtml = user
      ? `
        ${
          isAdmin
            ? `<a href="admin.html" class="nav-text-btn ${currentPath.endsWith("admin.html") ? "is-active" : ""}">${ICONS.shieldCheck("size-3.5 shrink-0 text-copper")}<span>Admin</span></a>`
            : ""
        }
        <a
          href="profile.html"
          class="nav-text-btn ${isProfile ? "is-active" : "nav-text-btn-strong"}"
        >
          ${
            user.avatarImage && safeImageUrl(user.avatarImage)
              ? `<img src="${escapeHtml(safeImageUrl(user.avatarImage))}" alt="" class="size-4.5 rounded-full object-cover" />`
              : `<span aria-hidden="true" class="inline-flex size-4.5 items-center justify-center rounded-full bg-lab font-mono text-[10px] font-semibold text-white">${escapeHtml((user.name[0] || "M").toUpperCase())}</span>`
          }
          <span class="max-w-22 truncate">${escapeHtml(user.name.split(" ")[0])}</span>
          ${
            savedSlugs.length > 0
              ? `<span class="font-mono text-[10px] tabular-nums text-lab">(${savedSlugs.length})</span>`
              : ""
          }
        </a>
      `
      : `
        <a href="login.html" class="nav-text-btn ${currentPath.endsWith("login.html") || currentPath.endsWith("signin.html") ? "is-active" : ""}">
          ${ICONS.user("size-3.5 shrink-0")}
          <span>Sign In</span>
        </a>
      `;

    const authMobileHtml = user
      ? `
        ${
          isAdmin
            ? `<a href="admin.html" class="drawer-link flex min-h-11 items-center justify-between gap-2 rounded-md border border-copper/40 bg-copper-soft/50 px-3 py-2 text-sm font-medium text-copper"><span class="inline-flex items-center gap-2">${ICONS.shieldCheck("size-4 shrink-0")}<span>Developer Admin Panel</span></span>${ICONS.chevronRight("size-3.5")}</a>`
            : ""
        }
        <a href="profile.html" class="drawer-link flex min-h-11 items-center justify-between gap-2 rounded-md border border-lab/30 bg-lab-soft/50 px-3 py-2 text-sm font-medium text-lab">
          <span class="inline-flex min-w-0 items-center gap-2">
            ${ICONS.user("size-4 shrink-0")}
            <span class="truncate">${escapeHtml(user.name)} · Workbench</span>
          </span>
          ${
            savedSlugs.length > 0
              ? `<span class="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-lab">${savedSlugs.length}</span>`
              : ""
          }
        </a>
      `
      : `
        <div class="flex flex-col gap-2">
          <a href="login.html" class="drawer-link inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
            ${ICONS.logIn("size-4 shrink-0")}
            <span>Sign In</span>
          </a>
          <a href="signup.html" class="drawer-link inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
            ${ICONS.plusCircle("size-4 shrink-0")}
            <span>Create Lab Account</span>
          </a>
        </div>
      `;

    header.className = "site-header";

    header.innerHTML = `
      <div class="site-header-inner">
        <a href="index.html" class="group flex min-w-0 items-center gap-2 justify-self-start rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
          <span class="inline-flex shrink-0 items-center gap-2">
            <img
              src="images/iedc-logo-mark.png"
              alt=""
              aria-hidden="true"
              class="size-8 shrink-0 rounded-md object-cover transition-transform duration-150 ease-[var(--ease-out-expo)] group-hover:scale-[1.04] group-active:scale-95"
            />
            <span aria-hidden="true" class="shrink-0 bg-border" style="width:1px;height:1.35rem;"></span>
            ${renderInstitutionLogos("size-8")}
          </span>
          <span class="flex min-w-0 flex-col">
            <span class="truncate font-heading text-[0.9375rem] leading-tight font-semibold text-foreground">${escapeHtml(siteConfig.shortName)}</span>
            <span class="hidden truncate text-xs text-muted-foreground sm:inline">${escapeHtml(siteConfig.collegeName)}</span>
          </span>
        </a>

        <nav aria-label="Primary navigation" class="nav-rail">
          ${desktopLinks}
        </nav>

        <div class="nav-actions-desktop">
          <button type="button" id="cmd-trigger-desktop" aria-label="Open quick build and part finder" class="nav-text-btn">
            ${ICONS.search("size-3.5 shrink-0")}
            <span class="nav-cmd-label">Quick find…</span>
            <kbd class="font-mono text-[0.6875rem] opacity-75">${shortcutHint}</kbd>
          </button>
          <span class="nav-divider" aria-hidden="true"></span>
          ${authDesktopHtml}
          <a href="lab.html#submit" class="nav-text-btn nav-text-btn-strong">
            <span>Submit a Build</span>
            ${ICONS.arrowUpRight("size-3.5 shrink-0")}
          </a>
        </div>

        <div class="nav-actions-mobile">
          <button type="button" id="cmd-trigger-mobile" aria-label="Search builds and parts" class="inline-flex size-10 cursor-pointer items-center justify-center rounded-md bg-transparent text-foreground transition-colors hover:bg-lab-soft/75 hover:text-lab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            ${ICONS.search("size-4")}
          </button>
          <button
            type="button"
            id="mobile-menu-open"
            aria-label="Open navigation menu"
            aria-expanded="false"
            aria-controls="mobile-drawer"
            class="hamburger-btn"
          >
            <span class="hamburger-lines" aria-hidden="true">
              <span class="hamburger-line hamburger-line-1"></span>
              <span class="hamburger-line hamburger-line-2"></span>
              <span class="hamburger-line hamburger-line-3"></span>
            </span>
          </button>
        </div>
      </div>
      <div class="site-scroll-progress" aria-hidden="true"></div>
    `;
    bindLogoFallbacks(header);

    let drawerPortal = document.getElementById("mobile-drawer-portal");
    if (!drawerPortal) {
      drawerPortal = document.createElement("div");
      drawerPortal.id = "mobile-drawer-portal";
      document.body.appendChild(drawerPortal);
    }

    drawerPortal.innerHTML = `
      <div id="drawer-backdrop" class="drawer-backdrop fixed inset-0 z-50 bg-foreground/30 backdrop-blur-xs" aria-hidden="true"></div>
      <aside id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation" aria-hidden="true" class="mobile-drawer fixed inset-y-0 right-0 z-50 flex w-[min(19rem,86vw)] flex-col justify-between gap-4 overflow-y-auto overscroll-contain border-l border-border bg-card px-5 shadow-lg">
        <div class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-2">
                <img
                  src="images/iedc-logo-mark.png"
                  alt=""
                  aria-hidden="true"
                  class="size-8 shrink-0 rounded-md object-cover"
                />
                <span aria-hidden="true" class="shrink-0 bg-border" style="width:1px;height:1.25rem;"></span>
                ${renderInstitutionLogos("size-8")}
              </div>
              <button type="button" id="mobile-menu-close" aria-label="Close navigation menu" class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                ${ICONS.x("size-4")}
              </button>
            </div>
            <div class="min-w-0">
              <div class="truncate font-heading text-[0.9375rem] font-semibold">${escapeHtml(siteConfig.shortName)}</div>
              <div class="truncate text-xs text-muted-foreground">${escapeHtml(siteConfig.collegeName)}</div>
            </div>
          </div>

          <button type="button" id="drawer-cmd-trigger" class="inline-flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-input hover:text-foreground">
            <span class="inline-flex items-center gap-2">
              ${ICONS.search("size-3.5 shrink-0")}
              <span>Search builds, PCBs &amp; BOM…</span>
            </span>
          </button>

          <hr class="border-border" />
          <div class="flex flex-col gap-1">
            <span class="px-3 pb-1 font-mono text-[0.6875rem] font-medium uppercase tracking-wider text-muted-foreground">Navigation</span>
            <nav aria-label="Mobile navigation" class="flex flex-col gap-1">
              ${mobileLinks}
            </nav>
          </div>
        </div>
        <div class="flex flex-col gap-3 border-t border-border pt-3">
          <a href="lab.html#submit" class="drawer-link inline-flex h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-lab">
            <span>Submit a Build</span>
            ${ICONS.arrowUpRight("size-4 shrink-0")}
          </a>
          ${authMobileHtml}
          <p class="pt-1 font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(siteConfig.location)}</p>
        </div>
      </aside>
    `;
    bindLogoFallbacks(drawerPortal);

    const dialog = ensureCommandDialog();
    const cmdDesk = document.getElementById("cmd-trigger-desktop");
    const cmdMob = document.getElementById("cmd-trigger-mobile");
    const cmdDrawer = document.getElementById("drawer-cmd-trigger");
    if (cmdDesk) cmdDesk.addEventListener("click", () => dialog.openFinder());
    if (cmdMob) cmdMob.addEventListener("click", () => dialog.openFinder());

    const openBtn = document.getElementById("mobile-menu-open");
    const closeBtn = document.getElementById("mobile-menu-close");
    const backdrop = document.getElementById("drawer-backdrop");
    const drawer = document.getElementById("mobile-drawer");
    let isOpen = false;
    document.body.style.overflow = "";

    function setDrawer(open) {
      if (open === isOpen || !backdrop || !drawer || !openBtn) return;
      isOpen = open;
      backdrop.classList.toggle("is-open", open);
      drawer.classList.toggle("is-open", open);
      openBtn.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", open ? "false" : "true");
      openBtn.setAttribute("aria-expanded", open ? "true" : "false");
      openBtn.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu"
      );
      document.body.style.overflow = open ? "hidden" : "";
      if (open && closeBtn) {
        closeBtn.focus();
      } else if (!open) {
        openBtn.focus();
      }
    }

    activeDrawerController = {
      isOpen: () => isOpen,
      close: () => setDrawer(false),
    };

    if (cmdDrawer) {
      cmdDrawer.addEventListener("click", () => {
        setDrawer(false);
        dialog.openFinder();
      });
    }
    if (openBtn) openBtn.addEventListener("click", () => setDrawer(!isOpen));
    if (closeBtn) closeBtn.addEventListener("click", () => setDrawer(false));
    if (backdrop) backdrop.addEventListener("click", () => setDrawer(false));

    if (drawer) {
      drawer.querySelectorAll(".drawer-link").forEach((link) => {
        link.addEventListener("click", () => {
          isOpen = false;
          backdrop.classList.remove("is-open");
          drawer.classList.remove("is-open");
          openBtn.classList.remove("is-open");
          drawer.setAttribute("aria-hidden", "true");
          openBtn.setAttribute("aria-expanded", "false");
          openBtn.setAttribute("aria-label", "Open navigation menu");
          document.body.style.overflow = "";
        });
      });

      // Swipe right to dismiss drawer smoothly on touch devices
      let touchStartX = 0;
      let touchStartY = 0;
      drawer.addEventListener(
        "touchstart",
        (e) => {
          if (!isOpen || !e.touches[0]) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        },
        { passive: true }
      );
      drawer.addEventListener(
        "touchend",
        (e) => {
          if (!isOpen || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
          if (dx > 60 && dy < 50) {
            setDrawer(false);
          }
        },
        { passive: true }
      );

      // Keep keyboard focus trapped inside drawer while open
      drawer.addEventListener("keydown", (e) => {
        if (!isOpen || e.key !== "Tab") return;
        const focusables = drawer.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });
    }

    if (!headerListenersBound) {
      headerListenersBound = true;
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          activeDrawerController &&
          activeDrawerController.isOpen()
        ) {
          activeDrawerController.close();
        }
      });
      window.addEventListener(
        "scroll",
        () => {
          if (headerScrollRaf) return;
          headerScrollRaf = window.requestAnimationFrame(() => {
            headerScrollRaf = 0;
            syncScrollHeader();
          });
        },
        { passive: true }
      );
      window.addEventListener(
        "resize",
        () => {
          syncScrollHeader();
          if (
            window.innerWidth >= 1024 &&
            activeDrawerController &&
            activeDrawerController.isOpen()
          ) {
            activeDrawerController.close();
          }
        },
        { passive: true }
      );
    }

    syncScrollHeader();

    let bannerHost = document.getElementById("site-global-banner");
    if (banner && banner.enabled && banner.message) {
      if (!bannerHost) {
        bannerHost = document.createElement("div");
        bannerHost.id = "site-global-banner";
        if (header.parentNode) {
          header.parentNode.insertBefore(bannerHost, header.nextSibling);
        }
      }
      const isWarn = banner.tone === "warning";
      bannerHost.className = `border-b border-border px-4 py-2 text-center text-xs font-medium ${
        isWarn ? "bg-copper-soft text-foreground" : "bg-lab-soft text-foreground"
      }`;
      bannerHost.innerHTML = `
        <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-2">
          <span class="font-mono text-[11px] font-semibold uppercase tracking-wider ${isWarn ? "text-copper" : "text-lab"}">${isWarn ? "Notice" : "Lab Update"}</span>
          <span>${escapeHtml(banner.message)}</span>
          ${
            banner.ctaLabel && banner.href && safeHref(banner.href, { fallback: "" })
              ? `<a href="${escapeHtml(safeHref(banner.href, { fallback: "" }))}" class="inline-flex items-center gap-1 font-semibold ${isWarn ? "text-copper" : "text-lab"} underline underline-offset-4">${escapeHtml(banner.ctaLabel)}</a>`
              : ""
          }
        </div>
      `;
    } else if (bannerHost) {
      bannerHost.remove();
    }
  }

  function setActiveNavKey(activeKey) {
    document.querySelectorAll("[data-nav-key]").forEach((link) => {
      const isMatch = link.getAttribute("data-nav-key") === activeKey;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    const { siteConfig, HARDWARE_PROJECTS } = window.IEDC;
    const auth = window.IEDCAuth;
    const user = auth ? auth.getUser() : null;
    const year = new Date().getFullYear();

    const quickLinks = [
      { label: "Home", href: "index.html" },
      { label: "Selected Builds", href: "index.html#selected" },
      { label: "All Hardware Works", href: "index.html#works" },
      { label: "Commercial Products", href: "products.html" },
      { label: "Lab Capabilities", href: "index.html#capabilities" },
      { label: "Website Developers", href: "developers.html" },
      { label: "Submit a Build", href: "lab.html#submit" },
      {
        label: user ? "Member Workbench" : "Sign In / Workbench",
        href: user ? "profile.html" : "login.html",
      },
    ];

    footer.className = "border-t border-border bg-background text-foreground";
    footer.innerHTML = `
      <div class="mx-auto w-full max-w-328 px-5 pt-14 pb-8 sm:px-8 lg:px-10">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div class="footer-col flex flex-col justify-between gap-6 md:col-span-2 lg:col-span-5">
            <div class="flex flex-col gap-4">
              <div class="flex flex-wrap items-center gap-3 border-b border-border pb-4">
                <img
                  src="images/iedc-logo.png"
                  alt="IEDC — Innovation & Entrepreneurship Development Cell"
                  class="h-11 shrink-0 rounded-md object-contain"
                  style="width: auto;"
                />
                <span aria-hidden="true" class="shrink-0 bg-border" style="width:1px;height:2rem;"></span>
                ${renderInstitutionLogos("h-11", { isFooter: true })}
                <div class="min-w-0">
                  <p class="font-heading text-lg leading-tight font-bold tracking-tight text-foreground">${escapeHtml(siteConfig.shortName)}</p>
                  <p class="font-mono text-[0.6875rem] tracking-wider uppercase text-lab">${escapeHtml(siteConfig.collegeName)}</p>
                </div>
              </div>
              <p class="max-w-lg text-sm leading-relaxed text-pretty text-muted-foreground">
                ${escapeHtml(siteConfig.description)} Dedicated to fostering student prototyping, open schematics, and real-world engineering validation on campus.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-border/70 pt-4 font-mono text-xs text-muted-foreground">
              <span class="inline-flex items-center gap-2 whitespace-nowrap text-lab">
                <span aria-hidden="true" class="size-1.5 rounded-full bg-lab"></span>
                <span>LAB OPERATIONAL</span>
              </span>
              <span aria-hidden="true" class="text-border">·</span>
              <span class="whitespace-nowrap tabular-nums">${((auth && auth.getAllProjects && auth.getAllProjects()) || HARDWARE_PROJECTS).length} documented builds</span>
              <span aria-hidden="true" class="text-border">·</span>
              <span class="whitespace-nowrap">Open Hardware Archive</span>
            </div>
          </div>

          <div class="footer-col lg:col-span-3">
            <h4 class="border-b border-border pb-2.5 font-heading text-sm font-semibold text-foreground">
              Quick Links
            </h4>
            <ul class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-1">
              ${quickLinks
                .map(
                  (link) => `
                  <li>
                    <a
                      href="${link.href}"
                      class="inline-flex items-center gap-1.5 text-muted-foreground transition-colors duration-150 hover:text-lab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>${escapeHtml(link.label)}</span>
                    </a>
                  </li>
                `
                )
                .join("")}
            </ul>
          </div>

          <div class="footer-col flex flex-col gap-4 lg:col-span-4">
            <h4 class="border-b border-border pb-2.5 font-heading text-sm font-semibold text-foreground">
              Contact &amp; Venue
            </h4>
            <div class="flex flex-col gap-1.5 text-sm">
              <p class="font-semibold text-foreground">${escapeHtml(siteConfig.location)}</p>
              <p class="text-xs leading-relaxed text-muted-foreground">${escapeHtml(siteConfig.venueAddress || siteConfig.collegeName)}</p>
              <div class="mt-1.5 flex flex-col gap-1 text-xs">
                <a
                  href="mailto:${escapeHtml(siteConfig.coordinatorEmail)}"
                  class="inline-flex w-fit items-center gap-1.5 font-mono text-foreground transition-colors hover:text-lab"
                >
                  <span>${escapeHtml(siteConfig.coordinatorEmail)}</span>
                </a>
                ${
                  siteConfig.hours
                    ? `<span class="font-mono text-muted-foreground">${escapeHtml(siteConfig.hours)}</span>`
                    : ""
                }
              </div>
            </div>

            ${
              siteConfig.mapEmbedUrl && safeHref(siteConfig.mapEmbedUrl, { httpOnly: true, fallback: "" })
                ? `
              <div class="overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
                <iframe
                  title="${escapeHtml(siteConfig.shortName)} Campus Map"
                  src="${escapeHtml(safeHref(siteConfig.mapEmbedUrl, { httpOnly: true, fallback: "" }))}"
                  width="100%"
                  height="152"
                  style="border: 0"
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                  class="block w-full"
                ></iframe>
                ${
                  siteConfig.mapDirectionsUrl && safeHref(siteConfig.mapDirectionsUrl, { httpOnly: true, fallback: "" })
                    ? `<div class="flex items-center justify-between border-t border-border bg-card px-3 py-1.5 font-mono text-[0.6875rem]">
                        <span class="text-muted-foreground">Campus Makerspace Location</span>
                        <a href="${escapeHtml(safeHref(siteConfig.mapDirectionsUrl, { httpOnly: true, fallback: "" }))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-medium text-lab hover:underline">
                          <span>Open Map</span>
                          ${ICONS.externalLink("size-3")}
                        </a>
                      </div>`
                    : ""
                }
              </div>
            `
                : ""
            }
          </div>
        </div>

        <div class="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p class="font-mono tabular-nums">&copy; ${year} ${escapeHtml(siteConfig.shortName)} · ${escapeHtml(siteConfig.collegeName)}. All rights reserved.</p>
          <div class="flex flex-wrap items-center gap-4">
            <a href="developers.html" class="transition-colors hover:text-foreground">Developers</a>
            <span aria-hidden="true" class="text-border">·</span>
            <a href="lab.html#inventory" class="transition-colors hover:text-foreground">Lab Inventory</a>
            <span aria-hidden="true" class="text-border">·</span>
            <a href="lab.html#submit" class="font-medium text-lab hover:underline">Submit a Build</a>
          </div>
        </div>
      </div>
    `;
    bindLogoFallbacks(footer);
  }

  function renderBenchGrid(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const cells = [
      [2, 2],
      [6, 4],
      [11, 2],
      [16, 1],
      [21, 5],
      [27, 2],
      [33, 3],
      [39, 2],
      [13, 6],
      [29, 6],
    ];

    const rects = cells
      .map(
        ([col, row], idx) =>
          `<rect class="grid-pulse-cell" width="31" height="31" x="${col * 32 + 0.5}" y="${row * 32 + 0.5}" style="animation-delay:${idx * 0.5}s"></rect>`
      )
      .join("");

    const gearTeeth = Array.from({ length: 12 }, (_, idx) => {
      const deg = idx * 30;
      return `<rect x="-3.5" y="-56" width="7" height="11" rx="1.5" transform="rotate(${deg})"></rect>`;
    }).join("");

    const icPins = [-18, -9, 0, 9, 18]
      .map(
        (offset) => `
          <line x1="-26" y1="${offset}" x2="-34" y2="${offset}"></line>
          <line x1="26" y1="${offset}" x2="34" y2="${offset}"></line>
          <line x1="${offset}" y1="-26" x2="${offset}" y2="-34"></line>
          <line x1="${offset}" y1="26" x2="${offset}" y2="34"></line>
        `
      )
      .join("");

    el.innerHTML = `
      <svg aria-hidden="true" class="bench-grid-mask hero-blueprint-parallax pointer-events-none absolute inset-0 size-full text-border">
        <defs>
          <pattern id="bench-grid-${escapeHtml(containerId)}" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.52"></path>
          </pattern>
          <pattern id="bench-major-${escapeHtml(containerId)}" width="128" height="128" patternUnits="userSpaceOnUse">
            <path d="M 128 0 L 0 0 0 128" fill="none" stroke="currentColor" stroke-width="1.15" stroke-opacity="0.78"></path>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bench-grid-${escapeHtml(containerId)})"></rect>
        <rect width="100%" height="100%" fill="url(#bench-major-${escapeHtml(containerId)})"></rect>
        <g>${rects}</g>

        <svg class="hero-blueprint-stage" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
          <!-- Edge-emerging copper PCB traces & connection via pads -->
          <g stroke="var(--copper)" stroke-opacity="0.22" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path class="bp-draw-trace" pathLength="100" d="M 0 132 H 96 L 128 164 H 246 L 270 140 H 386"></path>
            <path class="bp-draw-trace bp-draw-trace-alt" pathLength="100" d="M 0 148 H 84 L 116 180 H 214"></path>
            <path class="bp-draw-trace" pathLength="100" d="M 1440 620 H 1296 L 1264 652 H 1120"></path>
            <path class="bp-draw-trace bp-draw-trace-alt" pathLength="100" d="M 56 760 H 224 L 256 728 H 424"></path>
            <circle class="bp-pulse-node" cx="386" cy="140" r="3.5" fill="var(--background)"></circle>
            <circle class="bp-pulse-node" style="animation-delay:0.9s" cx="214" cy="180" r="3.5" fill="var(--background)"></circle>
            <circle class="bp-pulse-node" style="animation-delay:1.6s" cx="424" cy="728" r="3.5" fill="var(--background)"></circle>
            <circle class="bp-pulse-node" style="animation-delay:2.1s" cx="1120" cy="652" r="3.5" fill="var(--background)"></circle>
          </g>

          <!-- Lab green bus lines & pulsing nodes -->
          <g stroke="var(--lab)" stroke-opacity="0.2" stroke-width="1.4" fill="none">
            <path class="trace-pulse-line" stroke-dasharray="10 10" d="M 510 104 H 672 L 704 136 H 896"></path>
            <circle class="bp-pulse-node bp-pulse-lab" cx="510" cy="104" r="3" fill="var(--background)"></circle>
            <circle class="bp-pulse-node bp-pulse-lab" style="animation-delay:1.3s" cx="896" cy="136" r="3" fill="var(--background)"></circle>
          </g>

          <!-- QFP Microcontroller Footprint -->
          <g transform="translate(88 674)" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1.2" fill="none">
            <rect x="-26" y="-26" width="52" height="52" rx="4"></rect>
            <rect x="-14" y="-14" width="28" height="28" rx="2" stroke="var(--lab)" stroke-opacity="0.25"></rect>
            <circle cx="-18" cy="-18" r="2" fill="var(--copper)" fill-opacity="0.35" stroke="none"></circle>
            ${icPins}
          </g>

          <!-- Mechanical Spur Gear Outline -->
          <g transform="translate(1348 156)">
            <circle cx="0" cy="0" r="66" fill="none" stroke="var(--foreground)" stroke-opacity="0.09" stroke-dasharray="4 4"></circle>
            <line x1="-80" y1="0" x2="80" y2="0" stroke="var(--foreground)" stroke-opacity="0.09" stroke-dasharray="6 4"></line>
            <line x1="0" y1="-80" x2="0" y2="80" stroke="var(--foreground)" stroke-opacity="0.09" stroke-dasharray="6 4"></line>
            <g class="hero-cad-gear" stroke="var(--lab)" stroke-opacity="0.24" stroke-width="1.35" fill="none">
              ${gearTeeth}
              <circle cx="0" cy="0" r="44" fill="var(--background)" fill-opacity="0.35"></circle>
              <circle cx="0" cy="0" r="26" stroke-dasharray="3 3" stroke-opacity="0.18"></circle>
              <circle cx="0" cy="0" r="10" stroke="var(--copper)" stroke-opacity="0.32"></circle>
            </g>
          </g>

          <!-- Oscilloscope / Step-Response Waveform -->
          <g transform="translate(1062 688)" stroke-linecap="round">
            <line x1="0" y1="78" x2="300" y2="78" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1"></line>
            <line x1="0" y1="10" x2="0" y2="98" stroke="var(--foreground)" stroke-opacity="0.14" stroke-width="1"></line>
            <path
              class="trace-pulse-line"
              d="M 0 78 C 24 78 34 14 64 20 C 90 26 102 54 132 45 C 160 36 176 41 212 39 L 300 39"
              fill="none"
              stroke="var(--lab)"
              stroke-opacity="0.32"
              stroke-width="1.6"
              stroke-dasharray="12 6"
            ></path>
          </g>
        </svg>
      </svg>
    `;

    observeOffscreenElement(el);

    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      el.dataset.boundParallax !== "1"
    ) {
      el.dataset.boundParallax = "1";
      const heroSection = el.closest("section");
      const stageEl = el.querySelector(".hero-blueprint-stage");

      if (heroSection && stageEl && typeof window.gsap !== "undefined") {
        const xTo = window.gsap.quickTo(stageEl, "x", { duration: 0.55, ease: "power3.out" });
        const yTo = window.gsap.quickTo(stageEl, "y", { duration: 0.55, ease: "power3.out" });
        const mapCoord = window.gsap.utils.mapRange(-0.5, 0.5, -10, 10);

        heroSection.addEventListener(
          "pointermove",
          (e) => {
            const rect = heroSection.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = window.gsap.utils.clamp(-0.5, 0.5, (e.clientX - rect.left) / rect.width - 0.5);
            const ny = window.gsap.utils.clamp(-0.5, 0.5, (e.clientY - rect.top) / rect.height - 0.5);
            xTo(mapCoord(nx));
            yTo(mapCoord(ny));
          },
          { passive: true }
        );
        heroSection.addEventListener("pointerleave", () => {
          xTo(0);
          yTo(0);
        });
      }
    }
  }

  function observeOffscreenElement(el) {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          el.classList.toggle("is-offscreen", !entry.isIntersecting);
        });
      },
      { threshold: 0 }
    );
    obs.observe(el);
  }

  function renderLabCapabilities(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const { siteConfig } = window.IEDC;

    el.className = "grid gap-5 md:grid-cols-3 md:grid-rows-[auto_1fr_auto]";
    el.innerHTML = siteConfig.labCapabilities
      .map(
        (cap) => `
          <div class="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-2xs md:row-span-3 md:grid md:grid-rows-subgrid md:gap-0">
            <div class="flex flex-col gap-2 pb-4">
              <h3 class="font-heading text-lg font-semibold text-foreground">${escapeHtml(cap.title)}</h3>
              <p class="text-sm leading-relaxed text-muted-foreground">${escapeHtml(cap.description)}</p>
            </div>
            <div aria-hidden="true" class="hidden md:block"></div>
            <div class="flex flex-col items-stretch gap-3">
              <ul class="flex flex-col gap-1.5">
                ${cap.equipment
                  .map(
                    (item) => `
                    <li class="flex items-center gap-2 font-mono text-xs text-foreground">
                      <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-lab"></span>
                      <span>${escapeHtml(item)}</span>
                    </li>
                  `
                  )
                  .join("")}
              </ul>
              <a href="lab.html#inventory" class="mt-1 inline-flex items-center gap-1.5 rounded-xs border-t border-border/60 pt-3 font-mono text-xs font-medium text-lab hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span>Browse Lab Inventory</span>
                ${ICONS.arrowRight("size-3.5")}
              </a>
            </div>
          </div>
        `
      )
      .join("");
  }

  function renderLabPipeline(containerId, subtitle) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const { PIPELINE_STAGES, STAGE_GATES } = window.IEDC;
    let activeIndex = 0;
    let prevFraction = 1 / PIPELINE_STAGES.length;
    let hasMounted = false;

    function draw(focusIdx) {
      const activeStage = PIPELINE_STAGES[activeIndex] || PIPELINE_STAGES[0];
      const gate = STAGE_GATES[activeStage.step];
      const fraction = (activeIndex + 1) / PIPELINE_STAGES.length;
      const startFraction = hasMounted ? prevFraction : fraction;

      el.innerHTML = `
        <div class="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 shadow-2xs sm:p-6">
          <div class="flex flex-col justify-between gap-2 border-b border-border pb-4 sm:flex-row sm:items-end">
            <div class="flex flex-col gap-1">
              <h3 class="font-heading text-base font-semibold text-foreground">Bench-to-Portfolio Signal Path</h3>
              <p class="text-xs text-muted-foreground">${escapeHtml(subtitle)}</p>
            </div>
            <span class="font-mono text-xs tabular-nums text-lab">Stage ${escapeHtml(activeStage.step)} / 0${PIPELINE_STAGES.length}</span>
          </div>

          <div class="relative">
            <div aria-hidden="true" class="pointer-events-none absolute top-7 right-12 left-12 hidden h-0.5 overflow-hidden bg-border md:block">
              <div data-pipeline-bar class="h-full w-full origin-left bg-lab" style="transform: scaleX(${startFraction})"></div>
            </div>

            <div role="tablist" aria-label="Build lifecycle stages" class="relative grid gap-3 sm:grid-cols-2 md:grid-cols-5">
              ${PIPELINE_STAGES.map((stage, idx) => {
                const isSelected = idx === activeIndex;
                const isCompleted = idx <= activeIndex;
                return `
                  <button
                    type="button"
                    role="tab"
                    tabindex="${isSelected ? "0" : "-1"}"
                    aria-selected="${isSelected ? "true" : "false"}"
                    data-stage-idx="${idx}"
                    class="relative z-10 flex cursor-pointer flex-col items-start gap-2 rounded-md border p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "border-lab bg-background shadow-2xs"
                        : "border-border bg-card hover:border-input hover:bg-background/60"
                    }"
                  >
                    <div class="flex w-full items-center justify-between gap-2">
                      <span class="inline-flex size-7 items-center justify-center rounded-sm border font-mono text-xs font-semibold tabular-nums transition-colors duration-150 ${
                        isSelected
                          ? "border-lab bg-lab text-white"
                          : isCompleted
                            ? "border-lab/35 bg-lab-soft text-lab"
                            : "border-border bg-background text-muted-foreground"
                      }">${escapeHtml(stage.step)}</span>
                      <span aria-hidden="true" class="size-2 rounded-full transition-colors duration-150 ${
                        isSelected
                          ? "bg-copper"
                          : isCompleted
                            ? "bg-lab"
                            : "bg-border"
                      }"></span>
                    </div>
                    <span class="font-heading text-[0.9375rem] font-semibold text-foreground">${escapeHtml(stage.title)}</span>
                    <span class="text-xs leading-relaxed text-muted-foreground">${escapeHtml(stage.detail)}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <div role="tabpanel" aria-live="polite" class="rounded-md border border-border bg-background px-4 py-3">
            <dl class="grid gap-3 sm:grid-cols-3 sm:gap-5 animate-enter">
              <div>
                <dt class="font-mono text-[0.6875rem] text-muted-foreground">Deliverable</dt>
                <dd class="mt-0.5 text-xs font-medium text-foreground">${escapeHtml(gate.deliverable)}</dd>
              </div>
              <div>
                <dt class="font-mono text-[0.6875rem] text-muted-foreground">Bench Check</dt>
                <dd class="mt-0.5 font-mono text-xs text-lab">${escapeHtml(gate.verification)}</dd>
              </div>
              <div>
                <dt class="font-mono text-[0.6875rem] text-muted-foreground">Gate Sign-off</dt>
                <dd class="mt-0.5 text-xs font-medium text-foreground">${escapeHtml(gate.signoff)}</dd>
              </div>
            </dl>
          </div>
        </div>
      `;

      el.querySelectorAll("[data-stage-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIndex = Number(btn.getAttribute("data-stage-idx"));
          draw(activeIndex);
        });
        btn.addEventListener("keydown", (e) => {
          const idx = Number(btn.getAttribute("data-stage-idx"));
          let nextIdx = null;
          if (e.key === "ArrowRight") nextIdx = (idx + 1) % PIPELINE_STAGES.length;
          else if (e.key === "ArrowLeft")
            nextIdx = (idx - 1 + PIPELINE_STAGES.length) % PIPELINE_STAGES.length;
          else if (e.key === "Home") nextIdx = 0;
          else if (e.key === "End") nextIdx = PIPELINE_STAGES.length - 1;
          if (nextIdx !== null) {
            e.preventDefault();
            activeIndex = nextIdx;
            draw(nextIdx);
          }
        });
      });

      if (hasMounted && window.IEDCMotion) {
        const barEl = el.querySelector("[data-pipeline-bar]");
        if (barEl) window.IEDCMotion.animatePipelineProgress(barEl, fraction);
        const panelEl = el.querySelector('[role="tabpanel"]');
        if (panelEl) window.IEDCMotion.animateSwap(panelEl, { y: 6, duration: 0.28 });
        window.IEDCMotion.bindTactile(el);
      }
      prevFraction = fraction;
      hasMounted = true;

      if (typeof focusIdx === "number") {
        const target = el.querySelector(`[data-stage-idx="${focusIdx}"]`);
        if (target) target.focus();
      }
    }

    draw();
  }

  function initBenchBookingForm(containerId, options) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const opts = options || {};
    const { siteConfig } = window.IEDC;
    const capabilities = siteConfig.labCapabilities;
    const TIME_SLOTS = [
      "09:00 – 11:00",
      "11:30 – 13:30",
      "14:00 – 16:00",
      "16:30 – 18:30",
    ];

    const matchedGroup =
      capabilities.find((c) => c.title === opts.initialGroup)?.title ||
      capabilities[0].title;

    let selectedGroup = matchedGroup;
    let selectedTool =
      (capabilities.find((c) => c.title === selectedGroup)?.equipment || [])[0] ||
      "";
    let dateVal = "2026-04-20";
    let slotVal = TIME_SLOTS[0];
    let noteVal = String(opts.initialNote || "").trim();
    let confirmed = null;
    let bookingError = "";
    let bookingAuthRequired = false;
    let isSubmitting = false;

    function render() {
      const tools =
        capabilities.find((c) => c.title === selectedGroup)?.equipment || [];
      if (!tools.includes(selectedTool)) selectedTool = tools[0] || "";

      container.innerHTML = `
        <div class="space-y-4">
          ${
            confirmed
              ? `
            <div role="status" aria-live="polite" class="flex items-start gap-3 rounded-lg border border-lab/35 bg-lab-soft/45 p-3.5 text-sm">
              ${ICONS.checkCircle("mt-0.5 size-4 shrink-0 text-lab")}
              <div>
                <p class="font-heading text-sm font-semibold text-foreground">Reserved ${escapeHtml(confirmed.toolName)}</p>
                <p class="mt-0.5 text-xs text-muted-foreground">
                  Confirmed for <span class="font-mono text-foreground">${escapeHtml(confirmed.date)}</span> during
                  <span class="font-mono text-foreground">${escapeHtml(confirmed.slot)}</span>.
                </p>
              </div>
            </div>
          `
              : ""
          }
          ${
            bookingError
              ? `
            <div role="alert" class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-xs text-destructive">
              <div class="flex items-start gap-2">
                ${ICONS.alertCircle("mt-0.5 size-4 shrink-0")}
                <span>${escapeHtml(bookingError)}</span>
              </div>
              ${
                bookingAuthRequired
                  ? `<a href="login.html" class="inline-flex h-8 shrink-0 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-lab">Sign In</a>`
                  : ""
              }
            </div>
          `
              : ""
          }
          <form id="${escapeHtml(containerId)}-form" novalidate class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-group" class="block text-sm font-medium text-foreground">Lab Station</label>
                <select id="${escapeHtml(containerId)}-group" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${capabilities
                    .map(
                      (c) =>
                        `<option value="${escapeHtml(c.title)}" ${c.title === selectedGroup ? "selected" : ""}>${escapeHtml(c.title)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-tool" class="block text-sm font-medium text-foreground">Instrument / Tool</label>
                <select id="${escapeHtml(containerId)}-tool" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${tools
                    .map(
                      (t) =>
                        `<option value="${escapeHtml(t)}" ${t === selectedTool ? "selected" : ""}>${escapeHtml(t)}</option>`
                    )
                    .join("")}
                </select>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-date" class="block text-sm font-medium text-foreground">Session Date</label>
                <input id="${escapeHtml(containerId)}-date" type="date" required value="${escapeHtml(dateVal)}" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-slot" class="block text-sm font-medium text-foreground">2-Hour Window</label>
                <select id="${escapeHtml(containerId)}-slot" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${TIME_SLOTS.map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${s === slotVal ? "selected" : ""}>${escapeHtml(s)}</option>`
                  ).join("")}
                </select>
              </div>
            </div>

            <div class="space-y-1.5">
              <label for="${escapeHtml(containerId)}-note" class="block text-sm font-medium text-foreground">
                Prototype &amp; Test Note <span aria-hidden="true" class="text-copper">*</span>
              </label>
              <input id="${escapeHtml(containerId)}-note" type="text" required value="${escapeHtml(noteVal)}" placeholder="e.g. Probe SPI clock integrity and buck ripple under 3A load" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              <p id="${escapeHtml(containerId)}-note-err" class="hidden items-center gap-1.5 text-xs text-destructive">
                ${ICONS.alertCircle("size-3.5 shrink-0")}
                <span>Enter a short bench purpose or prototype name.</span>
              </p>
            </div>

            <button type="submit" ${isSubmitting ? "disabled" : ""} class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-lab px-4 text-sm font-medium text-white transition-colors hover:bg-lab/90 disabled:opacity-60">
              ${ICONS.calendarCheck("size-4")}
              <span>${isSubmitting ? "Saving Bench Slot…" : "Confirm Bench Slot"}</span>
            </button>
          </form>
        </div>
      `;

      const groupEl = document.getElementById(`${containerId}-group`);
      const toolEl = document.getElementById(`${containerId}-tool`);
      const dateEl = document.getElementById(`${containerId}-date`);
      const slotEl = document.getElementById(`${containerId}-slot`);
      const noteEl = document.getElementById(`${containerId}-note`);
      const noteErrEl = document.getElementById(`${containerId}-note-err`);
      const formEl = document.getElementById(`${containerId}-form`);

      groupEl.addEventListener("change", (e) => {
        selectedGroup = e.target.value;
        selectedTool =
          (capabilities.find((c) => c.title === selectedGroup)?.equipment ||
            [])[0] || "";
        render();
      });
      toolEl.addEventListener("change", (e) => (selectedTool = e.target.value));
      dateEl.addEventListener("change", (e) => (dateVal = e.target.value));
      slotEl.addEventListener("change", (e) => (slotVal = e.target.value));
      noteEl.addEventListener("input", (e) => {
        noteVal = e.target.value;
        if (noteVal.trim()) {
          noteErrEl.classList.add("hidden");
          noteErrEl.classList.remove("flex");
          noteEl.classList.remove("border-destructive");
        }
      });

      formEl.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        bookingError = "";
        bookingAuthRequired = false;
        if (!noteVal.trim()) {
          noteErrEl.classList.remove("hidden");
          noteErrEl.classList.add("flex");
          noteEl.classList.add("border-destructive");
          noteEl.focus();
          return;
        }
        isSubmitting = true;
        render();
        const res = await window.IEDCAuth.addBenchBooking({
          equipmentGroup: selectedGroup,
          toolName: selectedTool,
          date: dateVal,
          slot: slotVal,
          projectNote: noteVal,
        });
        isSubmitting = false;
        if (res && res.ok === false) {
          bookingError = res.error || "Unable to save reservation.";
          bookingAuthRequired = Boolean(res.requiresAuth);
          render();
          return;
        }
        const created = (res && res.booking) || res;
        confirmed = created;
        noteVal = "";
        render();
        if (typeof opts.onSuccess === "function") opts.onSuccess(created);
      });
    }

    render();
  }

  const PROJECT_IMAGE_PRESETS = [
    { label: "Rover Bench", src: "images/projects/autonomous-warehouse-rover.jpg" },
    { label: "LoRaWAN IoT Node", src: "images/projects/lorawan-air-quality-node.jpg" },
    { label: "PCB CNC Mill", src: "images/projects/stm32-cnc-pcb-mill.jpg" },
    { label: "Solar Inverter", src: "images/projects/mppt-solar-micro-inverter.jpg" },
    { label: "FPGA Bench", src: "images/projects/artix7-fpga-dsp-analyzer.jpg" },
    { label: "Bionic Prosthetic", src: "images/projects/emg-bionic-prosthetic-hand.jpg" },
    { label: "Vision Sorting Arm", src: "images/projects/vision-sorting-arm.jpg" },
  ];

  function mountProjectImagesWidget(mountEl, mediaState, options) {
    if (!mountEl || !mediaState) return;
    const opts = options || {};
    const uid = String(opts.prefix || "prj-img").replace(/[^a-zA-Z0-9_-]/g, "");
    const isProductMedia = Boolean(opts.isProduct);
    let uploadErr = "";
    let busyMsg = "";

    function isUploadedCover() {
      return Boolean(mediaState.coverImage && mediaState.coverImage.startsWith("data:image/"));
    }

    function render() {
      const currentCover =
        mediaState.coverImage || PROJECT_IMAGE_PRESETS[0].src;
      const gallery = Array.isArray(mediaState.galleryImages)
        ? mediaState.galleryImages
        : [];
      const canAddMore = gallery.length < 3;

      mountEl.innerHTML = `
        <div class="space-y-3 rounded-lg border border-border bg-background p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="font-mono text-xs font-medium uppercase tracking-wider text-foreground">${isProductMedia ? "Product Photos &amp; Media" : "Project Photos &amp; Bench Evidence"}</p>
              <p class="text-[0.6875rem] text-muted-foreground">${isProductMedia ? "Upload a primary product photo and up to 3 additional product/demo photos (JPG, PNG, WebP)." : "Upload a primary cover photo and up to 3 additional bench/PCB gallery photos (JPG, PNG, WebP)."}</p>
            </div>
            <span class="font-mono text-[11px] text-lab">${isUploadedCover() ? "Custom Cover" : "Preset Cover"} · ${gallery.length}/3 Extra</span>
          </div>

          ${
            uploadErr
              ? `<p role="alert" class="flex items-center gap-1.5 rounded-sm border border-destructive/35 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive">${ICONS.alertCircle("size-3.5 shrink-0")}<span>${escapeHtml(uploadErr)}</span></p>`
              : ""
          }
          ${
            busyMsg
              ? `<p class="font-mono text-xs text-lab">${escapeHtml(busyMsg)}</p>`
              : ""
          }

          <div class="grid gap-3.5 sm:grid-cols-2 sm:items-start">
            <div class="space-y-2">
              <div class="overflow-hidden rounded-md border border-border bg-card">
                <div class="aspect-16/10 w-full overflow-hidden bg-muted">
                  <img src="${escapeHtml(safeImageUrl(currentCover))}" alt="Primary project cover preview" class="h-full w-full object-cover" />
                </div>
              </div>
              <input
                type="text"
                data-cover-caption
                value="${escapeHtml(mediaState.coverCaption || "")}"
                placeholder="Cover caption (e.g. Rev-B assembled PCB on oscilloscope bench)"
                class="h-9 w-full rounded-md border border-input bg-card px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>

            <div class="space-y-2.5">
              <label for="${uid}-cover-file" class="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-card px-3 py-4 text-center transition-colors hover:border-lab/50 hover:bg-muted/45">
                ${ICONS.upload("size-4 text-lab")}
                <span class="text-xs font-medium text-foreground">${isProductMedia ? "Upload Primary Product Photo" : "Upload Primary Project Photo"}</span>
                <span class="font-mono text-[10px] text-muted-foreground">Auto-optimized for student showcase &amp; cloud sync</span>
                <input id="${uid}-cover-file" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" />
              </label>

              <div class="flex items-center gap-2">
                <select data-cover-preset aria-label="Fallback lab preset photo" class="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-2.5 text-xs text-foreground outline-none focus-visible:border-ring">
                  ${PROJECT_IMAGE_PRESETS.map(
                    (p) =>
                      `<option value="${escapeHtml(p.src)}" ${p.src === currentCover ? "selected" : ""}>Preset: ${escapeHtml(p.label)}</option>`
                  ).join("")}
                  ${
                    isUploadedCover()
                      ? `<option value="" selected>Using uploaded photo</option>`
                      : ""
                  }
                </select>
                ${
                  isUploadedCover()
                    ? `<button type="button" data-clear-cover class="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground hover:text-destructive">Reset</button>`
                    : ""
                }
              </div>
            </div>
          </div>

          <div class="border-t border-border/80 pt-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-medium text-foreground">Additional Gallery Photos (${gallery.length}/3)</span>
              ${
                canAddMore
                  ? `
                <label for="${uid}-gallery-files" class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-lab/40 hover:bg-muted">
                  ${ICONS.image("size-3.5 text-lab")}
                  <span>Add Gallery Photos</span>
                  <input id="${uid}-gallery-files" type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" />
                </label>
              `
                  : `<span class="font-mono text-[11px] text-muted-foreground">Maximum 3 extra photos reached</span>`
              }
            </div>

            ${
              gallery.length === 0
                ? `<p class="text-[0.6875rem] text-muted-foreground">Optional: upload close-ups of schematics, PCB layout, enclosures, or field test graphs.</p>`
                : `
              <div class="grid gap-2.5 sm:grid-cols-3">
                ${gallery
                  .map(
                    (g, idx) => `
                  <div class="flex flex-col gap-1.5 rounded-md border border-border bg-card p-2">
                    <div class="relative aspect-16/10 overflow-hidden rounded-sm bg-muted">
                      <img src="${escapeHtml(safeImageUrl(g.src))}" alt="Gallery photo ${idx + 1}" class="h-full w-full object-cover" />
                      <button
                        type="button"
                        data-rm-gallery="${idx}"
                        aria-label="Remove gallery photo ${idx + 1}"
                        class="absolute top-1 right-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-sm bg-card/95 text-foreground shadow-2xs hover:bg-muted hover:text-destructive"
                      >
                        ${ICONS.trash2("size-3")}
                      </button>
                    </div>
                    <input
                      type="text"
                      data-gallery-caption="${idx}"
                      value="${escapeHtml(g.caption || "")}"
                      placeholder="Photo caption…"
                      class="h-8 w-full rounded-sm border border-input bg-background px-2 text-[11px] text-foreground outline-none focus-visible:border-ring"
                    />
                  </div>
                `
                  )
                  .join("")}
              </div>
            `
            }
          </div>
        </div>
      `;

      const coverCaptionInput = mountEl.querySelector("[data-cover-caption]");
      if (coverCaptionInput) {
        coverCaptionInput.addEventListener("input", (ev) => {
          mediaState.coverCaption = ev.target.value;
          if (typeof opts.onChange === "function") opts.onChange();
        });
      }

      const coverFileEl = document.getElementById(`${uid}-cover-file`);
      if (coverFileEl) {
        coverFileEl.addEventListener("change", async (ev) => {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          uploadErr = "";
          busyMsg = "Optimizing cover photo…";
          render();
          const compressFn =
            window.IEDCAuth && window.IEDCAuth.compressProjectImage;
          if (typeof compressFn !== "function") {
            busyMsg = "";
            uploadErr = "Image optimizer unavailable.";
            render();
            return;
          }
          const res = await compressFn(file, "cover");
          busyMsg = "";
          if (!res.ok) {
            uploadErr = res.error || "Unable to read cover photo.";
          } else {
            mediaState.coverImage = res.dataUrl;
            if (!mediaState.coverCaption) {
              mediaState.coverCaption = file.name.replace(/\.[^.]+$/, "");
            }
            if (typeof opts.onChange === "function") opts.onChange();
          }
          render();
        });
      }

      const presetSel = mountEl.querySelector("[data-cover-preset]");
      if (presetSel) {
        presetSel.addEventListener("change", (ev) => {
          if (ev.target.value) {
            uploadErr = "";
            mediaState.coverImage = ev.target.value;
            if (typeof opts.onChange === "function") opts.onChange();
            render();
          }
        });
      }

      const clearCoverBtn = mountEl.querySelector("[data-clear-cover]");
      if (clearCoverBtn) {
        clearCoverBtn.addEventListener("click", () => {
          uploadErr = "";
          mediaState.coverImage = PROJECT_IMAGE_PRESETS[0].src;
          if (typeof opts.onChange === "function") opts.onChange();
          render();
        });
      }

      const galleryInput = document.getElementById(`${uid}-gallery-files`);
      if (galleryInput) {
        galleryInput.addEventListener("change", async (ev) => {
          const files = Array.from(ev.target.files || []);
          if (files.length === 0) return;
          const remaining = 3 - (mediaState.galleryImages || []).length;
          const toProcess = files.slice(0, Math.max(0, remaining));
          if (toProcess.length === 0) return;
          const compressFn =
            window.IEDCAuth && window.IEDCAuth.compressProjectImage;
          if (typeof compressFn !== "function") return;
          uploadErr = "";
          busyMsg = `Optimizing ${toProcess.length} gallery photo${toProcess.length > 1 ? "s" : ""}…`;
          render();
          const nextGallery = (mediaState.galleryImages || []).slice();
          for (const f of toProcess) {
            const res = await compressFn(f, "gallery");
            if (!res.ok) {
              uploadErr = res.error || `Skipped ${f.name}.`;
            } else {
              nextGallery.push({
                src: res.dataUrl,
                caption: f.name.replace(/\.[^.]+$/, ""),
              });
            }
          }
          busyMsg = "";
          mediaState.galleryImages = nextGallery.slice(0, 3);
          if (typeof opts.onChange === "function") opts.onChange();
          render();
        });
      }

      mountEl.querySelectorAll("[data-rm-gallery]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-rm-gallery"));
          mediaState.galleryImages = (mediaState.galleryImages || []).filter(
            (_, i) => i !== idx
          );
          if (typeof opts.onChange === "function") opts.onChange();
          render();
        });
      });

      mountEl.querySelectorAll("[data-gallery-caption]").forEach((inp) => {
        inp.addEventListener("input", (ev) => {
          const idx = Number(inp.getAttribute("data-gallery-caption"));
          if (mediaState.galleryImages && mediaState.galleryImages[idx]) {
            mediaState.galleryImages[idx].caption = ev.target.value;
            if (typeof opts.onChange === "function") opts.onChange();
          }
        });
      });
    }

    render();
  }

  function mountTeamTaggerWidget(mountEl, teamState, options) {
    if (!mountEl || !teamState) return;
    const opts = options || {};
    const uidPrefix = String(opts.prefix || "prj-team").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!Array.isArray(teamState.taggedMembers)) {
      teamState.taggedMembers = [];
    }
    let queryText = "";

    function getCurrentUid() {
      const u = window.IEDCAuth && window.IEDCAuth.getUser ? window.IEDCAuth.getUser() : null;
      return u ? String(u.uid || u.id || "") : "";
    }

    function getSelectableMembers() {
      const auth = window.IEDCAuth;
      const all = auth && typeof auth.getRegisteredMembers === "function"
        ? auth.getRegisteredMembers()
        : [];
      const selfUid = getCurrentUid();
      const alreadyUids = new Set(
        teamState.taggedMembers.map((m) => String(m.uid || "")).filter(Boolean)
      );
      const q = queryText.trim().toLowerCase();
      return all.filter((m) => {
        if (!m || !m.uid || m.uid === selfUid || alreadyUids.has(m.uid)) return false;
        if (!q) return true;
        return (
          String(m.name || "").toLowerCase().includes(q) ||
          String(m.department || "").toLowerCase().includes(q) ||
          String(m.role || "").toLowerCase().includes(q) ||
          String(m.batchYear || "").includes(q)
        );
      });
    }

    mountEl.innerHTML = `
      <div class="space-y-3 rounded-lg border border-border bg-background p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${ICONS.users("size-4 text-lab shrink-0")}
            <div>
              <p class="font-mono text-xs font-medium uppercase tracking-wider text-foreground">Tag Registered Team Members</p>
              <p class="text-[0.6875rem] text-muted-foreground">Search classmates or faculty mentors registered on the website and assign their build role.</p>
            </div>
          </div>
          <span id="${uidPrefix}-count" class="font-mono text-[11px] text-lab"></span>
        </div>

        <div id="${uidPrefix}-selected" class="space-y-2"></div>

        <div class="space-y-1.5">
          <input
            id="${uidPrefix}-search"
            type="search"
            autocomplete="off"
            placeholder="Search registered members by name, department (ECE, CSE), or batch…"
            class="h-9 w-full rounded-md border border-input bg-card px-3 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <div id="${uidPrefix}-suggestions" class="divide-y divide-border overflow-y-auto rounded-md border border-border bg-card" style="max-height:11.5rem"></div>
        </div>
      </div>
    `;

    const countEl = document.getElementById(`${uidPrefix}-count`);
    const selectedEl = document.getElementById(`${uidPrefix}-selected`);
    const searchEl = document.getElementById(`${uidPrefix}-search`);
    const suggestionsEl = document.getElementById(`${uidPrefix}-suggestions`);

    function syncLists() {
      const tagged = teamState.taggedMembers || [];
      if (countEl) {
        countEl.textContent = `${tagged.length}/9 Tagged`;
      }

      if (selectedEl) {
        selectedEl.innerHTML =
          tagged.length === 0
            ? `<p class="text-[0.6875rem] text-muted-foreground">Only you (Project Lead) will be listed unless you tag registered co-builders below.</p>`
            : tagged
                .map(
                  (m, idx) => `
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-lab/30 bg-lab-soft/35 px-2.5 py-2">
                <div class="flex min-w-0 flex-1 items-center gap-2">
                  ${renderTeamAvatarsHtml([m], { sizeClass: "size-7", max: 1 })}
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-xs font-semibold text-foreground">${escapeHtml(m.name)}</p>
                    <p class="font-mono text-[10px] text-muted-foreground">${escapeHtml(m.department)} · Batch ${escapeHtml(m.batchYear)}</p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5">
                  <input
                    type="text"
                    data-tagged-role="${idx}"
                    value="${escapeHtml(m.projectRole || m.role || "")}"
                    placeholder="Role (e.g. Firmware / PCB)"
                    class="h-8 rounded-sm border border-input bg-card px-2 text-[11px] text-foreground outline-none focus-visible:border-ring"
                  />
                  <button
                    type="button"
                    data-untag-idx="${idx}"
                    aria-label="Remove ${escapeHtml(m.name)} from team"
                    class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:text-destructive"
                  >
                    ${ICONS.trash2("size-3")}
                  </button>
                </div>
              </div>
            `
                )
                .join("");

        selectedEl.querySelectorAll("[data-tagged-role]").forEach((inp) => {
          inp.addEventListener("input", () => {
            const idx = Number(inp.getAttribute("data-tagged-role"));
            if (teamState.taggedMembers[idx]) {
              teamState.taggedMembers[idx].projectRole = inp.value;
              if (typeof opts.onChange === "function") opts.onChange();
            }
          });
        });

        selectedEl.querySelectorAll("[data-untag-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-untag-idx"));
            teamState.taggedMembers = teamState.taggedMembers.filter((_, i) => i !== idx);
            if (typeof opts.onChange === "function") opts.onChange();
            syncLists();
          });
        });
      }

      if (suggestionsEl) {
        const matches = getSelectableMembers();
        const atLimit = tagged.length >= 9;
        if (matches.length === 0) {
          const allCount =
            window.IEDCAuth && window.IEDCAuth.getRegisteredMembers
              ? window.IEDCAuth.getRegisteredMembers().length
              : 0;
          suggestionsEl.innerHTML = `<p class="px-3 py-2.5 text-[11px] text-muted-foreground">${
            allCount <= 1
              ? "Other registered website members appear here once they sign in with their account."
              : "No matching registered members found."
          }</p>`;
        } else {
          suggestionsEl.innerHTML = matches
            .slice(0, 12)
            .map(
              (m) => `
            <div class="flex items-center justify-between gap-2 px-3 py-2">
              <div class="min-w-0">
                <p class="truncate text-xs font-medium text-foreground">${escapeHtml(m.name)}</p>
                <p class="font-mono text-[10px] text-muted-foreground">${escapeHtml(m.department)} · Batch ${escapeHtml(m.batchYear)} · ${escapeHtml(m.role)}</p>
              </div>
              <button
                type="button"
                data-tag-uid="${escapeHtml(m.uid)}"
                ${atLimit ? "disabled" : ""}
                class="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-lab/35 bg-lab-soft/45 px-2 text-[11px] font-medium text-lab hover:bg-lab hover:text-white disabled:opacity-45"
              >
                ${ICONS.plusCircle("size-3")}
                <span>Tag</span>
              </button>
            </div>
          `
            )
            .join("");

          suggestionsEl.querySelectorAll("[data-tag-uid]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const targetUid = btn.getAttribute("data-tag-uid") || "";
              const found = matches.find((m) => m.uid === targetUid);
              if (!found || teamState.taggedMembers.length >= 9) return;
              teamState.taggedMembers.push({
                uid: found.uid,
                name: found.name,
                role: found.role,
                projectRole: found.role || "Co-Builder",
                department: found.department,
                batchYear: found.batchYear,
                githubUrl: found.githubUrl || "",
              });
              if (typeof opts.onChange === "function") opts.onChange();
              syncLists();
            });
          });
        }
      }
    }

    if (searchEl) {
      searchEl.addEventListener("input", (ev) => {
        queryText = ev.target.value || "";
        syncLists();
      });
    }

    syncLists();
    if (window.IEDCAuth && typeof window.IEDCAuth.subscribe === "function") {
      const unsub = window.IEDCAuth.subscribe(() => {
        if (!mountEl.isConnected || !suggestionsEl || !suggestionsEl.isConnected) {
          if (typeof unsub === "function") unsub();
          return;
        }
        syncLists();
      });
    }
    return { refresh: syncLists };
  }

  function initBuildSubmissionForm(containerId, options) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const opts = options || {};
    const { HARDWARE_DOMAINS } = window.IEDC;
    const STATUS_OPTIONS = ["Prototype", "Deployed", "Award Winner"];
    const YEAR_OPTIONS = [2026, 2025, 2024];

    let createdBuild = null;
    let projectType = opts.initialType === "commercial" ? "commercial" : "normal";
    const mediaState = {
      coverImage: PROJECT_IMAGE_PRESETS[0].src,
      coverCaption: "",
      galleryImages: [],
    };
    const teamState = {
      taggedMembers: [],
    };

    function render() {
      const isCommercial = projectType === "commercial";
      container.innerHTML = `
        <div class="space-y-5">
          ${
            createdBuild
              ? `
            <div role="status" aria-live="polite" class="flex flex-col gap-2 rounded-lg border border-lab/35 bg-lab-soft/45 p-4 text-sm">
              <div class="flex items-center gap-2">
                ${ICONS.checkCircle("size-4 shrink-0 text-lab")}
                <span class="font-heading text-sm font-semibold text-foreground">Published “${escapeHtml(createdBuild.title)}” (${createdBuild.projectType === "commercial" ? "Commercial Product Listing" : "Academic Archive"})</span>
              </div>
              <p class="text-xs text-muted-foreground">
                ${
                  createdBuild.projectType === "commercial" && createdBuild.product
                    ? `Live for buyers under ${escapeHtml(createdBuild.product.sku)} at ₹${escapeHtml(createdBuild.product.priceInr)} (${escapeHtml(createdBuild.product.stockCount)} units).`
                    : `Archived under ${escapeHtml(createdBuild.domain)} (${escapeHtml(createdBuild.year)}) and indexed in Quick Find.`
                }
              </p>
              <div class="flex flex-wrap gap-2 pt-1">
                <a href="project.html?slug=${encodeURIComponent(createdBuild.slug)}" class="inline-flex h-8 items-center gap-1 rounded-md bg-lab px-3 text-xs font-medium text-white hover:bg-lab/90">
                  Inspect Case Study
                  ${ICONS.arrowUpRight("size-3.5")}
                </a>
                ${
                  createdBuild.projectType === "commercial"
                    ? `
                  <a href="products.html?buy=${encodeURIComponent(createdBuild.slug)}" class="inline-flex h-8 items-center gap-1 rounded-md border border-copper/40 bg-copper-soft px-3 text-xs font-medium text-copper hover:bg-card">
                    View Commercial Listing
                    ${ICONS.arrowUpRight("size-3.5")}
                  </a>
                `
                    : `
                  <a href="index.html#works" class="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-muted">
                    View in Works Archive
                  </a>
                `
                }
              </div>
            </div>
          `
              : ""
          }
          <p class="text-xs text-muted-foreground">
            Fields marked <span aria-hidden="true">*</span> are required. Choose whether this submission is an Academic/Normal project or a Commercial Product listing.
          </p>

          <form id="${escapeHtml(containerId)}-form" novalidate class="space-y-4">
            <div class="rounded-lg border border-border bg-background p-3.5 space-y-2">
              <label for="${escapeHtml(containerId)}-type" class="block font-mono text-xs font-medium uppercase tracking-wider text-foreground">Project Classification <span aria-hidden="true" class="text-copper">*</span></label>
              <select id="${escapeHtml(containerId)}-type" name="projectType" class="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                <option value="normal" ${!isCommercial ? "selected" : ""}>1. Normal Project (Academic Evaluation &amp; Portfolio Archive)</option>
                <option value="commercial" ${isCommercial ? "selected" : ""}>2. Commercial Project Product (Pricing, Inventory &amp; Buyer Listing)</option>
              </select>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-title" class="block text-sm font-medium">Project Title <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="${escapeHtml(containerId)}-title" name="title" required placeholder="e.g. Vayu-2 Telemetry Gimbal" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p data-err-for="title" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-platform" class="block text-sm font-medium">Primary Platform <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="${escapeHtml(containerId)}-platform" name="primaryPlatform" required placeholder="e.g. STM32G431 + TMC2209" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p data-err-for="primaryPlatform" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
              </div>
            </div>

            <div class="space-y-1.5">
              <label for="${escapeHtml(containerId)}-tagline" class="block text-sm font-medium">One-Line Tagline <span aria-hidden="true" class="text-copper">*</span></label>
              <input id="${escapeHtml(containerId)}-tagline" name="tagline" required placeholder="Closed-loop 2-axis optical tracker with CAN-FD telemetry at 400 Hz" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              <p data-err-for="tagline" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
            </div>

            <div class="grid gap-4 sm:grid-cols-4">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-domain" class="block text-sm font-medium">Domain</label>
                <select id="${escapeHtml(containerId)}-domain" name="domain" class="h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${HARDWARE_DOMAINS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("")}
                </select>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-status" class="block text-sm font-medium">Stage</label>
                <select id="${escapeHtml(containerId)}-status" name="status" class="h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${STATUS_OPTIONS.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")}
                </select>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-year" class="block text-sm font-medium">Year</label>
                <select id="${escapeHtml(containerId)}-year" name="year" class="h-10 w-full rounded-lg border border-input bg-background px-2.5 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  ${YEAR_OPTIONS.map((y) => `<option value="${y}">${y}</option>`).join("")}
                </select>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-semester" class="block text-sm font-medium">Semester</label>
                <input id="${escapeHtml(containerId)}-semester" name="semester" value="S6 · IEDC" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-speclabel" class="block text-sm font-medium">Measured Metric Label</label>
                <input id="${escapeHtml(containerId)}-speclabel" name="keySpecLabel" value="Control Loop" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-specval" class="block text-sm font-medium">Measured Value <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="${escapeHtml(containerId)}-specval" name="keySpecValue" required placeholder="e.g. 95.4% at 120W" class="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p data-err-for="keySpecValue" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-github" class="block text-sm font-medium">Repository URL (Optional)</label>
                <input id="${escapeHtml(containerId)}-github" name="githubUrl" type="url" placeholder="https://github.com/…" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-problem" class="block text-sm font-medium">Problem Statement <span aria-hidden="true" class="text-copper">*</span></label>
                <textarea id="${escapeHtml(containerId)}-problem" name="problemStatement" rows="3" required placeholder="Describe the physical or campus constraint this prototype solves…" class="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"></textarea>
                <p data-err-for="problemStatement" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-arch" class="block text-sm font-medium">Architecture Summary <span aria-hidden="true" class="text-copper">*</span></label>
                <textarea id="${escapeHtml(containerId)}-arch" name="architectureSummary" rows="3" required placeholder="Summarize board layers, buses, firmware loop, and testbench outcome…" class="${"w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"}"></textarea>
                <p data-err-for="architectureSummary" class="hidden items-center gap-1.5 text-xs text-destructive"></p>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-sensors" class="block text-sm font-medium">Key Sensors / Actuators (Optional)</label>
                <input id="${escapeHtml(containerId)}-sensors" name="sensors" placeholder="e.g. BME688, INA219, TMC2209" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
              <div class="space-y-1.5">
                <label for="${escapeHtml(containerId)}-software" class="block text-sm font-medium">Firmware / CAD Stack (Optional)</label>
                <input id="${escapeHtml(containerId)}-software" name="softwareStack" placeholder="e.g. FreeRTOS, KiCad 8, Fusion 360" class="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>
            </div>

            <div id="${escapeHtml(containerId)}-team-mount"></div>

            <div id="${escapeHtml(containerId)}-images-mount"></div>

            ${
              isCommercial
                ? `
              <div class="grid gap-4 rounded-lg border border-copper/30 bg-copper-soft/50 p-4 sm:grid-cols-4">
                <div class="space-y-1.5">
                  <label for="${escapeHtml(containerId)}-price" class="block text-xs font-medium text-foreground">Price (INR) <span class="text-copper">*</span></label>
                  <input id="${escapeHtml(containerId)}-price" name="priceInr" type="number" min="100" step="50" value="4500" class="h-10 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
                <div class="space-y-1.5">
                  <label for="${escapeHtml(containerId)}-stock" class="block text-xs font-medium text-foreground">Inventory Qty <span class="text-copper">*</span></label>
                  <input id="${escapeHtml(containerId)}-stock" name="stockCount" type="number" min="0" value="5" class="h-10 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
                <div class="space-y-1.5">
                  <label for="${escapeHtml(containerId)}-avail" class="block text-xs font-medium text-foreground">Availability</label>
                  <select id="${escapeHtml(containerId)}-avail" name="availability" class="h-10 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                    <option value="In Stock">In Stock</option>
                    <option value="Made to Order">Made to Order</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <label for="${escapeHtml(containerId)}-sku" class="block text-xs font-medium text-foreground">Product SKU</label>
                  <input id="${escapeHtml(containerId)}-sku" name="sku" placeholder="IEDC-PRD-104" class="h-10 w-full rounded-lg border border-input bg-card px-3 font-mono text-xs uppercase outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                </div>
              </div>
            `
                : ""
            }

            <button type="submit" class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-lab">
              ${ICONS.plusCircle("size-4")}
              <span>${isCommercial ? "Publish Commercial Product Listing" : "Publish Prototype to Archive"}</span>
            </button>
          </form>
        </div>
      `;

      const teamMountEl = document.getElementById(`${containerId}-team-mount`);
      if (teamMountEl) {
        mountTeamTaggerWidget(teamMountEl, teamState, {
          prefix: `${containerId}-tm`,
        });
      }

      const imagesMountEl = document.getElementById(`${containerId}-images-mount`);
      if (imagesMountEl) {
        mountProjectImagesWidget(imagesMountEl, mediaState, {
          prefix: `${containerId}-img`,
        });
      }

      const typeSelect = document.getElementById(`${containerId}-type`);
      if (typeSelect) {
        typeSelect.addEventListener("change", (ev) => {
          projectType = ev.target.value === "commercial" ? "commercial" : "normal";
          render();
        });
      }

      const form = document.getElementById(`${containerId}-form`);
      const requiredFields = [
        { name: "title", msg: "Project title is required." },
        { name: "primaryPlatform", msg: "Primary compute or controller platform is required." },
        { name: "tagline", msg: "One-line tagline is required." },
        { name: "keySpecValue", msg: "Measured specification value is required." },
        { name: "problemStatement", msg: "Problem statement is required." },
        { name: "architectureSummary", msg: "System architecture summary is required." },
      ];

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        let firstBad = null;
        for (const f of requiredFields) {
          const inputEl = form.elements.namedItem(f.name);
          const errEl = form.querySelector(`[data-err-for="${f.name}"]`);
          const val = (inputEl && inputEl.value || "").trim();
          if (!val) {
            if (errEl) {
              errEl.innerHTML = `${ICONS.alertCircle("size-3.5 shrink-0")}<span>${escapeHtml(f.msg)}</span>`;
              errEl.classList.remove("hidden");
              errEl.classList.add("flex");
            }
            if (inputEl) inputEl.classList.add("border-destructive");
            if (!firstBad && inputEl) firstBad = inputEl;
          } else {
            if (errEl) {
              errEl.classList.add("hidden");
              errEl.classList.remove("flex");
            }
            if (inputEl) inputEl.classList.remove("border-destructive");
          }
        }
        if (firstBad) {
          firstBad.focus();
          return;
        }

        const data = new FormData(form);
        const created = window.IEDCAuth.addSubmittedBuild({
          projectType: data.get("projectType") || projectType,
          title: data.get("title"),
          tagline: data.get("tagline"),
          domain: data.get("domain"),
          year: Number(data.get("year")),
          semester: data.get("semester"),
          status: data.get("status"),
          primaryPlatform: data.get("primaryPlatform"),
          problemStatement: data.get("problemStatement"),
          architectureSummary: data.get("architectureSummary"),
          sensors: data.get("sensors"),
          softwareStack: data.get("softwareStack"),
          keySpecLabel: data.get("keySpecLabel"),
          keySpecValue: data.get("keySpecValue"),
          githubUrl: data.get("githubUrl"),
          coverImage: mediaState.coverImage,
          coverCaption: mediaState.coverCaption,
          galleryImages: mediaState.galleryImages.slice(),
          taggedMembers: teamState.taggedMembers.slice(),
          priceInr: data.get("priceInr"),
          stockCount: data.get("stockCount"),
          availability: data.get("availability"),
          sku: data.get("sku"),
        });
        if (created && created.cloudPromise) {
          created.cloudPromise.then(() => {
            if (created.cloudError) {
              createdBuild = created;
              render();
              return;
            }
            mediaState.coverImage = PROJECT_IMAGE_PRESETS[0].src;
            mediaState.coverCaption = "";
            mediaState.galleryImages = [];
            teamState.taggedMembers = [];
            createdBuild = created;
            render();
            if (typeof opts.onSuccess === "function") opts.onSuccess(created);
          });
        } else {
          mediaState.coverImage = PROJECT_IMAGE_PRESETS[0].src;
          mediaState.coverCaption = "";
          mediaState.galleryImages = [];
          teamState.taggedMembers = [];
          createdBuild = created;
          render();
          if (typeof opts.onSuccess === "function") opts.onSuccess(created);
        }
      });
    }

    render();
  }

  function startSlowHeadingTyping(
    el,
    {
      prefixText = "",
      accentText = "",
      charDelay = 95,
      spaceDelay = 135,
      periodDelay = 280,
      startDelay = 220,
      holdCaretMs = 900,
    } = {}
  ) {
    if (!el) return;
    const fullText = prefixText + accentText;
    if (!fullText) return;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const finalHtml = accentText
      ? `${escapeHtml(prefixText)}<span class="text-lab">${escapeHtml(accentText)}</span>`
      : escapeHtml(prefixText);

    el.classList.add("typing-host");
    el.innerHTML =
      `<span class="sr-only">${escapeHtml(fullText)}</span>` +
      `<span class="typing-ghost" aria-hidden="true">${finalHtml}</span>` +
      `<span class="typing-overlay" aria-hidden="true"><span data-typed-prefix></span><span data-typed-accent class="text-lab"></span><span class="typing-caret is-blinking"></span></span>`;

    const prefixNode = el.querySelector("[data-typed-prefix]");
    const accentNode = el.querySelector("[data-typed-accent]");
    const caretEl = el.querySelector(".typing-caret");
    if (!prefixNode || !accentNode || !caretEl) return;

    let idx = 0;
    let timerId = 0;
    let started = false;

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
        caretEl.classList.remove("is-blinking");
        const ch = fullText[idx - 1];
        const delay = ch === " " ? spaceDelay : ch === "." ? periodDelay : charDelay;
        timerId = window.setTimeout(tick, delay);
      } else {
        caretEl.classList.add("is-blinking");
        timerId = window.setTimeout(() => {
          caretEl.classList.remove("is-blinking");
          caretEl.classList.add("is-done");
          timerId = window.setTimeout(() => {
            el.classList.remove("typing-host");
            el.innerHTML = finalHtml;
          }, 460);
        }, holdCaretMs);
      }
    }

    function begin() {
      if (started) return;
      started = true;
      timerId = window.setTimeout(tick, startDelay);
    }

    if (document.fonts && document.fonts.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 350)),
      ]).then(begin);
    } else {
      begin();
    }

    window.addEventListener(
      "beforeunload",
      () => {
        if (timerId) window.clearTimeout(timerId);
      },
      { once: true }
    );
  }

  window.IEDC = Object.assign(window.IEDC || {}, {
    escapeHtml,
    safeHref,
    safeImageUrl,
    ICONS,
    statusBadgeHtml,
    saveButtonHtml,
    bindSaveButtons,
    renderProjectCardHtml,
    renderTeamAvatarsHtml,
    resolveTeamMemberProfile,
    renderHeader,
    setActiveNavKey,
    renderFooter,
    renderBenchGrid,
    observeOffscreenElement,
    renderLabCapabilities,
    renderLabPipeline,
    startSlowHeadingTyping,
    initBuildSubmissionForm,
    mountProjectImagesWidget,
    mountTeamTaggerWidget,
    PROJECT_IMAGE_PRESETS,
  });
})();
