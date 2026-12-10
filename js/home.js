(function () {
  const {
    HARDWARE_DOMAINS,
    HARDWARE_PROJECTS,
    siteConfig,
    getProjectBySlug,
    getSelectedProjects,
    getUniqueYears,
    getDomainCounts,
    filterProjects,
    escapeHtml,
    ICONS,
    statusBadgeHtml,
    renderProjectCardHtml,
    bindSaveButtons,
    renderHeader,
    setActiveNavKey,
    renderFooter,
    renderBenchGrid,
    observeOffscreenElement,
    renderLabCapabilities,
    renderLabPipeline,
  } = window.IEDC;

  renderHeader("selected");
  renderFooter();
  renderBenchGrid("hero-grid-backdrop");

  // Re-render header badge count when bookmarks change
  if (window.IEDCAuth) {
    window.IEDCAuth.subscribe(() => {
      renderHeader("selected");
    });
  }

  // Hero Metadata & Metrics
  const years = getUniqueYears();
  const yearsRange =
    years.length > 1
      ? `${years[years.length - 1]}–${years[0]}`
      : String(years[0]);

  const elLoc = document.getElementById("hero-location");
  const elStmt = document.getElementById("hero-statement");
  const elSub = document.getElementById("hero-subhead");
  const elBuilds = document.getElementById("stat-builds");
  const elDomains = document.getElementById("stat-domains");
  const elCohorts = document.getElementById("stat-cohorts");
  const elCtaLoc = document.getElementById("cta-location");

  function measureTextLines(containerEl, text) {
    const wordMatches = Array.from(text.matchAll(/\S+/g));
    if (wordMatches.length <= 1) return [{ text, start: 0, end: text.length }];

    const textNode = containerEl.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) {
      return [{ text, start: 0, end: text.length }];
    }

    const range = document.createRange();
    const lines = [];
    let lineStart = wordMatches[0].index;
    let prevWordEnd = lineStart + wordMatches[0][0].length;
    let currentTop = null;

    for (let i = 0; i < wordMatches.length; i += 1) {
      const start = wordMatches[i].index;
      const end = start + wordMatches[i][0].length;
      range.setStart(textNode, start);
      range.setEnd(textNode, end);
      const rects = range.getClientRects();
      const top = rects.length > 0 ? Math.round(rects[0].top) : currentTop;

      if (currentTop !== null && top !== null && Math.abs(top - currentTop) > 4) {
        lines.push({
          text: text.slice(lineStart, prevWordEnd),
          start: lineStart,
          end: prevWordEnd,
        });
        lineStart = start;
        currentTop = top;
      } else if (currentTop === null) {
        currentTop = top;
      }

      prevWordEnd = end;
    }

    lines.push({
      text: text.slice(lineStart),
      start: lineStart,
      end: text.length,
    });
    return lines.length > 0 ? lines : [{ text, start: 0, end: text.length }];
  }

  function extractAccentRange(el, fullText) {
    const accentEl = el.querySelector(".text-lab");
    if (!accentEl) return null;
    const accentText = (accentEl.textContent || "").replace(/\s+/g, " ").trim();
    if (!accentText) return null;
    const start = fullText.indexOf(accentText);
    if (start === -1) return null;
    return { start, end: start + accentText.length, className: "text-lab" };
  }

  function startHeroTyping(el, fullText) {
    if (!el || !fullText) return;
    const existingText = (el.textContent || "").replace(/\s+/g, " ").trim();
    const hasMatchingHtml = existingText === fullText && el.children.length > 0;
    const finalHtml = hasMatchingHtml ? el.innerHTML : null;
    const accentRange = hasMatchingHtml ? extractAccentRange(el, fullText) : null;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      if (!hasMatchingHtml) {
        el.textContent = fullText;
      }
      return;
    }

    el.classList.add("typing-host");
    el.innerHTML = `<span class="sr-only">${escapeHtml(fullText)}</span><span class="typing-ghost" aria-hidden="true">${escapeHtml(fullText)}</span><span class="typing-overlay" aria-hidden="true"></span>`;

    const ghostEl = el.querySelector(".typing-ghost");
    const overlayEl = el.querySelector(".typing-overlay");
    if (!ghostEl || !overlayEl) return;

    const caretEl = document.createElement("span");
    caretEl.className = "typing-caret is-blinking";

    let lines = measureTextLines(ghostEl, fullText);
    let lineNodes = [];
    let activeLineIdx = -1;
    let typedTotal = 0;
    let totalChars = lines.reduce((sum, line) => sum + line.text.length, 0);
    let rafId = 0;
    let timerId = 0;
    let finished = false;
    let lastWidth = el.clientWidth;

    function createLineSegments(line, span) {
      const { text, start, end } = line;
      const segments = [];

      function addPlain(segText) {
        const textNode = document.createTextNode("");
        span.appendChild(textNode);
        segments.push({ text: segText, textNode });
      }

      function addAccent(segText) {
        const accentSpan = document.createElement("span");
        accentSpan.className = accentRange.className;
        const textNode = document.createTextNode("");
        accentSpan.appendChild(textNode);
        span.appendChild(accentSpan);
        segments.push({ text: segText, textNode });
      }

      if (accentRange) {
        const localStart = Math.max(0, accentRange.start - start);
        const localEnd = Math.min(text.length, accentRange.end - start);
        if (localStart < localEnd) {
          if (localStart > 0) addPlain(text.slice(0, localStart));
          addAccent(text.slice(localStart, localEnd));
          if (localEnd < text.length) addPlain(text.slice(localEnd));
          return segments;
        }
      }

      addPlain(text);
      return segments;
    }

    function buildLines(progressCount) {
      overlayEl.textContent = "";
      lineNodes = lines.map((line) => {
        const span = document.createElement("span");
        span.className = "typing-line";
        const segments = createLineSegments(line, span);
        overlayEl.appendChild(span);
        return { span, segments, length: line.text.length };
      });
      activeLineIdx = -1;
      applyProgress(progressCount);
    }

    function applyProgress(progressCount) {
      let remaining = progressCount;
      let nextActiveIdx = lines.length - 1;

      for (let i = 0; i < lineNodes.length; i += 1) {
        const { segments, length: lineLen } = lineNodes[i];
        if (remaining >= lineLen && i < lineNodes.length - 1) {
          for (let s = 0; s < segments.length; s += 1) {
            const seg = segments[s];
            if (seg.textNode.nodeValue !== seg.text) {
              seg.textNode.nodeValue = seg.text;
            }
          }
          remaining -= lineLen;
        } else {
          let lineRemaining = Math.max(0, Math.min(lineLen, remaining));
          for (let s = 0; s < segments.length; s += 1) {
            const seg = segments[s];
            const sliceLen = Math.max(0, Math.min(seg.text.length, lineRemaining));
            const nextValue = seg.text.slice(0, sliceLen);
            if (seg.textNode.nodeValue !== nextValue) {
              seg.textNode.nodeValue = nextValue;
            }
            lineRemaining -= sliceLen;
          }
          nextActiveIdx = i;
          remaining = 0;
          for (let j = i + 1; j < lineNodes.length; j += 1) {
            const nextSegs = lineNodes[j].segments;
            for (let s = 0; s < nextSegs.length; s += 1) {
              if (nextSegs[s].textNode.nodeValue !== "") {
                nextSegs[s].textNode.nodeValue = "";
              }
            }
          }
          break;
        }
      }

      if (activeLineIdx !== nextActiveIdx && lineNodes[nextActiveIdx]) {
        activeLineIdx = nextActiveIdx;
        lineNodes[activeLineIdx].span.appendChild(caretEl);
      }
    }

    function relayoutLines() {
      if (finished) return;
      const nextLines = measureTextLines(ghostEl, fullText);
      const changed =
        nextLines.length !== lines.length ||
        nextLines.some((line, idx) => line.text !== lines[idx].text);
      if (!changed) return;

      const prevTotal = totalChars || 1;
      const ratio = typedTotal / prevTotal;
      lines = nextLines;
      totalChars = lines.reduce((sum, line) => sum + line.text.length, 0);
      typedTotal = Math.min(totalChars, Math.round(ratio * totalChars));
      buildLines(typedTotal);
    }

    buildLines(0);

    const CHAR_INTERVAL_MS = 32;
    const START_DELAY_MS = 420;
    const HOLD_CARET_MS = 1400;
    let lastTick = 0;

    function frame(now) {
      if (finished) return;
      if (!lastTick) lastTick = now;

      if (now - lastTick >= CHAR_INTERVAL_MS) {
        lastTick = now;
        typedTotal += 1;
        caretEl.classList.remove("is-blinking");
        applyProgress(typedTotal);

        if (typedTotal >= totalChars) {
          finished = true;
          if (resizeObserver) resizeObserver.disconnect();
          caretEl.classList.add("is-blinking");
          timerId = window.setTimeout(() => {
            caretEl.classList.remove("is-blinking");
            caretEl.classList.add("is-done");
            timerId = window.setTimeout(() => {
              el.classList.remove("typing-host");
              if (finalHtml !== null) {
                el.innerHTML = finalHtml;
              } else {
                el.textContent = fullText;
              }
            }, 460);
          }, HOLD_CARET_MS);
          return;
        }
      }

      rafId = window.requestAnimationFrame(frame);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        relayoutLines();
      });
    }

    let resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => {
        if (finished) return;
        const nextWidth = el.clientWidth;
        if (Math.abs(nextWidth - lastWidth) > 2) {
          lastWidth = nextWidth;
          relayoutLines();
        }
      });
      resizeObserver.observe(el);
    }

    timerId = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(frame);
    }, START_DELAY_MS);

    window.addEventListener(
      "pagehide",
      () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        if (timerId) window.clearTimeout(timerId);
        if (resizeObserver) resizeObserver.disconnect();
      },
      { once: true }
    );
  }

  if (elLoc) elLoc.textContent = siteConfig.location;
  if (elStmt) startHeroTyping(elStmt, siteConfig.heroStatement);
  if (elSub) elSub.textContent = siteConfig.heroSubhead;
  if (elBuilds) elBuilds.textContent = String(HARDWARE_PROJECTS.length).padStart(2, "0");
  if (elDomains) elDomains.textContent = String(HARDWARE_DOMAINS.length).padStart(2, "0");
  if (elCohorts) elCohorts.textContent = yearsRange;
  if (elCtaLoc) elCtaLoc.textContent = siteConfig.location;

  const tickerEl = document.getElementById("hero-ticker");
  const TICKER_ITEMS = [
    "STM32 DEVELOPMENT",
    "PCB DESIGN",
    "ROBOTICS",
    "CAD / CAM",
    "FIRMWARE",
  ];
  let tickerIdx = 0;
  if (
    tickerEl &&
    !(
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  ) {
    const tickerTimer = window.setInterval(() => {
      tickerIdx = (tickerIdx + 1) % TICKER_ITEMS.length;
      const nextLabel = TICKER_ITEMS[tickerIdx];
      if (window.Motion && typeof window.Motion.animate === "function") {
        window.Motion.animate(
          tickerEl,
          { opacity: [1, 0], y: [0, -5] },
          { duration: 0.16, ease: "easeIn" }
        ).finished.then(() => {
          tickerEl.textContent = nextLabel;
          window.Motion.animate(
            tickerEl,
            { opacity: [0, 1], y: [5, 0] },
            { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
          );
        });
      } else {
        tickerEl.style.opacity = "0";
        window.setTimeout(() => {
          tickerEl.textContent = nextLabel;
          tickerEl.style.opacity = "1";
        }, 160);
      }
    }, 2600);
    window.addEventListener("pagehide", () => window.clearInterval(tickerTimer), {
      once: true,
    });
  }

  // Hero Interactive Studio Showcase (3 flagship specimens + pins + CAD blueprint)
  const specimenRoot = document.getElementById("hero-specimen-deck");
  const specimenSlugs = [
    "autonomous-warehouse-rover",
    "emg-bionic-prosthetic-hand",
    "artix7-fpga-dsp-analyzer",
  ];
  const SPECIMEN_BLUEPRINTS = {
    "autonomous-warehouse-rover": `
      <svg viewBox="0 0 640 400" class="size-full" fill="none" aria-hidden="true">
        <defs>
          <pattern id="bp-agv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" stroke="#0e5a4c" stroke-opacity="0.16" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="640" height="400" fill="url(#bp-agv-grid)"/>
        <g stroke="#0e5a4c" stroke-width="1.5">
          <rect x="200" y="95" width="240" height="210" rx="10" fill="#ffffff" fill-opacity="0.7"/>
          <rect x="158" y="108" width="32" height="58" rx="4" stroke="#9e4314" fill="#e4eeeb" fill-opacity="0.8"/>
          <rect x="450" y="108" width="32" height="58" rx="4" stroke="#9e4314" fill="#e4eeeb" fill-opacity="0.8"/>
          <rect x="158" y="234" width="32" height="58" rx="4" stroke="#9e4314" fill="#e4eeeb" fill-opacity="0.8"/>
          <rect x="450" y="234" width="32" height="58" rx="4" stroke="#9e4314" fill="#e4eeeb" fill-opacity="0.8"/>
          <circle cx="320" cy="145" r="34" stroke-dasharray="5 3"/>
          <circle cx="320" cy="145" r="14" fill="#e4eeeb"/>
          <rect x="255" y="198" width="130" height="62" rx="4" stroke-dasharray="4 3"/>
          <line x1="200" y1="330" x2="440" y2="330" stroke-width="1"/>
          <line x1="200" y1="322" x2="200" y2="338" stroke-width="1"/>
          <line x1="440" y1="322" x2="440" y2="338" stroke-width="1"/>
        </g>
        <g fill="#0e5a4c" font-family="IBM Plex Mono, monospace" font-size="11">
          <text x="320" y="348" text-anchor="middle">CHASSIS WIDTH 460 mm · ±2.5 cm SLAM</text>
          <text x="320" y="234" text-anchor="middle" fill="#9e4314">JETSON ORIN NANO + STM32F405 CAN</text>
          <text x="320" y="76" text-anchor="middle">360° RPLIDAR A2M12 SCAN PLANE</text>
        </g>
      </svg>
    `,
    "emg-bionic-prosthetic-hand": `
      <svg viewBox="0 0 640 400" class="size-full" fill="none" aria-hidden="true">
        <defs>
          <pattern id="bp-emg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" stroke="#0e5a4c" stroke-opacity="0.16" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="640" height="400" fill="url(#bp-emg-grid)"/>
        <g stroke="#0e5a4c" stroke-width="1.5">
          <rect x="240" y="155" width="160" height="118" rx="14" fill="#ffffff" fill-opacity="0.72"/>
          <rect x="246" y="74" width="26" height="72" rx="6" fill="#e4eeeb" fill-opacity="0.65"/>
          <rect x="284" y="60" width="26" height="86" rx="6" fill="#e4eeeb" fill-opacity="0.65"/>
          <rect x="322" y="64" width="26" height="82" rx="6" fill="#e4eeeb" fill-opacity="0.65"/>
          <rect x="360" y="84" width="26" height="62" rx="6" fill="#e4eeeb" fill-opacity="0.65"/>
          <rect x="180" y="182" width="50" height="26" rx="6" stroke="#9e4314"/>
          <path d="M259 155 V295 M297 155 V295 M335 155 V295 M373 155 V295" stroke="#9e4314" stroke-dasharray="4 3"/>
          <rect x="260" y="295" width="120" height="46" rx="4" fill="#ffffff" fill-opacity="0.75"/>
        </g>
        <g fill="#0e5a4c" font-family="IBM Plex Mono, monospace" font-size="11">
          <text x="320" y="42" text-anchor="middle">PA12 CARBON-NYLON TENDON LINKAGE</text>
          <text x="320" y="322" text-anchor="middle" fill="#9e4314">INA333 EMG AFE + RP2040 (85 ms)</text>
        </g>
      </svg>
    `,
    "artix7-fpga-dsp-analyzer": `
      <svg viewBox="0 0 640 400" class="size-full" fill="none" aria-hidden="true">
        <defs>
          <pattern id="bp-fpga-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" stroke="#0e5a4c" stroke-opacity="0.16" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="640" height="400" fill="url(#bp-fpga-grid)"/>
        <g stroke="#0e5a4c" stroke-width="1.5">
          <rect x="76" y="148" width="108" height="88" rx="6" fill="#ffffff" fill-opacity="0.75"/>
          <rect x="236" y="128" width="166" height="128" rx="6" stroke="#9e4314" fill="#ffffff" fill-opacity="0.8"/>
          <rect x="454" y="148" width="112" height="88" rx="6" fill="#ffffff" fill-opacity="0.75"/>
          <path d="M184 192 H236 M402 192 H454" stroke-width="2" marker-end="url(#arrow)"/>
          <path d="M96 310 C130 310 144 265 178 278 C210 290 226 318 260 284 C294 252 318 320 358 292 C398 264 420 308 462 308 H548" stroke="#9e4314" stroke-width="1.6"/>
        </g>
        <g fill="#0e5a4c" font-family="IBM Plex Mono, monospace" font-size="11">
          <text x="130" y="188" text-anchor="middle">BNC + OPA1612</text>
          <text x="130" y="206" text-anchor="middle">CS5361 24-BIT</text>
          <text x="319" y="184" text-anchor="middle" fill="#9e4314">ARTIX-7 XC7A35T</text>
          <text x="319" y="204" text-anchor="middle">1024-PT SDF FFT</text>
          <text x="510" y="188" text-anchor="middle">SPI 60 FPS</text>
          <text x="510" y="206" text-anchor="middle">IPS READOUT</text>
          <text x="320" y="346" text-anchor="middle">192 kSPS · 96 dB DYNAMIC RANGE · 5.3 ms LATENCY</text>
        </g>
      </svg>
    `,
  };
  const specimens = specimenSlugs
    .map((slug) => getProjectBySlug(slug))
    .filter(Boolean);
  let activeSpecimenIdx = 0;
  let activeHeroPinId =
    (specimens[0] && specimens[0].calloutPins && specimens[0].calloutPins[0]?.id) ||
    null;
  let heroBlueprintOpen = false;
  let specimenDeckMounted = false;

  function renderSpecimenDeck(focusSelector, motionMode) {
    if (!specimenRoot || specimens.length === 0) return;
    const current = specimens[activeSpecimenIdx] || specimens[0];
    const pins = current.calloutPins || [];
    const selectedPin =
      pins.find((p) => p.id === activeHeroPinId) || pins[0] || null;
    if (selectedPin) activeHeroPinId = selectedPin.id;
    const blueprintSvg =
      SPECIMEN_BLUEPRINTS[current.slug] || SPECIMEN_BLUEPRINTS["autonomous-warehouse-rover"];

    const pinsHtml = pins
      .map((pin, idx) => {
        const isPinActive = selectedPin && pin.id === selectedPin.id;
        return `
          <button
            type="button"
            data-hero-pin="${escapeHtml(pin.id)}"
            aria-label="${escapeHtml(pin.label)}: ${escapeHtml(pin.spec)}"
            aria-pressed="${isPinActive ? "true" : "false"}"
            style="left:${pin.xPercent}%;top:${pin.yPercent}%;"
            class="hover-pin-scale group absolute z-10 flex size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 font-mono text-[0.6875rem] font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isPinActive
                ? "callout-pin-active border-white bg-copper text-white shadow-md scale-110"
                : "border-white/95 bg-card/95 text-foreground shadow-sm hover:border-lab hover:text-lab"
            }"
          >
            ${idx + 1}
          </button>
        `;
      })
      .join("");

    specimenRoot.innerHTML = `
      <div class="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/80 px-4 py-2.5">
          <div class="inline-flex items-center gap-2 text-xs font-medium">
            <span class="font-mono tabular-nums text-lab">0${activeSpecimenIdx + 1} / 0${specimens.length}</span>
            <span aria-hidden="true" class="text-border">·</span>
            <span>${escapeHtml(current.domain)}</span>
            <span aria-hidden="true" class="hidden text-border sm:inline">·</span>
            <span class="hidden font-mono text-[0.6875rem] text-muted-foreground sm:inline">${escapeHtml(current.primaryPlatform)}</span>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              id="hero-blueprint-toggle"
              aria-pressed="${heroBlueprintOpen ? "true" : "false"}"
              class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[0.6875rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                heroBlueprintOpen
                  ? "border-lab bg-lab text-white"
                  : "border-border bg-card text-muted-foreground hover:border-lab/50 hover:text-lab"
              }"
            >
              ${ICONS.circuitBoard("size-3.5")}
              <span>${heroBlueprintOpen ? "Photo View" : "CAD Blueprint"}</span>
            </button>
            ${statusBadgeHtml(current.status, false)}
          </div>
        </div>

        <div class="group relative aspect-16/10 w-full overflow-hidden bg-muted">
          <img
            src="${escapeHtml(current.coverImage)}"
            alt="${escapeHtml(current.title)}"
            width="1280"
            height="720"
            fetchpriority="high"
            class="hover-zoom-media h-full w-full object-cover animate-enter"
          />

          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
          ></div>

          ${!heroBlueprintOpen ? pinsHtml : ""}

          <div class="hero-blueprint-overlay ${heroBlueprintOpen ? "is-revealed" : ""} absolute inset-0 z-20 flex flex-col justify-between p-4">
            <div class="flex items-center justify-between font-mono text-[0.6875rem] uppercase tracking-wider text-lab">
              <span>CAD Schematic Overlay · ${escapeHtml(current.title.split("—")[0].trim())}</span>
              <span class="text-copper">${escapeHtml(current.semester)}</span>
            </div>
            <div class="my-auto h-[84%] w-full">
              ${blueprintSvg}
            </div>
          </div>

          ${
            selectedPin && !heroBlueprintOpen
              ? `
            <div aria-live="polite" class="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/15 bg-primary/90 px-3 py-2 text-primary-foreground backdrop-blur-sm">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="size-1.5 rounded-full bg-copper"></span>
                  <span class="font-heading text-xs font-semibold">${escapeHtml(selectedPin.label)}</span>
                  <span class="font-mono text-[0.6875rem] text-white/75">${escapeHtml(selectedPin.spec)}</span>
                </div>
                <p class="mt-0.5 truncate text-[0.6875rem] text-white/80">${escapeHtml(selectedPin.detail)}</p>
              </div>
              <span class="hidden font-mono text-[0.625rem] uppercase tracking-wider text-white/65 sm:inline">Hover or tap pins</span>
            </div>
          `
              : ""
          }
        </div>

        <div role="tabpanel" class="flex flex-col gap-3.5 bg-card p-4 sm:p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="truncate font-heading text-lg font-bold text-foreground">${escapeHtml(current.title)}</h2>
              <p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">${escapeHtml(current.tagline)}</p>
            </div>
            <a
              href="project.html?slug=${encodeURIComponent(current.slug)}"
              class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:border-lab hover:bg-lab hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Inspect Build</span>
              ${ICONS.arrowUpRight("size-3.5")}
            </a>
          </div>

          <dl class="grid grid-cols-2 gap-3 border-y border-border/80 py-2.5 sm:grid-cols-4">
            ${(current.keySpecs || [])
              .slice(0, 4)
              .map(
                (spec) => `
              <div class="min-w-0">
                <dt class="truncate font-mono text-[0.625rem] uppercase tracking-wider text-muted-foreground">${escapeHtml(spec.label)}</dt>
                <dd class="mt-0.5 truncate font-mono text-xs font-semibold tabular-nums text-foreground">${escapeHtml(spec.value)}</dd>
              </div>
            `
              )
              .join("")}
          </dl>

          <div role="tablist" aria-label="Featured bench specimens" class="grid grid-cols-3 gap-1.5">
            ${specimens
              .map((item, idx) => {
                const isSelected = idx === activeSpecimenIdx;
                const shortTitle = (item.title.split("—")[0] || item.title).trim();
                return `
                  <button
                    type="button"
                    role="tab"
                    tabindex="${isSelected ? "0" : "-1"}"
                    aria-selected="${isSelected ? "true" : "false"}"
                    data-specimen-idx="${idx}"
                    class="relative flex min-h-10 min-w-0 cursor-pointer flex-col items-start justify-center rounded-sm border px-2.5 py-1 text-left transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "border-lab bg-lab-soft/35 text-foreground"
                        : "border-border/80 bg-background/60 text-muted-foreground hover:border-input hover:text-foreground"
                    }"
                  >
                    ${isSelected ? '<span aria-hidden="true" class="absolute inset-x-0 top-0 h-0.5 rounded-t-sm bg-lab"></span>' : ""}
                    <span class="font-mono text-[0.625rem] tabular-nums text-lab">0${idx + 1}</span>
                    <span class="w-full truncate text-xs font-medium">${escapeHtml(shortTitle)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    specimenRoot.querySelectorAll("[data-hero-pin]").forEach((btn) => {
      const activatePin = (shouldFocus) => {
        const pinId = btn.getAttribute("data-hero-pin");
        if (pinId && pinId !== activeHeroPinId) {
          activeHeroPinId = pinId;
          renderSpecimenDeck(
            shouldFocus ? `[data-hero-pin="${pinId}"]` : undefined,
            "pin"
          );
        }
      };
      btn.addEventListener("mouseenter", () => activatePin(false));
      btn.addEventListener("click", () => activatePin(true));
    });

    const bpToggle = document.getElementById("hero-blueprint-toggle");
    if (bpToggle) {
      bpToggle.addEventListener("click", () => {
        heroBlueprintOpen = !heroBlueprintOpen;
        renderSpecimenDeck("#hero-blueprint-toggle", "blueprint");
      });
    }

    specimenRoot.querySelectorAll("[data-specimen-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextIdx = Number(btn.getAttribute("data-specimen-idx"));
        if (nextIdx !== activeSpecimenIdx) {
          activeSpecimenIdx = nextIdx;
          const nextProj = specimens[nextIdx];
          activeHeroPinId =
            (nextProj && nextProj.calloutPins && nextProj.calloutPins[0]?.id) ||
            null;
          renderSpecimenDeck(undefined, "specimen");
        }
      });
      btn.addEventListener("keydown", (e) => {
        const idx = Number(btn.getAttribute("data-specimen-idx"));
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % specimens.length;
        else if (e.key === "ArrowLeft")
          nextIdx = (idx - 1 + specimens.length) % specimens.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = specimens.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          activeSpecimenIdx = nextIdx;
          const nextProj = specimens[nextIdx];
          activeHeroPinId =
            (nextProj && nextProj.calloutPins && nextProj.calloutPins[0]?.id) ||
            null;
          renderSpecimenDeck(`[data-specimen-idx="${nextIdx}"]`, "specimen");
        }
      });
    });

    if (specimenDeckMounted && window.IEDCMotion) {
      if (motionMode === "pin") {
        const pinCard = specimenRoot.querySelector('[aria-live="polite"]');
        if (pinCard) window.IEDCMotion.animateSwap(pinCard, { y: 6, duration: 0.24 });
      } else if (motionMode === "blueprint") {
        const bpLayer = specimenRoot.querySelector(".hero-blueprint-overlay");
        if (bpLayer && heroBlueprintOpen) {
          window.IEDCMotion.animateSwap(bpLayer, { y: 8, scale: 0.985, duration: 0.34 });
        } else {
          const mediaStage = specimenRoot.querySelector(".aspect-16\\/10");
          if (mediaStage) window.IEDCMotion.animateSwap(mediaStage, { y: 4, duration: 0.28 });
        }
      } else {
        const mediaStage = specimenRoot.querySelector(".aspect-16\\/10");
        const detailsPanel = specimenRoot.querySelector('[role="tabpanel"]');
        if (mediaStage) window.IEDCMotion.animateSwap(mediaStage, { y: 10, scale: 0.99, duration: 0.36 });
        if (detailsPanel) window.IEDCMotion.animateSwap(detailsPanel, { y: 8, duration: 0.3 });
      }
      window.IEDCMotion.bindTactile(specimenRoot);
    }
    specimenDeckMounted = true;

    if (focusSelector) {
      const target = specimenRoot.querySelector(focusSelector);
      if (target) target.focus();
    }
  }

  renderSpecimenDeck();

  // Live Build of the Month Spotlight (#build-of-the-month)
  const botmRoot = document.getElementById("build-of-the-month");
  const featuredBuild = getProjectBySlug("mppt-solar-micro-inverter") || HARDWARE_PROJECTS[0];
  if (botmRoot && featuredBuild) {
    botmRoot.innerHTML = `
      <div class="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div class="grid items-stretch lg:grid-cols-12">
          <div class="relative min-h-60 overflow-hidden bg-muted lg:col-span-5">
            <img
              src="${escapeHtml(featuredBuild.coverImage)}"
              alt="${escapeHtml(featuredBuild.title)}"
              width="1280"
              height="720"
              class="hover-zoom-media h-full w-full object-cover"
            />
            <span class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-xs border border-border/80 bg-card/95 px-2.5 py-1 font-mono text-[0.6875rem] font-medium text-lab shadow-2xs backdrop-blur-xs">
              <span class="size-1.5 rounded-full bg-lab"></span>
              Build of the Month
            </span>
          </div>
          <div class="flex flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-7">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                <span>${escapeHtml(featuredBuild.domain)} · ${escapeHtml(featuredBuild.semester)}</span>
                ${statusBadgeHtml(featuredBuild.status, false)}
              </div>
              <h3 class="mt-2 font-heading text-xl font-bold text-foreground sm:text-2xl">${escapeHtml(featuredBuild.title)}</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">${escapeHtml(featuredBuild.architectureSummary)}</p>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
              <div class="flex flex-wrap items-center gap-1.5">
                ${["STM32G474", "GaN FET 400W", "Modbus RTU", "96.4% Efficiency"].map((tag) => `<span class="rounded-xs border border-border bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-foreground">${tag}</span>`).join("")}
              </div>
              <div class="flex items-center gap-3">
                <span class="text-xs text-muted-foreground">${escapeHtml(featuredBuild.team.map((m) => m.name).join(" · "))}</span>
                <a href="project.html?slug=${encodeURIComponent(featuredBuild.slug)}" class="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                  <span>Inspect Dossier</span>
                  ${ICONS.arrowUpRight("size-3.5")}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Selected Spreads (#selected)
  const spreadsRoot = document.getElementById("selected-spreads");
  const selectedProjects = getSelectedProjects();
  const activePinsBySlug = {};
  selectedProjects.forEach((p) => {
    if (p.calloutPins && p.calloutPins[0]) {
      activePinsBySlug[p.slug] = p.calloutPins[0].id;
    }
  });

  function renderSelectedSpreads(focusTargetSelector, swappedSlug) {
    if (!spreadsRoot) return;
    spreadsRoot.innerHTML = selectedProjects
      .map((project, index) => {
        const isFlipped = index % 2 === 1;
        const pins = project.calloutPins || [];
        const activePinId = activePinsBySlug[project.slug];
        const activePin =
          pins.length > 0
            ? pins.find((p) => p.id === activePinId) || pins[0]
            : null;
        const activePinIdx = activePin
          ? pins.findIndex((p) => p.id === activePin.id)
          : 0;

        const pinButtons = pins
          .map((pin, pIdx) => {
            const isSelected = activePin && activePin.id === pin.id;
            return `
              <button
                type="button"
                data-spread-slug="${escapeHtml(project.slug)}"
                data-pin-id="${escapeHtml(pin.id)}"
                data-pin-role="stage"
                style="left:${pin.xPercent}%;top:${pin.yPercent}%"
                aria-label="Inspect ${escapeHtml(pin.label)}: ${escapeHtml(pin.spec)}"
                aria-pressed="${isSelected ? "true" : "false"}"
                class="absolute inline-flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-card font-mono text-xs font-medium tabular-nums text-card shadow-xs transition-[transform,background-color,box-shadow] duration-150 ease-[var(--ease-out-expo)] before:absolute before:-inset-2 before:rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab focus-visible:ring-offset-2 active:scale-95 ${
                  isSelected
                    ? "callout-pin-active scale-110 bg-copper ring-2 ring-copper/40 ring-offset-2 ring-offset-card/90"
                    : "hover-pin-scale bg-foreground/88 hover:bg-lab"
                }"
              >
                ${pIdx + 1}
              </button>
            `;
          })
          .join("");

        const inspectorHtml = activePin
          ? `
            <div aria-live="polite" class="flex min-h-19 flex-col justify-between gap-3 border-t border-border bg-background px-4 py-3 sm:flex-row sm:items-center">
              <div class="flex flex-col gap-0.5 animate-enter">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[0.6875rem] tabular-nums text-copper">0${activePinIdx + 1} / 0${pins.length}</span>
                  <span class="text-xs font-semibold text-foreground">${escapeHtml(activePin.label)}</span>
                  <span class="font-mono text-xs text-lab">${escapeHtml(activePin.spec)}</span>
                </div>
                <p class="text-xs text-pretty text-muted-foreground">${escapeHtml(activePin.detail)}</p>
              </div>
              <div role="group" aria-label="Subsystem callouts" class="flex shrink-0 items-center gap-1.5">
                ${pins
                  .map((pin, pIdx) => {
                    const isSelected = activePin.id === pin.id;
                    return `
                      <button
                        type="button"
                        data-spread-slug="${escapeHtml(project.slug)}"
                        data-pin-id="${escapeHtml(pin.id)}"
                        data-pin-role="tab"
                        aria-label="Select subsystem ${pIdx + 1}: ${escapeHtml(pin.label)}"
                        aria-pressed="${isSelected ? "true" : "false"}"
                        class="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-sm border px-2.5 py-1 font-mono text-xs tabular-nums transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out-expo)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 sm:min-w-8 ${
                          isSelected
                            ? "border-lab bg-lab text-white"
                            : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
                        }"
                      >${pIdx + 1}</button>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `
          : "";

        return `
          <article class="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
            <div class="${isFlipped ? "lg:order-2 lg:col-span-7" : "lg:col-span-7"}">
              <div class="js-spread-frame group overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-4 py-2.5">
                  <div class="inline-flex min-w-0 flex-wrap items-center gap-2 text-xs font-medium">
                    <span class="font-mono tabular-nums text-muted-foreground">0${index + 1}</span>
                    <span aria-hidden="true" class="text-border">/</span>
                    <span>${escapeHtml(project.domain)}</span>
                    <span aria-hidden="true" class="hidden text-border sm:inline">·</span>
                    <span class="hidden font-mono text-muted-foreground sm:inline">${escapeHtml(project.primaryPlatform)}</span>
                  </div>
                  ${statusBadgeHtml(project.status, false)}
                </div>

                <div class="relative aspect-16/10 w-full overflow-hidden bg-muted">
                  <img
                    src="${escapeHtml(project.coverImage)}"
                    alt="${escapeHtml(project.title)}"
                    width="1280"
                    height="720"
                    ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}
                    class="hover-zoom-media h-full w-full object-cover"
                  />
                  ${pinButtons}
                </div>

                ${inspectorHtml}
              </div>
            </div>

            <div class="flex flex-col gap-5 lg:col-span-5 ${isFlipped ? "lg:order-1" : ""}">
              <div class="flex items-center gap-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                <span>Featured Build 0${index + 1}</span>
                <span aria-hidden="true">·</span>
                <span>${escapeHtml(project.year)} ${escapeHtml(project.semester)}</span>
              </div>

              <h3 class="font-heading text-[clamp(1.5rem,2.5vw,2rem)] leading-[1.15] font-bold">${escapeHtml(project.title)}</h3>
              <p class="text-[0.9375rem] leading-relaxed text-muted-foreground">${escapeHtml(project.tagline)}</p>

              <dl class="grid grid-cols-2 gap-x-5 gap-y-3.5 border-y border-border py-4">
                ${project.keySpecs
                  .slice(0, 4)
                  .map(
                    (spec) => `
                  <div>
                    <dt class="text-xs text-muted-foreground">${escapeHtml(spec.label)}</dt>
                    <dd class="mt-0.5 font-mono text-[0.8125rem] font-medium tabular-nums text-foreground">${escapeHtml(spec.value)}</dd>
                  </div>
                `
                  )
                  .join("")}
              </dl>

              <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
                <p class="text-[0.8125rem] text-muted-foreground">
                  Built by <strong class="font-medium text-foreground">${escapeHtml(project.team.map((m) => m.name).join(", "))}</strong>
                </p>
                <a href="project.html?slug=${encodeURIComponent(project.slug)}" class="spread-cta-btn inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-lab">
                  <span>Read Case Study</span>
                  ${ICONS.arrowUpRight("size-3.5")}
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    spreadsRoot.querySelectorAll(".js-spread-frame").forEach(observeOffscreenElement);

    spreadsRoot.querySelectorAll("[data-pin-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-spread-slug") || "";
        const pinId = btn.getAttribute("data-pin-id") || "";
        const role = btn.getAttribute("data-pin-role") || "stage";
        activePinsBySlug[slug] = pinId;
        renderSelectedSpreads(
          `[data-spread-slug="${slug}"][data-pin-id="${pinId}"][data-pin-role="${role}"]`,
          slug
        );
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const slug = btn.getAttribute("data-spread-slug") || "";
        const role = btn.getAttribute("data-pin-role") || "stage";
        const proj = selectedProjects.find((p) => p.slug === slug);
        const pins = (proj && proj.calloutPins) || [];
        if (pins.length === 0) return;
        e.preventDefault();
        const curIdx = pins.findIndex((p) => p.id === activePinsBySlug[slug]);
        const delta = e.key === "ArrowRight" ? 1 : -1;
        const nextPin = pins[(Math.max(0, curIdx) + delta + pins.length) % pins.length];
        activePinsBySlug[slug] = nextPin.id;
        renderSelectedSpreads(
          `[data-spread-slug="${slug}"][data-pin-id="${nextPin.id}"][data-pin-role="${role}"]`,
          slug
        );
      });
    });

    if (swappedSlug && window.IEDCMotion) {
      const targetBtn = spreadsRoot.querySelector(
        `[data-spread-slug="${swappedSlug}"]`
      );
      const frame = targetBtn ? targetBtn.closest(".js-spread-frame") : null;
      const inspector = frame ? frame.querySelector('[aria-live="polite"]') : null;
      if (inspector) window.IEDCMotion.animateSwap(inspector, { y: 6, duration: 0.24 });
    }

    if (focusTargetSelector) {
      const target = spreadsRoot.querySelector(focusTargetSelector);
      if (target) target.focus();
    }
  }

  renderSelectedSpreads();

  // Works Gallery (#works)
  const DOMAIN_TABS = ["All", ...HARDWARE_DOMAINS];
  const STATUS_OPTIONS = ["All", "Award Winner", "Deployed", "Prototype"];
  const params = new URLSearchParams(window.location.search);

  function getAllGalleryProjects() {
    return window.IEDCAuth
      ? window.IEDCAuth.getAllProjects()
      : HARDWARE_PROJECTS;
  }

  const initialAllYears = getUniqueYears(getAllGalleryProjects());
  const state = {
    domain: DOMAIN_TABS.includes(params.get("domain"))
      ? params.get("domain")
      : "All",
    year:
      params.get("year") && initialAllYears.includes(Number(params.get("year")))
        ? Number(params.get("year"))
        : "All",
    status: STATUS_OPTIONS.includes(params.get("status"))
      ? params.get("status")
      : "All",
    query: params.get("q") || "",
    sort: params.get("sort") === "alpha" ? "alpha" : "newest",
  };

  const domainTabsEl = document.getElementById("domain-tabs");
  const searchInput = document.getElementById("project-search");
  const searchKbd = document.getElementById("search-kbd");
  const searchClearBtn = document.getElementById("search-clear");
  const yearSelect = document.getElementById("year-filter");
  const statusSelect = document.getElementById("status-filter");
  const sortSelect = document.getElementById("sort-filter");
  const resetBtn = document.getElementById("reset-filters");
  const activeFiltersEl = document.getElementById("active-filters");
  const resultsCountEl = document.getElementById("results-count");
  const gridEl = document.getElementById("projects-grid");
  const emptyStateEl = document.getElementById("gallery-empty");
  const emptyResetBtn = document.getElementById("empty-reset-btn");

  function syncUrl() {
    const qs = new URLSearchParams();
    if (state.domain !== "All") qs.set("domain", state.domain);
    if (state.year !== "All") qs.set("year", String(state.year));
    if (state.status !== "All") qs.set("status", state.status);
    if (state.query.trim()) qs.set("q", state.query.trim());
    if (state.sort !== "newest") qs.set("sort", state.sort);

    const str = qs.toString();
    const target = str
      ? `${window.location.pathname}?${str}#works`
      : `${window.location.pathname}#works`;
    try {
      window.history.replaceState(null, "", target);
    } catch {
      // Ignore under restricted origin
    }
  }

  function renderGallery() {
    const allProjects = getAllGalleryProjects();
    const allYears = getUniqueYears(allProjects);
    const domainCounts = getDomainCounts(allProjects);

    if (yearSelect) {
      yearSelect.innerHTML =
        '<option value="All">All Years</option>' +
        allYears
          .map((y) => `<option value="${y}">${y} Cohort</option>`)
          .join("");
      yearSelect.value = state.year === "All" ? "All" : String(state.year);
    }
    if (statusSelect) statusSelect.value = state.status;
    if (sortSelect) sortSelect.value = state.sort;
    if (searchInput && searchInput.value !== state.query) {
      searchInput.value = state.query;
    }

    if (domainTabsEl) {
      domainTabsEl.innerHTML = DOMAIN_TABS.map((tab) => {
        const isSelected = state.domain === tab;
        const count = domainCounts[tab] || 0;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${isSelected ? "true" : "false"}"
            data-domain="${escapeHtml(tab)}"
            class="inline-flex h-9 flex-none cursor-pointer items-center gap-1.5 rounded-sm border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground"
            }"
          >
            <span>${escapeHtml(tab)}</span>
            <span class="font-mono text-[0.6875rem] tabular-nums opacity-75">${count}</span>
          </button>
        `;
      }).join("");

      domainTabsEl.querySelectorAll("[data-domain]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.domain = btn.getAttribute("data-domain") || "All";
          syncUrl();
          renderGallery();
        });
      });
    }

    document.querySelectorAll("[data-hero-domain]").forEach((btn) => {
      if (btn.dataset.boundHeroDomain === "1") return;
      btn.dataset.boundHeroDomain = "1";
      btn.addEventListener("click", () => {
        const domain = btn.getAttribute("data-hero-domain") || "All";
        state.domain = DOMAIN_TABS.includes(domain) ? domain : "All";
        syncUrl();
        renderGallery();
        const worksEl = document.getElementById("works");
        if (worksEl) {
          const reduced =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          worksEl.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "start",
          });
        }
      });
    });

    const filtered = filterProjects(state, allProjects);
    const hasFilters =
      state.domain !== "All" ||
      state.year !== "All" ||
      state.status !== "All" ||
      state.query.trim().length > 0;

    if (resetBtn) resetBtn.classList.toggle("hidden", !hasFilters);
    if (searchClearBtn && searchKbd) {
      const hasQ = state.query.length > 0;
      searchClearBtn.classList.toggle("hidden", !hasQ);
      searchKbd.classList.toggle("hidden", hasQ);
    }
    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${filtered.length} of ${domainCounts.All} builds`;
    }

    if (activeFiltersEl) {
      const chips = [];
      if (state.domain !== "All")
        chips.push({ key: "domain", label: `Discipline: ${state.domain}` });
      if (state.year !== "All")
        chips.push({ key: "year", label: `Cohort: ${state.year}` });
      if (state.status !== "All")
        chips.push({ key: "status", label: `Status: ${state.status}` });
      if (state.query.trim())
        chips.push({ key: "query", label: `Search: “${state.query.trim()}”` });

      if (chips.length === 0) {
        activeFiltersEl.classList.add("hidden");
        activeFiltersEl.innerHTML = "";
      } else {
        activeFiltersEl.classList.remove("hidden");
        activeFiltersEl.innerHTML =
          chips
            .map(
              (chip) => `
              <button
                type="button"
                data-clear-chip="${chip.key}"
                aria-label="Remove ${escapeHtml(chip.label)}"
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 text-xs text-foreground transition-colors hover:border-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]"
              >
                <span>${escapeHtml(chip.label)}</span>
                ${ICONS.x("size-3")}
              </button>
            `
            )
            .join("") +
          `<button type="button" id="chips-clear-all" class="cursor-pointer rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground">Clear all</button>`;

        activeFiltersEl
          .querySelectorAll("[data-clear-chip]")
          .forEach((btn) => {
            btn.addEventListener("click", () => {
              const key = btn.getAttribute("data-clear-chip");
              if (key === "domain") state.domain = "All";
              if (key === "year") state.year = "All";
              if (key === "status") state.status = "All";
              if (key === "query") state.query = "";
              syncUrl();
              renderGallery();
            });
          });
        const clrAll = document.getElementById("chips-clear-all");
        if (clrAll) clrAll.addEventListener("click", resetAll);
      }
    }

    if (!gridEl || !emptyStateEl) return;

    if (filtered.length === 0) {
      gridEl.classList.add("hidden");
      gridEl.innerHTML = "";
      emptyStateEl.classList.remove("hidden");
      emptyStateEl.classList.add("flex");
    } else {
      emptyStateEl.classList.add("hidden");
      emptyStateEl.classList.remove("flex");
      gridEl.classList.remove("hidden");
      gridEl.className =
        filtered.length === 2
          ? "grid gap-x-6 gap-y-8 sm:grid-cols-2"
          : "grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3";

      gridEl.innerHTML = filtered
        .map((project, idx) => {
          const shouldSpanTwo =
            filtered.length === 1 ||
            (filtered.length === 4 && (idx === 0 || idx === 3)) ||
            (filtered.length === 7 && (idx === 0 || idx === 6));
          const spanClass =
            filtered.length === 1
              ? "sm:col-span-2 lg:col-span-3"
              : shouldSpanTwo
                ? "sm:col-span-2 lg:col-span-2"
                : "";
          return renderProjectCardHtml(project, {
            priority: idx < 3,
            className: spanClass,
          });
        })
        .join("");
      bindSaveButtons(gridEl);
      if (renderGallery._mounted && window.IEDCMotion) {
        window.IEDCMotion.animateSwap(gridEl, {
          staggerChildren: true,
          childSelector: "article",
          y: 12,
          duration: 0.34,
          stagger: 0.035,
        });
        window.IEDCMotion.bindTactile(gridEl);
        window.IEDCMotion.refreshScroll();
      }
    }
    renderGallery._mounted = true;
  }

  function resetAll() {
    state.domain = "All";
    state.year = "All";
    state.status = "All";
    state.query = "";
    state.sort = "newest";
    if (searchInput) searchInput.value = "";
    syncUrl();
    renderGallery();
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      syncUrl();
      renderGallery();
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener("click", () => {
      state.query = "";
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }
      syncUrl();
      renderGallery();
    });
  }

  if (yearSelect) {
    yearSelect.addEventListener("change", (e) => {
      state.year = e.target.value === "All" ? "All" : Number(e.target.value);
      syncUrl();
      renderGallery();
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener("change", (e) => {
      state.status = e.target.value;
      syncUrl();
      renderGallery();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value === "alpha" ? "alpha" : "newest";
      syncUrl();
      renderGallery();
    });
  }

  if (resetBtn) resetBtn.addEventListener("click", resetAll);
  if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAll);

  // `/` shortcut focuses search
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      searchInput &&
      document.activeElement &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
    ) {
      e.preventDefault();
      searchInput.focus();
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      searchInput.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "center",
      });
    }
  });

  // Capabilities, Pipeline & People Roster
  renderLabCapabilities("home-capabilities-grid");
  renderLabPipeline(
    "home-pipeline-steps",
    "Every documented build moves from schematic capture and physical bring-up to verified test bench sign-off."
  );

  function getInitials(name) {
    return String(name || "")
      .replace(/^(Dr\.|Prof\.)\s+/i, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => (part[0] || "").toUpperCase())
      .join("");
  }

  const peopleGrid = document.getElementById("people-roster-grid");
  if (peopleGrid && Array.isArray(siteConfig.labPeople)) {
    peopleGrid.innerHTML = siteConfig.labPeople
      .map(
        (person, idx) => `
          <div class="flex flex-col justify-between gap-5 p-5 sm:border-b sm:border-border sm:odd:border-r lg:border-b-0 lg:odd:border-r-0">
            <div class="flex flex-col gap-3">
              <div class="flex items-center justify-between gap-3">
                <span class="inline-flex size-9 items-center justify-center rounded-sm border border-lab/25 bg-lab-soft font-mono text-xs font-semibold text-lab">${escapeHtml(getInitials(person.name))}</span>
                <span class="font-mono text-xs tabular-nums text-muted-foreground">0${idx + 1}</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="font-mono text-xs text-lab">${escapeHtml(person.role)}</span>
                <h3 class="font-heading text-[1.0625rem] font-semibold text-foreground">${escapeHtml(person.name)}</h3>
                <p class="text-xs text-muted-foreground">${escapeHtml(person.department)}</p>
              </div>
            </div>
            <div class="border-t border-border pt-3">
              <p class="text-[0.8125rem] leading-relaxed text-pretty text-muted-foreground">${escapeHtml(person.focus)}</p>
            </div>
          </div>
        `
      )
      .join("");
  }

  // Scroll spy for homepage sections
  if (typeof IntersectionObserver !== "undefined") {
    const sectionIds = ["selected", "works", "capabilities", "people"];
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNavKey(entry.target.id);
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  renderGallery();
})();
