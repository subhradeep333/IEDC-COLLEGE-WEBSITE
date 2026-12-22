(function () {
  const STORAGE_KEY = "iedc_lab_workbench_v2";
  const EMAIL_LINK_STORAGE_KEY = "iedc_email_link_pending_v1";
  const DEV_SESSION_STORAGE_KEY = "iedc_dev_session_v1";
  const DEV_FIXED_NAME = "subhradeep";
  const DEV_FIXED_PASS = "12345678";

  const DEVELOPER_ADMIN_EMAIL = "subradeeproychowdhury@gmail.com";
  const DEVELOPER_ADMIN_EMAILS = [DEVELOPER_ADMIN_EMAIL];

  const DEFAULT_SITE_SETTINGS = {
    banner: {
      enabled: false,
      tone: "info",
      message: "",
      ctaLabel: "",
      href: "",
    },
    featuredSlug: "",
    selectedSlugs: [],
    hiddenBuiltinSlugs: [],
    projectOverrides: {},
    labBayStatuses: {},
    submissionsOpen: true,
    bookingsOpen: true,
    updatedBy: "",
    updatedAt: "",
  };

  const DOMAIN_COVER_IMAGES = {
    Robotics: "images/projects/autonomous-warehouse-rover.jpg",
    IoT: "images/projects/lorawan-air-quality-node.jpg",
    Embedded: "images/projects/stm32-cnc-pcb-mill.jpg",
    "VLSI & FPGA": "images/projects/artix7-fpga-dsp-analyzer.jpg",
    "Power & Energy": "images/projects/mppt-solar-micro-inverter.jpg",
    "Assistive Tech": "images/projects/emg-bionic-prosthetic-hand.jpg",
  };

  const cloudConfigured = Boolean(
    window.IEDC_IS_SUPABASE_CONFIGURED && window.IEDC_SUPABASE_CONFIG
  );

  function createDefaultState() {
    return {
      activeMemberId: null,
      members: [],
      savedByMember: {},
      savedNotesByMember: {},
      guestSavedSlugs: [],
      guestSavedNotes: {},
      submittedBuilds: [],
      productOrders: [],
      productStockDelta: {},
      siteSettings: JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
      facultyAllowlist: [],
      adminAllowlist: [],
      bookings: [],
      componentRequests: [],
      inventoryOverrides: {},
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const LEGACY_IDS = new Set([
        "member-arjun",
        "member-sneha",
        "member-suresh",
        "member-dev-admin",
      ]);
      const filteredMembers = Array.isArray(parsed.members)
        ? parsed.members.filter((m) => m && !LEGACY_IDS.has(m.id))
        : [];
      const activeIdRaw = cloudConfigured ? null : parsed.activeMemberId ?? null;
      return {
        activeMemberId:
          activeIdRaw && !LEGACY_IDS.has(activeIdRaw) ? activeIdRaw : null,
        members: filteredMembers,
        savedByMember: parsed.savedByMember || fallback.savedByMember,
        savedNotesByMember:
          parsed.savedNotesByMember && typeof parsed.savedNotesByMember === "object"
            ? parsed.savedNotesByMember
            : fallback.savedNotesByMember,
        guestSavedSlugs: Array.isArray(parsed.guestSavedSlugs)
          ? parsed.guestSavedSlugs
          : [],
        guestSavedNotes:
          parsed.guestSavedNotes && typeof parsed.guestSavedNotes === "object"
            ? parsed.guestSavedNotes
            : {},
        submittedBuilds: Array.isArray(parsed.submittedBuilds)
          ? parsed.submittedBuilds
          : [],
        productOrders: Array.isArray(parsed.productOrders)
          ? parsed.productOrders
          : [],
        productStockDelta:
          parsed.productStockDelta && typeof parsed.productStockDelta === "object"
            ? parsed.productStockDelta
            : {},
        siteSettings:
          parsed.siteSettings && typeof parsed.siteSettings === "object"
            ? Object.assign(
                JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
                parsed.siteSettings
              )
            : JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
        facultyAllowlist: Array.isArray(parsed.facultyAllowlist)
          ? parsed.facultyAllowlist
          : [],
        adminAllowlist: Array.isArray(parsed.adminAllowlist)
          ? parsed.adminAllowlist
          : [],
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        componentRequests: Array.isArray(parsed.componentRequests)
          ? parsed.componentRequests
          : [],
        inventoryOverrides:
          parsed.inventoryOverrides && typeof parsed.inventoryOverrides === "object"
            ? parsed.inventoryOverrides
            : {},
      };
    } catch {
      return fallback;
    }
  }

  let state = loadState();
  const listeners = new Set();

  let sbClient = null;
  let sbReady = !cloudConfigured;
  let cloudInitError = "";
  let cloudUser = null;
  let cloudSavedSlugs = [];
  let cloudSavedNotes = {};
  let cloudProjects = [];
  let cloudMemberDirectory = [];
  let cloudProductOrders = [];
  let cloudSiteSettings = null;
  let cloudFacultyAllowlist = [];
  let cloudAdminAllowlist = [];
  let publicChannel = null;
  let userChannel = null;

  let readyResolve;
  const readyPromise = new Promise((resolve) => {
    readyResolve = resolve;
  });
  if (!cloudConfigured) {
    readyResolve(true);
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(getUser());
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  function commit(updater) {
    state = updater(state);
    saveState();
    notify();
  }

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    const rounded = Math.round(n);
    return Math.min(max, Math.max(min, rounded));
  }

  function slugifyTitle(str) {
    return String(str || "project")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }

  function formatSupabaseError(err, fallbackMsg) {
    if (!err) return fallbackMsg || "Request failed.";
    const msg = String(err.message || err.error_description || "").trim();
    const lower = msg.toLowerCase();
    if (lower.includes("invalid login credentials")) {
      return "Incorrect email or password. Double-check your credentials and try again.";
    }
    if (lower.includes("user already registered") || lower.includes("already been registered")) {
      return "An account with this email already exists. Try signing in instead.";
    }
    if (lower.includes("email not confirmed")) {
      return "Please confirm your email address before signing in (or disable email confirmation in Supabase Auth settings).";
    }
    if (lower.includes("password should be at least")) {
      return "Password must be at least 6 characters.";
    }
    if (lower.includes("row-level security") || err.code === "42501") {
      return "Permission denied by Supabase Row Level Security. Verify you are signed in with the required role.";
    }
    return msg || fallbackMsg || "Request failed.";
  }

  // ---------------------------------------------------------------------------
  // DB <-> App Mappers
  // ---------------------------------------------------------------------------
  function mapDbUserToApp(row) {
    if (!row) return null;
    const accountType = row.account_type === "faculty" ? "faculty" : "student";
    return {
      id: row.uid,
      uid: row.uid,
      name: row.name || "Lab Member",
      email: row.email || "",
      department: row.department || "ECE",
      batchYear: clampInt(row.batch_year, 2020, 2040, accountType === "faculty" ? 2024 : 2027),
      role: row.role || (accountType === "faculty" ? "Faculty Advisor" : "Student Builder"),
      accountType,
      facultyApproved: Boolean(row.faculty_approved),
      focus: row.focus || "",
      githubUrl: row.github_url || "",
      linkedinUrl: row.linkedin_url || "",
      avatarUrl: row.avatar_url || "",
      collegeIdNumber: row.college_id_number || "",
      idCardImage: row.id_card_image || "",
      idVerificationStatus: row.id_verification_status || "Not Submitted",
      idVerificationNote: row.id_verification_note || "",
      clearanceLevel: row.clearance_level || "Orientation Pending",
      savedSlugs: Array.isArray(row.saved_slugs) ? row.saved_slugs : [],
      savedNotes: row.saved_notes && typeof row.saved_notes === "object" ? row.saved_notes : {},
      joinedAt: row.joined_at || new Date().toISOString().slice(0, 10),
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      emailVerified: true,
    };
  }

  function mapDbDirectoryToApp(row) {
    if (!row) return null;
    return {
      uid: row.uid,
      id: row.uid,
      name: row.name || "Lab Member",
      department: row.department || "ECE",
      batchYear: clampInt(row.batch_year, 2020, 2040, 2027),
      role: row.role || "Student Builder",
      accountType: row.account_type === "faculty" ? "faculty" : "student",
      facultyApproved: Boolean(row.faculty_approved),
      githubUrl: row.github_url || "",
      avatarUrl: row.avatar_url || "",
      clearanceLevel: row.clearance_level || "Orientation Pending",
      idVerificationStatus: row.id_verification_status || "Not Submitted",
    };
  }

  function mapDbProjectToApp(row) {
    if (!row) return null;
    return {
      slug: row.slug,
      trackingId: row.tracking_id || "",
      trackingStatus: row.tracking_status || "Pending Review",
      projectType: row.project_type === "commercial" ? "commercial" : "normal",
      title: row.title || "Untitled Prototype",
      tagline: row.tagline || "",
      domain: row.domain || "Embedded",
      year: clampInt(row.year, 2020, 2040, 2026),
      semester: row.semester || "S6 · IEDC",
      status: row.status || "Prototype",
      primaryPlatform: row.primary_platform || "Embedded MCU",
      coverImage: row.cover_image || "images/projects/autonomous-warehouse-rover.jpg",
      galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images : [],
      problemStatement: row.problem_statement || "",
      architectureSummary: row.architecture_summary || "",
      lessonsLearned: row.lessons_learned || "",
      keySpecs: Array.isArray(row.key_specs) ? row.key_specs : [],
      bom: Array.isArray(row.bom) ? row.bom : [],
      team: Array.isArray(row.team) ? row.team : [],
      taggedMemberUids: Array.isArray(row.tagged_member_uids) ? row.tagged_member_uids : [],
      mentor: row.mentor || "IEDC Bench Review Queue",
      links: row.links && typeof row.links === "object" ? row.links : {},
      authorUid: row.author_uid || "",
      authorName: row.author_name || "Student Builder",
      product: row.product || undefined,
      academicReview: row.academic_review || undefined,
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      cloudSynced: true,
    };
  }

  function mapAppProjectToDb(proj, fallbackUid) {
    const clean = sanitizeProjectForDb(proj, fallbackUid);
    return {
      slug: clean.slug,
      tracking_id: clean.trackingId,
      tracking_status: clean.trackingStatus,
      project_type: clean.projectType,
      title: clean.title,
      tagline: clean.tagline,
      domain: clean.domain,
      year: clean.year,
      semester: clean.semester,
      status: clean.status,
      primary_platform: clean.primaryPlatform,
      cover_image: clean.coverImage,
      gallery_images: clean.galleryImages || [],
      problem_statement: clean.problemStatement,
      architecture_summary: clean.architectureSummary,
      lessons_learned: clean.lessonsLearned || "",
      key_specs: clean.keySpecs || [],
      bom: clean.bom || [],
      team: clean.team || [],
      tagged_member_uids: clean.taggedMemberUids || [],
      mentor: clean.mentor,
      links: clean.links || {},
      author_uid: clean.authorUid,
      author_name: clean.authorName,
      product: clean.projectType === "commercial" ? clean.product || null : null,
      academic_review: clean.projectType === "normal" ? clean.academicReview || null : null,
      created_at: clean.createdAt || new Date().toISOString(),
      updated_at: clean.updatedAt || new Date().toISOString(),
    };
  }

  function mapDbSiteSettingsToApp(row) {
    if (!row) return JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS));
    return Object.assign(JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)), {
      banner: row.banner || DEFAULT_SITE_SETTINGS.banner,
      featuredSlug: row.featured_slug || "",
      selectedSlugs: Array.isArray(row.selected_slugs) ? row.selected_slugs : [],
      hiddenBuiltinSlugs: Array.isArray(row.hidden_builtin_slugs) ? row.hidden_builtin_slugs : [],
      projectOverrides: row.project_overrides && typeof row.project_overrides === "object" ? row.project_overrides : {},
      labBayStatuses: row.lab_bay_statuses && typeof row.lab_bay_statuses === "object" ? row.lab_bay_statuses : {},
      submissionsOpen: row.submissions_open !== false,
      bookingsOpen: row.bookings_open !== false,
      updatedBy: row.updated_by || "",
      updatedAt: row.updated_at || "",
    });
  }

  function mapDbOrderToApp(row) {
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      sku: row.sku || "",
      productTitle: row.product_title || "",
      buyerUid: row.buyer_uid || "",
      buyerName: row.buyer_name || "",
      buyerEmail: row.buyer_email || "",
      quantity: clampInt(row.quantity, 1, 10000, 1),
      unitPriceInr: Number(row.unit_price_inr || 0),
      totalInr: Number(row.total_inr || 0),
      shippingNote: row.shipping_note || "",
      status: row.status || "Pending",
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
    };
  }

  const PROJECT_ALLOWED_KEYS = [
    "slug",
    "trackingId",
    "trackingStatus",
    "projectType",
    "title",
    "tagline",
    "domain",
    "year",
    "semester",
    "status",
    "primaryPlatform",
    "coverImage",
    "galleryImages",
    "problemStatement",
    "architectureSummary",
    "lessonsLearned",
    "keySpecs",
    "bom",
    "team",
    "taggedMemberUids",
    "mentor",
    "links",
    "authorUid",
    "authorName",
    "createdAt",
    "updatedAt",
    "product",
    "academicReview",
  ];

  function sanitizeProjectForDb(proj, fallbackUid) {
    const raw = JSON.parse(JSON.stringify(proj || {}));
    const clean = {};
    PROJECT_ALLOWED_KEYS.forEach((k) => {
      if (raw[k] !== undefined) clean[k] = raw[k];
    });
    if (fallbackUid) {
      clean.authorUid = String(fallbackUid).trim().slice(0, 128);
    }
    clean.year = clampInt(clean.year, 2020, 2040, 2026);
    clean.semester = String(clean.semester || "").trim().slice(0, 40) || "S6 · IEDC";
    clean.mentor = String(clean.mentor || "").trim().slice(0, 120) || "IEDC Bench Review Queue";
    clean.authorName = String(clean.authorName || "").trim().slice(0, 100) || "Student Builder";
    clean.lessonsLearned = typeof clean.lessonsLearned === "string" ? clean.lessonsLearned.slice(0, 2000) : "";

    if (Array.isArray(clean.galleryImages)) {
      clean.galleryImages = clean.galleryImages
        .filter((g) => g && typeof g.src === "string" && g.src.trim())
        .slice(0, 4)
        .map((g) => ({
          src: String(g.src).trim(),
          caption: String(g.caption || "").trim().slice(0, 240),
        }));
    }
    if (Array.isArray(clean.keySpecs)) {
      clean.keySpecs = clean.keySpecs
        .filter((s) => s && s.label && s.value)
        .slice(0, 8)
        .map((s) => ({
          label: String(s.label).trim().slice(0, 80),
          value: String(s.value).trim().slice(0, 160),
        }));
    }
    if (Array.isArray(clean.bom)) {
      clean.bom = clean.bom.slice(0, 20).map((b) => {
        const item = {
          partName: String((b && b.partName) || "Component").trim().slice(0, 120) || "Component",
          partNumber: String((b && b.partNumber) || "PART-01").trim().slice(0, 80) || "PART-01",
          category: String((b && b.category) || "General").trim().slice(0, 60) || "General",
          quantity: clampInt(b && b.quantity, 1, 10000, 1),
        };
        if (b && b.notes) item.notes = String(b.notes).trim().slice(0, 300);
        return item;
      });
    }
    if (clean.links && typeof clean.links === "object") {
      const linkAllowed = ["github", "schematic", "cad", "demoVideo"];
      const nextLinks = {};
      linkAllowed.forEach((lk) => {
        const v = String(clean.links[lk] || "").trim().slice(0, 300);
        if (/^https?:\/\/[^\s\\]+$/i.test(v)) nextLinks[lk] = v;
      });
      clean.links = nextLinks;
    } else {
      clean.links = {};
    }
    if (Array.isArray(clean.taggedMemberUids)) {
      clean.taggedMemberUids = clean.taggedMemberUids
        .map((u) => String(u || "").trim().slice(0, 128))
        .filter(Boolean)
        .slice(0, 10);
    }
    if (clean.projectType === "commercial") {
      delete clean.academicReview;
      if (clean.product && typeof clean.product === "object") {
        const prodAllowed = [
          "sku",
          "productTitle",
          "priceInr",
          "unitLabel",
          "stockCount",
          "availability",
          "validationStatus",
          "listingStage",
          "leadTime",
          "warranty",
          "minOrderQty",
          "highlights",
        ];
        const nextProd = {};
        prodAllowed.forEach((pk) => {
          if (clean.product[pk] !== undefined) nextProd[pk] = clean.product[pk];
        });
        if (nextProd.priceInr !== undefined) {
          nextProd.priceInr = Math.round(Math.max(0, Number(nextProd.priceInr) || 0));
        }
        if (nextProd.stockCount !== undefined) {
          nextProd.stockCount = clampInt(nextProd.stockCount, 0, 100000, 0);
        }
        if (nextProd.minOrderQty !== undefined) {
          nextProd.minOrderQty = clampInt(nextProd.minOrderQty, 1, 10000, 1);
        }
        if (Array.isArray(nextProd.highlights)) {
          nextProd.highlights = nextProd.highlights
            .map((h) => String(h || "").slice(0, 240))
            .slice(0, 8);
        }
        clean.product = nextProd;
      }
    } else {
      clean.projectType = "normal";
      delete clean.product;
      if (clean.academicReview && typeof clean.academicReview === "object") {
        clean.academicReview = {
          stage: String(clean.academicReview.stage || "Pending Review").slice(0, 120),
          outcome: String(clean.academicReview.outcome || "Regular Project Archive").slice(0, 120),
          track: String(clean.academicReview.track || clean.domain || "Academic & Research").slice(0, 120),
        };
      }
    }
    if (Array.isArray(clean.team)) {
      const teamAllowed = ["name", "role", "department", "batchYear", "githubUrl", "uid"];
      clean.team = clean.team.slice(0, 10).map((m) => {
        const entry = {};
        teamAllowed.forEach((tk) => {
          if (m && m[tk] !== undefined) entry[tk] = m[tk];
        });
        entry.name = String(entry.name || "").trim().slice(0, 100) || "Student Builder";
        entry.role = String(entry.role || "").trim().slice(0, 100) || "Builder";
        entry.department = String(entry.department || "").trim().slice(0, 120) || "ECE";
        if (entry.githubUrl !== undefined) {
          const gh = String(entry.githubUrl || "").trim().slice(0, 200);
          entry.githubUrl = /^https?:\/\/[^\s\\]+$/i.test(gh) ? gh : "";
        }
        if (entry.uid !== undefined) {
          entry.uid = String(entry.uid || "").trim().slice(0, 128);
        }
        entry.batchYear = clampInt(entry.batchYear, 2020, 2040, 2026);
        return entry;
      });
    }
    return clean;
  }

  // ---------------------------------------------------------------------------
  // Faculty Email Domain Validation & Image Compression
  // ---------------------------------------------------------------------------
  function getFacultyConfig() {
    return (
      window.IEDC_FACULTY_CONFIG || {
        allowedDomains: ["iem.edu.in"],
        allowAcademicTlds: false,
        blockedPublicDomains: [
          "gmail.com",
          "yahoo.com",
          "yahoo.co.in",
          "outlook.com",
          "hotmail.com",
          "live.com",
          "icloud.com",
          "me.com",
          "proton.me",
          "protonmail.com",
          "aol.com",
        ],
      }
    );
  }

  function validateOfficialFacultyEmail(email) {
    const cleaned = String(email || "").trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      return { ok: false, error: "Enter a valid institutional faculty email address." };
    }
    const parts = cleaned.split("@");
    const domain = parts[1] || "";
    if (!domain || !domain.includes(".")) {
      return { ok: false, error: "Enter a valid institutional faculty email address." };
    }
    const cfg = getFacultyConfig();
    const blocked = Array.isArray(cfg.blockedPublicDomains) ? cfg.blockedPublicDomains : [];
    if (blocked.includes(domain)) {
      return {
        ok: false,
        error: `Personal email domains (@${domain}) are not permitted for faculty accounts. Use your official college faculty email.`,
      };
    }
    const allowed = Array.isArray(cfg.allowedDomains)
      ? cfg.allowedDomains.map((d) => String(d).trim().toLowerCase()).filter(Boolean)
      : [];
    const matchesAllowed = allowed.some((d) => domain === d || domain.endsWith(`.${d}`));
    const matchesAcademicTld =
      Boolean(cfg.allowAcademicTlds) &&
      (/\.(edu|ac\.[a-z]{2}|edu\.[a-z]{2})$/i.test(domain) || domain.includes(".edu."));

    if (!matchesAllowed && !matchesAcademicTld) {
      const expected = allowed.length > 0 ? allowed.map((d) => `@${d}`).join(", ") : "your college domain";
      return {
        ok: false,
        error: `Faculty sign-in requires an official college email (${expected}).`,
      };
    }
    return { ok: true, email: cleaned, domain };
  }

  function isValidIdDataUrl(val) {
    return (
      typeof val === "string" &&
      val.length >= 30 &&
      val.length <= 290000 &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)
    );
  }

  function compressImageFile(file, options) {
    const opts = options || {};
    const label = opts.label || "image";
    const maxTargetLength = Number(opts.maxDataUrlLength) || 220000;
    const attempts = Array.isArray(opts.attempts)
      ? opts.attempts
      : [
          { maxDim: 760, quality: 0.76 },
          { maxDim: 640, quality: 0.62 },
          { maxDim: 520, quality: 0.48 },
          { maxDim: 420, quality: 0.38 },
        ];
    return new Promise((resolve) => {
      if (!file) {
        resolve({ ok: false, error: `Select a ${label} file.` });
        return;
      }
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (file.type && !allowedTypes.includes(file.type)) {
        resolve({
          ok: false,
          error: `Upload a JPG, PNG, or WebP photo for your ${label}.`,
        });
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        resolve({
          ok: false,
          error: "Image file is too large (maximum 12 MB before optimization).",
        });
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            resolve({ ok: false, error: "Unable to process image in this browser." });
            return;
          }

          let chosenUrl = "";
          let outW = img.naturalWidth || img.width;
          let outH = img.naturalHeight || img.height;

          for (const step of attempts) {
            const scale = Math.min(
              1,
              step.maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
            );
            outW = Math.max(1, Math.round((img.naturalWidth || 640) * scale));
            outH = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
            canvas.width = outW;
            canvas.height = outH;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, outW, outH);
            ctx.drawImage(img, 0, 0, outW, outH);
            const candidate = canvas.toDataURL("image/jpeg", step.quality);
            if (isValidIdDataUrl(candidate)) {
              chosenUrl = candidate;
              if (candidate.length <= maxTargetLength) break;
            }
          }

          URL.revokeObjectURL(objectUrl);
          if (!chosenUrl) {
            resolve({
              ok: false,
              error: `Could not compress this ${label} small enough. Try a smaller image or tighter crop.`,
            });
            return;
          }
          resolve({
            ok: true,
            dataUrl: chosenUrl,
            width: outW,
            height: outH,
            byteSize: Math.round((chosenUrl.length * 3) / 4),
          });
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve({ ok: false, error: `Failed to read and optimize your ${label}.` });
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ ok: false, error: "Selected file could not be decoded as a valid image." });
      };
      img.src = objectUrl;
    });
  }

  function compressIdCardImage(file) {
    return compressImageFile(file, {
      label: "college ID card image",
      maxDataUrlLength: 220000,
    });
  }

  function compressAvatarImage(file) {
    return compressImageFile(file, {
      label: "profile picture",
      maxDataUrlLength: 85000,
      attempts: [
        { maxDim: 320, quality: 0.82 },
        { maxDim: 256, quality: 0.72 },
        { maxDim: 192, quality: 0.62 },
        { maxDim: 144, quality: 0.5 },
      ],
    });
  }

  function compressProjectImage(file, variant) {
    const isGallery = variant === "gallery";
    return compressImageFile(file, {
      label: isGallery ? "project gallery photo" : "project cover image",
      maxDataUrlLength: isGallery ? 150000 : 195000,
      attempts: isGallery
        ? [
            { maxDim: 960, quality: 0.78 },
            { maxDim: 760, quality: 0.65 },
            { maxDim: 600, quality: 0.52 },
            { maxDim: 480, quality: 0.4 },
          ]
        : [
            { maxDim: 1200, quality: 0.8 },
            { maxDim: 960, quality: 0.68 },
            { maxDim: 760, quality: 0.55 },
            { maxDim: 580, quality: 0.42 },
          ],
    });
  }

  // ---------------------------------------------------------------------------
  // Supabase Cloud Initialization & Realtime Sync
  // ---------------------------------------------------------------------------
  async function syncMemberDirectoryRow(sb, uid, profileApp) {
    if (!sb || !uid || !profileApp) return;
    try {
      await sb.from("member_directory").upsert(
        {
          uid,
          name: String(profileApp.name || "Lab Member").trim().slice(0, 100),
          department: String(profileApp.department || "ECE").trim().slice(0, 120),
          batch_year: clampInt(profileApp.batchYear, 2020, 2040, 2027),
          role: String(profileApp.role || "Student Builder").trim().slice(0, 80),
          account_type: profileApp.accountType === "faculty" ? "faculty" : "student",
          faculty_approved: Boolean(profileApp.facultyApproved),
          github_url: String(profileApp.githubUrl || "").trim().slice(0, 200),
          avatar_url: String(profileApp.avatarUrl || "").trim(),
          clearance_level: String(profileApp.clearanceLevel || "Orientation Pending").slice(0, 60),
          id_verification_status: String(profileApp.idVerificationStatus || "Not Submitted").slice(0, 40),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "uid" }
      );
    } catch {
      // Ignore directory sync error
    }
  }

  async function ensureMemberProfileDoc(sb, authUser, overrides) {
    const uid = authUser.id;
    const { data: existing, error } = await sb
      .from("users")
      .select("*")
      .eq("uid", uid)
      .maybeSingle();

    if (error && error.code !== "PGRST116") {
      throw error;
    }

    if (!existing) {
      const ov = overrides || {};
      const meta = authUser.user_metadata || {};
      const email = String(ov.email || authUser.email || "").trim().toLowerCase().slice(0, 160);
      let pendingRole = "";
      try {
        pendingRole = window.localStorage.getItem("iedc_oauth_pending_role_v1") || "";
        window.localStorage.removeItem("iedc_oauth_pending_role_v1");
      } catch {
        // Ignore storage error
      }
      const accountType =
        ov.accountType === "faculty" || meta.accountType === "faculty" || pendingRole === "faculty"
          ? "faculty"
          : "student";
      if (accountType === "faculty") {
        const domainCheck = validateOfficialFacultyEmail(email);
        if (!domainCheck.ok) {
          await sb.auth.signOut();
          throw new Error(domainCheck.error);
        }
      }
      const hasId = Boolean(ov.collegeIdNumber && isValidIdDataUrl(ov.idCardImage));
      const nowIso = new Date().toISOString();
      const guestSlugs = Array.isArray(state.guestSavedSlugs) ? state.guestSavedSlugs : [];
      const guestNotes = state.guestSavedNotes && typeof state.guestSavedNotes === "object" ? state.guestSavedNotes : {};

      const dbPayload = {
        uid,
        name: String(ov.name || meta.full_name || meta.name || email.split("@")[0] || "Lab Member").trim().slice(0, 100),
        email,
        department: String(ov.department || meta.department || "Electronics & Communication Engineering (ECE)").trim().slice(0, 120),
        batch_year: clampInt(ov.batchYear || meta.batchYear, 2020, 2040, accountType === "faculty" ? 2024 : 2027),
        role: String(ov.role || meta.role || (accountType === "faculty" ? "Faculty Mentor" : "Student Builder")).trim().slice(0, 80),
        account_type: accountType,
        faculty_approved: false,
        focus: String(ov.focus || "").trim().slice(0, 400),
        github_url: String(ov.githubUrl || "").trim().slice(0, 200),
        linkedin_url: String(ov.linkedinUrl || "").trim().slice(0, 200),
        avatar_url: String(ov.avatarUrl || meta.avatar_url || meta.picture || "").trim(),
        college_id_number: String(ov.collegeIdNumber || "").trim().slice(0, 40),
        id_card_image: isValidIdDataUrl(ov.idCardImage) ? ov.idCardImage : "",
        id_verification_status: hasId ? "Pending Review" : "Not Submitted",
        id_verification_note: "",
        clearance_level: "Orientation Pending",
        saved_slugs: guestSlugs.slice(0, 100),
        saved_notes: guestNotes,
        joined_at: nowIso.slice(0, 10),
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { data: inserted, error: insErr } = await sb
        .from("users")
        .insert(dbPayload)
        .select("*")
        .single();
      if (insErr) throw insErr;

      if (guestSlugs.length > 0 || Object.keys(guestNotes).length > 0) {
        commit((prev) => Object.assign({}, prev, { guestSavedSlugs: [], guestSavedNotes: {} }));
      }
      const appProfile = mapDbUserToApp(inserted);
      await syncMemberDirectoryRow(sb, uid, appProfile);
      return appProfile;
    }

    const ov = overrides || {};
    const emailLower = String(existing.email || authUser.email || "").trim().toLowerCase();
    let stashedId = null;
    try {
      const rawPending = window.localStorage.getItem("iedc_pending_id_card_v1");
      if (rawPending) {
        const parsed = JSON.parse(rawPending);
        if (parsed && String(parsed.email || "").toLowerCase() === emailLower) {
          stashedId = parsed;
          window.localStorage.removeItem("iedc_pending_id_card_v1");
        }
      }
    } catch {
      // Ignore storage error
    }

    const patchIdNum = String(ov.collegeIdNumber || (stashedId && stashedId.collegeIdNumber) || "").trim().slice(0, 40);
    const patchIdImg = String(ov.idCardImage || (stashedId && stashedId.idCardImage) || "").trim();
    const shouldApplyId =
      existing.id_verification_status === "Not Submitted" &&
      patchIdNum.length >= 2 &&
      isValidIdDataUrl(patchIdImg);

    const dbPatch = {};
    if (shouldApplyId) {
      dbPatch.college_id_number = patchIdNum;
      dbPatch.id_card_image = patchIdImg;
      dbPatch.id_verification_status = "Pending Review";
    }
    if (ov.focus && !existing.focus) {
      dbPatch.focus = String(ov.focus).trim().slice(0, 400);
    }
    if (Object.keys(dbPatch).length > 0) {
      dbPatch.updated_at = new Date().toISOString();
      const { data: updated } = await sb
        .from("users")
        .update(dbPatch)
        .eq("uid", uid)
        .select("*")
        .single();
      if (updated) {
        const updatedProfile = mapDbUserToApp(updated);
        await syncMemberDirectoryRow(sb, uid, updatedProfile);
        return updatedProfile;
      }
    }

    const appProfile = mapDbUserToApp(existing);
    await syncMemberDirectoryRow(sb, uid, appProfile);
    return appProfile;
  }

  async function refreshPublicCollections() {
    if (!sbClient) return;
    try {
      const [projRes, dirRes, setRes] = await Promise.all([
        sbClient.from("projects").select("*").order("created_at", { ascending: false }),
        sbClient.from("member_directory").select("*"),
        sbClient.from("site_settings").select("*").eq("id", "global").maybeSingle(),
      ]);
      if (projRes.data) {
        cloudProjects = projRes.data.map(mapDbProjectToApp).filter(Boolean);
      }
      if (dirRes.data) {
        cloudMemberDirectory = dirRes.data.map(mapDbDirectoryToApp).filter(Boolean);
      }
      if (setRes.data) {
        cloudSiteSettings = mapDbSiteSettingsToApp(setRes.data);
      }
      notify();
    } catch {
      // Ignore transient refresh failure
    }
  }

  async function refreshUserOrders(uid) {
    if (!sbClient || !uid) return;
    try {
      const { data } = await sbClient
        .from("product_orders")
        .select("*")
        .eq("buyer_uid", uid)
        .order("created_at", { ascending: false });
      if (data) {
        cloudProductOrders = data.map(mapDbOrderToApp).filter(Boolean);
        notify();
      }
    } catch {
      // Ignore orders refresh error
    }
  }

  function clearUserListeners() {
    if (userChannel && sbClient) {
      try {
        sbClient.removeChannel(userChannel);
      } catch {
        // Ignore
      }
    }
    userChannel = null;
  }

  function attachUserListeners(uid) {
    clearUserListeners();
    if (!sbClient || !uid) return;
    refreshUserOrders(uid);
    try {
      userChannel = sbClient
        .channel(`iedc-user-${uid}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "product_orders", filter: `buyer_uid=eq.${uid}` },
          () => refreshUserOrders(uid)
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "users", filter: `uid=eq.${uid}` },
          (payload) => {
            if (payload && payload.new) {
              cloudUser = mapDbUserToApp(payload.new);
              cloudSavedSlugs = cloudUser.savedSlugs || [];
              cloudSavedNotes = cloudUser.savedNotes || {};
              notify();
            }
          }
        )
        .subscribe();
    } catch {
      // Ignore realtime user listener error
    }
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return window.supabase;
    }
    const cdns = [
      "js/vendor/supabase.min.js",
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js",
      "https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.min.js",
    ];
    for (const url of cdns) {
      try {
        await loadScriptOnce(url);
        if (window.supabase && typeof window.supabase.createClient === "function") {
          return window.supabase;
        }
      } catch {
        // Try next CDN
      }
    }
    throw new Error("Unable to load Supabase SDK from CDN.");
  }

  async function initSupabaseCloud() {
    if (!cloudConfigured) {
      sbReady = true;
      readyResolve(true);
      return;
    }

    const startupWatchdog = window.setTimeout(() => {
      if (!sbReady) {
        sbReady = true;
        readyResolve(false);
        notify();
      }
    }, 6000);

    try {
      const sbSdk = await loadSupabaseSdk();
      const cfg = window.IEDC_SUPABASE_CONFIG;
      sbClient = sbSdk.createClient(cfg.url, cfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });

      await refreshPublicCollections();

      publicChannel = sbClient
        .channel("iedc-public-sync")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "projects" },
          () => refreshPublicCollections()
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "site_settings" },
          () => refreshPublicCollections()
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "member_directory" },
          () => refreshPublicCollections()
        )
        .subscribe();

      const { data: sessionData } = await sbClient.auth.getSession();
      const initialUser = sessionData && sessionData.session ? sessionData.session.user : null;
      if (initialUser) {
        try {
          const profile = await ensureMemberProfileDoc(sbClient, initialUser);
          cloudUser = profile;
          cloudSavedSlugs = profile.savedSlugs || [];
          cloudSavedNotes = profile.savedNotes || {};
          attachUserListeners(initialUser.id);
        } catch (err) {
          cloudInitError = formatSupabaseError(err, "Signed in, but failed to load member profile.");
        }
      }

      window.clearTimeout(startupWatchdog);
      sbReady = true;
      readyResolve(true);
      notify();

      sbClient.auth.onAuthStateChange(async (event, session) => {
        const authUser = session && session.user ? session.user : null;
        if (!authUser) {
          clearUserListeners();
          cloudUser = null;
          cloudSavedSlugs = [];
          cloudSavedNotes = {};
          cloudProductOrders = [];
          notify();
          return;
        }
        try {
          const profile = await ensureMemberProfileDoc(sbClient, authUser);
          cloudUser = profile;
          cloudSavedSlugs = profile.savedSlugs || [];
          cloudSavedNotes = profile.savedNotes || {};
          attachUserListeners(authUser.id);
        } catch (err) {
          cloudInitError = formatSupabaseError(err, "Failed to sync Supabase profile.");
        }
        notify();
      });
    } catch (err) {
      window.clearTimeout(startupWatchdog);
      cloudInitError = formatSupabaseError(err, "Unable to initialize Supabase SDK.");
      sbReady = true;
      readyResolve(false);
      notify();
    }
  }

  initSupabaseCloud();

  // ---------------------------------------------------------------------------
  // Public State Getters
  // ---------------------------------------------------------------------------
  function isCloudEnabled() {
    return cloudConfigured;
  }

  function isReady() {
    return sbReady;
  }

  function ready() {
    return readyPromise;
  }

  function getCloudError() {
    return cloudInitError;
  }

  function loadDevSession() {
    try {
      const raw = window.localStorage.getItem(DEV_SESSION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveDevSession(devUser) {
    try {
      window.localStorage.setItem(DEV_SESSION_STORAGE_KEY, JSON.stringify(devUser));
    } catch {
      // Ignore storage error
    }
  }

  function clearDevSession() {
    try {
      window.localStorage.removeItem(DEV_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }

  function getUser(userArg) {
    if (userArg) return userArg;
    if (cloudConfigured) return cloudUser || loadDevSession();
    if (!state.activeMemberId) return loadDevSession();
    return state.members.find((m) => m.id === state.activeMemberId) || loadDevSession();
  }

  function isDeveloperAdmin(userArg) {
    const user = getUser(userArg);
    if (!user || !user.email) return false;
    const lower = String(user.email).trim().toLowerCase();
    return (
      DEVELOPER_ADMIN_EMAILS.includes(lower) ||
      (cloudAdminAllowlist || []).includes(lower) ||
      (state.adminAllowlist || []).includes(lower)
    );
  }

  function canManageSpotlight(userArg) {
    const user = getUser(userArg);
    if (!user) return false;
    if (isDeveloperAdmin(user)) return true;
    return user.accountType === "faculty" && Boolean(user.facultyApproved);
  }

  function getSiteSettings() {
    const raw = cloudConfigured
      ? cloudSiteSettings || DEFAULT_SITE_SETTINGS
      : state.siteSettings || DEFAULT_SITE_SETTINGS;
    return Object.assign(JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)), raw);
  }

  async function updateSiteSettings(patch) {
    const actor = getUser();
    if (!canManageSpotlight(actor)) {
      return { ok: false, error: "Only Developer Admins or approved Faculty can update site settings." };
    }
    const cur = getSiteSettings();
    const next = Object.assign({}, cur, patch || {}, {
      updatedBy: actor.email || actor.name || "",
      updatedAt: new Date().toISOString(),
    });
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.from("site_settings").upsert(
          {
            id: "global",
            banner: next.banner,
            featured_slug: next.featuredSlug || "",
            selected_slugs: next.selectedSlugs || [],
            hidden_builtin_slugs: next.hiddenBuiltinSlugs || [],
            project_overrides: next.projectOverrides || {},
            lab_bay_statuses: next.labBayStatuses || {},
            submissions_open: next.submissionsOpen !== false,
            bookings_open: next.bookingsOpen !== false,
            updated_by: next.updatedBy,
            updated_at: next.updatedAt,
          },
          { onConflict: "id" }
        );
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to update site settings.") };
        cloudSiteSettings = next;
        notify();
        return { ok: true, settings: next };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update site settings.") };
      }
    }
    commit((prev) => Object.assign({}, prev, { siteSettings: next }));
    return { ok: true, settings: next };
  }

  function getDemoAccounts() {
    return [];
  }

  function getSavedSlugs() {
    if (cloudConfigured) {
      return cloudUser ? cloudSavedSlugs : state.guestSavedSlugs || [];
    }
    const u = getUser();
    if (u && state.savedByMember[u.id]) return state.savedByMember[u.id];
    return state.guestSavedSlugs || [];
  }

  function getSavedNotes() {
    if (cloudConfigured) {
      return cloudUser ? cloudSavedNotes : state.guestSavedNotes || {};
    }
    const u = getUser();
    if (u && state.savedNotesByMember[u.id]) return state.savedNotesByMember[u.id];
    return state.guestSavedNotes || {};
  }

  function getSavedNote(slug) {
    const notes = getSavedNotes();
    return String(notes[slug] || "");
  }

  async function setSavedNote(slug, noteText) {
    const cleanSlug = String(slug || "").trim();
    if (!cleanSlug) return;
    const cleanNote = String(noteText || "").trim().slice(0, 400);
    if (cloudConfigured && cloudUser && sbClient) {
      const nextNotes = Object.assign({}, cloudSavedNotes);
      if (cleanNote) nextNotes[cleanSlug] = cleanNote;
      else delete nextNotes[cleanSlug];
      cloudSavedNotes = nextNotes;
      notify();
      try {
        await sbClient
          .from("users")
          .update({ saved_notes: nextNotes, updated_at: new Date().toISOString() })
          .eq("uid", cloudUser.uid);
      } catch {
        // Ignore
      }
      return;
    }
    commit((prev) => {
      if (!cloudConfigured && prev.activeMemberId) {
        const cur = Object.assign({}, prev.savedNotesByMember[prev.activeMemberId] || {});
        if (cleanNote) cur[cleanSlug] = cleanNote;
        else delete cur[cleanSlug];
        const nextMap = Object.assign({}, prev.savedNotesByMember);
        nextMap[prev.activeMemberId] = cur;
        return Object.assign({}, prev, { savedNotesByMember: nextMap });
      }
      const nextGuest = Object.assign({}, prev.guestSavedNotes || {});
      if (cleanNote) nextGuest[cleanSlug] = cleanNote;
      else delete nextGuest[cleanSlug];
      return Object.assign({}, prev, { guestSavedNotes: nextGuest });
    });
  }

  function isSaved(slug) {
    return getSavedSlugs().includes(slug);
  }

  function toggleSavedBuild(slug) {
    const currentlySaved = isSaved(slug);
    if (cloudConfigured && cloudUser && sbClient) {
      const nextList = currentlySaved
        ? cloudSavedSlugs.filter((s) => s !== slug)
        : [...cloudSavedSlugs, slug].slice(0, 100);
      cloudSavedSlugs = nextList;
      notify();
      sbClient
        .from("users")
        .update({ saved_slugs: nextList, updated_at: new Date().toISOString() })
        .eq("uid", cloudUser.uid)
        .then(({ error }) => {
          if (error) {
            cloudSavedSlugs = currentlySaved
              ? [...nextList, slug]
              : nextList.filter((s) => s !== slug);
            notify();
          }
        });
      return !currentlySaved;
    }
    commit((prev) => {
      if (!cloudConfigured && prev.activeMemberId) {
        const cur = prev.savedByMember[prev.activeMemberId] || [];
        const nextList = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
        const nextSaved = Object.assign({}, prev.savedByMember);
        nextSaved[prev.activeMemberId] = nextList;
        return Object.assign({}, prev, { savedByMember: nextSaved });
      }
      const nextGuest = prev.guestSavedSlugs.includes(slug)
        ? prev.guestSavedSlugs.filter((s) => s !== slug)
        : [...prev.guestSavedSlugs, slug];
      return Object.assign({}, prev, { guestSavedSlugs: nextGuest });
    });
    return !currentlySaved;
  }

  function getRegisteredMembers() {
    if (cloudConfigured) {
      const map = new Map();
      (cloudMemberDirectory || []).forEach((m) => {
        if (m && m.uid) map.set(m.uid, m);
      });
      if (cloudUser && cloudUser.uid && !map.has(cloudUser.uid)) {
        map.set(cloudUser.uid, cloudUser);
      }
      return Array.from(map.values());
    }
    return (state.members || []).map((m) => ({
      uid: m.uid || m.id,
      id: m.id,
      name: m.name,
      department: m.department,
      batchYear: m.batchYear,
      role: m.role,
      accountType: m.accountType || "student",
      githubUrl: m.githubUrl || "",
      avatarUrl: m.avatarUrl || "",
      clearanceLevel: m.clearanceLevel || "Orientation Pending",
      idVerificationStatus: m.idVerificationStatus || "Not Submitted",
    }));
  }

  function getTaggedProjectsForMember(memberUidOrName) {
    const target = String(memberUidOrName || "").trim();
    if (!target) return [];
    const lower = target.toLowerCase();
    return getAllProjects().filter((p) => {
      if (!p) return false;
      if (p.authorUid === target) return true;
      if (Array.isArray(p.taggedMemberUids) && p.taggedMemberUids.includes(target)) return true;
      if (Array.isArray(p.team)) {
        return p.team.some(
          (m) =>
            m &&
            (m.uid === target || String(m.name || "").trim().toLowerCase() === lower)
        );
      }
      return false;
    });
  }

  function getSubmittedBuilds() {
    if (cloudConfigured) {
      const bySlug = new Map();
      (cloudProjects || []).forEach((p) => {
        if (p && p.slug) bySlug.set(p.slug, p);
      });
      (state.submittedBuilds || []).forEach((b) => {
        if (b && b.slug && !bySlug.has(b.slug)) {
          bySlug.set(b.slug, b);
        }
      });
      return Array.from(bySlug.values());
    }
    return state.submittedBuilds || [];
  }

  function getAllProjects(options) {
    const opts = options || {};
    const includeHidden = Boolean(opts.includeHidden);
    const includeUnapproved = Boolean(opts.includeUnapproved);
    const builtin =
      window.IEDC && Array.isArray(window.IEDC.HARDWARE_PROJECTS)
        ? window.IEDC.HARDWARE_PROJECTS
        : [];
    const settings = getSiteSettings();
    const hiddenSet = new Set(settings.hiddenBuiltinSlugs || []);
    const overrides = settings.projectOverrides || {};
    const merged = [...getSubmittedBuilds(), ...builtin].filter((p) => {
      if (!p || !p.slug) return false;
      if (!includeHidden && hiddenSet.has(p.slug)) return false;
      if (!includeUnapproved && p.trackingStatus) {
        if (p.trackingStatus !== "Approved" && p.trackingStatus !== "Published") {
          return false;
        }
      }
      return true;
    });
    return merged.map((p) => {
      const ov = overrides[p.slug];
      if (!ov) return p;
      const next = Object.assign({}, p, ov);
      if (p.product && ov.product) {
        next.product = Object.assign({}, p.product, ov.product);
      }
      return next;
    });
  }

  function getProductOrders() {
    if (cloudConfigured) return cloudProductOrders || [];
    const u = getUser();
    if (!u) return [];
    return (state.productOrders || []).filter((o) => o.buyerUid === (u.uid || u.id));
  }

  async function placeProductOrder(input) {
    const user = getUser();
    if (!user) return { ok: false, error: "Sign in to place a product request." };
    const slug = String((input && input.slug) || "").trim();
    const target = getAllProjects().find((p) => p.slug === slug);
    if (!target || target.projectType !== "commercial" || !target.product) {
      return { ok: false, error: "Commercial product not found." };
    }
    const qty = clampInt(input.quantity, 1, 500, 1);
    const unitPrice = Number(target.product.priceInr || 0);
    const totalInr = unitPrice > 0 ? unitPrice * qty : 0;
    const nowIso = new Date().toISOString();
    const order = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      slug: target.slug,
      sku: String(target.product.sku || "").slice(0, 60),
      productTitle: String(target.product.productTitle || target.title || "").slice(0, 160),
      buyerUid: user.uid || user.id,
      buyerName: String(input.buyerName || user.name || "").trim().slice(0, 100),
      buyerEmail: String(input.buyerEmail || user.email || "").trim().slice(0, 160),
      quantity: qty,
      unitPriceInr: unitPrice,
      totalInr,
      shippingNote: String(input.shippingNote || "").trim().slice(0, 300),
      status: "Pending",
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.from("product_orders").insert({
          id: order.id,
          slug: order.slug,
          sku: order.sku,
          product_title: order.productTitle,
          buyer_uid: order.buyerUid,
          buyer_name: order.buyerName,
          buyer_email: order.buyerEmail,
          quantity: order.quantity,
          unit_price_inr: order.unitPriceInr,
          total_inr: order.totalInr,
          shipping_note: order.shippingNote,
          status: order.status,
          created_at: order.createdAt,
          updated_at: order.updatedAt,
        });
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to place request.") };
        cloudProductOrders = [order, ...cloudProductOrders];
        notify();
        return { ok: true, order };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to place request.") };
      }
    }

    commit((prev) =>
      Object.assign({}, prev, {
        productOrders: [order, ...(prev.productOrders || [])],
      })
    );
    return { ok: true, order };
  }

  async function cancelProductOrder(orderId) {
    const cleanId = String(orderId || "").trim();
    if (!cleanId) return { ok: false, error: "Invalid order ID." };
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.from("product_orders").delete().eq("id", cleanId);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to cancel request.") };
        cloudProductOrders = cloudProductOrders.filter((o) => o.id !== cleanId);
        notify();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to cancel request.") };
      }
    }
    commit((prev) =>
      Object.assign({}, prev, {
        productOrders: (prev.productOrders || []).filter((o) => o.id !== cleanId),
      })
    );
    return { ok: true };
  }

  // ---------------------------------------------------------------------------
  // Authentication Methods
  // ---------------------------------------------------------------------------
  async function signUp(input) {
    const name = String((input && input.name) || "").trim();
    const email = String((input && input.email) || "").trim().toLowerCase();
    const password = String((input && input.password) || "");
    const accountType = input && input.accountType === "faculty" ? "faculty" : "student";

    if (!name) return { ok: false, error: "Enter your full name." };
    if (!email || !email.includes("@")) return { ok: false, error: "Enter a valid email address." };
    if (password.length < 6) return { ok: false, error: "Password must be at least 6 characters." };

    if (accountType === "faculty") {
      const check = validateOfficialFacultyEmail(email);
      if (!check.ok) return check;
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!sbClient) return { ok: false, error: cloudInitError || "Supabase is not initialized." };
      try {
        const { data, error } = await sbClient.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              department: input.department || "ECE",
              batchYear: input.batchYear || (accountType === "faculty" ? 2024 : 2027),
              role: input.role || (accountType === "faculty" ? "Faculty Mentor" : "Student Builder"),
              accountType,
              collegeIdNumber: String(input.collegeIdNumber || "").trim().slice(0, 40),
            },
          },
        });
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to create account.") };
        if (data && data.user && data.session) {
          const profile = await ensureMemberProfileDoc(sbClient, data.user, input);
          cloudUser = profile;
          attachUserListeners(data.user.id);
          notify();
          return { ok: true, user: profile };
        }
        if (input.collegeIdNumber && isValidIdDataUrl(input.idCardImage)) {
          try {
            window.localStorage.setItem(
              "iedc_pending_id_card_v1",
              JSON.stringify({
                email,
                collegeIdNumber: String(input.collegeIdNumber).trim().slice(0, 40),
                idCardImage: input.idCardImage,
              })
            );
          } catch {
            // Ignore storage quota error
          }
        }
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: "Account created! Check your inbox to confirm your email, then sign in.",
        };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to create account.") };
      }
    }

    const exists = (state.members || []).some((m) => m.email.toLowerCase() === email);
    if (exists) return { ok: false, error: "An account with this email already exists." };
    const id = `member-${Date.now().toString(36)}`;
    const hasId = Boolean(input.collegeIdNumber && isValidIdDataUrl(input.idCardImage));
    const localMember = {
      id,
      uid: id,
      name,
      email,
      password,
      department: input.department || "ECE",
      batchYear: clampInt(input.batchYear, 2020, 2040, accountType === "faculty" ? 2024 : 2027),
      role: input.role || (accountType === "faculty" ? "Faculty Mentor" : "Student Builder"),
      accountType,
      facultyApproved: accountType === "faculty",
      focus: input.focus || "",
      githubUrl: input.githubUrl || "",
      linkedinUrl: input.linkedinUrl || "",
      avatarUrl: input.avatarUrl || "",
      collegeIdNumber: input.collegeIdNumber || "",
      idCardImage: isValidIdDataUrl(input.idCardImage) ? input.idCardImage : "",
      idVerificationStatus: hasId ? "Pending Review" : "Not Submitted",
      idVerificationNote: "",
      clearanceLevel: "Orientation Pending",
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    commit((prev) =>
      Object.assign({}, prev, {
        activeMemberId: id,
        members: [localMember, ...(prev.members || [])],
      })
    );
    return { ok: true, user: localMember };
  }

  async function signIn(emailRaw, password, opts) {
    const email = String(emailRaw || "").trim().toLowerCase();
    const pass = String(password || "");
    const role = opts && opts.role === "faculty" ? "faculty" : opts && opts.role === "developer" ? "developer" : "student";

    if (role === "developer") {
      const devName = String((opts && opts.devName) || emailRaw || "").trim().toLowerCase();
      if (devName !== DEV_FIXED_NAME || pass !== DEV_FIXED_PASS) {
        return { ok: false, error: "Invalid developer name or password." };
      }
      const devProfile = {
        id: "dev-subhradeep",
        uid: "dev-subhradeep",
        name: DEV_FIXED_NAME,
        email: DEVELOPER_ADMIN_EMAIL,
        department: "IEDC Core",
        batchYear: 2026,
        role: "Developer Admin",
        accountType: "student",
        facultyApproved: true,
        clearanceLevel: "Developer Admin",
        idVerificationStatus: "Verified",
        emailVerified: true,
      };
      saveDevSession(devProfile);
      if (cloudConfigured) {
        await readyPromise;
        if (sbClient) {
          try {
            let authRes = await sbClient.auth.signInWithPassword({
              email: DEVELOPER_ADMIN_EMAIL,
              password: pass,
            });
            if (authRes.error || !authRes.data || !authRes.data.user) {
              authRes = await sbClient.auth.signUp({
                email: DEVELOPER_ADMIN_EMAIL,
                password: pass,
                options: {
                  data: {
                    name: DEV_FIXED_NAME,
                    department: "IEDC Core",
                    batchYear: 2026,
                    role: "Developer Admin",
                    accountType: "student",
                  },
                },
              });
            }
            if (authRes.data && authRes.data.user && authRes.data.session) {
              const profile = await ensureMemberProfileDoc(sbClient, authRes.data.user, devProfile);
              cloudUser = profile;
              attachUserListeners(authRes.data.user.id);
            }
          } catch {
            // Local dev session remains active even without Supabase auth user
          }
        }
      }
      notify();
      return { ok: true, user: getUser() || devProfile };
    }

    if (!email || !email.includes("@")) return { ok: false, error: "Enter a valid email address." };
    if (!pass) return { ok: false, error: "Enter your password." };

    if (role === "faculty") {
      const check = validateOfficialFacultyEmail(email);
      if (!check.ok) return check;
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!sbClient) return { ok: false, error: cloudInitError || "Supabase is not initialized." };
      try {
        const { data, error } = await sbClient.auth.signInWithPassword({ email, password: pass });
        if (error) return { ok: false, error: formatSupabaseError(error, "Sign in failed.") };
        const profile = await ensureMemberProfileDoc(sbClient, data.user);
        if (role === "faculty" && profile.accountType !== "faculty") {
          await sbClient.auth.signOut();
          return { ok: false, error: "This account is registered as a Student, not Faculty." };
        }
        cloudUser = profile;
        cloudSavedSlugs = profile.savedSlugs || [];
        cloudSavedNotes = profile.savedNotes || {};
        attachUserListeners(data.user.id);
        notify();
        return { ok: true, user: profile };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Sign in failed.") };
      }
    }

    const match = (state.members || []).find(
      (m) => m.email.toLowerCase() === email && (!m.password || m.password === pass)
    );
    if (!match) return { ok: false, error: "Invalid email or password." };
    commit((prev) => Object.assign({}, prev, { activeMemberId: match.id }));
    return { ok: true, user: match };
  }

  async function signOut() {
    clearDevSession();
    if (cloudConfigured && sbClient) {
      try {
        await sbClient.auth.signOut();
      } catch {
        // Ignore
      }
      clearUserListeners();
      cloudUser = null;
      cloudSavedSlugs = [];
      cloudSavedNotes = {};
      cloudProductOrders = [];
      notify();
      return { ok: true };
    }
    commit((prev) => Object.assign({}, prev, { activeMemberId: null }));
    return { ok: true };
  }

  async function sendPasswordReset(emailRaw) {
    const email = String(emailRaw || "").trim().toLowerCase();
    if (!email || !email.includes("@")) return { ok: false, error: "Enter a valid email address." };
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/login.html",
        });
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to send reset email.") };
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to send reset email.") };
      }
    }
    return { ok: true };
  }

  async function refreshAuthSession() {
    if (cloudConfigured && sbClient) {
      const { data } = await sbClient.auth.getSession();
      if (data && data.session && data.session.user) {
        cloudUser = await ensureMemberProfileDoc(sbClient, data.session.user);
        notify();
      }
    }
    return { ok: true, user: getUser() };
  }

  // Legacy email-link / Google stubs preserved for API compatibility
  function isEmailSignInLink() { return false; }
  function getPendingEmailLinkState() {
    try {
      const raw = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function clearPendingEmailLinkState() {
    try { window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY); } catch {}
  }
  async function sendEmailSignInLink() { return { ok: false, error: "Use password sign-in." }; }
  async function completeEmailSignInLink() { return { ok: false, error: "Use password sign-in." }; }
  async function signInWithGoogle(opts) {
    if (!cloudConfigured) {
      return { ok: false, error: "Supabase must be configured to use Google Sign-In." };
    }
    await readyPromise;
    if (!sbClient) {
      return { ok: false, error: cloudInitError || "Supabase is not initialized." };
    }
    const role =
      opts && (opts.role === "faculty" || opts.expectedRole === "faculty")
        ? "faculty"
        : "student";
    const redirectTo = window.location.origin + "/profile.html";
    try {
      try {
        window.localStorage.setItem("iedc_oauth_pending_role_v1", role);
      } catch {
        // Ignore storage error
      }
      const { data, error } = await sbClient.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        return { ok: false, error: formatSupabaseError(error, "Google sign-in failed.") };
      }
      return { ok: true, redirecting: true, url: data && data.url };
    } catch (err) {
      return { ok: false, error: formatSupabaseError(err, "Google sign-in failed.") };
    }
  }
  async function resendVerificationEmail() { return { ok: true }; }
  function signInDemo() { return { ok: false, error: "Sign in with your registered account." }; }

  // ---------------------------------------------------------------------------
  // Profile & ID Verification
  // ---------------------------------------------------------------------------
  async function updateProfile(patch) {
    const user = getUser();
    if (!user) return { ok: false, error: "Sign in to update your profile." };
    const clean = {};
    if (patch.name !== undefined) clean.name = String(patch.name).trim().slice(0, 100) || user.name;
    if (patch.department !== undefined) clean.department = String(patch.department).trim().slice(0, 120) || user.department;
    if (patch.batchYear !== undefined) clean.batchYear = clampInt(patch.batchYear, 2020, 2040, user.batchYear);
    if (patch.role !== undefined) clean.role = String(patch.role).trim().slice(0, 80) || user.role;
    if (patch.focus !== undefined) clean.focus = String(patch.focus).trim().slice(0, 400);
    if (patch.githubUrl !== undefined) {
      const gh = String(patch.githubUrl || "").trim().slice(0, 200);
      clean.githubUrl = /^https?:\/\/[^\s\\]+$/i.test(gh) ? gh : "";
    }
    if (patch.linkedinUrl !== undefined) {
      const li = String(patch.linkedinUrl || "").trim().slice(0, 200);
      clean.linkedinUrl = /^https?:\/\/[^\s\\]+$/i.test(li) ? li : "";
    }
    if (patch.avatarUrl !== undefined) {
      const av = String(patch.avatarUrl || "").trim();
      clean.avatarUrl = av === "" || isValidIdDataUrl(av) ? av : user.avatarUrl;
    }

    if (cloudConfigured && sbClient) {
      try {
        const dbPatch = { updated_at: new Date().toISOString() };
        if (clean.name !== undefined) dbPatch.name = clean.name;
        if (clean.department !== undefined) dbPatch.department = clean.department;
        if (clean.batchYear !== undefined) dbPatch.batch_year = clean.batchYear;
        if (clean.role !== undefined) dbPatch.role = clean.role;
        if (clean.focus !== undefined) dbPatch.focus = clean.focus;
        if (clean.githubUrl !== undefined) dbPatch.github_url = clean.githubUrl;
        if (clean.linkedinUrl !== undefined) dbPatch.linkedin_url = clean.linkedinUrl;
        if (clean.avatarUrl !== undefined) dbPatch.avatar_url = clean.avatarUrl;

        const { data, error } = await sbClient
          .from("users")
          .update(dbPatch)
          .eq("uid", user.uid)
          .select("*")
          .single();
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to save profile.") };
        cloudUser = mapDbUserToApp(data);
        await syncMemberDirectoryRow(sbClient, user.uid, cloudUser);
        await refreshPublicCollections();
        notify();
        return { ok: true, user: cloudUser };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to save profile.") };
      }
    }

    commit((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === user.id ? Object.assign({}, m, clean) : m)),
    }));
    return { ok: true, user: getUser() };
  }

  async function submitIdVerification(input) {
    const user = getUser();
    if (!user) return { ok: false, error: "Sign in first to submit your College ID." };
    const idNum = String((input && input.collegeIdNumber) || "").trim().slice(0, 40);
    const idImg = String((input && input.idCardImage) || "").trim();
    if (idNum.length < 2) return { ok: false, error: "Enter a valid College ID / Roll Number." };
    if (!isValidIdDataUrl(idImg)) return { ok: false, error: "Upload a valid College ID card photo." };

    if (cloudConfigured && sbClient) {
      try {
        const { data, error } = await sbClient
          .from("users")
          .update({
            college_id_number: idNum,
            id_card_image: idImg,
            id_verification_status: "Pending Review",
            id_verification_note: "",
            updated_at: new Date().toISOString(),
          })
          .eq("uid", user.uid)
          .select("*")
          .single();
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to submit College ID.") };
        cloudUser = mapDbUserToApp(data);
        await syncMemberDirectoryRow(sbClient, user.uid, cloudUser);
        notify();
        return { ok: true, user: cloudUser };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to submit College ID.") };
      }
    }

    commit((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === user.id
          ? Object.assign({}, m, {
              collegeIdNumber: idNum,
              idCardImage: idImg,
              idVerificationStatus: "Pending Review",
            })
          : m
      ),
    }));
    return { ok: true, user: getUser() };
  }

  // ---------------------------------------------------------------------------
  // Project Submissions & Re-submit
  // ---------------------------------------------------------------------------
  function addSubmittedBuild(input) {
    const activeUser = getUser();
    if (!activeUser || !(activeUser.uid || activeUser.id)) {
      const msg = "Only registered students can submit projects. Please sign in or register first.";
      return {
        error: msg,
        cloudSynced: false,
        cloudError: msg,
        cloudPromise: Promise.resolve({ ok: false, error: msg }),
      };
    }
    if (activeUser.accountType === "faculty" && !isDeveloperAdmin(activeUser)) {
      const msg = "Only registered students can submit projects.";
      return {
        error: msg,
        cloudSynced: false,
        cloudError: msg,
        cloudPromise: Promise.resolve({ ok: false, error: msg }),
      };
    }

    const baseSlug = slugifyTitle(input.title) || "project";
    const uniqueSlug = baseSlug + "-" + Date.now().toString(36).slice(-4);
    const titleStr = String(input.title || "").trim().slice(0, 140);
    const coverImage =
      (input.coverImage && String(input.coverImage).trim()) ||
      DOMAIN_COVER_IMAGES[input.domain] ||
      "images/projects/stm32-cnc-pcb-mill.jpg";
    const extraGalleryInput = Array.isArray(input.galleryImages) ? input.galleryImages : [];
    const productGalleryInput =
      input.projectType === "commercial" && Array.isArray(input.productGalleryImages)
        ? input.productGalleryImages
        : [];
    const productExtraList = [];
    if (
      input.projectType === "commercial" &&
      input.productCoverImage &&
      String(input.productCoverImage).trim() &&
      String(input.productCoverImage).trim() !== coverImage
    ) {
      productExtraList.push({
        src: String(input.productCoverImage).trim(),
        caption:
          (input.productCoverCaption && String(input.productCoverCaption).trim().slice(0, 200)) ||
          `${String(input.productTitle || titleStr).trim()} — product photograph`,
      });
    }
    productGalleryInput.forEach((g, idx) => {
      if (g && typeof g.src === "string" && g.src.trim()) {
        productExtraList.push({
          src: String(g.src).trim(),
          caption:
            (g.caption && String(g.caption).trim().slice(0, 200)) ||
            `${String(input.productTitle || titleStr).trim()} — product view ${idx + 2}`,
        });
      }
    });
    const normalizedGallery = [
      {
        src: coverImage,
        caption:
          (input.coverCaption && String(input.coverCaption).trim().slice(0, 200)) ||
          `${titleStr} — primary bench prototype photograph`,
      },
      ...extraGalleryInput
        .filter((g) => g && typeof g.src === "string" && g.src.trim())
        .slice(0, 3)
        .map((g, idx) => ({
          src: String(g.src).trim(),
          caption:
            (g.caption && String(g.caption).trim().slice(0, 200)) ||
            `${titleStr} — prototype view ${idx + 2}`,
        })),
      ...productExtraList,
    ].slice(0, 4);

    const currentCount = getSubmittedBuilds().length;
    const seqNum = String(currentCount + 1).padStart(3, "0");
    const trackingId = `IEDC-${Number(input.year) || 2026}-PRJ-${seqNum}`;
    const leadUid = String(activeUser.uid || activeUser.id).trim();
    const leadEntry = {
      name: ((input.teamLeader && String(input.teamLeader).trim()) || activeUser.name || "Student Builder").slice(0, 100),
      role: (activeUser.role || "Lead Builder").slice(0, 100),
      department: ((input.department && String(input.department).trim()) || activeUser.department || "ECE").slice(0, 120),
      batchYear: clampInt(activeUser.batchYear, 2020, 2040, 2026),
      githubUrl: /^https?:\/\/[^\s\\]+$/i.test(String((input.githubUrl && input.githubUrl.trim()) || activeUser.githubUrl || ""))
        ? String((input.githubUrl && input.githubUrl.trim()) || activeUser.githubUrl).trim().slice(0, 200)
        : "",
      uid: leadUid.slice(0, 128),
    };

    const rawTagged = Array.isArray(input.taggedMembers) ? input.taggedMembers : [];
    const seenKeys = new Set([leadUid, leadEntry.name.toLowerCase()].filter(Boolean));
    const taggedEntries = [];
    const taggedUids = [];
    for (const tm of rawTagged) {
      if (!tm || taggedEntries.length >= 9) continue;
      const tmUid = String(tm.uid || "").trim().slice(0, 128);
      const tmName = String(tm.name || "").trim().slice(0, 100);
      if (!tmName) continue;
      if (tmUid && seenKeys.has(tmUid)) continue;
      if (!tmUid && seenKeys.has(tmName.toLowerCase())) continue;
      if (tmUid) {
        seenKeys.add(tmUid);
        if (!taggedUids.includes(tmUid)) taggedUids.push(tmUid);
      }
      seenKeys.add(tmName.toLowerCase());
      const entry = {
        name: tmName,
        role: String(tm.projectRole || tm.role || "Teammate").trim().slice(0, 100) || "Teammate",
        department: String(tm.department || "ECE").trim().slice(0, 120) || "ECE",
        batchYear: clampInt(tm.batchYear, 2020, 2040, 2026),
        githubUrl: /^https?:\/\/[^\s\\]+$/i.test(String(tm.githubUrl || "").trim())
          ? String(tm.githubUrl).trim().slice(0, 200)
          : "",
      };
      if (tmUid) entry.uid = tmUid;
      taggedEntries.push(entry);
    }

    const customTeam = [leadEntry, ...taggedEntries].slice(0, 10);
    const customLinks = {};
    [
      ["github", input.githubUrl],
      ["schematic", input.schematicUrl],
      ["cad", input.cadUrl],
      ["demoVideo", input.demoVideoUrl],
    ].forEach(([key, rawVal]) => {
      const cleaned = String(rawVal || "").trim().slice(0, 300);
      if (/^https?:\/\/[^\s\\]+$/i.test(cleaned)) customLinks[key] = cleaned;
    });

    const extraBom = [];
    if (input.sensors && String(input.sensors).trim()) {
      extraBom.push({
        partName: String(input.sensors).trim().slice(0, 120),
        partNumber: "SNS-ARRAY-01",
        category: "Sensor",
        quantity: 1,
        notes: "Primary sensing subsystem declared in student dossier",
      });
    }

    const isCommercial = input.projectType === "commercial";
    const productSku =
      (input.sku && String(input.sku).trim().toUpperCase()) ||
      `IEDC-PRD-${String(104 + currentCount).padStart(3, "0")}`;
    const priceInr =
      input.priceInr !== undefined && String(input.priceInr).trim() !== ""
        ? Math.round(Math.max(0, Number(input.priceInr) || 0))
        : 0;
    const stockCount =
      input.stockCount !== undefined && String(input.stockCount).trim() !== ""
        ? clampInt(input.stockCount, 0, 100000, 0)
        : 0;
    const customizationText = String(input.customization || "").trim().slice(0, 60);
    const orderOption = String(input.orderOption || "").trim().slice(0, 80);
    const availability =
      customizationText ||
      String(input.availability || "").trim().slice(0, 60) ||
      (stockCount > 0 ? "In Stock" : "Made to Order");

    const project = {
      slug: uniqueSlug,
      trackingId,
      trackingStatus: "Pending Review",
      projectType: isCommercial ? "commercial" : "normal",
      title: titleStr || "Untitled Prototype",
      tagline: String(input.tagline || "").trim().slice(0, 240) || "Student hardware prototype built at IEDC lab.",
      domain: String(input.domain || "Embedded & IoT").trim().slice(0, 60),
      year: clampInt(input.year, 2020, 2040, 2026),
      semester: String(input.semester || "").trim().slice(0, 40) || "S6 · IEDC",
      status: ["Prototype", "Deployed", "Award Winner"].includes(input.status)
        ? input.status
        : isCommercial
          ? "Deployed"
          : "Prototype",
      primaryPlatform: String(input.primaryPlatform || "").trim().slice(0, 120) || "Embedded MCU",
      coverImage,
      galleryImages: normalizedGallery,
      problemStatement:
        String(input.problemStatement || "").trim().slice(0, 2000) ||
        "Student engineering prototype addressing a campus hardware requirement.",
      architectureSummary:
        String(input.architectureSummary || "").trim().slice(0, 2000) ||
        "Custom hardware assembly tested at the IEDC instrumentation workbench.",
      lessonsLearned: (
        (input.lessonsLearned && String(input.lessonsLearned).trim()) ||
        "Bench bring-up validated initial power rails and peripheral communications."
      ).slice(0, 2000),
      keySpecs: [
        {
          label: (input.keySpecLabel && input.keySpecLabel.trim()) || "Primary Metric",
          value: (input.keySpecValue && input.keySpecValue.trim()) || "Bench Verified",
        },
        {
          label: "Platform",
          value: String(input.primaryPlatform || "Embedded MCU").trim().slice(0, 120) || "Embedded MCU",
        },
        {
          label: "Dossier ID",
          value: trackingId.slice(0, 120),
        },
      ],
      bom: [
        {
          partName: String(input.primaryPlatform || "Embedded MCU").trim().slice(0, 120) || "Embedded MCU",
          partNumber: "MCU-CORE-01",
          category: "Compute",
          quantity: 1,
          notes: "Core compute / controller board logged in student submission",
        },
        ...extraBom,
      ],
      team: customTeam,
      taggedMemberUids: taggedUids,
      mentor: ((input.mentor && String(input.mentor).trim()) || "IEDC Bench Review Queue").slice(0, 120),
      links: customLinks,
      authorUid: leadUid,
      authorName: String(activeUser.name || input.teamLeader || "Student Builder").trim().slice(0, 100),
      createdAt: new Date().toISOString(),
    };

    if (isCommercial) {
      const specsSummary = String(input.specifications || input.primaryPlatform || "").trim();
      const highlightsList = [
        String(input.tagline || "").trim(),
        specsSummary ? `Specs: ${specsSummary}` : "",
        customizationText ? `Customization: ${customizationText}` : "",
        orderOption ? `Ordering: ${orderOption}` : "",
        priceInr > 0 ? `Pricing: ₹${priceInr}` : "Pricing: On Request",
      ]
        .filter(Boolean)
        .slice(0, 5);
      project.product = {
        sku: productSku.slice(0, 60),
        productTitle: String(input.productTitle || input.title || "").trim().slice(0, 160),
        priceInr,
        unitLabel: (String(input.unitLabel || "").trim() || (priceInr > 0 ? "per unit" : "on request")).slice(0, 60),
        stockCount,
        availability: availability.slice(0, 60),
        validationStatus: "Pending Review",
        listingStage: (orderOption || "Quote / Request").slice(0, 80),
        leadTime: (String(input.leadTime || "").trim() || "Built to order · 5–7 days").slice(0, 80),
        warranty: (String(input.warranty || "").trim() || "6-month IEDC lab support").slice(0, 160),
        minOrderQty: 1,
        highlights: (highlightsList.length > 0 ? highlightsList : [`Commercial offering (${productSku})`]).map((h) => String(h).slice(0, 200)),
      };
    } else {
      project.academicReview = {
        stage: "Pending Review",
        outcome: "Regular Project Archive",
        track: String(input.academicTrack || input.domain || "").trim() || "Academic & Research",
      };
    }

    if (cloudConfigured) {
      project.cloudSynced = false;
      project.cloudError = "";
      project.cloudPromise = (async () => {
        try {
          await readyPromise;
          if (!sbClient) {
            project.cloudError = "Supabase client is not configured.";
            return { ok: false, error: project.cloudError };
          }
          const { data: sessionData } = await sbClient.auth.getSession();
          const authUid = sessionData && sessionData.session && sessionData.session.user ? sessionData.session.user.id : "";
          if (!authUid) {
            project.cloudError = "Sign in to save your project to the Supabase database.";
            return { ok: false, error: project.cloudError };
          }
          const dbRow = mapAppProjectToDb(project, authUid);
          const { data: savedRow, error } = await sbClient
            .from("projects")
            .upsert(dbRow, { onConflict: "slug" })
            .select("*")
            .single();
          if (error) {
            project.cloudError = formatSupabaseError(error, "Unable to save project to Supabase.");
            return { ok: false, error: project.cloudError };
          }
          project.cloudSynced = true;
          project.authorUid = authUid;
          const mapped = mapDbProjectToApp(savedRow);
          cloudProjects = [mapped, ...cloudProjects.filter((p) => p.slug !== project.slug)];
          notify();
          return { ok: true };
        } catch (err) {
          project.cloudError = formatSupabaseError(err, "Unable to save project to Supabase.");
          return { ok: false, error: project.cloudError };
        }
      })();
    } else {
      commit((prev) => Object.assign({}, prev, { submittedBuilds: [project, ...prev.submittedBuilds] }));
      project.cloudSynced = true;
      project.cloudPromise = Promise.resolve({ ok: true });
    }

    return project;
  }

  async function resubmitBuild(slug) {
    const cleanSlug = String(slug || "").trim();
    if (!cleanSlug) return { ok: false, error: "Invalid project slug." };
    const existing = getSubmittedBuilds().find((b) => b && b.slug === cleanSlug);
    if (!existing) return { ok: false, error: "Submitted project not found." };
    const actor = getUser();
    if (!actor) return { ok: false, error: "Sign in first to re-submit this project." };

    const nextBuild = Object.assign({}, existing, {
      trackingStatus: "Pending Review",
      updatedAt: new Date().toISOString(),
    });
    if (nextBuild.projectType === "commercial" && nextBuild.product) {
      nextBuild.product = Object.assign({}, nextBuild.product, { validationStatus: "Pending Review" });
    } else if (nextBuild.academicReview) {
      nextBuild.academicReview = Object.assign({}, nextBuild.academicReview, { stage: "Pending Review" });
    }

    if (cloudConfigured && sbClient) {
      try {
        const dbRow = mapAppProjectToDb(nextBuild, actor.uid || actor.id);
        const { data, error } = await sbClient
          .from("projects")
          .upsert(dbRow, { onConflict: "slug" })
          .select("*")
          .single();
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to re-submit project.") };
        const mapped = mapDbProjectToApp(data);
        cloudProjects = [mapped, ...cloudProjects.filter((p) => p.slug !== cleanSlug)];
        notify();
        return { ok: true, project: mapped };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to re-submit project.") };
      }
    }

    commit((prev) =>
      Object.assign({}, prev, {
        submittedBuilds: (prev.submittedBuilds || []).map((b) => (b.slug === cleanSlug ? nextBuild : b)),
      })
    );
    return { ok: true, project: nextBuild };
  }

  async function deleteSubmittedBuild(slug) {
    const cleanSlug = String(slug || "").trim();
    if (!cleanSlug) return { ok: false };
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.from("projects").delete().eq("slug", cleanSlug);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to delete project.") };
        cloudProjects = cloudProjects.filter((p) => p.slug !== cleanSlug);
        notify();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to delete project.") };
      }
    }
    commit((prev) =>
      Object.assign({}, prev, {
        submittedBuilds: (prev.submittedBuilds || []).filter((b) => b.slug !== cleanSlug),
      })
    );
    return { ok: true };
  }

  // ---------------------------------------------------------------------------
  // Admin & Faculty Console Methods
  // ---------------------------------------------------------------------------
  async function listPendingStudentVerifications() {
    const user = getUser();
    if (!user || (user.accountType !== "faculty" && !isDeveloperAdmin(user))) {
      return { ok: false, error: "Faculty or Developer Admin sign-in required.", items: [] };
    }
    if (cloudConfigured && sbClient) {
      try {
        const { data: sessionData } = await sbClient.auth.getSession();
        if (!sessionData || !sessionData.session) {
          return {
            ok: false,
            error:
              "No active Supabase session. Sign out and sign in again (with subhradeep / 12345678 after removing any conflicting subradeeproychowdhury@gmail.com user, or via Google as subradeeproychowdhury@gmail.com).",
            students: [],
            items: [],
          };
        }
        const { data, error } = await sbClient
          .from("users")
          .select("*")
          .eq("id_verification_status", "Pending Review");
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to load verification queue."), students: [], items: [] };
        const list = (data || []).map(mapDbUserToApp);
        return { ok: true, students: list, items: list };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to load verification queue."), students: [], items: [] };
      }
    }
    const items = (state.members || []).filter((m) => m.idVerificationStatus === "Pending Review");
    return { ok: true, students: items, items };
  }

  async function reviewStudentIdVerification(targetUid, decision, note) {
    const user = getUser();
    if (!user || (user.accountType !== "faculty" && !isDeveloperAdmin(user))) {
      return { ok: false, error: "Only approved Faculty or Developer Admins can verify Student IDs." };
    }
    const status = decision === "Verified" ? "Verified" : "Rejected";
    const clearance = status === "Verified" ? "Bench Verified" : "Orientation Pending";

    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient
          .from("users")
          .update({
            id_verification_status: status,
            id_verification_note: String(note || "").trim().slice(0, 300),
            clearance_level: clearance,
            updated_at: new Date().toISOString(),
          })
          .eq("uid", targetUid);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to update verification.") };
        await sbClient
          .from("member_directory")
          .update({
            id_verification_status: status,
            clearance_level: clearance,
            updated_at: new Date().toISOString(),
          })
          .eq("uid", targetUid);
        await refreshPublicCollections();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update verification.") };
      }
    }

    commit((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === targetUid || m.uid === targetUid
          ? Object.assign({}, m, {
              idVerificationStatus: status,
              idVerificationNote: String(note || "").trim(),
              clearanceLevel: clearance,
            })
          : m
      ),
    }));
    return { ok: true };
  }

  async function adminListUsers() {
    if (!canManageSpotlight()) return { ok: false, error: "Admin or Faculty access required.", users: [] };
    if (cloudConfigured && sbClient) {
      try {
        const { data: sessionData } = await sbClient.auth.getSession();
        if (!sessionData || !sessionData.session) {
          return {
            ok: false,
            error:
              "No active Supabase session. Sign out and sign in again with a live Supabase account.",
            users: [],
          };
        }
        const { data, error } = await sbClient.from("users").select("*").order("created_at", { ascending: false });
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to list users."), users: [] };
        return { ok: true, users: (data || []).map(mapDbUserToApp) };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to list users."), users: [] };
      }
    }
    return { ok: true, users: state.members || [] };
  }

  async function adminUpdateUser(targetUid, patch) {
    if (!isDeveloperAdmin()) return { ok: false, error: "Developer Admin access required." };
    if (cloudConfigured && sbClient) {
      try {
        const dbPatch = { updated_at: new Date().toISOString() };
        if (patch.accountType !== undefined) dbPatch.account_type = patch.accountType === "faculty" ? "faculty" : "student";
        if (patch.facultyApproved !== undefined) dbPatch.faculty_approved = Boolean(patch.facultyApproved);
        if (patch.clearanceLevel !== undefined) dbPatch.clearance_level = String(patch.clearanceLevel);
        if (patch.idVerificationStatus !== undefined) dbPatch.id_verification_status = String(patch.idVerificationStatus);
        if (patch.role !== undefined) dbPatch.role = String(patch.role).slice(0, 80);

        const { error } = await sbClient.from("users").update(dbPatch).eq("uid", targetUid);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to update user.") };
        await sbClient.from("member_directory").update({
          account_type: dbPatch.account_type,
          faculty_approved: dbPatch.faculty_approved,
          clearance_level: dbPatch.clearance_level,
          id_verification_status: dbPatch.id_verification_status,
          role: dbPatch.role,
          updated_at: dbPatch.updated_at,
        }).eq("uid", targetUid);
        await refreshPublicCollections();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update user.") };
      }
    }
    return { ok: true };
  }

  async function adminDeleteUser(targetUid) {
    if (!isDeveloperAdmin()) return { ok: false, error: "Developer Admin access required." };
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient.from("users").delete().eq("uid", targetUid);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to delete user.") };
        await refreshPublicCollections();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to delete user.") };
      }
    }
    return { ok: true };
  }

  async function adminUpdateProject(slug, patch) {
    if (!canManageSpotlight()) return { ok: false, error: "Admin or Faculty access required." };
    const cleanSlug = String(slug || "").trim();
    const existing = getAllProjects({ includeHidden: true, includeUnapproved: true }).find((p) => p.slug === cleanSlug);
    if (!existing) return { ok: false, error: "Project not found." };

    const next = Object.assign({}, existing, patch || {}, { updatedAt: new Date().toISOString() });
    if (patch && patch.product && existing.product) {
      next.product = Object.assign({}, existing.product, patch.product);
    }
    if (next.trackingStatus && next.projectType === "commercial" && next.product) {
      next.product.validationStatus = next.trackingStatus;
    } else if (next.trackingStatus && next.academicReview) {
      next.academicReview = Object.assign({}, next.academicReview, { stage: next.trackingStatus });
    }

    if (cloudConfigured && sbClient) {
      try {
        const dbPatch = {
          tracking_status: next.trackingStatus,
          project_type: next.projectType === "commercial" ? "commercial" : "normal",
          status: next.status,
          product: next.projectType === "commercial" ? next.product || null : null,
          academic_review: next.projectType === "normal" ? next.academicReview || null : null,
          updated_at: next.updatedAt,
        };
        const { data, error } = await sbClient
          .from("projects")
          .update(dbPatch)
          .eq("slug", cleanSlug)
          .select("*")
          .single();
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to update project.") };
        const mapped = mapDbProjectToApp(data);
        cloudProjects = [mapped, ...cloudProjects.filter((p) => p.slug !== cleanSlug)];
        notify();
        return { ok: true, project: mapped };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update project.") };
      }
    }

    commit((prev) => ({
      ...prev,
      submittedBuilds: (prev.submittedBuilds || []).map((b) => (b.slug === cleanSlug ? next : b)),
    }));
    return { ok: true, project: next };
  }

  async function adminToggleHideProject(slug) {
    const cur = getSiteSettings();
    const list = Array.isArray(cur.hiddenBuiltinSlugs) ? cur.hiddenBuiltinSlugs : [];
    const nextList = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
    return updateSiteSettings({ hiddenBuiltinSlugs: nextList });
  }

  async function adminListProductOrders() {
    if (!canManageSpotlight()) return { ok: false, error: "Admin or Faculty access required.", orders: [] };
    if (cloudConfigured && sbClient) {
      try {
        const { data, error } = await sbClient
          .from("product_orders")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to list orders."), orders: [] };
        return { ok: true, orders: (data || []).map(mapDbOrderToApp) };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to list orders."), orders: [] };
      }
    }
    return { ok: true, orders: state.productOrders || [] };
  }

  async function adminUpdateOrderStatus(orderId, status) {
    if (!canManageSpotlight()) return { ok: false, error: "Admin or Faculty access required." };
    if (cloudConfigured && sbClient) {
      try {
        const { error } = await sbClient
          .from("product_orders")
          .update({ status, updated_at: new Date().toISOString() })
          .eq("id", orderId);
        if (error) return { ok: false, error: formatSupabaseError(error, "Unable to update order.") };
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update order.") };
      }
    }
    commit((prev) => ({
      ...prev,
      productOrders: (prev.productOrders || []).map((o) => (o.id === orderId ? Object.assign({}, o, { status }) : o)),
    }));
    return { ok: true };
  }

  async function adminListAllowlists() {
    if (!isDeveloperAdmin()) return { ok: false, error: "Developer Admin access required.", faculty: [], admins: DEVELOPER_ADMIN_EMAILS };
    if (cloudConfigured && sbClient) {
      try {
        const [fRes, aRes] = await Promise.all([
          sbClient.from("faculty_allowlist").select("email"),
          sbClient.from("admin_allowlist").select("email"),
        ]);
        cloudFacultyAllowlist = (fRes.data || []).map((r) => r.email).sort();
        cloudAdminAllowlist = Array.from(new Set([...DEVELOPER_ADMIN_EMAILS, ...(aRes.data || []).map((r) => r.email)])).sort();
        return { ok: true, faculty: cloudFacultyAllowlist, admins: cloudAdminAllowlist };
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to load allowlists."), faculty: [], admins: DEVELOPER_ADMIN_EMAILS };
      }
    }
    return { ok: true, faculty: state.facultyAllowlist || [], admins: DEVELOPER_ADMIN_EMAILS };
  }

  async function adminModifyAllowlist(kind, emailRaw, op) {
    if (!isDeveloperAdmin()) return { ok: false, error: "Developer Admin access required." };
    const email = String(emailRaw || "").trim().toLowerCase();
    const table = kind === "admin" ? "admin_allowlist" : "faculty_allowlist";
    if (cloudConfigured && sbClient) {
      try {
        if (op === "remove") {
          await sbClient.from(table).delete().eq("email", email);
        } else {
          await sbClient.from(table).upsert({ email }, { onConflict: "email" });
        }
        return adminListAllowlists();
      } catch (err) {
        return { ok: false, error: formatSupabaseError(err, "Unable to update allowlist.") };
      }
    }
    return { ok: true };
  }

  function subscribeAdminRealtime(handlers) {
    const h = handlers || {};
    if (!cloudConfigured || !sbClient) return () => {};

    const syncUsers = async () => {
      const res = await adminListUsers();
      if (res.ok && typeof h.onUsers === "function") h.onUsers(res.users);
      const idRes = await listPendingStudentVerifications();
      if (idRes.ok && typeof h.onPendingIds === "function") h.onPendingIds(idRes.items);
    };
    const syncOrders = async () => {
      const res = await adminListProductOrders();
      if (res.ok && typeof h.onOrders === "function") h.onOrders(res.orders);
    };
    const syncLists = async () => {
      const res = await adminListAllowlists();
      if (res.ok) {
        if (typeof h.onFacultyAllowlist === "function") h.onFacultyAllowlist(res.faculty);
        if (typeof h.onAdminAllowlist === "function") h.onAdminAllowlist(res.admins);
      }
    };
    const syncProjects = async () => {
      await refreshPublicCollections();
      if (typeof h.onProjects === "function") h.onProjects(getAllProjects({ includeHidden: true, includeUnapproved: true }));
    };

    syncUsers();
    syncOrders();
    syncLists();
    syncProjects();

    const ch = sbClient
      .channel(`iedc-admin-rt-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "users" }, syncUsers)
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, syncProjects)
      .on("postgres_changes", { event: "*", schema: "public", table: "product_orders" }, syncOrders)
      .on("postgres_changes", { event: "*", schema: "public", table: "faculty_allowlist" }, syncLists)
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_allowlist" }, syncLists)
      .subscribe();

    return () => {
      try {
        sbClient.removeChannel(ch);
      } catch {
        // Ignore
      }
    };
  }

  // Legacy booking/inventory stubs preserved for API compatibility
  function getBookings() { return []; }
  function getComponentRequests() { return []; }
  function addBenchBooking() { return { ok: false, error: "Bench slot reservations have been removed." }; }
  function cancelBenchBooking() { return { ok: false }; }
  function rescheduleBenchBooking() { return { ok: false }; }
  function addComponentRequest() { return { ok: false }; }
  function cancelComponentRequest() { return { ok: false }; }
  function adminListAllBookings() { return Promise.resolve({ ok: true, bookings: [] }); }
  function adminUpdateBookingStatus() { return Promise.resolve({ ok: false }); }
  function canManageInventory() { return false; }
  function getInventoryMap() { return {}; }
  function updateInventoryItem() { return Promise.resolve({ ok: false }); }
  function deleteInventoryItem() { return Promise.resolve({ ok: false }); }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  window.IEDCAuth = {
    isCloudEnabled,
    isReady,
    ready,
    getCloudError,
    getFacultyConfig,
    validateOfficialFacultyEmail,
    getUser,
    isDeveloperAdmin,
    canManageSpotlight,
    DEVELOPER_ADMIN_EMAILS,
    getSiteSettings,
    updateSiteSettings,
    getDemoAccounts,
    getSavedSlugs,
    getSavedNotes,
    getSavedNote,
    setSavedNote,
    isSaved,
    toggleSavedBuild,
    getRegisteredMembers,
    getTaggedProjectsForMember,
    getSubmittedBuilds,
    getAllProjects,
    getProductOrders,
    placeProductOrder,
    cancelProductOrder,
    getBookings,
    getComponentRequests,
    signIn,
    signInWithGoogle,
    isEmailSignInLink,
    getPendingEmailLinkState,
    clearPendingEmailLinkState,
    sendEmailSignInLink,
    completeEmailSignInLink,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthSession,
    signInDemo,
    signUp,
    signOut,
    updateProfile,
    submitIdVerification,
    compressIdCardImage,
    compressAvatarImage,
    compressProjectImage,
    listPendingStudentVerifications,
    reviewStudentIdVerification,
    adminListUsers,
    adminUpdateUser,
    adminDeleteUser,
    adminUpdateProject,
    adminToggleHideProject,
    adminListAllBookings,
    adminUpdateBookingStatus,
    adminListProductOrders,
    adminUpdateOrderStatus,
    adminListAllowlists,
    adminModifyAllowlist,
    subscribeAdminRealtime,
    addSubmittedBuild,
    resubmitBuild,
    deleteSubmittedBuild,
    addBenchBooking,
    cancelBenchBooking,
    rescheduleBenchBooking,
    addComponentRequest,
    cancelComponentRequest,
    canManageInventory,
    getInventoryMap,
    updateInventoryItem,
    deleteInventoryItem,
    subscribe,
  };
})();
