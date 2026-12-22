(function () {
  const { escapeHtml, ICONS, renderHeader, renderFooter } = window.IEDC;
  const auth = window.IEDCAuth;

  renderHeader(null);
  renderFooter();

  const root = document.getElementById("auth-root");
  if (!root || !auth) return;

  const mode = document.body.dataset.authMode === "signup" ? "signup" : "signin";
  const isSignUp = mode === "signup";
  const DEPARTMENTS =
    (window.IEDC && Array.isArray(window.IEDC.IEM_DEPARTMENTS) && window.IEDC.IEM_DEPARTMENTS.length > 0
      ? window.IEDC.IEM_DEPARTMENTS
      : [
          "Computer Science & Engineering (CSE)",
          "Information Technology (IT)",
          "Electronics & Communication Engineering (ECE)",
          "Electrical Engineering (EE)",
          "Electrical & Electronics Engineering (EEE)",
          "Mechanical Engineering (ME)",
          "Computer Science & Business Systems (CSBS)",
          "Computer Science & Engineering (Artificial Intelligence & Machine Learning)",
          "Computer Science & Engineering (Artificial Intelligence)",
          "Computer Science & Engineering (Internet of Things)",
          "Computer Science & Engineering (IoT and Cyber Security & Blockchain Technology)",
          "Computer Applications (BCA/MCA)",
          "Business Administration (BBA/MBA)",
          "Basic Science & Humanities (BSH)",
        ]);
  const BATCH_YEARS = [2025, 2026, 2027, 2028, 2029];
  const FACULTY_DESIGNATIONS = [
    "Faculty Advisor",
    "Professor",
    "Associate Professor",
    "Assistant Professor",
    "Lab In-Charge",
  ];

  const DEV_FIXED_NAME = "subhradeep";
  const DEV_FIXED_EMAIL =
    (auth.DEVELOPER_ADMIN_EMAILS && auth.DEVELOPER_ADMIN_EMAILS[0]) ||
    "subradeeproychowdhury@gmail.com";

  const urlParams = new URLSearchParams(window.location.search);
  const reqRole = urlParams.get("role");
  let selectedRole =
    reqRole === "faculty"
      ? "faculty"
      : reqRole === "developer"
        ? "developer"
        : "student";
  let authMethod = "password";
  let showPassword = false;
  let showRecoveryHint = false;
  let formError = "";
  let resetNotice = "";
  let isSubmitting = false;
  let isProcessingId = false;
  let idUploadError = "";
  let cooldownTimerId = 0;
  const emailLinkState = {
    step: "entry",
    resendAvailableAt: 0,
    previewLink: "",
  };
  const idCardState = {
    dataUrl: "",
    fileName: "",
    width: 0,
    height: 0,
    byteSize: 0,
  };
  const draft = {
    name: "",
    email: "",
    department: DEPARTMENTS[2] || DEPARTMENTS[0],
    batchYear: "2027",
    focus: "",
    collegeIdNumber: "",
    designation: "Faculty Advisor",
    facultyIdNumber: "",
  };

  function validateField(field, val) {
    const trimmed = String(val || "").trim();
    const isFaculty = selectedRole === "faculty";
    if (field === "name" && isSignUp) {
      if (!trimmed) return "Full name is required.";
      if (trimmed.length < 2) return "Enter at least 2 characters for your name.";
      return "";
    }
    if (field === "email") {
      if (!trimmed) {
        return isFaculty
          ? "Official faculty email address is required."
          : "College email address is required.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return "Enter a valid email address (for example, name@iem.edu.in).";
      }
      if (isFaculty && auth.validateOfficialFacultyEmail) {
        const domainCheck = auth.validateOfficialFacultyEmail(trimmed);
        if (!domainCheck.ok) return domainCheck.error;
      }
      return "";
    }
    if (field === "password" && authMethod === "password") {
      if (!val) return "Password is required.";
      if (String(val).length < 6) {
        return "Password must be at least 6 characters long.";
      }
      return "";
    }
    if (field === "collegeIdNumber" && isSignUp && !isFaculty) {
      if (!trimmed) return "College ID or Roll Number is required for verification.";
      if (trimmed.length < 2) return "Enter at least 2 characters for your College ID number.";
      if (trimmed.length > 40) return "College ID number must be 40 characters or fewer.";
      return "";
    }
    if (field === "facultyIdNumber" && isSignUp && isFaculty) {
      if (!trimmed) return "Faculty Employee ID is required.";
      if (trimmed.length < 2) return "Enter at least 2 characters for your Faculty Employee ID.";
      if (trimmed.length > 40) return "Faculty Employee ID must be 40 characters or fewer.";
      return "";
    }
    return "";
  }

  function resetEmailLinkState() {
    emailLinkState.step = "entry";
    emailLinkState.resendAvailableAt = 0;
    emailLinkState.previewLink = "";
    if (cooldownTimerId) {
      window.clearInterval(cooldownTimerId);
      cooldownTimerId = 0;
    }
  }

  function getResendWaitSeconds() {
    return Math.max(
      0,
      Math.ceil((emailLinkState.resendAvailableAt - Date.now()) / 1000)
    );
  }

  function formatKb(bytes) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function render() {
    const user = auth.getUser();
    const isCloud = auth.isCloudEnabled ? auth.isCloudEnabled() : false;
    const isFaculty = selectedRole === "faculty";
    const isDeveloper = selectedRole === "developer";
    const facultyCfg = auth.getFacultyConfig
      ? auth.getFacultyConfig()
      : { allowedDomains: ["college.edu"] };
    const allowedDomainText = (facultyCfg.allowedDomains || ["college.edu"])
      .map((d) => `@${d}`)
      .join(", ");
    const roleSuffix = isFaculty
      ? "?role=faculty"
      : isDeveloper
        ? "?role=developer"
        : "";

    const isLinkMode = authMethod === "email_link";
    const isLinkSent = isLinkMode && emailLinkState.step === "sent";
    const isLinkVerifying = isLinkMode && emailLinkState.step === "verifying";
    const isLinkConfirmEmail = isLinkMode && emailLinkState.step === "confirm_email";
    const hideStandardFields = isLinkSent || isLinkVerifying || isLinkConfirmEmail;
    const resendWait = getResendWaitSeconds();

    root.innerHTML = `
      <div class="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-6">
        <div>
          <p class="font-mono text-[11px] uppercase tracking-[0.14em] text-lab">IEDC Hardware Lab · ${isDeveloper ? "Developer Admin Access" : isFaculty ? "Faculty &amp; Mentor Portal" : "Member Access"}</p>
          <h1 class="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            ${
              isDeveloper
                ? "Developer Admin Sign-In"
                : isSignUp
                  ? isFaculty
                    ? "Create your faculty advisor account"
                    : "Create your lab builder account"
                  : isFaculty
                    ? "Faculty sign-in with official email"
                    : "Sign in to your lab workbench"
            }
          </h1>
        </div>

        <nav aria-label="Account access mode" class="inline-flex items-center rounded-lg border border-border bg-secondary/70 p-1">
          <a href="login.html${roleSuffix}" ${!isSignUp ? 'aria-current="page"' : ""} class="inline-flex min-h-[36px] items-center rounded-md px-3.5 text-xs font-medium transition-colors ${!isSignUp ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}">
            Sign In
          </a>
          <a href="signup.html${roleSuffix}" ${isSignUp ? 'aria-current="page"' : ""} class="inline-flex min-h-[36px] items-center rounded-md px-3.5 text-xs font-medium transition-colors ${isSignUp ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}">
            Create Account
          </a>
        </nav>
      </div>

      ${
        user
          ? `
        <div role="status" class="mb-8 flex flex-col gap-2 rounded-xl border border-lab/30 bg-lab-soft/45 p-4">
          <div class="flex items-center gap-2">
            ${ICONS.checkCircle("size-4 text-lab")}
            <span class="font-heading text-sm font-semibold text-foreground">Currently signed in as ${escapeHtml(user.name)} (${escapeHtml(user.accountType === "faculty" ? user.designation || "Faculty" : `${user.department} ’${String(user.batchYear).slice(-2)}`)})</span>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>Your workbench, saved builds, and bench equipment reservations are active in this browser session.</span>
            <div class="flex flex-wrap items-center gap-2">
              <a href="profile.html" class="inline-flex h-8 items-center gap-1.5 rounded-md bg-lab px-3 text-xs font-medium text-white hover:bg-lab/90">
                <span>Open Profile Workbench</span>
                ${ICONS.arrowRight("size-3.5")}
              </a>
              <button type="button" id="auth-signout-btn" class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-muted">
                ${ICONS.logOut("size-3.5")}
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      `
          : ""
      }

      <div class="grid gap-8 lg:grid-cols-12 lg:items-start">
        <section class="rounded-2xl border border-border/90 bg-card p-6 shadow-xs sm:p-8 lg:col-span-7">
          <div class="mb-6 flex flex-col gap-4 border-b border-border/60 pb-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="font-heading text-lg font-semibold text-foreground">
                ${
                  isDeveloper
                    ? "Developer Credentials"
                    : isSignUp
                      ? isFaculty
                        ? "Faculty &amp; Mentor Registration"
                        : "Student Builder Registration"
                      : isFaculty
                        ? "Faculty Credentials"
                        : "Member Credentials"
                }
              </h2>
              <div role="group" aria-label="Account role" class="inline-flex items-center rounded-lg border border-border bg-secondary p-1">
                <button type="button" id="role-student-btn" aria-pressed="${selectedRole === "student" ? "true" : "false"}" class="inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-xs font-medium transition-colors ${selectedRole === "student" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"}">
                  Student
                </button>
                <button type="button" id="role-faculty-btn" aria-pressed="${isFaculty ? "true" : "false"}" class="inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-xs font-medium transition-colors ${isFaculty ? "bg-card text-lab shadow-2xs" : "text-muted-foreground hover:text-foreground"}">
                  Faculty
                </button>
                <button type="button" id="role-developer-btn" aria-pressed="${isDeveloper ? "true" : "false"}" class="inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-xs font-medium transition-colors ${isDeveloper ? "bg-card text-copper shadow-2xs" : "text-muted-foreground hover:text-foreground"}">
                  Developer
                </button>
              </div>
            </div>

            ${
              isDeveloper
                ? `
              <div class="flex items-start gap-2.5 rounded-lg border border-copper/35 bg-copper-soft p-3 text-xs">
                ${ICONS.shieldCheck("mt-0.5 size-4 shrink-0 text-copper")}
                <div>
                  <p class="font-semibold text-foreground">Fixed Developer Admin Account</p>
                  <p class="mt-0.5 text-muted-foreground">
                    Sign in with developer name <strong class="font-mono text-foreground">${escapeHtml(DEV_FIXED_NAME)}</strong> and your fixed developer password (no email required).
                  </p>
                </div>
              </div>
            `
                : isFaculty
                  ? `
              <div class="flex items-start gap-2.5 rounded-lg border border-lab/30 bg-lab-soft/45 p-3 text-xs">
                ${ICONS.shieldCheck("mt-0.5 size-4 shrink-0 text-lab")}
                <div>
                  <p class="font-semibold text-foreground">Official Faculty Email Required</p>
                  <p class="mt-0.5 text-muted-foreground">
                    Use your institutional faculty email (<code class="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] text-foreground">${escapeHtml(allowedDomainText)}</code>). Personal Gmail/Yahoo addresses are rejected (except authorized Developer Admin accounts).
                  </p>
                </div>
              </div>
            `
                  : `<p class="text-xs text-muted-foreground">Fields marked * are required.</p>`
            }
          </div>

          <div id="auth-live-status" class="sr-only" aria-live="polite"></div>

          ${
            formError
              ? `
            <div role="alert" class="mb-6 flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-sm text-destructive">
              ${ICONS.alertCircle("mt-0.5 size-4 shrink-0")}
              <div>
                <p class="font-semibold">Unable to authenticate</p>
                <p class="text-xs">${escapeHtml(formError)}</p>
              </div>
            </div>
          `
              : ""
          }

          ${
            isSignUp && isDeveloper
              ? `
            <div class="rounded-xl border border-copper/35 bg-copper-soft/50 p-5 text-sm">
              <p class="font-heading font-semibold text-foreground">Developer account is pre-configured</p>
              <p class="mt-1 text-xs text-muted-foreground">
                The Developer Admin account (<strong class="font-mono text-foreground">${escapeHtml(DEV_FIXED_NAME)}</strong>) does not need separate registration. Use the Developer Sign-In tab with your name and fixed password.
              </p>
              <a href="login.html?role=developer" class="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                <span>Go to Developer Sign-In</span>
                ${ICONS.arrowRight("size-3.5")}
              </a>
            </div>
          `
              : `
          <form id="auth-form" novalidate class="space-y-5">
            ${
              isSignUp && !hideStandardFields
                ? `
              <div class="space-y-1.5">
                <label for="full-name" class="block text-sm font-medium text-foreground">Full Name <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="full-name" name="fullName" type="text" autocomplete="name" required value="${escapeHtml(draft.name)}" placeholder="${isFaculty ? "Enter full faculty name" : "Enter full student name"}" class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p id="err-name" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <label for="department" class="block text-sm font-medium text-foreground">Department <span aria-hidden="true" class="text-copper">*</span></label>
                  <select id="department" name="department" class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                    ${DEPARTMENTS.map((d) => `<option value="${escapeHtml(d)}" ${d === draft.department ? "selected" : ""}>${escapeHtml(d)}</option>`).join("")}
                  </select>
                </div>
                ${
                  isFaculty
                    ? `
                  <div class="space-y-1.5">
                    <label for="designation" class="block text-sm font-medium text-foreground">Designation <span aria-hidden="true" class="text-copper">*</span></label>
                    <select id="designation" name="designation" class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                      ${FACULTY_DESIGNATIONS.map((role) => `<option value="${escapeHtml(role)}" ${role === draft.designation ? "selected" : ""}>${escapeHtml(role)}</option>`).join("")}
                    </select>
                  </div>
                `
                    : `
                  <div class="space-y-1.5">
                    <label for="batch-year" class="block text-sm font-medium text-foreground">Graduation Batch <span aria-hidden="true" class="text-copper">*</span></label>
                    <select id="batch-year" name="batchYear" class="h-11 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                      ${BATCH_YEARS.map((y) => `<option value="${y}" ${String(y) === String(draft.batchYear) ? "selected" : ""}>Batch ${y}</option>`).join("")}
                    </select>
                  </div>
                `
                }
              </div>
            `
                : ""
            }

            ${
              isLinkVerifying
                ? `
              <div role="status" class="flex items-center gap-3 rounded-xl border border-lab/30 bg-lab-soft/35 p-5 text-sm">
                ${ICONS.shieldCheck("size-5 shrink-0 text-lab")}
                <div>
                  <p class="font-heading font-semibold text-foreground">Verifying your email link…</p>
                  <p class="mt-0.5 text-xs text-muted-foreground">Completing Supabase Authentication for ${escapeHtml(draft.email || "your account")}.</p>
                </div>
              </div>
            `
                : isLinkConfirmEmail
                  ? `
              <div class="space-y-3 rounded-xl border border-lab/30 bg-lab-soft/35 p-4 sm:p-5">
                <div>
                  <p class="font-mono text-[11px] uppercase tracking-[0.12em] text-lab">Confirm Email Address</p>
                  <p class="mt-1 text-sm font-semibold text-foreground">Finish signing in from this device</p>
                  <p class="mt-0.5 text-xs text-muted-foreground">
                    Because this link was opened in a different browser or session, re-enter the email address where you received the link to complete verification.
                  </p>
                </div>
                <div class="space-y-1.5">
                  <label for="email" class="block text-sm font-medium text-foreground">${isFaculty ? "Official Faculty Email" : "College Email"} <span aria-hidden="true" class="text-copper">*</span></label>
                  <input id="email" name="email" type="email" autocomplete="username" spellcheck="false" required value="${escapeHtml(draft.email)}" placeholder="${isFaculty ? `faculty@${escapeHtml((facultyCfg.allowedDomains || ["college.edu"])[0])}` : "student@college.edu"}" class="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                  <p id="err-email" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                </div>
              </div>
            `
                  : isLinkSent
                    ? `
              <div class="space-y-4 rounded-xl border border-lab/30 bg-lab-soft/35 p-4 sm:p-5">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="font-mono text-[11px] uppercase tracking-[0.12em] text-lab">Verification Link Sent</p>
                    <p class="mt-1 text-sm font-semibold text-foreground">
                      Check <span class="font-mono text-lab">${escapeHtml(draft.email)}</span>
                    </p>
                    <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Open the email from Firebase Authentication and click the verification link to ${isSignUp ? "verify your email and create your workbench profile" : "sign in directly to your workbench"}.
                    </p>
                  </div>
                  <button type="button" id="link-change-email-btn" class="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:border-lab/40 hover:text-lab">
                    Change Email
                  </button>
                </div>

                ${
                  emailLinkState.previewLink
                    ? `
                  <div role="status" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-copper/30 bg-copper-soft px-3 py-2.5 text-xs">
                    <span class="font-medium text-foreground">Local preview mode (Supabase disabled):</span>
                    <a href="${escapeHtml(emailLinkState.previewLink)}" class="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 font-medium text-primary-foreground hover:bg-lab">
                      <span>Simulate Clicking Email Link</span>
                      ${ICONS.arrowRight("size-3.5")}
                    </a>
                  </div>
                `
                    : ""
                }

                <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs">
                  <span class="text-muted-foreground">Didn&rsquo;t receive it? Check spam or resend.</span>
                  <button
                    type="button"
                    id="link-resend-btn"
                    ${resendWait > 0 || isSubmitting ? "disabled" : ""}
                    class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 font-mono text-xs font-medium text-lab transition-colors hover:border-lab/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    ${resendWait > 0 ? `Resend in ${resendWait}s` : "Resend Email Link"}
                  </button>
                </div>
              </div>
            `
                    : isDeveloper
                      ? `
              <div class="space-y-1.5">
                <label for="dev-name" class="block text-sm font-medium text-foreground">Developer Name <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="dev-name" name="devName" type="text" required autocomplete="username" value="${escapeHtml(draft.devName !== undefined ? draft.devName : DEV_FIXED_NAME)}" placeholder="subhradeep" class="h-11 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p id="err-dev-name" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                <p class="text-xs text-muted-foreground">No email required. Enter developer name <span class="font-mono text-foreground">subhradeep</span> and password below.</p>
              </div>
            `
                      : `
              <div class="space-y-1.5">
                <label for="email" class="block text-sm font-medium text-foreground">${isFaculty ? "Official Faculty Email" : "College Email"} <span aria-hidden="true" class="text-copper">*</span></label>
                <input id="email" name="email" type="email" autocomplete="username" spellcheck="false" required value="${escapeHtml(draft.email)}" placeholder="${isFaculty ? `faculty@${escapeHtml((facultyCfg.allowedDomains || ["college.edu"])[0])}` : "student@college.edu"}" class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <p id="err-email" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                <p id="hint-email" class="text-xs text-muted-foreground">
                  ${
                    isFaculty
                      ? `Accepted official faculty domains: ${escapeHtml(allowedDomainText)}.`
                      : isLinkMode
                        ? "We will send a free Firebase sign-in & verification link to this email."
                        : isSignUp
                          ? "Used for bench reservation confirmations and lab peer reviews."
                          : "Enter your registered campus email to sign in."
                  }
                </p>
              </div>
            `
            }

            ${
              !isLinkMode
                ? `
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <label for="password" class="block text-sm font-medium text-foreground">Password <span aria-hidden="true" class="text-copper">*</span></label>
                ${
                  !isSignUp
                    ? `<button type="button" id="forgot-pw-btn" aria-expanded="${showRecoveryHint ? "true" : "false"}" class="cursor-pointer rounded-xs px-1 text-xs font-medium text-lab underline-offset-4 hover:underline">Forgot password?</button>`
                    : ""
                }
              </div>

              <div class="relative">
                <input id="password" name="password" type="${showPassword ? "text" : "password"}" autocomplete="${isSignUp ? "new-password" : "current-password"}" required minlength="6" placeholder="${isSignUp ? "Minimum 6 characters" : "Enter your password"}" class="h-11 w-full rounded-lg border border-input bg-background pr-20 pl-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                <button type="button" id="toggle-pw-btn" aria-pressed="${showPassword ? "true" : "false"}" aria-label="${showPassword ? "Hide password" : "Show password"}" class="absolute top-1 right-1 inline-flex h-9 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground">
                  ${showPassword ? ICONS.eyeOff("size-3.5") : ICONS.eye("size-3.5")}
                  <span>${showPassword ? "Hide" : "Show"}</span>
                </button>
              </div>
              <p id="err-password" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
              <p id="hint-password" class="text-xs text-muted-foreground">
                ${
                  isSignUp
                    ? "At least 6 characters. Password managers and paste are enabled."
                    : "Enter the password you registered for your lab pass."
                }
              </p>

              ${
                !isSignUp && showRecoveryHint
                  ? `
                <div class="mt-2 flex items-start gap-2.5 rounded-lg border border-border bg-secondary/50 p-3 text-xs">
                  ${ICONS.keyRound("mt-0.5 size-4 shrink-0 text-lab")}
                  <div class="space-y-2">
                    <p class="font-semibold text-foreground">${isCloud ? "Reset Account Password" : "Lab Account Password Help"}</p>
                    <p class="text-muted-foreground">
                      ${
                        isCloud
                          ? "Enter your college email above and click below to send a Supabase password reset link."
                          : 'Use your registered lab password, or email <a href="mailto:iedc-hardware@college.edu" class="font-medium text-lab underline">iedc-hardware@college.edu</a> for makerspace credential assistance.'
                      }
                    </p>
                    ${
                      isCloud
                        ? `<button type="button" id="send-reset-btn" class="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted">Send Reset Email</button>`
                        : ""
                    }
                    ${
                      resetNotice
                        ? `<p class="font-medium text-lab">${escapeHtml(resetNotice)}</p>`
                        : ""
                    }
                  </div>
                </div>
              `
                  : ""
              }
            </div>
            `
                : ""
            }

            ${
              isSignUp && !hideStandardFields
                ? `
              <div class="space-y-1.5">
                <label for="hardware-focus" class="block text-sm font-medium text-foreground">
                  ${isFaculty ? "Research / Lab Advisory Focus" : "Primary Hardware Focus"} <span class="text-xs font-normal text-muted-foreground">(Optional)</span>
                </label>
                <input id="hardware-focus" name="focus" type="text" value="${escapeHtml(draft.focus)}" placeholder="${isFaculty ? "e.g. Embedded control, RF telemetry, power safety sign-offs" : "e.g. STM32 motor control, KiCad 4-layer PCBs, FPGA DSP"}" class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
              </div>

              ${
                isFaculty
                  ? `
                <div class="space-y-1.5 rounded-xl border border-border bg-background p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      ${ICONS.shieldCheck("size-4 shrink-0 text-lab")}
                      <span class="font-heading text-sm font-semibold text-foreground">Faculty Credentials</span>
                    </div>
                    <span class="rounded bg-lab-soft px-2 py-0.5 font-mono text-[10px] font-medium text-lab">Email Verified</span>
                  </div>
                  <p class="text-xs leading-relaxed text-muted-foreground">
                    Faculty accounts are verified via your official institutional email address—no student ID card upload is needed.
                  </p>
                  <div class="space-y-1.5 pt-1">
                    <label for="faculty-id-number" class="block text-sm font-medium text-foreground">Faculty Employee ID <span aria-hidden="true" class="text-copper">*</span></label>
                    <input id="faculty-id-number" name="facultyIdNumber" type="text" required maxlength="40" value="${escapeHtml(draft.facultyIdNumber)}" placeholder="e.g. FAC-ECE-014" class="id-number-input h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                    <p id="err-faculty-id" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                  </div>
                </div>
              `
                  : `
                <div class="space-y-3 rounded-xl border border-border bg-background p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      ${ICONS.shieldCheck("size-4 shrink-0 text-lab")}
                      <span class="font-heading text-sm font-semibold text-foreground">Student College ID Verification</span>
                    </div>
                    <span class="rounded bg-copper-soft px-2 py-0.5 font-mono text-[10px] font-medium text-copper">Required</span>
                  </div>
                  <p class="text-xs leading-relaxed text-muted-foreground">
                    Upload a clear photo of your valid college ID card so lab coordinators can verify campus enrollment before approving bench access.
                  </p>

                  <div class="space-y-1.5">
                    <label for="college-id-number" class="block text-sm font-medium text-foreground">College ID / Roll Number <span aria-hidden="true" class="text-copper">*</span></label>
                    <input id="college-id-number" name="collegeIdNumber" type="text" required maxlength="40" value="${escapeHtml(draft.collegeIdNumber)}" placeholder="e.g. CED23EC042" class="id-number-input h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                    <p id="err-college-id" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                  </div>

                  <div class="space-y-1.5">
                    <span class="block text-sm font-medium text-foreground">College ID Card Photo <span aria-hidden="true" class="text-copper">*</span></span>
                    <input id="id-card-file" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" />
                    <div id="id-upload-region"></div>
                    <p id="err-id-image" class="hidden items-center gap-1.5 text-xs font-medium text-destructive"></p>
                  </div>
                </div>
              `
              }
            `
                : ""
            }

            ${
              !isLinkSent && !isLinkVerifying
                ? `
            <div class="space-y-2.5 pt-2">
              <button type="submit" ${isSubmitting ? "disabled" : ""} class="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-lab disabled:opacity-60">
                ${
                  isSubmitting
                    ? `<span>${
                        isLinkMode
                          ? isLinkConfirmEmail
                            ? "Completing Verification…"
                            : "Sending Verification Link…"
                          : isSignUp
                            ? "Creating Account…"
                            : "Signing In…"
                      }</span>`
                    : isLinkMode
                      ? isLinkConfirmEmail
                        ? `<span>Complete Verification &amp; Sign In</span>${ICONS.arrowRight("size-4")}`
                        : `<span>${isFaculty ? "Send Faculty Verification Link" : "Send Verification Email Link"}</span>${ICONS.arrowRight("size-4")}`
                      : isDeveloper
                        ? `<span>Sign In as Developer Admin</span>${ICONS.arrowRight("size-4")}`
                        : isSignUp
                          ? `<span>${isFaculty ? "Create Faculty Account &amp; Verify Email" : "Create Account &amp; Open Workbench"}</span>`
                          : `<span>${isFaculty ? "Sign In with Official Faculty Email" : "Sign In to Lab Workbench"}</span>${ICONS.arrowRight("size-4")}`
                }
              </button>
              ${
                isCloud
                  ? `
                <button type="button" id="google-signin-btn" ${isSubmitting ? "disabled" : ""} class="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60">
                  ${ICONS.shieldCheck("size-4 text-lab")}
                  <span>${isFaculty ? "Continue with Official Google Workspace" : "Continue with Google"}</span>
                </button>
              `
                  : ""
              }
            </div>
            `
                : ""
            }
          </form>
          `
          }

          <div class="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-5 text-xs text-muted-foreground">
            <span>
              ${
                isSignUp
                  ? `Already registered in the IEDC lab? <a href="login.html${roleSuffix}" class="font-medium text-lab underline underline-offset-4 hover:text-foreground">Sign in here</a>.`
                  : `New ${isFaculty ? "faculty mentor" : "student builder"} joining the lab? <a href="signup.html${roleSuffix}" class="font-medium text-lab underline underline-offset-4 hover:text-foreground">Create a ${isFaculty ? "faculty" : "lab"} account</a>.`
              }
            </span>
          </div>
        </section>

        <aside aria-label="Lab workbench features and database status" class="space-y-6 lg:col-span-5">
          ${
            isCloud
              ? `
            <div class="rounded-2xl border border-lab/30 bg-lab-soft/45 p-6">
              <div class="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lab">
                ${ICONS.shieldCheck("size-4")}
                <span>Cloud Supabase + Auth Active</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
                Student accounts, saved reference builds, and project submissions are synced in your Supabase PostgreSQL database.
              </p>
            </div>
          `
              : `
            <div class="rounded-2xl border border-border/90 bg-secondary/45 p-6">
              <div class="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lab">
                ${ICONS.shieldCheck("size-4")}
                <span>Local Lab Workbench Mode</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
                Create a student or faculty account on the left, or configure Supabase credentials in <code class="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] text-foreground">js/supabase-config.js</code> to sync registrations and project dossiers in Supabase.
              </p>
            </div>
          `
          }

          <div class="rounded-2xl border border-border/90 bg-card p-6">
            <h3 class="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">What a Lab Account Unlocks</h3>
            <ul class="mt-4 space-y-3 text-sm text-foreground">
              <li class="flex items-start gap-3">
                <span class="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-lab-soft text-lab">${ICONS.wrench("size-3.5")}</span>
                <div>
                  <p class="font-medium">2-Hour Bench Equipment Reservations</p>
                  <p class="text-xs text-muted-foreground">Book 4-channel oscilloscopes, SMD hot-air rework stations, or Bambu X1E printers.</p>
                </div>
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-copper-soft text-copper">${ICONS.cpu("size-3.5")}</span>
                <div>
                  <p class="font-medium">Live Prototype Dossier Submissions</p>
                  <p class="text-xs text-muted-foreground">Publish student builds directly into the Works Archive alongside verified BOM specs.</p>
                </div>
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-foreground">${ICONS.checkCircle("size-3.5")}</span>
                <div>
                  <p class="font-medium">Pinned Reference Builds</p>
                  <p class="text-xs text-muted-foreground">Bookmark schematics, PCB stackups, and BOMs from prior student cohorts in one place.</p>
                </div>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    `;

    const roleStudentBtn = document.getElementById("role-student-btn");
    const roleFacultyBtn = document.getElementById("role-faculty-btn");
    const roleDeveloperBtn = document.getElementById("role-developer-btn");
    const methodLinkBtn = document.getElementById("method-link-btn");
    const methodPwBtn = document.getElementById("method-pw-btn");

    function syncDraftInputs() {
      const formNode = document.getElementById("auth-form");
      if (!formNode) return;
      const fd = new FormData(formNode);
      if (fd.has("fullName")) draft.name = String(fd.get("fullName") || "");
      if (fd.has("email")) draft.email = String(fd.get("email") || "");
      if (fd.has("department")) draft.department = String(fd.get("department") || "ECE");
      if (fd.has("batchYear")) draft.batchYear = String(fd.get("batchYear") || "2027");
      if (fd.has("focus")) draft.focus = String(fd.get("focus") || "");
      if (fd.has("collegeIdNumber")) draft.collegeIdNumber = String(fd.get("collegeIdNumber") || "");
      if (fd.has("designation")) draft.designation = String(fd.get("designation") || "Faculty Advisor");
      if (fd.has("facultyIdNumber")) draft.facultyIdNumber = String(fd.get("facultyIdNumber") || "");
    }

    function switchRole(nextRole) {
      if (selectedRole === nextRole) return;
      syncDraftInputs();
      selectedRole = nextRole;
      formError = "";
      resetEmailLinkState();
      try {
        const nextUrl =
          nextRole === "faculty"
            ? `${window.location.pathname}?role=faculty`
            : nextRole === "developer"
              ? `${window.location.pathname}?role=developer`
              : window.location.pathname;
        window.history.replaceState(null, "", nextUrl);
      } catch {
        // Ignore
      }
      render();
    }

    function switchMethod(nextMethod) {
      if (authMethod === nextMethod) return;
      syncDraftInputs();
      authMethod = nextMethod;
      formError = "";
      resetEmailLinkState();
      render();
    }

    if (roleStudentBtn) roleStudentBtn.addEventListener("click", () => switchRole("student"));
    if (roleFacultyBtn) roleFacultyBtn.addEventListener("click", () => switchRole("faculty"));
    if (roleDeveloperBtn) roleDeveloperBtn.addEventListener("click", () => switchRole("developer"));
    if (methodLinkBtn) methodLinkBtn.addEventListener("click", () => switchMethod("email_link"));
    if (methodPwBtn) methodPwBtn.addEventListener("click", () => switchMethod("password"));

    const signOutBtn = document.getElementById("auth-signout-btn");
    if (signOutBtn) {
      signOutBtn.addEventListener("click", async () => {
        await auth.signOut();
        renderHeader(null);
        render();
      });
    }

    const forgotBtn = document.getElementById("forgot-pw-btn");
    if (forgotBtn) {
      forgotBtn.addEventListener("click", () => {
        showRecoveryHint = !showRecoveryHint;
        resetNotice = "";
        render();
      });
    }

    const sendResetBtn = document.getElementById("send-reset-btn");
    if (sendResetBtn) {
      sendResetBtn.addEventListener("click", async () => {
        const emailInput = document.getElementById("email");
        const res = await auth.sendPasswordReset(
          emailInput ? emailInput.value : ""
        );
        if (res.ok) {
          formError = "";
          resetNotice = res.message;
        } else {
          formError = res.error;
        }
        render();
      });
    }

    const googleBtn = document.getElementById("google-signin-btn");
    if (googleBtn) {
      googleBtn.addEventListener("click", async () => {
        if (isSubmitting) return;
        formError = "";
        isSubmitting = true;
        render();
        const res = await auth.signInWithGoogle({ expectedRole: selectedRole });
        if (res.ok) {
          if (!res.redirecting) {
            isSubmitting = false;
            window.location.href =
              selectedRole === "developer" ? "admin.html" : "profile.html";
          }
        } else {
          isSubmitting = false;
          formError = res.error;
          render();
        }
      });
    }

    const togglePwBtn = document.getElementById("toggle-pw-btn");
    const pwInput = document.getElementById("password");
    if (togglePwBtn && pwInput) {
      togglePwBtn.addEventListener("click", () => {
        showPassword = !showPassword;
        pwInput.type = showPassword ? "text" : "password";
        togglePwBtn.setAttribute("aria-pressed", showPassword ? "true" : "false");
        togglePwBtn.setAttribute(
          "aria-label",
          showPassword ? "Hide password" : "Show password"
        );
        togglePwBtn.innerHTML = `${
          showPassword ? ICONS.eyeOff("size-3.5") : ICONS.eye("size-3.5")
        }<span>${showPassword ? "Hide" : "Show"}</span>`;
      });
    }

    const formEl = document.getElementById("auth-form");
    const emailEl = document.getElementById("email");
    const nameEl = document.getElementById("full-name");
    const collegeIdEl = document.getElementById("college-id-number");
    const facultyIdEl = document.getElementById("faculty-id-number");
    const idFileEl = document.getElementById("id-card-file");
    const idUploadRegion = document.getElementById("id-upload-region");
    const liveStatus = document.getElementById("auth-live-status");

    function showFieldError(id, inputEl, msg) {
      const errEl = document.getElementById(id);
      if (!errEl) return;
      if (msg) {
        errEl.innerHTML = `${ICONS.alertCircle("size-3.5 shrink-0")}<span>${escapeHtml(msg)}</span>`;
        errEl.classList.remove("hidden");
        errEl.classList.add("flex");
        if (inputEl) inputEl.classList.add("border-destructive");
      } else {
        errEl.classList.add("hidden");
        errEl.classList.remove("flex");
        if (inputEl) inputEl.classList.remove("border-destructive");
      }
    }

    async function handleIdFileSelection(file) {
      if (!file) return;
      idUploadError = "";
      isProcessingId = true;
      renderIdUploadBox();

      const res = await auth.compressIdCardImage(file);
      isProcessingId = false;

      if (!res.ok) {
        idUploadError = res.error || "Unable to read ID card image.";
        idCardState.dataUrl = "";
        idCardState.fileName = "";
        idCardState.width = 0;
        idCardState.height = 0;
        idCardState.byteSize = 0;
        showFieldError("err-id-image", null, idUploadError);
      } else {
        idCardState.dataUrl = res.dataUrl;
        idCardState.fileName = file.name || "college-id.jpg";
        idCardState.width = res.width;
        idCardState.height = res.height;
        idCardState.byteSize = res.byteSize;
        showFieldError("err-id-image", null, "");
        if (liveStatus) {
          liveStatus.textContent = "College ID card photo uploaded and optimized.";
        }
      }
      renderIdUploadBox();
    }

    function renderIdUploadBox() {
      if (!idUploadRegion) return;

      if (isProcessingId) {
        idUploadRegion.innerHTML = `
          <div class="id-upload-loading flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-lab/40 bg-lab-soft/40 text-center text-xs text-lab">
            <span class="font-medium">Optimizing ID card image for upload…</span>
          </div>
        `;
        return;
      }

      if (idCardState.dataUrl) {
        idUploadRegion.innerHTML = `
          <div class="overflow-hidden rounded-lg border border-lab/40 bg-card shadow-2xs">
            <div class="flex items-center justify-center bg-muted p-3">
              <img src="${escapeHtml(idCardState.dataUrl)}" alt="Uploaded college ID card preview" class="id-card-preview-img rounded-sm border border-border bg-white" />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2.5 text-xs">
              <div class="min-w-0">
                <p class="truncate font-medium text-foreground">${escapeHtml(idCardState.fileName)}</p>
                <p class="font-mono text-[11px] text-lab">${idCardState.width}×${idCardState.height}px · ${formatKb(idCardState.byteSize)} · Ready</p>
              </div>
              <div class="flex items-center gap-2">
                <label for="id-card-file" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted">
                  Replace
                </label>
                <button type="button" id="id-card-remove" class="inline-flex h-8 cursor-pointer items-center rounded-sm border border-border bg-background px-2.5 text-xs font-medium text-destructive hover:bg-muted">
                  Remove
                </button>
              </div>
            </div>
          </div>
        `;
        const removeBtn = document.getElementById("id-card-remove");
        if (removeBtn) {
          removeBtn.addEventListener("click", () => {
            idCardState.dataUrl = "";
            idCardState.fileName = "";
            idCardState.width = 0;
            idCardState.height = 0;
            idCardState.byteSize = 0;
            if (idFileEl) idFileEl.value = "";
            renderIdUploadBox();
          });
        }
        return;
      }

      idUploadRegion.innerHTML = `
        <label
          id="id-dropzone"
          for="id-card-file"
          class="id-dropzone flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-card text-center transition-colors"
        >
          <span class="inline-flex size-9 items-center justify-center rounded-md bg-lab-soft text-lab">
            ${ICONS.plusCircle("size-4")}
          </span>
          <div>
            <p class="text-xs font-medium text-foreground">Tap to upload or drag &amp; drop your College ID card</p>
            <p class="mt-0.5 text-[11px] text-muted-foreground">JPG, PNG, or WebP · Auto-compressed for fast verification</p>
          </div>
        </label>
      `;

      const dropzone = document.getElementById("id-dropzone");
      if (dropzone) {
        dropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
          dropzone.classList.add("is-dragover");
        });
        dropzone.addEventListener("dragleave", () => {
          dropzone.classList.remove("is-dragover");
        });
        dropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          dropzone.classList.remove("is-dragover");
          const dropped = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (dropped) handleIdFileSelection(dropped);
        });
      }
    }

    if (idFileEl) {
      idFileEl.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) handleIdFileSelection(file);
      });
    }

    if (isSignUp && !isFaculty && !hideStandardFields && idUploadRegion) {
      renderIdUploadBox();
    }

    function startResendCooldownTimer() {
      if (cooldownTimerId) {
        window.clearInterval(cooldownTimerId);
        cooldownTimerId = 0;
      }
      const resendBtn = document.getElementById("link-resend-btn");
      if (!resendBtn) return;

      const updateBtn = () => {
        const wait = getResendWaitSeconds();
        if (wait > 0) {
          resendBtn.disabled = true;
          resendBtn.textContent = `Resend in ${wait}s`;
        } else {
          resendBtn.disabled = isSubmitting;
          resendBtn.textContent = "Resend Email Link";
          if (cooldownTimerId) {
            window.clearInterval(cooldownTimerId);
            cooldownTimerId = 0;
          }
        }
      };

      updateBtn();
      if (getResendWaitSeconds() > 0) {
        cooldownTimerId = window.setInterval(updateBtn, 1000);
      }
    }

    if (isLinkSent) {
      startResendCooldownTimer();
      const changeEmailBtn = document.getElementById("link-change-email-btn");
      if (changeEmailBtn) {
        changeEmailBtn.addEventListener("click", () => {
          formError = "";
          resetEmailLinkState();
          render();
        });
      }

      const resendBtn = document.getElementById("link-resend-btn");
      if (resendBtn) {
        resendBtn.addEventListener("click", async () => {
          if (isSubmitting || getResendWaitSeconds() > 0) return;
          formError = "";
          isSubmitting = true;
          render();

          const res = await auth.sendEmailSignInLink({
            email: draft.email,
            role: selectedRole,
            mode,
            profileInput: {
              accountType: selectedRole,
              name: draft.name,
              email: draft.email,
              department: draft.department,
              batchYear:
                selectedRole === "faculty" ? 2024 : Number(draft.batchYear),
              designation: draft.designation,
              facultyIdNumber: draft.facultyIdNumber,
              focus: draft.focus,
              collegeIdNumber: draft.collegeIdNumber,
              idCardImage: idCardState.dataUrl,
            },
          });
          isSubmitting = false;

          if (!res.ok) {
            formError = res.error;
            render();
            return;
          }

          emailLinkState.resendAvailableAt =
            Date.now() + (res.cooldownMs || 30000);
          emailLinkState.previewLink = res.previewLink || "";
          render();
        });
      }
    }

    if (formEl) {
      formEl.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSubmitting || isProcessingId || isLinkSent || isLinkVerifying) return;
        formError = "";

        if (isLinkConfirmEmail) {
          const emailErr = validateField("email", emailEl && emailEl.value);
          showFieldError("err-email", emailEl, emailErr);
          if (emailErr && emailEl) {
            if (liveStatus) liveStatus.textContent = emailErr;
            emailEl.focus();
            return;
          }
          draft.email = String(emailEl ? emailEl.value : "").trim();
          isSubmitting = true;
          render();

          const res = await auth.completeEmailSignInLink({
            email: draft.email,
            role: selectedRole,
            mode,
            url: window.location.href,
          });
          isSubmitting = false;

          if (!res.ok) {
            formError = res.error;
            render();
            return;
          }

          window.location.href =
          selectedRole === "developer" ? "admin.html" : "profile.html";
          return;
        }

        const nameErr = isSignUp ? validateField("name", nameEl && nameEl.value) : "";
        const collegeIdErr =
          isSignUp && !isFaculty
            ? validateField("collegeIdNumber", collegeIdEl && collegeIdEl.value)
            : "";
        const facultyIdErr =
          isSignUp && isFaculty
            ? validateField("facultyIdNumber", facultyIdEl && facultyIdEl.value)
            : "";
        const idImageErr =
          isSignUp && !isFaculty && !idCardState.dataUrl
            ? idUploadError || "Upload a clear photo of your college ID card."
            : "";
        const devNameEl = document.getElementById("dev-name");
        const devNameErr =
          isDeveloper && !isSignUp && !String((devNameEl && devNameEl.value) || "").trim()
            ? "Enter the developer name."
            : "";
        const emailErr = isDeveloper ? "" : validateField("email", emailEl && emailEl.value);
        const pwErr = !isLinkMode
          ? validateField("password", pwInput && pwInput.value)
          : "";

        if (isSignUp) {
          showFieldError("err-name", nameEl, nameErr);
          if (!isFaculty) {
            showFieldError("err-college-id", collegeIdEl, collegeIdErr);
            showFieldError("err-id-image", null, idImageErr);
          } else {
            showFieldError("err-faculty-id", facultyIdEl, facultyIdErr);
          }
        }
        if (isDeveloper && !isSignUp) {
          showFieldError("err-dev-name", devNameEl, devNameErr);
        } else {
          showFieldError("err-email", emailEl, emailErr);
        }
        if (!isLinkMode) {
          showFieldError("err-password", pwInput, pwErr);
        }

        if (nameErr && nameEl) {
          if (liveStatus) liveStatus.textContent = nameErr;
          nameEl.focus();
          return;
        }
        if (devNameErr && devNameEl) {
          if (liveStatus) liveStatus.textContent = devNameErr;
          devNameEl.focus();
          return;
        }
        if (emailErr && emailEl) {
          if (liveStatus) liveStatus.textContent = emailErr;
          emailEl.focus();
          return;
        }
        if (!isLinkMode && pwErr && pwInput) {
          if (liveStatus) liveStatus.textContent = pwErr;
          pwInput.focus();
          return;
        }
        if (facultyIdErr && facultyIdEl) {
          if (liveStatus) liveStatus.textContent = facultyIdErr;
          facultyIdEl.focus();
          return;
        }
        if (collegeIdErr && collegeIdEl) {
          if (liveStatus) liveStatus.textContent = collegeIdErr;
          collegeIdEl.focus();
          return;
        }
        if (idImageErr) {
          if (liveStatus) liveStatus.textContent = idImageErr;
          const dz = document.getElementById("id-dropzone");
          if (dz) dz.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }

        syncDraftInputs();

        if (isLinkMode) {
          isSubmitting = true;
          render();

          const sendRes = await auth.sendEmailSignInLink({
            email: draft.email,
            role: selectedRole,
            mode,
            profileInput: {
              accountType: selectedRole,
              name: draft.name,
              email: draft.email,
              department: draft.department,
              batchYear:
                selectedRole === "faculty" ? 2024 : Number(draft.batchYear),
              designation: draft.designation,
              facultyIdNumber: draft.facultyIdNumber,
              focus: draft.focus,
              collegeIdNumber: draft.collegeIdNumber,
              idCardImage: idCardState.dataUrl,
            },
          });
          isSubmitting = false;

          if (!sendRes.ok) {
            formError = sendRes.error;
            render();
            return;
          }

          emailLinkState.step = "sent";
          emailLinkState.resendAvailableAt =
            Date.now() + (sendRes.cooldownMs || 30000);
          emailLinkState.previewLink = sendRes.previewLink || "";
          render();
          return;
        }

        const fd = new FormData(formEl);
        const submitPayload = isSignUp
          ? {
              accountType: selectedRole,
              name: fd.get("fullName"),
              email: fd.get("email"),
              password: fd.get("password"),
              department: fd.get("department"),
              batchYear:
                selectedRole === "faculty" ? 2024 : Number(fd.get("batchYear")),
              designation: fd.get("designation"),
              facultyIdNumber: fd.get("facultyIdNumber"),
              focus: fd.get("focus"),
              collegeIdNumber: fd.get("collegeIdNumber"),
              idCardImage: idCardState.dataUrl,
            }
          : { email: fd.get("email") || "", password: fd.get("password"), devName: fd.get("devName") || "" };

        isSubmitting = true;
        render();

        const result = isSignUp
          ? await auth.signUp(submitPayload)
          : await auth.signIn(submitPayload.email, submitPayload.password, {
              role: selectedRole,
              devName: submitPayload.devName,
            });

        isSubmitting = false;

        if (!result.ok) {
          formError = result.error;
          render();
          return;
        }
        if (result.needsEmailConfirmation) {
          resetNotice =
            result.message ||
            "Account created! Check your inbox to confirm your email, then sign in.";
          render();
          return;
        }
        window.location.href =
          selectedRole === "developer" ? "admin.html" : "profile.html";
      });
    }
  }

  async function handleIncomingEmailLink() {
    if (typeof auth.isEmailSignInLink !== "function") return;
    const incoming = await auth.isEmailSignInLink(window.location.href);
    if (!incoming) return;

    authMethod = "email_link";
    const pending = auth.getPendingEmailLinkState
      ? auth.getPendingEmailLinkState()
      : null;

    if (pending && pending.role === "faculty") {
      selectedRole = "faculty";
    }

    if (!pending || !pending.email) {
      emailLinkState.step = "confirm_email";
      render();
      return;
    }

    draft.email = pending.email;
    emailLinkState.step = "verifying";
    isSubmitting = true;
    render();

    const res = await auth.completeEmailSignInLink({
      email: pending.email,
      role: selectedRole,
      mode: pending.mode || mode,
      url: window.location.href,
    });
    isSubmitting = false;

    if (res.ok) {
      window.location.href = "profile.html";
      return;
    }

    if (res.needsEmail) {
      emailLinkState.step = "confirm_email";
      formError = res.error;
      render();
      return;
    }

    emailLinkState.step = "entry";
    formError = res.error;
    try {
      const cleanUrl =
        selectedRole === "faculty"
          ? `${window.location.pathname}?role=faculty`
          : window.location.pathname;
      window.history.replaceState(null, "", cleanUrl);
    } catch {
      // Ignore
    }
    render();
  }

  auth.subscribe(() => {
    renderHeader(null);
    if (!isSubmitting && emailLinkState.step !== "verifying") render();
  });

  render();
  // TEMPORARILY COMMENTED OUT: handleIncomingEmailLink disabled while email verification is disabled
  // handleIncomingEmailLink();
})();
