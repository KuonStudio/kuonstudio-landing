# Kuon Studio — website

Marketing site for Kuon Studio (Jakarta), built with Vite + React + TypeScript,
served through a Cloudflare Worker (`worker/index.ts`) that also proxies the
live Kuon chat API.

## Routes

- `/` — homepage: studio services, interactive agent demo, work, contact
- `/kuon` — live Kuon 1 chat demo (`mode: "business" | "general"`)
- `/rapor-uji` — interactive agent report-card demo (`AgenticSandbox`)
- `/research` — technical evidence page for the Kuon 1.1 research track
  (benchmarks and their limits)
- `/cek-kesiapan` — AI readiness quiz

## About Kuon 1

Kuon 1 is a compact assistant built on Nanbeige4.3-3B, a 4B-class open-weight
foundation model (Apache-2.0), paired with Kuon Studio's agentic harness,
calculation verification, and Indonesian/business workflows. It can run on
modest local CPU hardware. The `/research` page documents the separate Kuon
1.1 research track, including its benchmark numbers and limits.

## Kuon chat API (through the Worker)

- `GET /api/kuon/health` — upstream health passthrough
- `POST /api/kuon/chat` — JSON body `{ messages, mode, stream }`; replies
  stream as SSE. The Worker forwards `mode` to the upstream `kuon_agent` API.

## Develop

```bash
bun install
bun run dev
```

Local live chat uses the public `https://kuonstudio.com/api/kuon` Worker by
default. For a direct connection, set `KUON_API_KEY` and optionally
`KUON_API_URL` in `.dev.vars` or the process environment. The dev server
does not read the old machine-wide staging file.

## Build

```bash
bun run build
```

This runs the Vite production build, the SSR prerender build, and the
prerender script that injects static HTML for crawlers.

## Typecheck

```bash
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json
```
