(function () {
  const SPRING_SNAPPY = { type: "spring", stiffness: 460, damping: 30, mass: 0.85 };
  const SPRING_SOFT = { type: "spring", stiffness: 360, damping: 28, mass: 0.95 };
  const EASE_STUDIO = [0.22, 1, 0.36, 1];

  function isReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function hasFinePointer() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
  }

  function getGsap() {
    return typeof window.gsap !== "undefined" ? window.gsap : null;
  }

  function getScrollTrigger() {
    return typeof window.ScrollTrigger !== "undefined"
      ? window.ScrollTrigger
      : null;
  }

  function getMotion() {
    return typeof window.Motion !== "undefined" ? window.Motion : null;
  }

  function ensureGsapReady() {
    const gsap = getGsap();
    const ScrollTrigger = getScrollTrigger();
    if (!gsap) return null;
    if (ScrollTrigger && !ensureGsapReady._registered) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({
        limitCallbacks: true,
        ignoreMobileResize: true,
      });
      ensureGsapReady._registered = true;
    }
    return gsap;
  }

  function resolveTargets(input, scope) {
    if (!input) return [];
    if (typeof input === "string") {
      return Array.from((scope || document).querySelectorAll(input));
    }
    if (input instanceof Element) return [input];
    if (Array.isArray(input) || input instanceof NodeList) {
      return Array.from(input).filter((el) => el instanceof Element);
    }
    return [];
  }

  function animateCounter(el, padDigits) {
    const gsap = ensureGsapReady();
    if (!el || !gsap || el.dataset.counterAnimated === "1") return;
    const raw = (el.textContent || "").trim();
    if (!/^\d+$/.test(raw)) return;
    const target = Number.parseInt(raw, 10);
    if (!Number.isFinite(target) || target <= 0) return;

    el.dataset.counterAnimated = "1";
    const proxy = { value: 0 };
    gsap.to(proxy, {
      value: target,
      duration: 0.85,
      ease: "power2.out",
      onUpdate() {
        const rounded = Math.round(proxy.value);
        el.textContent = String(rounded).padStart(padDigits || 2, "0");
      },
      onComplete() {
        el.textContent = raw;
      },
    });
  }

  function splitHeadingWords(headingEl) {
    if (!headingEl || headingEl.dataset.wordsSplit === "1") {
      return headingEl ? Array.from(headingEl.querySelectorAll(".hero-word")) : [];
    }
    const rawLabel = (headingEl.textContent || "").replace(/\s+/g, " ").trim();
    if (!rawLabel) return [];
    headingEl.dataset.wordsSplit = "1";
    headingEl.setAttribute("aria-label", rawLabel);

    const words = [];

    function transformNode(node, parentEl) {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = (node.nodeValue || "").split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            parentEl.appendChild(document.createTextNode(" "));
          } else {
            const mask = document.createElement("span");
            mask.className = "hero-word-mask";
            mask.setAttribute("aria-hidden", "true");
            const inner = document.createElement("span");
            inner.className = "hero-word";
            inner.textContent = part;
            mask.appendChild(inner);
            parentEl.appendChild(mask);
            words.push(inner);
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = document.createElement(node.tagName.toLowerCase());
        Array.from(node.attributes).forEach((attr) => {
          clone.setAttribute(attr.name, attr.value);
        });
        Array.from(node.childNodes).forEach((child) => transformNode(child, clone));
        parentEl.appendChild(clone);
      }
    }

    const fragment = document.createDocumentFragment();
    Array.from(headingEl.childNodes).forEach((child) => transformNode(child, fragment));
    headingEl.innerHTML = "";
    headingEl.appendChild(fragment);
    return words;
  }

  function initHomeHero() {
    const gsap = ensureGsapReady();
    if (!gsap || isReducedMotion()) return;

    const heroSection = document.querySelector(".hero-studio-grid");
    if (!heroSection || heroSection.dataset.heroAnimated === "1") return;
    heroSection.dataset.heroAnimated = "1";

    const eyebrow = heroSection.querySelector("h1")?.previousElementSibling;
    const headline = heroSection.querySelector("h1");
    const usesTyping = Boolean(
      headline &&
        (headline.id === "hero-statement" || headline.classList.contains("typing-host"))
    );
    const headlineWords = usesTyping ? [] : splitHeadingWords(headline);
    const subhead = document.getElementById("hero-subhead");
    const disciplineBtns = heroSection.querySelectorAll(".hero-discipline-btn");
    const ctaRow = heroSection.querySelector(".hero-cta-row");
    const statItems = heroSection.querySelectorAll("dl > div");
    const deck = heroSection.querySelector(".hero-specimen-col");

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
    });

    if (eyebrow) {
      tl.from(eyebrow, {
        y: 10,
        opacity: 0,
        duration: 0.42,
        clearProps: "transform,opacity",
      });
    }

    if (!usesTyping && headlineWords.length > 0) {
      tl.from(
        headlineWords,
        {
          yPercent: 112,
          opacity: 0,
          duration: 0.58,
          stagger: 0.048,
          ease: "power4.out",
          clearProps: "transform,opacity",
        },
        "-=0.28"
      );
    } else if (!usesTyping && headline) {
      tl.from(headline, {
        y: 14,
        opacity: 0,
        duration: 0.5,
        clearProps: "transform,opacity",
      });
    }

    if (subhead) {
      tl.from(
        subhead,
        {
          y: 10,
          opacity: 0,
          duration: 0.44,
          clearProps: "transform,opacity",
        },
        "-=0.3"
      );
    }

    if (disciplineBtns.length) {
      tl.from(
        disciplineBtns,
        {
          y: 10,
          opacity: 0,
          duration: 0.38,
          stagger: 0.045,
          clearProps: "transform,opacity",
        },
        "-=0.26"
      );
    }

    const footerTargets = [ctaRow, ...statItems].filter(Boolean);
    if (footerTargets.length) {
      tl.from(
        footerTargets,
        {
          y: 10,
          opacity: 0,
          duration: 0.36,
          stagger: 0.035,
          clearProps: "transform,opacity",
        },
        "-=0.22"
      );
    }

    if (deck) {
      tl.from(
        deck,
        {
          y: 16,
          opacity: 0,
          scale: 0.986,
          duration: 0.54,
          clearProps: "transform,opacity",
        },
        0.08
      );
    }

    ["stat-active", "stat-builds", "stat-domains", "lab-instrument-count", "lab-bookings-count"].forEach((id) => {
      animateCounter(document.getElementById(id), 2);
    });

    const ScrollTrigger = getScrollTrigger();
    const parallaxTrigger =
      document.getElementById("hero-grid-backdrop") ||
      document.getElementById("lab-grid-backdrop");
    const parallaxEl = parallaxTrigger
      ? parallaxTrigger.querySelector(".hero-blueprint-parallax")
      : null;
    if (ScrollTrigger && parallaxEl && parallaxTrigger) {
      gsap.to(parallaxEl, {
        yPercent: 7,
        ease: "none",
        scrollTrigger: {
          trigger: parallaxTrigger,
          start: "top top",
          end: "bottom top",
          scrub: 0.35,
        },
      });
    }
  }

  function revealElements(targets, options) {
    const gsap = ensureGsapReady();
    const ScrollTrigger = getScrollTrigger();
    const list = resolveTargets(targets).filter(
      (el) => el.dataset.scrollRevealed !== "1"
    );
    if (!gsap || !ScrollTrigger || isReducedMotion() || list.length === 0) {
      return;
    }

    const opts = options || {};
    const y = typeof opts.y === "number" ? opts.y : 14;
    const duration = typeof opts.duration === "number" ? opts.duration : 0.46;
    const stagger = typeof opts.stagger === "number" ? opts.stagger : 0.055;
    const start = opts.start || "top 92%";
    const vh = window.innerHeight || 900;

    // Group elements that still lie below the fold so visible/above elements stay 100% legible.
    const pending = list.filter((el) => {
      el.dataset.scrollRevealed = "1";
      const rect = el.getBoundingClientRect();
      return rect.top > vh * 0.95 && rect.height > 0;
    });

    if (pending.length === 0) return;

    if (opts.batch) {
      gsap.set(pending, { opacity: 0, y });
      ScrollTrigger.batch(pending, {
        start,
        once: true,
        onEnter(batch) {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration,
            stagger: Math.min(stagger, 0.06),
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          });
        },
      });
      return;
    }

    const triggerEl = opts.trigger
      ? resolveTargets(opts.trigger)[0] || pending[0]
      : pending[0];

    gsap.set(pending, { opacity: 0, y });
    ScrollTrigger.create({
      trigger: triggerEl,
      start,
      once: true,
      onEnter() {
        gsap.to(pending, {
          opacity: 1,
          y: 0,
          duration,
          stagger,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform,opacity",
        });
      },
    });
  }

  function setupHeadingReveals() {
    const gsap = ensureGsapReady();
    const ScrollTrigger = getScrollTrigger();
    if (!gsap || !ScrollTrigger || isReducedMotion()) return;

    const vh = window.innerHeight || 900;
    const headings = Array.from(
      document.querySelectorAll(
        "#selected > div:first-child h2, #works > div:first-child h2, #capabilities > div:first-child h2, #people > div:first-child h2, #contact h2, main section h1, #equipment h2, #inventory h2, #safety h2, #book h2, #submit h2, #project-detail-root h1, #project-detail-root section h2"
      )
    ).filter((el) => {
      if (
        el.closest(".hero-studio-grid, #profile-root, #auth-root") ||
        el.dataset.headingAnimated === "1"
      ) {
        return false;
      }
      el.dataset.headingAnimated = "1";
      return true;
    });

    headings.forEach((heading) => {
      const rect = heading.getBoundingClientRect();
      if (rect.height === 0) return;

      const words = splitHeadingWords(heading);
      if (words.length === 0) return;

      // Subpage top hero h1 animates immediately above the fold
      if (rect.top <= vh * 0.92 && heading.tagName === "H1") {
        gsap.from(words, {
          yPercent: 108,
          opacity: 0,
          duration: 0.52,
          stagger: 0.04,
          ease: "power4.out",
          clearProps: "transform,opacity",
        });
        return;
      }

      if (rect.top <= vh * 0.95) return;

      gsap.set(words, { yPercent: 108, opacity: 0 });
      ScrollTrigger.create({
        trigger: heading,
        start: "top 92%",
        once: true,
        onEnter() {
          gsap.to(words, {
            yPercent: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.036,
            ease: "power4.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          });
        },
      });
    });

    // Stagger section intro copy right alongside scrolled section headings
    revealElements(
      "#selected > div:first-child > p, #works > div:first-child > p, #capabilities > div:first-child > p, #people > div:first-child > p",
      { batch: true, y: 12, duration: 0.45 }
    );
  }

  function setupScrollReveals() {
    if (isReducedMotion()) return;
    ensureGsapReady();

    setupHeadingReveals();

    revealElements("#build-of-the-month", { y: 16, duration: 0.5 });

    document.querySelectorAll("#selected-spreads > article").forEach((article) => {
      revealElements(article, { y: 18, duration: 0.52 });
    });

    revealElements("#home-capabilities-grid > div", {
      trigger: "#home-capabilities-grid",
      y: 14,
      stagger: 0.06,
      duration: 0.46,
    });
    revealElements("#lab-capabilities-grid > div", {
      trigger: "#lab-capabilities-grid",
      y: 14,
      stagger: 0.06,
      duration: 0.46,
    });

    revealElements("#home-pipeline-steps", { y: 14, duration: 0.48 });
    revealElements("#lab-pipeline-steps", { y: 14, duration: 0.48 });

    revealElements("#people-roster-grid > div", {
      trigger: "#people-roster-grid",
      y: 14,
      stagger: 0.055,
      duration: 0.44,
    });

    revealElements("#projects-grid > article", {
      batch: true,
      y: 14,
      stagger: 0.045,
      duration: 0.42,
    });

    revealElements("#equipment-directory-grid > article", {
      batch: true,
      y: 12,
      stagger: 0.04,
      duration: 0.42,
    });

    revealElements("#component-inventory-mount", {
      y: 14,
      duration: 0.44,
    });

    revealElements("#safety-protocols-grid > div", {
      trigger: "#safety-protocols-grid",
      y: 12,
      stagger: 0.05,
      duration: 0.42,
    });

    revealElements("#book > div > div", {
      trigger: "#book",
      y: 14,
      stagger: 0.08,
      duration: 0.46,
    });

    revealElements("#submission-steps > div", {
      trigger: "#submission-steps",
      y: 12,
      stagger: 0.055,
      duration: 0.42,
    });

    revealElements("#submission-toolkit", { y: 14, duration: 0.46 });

    revealElements("#contact > div", { y: 12, duration: 0.42, start: "top 98%" });

    revealElements("#site-footer .footer-col", {
      trigger: "#site-footer",
      y: 12,
      stagger: 0.06,
      duration: 0.44,
      start: "top 98%",
    });

    // Project detail, auth & profile progressive blocks
    const detailBlocks = resolveTargets("#project-detail-root > section, #project-detail-root > nav");
    if (detailBlocks.length > 0) {
      revealElements(detailBlocks, { batch: true, y: 14, duration: 0.45 });
    }
  }

  function bindPress(el, scaleDown) {
    const M = getMotion();
    if (!M || typeof M.press !== "function" || el.dataset.pressBound === "1") {
      return;
    }
    el.dataset.pressBound = "1";
    M.press(el, (target) => {
      M.animate(target, { scale: scaleDown || 0.975 }, SPRING_SNAPPY);
      return () => {
        M.animate(target, { scale: 1 }, SPRING_SOFT);
      };
    });
  }

  function bindHoverLift(el, yOffset) {
    const M = getMotion();
    if (
      !M ||
      typeof M.hover !== "function" ||
      !hasFinePointer() ||
      el.dataset.hoverBound === "1"
    ) {
      return;
    }
    el.dataset.hoverBound = "1";
    M.hover(el, (target) => {
      M.animate(target, { y: yOffset || -2.5 }, SPRING_SOFT);
      return () => {
        M.animate(target, { y: 0 }, SPRING_SOFT);
      };
    });
  }

  function bindTactile(scope) {
    const M = getMotion();
    if (!M || isReducedMotion()) return;
    const root = scope || document;

    root.querySelectorAll(".hero-cta-btn, #hero-blueprint-toggle").forEach((el) => {
      bindHoverLift(el, -1.5);
      bindPress(el, 0.975);
    });

    root.querySelectorAll(".hero-discipline-btn").forEach((el) => {
      bindHoverLift(el, -2);
      bindPress(el, 0.985);
    });

    root
      .querySelectorAll(
        "#projects-grid article, #equipment-directory-grid article, #home-capabilities-grid > div, #lab-capabilities-grid > div"
      )
      .forEach((el) => {
        bindHoverLift(el, -3);
      });

    root
      .querySelectorAll(
        "[data-specimen-idx], [data-stage-idx], [data-domain], [data-clear-chip], [data-bom-cat], [data-profile-tab], [data-tk-tab], [data-bay-group], [data-eq-cat], [data-inv-cat], [data-pick-slot], [data-jump-step]"
      )
      .forEach((el) => {
        bindPress(el, 0.97);
      });
  }

  function animateSwap(target, options) {
    const M = getMotion();
    if (!M || isReducedMotion() || !target) return;
    const opts = options || {};

    if (opts.staggerChildren) {
      const items = resolveTargets(
        opts.childSelector || ":scope > *",
        target
      ).slice(0, 12);
      if (items.length === 0) return;
      M.animate(
        items,
        {
          opacity: [0, 1],
          y: [opts.y ?? 10, 0],
        },
        {
          duration: opts.duration ?? 0.34,
          delay:
            typeof M.stagger === "function"
              ? M.stagger(opts.stagger ?? 0.032)
              : 0,
          ease: EASE_STUDIO,
        }
      );
      return;
    }

    const els = resolveTargets(target);
    if (els.length === 0) return;
    M.animate(
      els,
      {
        opacity: [0.35, 1],
        y: [opts.y ?? 8, 0],
        scale: [opts.scale ?? 0.992, 1],
      },
      {
        duration: opts.duration ?? 0.32,
        ease: EASE_STUDIO,
      }
    );
  }

  function animateDialogOpen(dialogEl) {
    const M = getMotion();
    if (!M || isReducedMotion() || !dialogEl) return;
    M.animate(
      dialogEl,
      { opacity: [0, 1], scale: [0.975, 1], y: [8, 0] },
      { duration: 0.24, ease: EASE_STUDIO }
    );
  }

  function animatePipelineProgress(barEl, targetFraction) {
    const M = getMotion();
    if (!barEl) return;
    if (!M || isReducedMotion()) {
      barEl.style.transform = `scaleX(${targetFraction})`;
      return;
    }
    M.animate(
      barEl,
      { scaleX: targetFraction },
      { duration: 0.38, ease: EASE_STUDIO }
    );
  }

  function initSubpageEntrance() {
    const M = getMotion();
    if (!M || isReducedMotion()) return;
    const authCard = document.querySelector("#auth-root > div, #profile-root > div");
    if (authCard && authCard.dataset.entranceDone !== "1") {
      authCard.dataset.entranceDone = "1";
      M.animate(
        authCard,
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.36, ease: EASE_STUDIO }
      );
    }
  }

  function refreshScroll() {
    const ScrollTrigger = getScrollTrigger();
    if (ScrollTrigger && !isReducedMotion()) {
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    }
  }

  function initPage() {
    if (initPage._initialized) return;
    initPage._initialized = true;

    initHomeHero();
    initSubpageEntrance();
    setupScrollReveals();
    bindTactile(document);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPage, { once: true });
  } else {
    queueMicrotask(initPage);
  }

  window.IEDCMotion = {
    isReducedMotion,
    initPage,
    bindTactile,
    animateSwap,
    animateDialogOpen,
    animatePipelineProgress,
    setupScrollReveals,
    refreshScroll,
  };
})();

