(function () {
  const IEM_DEPARTMENTS = [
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
  ];

  const HARDWARE_DOMAINS = [
    "Robotics",
    "IoT",
    "Embedded",
    "VLSI & FPGA",
    "Power & Energy",
    "Assistive Tech",
  ];

  const PIPELINE_STAGES = [
    {
      step: "01",
      title: "Idea",
      detail: "Campus problem definition, specs & feasibility brief",
    },
    {
      step: "02",
      title: "Design",
      detail: "KiCad 4-layer schematic, STEP CAD & BOM freeze",
    },
    {
      step: "03",
      title: "Prototype",
      detail: "PCB mill/reflow, firmware bring-up & CNC chassis",
    },
    {
      step: "04",
      title: "Testing",
      detail: "Oscilloscope rail ripple, bus decode & load stress",
    },
    {
      step: "05",
      title: "Deployment",
      detail: "Campus field validation, open repo & portfolio publish",
    },
  ];

  const STAGE_GATES = {
    "01": {
      deliverable: "Engineering requirement spec & block architecture diagram",
      verification: "Power budget & component availability check",
      signoff: "IEDC Proposal Review",
    },
    "02": {
      deliverable: "KiCad 4-layer schematic, DRC report & STEP enclosure",
      verification: "ERC/DRC zero-error export + BOM freeze",
      signoff: "Hardware Lead Design Review",
    },
    "03": {
      deliverable: "Milled/reflowed PCB + PA12 or 6061-T6 machined assembly",
      verification: "Continuity check & dry-fit dimensional tolerance",
      signoff: "Makerspace Bench Check",
    },
    "04": {
      deliverable: "Power rail scope captures & CAN/SPI logic traces",
      verification: "Ripple < 50 mV, thermal camera load profile",
      signoff: "Faculty Advisor Safety Sign-off",
    },
    "05": {
      deliverable: "16:10 bench photography, verified BOM & firmware release",
      verification: "npm run validate && npm run check:js",
      signoff: "Published to IEDC Studio Archive",
    },
  };

  const SUBMISSION_STEPS = [
    {
      title: "Document your prototype and BOM",
      detail:
        "Prepare at least one crisp bench photograph (16:9 or 16:10), a concise summary of the problem solved, and the part numbers for your controller, sensors, and power stage.",
    },
    {
      title: "Add your build entry to the portfolio",
      detail:
        "Submit live in the browser workbench or append a new project object inside js/data.js (HARDWARE_PROJECTS) and place prototype images inside images/projects/.",
    },
    {
      title: "Verify assets & syntax",
      detail:
        "Run npm run build (or npm run validate) to compile Tailwind CSS and verify unique slugs, local image paths, and valid JavaScript before committing.",
    },
  ];

  const siteConfig = {
    collegeName: "Institute of Engineering and Management",
    collegeShortName: "IEM",
    collegeLogo: "images/college-logo.png",
    universityName: "University of Engineering & Management",
    universityShortName: "UEM",
    universityLogo: "images/university-logo.png",
    shortName: "IEDC Hardware Lab",
    heroStatement: "We design, solder, and field-test student hardware on campus.",
    heroSubhead:
      "A student-run hardware engineering studio inside the Innovation and Entrepreneurship Development Cell—turning circuit schematics, firmware, and machined parts into working prototypes.",
    tagline: "Student-built hardware from the campus makerspace.",
    description:
      "An open engineering portfolio of student hardware prototypes, custom PCBs, robotics platforms, and embedded systems built at the Innovation and Entrepreneurship Development Cell.",
    location: "GN-34/2, Sector V, Bidhannagar, Kolkata, West Bengal 700091",
    venueAddress: "GN-34/2, Sector V, Bidhannagar, Kolkata, West Bengal 700091",
    hours: "Mon–Sat · 09:00 – 18:30",
    coordinatorEmail: "iedc-hardware@college.edu",
    mapEmbedUrl:
      "https://maps.google.com/maps?q=22.5701392,88.4296927&z=16&output=embed",
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=22.5701392,88.4296927",
    selectedSlugs: [],
    navLinks: [
      { href: "index.html#selected", label: "Selected Work", key: "selected" },
      { href: "index.html#works", label: "All Builds", key: "works" },
      { href: "products.html", label: "Products", key: "products" },
      // TEMPORARILY COMMENTED OUT: Capabilities nav link hidden for now
      // { href: "index.html#capabilities", label: "Capabilities", key: "capabilities" },
      { href: "lab.html", label: "Lab & Submit", key: "lab" },
      { href: "developers.html", label: "Developers", key: "developers" },
    ],
    webDevelopers: [
      {
        id: "shouri-chakraborty",
        code: "DEV-01",
        name: "Shouri Chakraborty",
        role: "Lead Frontend & Lab OS Architect",
        specialty: "Frontend & UI",
        department: "IEDC Web Team",
        batch: "Web Engineering",
        tone: "lab",
        handle: "@shouri123",
        email: "chakrabortyshouri@gmail.com",
        githubUrl: "https://github.com/shouri123",
        linkedinUrl: "",
        portfolioUrl: "",
        avatar: "",
        bio: "Architected the IEDC Lab OS makerspace console, GSAP + Motion choreography, multi-column studio footer, and hero specimen grid system.",
        contributions: [
          "IEDC Lab OS equipment roster, bench reservations & build submission console",
          "GSAP ScrollTrigger & Motion choreography across hero and project reveals",
          "Multi-column studio footer with embedded campus venue map",
        ],
        ownedModules: ["lab.html", "js/lab.js", "js/motion.js", "js/shared.js"],
        layerIds: ["layer-ui", "layer-motion", "layer-lab-os"],
        stack: ["HTML5", "Tailwind CSS v4", "GSAP 3", "Motion", "Vanilla JS"],
      },
      {
        id: "subhradeep-roy-chowdhury",
        code: "DEV-02",
        name: "Subhradeep Roy Chowdhury",
        role: "Firebase Auth, Security & Responsive Lead",
        specialty: "Auth & Platform",
        department: "IEDC Web Team",
        batch: "Web Engineering",
        tone: "copper",
        handle: "@Subhradeep333",
        email: "codewithsubhradeep3@gmail.com",
        githubUrl: "https://github.com/Subhradeep333",
        linkedinUrl: "",
        portfolioUrl: "",
        avatar: "",
        bio: "Engineered Firebase Authentication, Firestore security rules, member workbench persistence, mobile/desktop responsive polish, and the hero typing engine.",
        contributions: [
          "Firebase Auth session lifecycle, Firestore rules & member workbench sync",
          "Responsive desktop & mobile layout pass across header, drawers & cards",
          "Accent-aware character typing animation for the studio hero headline",
        ],
        ownedModules: [
          "firestore.rules",
          "js/auth.js",
          "js/profile.js",
          "js/home.js",
        ],
        layerIds: ["layer-auth", "layer-ui", "layer-motion"],
        stack: ["Firebase Auth", "Firestore Rules", "Responsive CSS", "Vanilla JS"],
      },
      {
        id: "parthiba-mandal",
        code: "DEV-03",
        name: "Parthiba Mandal",
        role: "Core Design System & Portfolio Schema",
        specialty: "Design System & Data",
        department: "IEDC Web Team",
        batch: "Web Engineering",
        tone: "lab",
        handle: "@ParthibaMandal",
        email: "parthibamandal724@gmail.com",
        githubUrl: "https://github.com/ParthibaMandal",
        linkedinUrl: "",
        portfolioUrl: "",
        avatar: "",
        bio: "Established the hardware portfolio data schema, BOM table inspector, case-study gallery views, and automated asset/slug validation pipeline.",
        contributions: [
          "Hardware project catalog schema & local prototype media pipeline",
          "Project detail case study view with fullscreen zoom & filterable BOM table",
          "Design system component primitives & build validation scripts",
        ],
        ownedModules: [
          "js/data.js",
          "project.html",
          "js/project.js",
          "scripts/validate-projects.mjs",
        ],
        layerIds: ["layer-data", "layer-ui"],
        stack: ["Data Modeling", "Component UI", "Node Validation", "Tailwind CSS v4"],
      },
      {
        id: "iedc-contributor-04",
        code: "DEV-04",
        name: "Open Contributor Slot",
        role: "UI Motion & Lab Tooling Maintainer",
        specialty: "Open Contributor",
        department: "IEDC Web Team",
        batch: "Web Engineering",
        tone: "copper",
        handle: "Apply at IEDC Lab",
        email: "iedc-hardware@college.edu",
        githubUrl: "lab.html#submit",
        linkedinUrl: "",
        portfolioUrl: "",
        avatar: "",
        isOpenSlot: true,
        bio: "Join the IEDC Hardware Lab web engineering team to build interactive bench telemetry, hardware visualizers, and student portfolio features.",
        contributions: [
          "Interactive GSAP bench telemetry & hardware visualization modules",
          "Makerspace inventory tooling and student dossier onboarding",
        ],
        ownedModules: ["developers.html", "js/developers.js"],
        layerIds: ["layer-ui", "layer-motion"],
        stack: ["GSAP 3", "Tailwind CSS v4", "Vanilla JS"],
      },
    ],
    siteArchitecture: [
      {
        id: "layer-ui",
        code: "SYS-01",
        title: "Studio Showcase & Design System",
        href: "index.html",
        pageLabel: "index.html",
        summary:
          "Drafting-paper color tokens, self-hosted Space Grotesk / IBM Plex typography, asymmetric Selected Builds spreads, and URL-synced project filtering.",
        stack: ["Tailwind CSS v4", "Space Grotesk", "IBM Plex Mono"],
        developerIds: [
          "shouri-chakraborty",
          "subhradeep-roy-chowdhury",
          "parthiba-mandal",
        ],
      },
      {
        id: "layer-data",
        code: "SYS-02",
        title: "Hardware Catalog & BOM Inspector",
        href: "index.html#archive",
        pageLabel: "project.html",
        summary:
          "Structured hardware specs, subsystem callouts, fullscreen image inspection, and copy-ready Markdown Bill of Materials tables.",
        stack: ["Vanilla ES5/IIFE", "Node Validator", "SVG Blueprints"],
        developerIds: ["parthiba-mandal"],
      },
      {
        id: "layer-lab-os",
        code: "SYS-03",
        title: "IEDC Lab OS & Makerspace Portal",
        href: "lab.html",
        pageLabel: "lab.html",
        summary:
          "Interactive equipment bay console, component stock roster, bench slot reservation workflow, and multi-step student build intake.",
        stack: ["Lab Console UI", "Form Validation", "Local + Cloud Sync"],
        developerIds: ["shouri-chakraborty"],
      },
      {
        id: "layer-auth",
        code: "SYS-04",
        title: "Member Workbench & Cloud Security",
        href: "profile.html",
        pageLabel: "profile.html",
        summary:
          "Firebase authentication, Firestore security rules, saved build bookmarks, reservation history, and role-based workbench controls.",
        stack: ["Firebase Auth", "Firestore Rules", "State Sync"],
        developerIds: ["subhradeep-roy-chowdhury"],
      },
      {
        id: "layer-motion",
        code: "SYS-05",
        title: "Kinetic Typography & Blueprint Motion",
        href: "index.html#selected",
        pageLabel: "js/motion.js",
        summary:
          "GSAP ScrollTrigger parallax and progressive reveals, Motion tactile hover/press springs, and reduced-motion-safe hero typing.",
        stack: ["GSAP 3", "ScrollTrigger", "Motion"],
        developerIds: ["shouri-chakraborty", "subhradeep-roy-chowdhury"],
      },
    ],
    labPeople: [],
    labCapabilities: [
      {
        title: "PCB Prototyping & Assembly",
        equipment: [
          "Voltera V-One PCB Printer",
          "Hot-Air SMD Rework Station",
          "Reflow Oven & Stereo Microscope",
        ],
        description:
          "Rapid two-layer board fabrication, 0603/QFN SMD soldering, and continuity bring-up on campus.",
      },
      {
        title: "Test & Measurement Bench",
        equipment: [
          "100 MHz 4-Ch Digital Oscilloscope",
          "Benchtop Dual Programmable PSU",
          "Saleae Logic Pro 16 Analyzer",
        ],
        description:
          "Signal integrity inspection, SPI/I2C/CAN bus decoding, and thermal load profiling under load.",
      },
      {
        title: "Mechanical Fabrication",
        equipment: [
          "Bambu Lab X1E Carbon Printers",
          "60W CO2 Laser Cutter",
          "Desktop 3-Axis Aluminum CNC",
        ],
        description:
          "Carbon-fiber nylon enclosures, laser-cut acrylic test jigs, and custom milled aluminum brackets.",
      },
    ],
    labBays: [
      {
        code: "BAY 01",
        title: "PCB Prototyping & Assembly",
        shortLabel: "PCB & SMD Station",
        status: "Available",
        locationTag: "Bench Zone A · ESD Safe",
        clearance: "ESD Orientation",
        equipment: [
          "Voltera V-One PCB Printer",
          "Hot-Air SMD Rework Station",
          "Reflow Oven & Stereo Microscope",
        ],
        capabilities: [
          "2-Layer Conductive Silver Printing",
          "0402 / QFN Hot-Air Reflow",
          "Stereo Optical Solder Inspection",
          "Solder Paste Stencil Alignment",
        ],
        safetyNote: "ESD wrist strap and solder fume extractor fan must remain switched ON.",
      },
      {
        code: "BAY 02",
        title: "Test & Measurement Bench",
        shortLabel: "Electronics Testing",
        status: "Available",
        locationTag: "Bench Zone B · Isolated",
        clearance: "General Lab Pass",
        equipment: [
          "100 MHz 4-Ch Digital Oscilloscope",
          "Benchtop Dual Programmable PSU",
          "Saleae Logic Pro 16 Analyzer",
        ],
        capabilities: [
          "SPI / I2C / CAN Bus Protocol Decode",
          "Current-Limited Dual Rail Bring-Up",
          "Buck-Boost Ripple & Transient Sweep",
          "Differential Motor Probe Captures",
        ],
        safetyNote: "Verify differential isolation before probing mains-referenced converters.",
      },
      {
        code: "BAY 03",
        title: "Mechanical Fabrication",
        shortLabel: "Fabrication Workspace",
        status: "Occupied",
        locationTag: "Bay C · Extraction Hood",
        clearance: "Coordinator Sign-off (CNC/Laser)",
        equipment: [
          "Bambu Lab X1E Carbon Printers",
          "60W CO2 Laser Cutter",
          "Desktop 3-Axis Aluminum CNC",
        ],
        capabilities: [
          "PA12-CF Carbon Nylon Structural Prints",
          "Acrylic & Plywood Test Jigs",
          "6061-T6 Aluminum Motor Mount Milling",
          "Precision Dowel & Enclosure Fitment",
        ],
        safetyNote: "Safety goggles mandatory; never leave active laser or CNC cuts unattended.",
      },
    ],
    equipmentCatalog: [],
    labComponents: [],
    safetyProtocols: [
      {
        title: "ESD & Bench Power Discipline",
        detail: "Wear grounded wrist straps at Bay 01 and set current limits on programmable supplies before powering custom PCBs.",
      },
      {
        title: "Fume Extraction & PPE",
        detail: "Always engage fume extractors for SMD rework, resin handling, and laser runs; ANSI safety eyewear mandatory in Bay 03.",
      },
      {
        title: "Battery & High-Current Safety",
        detail: "LiFePO4 and LiPo packs require inline XT60 fuses and charging inside fire-retardant pouches away from solder stations.",
      },
      {
        title: "Incident & Maintenance Log",
        detail: "Tag tripped breakers, blunt CNC endmills, or damaged probes immediately on the bench card—never hide a fault.",
      },
    ],
    safetyMatrix: [
      { equipment: "Digital Oscilloscope & PSU", requirement: "General Orientation", status: "Authorized" },
      { equipment: "Voltera V-One & X1E Printer", requirement: "ESD + Tool Quiz", status: "Authorized" },
      { equipment: "Hot-Air SMD Rework & Reflow", requirement: "15-min Solder Demo", status: "Training Required" },
      { equipment: "60W CO2 Laser & 3-Axis CNC", requirement: "CAM File Check", status: "Coordinator Approval" },
    ],
  };

  const HARDWARE_PROJECTS = [];

  const COMMERCIAL_WORKFLOW_STEPS = [
    {
      step: "01",
      title: "Students & Projects",
      detail: "Student innovators initiate and submit a hardware build dossier.",
    },
    {
      step: "02",
      title: "Project Classification",
      detail: "Route Academic builds to Portfolio Archive or Commercial builds to Products.",
    },
    {
      step: "03",
      title: "Commercial Validation",
      detail: "Bench verification, safety clearance, and SKU assignment under Commercial Projects.",
    },
    {
      step: "04",
      title: "Product Specs & Pricing",
      detail: "Set unit pricing, live stock inventory, lead time, and warranty coverage.",
    },
    {
      step: "05",
      title: "Live Listing & Sale",
      detail: "Published to the Products Marketplace where buyers place verified orders.",
    },
  ];

  function formatPriceInr(amount) {
    const num = Number(amount) || 0;
    try {
      return "₹" + num.toLocaleString("en-IN");
    } catch {
      return "₹" + String(num);
    }
  }

  function getCommercialProducts(projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.filter(
      (p) => p && p.projectType === "commercial" && p.product
    );
  }

  function getNormalProjects(projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.filter((p) => !p.projectType || p.projectType !== "commercial");
  }

  function getProjectBySlug(slug, projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.find((p) => p.slug === slug);
  }

  function getFeaturedProject(projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.find((p) => p.featured) || list[0] || null;
  }

  function getSelectedProjects() {
    const selected = siteConfig.selectedSlugs
      .map((slug) => getProjectBySlug(slug))
      .filter(Boolean);
    return selected.length > 0 ? selected : [];
  }

  function getRelatedProjects(project, limit, projects) {
    const max = limit || 3;
    const list = projects || HARDWARE_PROJECTS;
    return list
      .filter((p) => p.slug !== project.slug)
      .sort((a, b) => {
        const aSame = a.domain === project.domain ? 1 : 0;
        const bSame = b.domain === project.domain ? 1 : 0;
        if (aSame !== bSame) return bSame - aSame;
        return b.year - a.year;
      })
      .slice(0, max);
  }

  function getAdjacentProjects(slug, projects) {
    const list = projects || HARDWARE_PROJECTS;
    const idx = Math.max(
      0,
      list.findIndex((p) => p.slug === slug)
    );
    const prev = list[(idx - 1 + list.length) % list.length];
    const next = list[(idx + 1) % list.length];
    return { prev, next };
  }

  function getUniqueYears(projects) {
    const list = projects || HARDWARE_PROJECTS;
    return Array.from(new Set(list.map((p) => p.year))).sort((a, b) => b - a);
  }

  function getDomainCounts(projects) {
    const list = projects || HARDWARE_PROJECTS;
    const counts = { All: list.length };
    list.forEach((p) => {
      counts[p.domain] = (counts[p.domain] || 0) + 1;
    });
    return counts;
  }

  function filterProjects(filters, projects) {
    const list = projects || HARDWARE_PROJECTS;
    const query = (filters.query || "").trim().toLowerCase();
    const domain = filters.domain || "All";
    const year = filters.year || "All";
    const status = filters.status || "All";
    const projectType = filters.projectType || "All";
    const sort = filters.sort || "newest";

    const filtered = list.filter((project) => {
      if (domain !== "All" && project.domain !== domain) return false;
      if (year !== "All" && project.year !== Number(year)) return false;
      if (status !== "All" && project.status !== status) return false;
      if (projectType !== "All") {
        const type = project.projectType === "commercial" ? "commercial" : "normal";
        if (type !== projectType) return false;
      }
      if (!query) return true;

      const haystack = [
        project.title,
        project.tagline,
        project.domain,
        project.primaryPlatform,
        project.semester,
        ...project.team.map((m) => m.name),
        ...project.bom.map((b) => b.partName + " " + b.partNumber),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    if (sort === "alpha") {
      return filtered.slice().sort((a, b) => a.title.localeCompare(b.title));
    }

    return filtered.slice().sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return a.title.localeCompare(b.title);
    });
  }

  window.IEDC = Object.assign(window.IEDC || {}, {
    IEM_DEPARTMENTS,
    HARDWARE_DOMAINS,
    PIPELINE_STAGES,
    COMMERCIAL_WORKFLOW_STEPS,
    STAGE_GATES,
    SUBMISSION_STEPS,
    siteConfig,
    HARDWARE_PROJECTS,
    formatPriceInr,
    getCommercialProducts,
    getNormalProjects,
    getProjectBySlug,
    getFeaturedProject,
    getSelectedProjects,
    getRelatedProjects,
    getAdjacentProjects,
    getUniqueYears,
    getDomainCounts,
    filterProjects,
  });
})();
