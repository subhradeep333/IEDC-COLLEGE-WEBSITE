(function () {
  const STORAGE_KEY = "iedc_lab_workbench_v2";
  const FIREBASE_SDK_VERSION = "13.4.0";

  const DOMAIN_COVER_IMAGES = {
    Robotics: "images/projects/autonomous-warehouse-rover.jpg",
    IoT: "images/projects/lorawan-air-quality-node.jpg",
    Embedded: "images/projects/stm32-cnc-pcb-mill.jpg",
    "VLSI & FPGA": "images/projects/artix7-fpga-dsp-analyzer.jpg",
    "Power & Energy": "images/projects/mppt-solar-micro-inverter.jpg",
    "Assistive Tech": "images/projects/emg-bionic-prosthetic-hand.jpg",
  };

  const SEEDED_MEMBERS = [
    {
      id: "member-arjun",
      name: "Arjun Menon",
      email: "arjun.menon@college.edu",
      password: "iedc2026",
      department: "ECE",
      batchYear: 2026,
      role: "Embedded Systems Lead",
      focus:
        "STM32 motor control, KiCad 4-layer power routing, and ROS2 bridge firmware.",
      clearanceLevel: "Senior Builder",
      accountType: "student",
      collegeIdNumber: "CED23EC014",
      idVerificationStatus: "Verified",
      githubUrl: "https://github.com/iedc-college",
      joinedAt: "2024-08-19",
    },
    {
      id: "member-sneha",
      name: "Sneha Pillai",
      email: "sneha.pillai@college.edu",
      password: "iedc2026",
      department: "EEE",
      batchYear: 2026,
      role: "Power Electronics & BMS",
      focus:
        "Synchronous MPPT converters, current-sense telemetry, and bench battery characterization.",
      clearanceLevel: "Bench Verified",
      accountType: "student",
      collegeIdNumber: "CED23EE009",
      idVerificationStatus: "Verified",
      githubUrl: "https://github.com/iedc-college",
      joinedAt: "2024-09-04",
    },
    {
      id: "member-suresh",
      name: "Dr. Suresh Babu",
      email: "suresh.babu@college.edu",
      password: "iedc2026",
      department: "ECE",
      batchYear: 2024,
      role: "Faculty Advisor",
      designation: "Faculty Advisor",
      facultyIdNumber: "FAC-ECE-001",
      accountType: "faculty",
      facultyApproved: true,
      emailVerified: true,
      focus:
        "Embedded control, robotics safety sign-offs, and student hardware grant mentoring.",
      clearanceLevel: "Bench Verified",
      idVerificationStatus: "Not Submitted",
      githubUrl: "https://github.com/iedc-college",
      joinedAt: "2024-08-01",
    },
  ];

  const SEEDED_BOOKINGS = [
    {
      id: "bk-seed-1",
      memberId: "member-arjun",
      equipmentGroup: "Test & Measurement Bench",
      toolName: "100 MHz 4-Ch Digital Oscilloscope",
      date: "2026-04-16",
      slot: "14:00 – 16:00",
      projectNote:
        "Capturing CAN-FD differential termination ringing on Kinetix motor bus.",
      status: "Confirmed",
      createdAt: "2026-04-10T09:30:00.000Z",
    },
    {
      id: "bk-seed-2",
      memberId: "member-sneha",
      equipmentGroup: "PCB Prototyping & Assembly",
      toolName: "Hot-Air SMD Rework Station",
      date: "2026-04-18",
      slot: "11:30 – 13:30",
      projectNote:
        "Reflowing BQ25792 buck-boost controller QFN on Rev-B solar board.",
      status: "Confirmed",
      createdAt: "2026-04-11T10:15:00.000Z",
    },
  ];

  const cloudConfigured = Boolean(
    window.IEDC_IS_FIREBASE_CONFIGURED && window.IEDC_FIREBASE_CONFIG
  );

  function createDefaultState() {
    return {
      activeMemberId: null,
      members: SEEDED_MEMBERS.slice(),
      savedByMember: {
        "member-arjun": ["autonomous-warehouse-rover", "stm32-cnc-pcb-mill"],
        "member-sneha": [
          "mppt-solar-micro-inverter",
          "lorawan-air-quality-node",
        ],
      },
      guestSavedSlugs: [],
      submittedBuilds: [],
      bookings: SEEDED_BOOKINGS.slice(),
      componentRequests: [
        {
          id: "req-seed-1",
          memberId: "member-arjun",
          componentId: "cmp-rplidar-a2",
          componentName: "RPLIDAR A2M12 360° Laser Scanner",
          assetType: "Reusable Asset",
          quantity: 1,
          projectTitle: "Kinetix AGV Navigation",
          purpose: "Campus corridor SLAM mapping trials",
          returnDate: "2026-04-28",
          status: "Approved",
          createdAt: "2026-04-10T11:00:00.000Z",
        },
      ],
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        activeMemberId: cloudConfigured ? null : parsed.activeMemberId ?? null,
        members:
          Array.isArray(parsed.members) && parsed.members.length > 0
            ? parsed.members
            : fallback.members,
        savedByMember: parsed.savedByMember || fallback.savedByMember,
        guestSavedSlugs: Array.isArray(parsed.guestSavedSlugs)
          ? parsed.guestSavedSlugs
          : [],
        submittedBuilds: Array.isArray(parsed.submittedBuilds)
          ? parsed.submittedBuilds
          : [],
        bookings: cloudConfigured
          ? []
          : Array.isArray(parsed.bookings)
            ? parsed.bookings
            : fallback.bookings,
        componentRequests: Array.isArray(parsed.componentRequests)
          ? parsed.componentRequests
          : fallback.componentRequests,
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
  let cloudBookings = [];
  let unsubUserDoc = null;
  let unsubBookings = null;
  let cloudInitError = "";

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore subscriber error
      }
    });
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
        "Add this domain to Firebase Console -> Authentication -> Authorized domains.",
      "auth/operation-not-allowed":
        "Enable this sign-in provider in Firebase Console -> Authentication -> Sign-in method.",
      "auth/configuration-not-found":
        "Firebase Authentication is not initialized yet. Open Firebase Console -> Authentication -> Get started and enable Email/Password.",
      "permission-denied":
        "Permission denied by Firestore Security Rules. Verify you are signed in.",
    };
    return map[code] || (err && err.message) || fallbackMsg || "Request failed.";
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
      department: String(ov.department || "ECE").trim().slice(0, 60) || "ECE",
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
      joinedAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
    };

    const github = String(ov.githubUrl || "").trim().slice(0, 200);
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

  function isValidIdDataUrl(val) {
    return (
      typeof val === "string" &&
      val.length >= 30 &&
      val.length <= 290000 &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)
    );
  }

  function compressIdCardImage(file) {
    return new Promise((resolve) => {
      if (!file) {
        resolve({ ok: false, error: "Select a college ID card image file." });
        return;
      }
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (file.type && !allowedTypes.includes(file.type)) {
        resolve({
          ok: false,
          error: "Upload a JPG, PNG, or WebP photo of your college ID card.",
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
          const attempts = [
            { maxDim: 760, quality: 0.76 },
            { maxDim: 640, quality: 0.62 },
            { maxDim: 520, quality: 0.48 },
            { maxDim: 420, quality: 0.38 },
          ];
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
              if (candidate.length <= 220000) break;
            }
          }

          URL.revokeObjectURL(objectUrl);

          if (!chosenUrl) {
            resolve({
              ok: false,
              error:
                "Could not compress this ID card image small enough. Try cropping closer to the card.",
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
            error: "Failed to read and optimize your ID card image.",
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

  async function ensureMemberProfileDoc(fb, firebaseUser, overrides) {
    const userRef = fb.doc(fb.db, "users", firebaseUser.uid);
    const snap = await fb.getDoc(userRef);

    if (!snap.exists()) {
      const payload = buildMemberDocPayload(firebaseUser, overrides);
      await fb.setDoc(userRef, payload);
      if (state.guestSavedSlugs.length > 0) {
        commit((prev) => Object.assign({}, prev, { guestSavedSlugs: [] }));
      }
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
    if (guestSlugs.length > 0) {
      const merged = Array.from(
        new Set([...(data.savedSlugs || []), ...guestSlugs])
      ).slice(0, 100);
      await fb.updateDoc(userRef, {
        savedSlugs: merged,
        updatedAt: new Date().toISOString(),
      });
      commit((prev) => Object.assign({}, prev, { guestSavedSlugs: [] }));
      data.savedSlugs = merged;
    }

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
  }

  let readyResolve;
  const readyPromise = new Promise((resolve) => {
    readyResolve = resolve;
  });

  if (!cloudConfigured) {
    readyResolve(true);
  } else {
    (async function initFirebase() {
      try {
        const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
        const [appMod, authMod, fsMod] = await Promise.all([
          import(`${base}/firebase-app.js`),
          import(`${base}/firebase-auth.js`),
          import(`${base}/firebase-firestore.js`),
        ]);

        const app = appMod.initializeApp(window.IEDC_FIREBASE_CONFIG);
        const auth = authMod.getAuth(app);
        const db = fsMod.getFirestore(app);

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
          createUserWithEmailAndPassword:
            authMod.createUserWithEmailAndPassword,
          signOut: authMod.signOut,
          sendPasswordResetEmail: authMod.sendPasswordResetEmail,
          sendEmailVerification: authMod.sendEmailVerification,
          GoogleAuthProvider: authMod.GoogleAuthProvider,
          signInWithPopup: authMod.signInWithPopup,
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
            cloudBookings = [];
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
            attachFirestoreSubscriptions(fbServices, firebaseUser);
          } catch (err) {
            cloudInitError = formatFirebaseError(
              err,
              "Signed in, but failed to load member profile from Firestore."
            );
          } finally {
            fbReady = true;
            readyResolve(true);
            notify();
          }
        });
      } catch (err) {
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

  function getDemoAccounts() {
    return SEEDED_MEMBERS.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      department: m.department,
      batchYear: m.batchYear,
      role: m.role,
      accountType: m.accountType || "student",
      clearanceLevel: m.clearanceLevel,
    }));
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

  function getSubmittedBuilds() {
    return state.submittedBuilds || [];
  }

  function getAllProjects() {
    const base = (window.IEDC && window.IEDC.HARDWARE_PROJECTS) || [];
    return [...getSubmittedBuilds(), ...base];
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
    const expectedRole = opts.expectedRole === "faculty" ? "faculty" : "student";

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
        const profile = await ensureMemberProfileDoc(fbServices, cred.user);
        if (
          expectedRole === "faculty" &&
          profile.accountType !== "faculty"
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

    const match = state.members.find(
      (m) => m.email.toLowerCase() === normalized
    );
    if (!match) {
      return {
        ok: false,
        error:
          "No lab member account matches that email address. Create a new account or try a demo builder account below.",
      };
    }
    if (expectedRole === "faculty" && match.accountType !== "faculty") {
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
          "Incorrect password for this lab account. Check your entry or use a demo builder sign-in.",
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
      const cred = await fbServices.signInWithPopup(fbServices.auth, provider);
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

  function signInDemo(email) {
    if (cloudConfigured) {
      return {
        ok: false,
        error:
          "Demo passes are disabled when Cloud Firestore is connected. Sign in with your account or Google.",
      };
    }
    const normalized = String(email || "").trim().toLowerCase();
    const match =
      state.members.find((m) => m.email.toLowerCase() === normalized) ||
      SEEDED_MEMBERS.find((m) => m.email.toLowerCase() === normalized);
    if (!match) {
      return { ok: false, error: "Demo account not found." };
    }
    commit((prev) => {
      const exists = prev.members.some((m) => m.id === match.id);
      return Object.assign({}, prev, {
        members: exists ? prev.members : [...prev.members, match],
        activeMemberId: match.id,
      });
    });
    return { ok: true, member: match };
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

    const cleanIdNumber = String(input.collegeIdNumber || "")
      .trim()
      .toUpperCase()
      .slice(0, 40);
    const cleanIdImage = String(input.idCardImage || "").trim();
    const hasIdEvidence =
      cleanIdNumber.length >= 2 && isValidIdDataUrl(cleanIdImage);

    const newMember =
      accountType === "faculty"
        ? {
            id: "member-" + Date.now().toString(36),
            accountType: "faculty",
            name: String(input.name || "").trim(),
            email: normalized,
            password: String(input.password || ""),
            department: String(input.department || "").trim() || "ECE",
            batchYear: 2024,
            role:
              String(input.designation || "").trim() || "Faculty Advisor",
            designation:
              String(input.designation || "").trim() || "Faculty Advisor",
            facultyIdNumber: String(input.facultyIdNumber || "")
              .trim()
              .toUpperCase()
              .slice(0, 40),
            facultyApproved: false,
            emailVerified: false,
            focus:
              String(input.focus || "").trim() ||
              "Advising student hardware prototypes, safety reviews, and lab equipment clearance.",
            clearanceLevel: "Orientation Pending",
            idVerificationStatus: "Not Submitted",
            joinedAt: new Date().toISOString().slice(0, 10),
          }
        : {
            id: "member-" + Date.now().toString(36),
            accountType: "student",
            name: String(input.name || "").trim(),
            email: normalized,
            password: String(input.password || ""),
            department: String(input.department || "").trim() || "ECE",
            batchYear: Number(input.batchYear) || 2027,
            role: "Student Builder",
            focus:
              String(input.focus || "").trim() ||
              "Prototyping embedded systems and custom PCBs in the campus IEDC hardware lab.",
            clearanceLevel: "Orientation Pending",
            collegeIdNumber: cleanIdNumber,
            idCardImage: hasIdEvidence ? cleanIdImage : "",
            idVerificationStatus: hasIdEvidence
              ? "Pending Review"
              : "Not Submitted",
            idSubmittedAt: hasIdEvidence ? new Date().toISOString() : "",
            joinedAt: new Date().toISOString().slice(0, 10),
          };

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
            .slice(0, 60) || "ECE",
        batchYear: clampInt(
          patch.batchYear,
          2020,
          2040,
          cloudUser.batchYear || 2026
        ),
        focus: String(patch.focus ?? cloudUser.focus ?? "")
          .trim()
          .slice(0, 400),
        githubUrl: String(patch.githubUrl || "").trim().slice(0, 200),
        updatedAt: new Date().toISOString(),
      };

      cloudUser = Object.assign({}, cloudUser, nextFields);
      notify();

      try {
        const userRef = fbServices.doc(fbServices.db, "users", cloudUser.uid);
        await fbServices.updateDoc(userRef, nextFields);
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
    const baseSlug = slugifyTitle(input.title);
    const uniqueSlug = baseSlug + "-" + Date.now().toString(36).slice(-4);
    const coverImage =
      (input.coverImage && String(input.coverImage).trim()) ||
      DOMAIN_COVER_IMAGES[input.domain] ||
      "images/projects/stm32-cnc-pcb-mill.jpg";
    const builder = getUser() || SEEDED_MEMBERS[0];
    const seqNum = String(7 + state.submittedBuilds.length + 1).padStart(3, "0");
    const trackingId = `IEDC-${Number(input.year) || 2026}-PRJ-${seqNum}`;

    const customTeam =
      Array.isArray(input.teamMembers) && input.teamMembers.length > 0
        ? input.teamMembers
        : [
            {
              name: (input.teamLeader && String(input.teamLeader).trim()) || builder.name,
              role: builder.role || "Lead Builder",
              department:
                (input.department && String(input.department).trim()) ||
                builder.department,
              batchYear: builder.batchYear,
              githubUrl:
                (input.githubUrl && input.githubUrl.trim()) || builder.githubUrl,
            },
          ];

    const customLinks = {};
    if (input.githubUrl && String(input.githubUrl).trim()) {
      customLinks.github = String(input.githubUrl).trim();
    }
    if (input.schematicUrl && String(input.schematicUrl).trim()) {
      customLinks.schematic = String(input.schematicUrl).trim();
    }
    if (input.cadUrl && String(input.cadUrl).trim()) {
      customLinks.cad = String(input.cadUrl).trim();
    }
    if (input.demoVideoUrl && String(input.demoVideoUrl).trim()) {
      customLinks.demoVideo = String(input.demoVideoUrl).trim();
    }

    const extraBom = [];
    if (input.sensors && String(input.sensors).trim()) {
      extraBom.push({
        partName: String(input.sensors).trim(),
        partNumber: "SNS-ARRAY-01",
        category: "Sensor",
        quantity: 1,
        notes: "Primary sensing subsystem declared in student dossier",
      });
    }

    const project = {
      slug: uniqueSlug,
      trackingId,
      trackingStatus: "Published",
      title: String(input.title || "").trim(),
      tagline: String(input.tagline || "").trim(),
      domain: input.domain,
      year: Number(input.year) || 2026,
      semester: String(input.semester || "").trim() || "S6 · IEDC",
      status: input.status || "Prototype",
      primaryPlatform: String(input.primaryPlatform || "").trim(),
      coverImage,
      galleryImages: [
        {
          src: coverImage,
          caption:
            String(input.title || "").trim() +
            " — primary bench prototype photograph",
        },
      ],
      problemStatement: String(input.problemStatement || "").trim(),
      architectureSummary: String(input.architectureSummary || "").trim(),
      lessonsLearned:
        (input.lessonsLearned && input.lessonsLearned.trim()) ||
        "Bench bring-up validated initial power rails and peripheral communications; next revision tightens enclosure tolerances.",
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
          value: String(input.primaryPlatform || "").trim(),
        },
        {
          label: "Dossier ID",
          value: trackingId,
        },
      ],
      bom: [
        {
          partName: String(input.primaryPlatform || "").trim(),
          partNumber: "MCU-CORE-01",
          category: "Compute",
          quantity: 1,
          notes: input.softwareStack
            ? `Firmware & Software: ${String(input.softwareStack).trim()}`
            : "Core compute / controller board logged in student submission",
        },
        ...extraBom,
      ],
      team: customTeam,
      mentor:
        (input.mentor && String(input.mentor).trim()) ||
        "IEDC Bench Review Queue",
      links: customLinks,
    };

    commit((prev) =>
      Object.assign({}, prev, {
        submittedBuilds: [project, ...prev.submittedBuilds],
      })
    );
    return project;
  }

  function deleteSubmittedBuild(slug) {
    commit((prev) =>
      Object.assign({}, prev, {
        submittedBuilds: prev.submittedBuilds.filter((b) => b.slug !== slug),
      })
    );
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
    if (!user || user.accountType !== "faculty") {
      return { ok: false, error: "Faculty account required.", students: [] };
    }

    if (cloudConfigured) {
      await readyPromise;
      if (!fbServices) {
        return { ok: false, error: "Firebase SDK not ready.", students: [] };
      }
      if (!user.emailVerified) {
        return {
          ok: false,
          needsEmailVerification: true,
          error: "Verify your official faculty email address before reviewing student ID cards.",
          students: [],
        };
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
    if (!user || user.accountType !== "faculty") {
      return { ok: false, error: "Faculty account required." };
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

  function subscribe(fn) {
    listeners.add(fn);
    return function unsubscribe() {
      listeners.delete(fn);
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
    getDemoAccounts,
    getSavedSlugs,
    getSubmittedBuilds,
    getAllProjects,
    getBookings,
    getComponentRequests,
    signIn,
    signInWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthSession,
    signInDemo,
    signUp,
    signOut,
    updateProfile,
    submitIdVerification,
    compressIdCardImage,
    listPendingStudentVerifications,
    reviewStudentIdVerification,
    isSaved,
    toggleSavedBuild,
    addSubmittedBuild,
    deleteSubmittedBuild,
    addBenchBooking,
    cancelBenchBooking,
    rescheduleBenchBooking,
    addComponentRequest,
    cancelComponentRequest,
    subscribe,
  };
})();
