// Injects prerendered HTML into dist after `vite build`.
// Run: node ./scripts/prerender.mjs  (expects dist-server/prerender.js to exist)
// Prerenders "/" into dist/index.html and the standalone routes below into
// dist/<route>/index.html so each has real content for crawlers/direct visits.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { render } from "../dist-server/prerender.js";

const template = readFileSync("dist/index.html", "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("root placeholder not found in dist/index.html");
}

function prerender(route, outPath) {
  const html = render(route);
  writeFileSync(outPath, template.replace('<div id="root"></div>', `<div id="root">${html}</div>`));
  console.log(`prerendered ${route} -> ${outPath} (${html.length} chars of HTML)`);
}

prerender("/", "dist/index.html");
for (const route of ["/research", "/rapor-uji", "/kuon", "/cek-kesiapan"]) {
  mkdirSync(`dist${route}`, { recursive: true });
  prerender(route, `dist${route}/index.html`);
}
