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
    if (!ensureGsapReady._defaultsSet) {
      gsap.defaults({ duration: 0.48, ease: "power3.out" });
      ensureGsapReady._defaultsSet = true;
    }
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
    const gsap = getGsap();
    if (gsap && gsap.utils && typeof gsap.utils.toArray === "function") {
      try {
        return gsap.utils
          .toArray(input, scope)
          .filter((el) => el instanceof Element);
      } catch {
        // Fallback below if selector cannot be parsed directly
      }
    }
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
    if (!el || !gsap || isReducedMotion() || el.dataset.counterAnimated === "1") {
      return;
    }
    const raw = (el.textContent || "").trim();
    if (!/^\d+$/.test(raw)) return;
    const target = Number.parseInt(raw, 10);
    if (!Number.isFinite(target) || target <= 0) return;

    el.dataset.counterAnimated = "1";
    const proxy = { value: 0 };
    gsap.to(proxy, {
      value: target,
      duration: 0.9,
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
    if (
      !headingEl ||
      headingEl.dataset.wordsSplit === "1" ||
      headingEl.classList.contains("typing-host") ||
      headingEl.id === "hero-statement" ||
      headingEl.id === "lab-hero-heading" ||
      headingEl.id === "products-hero-heading" ||
      headingEl.id === "developers-hero-heading"
    ) {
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

  function animateDrawSvg(svgEl, options) {
    const gsap = ensureGsapReady();
    if (!svgEl || !gsap || isReducedMotion()) return;
    const opts = options || {};
    const shapes = resolveTargets("path, rect, circle, line, polyline, polygon", svgEl).filter(
      (shape) => typeof shape.getTotalLength === "function"
    );
    if (!shapes.length) return;

    shapes.forEach((shape) => {
      try {
        const len = Math.max(8, Math.ceil(shape.getTotalLength()));
        shape.dataset.origDash = shape.getAttribute("stroke-dasharray") || "";
        gsap.set(shape, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 0.25,
        });
      } catch {
        // Ignore unmeasurable geometry
      }
    });

    gsap.to(shapes, {
      strokeDashoffset: 0,
      opacity: 1,
      duration: opts.duration || 0.72,
      stagger: opts.stagger || 0.032,
      ease: "power2.out",
      clearProps: "strokeDashoffset",
      onComplete() {
        shapes.forEach((shape) => {
          if (shape.dataset.origDash) {
            shape.setAttribute("stroke-dasharray", shape.dataset.origDash);
          } else {
            shape.removeAttribute("stroke-dasharray");
          }
        });
      },
    });
  }

  function setupScrollProgressBar() {
    const gsap = ensureGsapReady();
    const ScrollTrigger = getScrollTrigger();
    if (!gsap || !ScrollTrigger || isReducedMotion()) return;
    if (document.getElementById("iedc-scroll-progress")) return;

    const bar = document.createElement("div");
    bar.id = "iedc-scroll-progress";
    bar.className = "iedc-scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    gsap.to(bar, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: document.documentElement,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.16,
      },
    });
  }

  function initHomeHero() {
    const gsap = ensureGsapReady();
    if (!gsap) return;

    const heroSection = document.querySelector(".hero-studio-grid");
    if (!heroSection || heroSection.dataset.heroAnimated === "1") return;
    heroSection.dataset.heroAnimated = "1";

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        noReduce: "(prefers-reduced-motion: no-preference)",
      },
      (context) => {
        if (context.conditions.reduceMotion) return;

        const copyCol = heroSection.querySelector(".hero-copy-col");
        const eyebrow = heroSection.querySelector("h1")?.previousElementSibling;
        const headline = heroSection.querySelector("h1");
        const usesTyping = Boolean(
          headline &&
            (headline.id === "hero-statement" ||
              headline.id === "lab-hero-heading" ||
              headline.id === "products-hero-heading" ||
              headline.id === "developers-hero-heading" ||
              headline.classList.contains("typing-host"))
        );
        const headlineWords = usesTyping ? [] : splitHeadingWords(headline);
        const subhead =
          document.getElementById("hero-subhead") ||
          heroSection.querySelector("#lab-hero-copy > p");
        const disciplineBtns = heroSection.querySelectorAll(".hero-discipline-btn");
        const ctaRow = heroSection.querySelector(".hero-cta-row");
        const statItems = heroSection.querySelectorAll("dl > div");
        const deck = heroSection.querySelector(".hero-specimen-col");
        const bayRows = heroSection.querySelectorAll("#lab-bay-roster > button");
        const stripTags = heroSection
          .closest("section")
          ?.querySelectorAll(".border-t span");

        const tl = gsap.timeline({
          defaults: { ease: "power3.out", duration: 0.45 },
        });

        if (eyebrow) {
          tl.from(eyebrow, {
            y: 12,
            opacity: 0,
            duration: 0.4,
            clearProps: "transform,opacity",
          });
        }

        if (!usesTyping && headlineWords.length > 0) {
          tl.from(
            headlineWords,
            {
              yPercent: 112,
              opacity: 0,
              duration: 0.56,
              stagger: 0.045,
              ease: "power4.out",
              clearProps: "transform,opacity",
            },
            "<0.08"
          );
        } else if (!usesTyping && headline) {
          tl.from(headline, {
            y: 14,
            opacity: 0,
            duration: 0.48,
            clearProps: "transform,opacity",
          });
        }

        if (subhead) {
          tl.from(
            subhead,
            {
              y: 10,
              opacity: 0,
              duration: 0.42,
              clearProps: "transform,opacity",
            },
            "<0.14"
          );
        }

        if (disciplineBtns.length) {
          tl.from(
            disciplineBtns,
            {
              y: 12,
              opacity: 0,
              duration: 0.38,
              stagger: 0.045,
              clearProps: "transform,opacity",
            },
            "<0.08"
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
            "<0.08"
          );
        }

        if (deck) {
          tl.from(
            deck,
            {
              y: 18,
              opacity: 0,
              scale: 0.984,
              duration: 0.54,
              clearProps: "transform,opacity",
            },
            0.08
          );
        }

        if (bayRows.length) {
          tl.from(
            bayRows,
            {
              x: 12,
              opacity: 0,
              duration: 0.36,
              stagger: 0.055,
              clearProps: "transform,opacity",
            },
            0.22
          );
        }

        if (copyCol && stripTags && stripTags.length > 0 && heroSection.closest("section")?.id !== "selected") {
          const stripEl = heroSection.closest("section")?.querySelector(":scope > .border-t");
          if (stripEl) {
            tl.from(
              stripEl.querySelectorAll("span"),
              {
                y: 6,
                opacity: 0,
                duration: 0.3,
                stagger: 0.025,
                clearProps: "transform,opacity",
              },
              "-=0.2"
            );
          }
        }

        [
          "stat-active",
          "stat-builds",
          "stat-domains",
          "lab-instrument-count",
          "lab-bookings-count",
          "dev-count",
          "dev-pages-count",
          "dev-layers-count",
          "prod-count",
          "prod-stock-count",
          "prod-orders-count",
        ].forEach((id) => {
          animateCounter(document.getElementById(id), 2);
        });

        const ScrollTrigger = getScrollTrigger();
        const parallaxTrigger =
          document.getElementById("hero-grid-backdrop") ||
          document.getElementById("lab-grid-backdrop") ||
          document.getElementById("dev-grid-backdrop") ||
          document.getElementById("prod-grid-backdrop");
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
    );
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
        interval: 0.08,
        batchMax: 6,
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
        "#selected > div:first-child h2, #works > div:first-child h2, #capabilities > div:first-child h2, #people > div:first-child h2, #contact h2, main section h1, #equipment h2, #inventory h2, #safety h2, #book h2, #submit h2, #anatomy h2, #dna h2, #story h2, #project-detail-root h1, #project-detail-root section h2"
      )
    ).filter((el) => {
      if (
        el.id === "dev-hero-title" ||
        el.id === "dev-signature-heading" ||
        el.id === "hero-statement" ||
        el.id === "lab-hero-heading" ||
        el.id === "products-hero-heading" ||
        el.id === "developers-hero-heading" ||
        el.classList.contains("typing-host") ||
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

    revealElements(
      "#selected > div:first-child > p, #works > div:first-child > p, #capabilities > div:first-child > p, #people > div:first-child > p, #equipment > div:first-child > p, #inventory > div:first-child > p, #safety > div:first-child > p, #book > div:first-child > p, #submit > div:first-child > p",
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

    revealElements("#products-catalog-grid > article", {
      batch: true,
      y: 14,
      stagger: 0.06,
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

    const detailBlocks = resolveTargets("#project-detail-root > section, #project-detail-root > nav");
    if (detailBlocks.length > 0) {
      revealElements(detailBlocks, { batch: true, y: 14, duration: 0.45 });
    }
  }

  function bindInteractiveTilt(el, maxTiltDeg) {
    const gsap = ensureGsapReady();
    if (
      !gsap ||
      !hasFinePointer() ||
      isReducedMotion() ||
      !el ||
      el.dataset.tiltBound === "1"
    ) {
      return;
    }
    el.dataset.tiltBound = "1";
    el.classList.add("studio-tilt-card");

    const maxDeg = maxTiltDeg || 2.4;
    const rxTo = gsap.quickTo(el, "rotationX", { duration: 0.42, ease: "power3.out" });
    const ryTo = gsap.quickTo(el, "rotationY", { duration: 0.42, ease: "power3.out" });
    const mapX = gsap.utils.mapRange(0, 1, -maxDeg, maxDeg);
    const mapY = gsap.utils.mapRange(0, 1, maxDeg, -maxDeg);

    gsap.set(el, { transformPerspective: 1100 });

    el.addEventListener(
      "pointermove",
      (e) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = gsap.utils.clamp(0, 1, (e.clientX - rect.left) / rect.width);
        const ny = gsap.utils.clamp(0, 1, (e.clientY - rect.top) / rect.height);
        ryTo(mapX(nx));
        rxTo(mapY(ny));
        el.style.setProperty("--glare-x", `${(nx * 100).toFixed(1)}%`);
        el.style.setProperty("--glare-y", `${(ny * 100).toFixed(1)}%`);
        el.style.setProperty("--glare-opacity", "1");
      },
      { passive: true }
    );

    el.addEventListener("pointerleave", () => {
      rxTo(0);
      ryTo(0);
      el.style.setProperty("--glare-opacity", "0");
    });
  }

  function bindMagnetic(el, pullPx) {
    const gsap = ensureGsapReady();
    if (
      !gsap ||
      !hasFinePointer() ||
      isReducedMotion() ||
      !el ||
      el.dataset.magneticBound === "1"
    ) {
      return;
    }
    el.dataset.magneticBound = "1";
    el.classList.add("gsap-magnetic");

    const pull = pullPx || 4;
    const xTo = gsap.quickTo(el, "x", { duration: 0.3, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.3, ease: "power3.out" });
    const mapCoord = gsap.utils.mapRange(-0.5, 0.5, -pull, pull);

    el.addEventListener(
      "pointermove",
      (e) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rx = gsap.utils.clamp(-0.5, 0.5, (e.clientX - rect.left) / rect.width - 0.5);
        const ry = gsap.utils.clamp(-0.5, 0.5, (e.clientY - rect.top) / rect.height - 0.5);
        xTo(mapCoord(rx));
        yTo(mapCoord(ry));
      },
      { passive: true }
    );

    el.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  }

  function bindPress(el, scaleDown) {
    const gsap = ensureGsapReady();
    if (gsap && el && el.dataset.pressBound !== "1") {
      el.dataset.pressBound = "1";
      const s = scaleDown || 0.972;
      el.addEventListener("pointerdown", () => {
        if (isReducedMotion()) return;
        gsap.to(el, { scale: s, duration: 0.12, ease: "power2.out", overwrite: "auto" });
      });
      const reset = () => {
        if (isReducedMotion()) return;
        gsap.to(el, {
          scale: 1,
          duration: 0.28,
          ease: "back.out(1.7)",
          overwrite: "auto",
          clearProps: "scale",
        });
      };
      el.addEventListener("pointerup", reset);
      el.addEventListener("pointercancel", reset);
      el.addEventListener("pointerleave", reset);
      return;
    }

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
    const gsap = ensureGsapReady();
    if (gsap && hasFinePointer() && !isReducedMotion() && el && el.dataset.hoverBound !== "1") {
      el.dataset.hoverBound = "1";
      const targetY = yOffset || -3;
      const yTo = gsap.quickTo(el, "y", { duration: 0.28, ease: "power3.out" });
      el.addEventListener("pointerenter", () => yTo(targetY));
      el.addEventListener("pointerleave", () => yTo(0));
      return;
    }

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
    if (isReducedMotion()) return;
    const root = scope || document;

    root
      .querySelectorAll(".hero-cta-btn, #hero-blueprint-toggle, .spread-cta-btn, #const-quick-action")
      .forEach((el) => {
        bindMagnetic(el, 4);
        bindPress(el, 0.975);
      });

    root.querySelectorAll(".hero-discipline-btn").forEach((el) => {
      bindHoverLift(el, -2);
      bindPress(el, 0.985);
    });

    root
      .querySelectorAll(
        "#projects-grid article, #equipment-directory-grid article, #products-catalog-grid article, #home-capabilities-grid > div, #lab-capabilities-grid > div, #safety-protocols-grid > div, #related-grid article, .profile-metric-card, .profile-interactive-card"
      )
      .forEach((el) => {
        bindHoverLift(el, -3.5);
      });

    root
      .querySelectorAll(
        "#hero-specimen-deck > div, #build-of-the-month > div, .js-spread-frame, #constellation-frame"
      )
      .forEach((el) => {
        bindInteractiveTilt(el, 2);
      });

    root
      .querySelectorAll(
        "[data-specimen-idx], [data-stage-idx], [data-domain], [data-clear-chip], [data-bom-cat], [data-profile-tab], [data-tk-tab], [data-bay-group], [data-eq-cat], [data-inv-cat], [data-pick-slot], [data-jump-step], [data-arch-idx], [data-tech]"
      )
      .forEach((el) => {
        bindPress(el, 0.97);
      });
  }

  function refreshInteractive(scope) {
    bindTactile(scope || document);
  }

  function animateSwap(target, options) {
    if (isReducedMotion() || !target) return;
    const gsap = ensureGsapReady();
    const opts = options || {};

    if (gsap) {
      if (opts.staggerChildren) {
        const items = resolveTargets(
          opts.childSelector || ":scope > *",
          target
        ).slice(0, 14);
        if (items.length === 0) return;
        gsap.fromTo(
          items,
          { opacity: 0, y: opts.y ?? 10 },
          {
            opacity: 1,
            y: 0,
            duration: opts.duration ?? 0.34,
            stagger: opts.stagger ?? 0.032,
            ease: "power3.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          }
        );
        return;
      }

      const els = resolveTargets(target);
      if (els.length === 0) return;
      gsap.fromTo(
        els,
        { opacity: 0.32, y: opts.y ?? 8, scale: opts.scale ?? 0.992 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: opts.duration ?? 0.32,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform,opacity",
        }
      );
      return;
    }

    const M = getMotion();
    if (!M) return;
    const els = resolveTargets(target);
    if (els.length === 0) return;
    M.animate(
      els,
      {
        opacity: [0.35, 1],
        y: [opts.y ?? 8, 0],
        scale: [opts.scale ?? 0.992, 1],
      },
      { duration: opts.duration ?? 0.32, ease: EASE_STUDIO }
    );
  }

  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (
      typeof CSS === "undefined" ||
      typeof CSS.supports !== "function" ||
      !CSS.supports("transition-behavior", "allow-discrete") ||
      !document.body
    ) {
      supportsDisplayTransition = false;
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText =
      "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("overlay", "auto") &&
      canTransitionDisplay()
    );
  }

  async function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit() && typeof dialog.getAnimations === "function") {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  }

  function wireDialogExitMotion(scope) {
    (scope || document).querySelectorAll("dialog.lab-dialog").forEach((dlg) => {
      if (dlg.dataset.exitWired === "1") return;
      dlg.dataset.exitWired = "1";
      dlg.addEventListener("cancel", (e) => {
        if (!supportsTopLayerExit()) {
          e.preventDefault();
          closeDialog(dlg);
        }
      });
    });
  }

  function animateDialogOpen(dialogEl) {
    if (!dialogEl) return;
    wireDialogExitMotion(dialogEl.parentElement || document);
  }

  function animatePipelineProgress(barEl, targetFraction) {
    if (!barEl) return;
    const gsap = ensureGsapReady();
    if (!gsap || isReducedMotion()) {
      barEl.style.transform = `scaleX(${targetFraction})`;
      return;
    }
    gsap.to(barEl, {
      scaleX: targetFraction,
      duration: 0.42,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  function initSubpageEntrance() {
    const gsap = ensureGsapReady();
    if (!gsap || isReducedMotion()) return;
    const authCard = document.querySelector("#auth-root > div, #profile-root > div");
    if (authCard && authCard.dataset.entranceDone !== "1") {
      authCard.dataset.entranceDone = "1";
      gsap.from(authCard, {
        opacity: 0,
        y: 12,
        duration: 0.4,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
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

    setupScrollProgressBar();
    initHomeHero();
    initSubpageEntrance();
    setupScrollReveals();
    wireDialogExitMotion(document);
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
    splitHeadingWords,
    revealElements,
    bindTactile,
    refreshInteractive,
    animateSwap,
    animateDialogOpen,
    closeDialog,
    animatePipelineProgress,
    animateDrawSvg,
    setupScrollReveals,
    refreshScroll,
  };
})();
