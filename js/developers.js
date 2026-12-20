(function () {
  const {
    siteConfig,
    escapeHtml,
    safeHref,
    safeImageUrl,
    ICONS,
    renderHeader,
    renderFooter,
    renderBenchGrid,
  } = window.IEDC;

  renderHeader("developers");
  renderFooter();
  renderBenchGrid("dev-grid-backdrop");

  if (window.IEDCAuth) {
    window.IEDCAuth.subscribe(() => {
      renderHeader("developers");
    });
  }

  (function startSlowHeroTyping() {
    const el = document.getElementById("developers-hero-heading");
    if (!el) return;
    const fullText = "Meet the Developers";
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    el.classList.add("typing-host");
    el.innerHTML =
      `<span class="sr-only">${escapeHtml(fullText)}</span>` +
      `<span class="typing-ghost" aria-hidden="true">${escapeHtml(fullText)}</span>` +
      `<span class="typing-overlay" aria-hidden="true"><span class="dev-typed-text"></span><span class="typing-caret is-blinking"></span></span>`;

    const textNode = el.querySelector(".dev-typed-text");
    const caretEl = el.querySelector(".typing-caret");
    if (!textNode || !caretEl) return;

    let idx = 0;
    let timerId = 0;

    function tick() {
      idx += 1;
      textNode.textContent = fullText.slice(0, idx);

      if (idx < fullText.length) {
        const ch = fullText[idx - 1];
        const delay = ch === " " ? 135 : 95;
        timerId = window.setTimeout(tick, delay);
      } else {
        caretEl.classList.add("is-blinking");
        timerId = window.setTimeout(() => {
          el.classList.remove("typing-host");
          el.textContent = fullText;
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

  const DEV_IMAGES = {
    "shouri-chakraborty": "images/projects/stm32-cnc-pcb-mill.jpg",
    "subhradeep-roy-chowdhury": "images/projects/autonomous-warehouse-rover.jpg",
    "parthiba-mandal": "images/projects/artix7-fpga-dsp-analyzer.jpg",
    "iedc-contributor-04": "images/projects/vision-sorting-arm.jpg",
  };

  const SOCIAL_ICONS = {
    github:
      '<svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5A10.5 10.5 0 0 0 8.68 21.96c.53.1.72-.23.72-.51v-1.8c-2.92.64-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.61 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10.02 10.02 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.51.1 2.78.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.72.97.72 1.96v2.9c0 .28.19.61.73.51A10.5 10.5 0 0 0 12 1.5Z"/></svg>',
    linkedin:
      '<svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>',
    gmail:
      '<svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  };

  const grid = document.getElementById("dev-team-grid");
  const developers = Array.isArray(siteConfig.webDevelopers)
    ? siteConfig.webDevelopers
    : [];

  if (!grid) return;

  const dirMembers =
    window.IEDCAuth && typeof window.IEDCAuth.getRegisteredMembers === "function"
      ? window.IEDCAuth.getRegisteredMembers()
      : [];

  function findDevAvatar(dev) {
    const devName = String(dev.name || "").trim().toLowerCase();
    const match = dirMembers.find(
      (m) => m && m.avatarImage && String(m.name || "").trim().toLowerCase() === devName
    );
    return (
      (match && match.avatarImage) ||
      dev.image ||
      DEV_IMAGES[dev.id] ||
      "images/projects/stm32-cnc-pcb-mill.jpg"
    );
  }

  grid.innerHTML = developers
    .map((dev, idx) => {
      const imgSrc = safeImageUrl(findDevAvatar(dev), "images/projects/stm32-cnc-pcb-mill.jpg");
      const isCopper = dev.tone === "copper";
      const code = dev.code || `DEV-0${idx + 1}`;
      const githubHref = safeHref(
        dev.githubUrl || "https://github.com/shouri123/IEDC-COLLEGE-WEBSITE",
        { fallback: "https://github.com/shouri123/IEDC-COLLEGE-WEBSITE" }
      );
      const linkedinHref = safeHref(
        dev.linkedinUrl || "https://www.linkedin.com/",
        { httpOnly: true, fallback: "https://www.linkedin.com/" }
      );
      const gmailHref = safeHref(
        dev.email ? `mailto:${dev.email}` : "mailto:iedc-hardware@college.edu",
        { allowMailto: true, fallback: "mailto:iedc-hardware@college.edu" }
      );
      const footerLabel = dev.handle || (dev.isOpenSlot ? "Apply at IEDC Lab" : "GitHub");
      const titleHoverCls = isCopper ? "group-hover:text-copper" : "group-hover:text-lab";
      const accentTextCls = isCopper ? "text-copper" : "text-lab";
      const accentBgCls = isCopper ? "bg-copper" : "bg-lab";
      const badgeBorderCls = isCopper
        ? "border-copper/30 bg-copper-soft text-copper"
        : "border-lab/30 bg-lab-soft text-lab";
      const stack = Array.isArray(dev.stack) ? dev.stack.slice(0, 4) : [];

      return `
        <article
          class="dev-card dev-flip-scene dev-flip-card group relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-xl"
          tabindex="0"
          role="button"
          aria-expanded="false"
          aria-label="Inspect ${escapeHtml(dev.name)} — flip horizontally to read About Me and social links"
          data-flipped="0"
          data-dev-code="${escapeHtml(code)}"
        >
          <div class="dev-flip-inner h-full">
            <!-- FRONT FACE (Portrait Card) -->
            <div class="dev-flip-face dev-flip-front studio-surface-card studio-tilt-card studio-crosshair flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
              <div aria-hidden="true" class="dev-card-accent h-0.5 w-full origin-left ${accentBgCls}"></div>
              <div class="relative aspect-4/3 overflow-hidden border-b border-border bg-muted">
                <img
                  src="${escapeHtml(imgSrc)}"
                  alt="${escapeHtml(dev.name)}"
                  class="dev-card-img h-full w-full object-cover will-change-transform"
                  ${idx < 2 ? 'fetchpriority="high"' : 'loading="lazy"'}
                />
                <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent"></div>
                <span class="absolute bottom-2.5 left-2.5 rounded-xs border border-border/80 bg-card/95 px-2 py-0.5 font-mono text-[0.6875rem] font-semibold tracking-wider backdrop-blur-xs ${accentTextCls}">
                  ${escapeHtml(code)}
                </span>
              </div>

              <div class="flex flex-1 flex-col justify-between gap-4 p-5">
                <div class="flex flex-col gap-1">
                  <h2 class="font-heading text-lg font-bold text-foreground transition-colors ${titleHoverCls}">
                    ${escapeHtml(dev.name)}
                  </h2>
                  <p class="font-mono text-xs leading-relaxed ${accentTextCls}">
                    ${escapeHtml(dev.role)}
                  </p>
                </div>

                <div class="flex items-center justify-between border-t border-border/80 pt-3 font-mono text-[0.6875rem] text-muted-foreground">
                  <span class="truncate">${escapeHtml(footerLabel)}</span>
                  <span class="dev-card-flip-hint inline-flex shrink-0 items-center gap-1 font-medium text-foreground transition-colors ${titleHoverCls}">
                    <span>Flip</span>
                    ${ICONS.rotateCcw("size-3")}
                  </span>
                </div>
              </div>
            </div>

            <!-- BACK FACE (Expanded Horizontal Card: Photo Left | About Me + GitHub, LinkedIn, Gmail Right) -->
            <div
              aria-hidden="true"
              class="dev-flip-face dev-flip-back studio-surface-card studio-crosshair pointer-events-none overflow-hidden rounded-xl border border-border bg-card shadow-md"
            >
              <div aria-hidden="true" class="h-0.5 w-full ${accentBgCls}"></div>
              <div class="grid grid-cols-1 items-stretch gap-6 p-5 sm:p-6 md:grid-cols-12 md:gap-8">
                <!-- Left Column: Developer Photo -->
                <div class="dev-back-photo md:col-span-5 flex flex-col">
                  <div class="relative aspect-4/3 h-full min-h-56 overflow-hidden rounded-lg border border-border bg-muted">
                    <img
                      src="${escapeHtml(imgSrc)}"
                      alt="${escapeHtml(dev.name)}"
                      class="h-full w-full object-cover"
                    />
                    <div aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"></div>
                    <div class="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                      <span class="rounded-xs border border-white/25 bg-card/95 px-2.5 py-0.5 font-mono text-[0.6875rem] font-semibold backdrop-blur-xs ${accentTextCls}">
                        ${escapeHtml(code)}
                      </span>
                      <span class="font-mono text-[0.6875rem] text-white/90">${escapeHtml(dev.specialty || "IEDC Web Team")}</span>
                    </div>
                  </div>
                </div>

                <!-- Right Column: About Me + GitHub, LinkedIn & Gmail Icons -->
                <div class="dev-back-body md:col-span-7 flex flex-col justify-between gap-5">
                  <div class="flex flex-col gap-4">
                    <div class="dev-back-stagger flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                      <span class="rounded-full px-2.5 py-0.5 font-mono text-[0.6875rem] font-semibold ${badgeBorderCls}">
                        ${escapeHtml(code)} · DEVELOPER DOSSIER
                      </span>
                      <button
                        type="button"
                        data-dev-close
                        aria-label="Collapse ${escapeHtml(dev.name)} card"
                        class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground"
                      >
                        ${ICONS.rotateCcw("size-3")}
                        <span>Flip Back</span>
                      </button>
                    </div>

                    <div class="dev-back-stagger">
                      <h3 class="font-heading text-2xl font-bold text-foreground">${escapeHtml(dev.name)}</h3>
                      <p class="mt-0.5 font-mono text-xs font-medium ${accentTextCls}">${escapeHtml(dev.role)}</p>
                    </div>

                    <div class="dev-back-stagger space-y-1.5">
                      <span class="block font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        About Me
                      </span>
                      <p class="text-sm leading-relaxed text-foreground">
                        ${escapeHtml(dev.bio || dev.role)}
                      </p>
                    </div>

                    ${
                      stack.length > 0
                        ? `
                      <div class="dev-back-stagger flex flex-wrap gap-1.5">
                        ${stack
                          .map(
                            (s) =>
                              `<span class="rounded-xs border border-border bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground">${escapeHtml(s)}</span>`
                          )
                          .join("")}
                      </div>
                    `
                        : ""
                    }
                  </div>

                  <!-- GitHub, LinkedIn & Gmail Icon Bar -->
                  <div class="dev-back-stagger flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div class="flex flex-wrap items-center gap-2.5">
                      <a
                        href="${escapeHtml(githubHref)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-dev-link
                        aria-label="${escapeHtml(dev.name)} GitHub profile"
                        title="GitHub"
                        class="dev-social-icon inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground hover:bg-primary hover:text-primary-foreground"
                      >
                        ${SOCIAL_ICONS.github}
                        <span>GitHub</span>
                      </a>

                      <a
                        href="${escapeHtml(linkedinHref)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-dev-link
                        aria-label="${escapeHtml(dev.name)} LinkedIn profile"
                        title="LinkedIn"
                        class="dev-social-icon inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-lab hover:bg-lab hover:text-white"
                      >
                        ${SOCIAL_ICONS.linkedin}
                        <span>LinkedIn</span>
                      </a>

                      <a
                        href="${escapeHtml(gmailHref)}"
                        data-dev-link
                        aria-label="Email ${escapeHtml(dev.name)} via Gmail"
                        title="${escapeHtml(dev.email || "Email")}"
                        class="dev-social-icon inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-copper hover:bg-copper hover:text-white"
                      >
                        ${SOCIAL_ICONS.gmail}
                        <span>Gmail</span>
                      </a>
                    </div>

                    ${
                      dev.email
                        ? `<span class="hidden font-mono text-[0.6875rem] text-muted-foreground sm:inline">${escapeHtml(dev.email)}</span>`
                        : ""
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  function setFaceInteractivity(card, flipped) {
    const front = card.querySelector(".dev-flip-front");
    const back = card.querySelector(".dev-flip-back");
    card.dataset.flipped = flipped ? "1" : "0";
    card.setAttribute("aria-expanded", flipped ? "true" : "false");
    card.classList.toggle("sm:col-span-2", flipped);
    card.classList.toggle("lg:col-span-4", flipped);
    card.classList.toggle("is-expanded", flipped);
    if (front) {
      front.classList.toggle("pointer-events-none", flipped);
      front.setAttribute("aria-hidden", flipped ? "true" : "false");
    }
    if (back) {
      back.classList.toggle("pointer-events-none", !flipped);
      back.setAttribute("aria-hidden", flipped ? "false" : "true");
    }
  }

  function initDeveloperCardsGsap() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const Flip = window.Flip;
    const cards = Array.from(grid.querySelectorAll(".dev-card"));
    if (!cards.length) return;

    const isReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (gsap && ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }
    if (gsap && Flip) {
      gsap.registerPlugin(Flip);
    }

    function animateExpandedContent(card) {
      if (!gsap || isReduced) return;
      const photo = card.querySelector(".dev-back-photo");
      const staggerItems = card.querySelectorAll(".dev-back-stagger");
      if (photo) {
        gsap.fromTo(
          photo,
          { x: 36, opacity: 0.25, scale: 0.95 },
          {
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.56,
            delay: 0.14,
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          }
        );
      }
      if (staggerItems.length) {
        gsap.fromTo(
          staggerItems,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.055,
            delay: 0.18,
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          }
        );
      }
    }

    function toggleCardFlip(targetCard, forceState) {
      const currentlyFlipped = targetCard.dataset.flipped === "1";
      const nextFlipped =
        typeof forceState === "boolean" ? forceState : !currentlyFlipped;

      const flipState =
        gsap && Flip && !isReduced
          ? Flip.getState(cards)
          : null;

      // Collapse any other expanded card cleanly before expanding the target card
      cards.forEach((c) => {
        if (c !== targetCard && c.dataset.flipped === "1") {
          setFaceInteractivity(c, false);
          const otherInner = c.querySelector(".dev-flip-inner");
          if (gsap && otherInner && !isReduced) {
            gsap.to(otherInner, {
              rotationY: 0,
              duration: 0.56,
              ease: "power3.inOut",
              overwrite: "auto",
            });
          }
        }
      });

      setFaceInteractivity(targetCard, nextFlipped);

      const inner = targetCard.querySelector(".dev-flip-inner");

      if (!gsap || isReduced) {
        if (ScrollTrigger && typeof ScrollTrigger.refresh === "function") {
          ScrollTrigger.refresh();
        }
        return;
      }

      // Reset outer hover tilt immediately so back face text renders cleanly
      gsap.set(targetCard, { rotationX: 0, rotationY: 0, y: 0 });

      if (flipState && Flip) {
        Flip.from(flipState, {
          duration: 0.58,
          ease: "power3.inOut",
          nested: true,
          simple: true,
          onComplete() {
            if (ScrollTrigger) ScrollTrigger.refresh();
          },
        });
      }

      if (inner) {
        gsap.to(inner, {
          rotationY: nextFlipped ? 180 : 0,
          duration: 0.68,
          ease: "back.out(1.12)",
          transformOrigin: "center center",
          overwrite: "auto",
        });
      }

      if (nextFlipped) {
        animateExpandedContent(targetCard);
        requestAnimationFrame(() => {
          const rect = targetCard.getBoundingClientRect();
          if (rect.top < 76 || rect.bottom > (window.innerHeight || 900)) {
            targetCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        });
      }
    }

    cards.forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target && e.target.closest("[data-dev-link]")) {
          e.stopPropagation();
          return;
        }
        if (e.target && e.target.closest("[data-dev-close]")) {
          e.stopPropagation();
          toggleCardFlip(card, false);
          return;
        }
        toggleCardFlip(card);
      });

      card.addEventListener("keydown", (e) => {
        if (e.target && e.target.closest("[data-dev-link]")) return;
        if (e.key === "Escape" && card.dataset.flipped === "1") {
          e.preventDefault();
          toggleCardFlip(card, false);
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleCardFlip(card);
        }
      });
    });

    if (!gsap || !ScrollTrigger) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        noReduce: "(prefers-reduced-motion: no-preference)",
        finePointer: "(hover: hover) and (pointer: fine)",
      },
      (context) => {
        const { reduceMotion, finePointer } = context.conditions;
        if (reduceMotion) return;

        const imgs = gsap.utils.toArray(".dev-card-img", grid);
        const accents = gsap.utils.toArray(".dev-card-accent", grid);

        const devBackdrop = document.querySelector("#dev-grid-backdrop .hero-blueprint-parallax");
        if (devBackdrop) {
          gsap.to(devBackdrop, {
            yPercent: 7,
            ease: "none",
            scrollTrigger: {
              trigger: "#dev-grid-backdrop",
              start: "top top",
              end: "bottom top",
              scrub: 0.35,
            },
          });
        }

        // Entrance stagger for the 4 cards
        gsap.set(cards, {
          autoAlpha: 0,
          y: 28,
          scale: 0.94,
          rotationY: -18,
          transformPerspective: 1200,
        });
        gsap.set(imgs, { scale: 1.1 });
        gsap.set(accents, { scaleX: 0 });

        ScrollTrigger.batch(cards, {
          interval: 0.08,
          batchMax: 4,
          start: "top 92%",
          once: true,
          onEnter(batch) {
            const batchImgs = batch
              .map((c) => c.querySelector(".dev-card-img"))
              .filter(Boolean);
            const batchAccents = batch
              .map((c) => c.querySelector(".dev-card-accent"))
              .filter(Boolean);

            const tl = gsap.timeline();
            tl.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              rotationY: 0,
              duration: 0.68,
              stagger: 0.09,
              ease: "power4.out",
              overwrite: "auto",
              clearProps: "scale,rotationY,opacity,visibility",
            })
              .to(
                batchImgs,
                {
                  scale: 1,
                  duration: 0.76,
                  stagger: 0.09,
                  ease: "power3.out",
                  overwrite: "auto",
                },
                0.06
              )
              .to(
                batchAccents,
                {
                  scaleX: 0.3,
                  duration: 0.48,
                  stagger: 0.09,
                  ease: "power2.out",
                  overwrite: "auto",
                },
                0.22
              );
          },
        });

        // Subtle GSAP quickTo hover tilt & photo pan when unflipped
        cards.forEach((card) => {
          const front = card.querySelector(".dev-flip-front");
          const img = card.querySelector(".dev-card-img");
          const accent = card.querySelector(".dev-card-accent");
          const hint = card.querySelector(".dev-card-flip-hint");

          if (!finePointer) return;

          gsap.set(card, { transformPerspective: 1200 });
          const liftTo = gsap.quickTo(card, "y", { duration: 0.3, ease: "power3.out" });
          const rxTo = gsap.quickTo(card, "rotationX", { duration: 0.36, ease: "power3.out" });
          const ryTo = gsap.quickTo(card, "rotationY", { duration: 0.36, ease: "power3.out" });
          const accentTo = accent
            ? gsap.quickTo(accent, "scaleX", { duration: 0.34, ease: "power3.out" })
            : null;
          const imgScaleTo = img
            ? gsap.quickTo(img, "scale", { duration: 0.44, ease: "power3.out" })
            : null;
          const imgXTo = img
            ? gsap.quickTo(img, "x", { duration: 0.44, ease: "power3.out" })
            : null;
          const imgYTo = img
            ? gsap.quickTo(img, "y", { duration: 0.44, ease: "power3.out" })
            : null;

          const mapTiltX = gsap.utils.mapRange(0, 1, -3.5, 3.5);
          const mapTiltY = gsap.utils.mapRange(0, 1, 3.5, -3.5);
          const mapPhotoPan = gsap.utils.mapRange(0, 1, 5, -5);

          card.addEventListener("pointerenter", () => {
            if (card.dataset.flipped === "1") return;
            liftTo(-6);
            if (accentTo) accentTo(1);
            if (imgScaleTo) imgScaleTo(1.06);
            if (hint) gsap.to(hint, { x: 2, duration: 0.25, ease: "power2.out" });
          });

          card.addEventListener(
            "pointermove",
            (e) => {
              if (card.dataset.flipped === "1") return;
              const rect = card.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              const nx = gsap.utils.clamp(0, 1, (e.clientX - rect.left) / rect.width);
              const ny = gsap.utils.clamp(0, 1, (e.clientY - rect.top) / rect.height);
              ryTo(mapTiltX(nx));
              rxTo(mapTiltY(ny));
              if (imgXTo) imgXTo(mapPhotoPan(nx));
              if (imgYTo) imgYTo(mapPhotoPan(ny));
              if (front) {
                front.style.setProperty("--glare-x", `${(nx * 100).toFixed(1)}%`);
                front.style.setProperty("--glare-y", `${(ny * 100).toFixed(1)}%`);
                front.style.setProperty("--glare-opacity", "1");
              }
            },
            { passive: true }
          );

          card.addEventListener("pointerleave", () => {
            liftTo(0);
            rxTo(0);
            ryTo(0);
            if (accentTo) accentTo(0.3);
            if (imgScaleTo) imgScaleTo(1);
            if (imgXTo) imgXTo(0);
            if (imgYTo) imgYTo(0);
            if (hint) gsap.to(hint, { x: 0, duration: 0.25, ease: "power2.out" });
            if (front) front.style.setProperty("--glare-opacity", "0");
          });
        });

        ScrollTrigger.refresh();
      }
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDeveloperCardsGsap, { once: true });
  } else {
    queueMicrotask(initDeveloperCardsGsap);
  }
})();
