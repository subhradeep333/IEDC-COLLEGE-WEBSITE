(function () {
  const STORAGE_KEY = "iedc_lab_workbench_v2";
  const EMAIL_LINK_STORAGE_KEY = "iedc_email_link_pending_v1";
  const FIREBASE_SDK_VERSION = "13.4.0";

  const DEVELOPER_ADMIN_EMAIL = "subradeeproychowdhury@gmail.com";
  const DEVELOPER_ADMIN_EMAILS = [
    DEVELOPER_ADMIN_EMAIL,
  ];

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

  const SEEDED_MEMBERS = [];

  const SEEDED_BOOKINGS = [];

  const cloudConfigured = Boolean(
    window.IEDC_IS_FIREBASE_CONFIGURED && window.IEDC_FIREBASE_CONFIG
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
      const LEGACY_SEEDED_MEMBER_IDS = new Set([
        "member-arjun",
        "member-sneha",
        "member-suresh",
        "member-dev-admin",
      ]);
      const LEGACY_SEEDED_BOOKING_IDS = new Set(["bk-seed-1", "bk-seed-2"]);
      const LEGACY_SEEDED_REQ_IDS = new Set(["req-seed-1"]);
      const filteredMembers = Array.isArray(parsed.members)
        ? parsed.members.filter((m) => m && !LEGACY_SEEDED_MEMBER_IDS.has(m.id))
        : [];
      const activeIdRaw = cloudConfigured ? null : parsed.activeMemberId ?? null;
      return {
        activeMemberId:
          activeIdRaw && !LEGACY_SEEDED_MEMBER_IDS.has(activeIdRaw) ? activeIdRaw : null,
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
        bookings: cloudConfigured
          ? []
          : Array.isArray(parsed.bookings)
            ? parsed.bookings.filter((b) => b && !LEGACY_SEEDED_BOOKING_IDS.has(b.id))
            : fallback.bookings,
        componentRequests: Array.isArray(parsed.componentRequests)
          ? parsed.componentRequests.filter((r) => r && !LEGACY_SEEDED_REQ_IDS.has(r.id))
          : fallback.componentRequests,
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

  // Cloud Firestore + Firebase Auth live state
  let fbReady = !cloudConfigured;
  let fbServices = null;
  let cloudUser = null;
  let cloudSavedSlugs = [];
  let cloudSavedNotes = {};
  let cloudBookings = [];
  let cloudProductOrders = [];
  let cloudProjects = [];
  let cloudDirectory = [];
  let cloudSiteSettings = null;
  let cloudInventory = {};
  let unsubUserDoc = null;
  let unsubBookings = null;
  let unsubProductOrders = null;
  let unsubProjects = null;
  let unsubDirectory = null;
  let unsubSiteSettings = null;
  let unsubInventory = null;
  let cloudInitError = "";

  let notifyQueued = false;

  function flushNotify() {
    notifyQueued = false;
    listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore subscriber error
      }
    });
  }

  function notify() {
    if (notifyQueued) return;
    notifyQueued = true;
    if (typeof queueMicrotask === "function") {
      queueMicrotask(flushNotify);
    } else {
      Promise.resolve().then(flushNotify);
    }
  }

  function commit(updater) {
    state = updater(state);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / private-mode storage errors
    }
    notify();
  }

  function clampInt(val, min, max, fallback) {
    const num = parseInt(val, 10);
    if (Number.isNaN(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function formatFirebaseError(err, fallbackMsg) {
    const code = (err && err.code) || "";
    const map = {
      "auth/invalid-credential":
        "Incorrect email or password for this lab account.",
      "auth/user-not-found":
        "No lab member account matches that email address.",
      "auth/wrong-password": "Incorrect password for this lab account.",
      "auth/email-already-in-use":
        "An account with this email is already registered. Try signing in instead.",
      "auth/weak-password": "Password must be at least 6 characters long.",
      "auth/invalid-email": "Enter a valid college email address.",
      "auth/popup-closed-by-user": "Sign-in popup was closed before finishing.",
      "auth/unauthorized-domain":
        "Add this domain to Firebase Console -> Authentication -> Settings -> Authorized domains.",
      "auth/unauthorized-continue-uri":
        `Domain "${(typeof window !== "undefined" && window.location && window.location.hostname) || "this host"}" is not in Firebase Authorized domains. Add it in Firebase Console -> Authentication -> Settings -> Authorised domains (or open via http://localhost:3000 instead of 127.0.0.1).`,
      "auth/operation-not-allowed":
        "Enable Email/Password and Email link (passwordless sign-in) in Firebase Console -> Authentication -> Sign-in method.",
      "auth/invalid-action-code":
        "This verification link has expired or was already used. Request a fresh email link.",
      "auth/expired-action-code":
        "This verification link has expired. Request a fresh email link.",
      "auth/configuration-not-found":
        "Firebase Authentication is not initialized yet. Open Firebase Console -> Authentication -> Get started and enable Email/Password.",
      "auth/quota-exceeded":
        "Daily Firebase quota for Email Verification Links is reached. Use the Password tab or wait 24 hours.",
      "permission-denied":
        "Permission denied by Firestore Security Rules. Verify you are signed in.",
    };
    return map[code] || (err && err.message) || fallbackMsg || "Request failed.";
  }

  const FIRESTORE_PROJECT_ALLOWED_KEYS = [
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

  function sanitizeProjectForFirestore(proj, fallbackUid) {
    const raw = JSON.parse(JSON.stringify(proj || {}));
    const clean = {};
    FIRESTORE_PROJECT_ALLOWED_KEYS.forEach((k) => {
      if (raw[k] !== undefined) clean[k] = raw[k];
    });
    if (fallbackUid) {
      clean.authorUid = String(fallbackUid).trim().slice(0, 128);
    }
    clean.year = clampInt(clean.year, 2020, 2040, 2026);
    clean.semester = String(clean.semester || "").trim().slice(0, 40) || "S6 · IEDC";
    clean.mentor = String(clean.mentor || "").trim().slice(0, 120) || "IEDC Bench Review Queue";
    clean.authorName = String(clean.authorName || "").trim().slice(0, 100) || "Student Builder";
    clean.lessonsLearned =
      typeof clean.lessonsLearned === "string"
        ? clean.lessonsLearned.slice(0, 2000)
        : "";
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
        if (b && b.notes) {
          item.notes = String(b.notes).trim().slice(0, 300);
        }
        return item;
      });
    }
    if (clean.links && typeof clean.links === "object") {
      const linkAllowed = ["github", "schematic", "cad", "demoVideo"];
      const nextLinks = {};
      linkAllowed.forEach((lk) => {
        const v = String(clean.links[lk] || "").trim().slice(0, 300);
        if (/^https?:\/\/[^\s\\]+$/i.test(v)) {
          nextLinks[lk] = v;
        }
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

  function clearCloudListeners() {
    if (unsubUserDoc) {
      unsubUserDoc();
      unsubUserDoc = null;
    }
    if (unsubBookings) {
      unsubBookings();
      unsubBookings = null;
    }
    if (unsubProductOrders) {
      unsubProductOrders();
      unsubProductOrders = null;
    }
  }

  function syncMemberDirectoryDoc(fb, uid, profile) {
    if (!fb || !fb.db || !fb.doc || !fb.setDoc || !uid || !profile) return;
    const accountType = profile.accountType === "faculty" ? "faculty" : "student";
    const dirPayload = {
      uid: String(uid),
      name: String(profile.name || "Student Builder").trim().slice(0, 100) || "Student Builder",
      department: String(profile.department || "ECE").trim().slice(0, 120) || "ECE",
      batchYear: clampInt(profile.batchYear, 2020, 2040, accountType === "faculty" ? 2024 : 2027),
      role: String(profile.role || (accountType === "faculty" ? "Faculty Advisor" : "Student Builder")).trim().slice(0, 80) || "Student Builder",
      accountType,
      githubUrl: /^https?:\/\//i.test(String(profile.githubUrl || "").trim())
        ? String(profile.githubUrl || "").trim().slice(0, 200)
        : "",
      avatarImage: isValidIdDataUrl(String(profile.avatarImage || ""))
        ? String(profile.avatarImage)
        : "",
      updatedAt: new Date().toISOString(),
    };
    fb.setDoc(fb.doc(fb.db, "memberDirectory", uid), dirPayload).catch(() => {
      // Non-fatal if rules are pending deployment
    });
  }

  function getFacultyConfig() {
    const cfg = window.IEDC_FACULTY_CONFIG || {};
    return {
      allowedDomains: Array.isArray(cfg.allowedDomains)
        ? cfg.allowedDomains.map((d) => String(d).trim().toLowerCase()).filter(Boolean)
        : ["college.edu"],
      allowAcademicTlds: Boolean(cfg.allowAcademicTlds),
      blockedPublicDomains: Array.isArray(cfg.blockedPublicDomains)
        ? cfg.blockedPublicDomains.map((d) => String(d).trim().toLowerCase()).filter(Boolean)
        : ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me"],
    };
  }

  function validateOfficialFacultyEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return {
        ok: false,
        error: "Enter a valid official faculty email address.",
      };
    }
    if (DEVELOPER_ADMIN_EMAILS.includes(normalized)) {
      return {
        ok: true,
        email: normalized,
        domain: normalized.split("@")[1] || "",
      };
    }
    const domain = normalized.split("@")[1] || "";
    const cfg = getFacultyConfig();

    if (cfg.blockedPublicDomains.includes(domain)) {
      return {
        ok: false,
        error: `Personal email domains (@${domain}) cannot be used for faculty access. Use your official college email (${cfg.allowedDomains.map((d) => "@" + d).join(", ")}).`,
      };
    }

    const matchesAllowed = cfg.allowedDomains.some(
      (allowed) => domain === allowed || domain.endsWith("." + allowed)
    );
    const matchesAcademicTld =
      cfg.allowAcademicTlds &&
      /\.(edu|ac\.in|edu\.in|ac\.uk|edu\.au)$/.test(domain);

    if (!matchesAllowed && !matchesAcademicTld) {
      return {
        ok: false,
        error: `Use an official faculty email ending in ${cfg.allowedDomains.map((d) => "@" + d).join(" or ")}.`,
      };
    }

    return { ok: true, email: normalized, domain };
  }

  function buildMemberDocPayload(firebaseUser, overrides) {
    const ov = overrides || {};
    const guestSlugs = Array.isArray(state.guestSavedSlugs)
      ? state.guestSavedSlugs
      : [];
    const baseName =
      String(ov.name || firebaseUser.displayName || "").trim() ||
      String(firebaseUser.email || "Student Builder").split("@")[0];
    const email = String(
      ov.email || firebaseUser.email || "member@college.edu"
    )
      .trim()
      .toLowerCase()
      .slice(0, 160);
    const accountType = ov.accountType === "faculty" ? "faculty" : "student";
    const defaultRole =
      accountType === "faculty"
        ? String(ov.designation || "Faculty Advisor").trim() || "Faculty Advisor"
        : "Student Builder";

    const payload = {
      uid: firebaseUser.uid,
      accountType,
      name: baseName.slice(0, 100),
      email: email.length >= 3 ? email : "member@college.edu",
      department: String(ov.department || "ECE").trim().slice(0, 120) || "ECE",
      batchYear: clampInt(
        ov.batchYear,
        2020,
        2040,
        accountType === "faculty" ? 2024 : 2027
      ),
      role: String(ov.role || defaultRole).trim().slice(0, 80) || defaultRole,
      focus: String(
        ov.focus ||
          (accountType === "faculty"
            ? "Advising student hardware prototypes, safety reviews, and lab equipment clearance."
            : "Prototyping embedded systems and custom PCBs in the campus IEDC hardware lab.")
      )
        .trim()
        .slice(0, 400),
      clearanceLevel: "Orientation Pending",
      facultyApproved: false,
      savedSlugs: Array.from(
        new Set([...(ov.savedSlugs || []), ...guestSlugs])
      ).slice(0, 100),
      savedNotes: Object.assign(
        {},
        ov.savedNotes && typeof ov.savedNotes === "object" ? ov.savedNotes : {},
        state.guestSavedNotes && typeof state.guestSavedNotes === "object"
          ? state.guestSavedNotes
          : {}
      ),
      joinedAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
    };

    const github = sanitizeHttpUrl(ov.githubUrl, 200);
    if (github) {
      payload.githubUrl = github;
    }

    if (accountType === "faculty") {
      const cleanDesig = String(ov.designation || "Faculty Advisor")
        .trim()
        .slice(0, 80);
      if (cleanDesig) payload.designation = cleanDesig;
      const cleanFacId = String(ov.facultyIdNumber || "")
        .trim()
        .toUpperCase()
        .slice(0, 40);
      if (cleanFacId) payload.facultyIdNumber = cleanFacId;
      payload.idVerificationStatus = "Not Submitted";
      return payload;
    }

    const cleanIdNumber = String(ov.collegeIdNumber || "")
      .trim()
      .toUpperCase()
      .slice(0, 40);
    const cleanIdImage = String(ov.idCardImage || "").trim();
    const hasIdEvidence =
      cleanIdNumber.length >= 2 && isValidIdDataUrl(cleanIdImage);

    if (hasIdEvidence) {
      payload.collegeIdNumber = cleanIdNumber;
      payload.idCardImage = cleanIdImage;
      payload.idVerificationStatus = "Pending Review";
      payload.idSubmittedAt = new Date().toISOString();
    } else {
      payload.idVerificationStatus = "Not Submitted";
      if (cleanIdNumber) {
        payload.collegeIdNumber = cleanIdNumber;
      }
    }

    return payload;
  }

  function sanitizeHttpUrl(raw, maxLen) {
    const val = String(raw || "").trim().slice(0, maxLen || 300);
    if (!val || !/^https?:\/\//i.test(val)) return "";
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:"
        ? parsed.href.slice(0, maxLen || 300)
        : "";
    } catch {
      return "";
    }
  }

  function sanitizeBannerHref(raw) {
    const val = String(raw || "").trim().slice(0, 300);
    if (!val || /[\u0000-\u001F\u007F]/.test(val)) return "";
    if (val.startsWith("//") || val.includes("\\")) return "";
    if (/^https?:\/\//i.test(val)) return sanitizeHttpUrl(val, 300);
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) return "";
    return val;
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
            resolve({
              ok: false,
              error: "Unable to process image in this browser.",
            });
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
              error:
                `Could not compress this ${label} small enough. Try a smaller image or tighter crop.`,
            });
            return;
          }

          const approxBytes = Math.round((chosenUrl.length * 3) / 4);
          resolve({
            ok: true,
            dataUrl: chosenUrl,
            width: outW,
            height: outH,
            byteSize: approxBytes,
          });
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve({
            ok: false,
            error: `Failed to read and optimize your ${label}.`,
          });
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({
          ok: false,
          error: "Selected file could not be decoded as a valid image.",
        });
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

  async function ensureMemberProfileDoc(fb, firebaseUser, overrides) {
    const userRef = fb.doc(fb.db, "users", firebaseUser.uid);
    const snap = await fb.getDoc(userRef);

    if (!snap.exists()) {
      const payload = buildMemberDocPayload(firebaseUser, overrides);
      await fb.setDoc(userRef, payload);
      if (state.guestSavedSlugs.length > 0 || Object.keys(state.guestSavedNotes || {}).length > 0) {
        commit((prev) =>
          Object.assign({}, prev, { guestSavedSlugs: [], guestSavedNotes: {} })
        );
      }
      syncMemberDirectoryDoc(fb, firebaseUser.uid, payload);
      return Object.assign(
        {
          id: firebaseUser.uid,
          emailVerified: Boolean(firebaseUser.emailVerified),
        },
        payload
      );
    }

    const data = snap.data();
    const guestSlugs = state.guestSavedSlugs || [];
    const guestNotes = state.guestSavedNotes || {};
    const hasGuestNotes = Object.keys(guestNotes).length > 0;
    if (guestSlugs.length > 0 || hasGuestNotes) {
      const merged = Array.from(
        new Set([...(data.savedSlugs || []), ...guestSlugs])
      ).slice(0, 100);
      const mergedNotes = Object.assign(
        {},
        data.savedNotes && typeof data.savedNotes === "object" ? data.savedNotes : {},
        guestNotes
      );
      await fb.updateDoc(userRef, {
        savedSlugs: merged,
        savedNotes: mergedNotes,
        updatedAt: new Date().toISOString(),
      });
      commit((prev) =>
        Object.assign({}, prev, { guestSavedSlugs: [], guestSavedNotes: {} })
      );
      data.savedSlugs = merged;
      data.savedNotes = mergedNotes;
    }

    syncMemberDirectoryDoc(fb, firebaseUser.uid, data);

    return Object.assign(
      {
        id: firebaseUser.uid,
        emailVerified: Boolean(firebaseUser.emailVerified),
      },
      data
    );
  }

  function attachFirestoreSubscriptions(fb, firebaseUser) {
    clearCloudListeners();

    const userRef = fb.doc(fb.db, "users", firebaseUser.uid);
    unsubUserDoc = fb.onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const currentAuthUser =
          (fb.auth && fb.auth.currentUser) || firebaseUser;
        cloudUser = Object.assign(
          {
            id: firebaseUser.uid,
            emailVerified: Boolean(
              currentAuthUser && currentAuthUser.emailVerified
            ),
          },
          data
        );
        cloudSavedSlugs = Array.isArray(data.savedSlugs) ? data.savedSlugs : [];
        cloudSavedNotes =
          data.savedNotes && typeof data.savedNotes === "object"
            ? data.savedNotes
            : {};
        notify();
      },
      (err) => {
        cloudInitError = formatFirebaseError(err, "Unable to sync user profile.");
      }
    );

    const bookingsQuery = fb.query(
      fb.collection(fb.db, "bookings"),
      fb.where("memberId", "==", firebaseUser.uid)
    );
    unsubBookings = fb.onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const rows = [];
        snapshot.forEach((docSnap) => {
          rows.push(Object.assign({ id: docSnap.id }, docSnap.data()));
        });
        rows.sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );
        cloudBookings = rows;
        notify();
      },
      (err) => {
        cloudInitError = formatFirebaseError(
          err,
          "Unable to sync bench reservations."
        );
      }
    );

    try {
      const ordersQuery = fb.query(
        fb.collection(fb.db, "productOrders"),
        fb.where("buyerUid", "==", firebaseUser.uid)
      );
      unsubProductOrders = fb.onSnapshot(
        ordersQuery,
        (snapshot) => {
          const rows = [];
          snapshot.forEach((docSnap) => {
            rows.push(Object.assign({ id: docSnap.id }, docSnap.data()));
          });
          rows.sort((a, b) =>
            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
          );
          cloudProductOrders = rows;
          notify();
        },
        () => {
          // Ignore if productOrders rules are pending deploy
        }
      );
    } catch {
      // Ignore query setup error
    }
  }

  let readySettled = false;
  let readyResolve;
  const readyPromise = new Promise((resolve) => {
    readyResolve = (val) => {
      if (readySettled) return;
      readySettled = true;
      resolve(val);
    };
  });

  function withTimeout(promise, ms, timeoutMessage) {
    let timer = 0;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error(timeoutMessage || "Network request timed out.")),
          ms
        );
      }),
    ]).finally(() => {
      if (timer) window.clearTimeout(timer);
    });
  }

  if (!cloudConfigured) {
    readyResolve(true);
  } else {
    const startupWatchdog = window.setTimeout(() => {
      if (!fbReady) {
        fbReady = true;
        cloudInitError =
          cloudInitError ||
          "Firebase connection timed out. Showing offline/cached state.";
        readyResolve(false);
        notify();
      }
    }, 12000);

    (async function initFirebase() {
      try {
        const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
        const [appMod, authMod, fsMod] = await withTimeout(
          Promise.all([
            import(`${base}/firebase-app.js`),
            import(`${base}/firebase-auth.js`),
            import(`${base}/firebase-firestore.js`),
          ]),
          12000,
          "Timed out loading Firebase SDK."
        );

        const app = appMod.initializeApp(window.IEDC_FIREBASE_CONFIG);
        const auth = authMod.getAuth(app);
        let db;
        try {
          db = typeof fsMod.initializeFirestore === "function"
            ? fsMod.initializeFirestore(app, {
                experimentalAutoDetectLongPolling: true,
              })
            : fsMod.getFirestore(app);
        } catch {
          db = fsMod.getFirestore(app);
        }

        if (window.IEDC_FIREBASE_CONFIG.measurementId) {
          import(`${base}/firebase-analytics.js`)
            .then((analyticsMod) =>
              typeof analyticsMod.isSupported === "function"
                ? analyticsMod.isSupported().then((ok) => {
                    if (ok) analyticsMod.getAnalytics(app);
                  })
                : analyticsMod.getAnalytics(app)
            )
            .catch(() => {
              // Ignore analytics blocks (e.g. ad blockers / restricted origins)
            });
        }

        fbServices = {
          app,
          auth,
          db,
          onAuthStateChanged: authMod.onAuthStateChanged,
          signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
          sendSignInLinkToEmail: authMod.sendSignInLinkToEmail,
          isSignInWithEmailLink: authMod.isSignInWithEmailLink,
          signInWithEmailLink: authMod.signInWithEmailLink,
          createUserWithEmailAndPassword:
            authMod.createUserWithEmailAndPassword,
          signOut: authMod.signOut,
          sendPasswordResetEmail: authMod.sendPasswordResetEmail,
          sendEmailVerification: authMod.sendEmailVerification,
          GoogleAuthProvider: authMod.GoogleAuthProvider,
          signInWithPopup: authMod.signInWithPopup,
          signInWithRedirect: authMod.signInWithRedirect,
          getRedirectResult: authMod.getRedirectResult,
          updateAuthProfile: authMod.updateProfile,
          doc: fsMod.doc,
          getDoc: fsMod.getDoc,
          getDocs: fsMod.getDocs,
          setDoc: fsMod.setDoc,
          updateDoc: fsMod.updateDoc,
          arrayUnion: fsMod.arrayUnion,
          arrayRemove: fsMod.arrayRemove,
          collection: fsMod.collection,
          addDoc: fsMod.addDoc,
          deleteDoc: fsMod.deleteDoc,
          query: fsMod.query,
          where: fsMod.where,
          onSnapshot: fsMod.onSnapshot,
        };

        authMod.onAuthStateChanged(auth, async (firebaseUser) => {
          if (!firebaseUser) {
            clearCloudListeners();
            cloudUser = null;
            cloudSavedSlugs = [];
            cloudSavedNotes = {};
            cloudBookings = [];
            cloudProductOrders = [];
            window.clearTimeout(startupWatchdog);
            fbReady = true;
            readyResolve(true);
            notify();
            return;
          }

          try {
            const profile = await ensureMemberProfileDoc(
              fbServices,
              firebaseUser
            );
            cloudUser = profile;
            cloudSavedSlugs = Array.isArray(profile.savedSlugs)
              ? profile.savedSlugs
              : [];
            cloudSavedNotes =
              profile.savedNotes && typeof profile.savedNotes === "object"
                ? profile.savedNotes
                : {};
            attachFirestoreSubscriptions(fbServices, firebaseUser);
            (async () => {
              const pending = (state.submittedBuilds || []).filter(
                (b) =>
                  b &&
                  b.slug &&
                  b.cloudSynced !== true &&
                  !cloudProjects.some((p) => p && p.slug === b.slug) &&
                  (!b.authorUid ||
                    b.authorUid === "guest-session" ||
                    b.authorUid === firebaseUser.uid)
              );
              for (const b of pending) {
                try {
                  const payload = sanitizeProjectForFirestore(b, firebaseUser.uid);
                  await fbServices.setDoc(
                    fbServices.doc(fbServices.db, "projects", b.slug),
                    payload
                  );
                  commit((prev) =>
                    Object.assign({}, prev, {
                      submittedBuilds: prev.submittedBuilds.map((item) =>
                        item.slug === b.slug
                          ? Object.assign({}, item, {
                              authorUid: firebaseUser.uid,
                              cloudSynced: true,
                            })
                          : item
                      ),
                    })
                  );
                } catch {
                  // Ignore retry error; will retry next session
                }
              }
            })();
          } catch (err) {
            cloudInitError = formatFirebaseError(
              err,
              "Signed in, but failed to load member profile from Firestore."
            );
          } finally {
            window.clearTimeout(startupWatchdog);
            fbReady = true;
            readyResolve(true);
            notify();
          }
        });

        const snapshotDelivered = {
          projects: false,
          siteSettings: false,
          inventory: false,
          directory: false,
        };

        try {
          unsubProjects = fsMod.onSnapshot(
            fsMod.collection(db, "projects"),
            (snapshot) => {
              const rows = [];
              snapshot.forEach((docSnap) => {
                rows.push(Object.assign({ slug: docSnap.id }, docSnap.data()));
              });
              rows.sort((a, b) =>
                String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
              );
              cloudProjects = rows;
              snapshotDelivered.projects = true;
              notify();
            },
            () => {
              // Keep local submitted builds if rules are not deployed yet
            }
          );
        } catch {
          // Ignore snapshot setup error
        }

        try {
          unsubSiteSettings = fsMod.onSnapshot(
            fsMod.doc(db, "siteSettings", "global"),
            (docSnap) => {
              cloudSiteSettings = docSnap.exists()
                ? Object.assign(
                    JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
                    docSnap.data()
                  )
                : null;
              snapshotDelivered.siteSettings = true;
              notify();
            },
            () => {
              // Ignore if siteSettings rules are pending deploy
            }
          );
        } catch {
          // Ignore siteSettings listener error
        }

        try {
          if (typeof authMod.getRedirectResult === "function") {
            authMod.getRedirectResult(auth).catch(() => {});
          }
        } catch {
          // Ignore redirect check error
        }

        async function syncPublicFirestoreFallback() {
          if (!db || !fsMod.getDocs || !fsMod.collection) return;
          try {
            const projSnap = await fsMod.getDocs(fsMod.collection(db, "projects"));
            const rows = [];
            projSnap.forEach((docSnap) => {
              rows.push(Object.assign({ slug: docSnap.id }, docSnap.data()));
            });
            rows.sort((a, b) =>
              String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
            );
            cloudProjects = rows;
            snapshotDelivered.projects = true;
          } catch {
            // Ignore fallback error
          }
          try {
            const setSnap = await fsMod.getDoc(
              fsMod.doc(db, "siteSettings", "global")
            );
            cloudSiteSettings = setSnap.exists()
              ? Object.assign(
                  JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
                  setSnap.data()
                )
              : null;
            snapshotDelivered.siteSettings = true;
          } catch {
            // Ignore fallback error
          }
          try {
            const invSnap = await fsMod.getDocs(fsMod.collection(db, "inventory"));
            const nextMap = {};
            invSnap.forEach((docSnap) => {
              nextMap[docSnap.id] = Object.assign({ id: docSnap.id }, docSnap.data());
            });
            cloudInventory = nextMap;
            snapshotDelivered.inventory = true;
          } catch {
            // Ignore fallback error
          }
          try {
            const dirSnap = await fsMod.getDocs(
              fsMod.collection(db, "memberDirectory")
            );
            const dirRows = [];
            dirSnap.forEach((docSnap) => {
              const d = docSnap.data();
              dirRows.push(Object.assign({ uid: docSnap.id, id: docSnap.id }, d));
            });
            dirRows.sort((a, b) =>
              String(a.name || "").localeCompare(String(b.name || ""))
            );
            cloudDirectory = dirRows;
            snapshotDelivered.directory = true;
          } catch {
            // Ignore fallback error
          }
          notify();
        }

        try {
          unsubDirectory = fsMod.onSnapshot(
            fsMod.collection(db, "memberDirectory"),
            (snapshot) => {
              const rows = [];
              snapshot.forEach((docSnap) => {
                const d = docSnap.data();
                rows.push(Object.assign({ uid: docSnap.id, id: docSnap.id }, d));
              });
              rows.sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
              );
              cloudDirectory = rows;
              snapshotDelivered.directory = true;
              notify();
            },
            () => {
              // Ignore if directory rules not deployed yet
            }
          );
        } catch {
          // Ignore directory listener error
        }

        window.setTimeout(() => {
          if (
            !snapshotDelivered.projects ||
            !snapshotDelivered.siteSettings ||
            !snapshotDelivered.inventory ||
            !snapshotDelivered.directory
          ) {
            syncPublicFirestoreFallback();
          }
        }, 2500);

        let lastHiddenAt = 0;
        window.addEventListener("online", () => {
          syncPublicFirestoreFallback();
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") {
            lastHiddenAt = Date.now();
          } else if (
            document.visibilityState === "visible" &&
            lastHiddenAt &&
            Date.now() - lastHiddenAt > 10000
          ) {
            syncPublicFirestoreFallback();
          }
        });
      } catch (err) {
        window.clearTimeout(startupWatchdog);
        cloudInitError = formatFirebaseError(
          err,
          "Failed to initialize Firebase Web SDK."
        );
        fbReady = true;
        readyResolve(false);
        notify();
      }
    })();
  }

  function slugifyTitle(title) {
    const base = String(title || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return base || "lab-build-" + Date.now();
  }

  function isCloudEnabled() {
    return cloudConfigured;
  }

  function isReady() {
    return fbReady;
  }

  function ready() {
    return readyPromise;
  }

  function getCloudError() {
    return cloudInitError;
  }

  function getUser() {
    if (cloudConfigured) {
      return cloudUser;
    }
    return state.members.find((m) => m.id === state.activeMemberId) || null;
  }

  function isDeveloperAdmin(userArg) {
    const user = userArg || getUser();
    if (!user) return false;
    const hasFlag = Boolean(user.developerAdmin);
    if (cloudConfigured) {
      const authCurrent =
        fbServices && fbServices.auth ? fbServices.auth.currentUser : null;
      const isActiveCloudUser = Boolean(!userArg || userArg === cloudUser);
      const email = String(
        isActiveCloudUser && authCurrent
          ? authCurrent.email || ""
          : user.email || ""
      )
        .trim()
        .toLowerCase();
      const isListedDev = Boolean(email && DEVELOPER_ADMIN_EMAILS.includes(email));
      return Boolean(isListedDev || hasFlag);
    }
    const email = String(user.email || "").trim().toLowerCase();
    const isListedDev = Boolean(email && DEVELOPER_ADMIN_EMAILS.includes(email));
    return isListedDev || hasFlag;
  }

  function getSiteSettings() {
    const src =
      cloudConfigured && cloudSiteSettings
        ? cloudSiteSettings
        : state.siteSettings || DEFAULT_SITE_SETTINGS;
    return Object.assign(JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)), src, {
      banner: Object.assign(
        {},
        DEFAULT_SITE_SETTINGS.banner,
        src && src.banner ? src.banner : {}
      ),
      hiddenBuiltinSlugs: Array.isArray(src && src.hiddenBuiltinSlugs)
        ? src.hiddenBuiltinSlugs.slice()
        : [],
      selectedSlugs: Array.isArray(src && src.selectedSlugs)
        ? Array.from(new Set(src.selectedSlugs.map((s) => String(s || "").trim()).filter(Boolean))).slice(0, 12)
        : [],
      projectOverrides:
        src && src.projectOverrides && typeof src.projectOverrides === "object"
          ? Object.assign({}, src.projectOverrides)
          : {},
      labBayStatuses:
        src && src.labBayStatuses && typeof src.labBayStatuses === "object"
          ? Object.assign({}, src.labBayStatuses)
          : {},
    });
  }

  function canManageSpotlight(userArg) {
    const user = userArg || getUser();
    if (!user) return false;
    if (isDeveloperAdmin(user)) return true;
    if (user.accountType !== "faculty") return false;
    if (cloudConfigured) {
      return Boolean(user.facultyApproved);
    }
    return true;
  }

  async function updateSiteSettings(patch) {
    const user = getUser();
    const p = patch || {};
    const patchKeys = Object.keys(p);
    const isSpotlightOnly =
      patchKeys.length > 0 &&
      patchKeys.every((k) => k === "featuredSlug" || k === "selectedSlugs");
    if (!isDeveloperAdmin(user) && !(isSpotlightOnly && canManageSpotlight(user))) {
      return {
        ok: false,
        error: isSpotlightOnly
          ? "Developer Admin or approved Faculty privileges with verified email are required."
          : "Developer Admin privileges with verified email are required.",
      };
    }
    const prev = getSiteSettings();
    const next = {
      banner: p.banner
        ? {
            enabled: Boolean(p.banner.enabled),
            tone: p.banner.tone === "warning" ? "warning" : "info",
            message: String(p.banner.message || "").trim().slice(0, 280),
            ctaLabel: String(p.banner.ctaLabel || p.banner.linkLabel || "").trim().slice(0, 80),
            href: sanitizeBannerHref(p.banner.href || p.banner.linkHref || ""),
          }
        : prev.banner,
      featuredSlug:
        p.featuredSlug !== undefined
          ? String(p.featuredSlug || "").trim().slice(0, 160)
          : prev.featuredSlug,
      selectedSlugs: Array.isArray(p.selectedSlugs)
        ? Array.from(
            new Set(
              p.selectedSlugs
                .map((s) => String(s || "").trim().slice(0, 160))
                .filter(Boolean)
            )
          ).slice(0, 12)
        : prev.selectedSlugs,
      hiddenBuiltinSlugs: Array.isArray(p.hiddenBuiltinSlugs)
        ? p.hiddenBuiltinSlugs.map((s) => String(s).trim()).filter(Boolean).slice(0, 100)
        : prev.hiddenBuiltinSlugs,
      projectOverrides:
        p.projectOverrides && typeof p.projectOverrides === "object"
          ? p.projectOverrides
          : prev.projectOverrides,
      labBayStatuses:
        p.labBayStatuses && typeof p.labBayStatuses === "object"
          ? p.labBayStatuses
          : prev.labBayStatuses,
      submissionsOpen:
        p.submissionsOpen !== undefined
          ? Boolean(p.submissionsOpen)
          : prev.submissionsOpen !== false,
      bookingsOpen:
        p.bookingsOpen !== undefined
          ? Boolean(p.bookingsOpen)
          : prev.bookingsOpen !== false,
      updatedBy: String(user.email || user.uid || user.id || "").slice(0, 160),
      updatedAt: new Date().toISOString(),
    };

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready." };
      }
      try {
        const settingsRef = fbServices.doc(fbServices.db, "siteSettings", "global");
        if (!isDeveloperAdmin(user) && cloudSiteSettings && fbServices.updateDoc) {
          await fbServices.updateDoc(settingsRef, {
            featuredSlug: next.featuredSlug,
            selectedSlugs: next.selectedSlugs,
            updatedBy: next.updatedBy,
            updatedAt: next.updatedAt,
          });
        } else {
          await fbServices.setDoc(settingsRef, next);
        }
        cloudSiteSettings = next;
        notify();
        return { ok: true, settings: next };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to save site settings to Firestore."),
        };
      }
    }

    commit((s) => Object.assign({}, s, { siteSettings: next }));
    return { ok: true, settings: next };
  }

  function getDemoAccounts() {
    return [];
  }

  function getSavedSlugs() {
    if (cloudConfigured) {
      if (cloudUser) return cloudSavedSlugs;
      return state.guestSavedSlugs || [];
    }
    const user = getUser();
    if (user) {
      return state.savedByMember[user.id] || [];
    }
    return state.guestSavedSlugs || [];
  }

  function getRegisteredMembers() {
    const normalizeEntry = (m) => {
      if (!m) return null;
      const uid = String(m.uid || m.id || "").trim();
      if (!uid) return null;
      return {
        uid,
        name: String(m.name || "Member").trim(),
        department: String(m.department || "ECE").trim(),
        batchYear: clampInt(m.batchYear, 2020, 2040, 2026),
        role: String(m.role || "Student Builder").trim(),
        accountType: m.accountType === "faculty" ? "faculty" : "student",
        githubUrl: String(m.githubUrl || "").trim(),
        avatarImage: isValidIdDataUrl(String(m.avatarImage || ""))
          ? String(m.avatarImage)
          : "",
      };
    };

    if (cloudConfigured) {
      const byUid = new Map();
      cloudDirectory.forEach((m) => {
        const norm = normalizeEntry(m);
        if (norm) byUid.set(norm.uid, norm);
      });
      if (cloudUser) {
        const selfNorm = normalizeEntry(cloudUser);
        if (selfNorm) byUid.set(selfNorm.uid, selfNorm);
      }
      return Array.from(byUid.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return (state.members || [])
      .map(normalizeEntry)
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function getTaggedProjectsForMember(uid) {
    const cleanUid = String(uid || "").trim();
    if (!cleanUid) return [];
    return getSubmittedBuilds().filter((proj) => {
      if (proj.authorUid === cleanUid) return false;
      const inTagList =
        Array.isArray(proj.taggedMemberUids) &&
        proj.taggedMemberUids.includes(cleanUid);
      const inTeam =
        Array.isArray(proj.team) &&
        proj.team.some((member) => member && member.uid === cleanUid);
      return inTagList || inTeam;
    });
  }

  function getSubmittedBuilds() {
    const localList = Array.isArray(state.submittedBuilds)
      ? state.submittedBuilds
      : [];
    if (!cloudConfigured || cloudProjects.length === 0) {
      return localList;
    }
    const cloudSlugs = new Set(cloudProjects.map((p) => p.slug));
    const localOnly = localList.filter((p) => !cloudSlugs.has(p.slug));
    return [...cloudProjects, ...localOnly];
  }

  function getSavedNotes() {
    if (cloudConfigured) {
      if (cloudUser) return cloudSavedNotes || {};
      return state.guestSavedNotes || {};
    }
    const user = getUser();
    if (user) {
      return (state.savedNotesByMember && state.savedNotesByMember[user.id]) || {};
    }
    return state.guestSavedNotes || {};
  }

  function getSavedNote(slug) {
    const map = getSavedNotes();
    return String(map[slug] || "");
  }

  function setSavedNote(slug, noteText) {
    const cleanSlug = String(slug || "").trim();
    if (!cleanSlug) return;
    const cleanNote = String(noteText || "").trim().slice(0, 300);

    if (cloudConfigured && cloudUser && fbServices) {
      const nextNotes = Object.assign({}, cloudSavedNotes || {});
      if (cleanNote) {
        nextNotes[cleanSlug] = cleanNote;
      } else {
        delete nextNotes[cleanSlug];
      }
      cloudSavedNotes = nextNotes;
      notify();

      const userRef = fbServices.doc(fbServices.db, "users", cloudUser.uid);
      fbServices
        .updateDoc(userRef, {
          savedNotes: nextNotes,
          updatedAt: new Date().toISOString(),
        })
        .catch(() => {
          // Keep optimistic note locally if Firestore write is rejected
        });
      return;
    }

    commit((prev) => {
      if (!cloudConfigured && prev.activeMemberId) {
        const allMap = Object.assign({}, prev.savedNotesByMember || {});
        const mine = Object.assign({}, allMap[prev.activeMemberId] || {});
        if (cleanNote) mine[cleanSlug] = cleanNote;
        else delete mine[cleanSlug];
        allMap[prev.activeMemberId] = mine;
        return Object.assign({}, prev, { savedNotesByMember: allMap });
      }
      const nextGuest = Object.assign({}, prev.guestSavedNotes || {});
      if (cleanNote) nextGuest[cleanSlug] = cleanNote;
      else delete nextGuest[cleanSlug];
      return Object.assign({}, prev, { guestSavedNotes: nextGuest });
    });
  }

  function getAllProjects(options) {
    const opts = options || {};
    const base = (window.IEDC && window.IEDC.HARDWARE_PROJECTS) || [];
    const delta = state.productStockDelta || {};
    const settings = getSiteSettings();
    const hiddenSet = new Set(settings.hiddenBuiltinSlugs || []);
    const overrides = settings.projectOverrides || {};
    const combined = [...getSubmittedBuilds(), ...base];

    return combined
      .filter((proj) => opts.includeHidden || !hiddenSet.has(proj.slug))
      .filter((proj) => {
        if (opts.includeUnapproved) return true;
        const st = proj.trackingStatus;
        return !st || st === "Approved" || st === "Published";
      })
      .map((proj) => {
        const ov = overrides[proj.slug];
        let nextProj = proj;
        if (ov && typeof ov === "object") {
          nextProj = Object.assign({}, proj, {
            status: ov.status || proj.status,
            projectType: ov.projectType || proj.projectType,
            featured:
              ov.featured !== undefined ? Boolean(ov.featured) : proj.featured,
          });
          if (ov.product && typeof ov.product === "object") {
            nextProj.product = Object.assign({}, proj.product || {}, ov.product);
          }
        }
        if (settings.featuredSlug) {
          nextProj = Object.assign({}, nextProj, {
            featured: nextProj.slug === settings.featuredSlug,
          });
        }
        if (nextProj.projectType !== "commercial" || !nextProj.product) {
          return nextProj;
        }
        const used = Number(delta[nextProj.slug] || 0);
        if (!used) return nextProj;
        const nextStock = Math.max(
          0,
          Number(nextProj.product.stockCount || 0) - used
        );
        return Object.assign({}, nextProj, {
          product: Object.assign({}, nextProj.product, {
            stockCount: nextStock,
            availability:
              nextStock === 0 && nextProj.product.availability === "In Stock"
                ? "Made to Order"
                : nextProj.product.availability,
          }),
        });
      });
  }

  function getProductOrders() {
    const localOrders = Array.isArray(state.productOrders)
      ? state.productOrders
      : [];
    if (cloudConfigured && cloudUser) {
      const map = new Map();
      cloudProductOrders.forEach((o) => {
        if (o && o.id) map.set(o.id, o);
      });
      localOrders.forEach((o) => {
        if (o && o.id && !map.has(o.id)) map.set(o.id, o);
      });
      return Array.from(map.values()).sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      );
    }
    return localOrders;
  }

  function placeProductOrder(input) {
    const slug = String((input && input.slug) || "").trim();
    const all = getAllProjects();
    const target = all.find((p) => p.slug === slug);
    if (!target || target.projectType !== "commercial" || !target.product) {
      return { ok: false, error: "Commercial product listing not found." };
    }
    const qty = Math.max(1, Math.min(20, Number(input.quantity) || 1));
    const buyerName = String(input.buyerName || "").trim();
    const buyerEmail = String(input.buyerEmail || "").trim();
    if (!buyerName || buyerName.length < 2) {
      return { ok: false, error: "Enter your full name to place an order." };
    }
    if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      return { ok: false, error: "Enter a valid email address for order confirmation." };
    }
    if (
      target.product.availability === "In Stock" &&
      target.product.stockCount > 0 &&
      qty > target.product.stockCount
    ) {
      return {
        ok: false,
        error: `Only ${target.product.stockCount} unit(s) currently in stock for ${target.product.sku}.`,
      };
    }

    const user = getUser();
    const unitPrice = Math.max(0, Number(target.product.priceInr) || 0);
    const totalInr = Math.max(0, unitPrice * qty);
    const orderId =
      "IEDC-ORD-" +
      String(100 + (state.productOrders ? state.productOrders.length : 0) + 1) +
      "-" +
      Date.now().toString(36).slice(-3).toUpperCase();
    const organization =
      String(input.organization || input.buyerDepartment || "").trim().slice(0, 160) ||
      "Campus / External";
    const order = {
      id: orderId,
      slug: target.slug,
      sku: String(target.product.sku || "").slice(0, 60),
      productTitle: String(target.product.productTitle || target.title || "").slice(0, 160),
      domain: target.domain,
      quantity: qty,
      unitPriceInr: unitPrice,
      totalInr,
      buyerName: buyerName.slice(0, 100),
      buyerEmail: buyerEmail.slice(0, 160),
      buyerDepartment: organization,
      organization,
      notes: String(input.notes || "").trim().slice(0, 500),
      buyerUid: (user && (user.uid || user.id)) || "guest-buyer",
      memberId: (user && (user.uid || user.id)) || "guest-buyer",
      status: "Pending",
      createdAt: new Date().toISOString(),
    };

    commit((prev) => {
      const nextDelta = Object.assign({}, prev.productStockDelta || {});
      nextDelta[slug] = Number(nextDelta[slug] || 0) + qty;
      return Object.assign({}, prev, {
        productOrders: [order, ...(prev.productOrders || [])],
        productStockDelta: nextDelta,
      });
    });

    const authUid =
      cloudConfigured &&
      fbServices &&
      fbServices.auth &&
      fbServices.auth.currentUser &&
      fbServices.auth.currentUser.uid;
    if (authUid && fbServices.setDoc && fbServices.doc && fbServices.db) {
      const fsOrder = {
        id: order.id,
        slug: order.slug,
        productTitle: order.productTitle,
        sku: order.sku,
        quantity: order.quantity,
        unitPriceInr: order.unitPriceInr,
        totalInr: order.totalInr,
        buyerName: order.buyerName,
        buyerEmail: order.buyerEmail,
        buyerUid: authUid,
        organization: order.organization,
        notes: order.notes,
        status: "Pending",
        createdAt: order.createdAt,
      };
      fbServices
        .setDoc(fbServices.doc(fbServices.db, "productOrders", order.id), fsOrder)
        .catch(() => {});
    }

    return { ok: true, order };
  }

  function cancelProductOrder(orderId) {
    const existing = (state.productOrders || []).find((o) => o.id === orderId);
    if (existing) {
      commit((prev) => {
        const nextDelta = Object.assign({}, prev.productStockDelta || {});
        nextDelta[existing.slug] = Math.max(
          0,
          Number(nextDelta[existing.slug] || 0) - Number(existing.quantity || 0)
        );
        return Object.assign({}, prev, {
          productOrders: (prev.productOrders || []).filter((o) => o.id !== orderId),
          productStockDelta: nextDelta,
        });
      });
    }
    if (
      cloudConfigured &&
      fbServices &&
      fbServices.auth &&
      fbServices.auth.currentUser &&
      fbServices.deleteDoc
    ) {
      fbServices
        .deleteDoc(fbServices.doc(fbServices.db, "productOrders", orderId))
        .catch(() => {});
    }
  }

  function getBookings() {
    if (cloudConfigured) {
      return cloudUser ? cloudBookings : [];
    }
    const user = getUser();
    if (!user) return [];
    return state.bookings.filter((b) => b.memberId === user.id);
  }

  async function signIn(email, password, options) {
    const normalized = String(email || "").trim().toLowerCase();
    const opts = options || {};
    const expectedRole =
      opts.expectedRole === "faculty"
        ? "faculty"
        : opts.expectedRole === "developer"
          ? "developer"
          : "student";

    if (expectedRole === "developer" && !DEVELOPER_ADMIN_EMAILS.includes(normalized)) {
      return {
        ok: false,
        error: "Developer sign-in is restricted to the authorized Developer Admin account.",
      };
    }

    if (expectedRole === "faculty") {
      const domainCheck = validateOfficialFacultyEmail(normalized);
      if (!domainCheck.ok) {
        return { ok: false, error: domainCheck.error };
      }
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return {
          ok: false,
          error: cloudInitError || "Firebase SDK is not ready yet.",
        };
      }
      try {
        const cred = await fbServices.signInWithEmailAndPassword(
          fbServices.auth,
          normalized,
          String(password || "")
        );
        const devOverrides =
          normalized === DEVELOPER_ADMIN_EMAIL
            ? {
                name: "Subradeep Roy Chowdhury",
                role: "Developer Admin & Security Lead",
                designation: "Lead Developer Admin",
                accountType: "faculty",
              }
            : undefined;
        const profile = await ensureMemberProfileDoc(
          fbServices,
          cred.user,
          devOverrides
        );
        if (
          expectedRole === "faculty" &&
          profile.accountType !== "faculty" &&
          !DEVELOPER_ADMIN_EMAILS.includes(normalized)
        ) {
          await fbServices.signOut(fbServices.auth);
          clearCloudListeners();
          cloudUser = null;
          cloudSavedSlugs = [];
          cloudBookings = [];
          notify();
          return {
            ok: false,
            error:
              "This email is registered as a Student Builder account. Switch to the Student tab to sign in.",
          };
        }
        cloudUser = profile;
        cloudSavedSlugs = Array.isArray(profile.savedSlugs)
          ? profile.savedSlugs
          : [];
        attachFirestoreSubscriptions(fbServices, cred.user);
        notify();
        return { ok: true, member: profile };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to sign in with Firebase."),
        };
      }
    }

    let match = state.members.find(
      (m) => m.email.toLowerCase() === normalized
    );
    if (!match) {
      return {
        ok: false,
        error:
          "No lab member account matches that email address. Create a new account first.",
      };
    }
    if (
      expectedRole === "faculty" &&
      match.accountType !== "faculty" &&
      !DEVELOPER_ADMIN_EMAILS.includes(normalized)
    ) {
      return {
        ok: false,
        error:
          "This email is registered as a Student Builder account. Switch to the Student tab to sign in.",
      };
    }
    if (match.password !== password) {
      return {
        ok: false,
        error:
          "Incorrect password for this lab account. Check your entry or request a password reset.",
      };
    }
    commit((prev) => Object.assign({}, prev, { activeMemberId: match.id }));
    return { ok: true, member: match };
  }

  async function signInWithGoogle(options) {
    const opts = options || {};
    const expectedRole = opts.expectedRole === "faculty" ? "faculty" : "student";

    if (!cloudConfigured) {
      return {
        ok: false,
        error:
          "Google Sign-In requires Firebase config in js/firebase-config.js.",
      };
    }
    await readyPromise;
    if (!fbServices) {
      return {
        ok: false,
        error: cloudInitError || "Firebase SDK failed to load.",
      };
    }
    try {
      const provider = new fbServices.GoogleAuthProvider();
      let cred;
      try {
        cred = await fbServices.signInWithPopup(fbServices.auth, provider);
      } catch (popupErr) {
        const pCode = (popupErr && popupErr.code) || "";
        if (
          (pCode === "auth/popup-blocked" ||
            pCode === "auth/operation-not-supported-in-this-environment") &&
          typeof fbServices.signInWithRedirect === "function"
        ) {
          await fbServices.signInWithRedirect(fbServices.auth, provider);
          return { ok: true, redirecting: true };
        }
        throw popupErr;
      }
      const email = String((cred.user && cred.user.email) || "")
        .trim()
        .toLowerCase();

      if (expectedRole === "faculty") {
        const domainCheck = validateOfficialFacultyEmail(email);
        if (!domainCheck.ok) {
          await fbServices.signOut(fbServices.auth);
          return { ok: false, error: domainCheck.error };
        }
      }

      const profile = await ensureMemberProfileDoc(fbServices, cred.user, {
        accountType: expectedRole,
      });

      if (expectedRole === "faculty" && profile.accountType !== "faculty") {
        await fbServices.signOut(fbServices.auth);
        return {
          ok: false,
          error:
            "This Google account is registered as a Student profile. Switch to the Student tab to sign in.",
        };
      }

      cloudUser = profile;
      cloudSavedSlugs = Array.isArray(profile.savedSlugs)
        ? profile.savedSlugs
        : [];
      attachFirestoreSubscriptions(fbServices, cred.user);
      notify();
      return { ok: true, member: profile };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(err, "Google Sign-In failed."),
      };
    }
  }

  async function sendPasswordReset(email) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized) {
      return { ok: false, error: "Enter your college email address first." };
    }
    if (!cloudConfigured) {
      return {
        ok: false,
        error: "Password reset emails are available once Firebase is configured.",
      };
    }
    await readyPromise;
    if (!fbServices) {
      return { ok: false, error: "Firebase SDK not ready." };
    }
    try {
      await fbServices.sendPasswordResetEmail(fbServices.auth, normalized);
      return {
        ok: true,
        message: `Password reset email sent to ${normalized}.`,
      };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(err, "Unable to send reset email."),
      };
    }
  }

  function signInDemo() {
    return {
      ok: false,
      error: "Demo passes are disabled. Please sign in with a registered account.",
    };
  }

  function createLocalMemberRecord(input, emailVerifiedFlag) {
    const normalized = String(input.email || "").trim().toLowerCase();
    const accountType = input.accountType === "faculty" ? "faculty" : "student";
    const cleanIdNumber = String(input.collegeIdNumber || "")
      .trim()
      .toUpperCase()
      .slice(0, 40);
    const cleanIdImage = String(input.idCardImage || "").trim();
    const hasIdEvidence =
      cleanIdNumber.length >= 2 && isValidIdDataUrl(cleanIdImage);

    if (accountType === "faculty") {
      return {
        id: "member-" + Date.now().toString(36),
        accountType: "faculty",
        name: String(input.name || "").trim(),
        email: normalized,
        password: String(input.password || ""),
        department: String(input.department || "").trim() || "ECE",
        batchYear: 2024,
        role: String(input.designation || "").trim() || "Faculty Advisor",
        designation:
          String(input.designation || "").trim() || "Faculty Advisor",
        facultyIdNumber: String(input.facultyIdNumber || "")
          .trim()
          .toUpperCase()
          .slice(0, 40),
        facultyApproved: false,
        emailVerified: Boolean(emailVerifiedFlag),
        focus:
          String(input.focus || "").trim() ||
          "Advising student hardware prototypes, safety reviews, and lab equipment clearance.",
        clearanceLevel: "Orientation Pending",
        idVerificationStatus: "Not Submitted",
        joinedAt: new Date().toISOString().slice(0, 10),
      };
    }

    return {
      id: "member-" + Date.now().toString(36),
      accountType: "student",
      name: String(input.name || "").trim(),
      email: normalized,
      password: String(input.password || ""),
      department: String(input.department || "").trim() || "ECE",
      batchYear: Number(input.batchYear) || 2027,
      role: "Student Builder",
      emailVerified: Boolean(emailVerifiedFlag),
      focus:
        String(input.focus || "").trim() ||
        "Prototyping embedded systems and custom PCBs in the campus IEDC hardware lab.",
      clearanceLevel: "Orientation Pending",
      collegeIdNumber: cleanIdNumber,
      idCardImage: hasIdEvidence ? cleanIdImage : "",
      idVerificationStatus: hasIdEvidence ? "Pending Review" : "Not Submitted",
      idSubmittedAt: hasIdEvidence ? new Date().toISOString() : "",
      joinedAt: new Date().toISOString().slice(0, 10),
    };
  }

  function getPendingEmailLinkState() {
    try {
      const raw = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  function savePendingEmailLinkState(payload) {
    try {
      window.localStorage.setItem(
        EMAIL_LINK_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage errors
    }
  }

  function clearPendingEmailLinkState() {
    try {
      window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function buildEmailLinkContinueUrl(role) {
    try {
      const u = new URL(window.location.href);
      u.search = role === "faculty" ? "?role=faculty" : "";
      u.hash = "";
      return u.toString();
    } catch {
      return "http://localhost:3000/login.html";
    }
  }

  async function isEmailSignInLink(url) {
    const targetUrl = String(url || window.location.href || "");
    if (!cloudConfigured) {
      return targetUrl.includes("demoEmailLink=1");
    }
    await readyPromise;
    if (!fbServices || typeof fbServices.isSignInWithEmailLink !== "function") {
      return false;
    }
    return Boolean(fbServices.isSignInWithEmailLink(fbServices.auth, targetUrl));
  }

  async function sendEmailSignInLink(options) {
    const opts = options || {};
    const normalized = String(opts.email || "").trim().toLowerCase();
    const role = opts.role === "faculty" ? "faculty" : "student";
    const mode = opts.mode === "signup" ? "signup" : "signin";
    const profileInput = opts.profileInput || {};

    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return {
        ok: false,
        error:
          role === "faculty"
            ? "Enter a valid official faculty email address."
            : "Enter a valid college email address.",
      };
    }

    if (role === "faculty") {
      const domainCheck = validateOfficialFacultyEmail(normalized);
      if (!domainCheck.ok) {
        return { ok: false, error: domainCheck.error };
      }
    }

    const continueUrl = buildEmailLinkContinueUrl(role);

    if (!cloudConfigured) {
      if (mode === "signin") {
        const match = state.members.find(
          (m) => m.email.toLowerCase() === normalized
        );
        if (!match) {
          return {
            ok: false,
            error:
              "No lab member account matches that email in local preview. Create an account or select a demo pass.",
          };
        }
        if (role === "faculty" && match.accountType !== "faculty") {
          return {
            ok: false,
            error:
              "This email is registered as a Student Builder account. Switch to the Student tab.",
          };
        }
      } else {
        const existing = state.members.find(
          (m) => m.email.toLowerCase() === normalized
        );
        if (existing) {
          return {
            ok: false,
            error:
              "An account with this email is already registered. Switch to Sign In.",
          };
        }
      }

      savePendingEmailLinkState({
        email: normalized,
        role,
        mode,
        profileInput,
        sentAt: Date.now(),
      });

      const sep = continueUrl.includes("?") ? "&" : "?";
      return {
        ok: true,
        isLocalPreview: true,
        previewLink: `${continueUrl}${sep}demoEmailLink=1`,
        cooldownMs: 30000,
      };
    }

    await readyPromise;
    if (!fbServices || typeof fbServices.sendSignInLinkToEmail !== "function") {
      return {
        ok: false,
        error: cloudInitError || "Firebase Auth SDK is not ready yet.",
      };
    }

    try {
      await fbServices.sendSignInLinkToEmail(fbServices.auth, normalized, {
        url: continueUrl,
        handleCodeInApp: true,
      });

      savePendingEmailLinkState({
        email: normalized,
        role,
        mode,
        profileInput,
        sentAt: Date.now(),
      });

      return {
        ok: true,
        isLocalPreview: false,
        cooldownMs: 30000,
      };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(
          err,
          "Unable to send Firebase sign-in email link."
        ),
      };
    }
  }

  async function completeEmailSignInLink(options) {
    const opts = options || {};
    const pending = getPendingEmailLinkState();
    const normalized = String(opts.email || (pending && pending.email) || "")
      .trim()
      .toLowerCase();
    const targetUrl = String(opts.url || window.location.href || "");
    const role =
      opts.role === "faculty" || (pending && pending.role === "faculty")
        ? "faculty"
        : "student";
    const mode =
      pending && pending.mode === "signup"
        ? "signup"
        : opts.mode === "signup"
          ? "signup"
          : "signin";

    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return {
        ok: false,
        needsEmail: true,
        error: "Enter the email address where you received the verification link.",
      };
    }

    if (role === "faculty") {
      const domainCheck = validateOfficialFacultyEmail(normalized);
      if (!domainCheck.ok) {
        return { ok: false, error: domainCheck.error };
      }
    }

    if (!cloudConfigured) {
      if (
        !pending ||
        pending.email !== normalized ||
        !targetUrl.includes("demoEmailLink=1")
      ) {
        return {
          ok: false,
          error: "Invalid or expired local verification link.",
        };
      }

      clearPendingEmailLinkState();

      if (mode === "signin") {
        const match = state.members.find(
          (m) => m.email.toLowerCase() === normalized
        );
        if (!match) {
          return { ok: false, error: "Lab account not found." };
        }
        commit((prev) => ({
          ...prev,
          activeMemberId: match.id,
          members: prev.members.map((m) =>
            m.id === match.id ? Object.assign({}, m, { emailVerified: true }) : m
          ),
        }));
        return {
          ok: true,
          member: Object.assign({}, match, { emailVerified: true }),
        };
      }

      const newMember = createLocalMemberRecord(
        Object.assign({}, pending.profileInput || {}, {
          email: normalized,
          accountType: role,
        }),
        true
      );
      commit((prev) => {
        const nextSaved = Object.assign({}, prev.savedByMember);
        nextSaved[newMember.id] = (prev.guestSavedSlugs || []).slice();
        return Object.assign({}, prev, {
          members: [...prev.members, newMember],
          activeMemberId: newMember.id,
          savedByMember: nextSaved,
          guestSavedSlugs: [],
        });
      });
      return { ok: true, member: newMember };
    }

    await readyPromise;
    if (
      !fbServices ||
      typeof fbServices.isSignInWithEmailLink !== "function" ||
      typeof fbServices.signInWithEmailLink !== "function"
    ) {
      return {
        ok: false,
        error: cloudInitError || "Firebase Auth SDK is not ready yet.",
      };
    }

    if (!fbServices.isSignInWithEmailLink(fbServices.auth, targetUrl)) {
      return {
        ok: false,
        error: "This verification link is invalid or already expired.",
      };
    }

    try {
      const cred = await fbServices.signInWithEmailLink(
        fbServices.auth,
        normalized,
        targetUrl
      );

      const hasMatchingSignup =
        pending &&
        pending.mode === "signup" &&
        pending.email === normalized &&
        pending.profileInput;

      const profileInput = hasMatchingSignup ? pending.profileInput : {};
      const displayName = String(profileInput.name || "").trim().slice(0, 100);
      if (hasMatchingSignup && displayName && cred.user) {
        try {
          await fbServices.updateAuthProfile(cred.user, { displayName });
        } catch {
          // Non-fatal
        }
      }

      const overrides = hasMatchingSignup
        ? Object.assign({}, profileInput, {
            accountType: role,
            email: normalized,
            name: displayName,
          })
        : { accountType: role };

      const profile = await ensureMemberProfileDoc(
        fbServices,
        cred.user,
        overrides
      );

      if (role === "faculty" && profile.accountType !== "faculty") {
        await fbServices.signOut(fbServices.auth);
        clearCloudListeners();
        cloudUser = null;
        cloudSavedSlugs = [];
        cloudBookings = [];
        notify();
        return {
          ok: false,
          error:
            "This email is registered as a Student Builder account. Switch to the Student tab to sign in.",
        };
      }

      clearPendingEmailLinkState();
      cloudUser = profile;
      cloudSavedSlugs = Array.isArray(profile.savedSlugs)
        ? profile.savedSlugs
        : [];
      attachFirestoreSubscriptions(fbServices, cred.user);
      notify();
      return { ok: true, member: profile };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(
          err,
          "Unable to complete Firebase Email Link verification."
        ),
      };
    }
  }

  async function signUp(input) {
    const normalized = String(input.email || "").trim().toLowerCase();
    const accountType = input.accountType === "faculty" ? "faculty" : "student";

    if (accountType === "faculty") {
      const domainCheck = validateOfficialFacultyEmail(normalized);
      if (!domainCheck.ok) {
        return { ok: false, error: domainCheck.error };
      }
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return {
          ok: false,
          error: cloudInitError || "Firebase SDK is not ready yet.",
        };
      }
      try {
        const cred = await fbServices.createUserWithEmailAndPassword(
          fbServices.auth,
          normalized,
          String(input.password || "")
        );
        const displayName = String(input.name || "").trim().slice(0, 100);
        if (displayName) {
          await fbServices.updateAuthProfile(cred.user, { displayName });
        }
        if (
          accountType === "faculty" &&
          typeof fbServices.sendEmailVerification === "function"
        ) {
          try {
            await fbServices.sendEmailVerification(cred.user);
          } catch {
            // Non-fatal if email delivery rate-limited; user can resend in profile
          }
        }
        const profile = await ensureMemberProfileDoc(fbServices, cred.user, {
          accountType,
          name: displayName,
          email: normalized,
          department: input.department,
          batchYear: input.batchYear,
          focus: input.focus,
          designation: input.designation,
          facultyIdNumber: input.facultyIdNumber,
          collegeIdNumber: input.collegeIdNumber,
          idCardImage: input.idCardImage,
        });
        cloudUser = profile;
        cloudSavedSlugs = Array.isArray(profile.savedSlugs)
          ? profile.savedSlugs
          : [];
        attachFirestoreSubscriptions(fbServices, cred.user);
        notify();
        return { ok: true, member: profile };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to create lab account."),
        };
      }
    }

    const existing = state.members.find(
      (m) => m.email.toLowerCase() === normalized
    );
    if (existing) {
      return {
        ok: false,
        error:
          "An account with this college email is already registered. Try signing in instead.",
      };
    }

    const newMember = createLocalMemberRecord(input, false);

    commit((prev) => {
      const nextSaved = Object.assign({}, prev.savedByMember);
      nextSaved[newMember.id] = (prev.guestSavedSlugs || []).slice();
      return Object.assign({}, prev, {
        members: [...prev.members, newMember],
        activeMemberId: newMember.id,
        savedByMember: nextSaved,
        guestSavedSlugs: [],
      });
    });

    return { ok: true, member: newMember };
  }

  async function signOut() {
    if (cloudConfigured && fbServices) {
      clearCloudListeners();
      cloudUser = null;
      cloudSavedSlugs = [];
      cloudBookings = [];
      try {
        await fbServices.signOut(fbServices.auth);
      } catch {
        // Ignore signOut errors
      }
      notify();
      return;
    }
    commit((prev) => Object.assign({}, prev, { activeMemberId: null }));
  }

  async function updateProfile(patch) {
    if (cloudConfigured) {
      if (!fbServices || !cloudUser) {
        return { ok: false, error: "Sign in first to update your profile." };
      }
      const nextFields = {
        name:
          String(patch.name || cloudUser.name || "Student Builder")
            .trim()
            .slice(0, 100) || "Student Builder",
        role:
          String(patch.role || cloudUser.role || "Student Builder")
            .trim()
            .slice(0, 80) || "Student Builder",
        department:
          String(patch.department || cloudUser.department || "ECE")
            .trim()
            .slice(0, 120) || "ECE",
        batchYear: clampInt(
          patch.batchYear,
          2020,
          2040,
          cloudUser.batchYear || 2026
        ),
        focus: String(patch.focus ?? cloudUser.focus ?? "")
          .trim()
          .slice(0, 400),
        githubUrl: sanitizeHttpUrl(
          patch.githubUrl !== undefined ? patch.githubUrl : cloudUser.githubUrl || "",
          200
        ),
        avatarImage:
          patch.avatarImage !== undefined
            ? isValidIdDataUrl(String(patch.avatarImage || ""))
              ? String(patch.avatarImage)
              : ""
            : String(cloudUser.avatarImage || ""),
        updatedAt: new Date().toISOString(),
      };

      cloudUser = Object.assign({}, cloudUser, nextFields);
      notify();

      try {
        const userRef = fbServices.doc(fbServices.db, "users", cloudUser.uid);
        await fbServices.updateDoc(userRef, nextFields);
        syncMemberDirectoryDoc(fbServices, cloudUser.uid, cloudUser);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Failed to update Firestore profile."),
        };
      }
    }

    commit((prev) => {
      if (!prev.activeMemberId) return prev;
      return Object.assign({}, prev, {
        members: prev.members.map((m) =>
          m.id === prev.activeMemberId ? Object.assign({}, m, patch) : m
        ),
      });
    });
    return { ok: true };
  }

  async function submitIdVerification(input) {
    const cleanIdNumber = String((input && input.collegeIdNumber) || "")
      .trim()
      .toUpperCase()
      .slice(0, 40);
    const cleanIdImage = String((input && input.idCardImage) || "").trim();

    if (cleanIdNumber.length < 2) {
      return {
        ok: false,
        error: "Enter your College ID / Roll Number (at least 2 characters).",
      };
    }
    if (!isValidIdDataUrl(cleanIdImage)) {
      return {
        ok: false,
        error: "Upload a valid JPG, PNG, or WebP photo of your college ID card.",
      };
    }

    const nowIso = new Date().toISOString();
    const idFields = {
      collegeIdNumber: cleanIdNumber,
      idCardImage: cleanIdImage,
      idVerificationStatus: "Pending Review",
      idSubmittedAt: nowIso,
      updatedAt: nowIso,
    };

    if (cloudConfigured) {
      if (!fbServices || !cloudUser) {
        return {
          ok: false,
          error: "Sign in first to submit your college ID card.",
        };
      }
      if (cloudUser.idVerificationStatus === "Verified") {
        return {
          ok: false,
          error: "Your college ID is already verified.",
        };
      }
      const prevSnapshot = Object.assign({}, cloudUser);
      cloudUser = Object.assign({}, cloudUser, idFields);
      notify();

      try {
        const userRef = fbServices.doc(fbServices.db, "users", cloudUser.uid);
        await fbServices.updateDoc(userRef, idFields);
        return { ok: true };
      } catch (err) {
        cloudUser = prevSnapshot;
        notify();
        return {
          ok: false,
          error: formatFirebaseError(
            err,
            "Failed to upload college ID verification."
          ),
        };
      }
    }

    commit((prev) => {
      if (!prev.activeMemberId) return prev;
      return Object.assign({}, prev, {
        members: prev.members.map((m) =>
          m.id === prev.activeMemberId ? Object.assign({}, m, idFields) : m
        ),
      });
    });
    return { ok: true };
  }

  function isSaved(slug) {
    return getSavedSlugs().includes(slug);
  }

  function toggleSavedBuild(slug) {
    const currentlySaved = isSaved(slug);

    if (cloudConfigured && cloudUser && fbServices) {
      const nextList = currentlySaved
        ? cloudSavedSlugs.filter((s) => s !== slug)
        : [...cloudSavedSlugs, slug].slice(0, 100);
      cloudSavedSlugs = nextList;
      notify();

      const userRef = fbServices.doc(fbServices.db, "users", cloudUser.uid);
      fbServices
        .updateDoc(userRef, {
          savedSlugs: currentlySaved
            ? fbServices.arrayRemove(slug)
            : fbServices.arrayUnion(slug),
          updatedAt: new Date().toISOString(),
        })
        .catch(() => {
          // Revert if write rejected
          cloudSavedSlugs = currentlySaved
            ? [...nextList, slug]
            : nextList.filter((s) => s !== slug);
          notify();
        });
      return !currentlySaved;
    }

    commit((prev) => {
      if (!cloudConfigured && prev.activeMemberId) {
        const currentList = prev.savedByMember[prev.activeMemberId] || [];
        const nextList = currentList.includes(slug)
          ? currentList.filter((s) => s !== slug)
          : [...currentList, slug];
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
    const extraGalleryInput = Array.isArray(input.galleryImages)
      ? input.galleryImages
      : [];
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
    const builder = getUser() || {};
    const currentCount = getSubmittedBuilds().length;
    const seqNum = String(currentCount + 1).padStart(3, "0");
    const trackingId = `IEDC-${Number(input.year) || 2026}-PRJ-${seqNum}`;

    const leadUid =
      builder && (builder.uid || builder.id) ? String(builder.uid || builder.id).trim() : "";
    const leadEntry = {
      name: ((input.teamLeader && String(input.teamLeader).trim()) || builder.name || "Student Builder").slice(0, 100),
      role: (builder.role || "Lead Builder").slice(0, 100),
      department:
        ((input.department && String(input.department).trim()) ||
        builder.department ||
        "ECE").slice(0, 120),
      batchYear: clampInt(builder.batchYear, 2020, 2040, 2026),
      githubUrl: /^https?:\/\/[^\s\\]+$/i.test(String((input.githubUrl && input.githubUrl.trim()) || builder.githubUrl || ""))
        ? String((input.githubUrl && input.githubUrl.trim()) || builder.githubUrl).trim().slice(0, 200)
        : "",
    };
    if (leadUid) {
      leadEntry.uid = leadUid.slice(0, 128);
    }

    const rawTagged = Array.isArray(input.taggedMembers)
      ? input.taggedMembers
      : [];
    const seenMemberKeys = new Set(
      [leadUid, leadEntry.name.toLowerCase()].filter(Boolean)
    );
    const taggedEntries = [];
    const taggedUids = [];
    for (const tm of rawTagged) {
      if (!tm || taggedEntries.length >= 9) continue;
      const tmUid = String(tm.uid || "").trim().slice(0, 128);
      const tmName = String(tm.name || "").trim().slice(0, 100);
      if (!tmName) continue;
      if (tmUid && seenMemberKeys.has(tmUid)) continue;
      if (!tmUid && seenMemberKeys.has(tmName.toLowerCase())) continue;
      if (tmUid) {
        seenMemberKeys.add(tmUid);
        if (!taggedUids.includes(tmUid)) taggedUids.push(tmUid);
      }
      seenMemberKeys.add(tmName.toLowerCase());
      const entry = {
        name: tmName,
        role: String(tm.projectRole || tm.role || "Teammate").trim().slice(0, 100) || "Teammate",
        department: String(tm.department || "ECE").trim().slice(0, 120) || "ECE",
        batchYear: clampInt(tm.batchYear, 2020, 2040, 2026),
        githubUrl: /^https?:\/\//i.test(String(tm.githubUrl || "").trim())
          ? String(tm.githubUrl).trim().slice(0, 200)
          : "",
      };
      if (tmUid) entry.uid = tmUid;
      taggedEntries.push(entry);
    }

    const customTeam =
      Array.isArray(input.teamMembers) && input.teamMembers.length > 0
        ? input.teamMembers.slice(0, 10)
        : [leadEntry, ...taggedEntries].slice(0, 10);

    const customLinks = {};
    [
      ["github", input.githubUrl],
      ["schematic", input.schematicUrl],
      ["cad", input.cadUrl],
      ["demoVideo", input.demoVideoUrl],
    ].forEach(([key, rawVal]) => {
      const cleaned = String(rawVal || "").trim().slice(0, 300);
      if (/^https?:\/\/[^\s\\]+$/i.test(cleaned)) {
        customLinks[key] = cleaned;
      }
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
    const hasExplicitPrice =
      input.priceInr !== undefined &&
      input.priceInr !== null &&
      String(input.priceInr).trim() !== "";
    const priceInr = hasExplicitPrice
      ? Math.round(Math.max(0, Number(input.priceInr) || 0))
      : 0;
    const hasExplicitStock =
      input.stockCount !== undefined &&
      input.stockCount !== null &&
      String(input.stockCount).trim() !== "";
    const stockCount = hasExplicitStock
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
        "Bench bring-up validated initial power rails and peripheral communications; next revision tightens enclosure tolerances."
      ).slice(0, 2000),
      keySpecs: [
        {
          label:
            (input.keySpecLabel && input.keySpecLabel.trim()) ||
            "Primary Metric",
          value:
            (input.keySpecValue && input.keySpecValue.trim()) ||
            "Bench Verified",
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
          notes: (input.softwareStack
            ? `Firmware & Software: ${String(input.softwareStack).trim()}`
            : "Core compute / controller board logged in student submission").slice(0, 240),
        },
        ...extraBom,
      ],
      team: customTeam,
      taggedMemberUids: taggedUids,
      mentor:
        ((input.mentor && String(input.mentor).trim()) ||
        "IEDC Bench Review Queue").slice(0, 120),
      links: customLinks,
      authorUid: (builder && (builder.uid || builder.id)) || "guest-session",
      authorName: String((builder && builder.name) || (input.teamLeader || "Student Builder")).trim().slice(0, 100),
      authorEmail: String((builder && builder.email) || "").trim().slice(0, 160),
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
        leadTime:
          (String(input.leadTime || "").trim() ||
          (availability === "In Stock" ? "Ships in 2–3 days" : "Built to order · 5–7 days")).slice(0, 80),
        warranty:
          (String(input.warranty || "").trim() || "6-month IEDC lab support").slice(0, 160),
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
          const authUid =
            fbServices &&
            fbServices.auth &&
            fbServices.auth.currentUser &&
            fbServices.auth.currentUser.uid;
          if (!authUid || !fbServices.setDoc || !fbServices.doc || !fbServices.db) {
            project.cloudError = "Sign in to save your project to the Firebase database.";
            return { ok: false, error: project.cloudError };
          }
          const firestoreProject = sanitizeProjectForFirestore(project, authUid);
          await fbServices.setDoc(
            fbServices.doc(fbServices.db, "projects", project.slug),
            firestoreProject
          );
          project.cloudSynced = true;
          project.authorUid = authUid;
          cloudProjects = [
            Object.assign({}, firestoreProject),
            ...cloudProjects.filter((p) => p.slug !== project.slug),
          ];
          commit((prev) =>
            Object.assign({}, prev, {
              submittedBuilds: [
                Object.assign({}, project, { authorUid: authUid, cloudSynced: true }),
                ...prev.submittedBuilds.filter((b) => b.slug !== project.slug),
              ],
            })
          );
          return { ok: true };
        } catch (err) {
          console.error("[IEDCAuth] Failed to save project to Firestore:", err, {
            slug: project.slug,
            authUid,
            authorUid: project.authorUid,
          });
          project.cloudError = formatFirebaseError(
            err,
            "Unable to save project to Firebase database."
          );
          return { ok: false, error: project.cloudError };
        }
      })();
    } else {
      commit((prev) =>
        Object.assign({}, prev, {
          submittedBuilds: [project, ...prev.submittedBuilds],
        })
      );
      project.cloudSynced = true;
      project.cloudPromise = Promise.resolve({ ok: true });
    }

    return project;
  }

  async function resubmitBuild(slug) {
    const cleanSlug = String(slug || "").trim();
    if (!cleanSlug) return { ok: false, error: "Invalid project slug." };
    const existing = getSubmittedBuilds().find((b) => b && b.slug === cleanSlug);
    if (!existing) {
      return { ok: false, error: "Submitted project not found." };
    }
    const actor = getUser();
    if (!actor) {
      return { ok: false, error: "Sign in first to re-submit this project." };
    }

    const nextBuild = Object.assign({}, existing, {
      trackingStatus: "Pending Review",
      updatedAt: new Date().toISOString(),
    });
    if (nextBuild.projectType === "commercial" && nextBuild.product) {
      nextBuild.product = Object.assign({}, nextBuild.product, {
        validationStatus: "Pending Review",
      });
    } else if (nextBuild.academicReview) {
      nextBuild.academicReview = Object.assign({}, nextBuild.academicReview, {
        stage: "Pending Review",
      });
    }

    if (cloudConfigured) {
      await readyPromise;
      const authUid =
        fbServices &&
        fbServices.auth &&
        fbServices.auth.currentUser &&
        fbServices.auth.currentUser.uid;
      if (!authUid || !fbServices.setDoc || !fbServices.doc || !fbServices.db) {
        return {
          ok: false,
          error: cloudInitError || "Sign in to sync this project to Firebase.",
        };
      }
      if (
        existing.authorUid &&
        existing.authorUid !== "guest-session" &&
        existing.authorUid !== authUid &&
        !isDeveloperAdmin(actor)
      ) {
        return { ok: false, error: "You can only re-submit your own project." };
      }
      try {
        const fsPayload = sanitizeProjectForFirestore(nextBuild, authUid);
        await fbServices.setDoc(
          fbServices.doc(fbServices.db, "projects", cleanSlug),
          fsPayload
        );
        nextBuild.authorUid = fsPayload.authorUid;
        nextBuild.cloudSynced = true;
        cloudProjects = [
          Object.assign({}, fsPayload),
          ...cloudProjects.filter((p) => p.slug !== cleanSlug),
        ];
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to re-submit project to Firebase."),
        };
      }
    } else {
      nextBuild.cloudSynced = true;
    }

    commit((prev) => ({
      ...prev,
      submittedBuilds: [
        nextBuild,
        ...(prev.submittedBuilds || []).filter((b) => b.slug !== cleanSlug),
      ],
    }));
    return { ok: true, project: nextBuild };
  }

  async function deleteSubmittedBuild(slug) {
    const authUid =
      cloudConfigured &&
      fbServices &&
      fbServices.auth &&
      fbServices.auth.currentUser &&
      fbServices.auth.currentUser.uid;
    if (cloudConfigured && authUid && fbServices.deleteDoc && fbServices.doc && fbServices.db) {
      try {
        await fbServices.deleteDoc(fbServices.doc(fbServices.db, "projects", slug));
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to delete project from Firestore."),
        };
      }
      cloudProjects = cloudProjects.filter((b) => b.slug !== slug);
    }
    commit((prev) =>
      Object.assign({}, prev, {
        submittedBuilds: prev.submittedBuilds.filter((b) => b.slug !== slug),
      })
    );
    return { ok: true };
  }

  async function addBenchBooking(input) {
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices || !cloudUser) {
        return {
          ok: false,
          requiresAuth: true,
          error:
            "Sign in with your lab account to reserve bench equipment in Cloud Firestore.",
        };
      }

      const rawDate = String(input.date || "").trim();
      const safeDate =
        rawDate.length === 10
          ? rawDate
          : new Date().toISOString().slice(0, 10);

      const bookingPayload = {
        memberId: cloudUser.uid,
        memberName:
          String(cloudUser.name || "Student Builder").trim().slice(0, 100) ||
          "Student Builder",
        memberEmail:
          String(cloudUser.email || "member@college.edu")
            .trim()
            .slice(0, 160) || "member@college.edu",
        equipmentGroup:
          String(input.equipmentGroup || "").trim().slice(0, 80) ||
          "Bench Equipment",
        toolName:
          String(input.toolName || "").trim().slice(0, 100) || "Lab Bench",
        date: safeDate,
        slot: String(input.slot || "").trim().slice(0, 40) || "14:00 – 16:00",
        projectNote: String(input.projectNote || "").trim().slice(0, 500),
        status: input.status === "Waitlisted" ? "Waitlisted" : "Confirmed",
        createdAt: new Date().toISOString(),
      };

      try {
        const docRef = await fbServices.addDoc(
          fbServices.collection(fbServices.db, "bookings"),
          bookingPayload
        );
        const created = Object.assign({ id: docRef.id }, bookingPayload);
        if (!cloudBookings.some((b) => b.id === created.id)) {
          cloudBookings = [created, ...cloudBookings];
          notify();
        }
        return { ok: true, booking: created };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(
            err,
            "Unable to save bench booking to Firestore."
          ),
        };
      }
    }

    const user = getUser();
    const booking = {
      id: "bk-" + Date.now().toString(36),
      memberId: (user && user.id) || "guest-session",
      equipmentGroup: input.equipmentGroup,
      toolName: input.toolName,
      date: input.date,
      slot: input.slot,
      projectNote: String(input.projectNote || "").trim(),
      status: input.status === "Waitlisted" ? "Waitlisted" : "Confirmed",
      createdAt: new Date().toISOString(),
    };
    commit((prev) =>
      Object.assign({}, prev, { bookings: [booking, ...prev.bookings] })
    );
    return { ok: true, booking };
  }

  async function cancelBenchBooking(id) {
    if (cloudConfigured) {
      if (!fbServices || !cloudUser) {
        return { ok: false, error: "Sign in to cancel bookings." };
      }
      cloudBookings = cloudBookings.filter((b) => b.id !== id);
      notify();
      try {
        await fbServices.deleteDoc(fbServices.doc(fbServices.db, "bookings", id));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to cancel bench booking."),
        };
      }
    }

    commit((prev) =>
      Object.assign({}, prev, {
        bookings: prev.bookings.filter((b) => b.id !== id),
      })
    );
    return { ok: true };
  }

  async function rescheduleBenchBooking(id, nextDate, nextSlot) {
    const cleanDate = String(nextDate || "").trim().slice(0, 10);
    const cleanSlot = String(nextSlot || "").trim().slice(0, 40);
    if (!cleanDate || !cleanSlot) {
      return { ok: false, error: "Choose a valid date and time slot." };
    }
    if (cloudConfigured) {
      if (!fbServices || !cloudUser) {
        return { ok: false, error: "Sign in to reschedule bookings." };
      }
      cloudBookings = cloudBookings.map((b) =>
        b.id === id ? Object.assign({}, b, { date: cleanDate, slot: cleanSlot }) : b
      );
      notify();
      try {
        await fbServices.updateDoc(fbServices.doc(fbServices.db, "bookings", id), {
          date: cleanDate,
          slot: cleanSlot,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to reschedule bench booking."),
        };
      }
    }
    commit((prev) =>
      Object.assign({}, prev, {
        bookings: prev.bookings.map((b) =>
          b.id === id
            ? Object.assign({}, b, { date: cleanDate, slot: cleanSlot })
            : b
        ),
      })
    );
    return { ok: true };
  }

  function canManageInventory(userArg) {
    const user = userArg || getUser();
    if (!user) return false;
    if (isDeveloperAdmin(user)) return true;
    if (user.accountType !== "faculty") return false;
    if (cloudConfigured) {
      return Boolean(user.facultyApproved);
    }
    return true;
  }

  function getInventoryMap() {
    const base =
      state.inventoryOverrides && typeof state.inventoryOverrides === "object"
        ? Object.assign({}, state.inventoryOverrides)
        : {};
    if (cloudConfigured && cloudInventory && typeof cloudInventory === "object") {
      return Object.assign(base, cloudInventory);
    }
    return base;
  }

  async function updateInventoryItem(itemData) {
    const user = getUser();
    if (!canManageInventory(user)) {
      return {
        ok: false,
        error: "Only faculty members and Developer Admins can update lab inventory.",
      };
    }
    const id = String((itemData && itemData.id) || "").trim().slice(0, 80);
    if (!id) {
      return { ok: false, error: "Invalid inventory item ID." };
    }
    const payload = {
      id,
      name: String(itemData.name || "Lab Component").trim().slice(0, 140) || "Lab Component",
      partNumber: String(itemData.partNumber || "").trim().slice(0, 80),
      category: String(itemData.category || "General").trim().slice(0, 60) || "General",
      assetType: String(itemData.assetType || "Reusable Asset").trim().slice(0, 60) || "Reusable Asset",
      quantity: clampInt(itemData.quantity, 0, 100000, 0),
      unit: String(itemData.unit || "units").trim().slice(0, 30) || "units",
      binLocation: String(itemData.binLocation || "").trim().slice(0, 100),
      specs: String(itemData.specs || "").trim().slice(0, 300),
      updatedBy: String(user.email || user.uid || user.id || "").slice(0, 160),
      updatedAt: new Date().toISOString(),
    };

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready." };
      }
      try {
        await fbServices.setDoc(
          fbServices.doc(fbServices.db, "inventory", id),
          payload
        );
        cloudInventory = Object.assign({}, cloudInventory, { [id]: payload });
        notify();
        return { ok: true, item: payload };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to update inventory in Firestore."),
        };
      }
    }

    commit((prev) =>
      Object.assign({}, prev, {
        inventoryOverrides: Object.assign({}, prev.inventoryOverrides || {}, {
          [id]: payload,
        }),
      })
    );
    return { ok: true, item: payload };
  }

  async function deleteInventoryItem(itemId) {
    const user = getUser();
    if (!canManageInventory(user)) {
      return {
        ok: false,
        error: "Only faculty members and Developer Admins can delete lab inventory items.",
      };
    }
    const id = String(itemId || "").trim();
    if (!id) return { ok: false, error: "Invalid inventory item ID." };

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready." };
      try {
        await fbServices.deleteDoc(fbServices.doc(fbServices.db, "inventory", id));
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to delete inventory item from Firestore."),
        };
      }
      const nextCloud = Object.assign({}, cloudInventory);
      delete nextCloud[id];
      cloudInventory = nextCloud;
      notify();
      return { ok: true };
    }

    commit((prev) => {
      const nextOverrides = Object.assign({}, prev.inventoryOverrides || {});
      delete nextOverrides[id];
      return Object.assign({}, prev, { inventoryOverrides: nextOverrides });
    });
    return { ok: true };
  }

  function getComponentRequests() {
    const user = getUser();
    const list = state.componentRequests || [];
    if (!user) return list.filter((r) => r.memberId === "guest-session");
    return list.filter(
      (r) => r.memberId === (user.uid || user.id) || r.memberId === "guest-session"
    );
  }

  function addComponentRequest(input) {
    const user = getUser();
    const req = {
      id: "req-" + Date.now().toString(36),
      memberId: (user && (user.uid || user.id)) || "guest-session",
      memberName: (user && user.name) || "Lab Guest",
      componentId: String(input.componentId || "").trim(),
      componentName: String(input.componentName || "").trim(),
      assetType: String(input.assetType || "Consumable"),
      quantity: Math.max(1, Number(input.quantity) || 1),
      projectTitle: String(input.projectTitle || "").trim(),
      purpose: String(input.purpose || "").trim(),
      returnDate: String(input.returnDate || "").trim(),
      status: "Pending Review",
      createdAt: new Date().toISOString(),
    };
    commit((prev) =>
      Object.assign({}, prev, {
        componentRequests: [req, ...(prev.componentRequests || [])],
      })
    );
    return { ok: true, request: req };
  }

  function cancelComponentRequest(id) {
    commit((prev) =>
      Object.assign({}, prev, {
        componentRequests: (prev.componentRequests || []).filter(
          (r) => r.id !== id
        ),
      })
    );
    return { ok: true };
  }

  async function resendVerificationEmail() {
    if (!cloudConfigured) {
      return {
        ok: true,
        message: "Verification email preview is active in Local Demo Mode.",
      };
    }
    await readyPromise;
    const current = fbServices && fbServices.auth && fbServices.auth.currentUser;
    if (!current || !fbServices.sendEmailVerification) {
      return { ok: false, error: "Sign in first to send a verification email." };
    }
    try {
      await fbServices.sendEmailVerification(current);
      return {
        ok: true,
        message: `Verification link sent to ${current.email}. Check your inbox and spam folder.`,
      };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(err, "Unable to send verification email."),
      };
    }
  }

  async function refreshAuthSession() {
    if (!cloudConfigured) {
      const u = getUser();
      return { ok: true, emailVerified: Boolean(u && u.emailVerified) };
    }
    await readyPromise;
    const current = fbServices && fbServices.auth && fbServices.auth.currentUser;
    if (!current) {
      return { ok: false, error: "No active Firebase session." };
    }
    try {
      await current.reload();
      if (cloudUser) {
        cloudUser = Object.assign({}, cloudUser, {
          emailVerified: Boolean(current.emailVerified),
        });
        notify();
      }
      return { ok: true, emailVerified: Boolean(current.emailVerified) };
    } catch (err) {
      return {
        ok: false,
        error: formatFirebaseError(err, "Unable to refresh auth status."),
      };
    }
  }

  async function listPendingStudentVerifications() {
    const user = getUser();
    const isAdmin = isDeveloperAdmin(user);
    if (!user || (user.accountType !== "faculty" && !isAdmin)) {
      return {
        ok: false,
        error: "Faculty or Developer Admin account required.",
        students: [],
      };
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready.", students: [] };
      }
      try {
        const q = fbServices.query(
          fbServices.collection(fbServices.db, "users"),
          fbServices.where("idVerificationStatus", "==", "Pending Review")
        );
        const snapshot = await fbServices.getDocs(q);
        const students = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (!d.accountType || d.accountType === "student") {
            students.push(Object.assign({ id: docSnap.id }, d));
          }
        });
        students.sort((a, b) =>
          String(b.idSubmittedAt || "").localeCompare(String(a.idSubmittedAt || ""))
        );
        return { ok: true, students };
      } catch (err) {
        const code = (err && err.code) || "";
        return {
          ok: false,
          needsApproval: code === "permission-denied",
          error:
            code === "permission-denied"
              ? "Your faculty account is waiting for coordinator approval in Firestore (set facultyApproved: true on your user document or add your email to facultyAllowlist)."
              : formatFirebaseError(err, "Failed to load pending student verifications."),
          students: [],
        };
      }
    }

    const students = state.members.filter(
      (m) =>
        (!m.accountType || m.accountType === "student") &&
        m.idVerificationStatus === "Pending Review"
    );
    return { ok: true, students };
  }

  async function reviewStudentIdVerification(studentUid, input) {
    const user = getUser();
    const isAdmin = isDeveloperAdmin(user);
    if (!user || (user.accountType !== "faculty" && !isAdmin)) {
      return { ok: false, error: "Faculty or Developer Admin account required." };
    }
    const decision =
      input && input.decision === "Verified" ? "Verified" : "Rejected";
    const cleanNote = String((input && input.note) || "")
      .trim()
      .slice(0, 240);
    const nowIso = new Date().toISOString();

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready." };
      }
      try {
        const targetRef = fbServices.doc(fbServices.db, "users", studentUid);
        const targetSnap = await fbServices.getDoc(targetRef);
        if (!targetSnap.exists()) {
          return { ok: false, error: "Student record not found." };
        }
        const existingData = targetSnap.data();
        const nextClearance =
          decision === "Verified"
            ? "Bench Verified"
            : existingData.clearanceLevel || "Orientation Pending";

        await fbServices.updateDoc(targetRef, {
          idVerificationStatus: decision,
          clearanceLevel: nextClearance,
          idReviewNote: cleanNote,
          idReviewedBy: String(user.email || user.uid).slice(0, 160),
          idReviewedAt: nowIso,
          updatedAt: nowIso,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to save ID review decision."),
        };
      }
    }

    commit((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === studentUid
          ? Object.assign({}, m, {
              idVerificationStatus: decision,
              clearanceLevel:
                decision === "Verified" ? "Bench Verified" : m.clearanceLevel,
              idReviewNote: cleanNote,
              idReviewedBy: user.email || user.id,
              idReviewedAt: nowIso,
            })
          : m
      ),
    }));
    return { ok: true };
  }

  async function adminListUsers() {
    const user = getUser();
    if (!isDeveloperAdmin(user)) {
      return { ok: false, error: "Developer Admin access required.", users: [] };
    }
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready.", users: [] };
      }
      try {
        const snapshot = await fbServices.getDocs(
          fbServices.collection(fbServices.db, "users")
        );
        const rows = [];
        snapshot.forEach((docSnap) => {
          rows.push(Object.assign({ id: docSnap.id }, docSnap.data()));
        });
        rows.sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        );
        return { ok: true, users: rows };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to list website user accounts."),
          users: [],
        };
      }
    }
    return { ok: true, users: state.members.slice() };
  }

  async function adminUpdateUser(targetUid, patch) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const cleanPatch = {};
    if (patch.name !== undefined) {
      cleanPatch.name = String(patch.name).trim().slice(0, 100) || "Member";
    }
    if (patch.role !== undefined) {
      cleanPatch.role = String(patch.role).trim().slice(0, 80) || "Member";
    }
    if (patch.department !== undefined) {
      cleanPatch.department = String(patch.department).trim().slice(0, 120) || "ECE";
    }
    if (patch.batchYear !== undefined) {
      cleanPatch.batchYear = clampInt(patch.batchYear, 2020, 2040, 2026);
    }
    if (patch.clearanceLevel !== undefined) {
      cleanPatch.clearanceLevel =
        String(patch.clearanceLevel).trim().slice(0, 60) || "Orientation Pending";
    }
    if (patch.accountType !== undefined) {
      cleanPatch.accountType = patch.accountType === "faculty" ? "faculty" : "student";
    }
    if (patch.facultyApproved !== undefined) {
      cleanPatch.facultyApproved = Boolean(patch.facultyApproved);
    }
    if (patch.developerAdmin !== undefined) {
      cleanPatch.developerAdmin = Boolean(patch.developerAdmin);
    }
    if (patch.idVerificationStatus !== undefined) {
      cleanPatch.idVerificationStatus = patch.idVerificationStatus;
      cleanPatch.idReviewedBy = String(actor.email || actor.uid || actor.id).slice(0, 160);
      cleanPatch.idReviewedAt = new Date().toISOString();
    }
    if (patch.idReviewNote !== undefined) {
      cleanPatch.idReviewNote = String(patch.idReviewNote).trim().slice(0, 240);
    }
    cleanPatch.updatedAt = new Date().toISOString();

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready." };
      try {
        const ref = fbServices.doc(fbServices.db, "users", targetUid);
        const snap = await fbServices.getDoc(ref);
        if (!snap.exists()) return { ok: false, error: "User document not found." };
        const merged = Object.assign({}, snap.data(), cleanPatch);
        await fbServices.updateDoc(ref, cleanPatch);
        syncMemberDirectoryDoc(fbServices, targetUid, merged);
        return { ok: true, user: merged };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to update user profile."),
        };
      }
    }

    let updatedMember = null;
    commit((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id === targetUid) {
          updatedMember = Object.assign({}, m, cleanPatch);
          return updatedMember;
        }
        return m;
      }),
    }));
    return updatedMember
      ? { ok: true, user: updatedMember }
      : { ok: false, error: "User not found." };
  }

  async function adminDeleteUser(targetUid) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    if (targetUid === (actor.uid || actor.id)) {
      return { ok: false, error: "Cannot delete your own active admin account." };
    }
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready." };
      try {
        await fbServices.deleteDoc(fbServices.doc(fbServices.db, "users", targetUid));
        await fbServices
          .deleteDoc(fbServices.doc(fbServices.db, "memberDirectory", targetUid))
          .catch(() => {});
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, "Unable to delete user.") };
      }
    }
    commit((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== targetUid),
    }));
    return { ok: true };
  }

  async function adminUpdateProject(slug, patch) {
    if (cloudConfigured) {
      await readyPromise;
    }
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const cleanSlug = String(slug || "").trim();
    const submitted = getSubmittedBuilds().find((p) => p.slug === cleanSlug);
    const builtin =
      !submitted &&
      ((window.IEDC && window.IEDC.HARDWARE_PROJECTS) || []).find(
        (p) => p.slug === cleanSlug
      );

    if (!submitted && !builtin) {
      return { ok: false, error: "Project not found." };
    }

    const p = patch || {};
    if (submitted) {
      const nextProj = Object.assign({}, submitted);
      if (p.status) nextProj.status = p.status;
      if (
        p.trackingStatus &&
        ["Pending Review", "Approved", "Rejected", "Published"].includes(p.trackingStatus)
      ) {
        nextProj.trackingStatus = p.trackingStatus;
      }
      if (p.projectType === "commercial" || p.projectType === "normal") {
        nextProj.projectType = p.projectType;
      }
      if (p.title) nextProj.title = String(p.title).trim().slice(0, 140);
      if (p.tagline) nextProj.tagline = String(p.tagline).trim().slice(0, 240);

      if (nextProj.projectType === "commercial") {
        const baseProd = submitted.product || {
          sku: `IEDC-PRD-${String(200 + getSubmittedBuilds().length).padStart(3, "0")}`,
          productTitle: nextProj.title,
          priceInr: 0,
          unitLabel: "per unit",
          stockCount: 0,
          availability: "Made to Order",
          validationStatus: nextProj.trackingStatus || "Pending Review",
          listingStage: "Direct Order",
          leadTime: "Ships in 2–3 days",
          warranty: "6-month IEDC lab support",
          minOrderQty: 1,
          highlights: [nextProj.tagline, `Built on ${nextProj.primaryPlatform}`],
        };
        nextProj.product = Object.assign({}, baseProd, {
          sku: (p.sku && String(p.sku).trim().toUpperCase()) || baseProd.sku,
          priceInr:
            p.priceInr !== undefined
              ? Math.round(Math.max(0, Number(p.priceInr) || 0))
              : baseProd.priceInr,
          stockCount:
            p.stockCount !== undefined
              ? clampInt(p.stockCount, 0, 100000, baseProd.stockCount)
              : baseProd.stockCount,
          availability: p.availability || baseProd.availability,
          validationStatus:
            p.trackingStatus || baseProd.validationStatus || "Pending Review",
          listingStage:
            p.trackingStatus === "Approved"
              ? baseProd.listingStage || "Live for Buyers"
              : baseProd.listingStage || "Pending Review",
        });
        delete nextProj.academicReview;
      } else {
        delete nextProj.product;
        nextProj.academicReview = Object.assign(
          {
            stage: "Pending Review",
            outcome: "Regular Project Archive",
            track: nextProj.domain || "Academic & Research",
          },
          submitted.academicReview || {},
          p.trackingStatus ? { stage: p.trackingStatus } : {}
        );
      }
      nextProj.updatedAt = new Date().toISOString();

      if (cloudConfigured) {
        if (!fbServices || !fbServices.setDoc) {
          return {
            ok: false,
            error: cloudInitError || "Firebase SDK not ready. Please try again.",
          };
        }
        try {
          const authUid =
            fbServices.auth &&
            fbServices.auth.currentUser &&
            fbServices.auth.currentUser.uid;
          const fsPayload = sanitizeProjectForFirestore(nextProj, authUid);
          await fbServices.setDoc(
            fbServices.doc(fbServices.db, "projects", cleanSlug),
            fsPayload
          );
          nextProj.cloudSynced = true;
          cloudProjects = [
            Object.assign({}, fsPayload),
            ...cloudProjects.filter((b) => b.slug !== cleanSlug),
          ];
        } catch (err) {
          return {
            ok: false,
            error: formatFirebaseError(err, "Unable to update project in Firestore."),
          };
        }
      }
      commit((prev) => ({
        ...prev,
        submittedBuilds: prev.submittedBuilds.map((b) =>
          b.slug === cleanSlug ? nextProj : b
        ),
      }));
      notify();
      return { ok: true, project: nextProj };
    }

    // Built-in catalog override persisted via siteSettings
    const settings = getSiteSettings();
    const nextOverrides = Object.assign({}, settings.projectOverrides || {});
    const prevOv = nextOverrides[cleanSlug] || {};
    const nextOv = Object.assign({}, prevOv);
    if (p.status) nextOv.status = p.status;
    if (p.projectType === "commercial" || p.projectType === "normal") {
      nextOv.projectType = p.projectType;
    }
    const targetType = nextOv.projectType || builtin.projectType || "normal";
    if (targetType === "commercial") {
      const baseProd = (prevOv.product || builtin.product || {
        sku: `IEDC-PRD-${cleanSlug.slice(0, 6).toUpperCase()}`,
        productTitle: builtin.title,
        priceInr: 4500,
        unitLabel: "per unit",
        stockCount: 5,
        availability: "In Stock",
        validationStatus: "Commercial Validated",
        listingStage: "Live for Buyers",
        leadTime: "Ships in 2–3 days",
        warranty: "6-month IEDC lab support",
        minOrderQty: 1,
      });
      nextOv.product = Object.assign({}, baseProd, {
        priceInr:
          p.priceInr !== undefined
            ? Math.round(Math.max(100, Number(p.priceInr) || baseProd.priceInr))
            : baseProd.priceInr,
        stockCount:
          p.stockCount !== undefined
            ? clampInt(p.stockCount, 0, 100000, baseProd.stockCount)
            : baseProd.stockCount,
        availability: p.availability || baseProd.availability,
      });
    }
    nextOverrides[cleanSlug] = nextOv;
    return updateSiteSettings({ projectOverrides: nextOverrides });
  }

  async function adminToggleHideProject(slug) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const settings = getSiteSettings();
    const current = new Set(settings.hiddenBuiltinSlugs || []);
    const hiddenNow = current.has(slug);
    if (hiddenNow) current.delete(slug);
    else current.add(slug);
    const res = await updateSiteSettings({
      hiddenBuiltinSlugs: Array.from(current),
    });
    return Object.assign({ hidden: !hiddenNow }, res);
  }

  async function adminListAllBookings() {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required.", bookings: [] };
    }
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready.", bookings: [] };
      try {
        const snapshot = await fbServices.getDocs(
          fbServices.collection(fbServices.db, "bookings")
        );
        const rows = [];
        snapshot.forEach((docSnap) => {
          rows.push(Object.assign({ id: docSnap.id }, docSnap.data()));
        });
        rows.sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );
        return { ok: true, bookings: rows };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to list all bench bookings."),
          bookings: [],
        };
      }
    }
    return { ok: true, bookings: state.bookings.slice() };
  }

  async function adminUpdateBookingStatus(bookingId, status) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const allowed = ["Confirmed", "Waitlisted", "Completed", "Cancelled"];
    const nextStatus = allowed.includes(status) ? status : "Confirmed";
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready." };
      try {
        await fbServices.updateDoc(
          fbServices.doc(fbServices.db, "bookings", bookingId),
          { status: nextStatus }
        );
        cloudBookings = cloudBookings.map((b) =>
          b.id === bookingId ? Object.assign({}, b, { status: nextStatus }) : b
        );
        notify();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, "Unable to update booking status.") };
      }
    }
    commit((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? Object.assign({}, b, { status: nextStatus }) : b
      ),
    }));
    return { ok: true };
  }

  async function adminListProductOrders() {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required.", orders: [] };
    }
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready.", orders: [] };
      try {
        const snapshot = await fbServices.getDocs(
          fbServices.collection(fbServices.db, "productOrders")
        );
        const cloudRows = [];
        snapshot.forEach((d) => cloudRows.push(Object.assign({ id: d.id }, d.data())));
        const seenIds = new Set(cloudRows.map((o) => o.id));
        const merged = [
          ...cloudRows,
          ...(state.productOrders || []).filter((o) => !seenIds.has(o.id)),
        ].sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );
        return { ok: true, orders: merged };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to load commercial orders."),
          orders: (state.productOrders || []).slice(),
        };
      }
    }
    return { ok: true, orders: (state.productOrders || []).slice() };
  }

  async function adminUpdateOrderStatus(orderId, status) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const allowed = ["Pending", "Confirmed", "Dispatched", "Cancelled"];
    const nextStatus = allowed.includes(status) ? status : "Confirmed";
    const nowIso = new Date().toISOString();

    if (cloudConfigured && fbServices && fbServices.updateDoc) {
      try {
        await fbServices.updateDoc(
          fbServices.doc(fbServices.db, "productOrders", orderId),
          { status: nextStatus, updatedAt: nowIso }
        );
      } catch {
        // Ignore if order only exists in local storage
      }
    }

    commit((prev) => ({
      ...prev,
      productOrders: (prev.productOrders || []).map((o) =>
        o.id === orderId ? Object.assign({}, o, { status: nextStatus, updatedAt: nowIso }) : o
      ),
    }));
    return { ok: true };
  }

  async function adminListAllowlists() {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return {
        ok: false,
        error: "Developer Admin access required.",
        faculty: [],
        admins: DEVELOPER_ADMIN_EMAILS.slice(),
      };
    }
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready.", faculty: [], admins: [] };
      }
      try {
        const [facSnap, admSnap] = await Promise.all([
          fbServices.getDocs(fbServices.collection(fbServices.db, "facultyAllowlist")),
          fbServices.getDocs(fbServices.collection(fbServices.db, "adminAllowlist")),
        ]);
        const faculty = [];
        const admins = [];
        facSnap.forEach((d) => faculty.push(d.id));
        admSnap.forEach((d) => admins.push(d.id));
        return { ok: true, faculty: faculty.sort(), admins: admins.sort() };
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, "Unable to read allowlists."),
          faculty: [],
          admins: [],
        };
      }
    }
    return {
      ok: true,
      faculty: (state.facultyAllowlist || []).slice(),
      admins: (state.adminAllowlist || []).slice(),
    };
  }

  async function adminModifyAllowlist(listType, email, action) {
    const actor = getUser();
    if (!isDeveloperAdmin(actor)) {
      return { ok: false, error: "Developer Admin access required." };
    }
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { ok: false, error: "Enter a valid email address." };
    }
    const collName = listType === "admin" ? "adminAllowlist" : "facultyAllowlist";
    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) return { ok: false, error: "Firebase SDK not ready." };
      try {
        const docRef = fbServices.doc(fbServices.db, collName, normalized);
        if (action === "remove") {
          await fbServices.deleteDoc(docRef);
        } else {
          await fbServices.setDoc(docRef, {
            email: normalized,
            addedBy: String(actor.email || actor.uid || "").slice(0, 160),
            addedAt: new Date().toISOString(),
          });
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, "Unable to update allowlist.") };
      }
    }
    const key = listType === "admin" ? "adminAllowlist" : "facultyAllowlist";
    commit((prev) => {
      const cur = new Set(prev[key] || []);
      if (action === "remove") cur.delete(normalized);
      else cur.add(normalized);
      return Object.assign({}, prev, { [key]: Array.from(cur).sort() });
    });
    return { ok: true };
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function unsubscribe() {
      listeners.delete(fn);
    };
  }

  function subscribeAdminRealtime(handlers) {
    const h = handlers || {};
    const unsubs = [];
    if (!cloudConfigured || !fbServices || !fbServices.onSnapshot || !fbServices.collection || !fbServices.db) {
      return () => {};
    }
    if (!isDeveloperAdmin(getUser())) {
      return () => {};
    }

    try {
      const uUnsub = fbServices.onSnapshot(
        fbServices.collection(fbServices.db, "users"),
        (snapshot) => {
          const rows = [];
          snapshot.forEach((docSnap) => {
            rows.push(Object.assign({ id: docSnap.id, uid: docSnap.id }, docSnap.data()));
          });
          rows.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
          if (typeof h.onUsers === "function") h.onUsers(rows);
        },
        () => {}
      );
      unsubs.push(uUnsub);
    } catch {
      // Ignore users listener setup error
    }

    try {
      const oUnsub = fbServices.onSnapshot(
        fbServices.collection(fbServices.db, "productOrders"),
        (snapshot) => {
          const rows = [];
          snapshot.forEach((docSnap) => {
            rows.push(Object.assign({ id: docSnap.id }, docSnap.data()));
          });
          rows.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
          if (typeof h.onOrders === "function") h.onOrders(rows);
        },
        () => {}
      );
      unsubs.push(oUnsub);
    } catch {
      // Ignore orders listener setup error
    }

    try {
      const fUnsub = fbServices.onSnapshot(
        fbServices.collection(fbServices.db, "facultyAllowlist"),
        (snapshot) => {
          const emails = [];
          snapshot.forEach((docSnap) => emails.push(docSnap.id));
          if (typeof h.onFacultyAllowlist === "function") h.onFacultyAllowlist(emails.sort());
        },
        () => {}
      );
      unsubs.push(fUnsub);
    } catch {
      // Ignore facultyAllowlist listener setup error
    }

    try {
      const aUnsub = fbServices.onSnapshot(
        fbServices.collection(fbServices.db, "adminAllowlist"),
        (snapshot) => {
          const emails = [];
          snapshot.forEach((docSnap) => emails.push(docSnap.id));
          const merged = Array.from(new Set([...DEVELOPER_ADMIN_EMAILS, ...emails])).sort();
          if (typeof h.onAdminAllowlist === "function") h.onAdminAllowlist(merged);
        },
        () => {}
      );
      unsubs.push(aUnsub);
    } catch {
      // Ignore adminAllowlist listener setup error
    }

    return () => {
      unsubs.forEach((fn) => {
        try {
          if (typeof fn === "function") fn();
        } catch {
          // Ignore unsubscribe error
        }
      });
    };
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
    isSaved,
    toggleSavedBuild,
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
