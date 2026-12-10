(function () {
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
    collegeName: "College of Engineering IEDC",
    shortName: "IEDC Hardware Lab",
    heroStatement: "We design, solder, and field-test student hardware on campus.",
    heroSubhead:
      "A student-run hardware engineering studio inside the Innovation and Entrepreneurship Development Cell—turning circuit schematics, firmware, and machined parts into working prototypes.",
    tagline: "Student-built hardware from the campus makerspace.",
    description:
      "An open engineering portfolio of student hardware prototypes, custom PCBs, robotics platforms, and embedded systems built at the Innovation and Entrepreneurship Development Cell.",
    location: "Block C, Ground Floor Makerspace",
    venueAddress: "Innovation & Entrepreneurship Development Cell, Engineering Campus",
    hours: "Mon–Sat · 09:00 – 18:30",
    coordinatorEmail: "iedc-hardware@college.edu",
    mapEmbedUrl:
      "https://maps.google.com/maps?q=22.5701392,88.4296927&z=16&output=embed",
    mapDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=22.5701392,88.4296927",
    selectedSlugs: [
      "autonomous-warehouse-rover",
      "emg-bionic-prosthetic-hand",
    ],
    navLinks: [
      { href: "index.html#selected", label: "Selected Work", key: "selected" },
      { href: "index.html#works", label: "All Builds", key: "works" },
      { href: "index.html#capabilities", label: "Capabilities", key: "capabilities" },
      { href: "index.html#people", label: "People", key: "people" },
      { href: "lab.html", label: "Lab & Submit", key: "lab" },
    ],
    labPeople: [
      {
        name: "Dr. Suresh Babu",
        role: "Faculty Advisor",
        department: "Electronics & Communication",
        focus: "Embedded control & robotics architectures",
      },
      {
        name: "Prof. Anjali Varghese",
        role: "Faculty Co-Mentor",
        department: "IoT & RF Systems",
        focus: "Low-power telemetry & campus sensor networks",
      },
      {
        name: "Arjun Menon",
        role: "Student Hardware Lead",
        department: "S8 ECE · Batch 2026",
        focus: "4-layer KiCad layout & STM32 motor control",
      },
      {
        name: "Sneha Pillai",
        role: "Biomedical & Prototyping Lead",
        department: "S6 BME · Batch 2026",
        focus: "Analog EMG instrumentation & PA12 CAD",
      },
    ],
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
    equipmentCatalog: [
      {
        id: "eq-voltera-vone",
        name: "Voltera V-One PCB Printer",
        manufacturer: "Voltera",
        model: "V-One Multi-Layer System",
        category: "PCB Development",
        bayTitle: "PCB Prototyping & Assembly",
        status: "Available",
        clearance: "Authorized",
        image: "images/projects/stm32-cnc-pcb-mill.jpg",
        specs: {
          "Min Trace / Space": "0.2 mm (8 mil)",
          "Max Board Size": "128 × 116 mm",
          "Process": "Conductive ink + solder paste dispense + reflow",
        },
        safety: "Ensure nozzle tip height is calibrated before print start; ventilate curing fumes.",
        tutorial: "Export Gerber Top/Bottom Copper & Paste layers from KiCad and run auto-probe.",
      },
      {
        id: "eq-hakko-smd",
        name: "Hot-Air SMD Rework Station",
        manufacturer: "Hakko",
        model: "FR-810B Dual Digital",
        category: "PCB Development",
        bayTitle: "PCB Prototyping & Assembly",
        status: "Available",
        clearance: "Training Required",
        image: "images/projects/mppt-solar-micro-inverter.jpg",
        specs: {
          "Temp Range": "100 °C – 600 °C",
          "Airflow": "5 – 115 L/min (10-step)",
          "Footprints": "0402, QFN, TQFP, SOIC",
        },
        safety: "Always return wand to auto-cooldown cradle; keep silicone mat clear of flammable solvents.",
        tutorial: "Pre-heat board to 140 °C, apply flux gel, and sweep nozzle 12 mm above QFN pads.",
      },
      {
        id: "eq-reflow-scope",
        name: "Reflow Oven & Stereo Microscope",
        manufacturer: "T-962A + AmScope",
        model: "PID Reflow + 7–45× Simul-Focal",
        category: "PCB Development",
        bayTitle: "PCB Prototyping & Assembly",
        status: "Training Required",
        clearance: "Training Required",
        image: "images/projects/lorawan-air-quality-node.jpg",
        specs: {
          "Reflow Area": "180 × 235 mm IR Quartz",
          "Zoom Ratio": "7× – 45× Continuous",
          "Profiles": "Sn63Pb37 & SAC305 Lead-Free",
        },
        safety: "Use Kapton tape around plastic headers; wear heat gloves unloading aluminum tray.",
        tutorial: "Select SAC305 curve, inspect fillet wetting under 20× optical zoom post-cool.",
      },
      {
        id: "eq-rigol-scope",
        name: "100 MHz 4-Ch Digital Oscilloscope",
        manufacturer: "Rigol",
        model: "DS1104Z Plus + MSO Kit",
        category: "Electronics Testing",
        bayTitle: "Test & Measurement Bench",
        status: "Available",
        clearance: "Authorized",
        image: "images/projects/artix7-fpga-dsp-analyzer.jpg",
        specs: {
          "Bandwidth": "100 MHz Analog / 4 Ch",
          "Sample Rate": "1 GSa/s Real-Time",
          "Memory Depth": "24 Mpts Standard",
        },
        safety: "Do not float earth-grounded BNC clips above 30 Vrms; check 10× probe switch.",
        tutorial: "Enable SPI/UART hardware trigger to capture first byte on reset rising edge.",
      },
      {
        id: "eq-dual-psu",
        name: "Benchtop Dual Programmable PSU",
        manufacturer: "Korad / Rigol",
        model: "DP832 Triple Output",
        category: "Electronics Testing",
        bayTitle: "Test & Measurement Bench",
        status: "Available",
        clearance: "Authorized",
        image: "images/projects/mppt-solar-micro-inverter.jpg",
        specs: {
          "Output Rails": "0–30V / 3A (×2) + 5V/3A",
          "Protection": "Hardware OCP / OVP Latches",
          "Resolution": "1 mV / 1 mA Readback",
        },
        safety: "Set current limit <= 150 mA on initial PCB power-up before removing short check.",
        tutorial: "Enable Ch1/Ch2 tracking for +/-12V analog op-amp rails before turning output ON.",
      },
      {
        id: "eq-saleae-logic",
        name: "Saleae Logic Pro 16 Analyzer",
        manufacturer: "Saleae",
        model: "Logic Pro 16 USB 3.0",
        category: "Electronics Testing",
        bayTitle: "Test & Measurement Bench",
        status: "Available",
        clearance: "Authorized",
        image: "images/projects/smart-aquaponics-node.jpg",
        specs: {
          "Digital Channels": "16 Ch @ 500 MS/s",
          "Analog Input": "16 Ch @ 50 MS/s",
          "Logic Levels": "1.2V – 5.5V CMOS / TTL",
        },
        safety: "Always attach shared GND lead first; do not exceed 5.5V on digital probe clips.",
        tutorial: "Capture 10 s CAN-FD & I2C transactions and export CSV frame decode.",
      },
      {
        id: "eq-bambu-x1e",
        name: "Bambu Lab X1E Carbon Printers",
        manufacturer: "Bambu Lab",
        model: "X1E Enterprise Dual Bay",
        category: "Fabrication",
        bayTitle: "Mechanical Fabrication",
        status: "Available",
        clearance: "Authorized",
        image: "images/projects/emg-bionic-prosthetic-hand.jpg",
        specs: {
          "Build Volume": "256 × 256 × 256 mm",
          "Materials": "PLA, PETG, PAHT-CF, TPU",
          "Chamber Heat": "Active 60 °C Controlled",
        },
        safety: "Never touch PEI build plate above 50 °C; purge nozzle only inside waste chute.",
        tutorial: "Slice STEP assembly in Bambu Studio with 0.20 mm Strength profile for brackets.",
      },
      {
        id: "eq-laser-60w",
        name: "60W CO2 Laser Cutter",
        manufacturer: "OMTech / Thunder",
        model: "60W Sealed Glass Bed",
        category: "Fabrication",
        bayTitle: "Mechanical Fabrication",
        status: "Pending Approval",
        clearance: "Coordinator Approval",
        image: "images/projects/vision-sorting-arm.jpg",
        specs: {
          "Work Area": "600 × 400 mm Honeycomb",
          "Approved Stock": "Cast Acrylic, Birch Ply, Delrin",
          "Tolerance": "±0.15 mm Kerf Compensated",
        },
        safety: "NEVER cut PVC, vinyl, or polycarbonate (toxic Cl2 gas). Confirm chiller + exhaust ON.",
        tutorial: "Import DXF in mm units, set cut layers black and engrave layers blue.",
      },
      {
        id: "eq-cnc-3axis",
        name: "Desktop 3-Axis Aluminum CNC",
        manufacturer: "Carvera / Nomad",
        model: "Rigid Frame Spindle Mill",
        category: "Fabrication",
        bayTitle: "Mechanical Fabrication",
        status: "Training Required",
        clearance: "Coordinator Approval",
        image: "images/projects/autonomous-warehouse-rover.jpg",
        specs: {
          "Envelope": "300 × 200 × 85 mm",
          "Spindle": "15,000 RPM Auto Probe",
          "Alloys": "6061 Aluminum, Brass, FR4",
        },
        safety: "Keep polycarbonate enclosure shut; verify work zero Z+25 mm clearance before start.",
        tutorial: "Generate Fusion 360 2D Adaptive + Contour CAM paths with mist coolant.",
      },
    ],
    labComponents: [
      {
        id: "cmp-stm32f411",
        name: "STM32F411CEU6 BlackPill Board",
        partNumber: "STM32F411CEU6",
        category: "Microcontrollers",
        assetType: "Reusable Asset",
        quantity: 14,
        unit: "boards",
        binLocation: "Cabinet A · Tray 02",
        specs: "100 MHz Cortex-M4F, 512 KB Flash, USB-C DFU + SWD header",
      },
      {
        id: "cmp-esp32-s3",
        name: "ESP32-S3-DevKitC-1 Dual USB",
        partNumber: "ESP32-S3-WROOM-1",
        category: "Microcontrollers",
        assetType: "Reusable Asset",
        quantity: 18,
        unit: "boards",
        binLocation: "Cabinet A · Tray 04",
        specs: "Wi-Fi + BLE 5.0, Vector AI acceleration, 8 MB PSRAM",
      },
      {
        id: "cmp-rplidar-a2",
        name: "RPLIDAR A2M12 360° Laser Scanner",
        partNumber: "RPLIDAR-A2M12",
        category: "Sensors",
        assetType: "Reusable Asset",
        quantity: 3,
        unit: "units",
        binLocation: "Locker B · Shelf 01",
        specs: "12 m range, 16 kHz sample rate, UART ROS 2 compatible",
      },
      {
        id: "cmp-ina219",
        name: "INA219 Bidirectional Current Monitor",
        partNumber: "INA219AIDR",
        category: "Sensors",
        assetType: "Consumable",
        quantity: 22,
        unit: "modules",
        binLocation: "Drawer B · Bin 06",
        specs: "26V max bus, 0.1 Ω shunt, I2C high-side voltage & power",
      },
      {
        id: "cmp-tmc2209",
        name: "TMC2209 V1.3 Silent Stepper Driver",
        partNumber: "TMC2209-LA",
        category: "Power Electronics",
        assetType: "Consumable",
        quantity: 16,
        unit: "modules",
        binLocation: "Drawer C · Bin 03",
        specs: "2.0A RMS, StealthChop2 + UART StallGuard sensorless homing",
      },
      {
        id: "cmp-lm2596",
        name: "LM2596S Buck Regulator (3A Adj.)",
        partNumber: "LM2596S-ADJ",
        category: "Power Electronics",
        assetType: "Consumable",
        quantity: 28,
        unit: "modules",
        binLocation: "Drawer C · Bin 08",
        specs: "4.5–40V input, 1.25–35V adj. output, Schottky flyback",
      },
      {
        id: "cmp-mg996r",
        name: "MG996R Metal-Gear Servo (11 kg·cm)",
        partNumber: "MG996R-STD",
        category: "Motors",
        assetType: "Reusable Asset",
        quantity: 12,
        unit: "servos",
        binLocation: "Rack D · Bin 01",
        specs: "4.8–7.2V PWM, dual ball bearings, aluminum horn included",
      },
      {
        id: "cmp-sx1278",
        name: "SX1278 Ra-02 LoRa 433 MHz Module",
        partNumber: "AI-RA02-433",
        category: "Connectivity",
        assetType: "Consumable",
        quantity: 9,
        unit: "modules",
        binLocation: "Drawer E · Bin 02",
        specs: "SPI transceiver, +20 dBm TX, IPEX u.FL antenna socket",
      },
      {
        id: "cmp-passive-kit",
        name: "0603 SMD Resistor & MLCC Kit",
        partNumber: "SMD-0603-E24",
        category: "Passive Components",
        assetType: "Consumable",
        quantity: 4,
        unit: "sample books",
        binLocation: "Bench Zone A · Shelf",
        specs: "1 Ω – 10 MΩ 1% thin-film + 10 pF – 22 µF X7R MLCC",
      },
    ],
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

  const HARDWARE_PROJECTS = [
    {
      slug: "autonomous-warehouse-rover",
      title: "Kinetix AGV — Autonomous Campus Rover",
      tagline:
        "Omnidirectional ROS 2 indoor delivery rover with custom STM32 motor carrier PCB and 2D SLAM navigation.",
      domain: "Robotics",
      year: 2026,
      semester: "S8 ECE & ME",
      status: "Award Winner",
      featured: true,
      primaryPlatform: "Jetson Orin Nano + STM32F4",
      coverImage: "images/projects/autonomous-warehouse-rover.jpg",
      galleryImages: [
        {
          src: "images/projects/autonomous-warehouse-rover.jpg",
          caption:
            "Assembled AGV chassis with top-mounted 360-degree LiDAR and 4-layer power carrier.",
        },
        {
          src: "images/projects/vision-sorting-arm.jpg",
          caption:
            "Lab bench integration test alongside optical payload pick-and-place station.",
        },
      ],
      calloutPins: [
        {
          id: "lidar",
          label: "2D LiDAR Scanner",
          spec: "RPLIDAR A2M12 · 12 m range",
          detail:
            "10 Hz planar scan feed over UART to Jetson SLAM Toolbox node.",
          xPercent: 50,
          yPercent: 20,
        },
        {
          id: "carrier-pcb",
          label: "STM32 Controller PCB",
          spec: "4-Layer FR4 · STM32F405",
          detail:
            "Closed-loop PID wheel odometry at 1 kHz with isolated CAN transceiver.",
          xPercent: 45,
          yPercent: 54,
        },
        {
          id: "motor-driver",
          label: "Motor Driver Stage",
          spec: "4x 24V BLDC · CAN Bus",
          detail:
            "Differential CAN-FD wheel velocity commands with hardware E-stop.",
          xPercent: 64,
          yPercent: 60,
        },
        {
          id: "battery-module",
          label: "Battery Module",
          spec: "24V 10Ah LiFePO4 Pack",
          detail:
            "3.5 hr continuous duty cycle with smart BMS current telemetry.",
          xPercent: 31,
          yPercent: 62,
        },
        {
          id: "chassis-arch",
          label: "Chassis & Mecanum",
          spec: "6061-T6 Extrusion · ±2.5 cm",
          detail:
            "Holonomic 18 kg payload platform machined for narrow lab aisles.",
          xPercent: 46,
          yPercent: 77,
        },
      ],
      problemStatement:
        "Moving heavy lab kits and test equipment between the electronics block and mechanical workshop requires manual cart trips and lacks payload logging. Existing commercial AGVs are cost-prohibitive for university makerspaces.",
      architectureSummary:
        "A Jetson Orin Nano runs ROS 2 Humble with Nav2 and SLAM Toolbox, consuming 2D LiDAR scans and RealSense depth frames. Low-level wheel velocity control is offloaded to a custom STM32F405 4-layer carrier board driving four 24V brushless motors over CAN bus with hardware emergency-stop interlocks.",
      lessonsLearned:
        "Early revisions suffered I2C encoder noise from high-current motor PWM lines. Switching to differential CAN transceivers and splitting analog/power ground planes eliminated packet drops under stall loads.",
      keySpecs: [
        { label: "Payload Capacity", value: "18 kg" },
        { label: "Max Velocity", value: "1.4 m/s" },
        { label: "Battery Endurance", value: "3.5 hrs (24V 10Ah LiFePO4)" },
        { label: "Localization Accuracy", value: "±2.5 cm" },
      ],
      bom: [
        {
          partName: "NVIDIA Jetson Orin Nano 8GB",
          partNumber: "945-13766-0000-000",
          category: "Compute",
          quantity: 1,
          notes: "Runs ROS 2 Nav2 stack and obstacle avoidance",
        },
        {
          partName: "STM32F405RGT6 Microcontroller",
          partNumber: "STM32F405RGT6",
          category: "Compute",
          quantity: 1,
          notes: "Real-time 1 kHz PID motor loop",
        },
        {
          partName: "RPLIDAR A2M12 360° Laser Scanner",
          partNumber: "SLAMTEC-A2M12",
          category: "Sensor",
          quantity: 1,
        },
        {
          partName: "Intel RealSense Depth Camera",
          partNumber: "D435i",
          category: "Sensor",
          quantity: 1,
          notes: "Detects overhanging table edges below LiDAR plane",
        },
        {
          partName: "Texas Instruments CAN Transceiver",
          partNumber: "SN65HVD230DR",
          category: "PCB",
          quantity: 2,
        },
        {
          partName: "24V 10Ah LiFePO4 Battery Pack + BMS",
          partNumber: "IEDC-BAT-2410",
          category: "Power",
          quantity: 1,
        },
      ],
      team: [
        {
          name: "Arjun Menon",
          role: "Firmware & Control Systems",
          department: "Electronics & Communication",
          batchYear: 2026,
          githubUrl: "https://github.com",
        },
        {
          name: "Diya Krishnan",
          role: "ROS 2 Navigation & SLAM",
          department: "Computer Science",
          batchYear: 2026,
          githubUrl: "https://github.com",
        },
        {
          name: "Rohan Nair",
          role: "Chassis & CNC Fabrication",
          department: "Mechanical Engineering",
          batchYear: 2026,
        },
      ],
      mentor: "Dr. Suresh Babu, Faculty Advisor (ECE)",
      links: {
        github: "https://github.com/iedc-college/kinetix-agv",
        cad: "https://github.com/iedc-college/kinetix-agv/tree/main/cad",
        schematic: "https://github.com/iedc-college/kinetix-agv/tree/main/pcb",
      },
    },
    {
      slug: "lorawan-air-quality-node",
      title: "VayuMesh — Solar LoRaWAN Air Quality Node",
      tagline:
        "Ultra-low-power ESP32-S3 and SX1262 outdoor particulate monitor running 14 days on a single 18650 solar cycle.",
      domain: "IoT",
      year: 2026,
      semester: "S6 ECE",
      status: "Deployed",
      primaryPlatform: "ESP32-S3 + SX1262",
      coverImage: "images/projects/lorawan-air-quality-node.jpg",
      galleryImages: [
        {
          src: "images/projects/lorawan-air-quality-node.jpg",
          caption:
            "Weatherproof ASA enclosure opened to expose the 4-layer LoRaWAN sensor PCB.",
        },
      ],
      problemStatement:
        "Campus sustainability teams lacked hyperlocal PM2.5, VOC, and heat-index telemetry across construction zones and parking areas where Wi-Fi coverage does not reach.",
      architectureSummary:
        "Six custom sensor nodes wake every 10 minutes from deep sleep (24 µA quiescent draw), spin up a Sensirion SPS30 laser dust sensor for 15 seconds, read BME680 gas/temperature metrics, and transmit compact CBOR payloads over 865 MHz LoRaWAN to a rooftop ChirpStack gateway.",
      lessonsLearned:
        "Standard TP4056 chargers wasted solar harvest in morning shade. Replacing them with a BQ25570 energy-harvesting IC boosted cloudy-day charging efficiency by 41%.",
      keySpecs: [
        { label: "Sleep Current", value: "24 µA" },
        { label: "Link Range (Campus)", value: "2.8 km LOS" },
        { label: "Radio Band", value: "IN865 MHz LoRa" },
        { label: "Enclosure Rating", value: "IP65 ASA Print" },
      ],
      bom: [
        {
          partName: "Espressif ESP32-S3-WROOM-1",
          partNumber: "ESP32-S3-WROOM-1-N8",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "Semtech LoRa Transceiver Module",
          partNumber: "SX1262IMLTRT",
          category: "PCB",
          quantity: 1,
        },
        {
          partName: "Sensirion PM2.5 Laser Sensor",
          partNumber: "SPS30",
          category: "Sensor",
          quantity: 1,
        },
        {
          partName: "Bosch Environmental Sensor",
          partNumber: "BME680",
          category: "Sensor",
          quantity: 1,
        },
        {
          partName: "TI Nano-Power Solar Harvester",
          partNumber: "BQ25570RGRR",
          category: "Power",
          quantity: 1,
        },
      ],
      team: [
        {
          name: "Neha Thomas",
          role: "PCB Layout & RF Matching",
          department: "Electronics & Communication",
          batchYear: 2027,
          githubUrl: "https://github.com",
        },
        {
          name: "Karthik Raj",
          role: "Embedded C & ChirpStack",
          department: "Computer Science",
          batchYear: 2027,
        },
      ],
      mentor: "Prof. Anjali Varghese (IoT Lab)",
      links: {
        github: "https://github.com/iedc-college/vayumesh-lora",
        schematic:
          "https://github.com/iedc-college/vayumesh-lora/tree/main/kicad",
      },
    },
    {
      slug: "artix7-fpga-dsp-analyzer",
      title: "Spectra7 — Artix-7 FPGA Audio FFT Analyzer",
      tagline:
        "Hardware-accelerated 1024-point streaming FFT spectrum analyzer with dual 24-bit ADC front-end and SPI TFT readout.",
      domain: "VLSI & FPGA",
      year: 2025,
      semester: "S7 ECE",
      status: "Prototype",
      primaryPlatform: "Xilinx Artix-7 XC7A35T",
      coverImage: "images/projects/artix7-fpga-dsp-analyzer.jpg",
      galleryImages: [
        {
          src: "images/projects/artix7-fpga-dsp-analyzer.jpg",
          caption:
            "Custom Artix-7 carrier board with BNC analog front-end and live FFT display.",
        },
      ],
      calloutPins: [
        {
          id: "fpga-core",
          label: "Artix-7 FPGA Fabric",
          spec: "XC7A35T · 1024-pt SDF FFT",
          detail:
            "Streaming Radix-2^2 pipelined FFT computed directly in DSP48 slices.",
          xPercent: 48,
          yPercent: 46,
        },
        {
          id: "afe-bnc",
          label: "BNC Analog Front-End",
          spec: "OPA1612 + CS5361 24-bit ADC",
          detail:
            "LDO-isolated ±96 dBFS low-noise audio capture stage at 192 kSPS.",
          xPercent: 29,
          yPercent: 62,
        },
        {
          id: "ips-lcd",
          label: "IPS Spectrum Readout",
          spec: "60 FPS SPI DMA Display",
          detail:
            "Real-time logarithmic bin visualization with peak-hold markers.",
          xPercent: 69,
          yPercent: 34,
        },
      ],
      problemStatement:
        "Microcontroller-based FFT analyzers struggle with sub-millisecond latency at 192 kHz stereo sampling when students debug analog audio filters and class-D amplifiers in the lab.",
      architectureSummary:
        "Written entirely in SystemVerilog on an Artix-7 XC7A35T FPGA, a pipelined Radix-2^2 SDF FFT core processes 24-bit I2S samples from dual low-noise op-amp BNC front-ends. Peak-hold frequency bins stream at 60 FPS over SPI DMA to an onboard IPS LCD.",
      lessonsLearned:
        "Routing high-speed clock signals near unshielded analog BNC traces introduced a 48 kHz spur. Adding guard vias and an LDO-isolated analog rail dropped the noise floor to -96 dBFS.",
      keySpecs: [
        { label: "FFT Resolution", value: "1024-pt Radix-2" },
        { label: "Sample Rate", value: "192 kSPS / 24-bit" },
        { label: "Dynamic Range", value: "96 dB" },
        { label: "Frame Latency", value: "5.3 ms" },
      ],
      bom: [
        {
          partName: "AMD Xilinx Artix-7 FPGA",
          partNumber: "XC7A35T-1FTG256C",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "Cirrus Logic 24-bit Audio ADC",
          partNumber: "CS5361-KZZ",
          category: "Sensor",
          quantity: 1,
        },
        {
          partName: "Precision Low-Noise Op-Amp",
          partNumber: "OPA1612AIDR",
          category: "PCB",
          quantity: 2,
        },
        {
          partName: "6-Layer Impedance Controlled PCB",
          partNumber: "SPECTRA7-REV-B",
          category: "PCB",
          quantity: 1,
        },
        {
          partName: "2.8-inch IPS SPI Display",
          partNumber: "ILI9341-280",
          category: "Mechanical",
          quantity: 1,
        },
      ],
      team: [
        {
          name: "Vishnu Prasad",
          role: "SystemVerilog RTL & Timing",
          department: "Electronics & Communication",
          batchYear: 2026,
          githubUrl: "https://github.com",
        },
        {
          name: "Meera Jayakumar",
          role: "Analog Front-End & 6-Layer PCB",
          department: "Electronics & Communication",
          batchYear: 2026,
        },
      ],
      mentor: "Dr. R. Subramanian (VLSI Design Group)",
      links: {
        github: "https://github.com/iedc-college/spectra7-fpga",
        schematic:
          "https://github.com/iedc-college/spectra7-fpga/tree/main/hardware",
      },
    },
    {
      slug: "mppt-solar-micro-inverter",
      title: "HeliosSync — 400W Bi-Directional MPPT Controller",
      tagline:
        "Synchronous buck-boost solar MPPT stage built with GaN FETs and STM32G4 high-resolution PWM telemetry.",
      domain: "Power & Energy",
      year: 2025,
      semester: "S8 EEE",
      status: "Deployed",
      primaryPlatform: "STM32G474RE",
      coverImage: "images/projects/mppt-solar-micro-inverter.jpg",
      galleryImages: [
        {
          src: "images/projects/mppt-solar-micro-inverter.jpg",
          caption:
            "2 oz copper power board with toroidal inductors and CNC-milled aluminum heatsink.",
        },
      ],
      problemStatement:
        "Campus solar microgrid testbeds lose up to 18% harvest efficiency during partial cloud shading when using slow perturb-and-observe PWM controllers.",
      architectureSummary:
        "An STM32G474RE drives a 150 kHz synchronous four-switch buck-boost stage using 184 ps high-resolution timers. Incremental conductance MPPT tracks rapid irradiance swings while isolated Hall-effect current sensors feed a Modbus RS-485 energy logger.",
      lessonsLearned:
        "Gate-drive ringing damaged two early MOSFET bridges at 48V input. Shortening the Kelvin source return trace and tuning 4.7-ohm gate resistors produced clean sub-15 ns switching edges.",
      keySpecs: [
        { label: "Peak Efficiency", value: "97.4%" },
        { label: "Rated Power", value: "400 W (12–60V DC)" },
        { label: "Switching Frequency", value: "150 kHz" },
        { label: "Copper Weight", value: "2 oz FR4" },
      ],
      bom: [
        {
          partName: "STM32G474 Mixed-Signal MCU",
          partNumber: "STM32G474RET6",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "100V Low-RDS(on) Power MOSFET",
          partNumber: "IPT015N10N5",
          category: "Power",
          quantity: 4,
        },
        {
          partName: "Isolated Half-Bridge Gate Driver",
          partNumber: "UCC21520DW",
          category: "Power",
          quantity: 2,
        },
        {
          partName: "30A Hall-Effect Current Sensor",
          partNumber: "ACS724LLCTR-30AB",
          category: "Sensor",
          quantity: 2,
        },
        {
          partName: "Custom Wound Sendust Toroid 47 µH",
          partNumber: "IEDC-IND-47U",
          category: "Power",
          quantity: 2,
        },
      ],
      team: [
        {
          name: "Adithya S.",
          role: "Power Stage & Thermal Design",
          department: "Electrical & Electronics",
          batchYear: 2025,
          githubUrl: "https://github.com",
        },
        {
          name: "Fathima Zahra",
          role: "MPPT Control Firmware & Modbus",
          department: "Electrical & Electronics",
          batchYear: 2025,
        },
      ],
      mentor: "Prof. George Mathew (Power Electronics Lab)",
      links: {
        github: "https://github.com/iedc-college/heliossync-mppt",
        schematic:
          "https://github.com/iedc-college/heliossync-mppt/tree/main/pcb",
      },
    },
    {
      slug: "emg-bionic-prosthetic-hand",
      title: "Sparsh — Myoelectric Bionic Hand",
      tagline:
        "Multi-grip 3D-printed prosthetic hand driven by dual-channel dry-electrode EMG signal classification on RP2040.",
      domain: "Assistive Tech",
      year: 2025,
      semester: "S6 BME & ECE",
      status: "Award Winner",
      primaryPlatform: "Raspberry Pi RP2040",
      coverImage: "images/projects/emg-bionic-prosthetic-hand.jpg",
      galleryImages: [
        {
          src: "images/projects/emg-bionic-prosthetic-hand.jpg",
          caption:
            "Carbon-nylon articulated hand linked to custom forearm analog EMG front-end PCB.",
        },
      ],
      calloutPins: [
        {
          id: "pa12-fingers",
          label: "Articulated Phalanges",
          spec: "Carbon-Nylon PA12 · 410 g",
          detail:
            "Compliant flexure joints printed in carbon-reinforced nylon for 4 functional grips.",
          xPercent: 49,
          yPercent: 28,
        },
        {
          id: "tendon-actuators",
          label: "Tendon Actuator Bay",
          spec: "5x Micro Linear Servos · 85 ms",
          detail:
            "UHMWPE braided tendon routing concealed inside the forearm shell.",
          xPercent: 52,
          yPercent: 58,
        },
        {
          id: "emg-afe",
          label: "EMG Analog Front-End",
          spec: "Dual INA333 + RP2040 TinyML",
          detail:
            "20–450 Hz bandpass amplification with driven right-leg (DRL) 50 Hz rejection.",
          xPercent: 40,
          yPercent: 76,
        },
      ],
      problemStatement:
        "Commercial myoelectric prosthetics cost thousands of dollars and require clinical calibration, locking out low-income amputees and student rehabilitation workshops.",
      architectureSummary:
        "A two-channel instrumentation amplifier + notch filter board extracts forearm muscle EMG potentials (20–450 Hz). An RP2040 runs a lightweight 4-class TinyML classifier on dual cores to actuate five tendon-driven micro-servos into power, pinch, and tripod grips.",
      lessonsLearned:
        "Dry stainless electrodes drifted when skin perspired during 30-minute tests. Adding a driven right-leg (DRL) reference circuit stabilized common-mode 50 Hz mains rejection.",
      keySpecs: [
        { label: "Total BOM Cost", value: "₹6,800 (~$82)" },
        { label: "Total Mass", value: "410 g" },
        { label: "Grip Latency", value: "85 ms" },
        { label: "Supported Grips", value: "4 Functional Modes" },
      ],
      bom: [
        {
          partName: "Raspberry Pi RP2040 MCU",
          partNumber: "SC0914",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "Precision Instrumentation Amplifier",
          partNumber: "INA333AIDGKR",
          category: "Sensor",
          quantity: 2,
        },
        {
          partName: "Metal-Gear Micro Linear Servo",
          partNumber: "MG90S-TENDON",
          category: "Actuator",
          quantity: 5,
        },
        {
          partName: "Carbon-Fiber Nylon PA12 Chassis",
          partNumber: "SPARSH-SHELL-V3",
          category: "Mechanical",
          quantity: 1,
        },
      ],
      team: [
        {
          name: "Sneha Pillai",
          role: "Biomedical Analog Front-End",
          department: "Biomedical Engineering",
          batchYear: 2026,
          githubUrl: "https://github.com",
        },
        {
          name: "Gautham Krishna",
          role: "Mechanical Tendon Linkage & CAD",
          department: "Mechanical Engineering",
          batchYear: 2026,
        },
        {
          name: "Amina Salim",
          role: "RP2040 TinyML Inference",
          department: "Electronics & Communication",
          batchYear: 2026,
        },
      ],
      mentor: "Dr. Priya Nair (Biomedical Instrumentation)",
      links: {
        github: "https://github.com/iedc-college/sparsh-prosthetic",
        cad: "https://github.com/iedc-college/sparsh-prosthetic/tree/main/stl",
      },
    },
    {
      slug: "stm32-cnc-pcb-mill",
      title: "TraceMill — Desktop STM32 PCB Isolation Router",
      tagline:
        "Open-hardware 3-axis CNC isolation mill achieving 0.25 mm trace clearance using grblHAL and TMC2209 silent drivers.",
      domain: "Embedded",
      year: 2024,
      semester: "S7 ME & ECE",
      status: "Deployed",
      primaryPlatform: "STM32F411 + grblHAL",
      coverImage: "images/projects/stm32-cnc-pcb-mill.jpg",
      galleryImages: [
        {
          src: "images/projects/stm32-cnc-pcb-mill.jpg",
          caption:
            "2020 extrusion gantry with custom STM32F411 grblHAL controller and FR4 copper blank.",
        },
      ],
      problemStatement:
        "Waiting 10 days for external PCB fabrication stalls iterative hardware prototyping during 48-hour college hackathons and semester lab sprints.",
      architectureSummary:
        "Built on 2040 V-slot aluminum extrusions and 12 mm linear rails, the router runs grblHAL on an STM32F411 controller with TMC2209 UART stepper drivers and an electrical copper-contact height probe that auto-levels warped FR4 sheets prior to V-bit isolation milling.",
      lessonsLearned:
        "FR4 sheet bow of just 0.15 mm ruined fine 0603 pads. Implementing a 5x5 electrical touch-probe heightmap interpolation fixed trace width consistency across the entire 160x100 mm bed.",
      keySpecs: [
        { label: "Work Envelope", value: "160 × 100 × 35 mm" },
        { label: "Min Trace / Space", value: "0.25 mm / 0.25 mm" },
        { label: "XY Repeatability", value: "±0.02 mm" },
        { label: "Spindle Speed", value: "12,000 RPM BLDC" },
      ],
      bom: [
        {
          partName: "STM32F411CEU6 Controller MCU",
          partNumber: "STM32F411CEU6",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "Trinamic Silent Stepper Driver",
          partNumber: "TMC2209-LA",
          category: "Actuator",
          quantity: 3,
        },
        {
          partName: "NEMA-17 Bipolar Stepper Motor",
          partNumber: "17HS4401S",
          category: "Actuator",
          quantity: 3,
        },
        {
          partName: "T8 Leadscrew & Anti-Backlash Nut",
          partNumber: "T8-2MM-PITCH",
          category: "Mechanical",
          quantity: 3,
        },
      ],
      team: [
        {
          name: "Vivek Sankar",
          role: "Gantry Mechanics & Spindle Mount",
          department: "Mechanical Engineering",
          batchYear: 2025,
        },
        {
          name: "Rahul Dev",
          role: "grblHAL Port & Stepper PCB",
          department: "Electronics & Communication",
          batchYear: 2025,
          githubUrl: "https://github.com",
        },
      ],
      mentor: "IEDC Makerspace Fabrication Team",
      links: {
        github: "https://github.com/iedc-college/tracemill-pcb",
        cad: "https://github.com/iedc-college/tracemill-pcb/tree/main/step",
      },
    },
    {
      slug: "vision-sorting-arm",
      title: "SortBot-5 — Vision-Guided SMD Component Sorter",
      tagline:
        "5-DOF serial-bus servo arm paired with overhead Raspberry Pi 5 camera to classify and bin mixed lab resistors and ICs.",
      domain: "Robotics",
      year: 2024,
      semester: "S5 CSE & ECE",
      status: "Prototype",
      primaryPlatform: "Raspberry Pi 5 + ESP32",
      coverImage: "images/projects/vision-sorting-arm.jpg",
      galleryImages: [
        {
          src: "images/projects/vision-sorting-arm.jpg",
          caption:
            "5-DOF aluminum arm positioned over diffused backlight component sorting tray.",
        },
      ],
      problemStatement:
        "Hundreds of loose through-hole resistors, DIP packages, and connectors accumulate in mixed lab bins after every semester project showcase.",
      architectureSummary:
        "A Raspberry Pi 5 runs OpenCV color-band decoding and lightweight YOLO package classification from an overhead diffused LED tray. Target coordinates map via inverse kinematics to an ESP32 servo bridge driving five daisy-chained Feetech STS3215 serial bus servos.",
      lessonsLearned:
        "Overhead lab fluorescent glare threw off resistor color-band HSV thresholds. Adding a ring diffuser around the camera lens stabilized classification accuracy above 94%.",
      keySpecs: [
        { label: "Pick Cycle Time", value: "3.2 s / part" },
        { label: "Repeatability", value: "±1.2 mm" },
        { label: "Sorting Accuracy", value: "94.6%" },
        { label: "Degrees of Freedom", value: "5 + Parallel Gripper" },
      ],
      bom: [
        {
          partName: "Raspberry Pi 5 (8GB)",
          partNumber: "RPI5-8GB",
          category: "Compute",
          quantity: 1,
        },
        {
          partName: "Feetech Smart Serial Bus Servo",
          partNumber: "STS3215-7.4V",
          category: "Actuator",
          quantity: 6,
        },
        {
          partName: "Raspberry Pi Camera Module 3",
          partNumber: "SC0872",
          category: "Sensor",
          quantity: 1,
        },
        {
          partName: "Laser-Cut 5052 Aluminum Brackets",
          partNumber: "SORTBOT-ARM-ALU",
          category: "Mechanical",
          quantity: 1,
        },
      ],
      team: [
        {
          name: "Ananya Menon",
          role: "Computer Vision Pipeline",
          department: "Computer Science",
          batchYear: 2026,
          githubUrl: "https://github.com",
        },
        {
          name: "Nikhil Varma",
          role: "Inverse Kinematics & Servo Bus",
          department: "Electronics & Communication",
          batchYear: 2026,
        },
      ],
      links: {
        github: "https://github.com/iedc-college/sortbot-5",
      },
    },
  ];

  function getProjectBySlug(slug, projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.find((p) => p.slug === slug);
  }

  function getFeaturedProject(projects) {
    const list = projects || HARDWARE_PROJECTS;
    return list.find((p) => p.featured) || list[0];
  }

  function getSelectedProjects() {
    const selected = siteConfig.selectedSlugs
      .map((slug) => getProjectBySlug(slug))
      .filter(Boolean);
    return selected.length > 0 ? selected : [getFeaturedProject()];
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
    const sort = filters.sort || "newest";

    const filtered = list.filter((project) => {
      if (domain !== "All" && project.domain !== domain) return false;
      if (year !== "All" && project.year !== Number(year)) return false;
      if (status !== "All" && project.status !== status) return false;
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
    HARDWARE_DOMAINS,
    PIPELINE_STAGES,
    STAGE_GATES,
    SUBMISSION_STEPS,
    siteConfig,
    HARDWARE_PROJECTS,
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
