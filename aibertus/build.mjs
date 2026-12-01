// Build for Cloudflare Pages / Aibertus hosting: this is a plain static site,
// so "building" means copying it into dist/ unchanged — plus, when a site key
// is known, the Aibertus visit tracker goes into every HTML page's <head>.
//
//   node aibertus/build.mjs            → dist/
//   SITE_KEY=palocap-site node aibertus/build.mjs   (adds the tracker tag)
//
// Nothing else is generated: the pages are hand-written (index.html, en/).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const OUT = process.env.OUT_DIR || join(ROOT, "dist");
const SKIP = new Set([".git", ".github", "aibertus", "dist", "node_modules", "README.md", "CNAME", "package.json", "package-lock.json"]);
const KEY = (process.env.SITE_KEY || "").trim();
const TRACKER = KEY ? `<script defer src="https://aibertus.com/vt.js" data-site="${KEY}"></script>` : "";

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let files = 0, tagged = 0;
for (const name of readdirSync(ROOT)) {
  if (SKIP.has(name)) continue;
  cpSync(join(ROOT, name), join(OUT, name), { recursive: true });
}
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    files++;
    if (TRACKER && name.endsWith(".html")) {
      const html = readFileSync(p, "utf8");
      if (!html.includes("aibertus.com/vt.js") && html.includes("</head>")) {
        writeFileSync(p, html.replace("</head>", `${TRACKER}\n</head>`));
        tagged++;
      }
    }
  }
};
walk(OUT);
// Cloudflare Pages: no caching surprises for the HTML, long cache for the assets.
if (!existsSync(join(OUT, "_headers"))) writeFileSync(join(OUT, "_headers"), "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n");
console.log(`palocap: ${files} files in dist/${TRACKER ? `, tracker tag in ${tagged} page(s)` : ", no tracker (SITE_KEY unset)"}`);
