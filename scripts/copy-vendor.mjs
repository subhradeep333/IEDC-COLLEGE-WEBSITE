import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const outDir = path.join(rootDir, "js", "vendor");

const assets = [
  {
    src: path.join(rootDir, "node_modules", "gsap", "dist", "gsap.min.js"),
    dest: path.join(outDir, "gsap.min.js"),
  },
  {
    src: path.join(
      rootDir,
      "node_modules",
      "gsap",
      "dist",
      "ScrollTrigger.min.js"
    ),
    dest: path.join(outDir, "ScrollTrigger.min.js"),
  },
  {
    src: path.join(rootDir, "node_modules", "motion", "dist", "motion.js"),
    dest: path.join(outDir, "motion.js"),
  },
];

mkdirSync(outDir, { recursive: true });

for (const asset of assets) {
  if (!existsSync(asset.src)) {
    console.error(`Missing vendor source: ${asset.src}`);
    process.exit(1);
  }
  copyFileSync(asset.src, asset.dest);
  console.log(`Copied ${path.relative(rootDir, asset.dest)}`);
}

