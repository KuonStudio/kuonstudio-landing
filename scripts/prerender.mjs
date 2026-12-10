// Injects prerendered HTML into dist after `vite build`.
// Run: node ./scripts/prerender.mjs  (expects dist-server/prerender.js to exist)
// Prerenders "/" into dist/index.html and every route exported from
// src/prerender.tsx ("/kasus" and each "/kasus/<slug>") into
// dist/<route>/index.html ("/", "/mulai", "/kasus", each "/kasus/<slug>")
// so each has real content for crawlers/direct visits.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { render, PRERENDER_ROUTES } from "../dist-server/prerender.js";

if (!Array.isArray(PRERENDER_ROUTES) || PRERENDER_ROUTES.length === 0) {
  throw new Error("PRERENDER_ROUTES is missing from dist-server/prerender.js — rebuild the SSR bundle first");
}

const template = readFileSync("dist/index.html", "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("root placeholder not found in dist/index.html");
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyMeta(html, route) {
  let out = html;
  if (route.title) {
    out = out.replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(route.title)}</title>`);
  }
  if (route.description) {
    out = out.replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(route.description)}" />`
    );
  }
  return out;
}

function prerender(route) {
  const html = render(route.path);
  const outPath = route.path === "/" ? "dist/index.html" : `dist${route.path}/index.html`;
  mkdirSync(dirname(outPath), { recursive: true });
  const page = applyMeta(template.replace('<div id="root"></div>', `<div id="root">${html}</div>`), route);
  writeFileSync(outPath, page);
  console.log(`prerendered ${route.path} -> ${outPath} (${html.length} chars of HTML)`);
}

for (const route of PRERENDER_ROUTES) {
  prerender(route);
}
