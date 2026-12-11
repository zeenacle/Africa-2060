import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const htmlFiles = [
  "index.html",
  "about/index.html",
  "work/index.html",
  "programmes/index.html",
  "programmes/youth-empowerment/index.html",
  "programmes/entrepreneurship-innovation/index.html",
  "programmes/economic-development/index.html",
  "programmes/leadership-development/index.html",
  "programmes/strategic-partnership/index.html",
  "programmes/job-creation/index.html",
  "impact/index.html",
  "partnerships/index.html",
  "news/index.html",
  "contact/index.html",
];

const retiredPatterns = [
  /reciprocity/i,
  /20%\s*equity/i,
  /10,000,000\s*founders/i,
  /founder creation system/i,
  /africa 2060/i,
];

let localRefsChecked = 0;
const brokenRefs = [];
const retiredHits = [];

for (const rel of htmlFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required ASTI page: ${rel}`);
  }
  const html = fs.readFileSync(full, "utf8");
  for (const pattern of retiredPatterns) {
    if (pattern.test(html)) {
      retiredHits.push({ file: rel, pattern: String(pattern) });
    }
  }
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw = match[1];
    if (
      raw.startsWith("http://") ||
      raw.startsWith("https://") ||
      raw.startsWith("#") ||
      raw.startsWith("mailto:")
    ) {
      continue;
    }
    localRefsChecked++;
    const cleanPath = raw.split("#")[0].split("?")[0];
    let target = path.join(ROOT, cleanPath.replace(/^\//, ""));
    if (cleanPath === "/" || cleanPath.endsWith("/")) {
      target = path.join(target, "index.html");
    }
    if (!fs.existsSync(target)) {
      brokenRefs.push({ file: rel, ref: raw });
    }
  }
}

if (brokenRefs.length || retiredHits.length) {
  console.error(
    JSON.stringify({ ok: false, brokenRefs, retiredHits }, null, 2),
  );
  process.exit(1);
}

console.log(
  JSON.stringify({
    ok: true,
    pagesVerified: htmlFiles.length,
    localRefsChecked,
    retiredReferences: 0,
    message: "ASTI frontend verification passed.",
  }),
);

