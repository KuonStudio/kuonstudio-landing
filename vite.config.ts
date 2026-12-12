import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "node:fs";
import { parseEnv } from "node:util";
import path from "node:path";
import { componentTagger } from "lovable-tagger";

function loadLocalKuonEnv() {
  const file = path.resolve(__dirname, ".dev.vars");
  const vars = fs.existsSync(file) ? parseEnv(fs.readFileSync(file, "utf8")) : {};
  const value = (name: string) => process.env[name] || vars[name];
  const apiKey = value("KUON_API_KEY");
  const directUrl = value("KUON_API_URL") || value("KUON_STAGING_URL");
  const useWorker = !apiKey && !directUrl;
  const apiUrl = useWorker ? "https://kuonstudio.com/api/kuon" : directUrl || "https://api.kuonstudio.com";
  return { apiUrl: apiUrl.replace(/\/+$/, ""), apiKey, useWorker };
}

function kuonDevProxyPlugin(): Plugin {
  return {
    name: "kuon-dev-proxy",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith("/api/kuon/")) {
          next();
          return;
        }
        const { apiUrl, apiKey, useWorker } = loadLocalKuonEnv();
        const urlPath = req.url.split("?")[0];

        if (urlPath === "/api/kuon/health" && req.method === "GET") {
          try {
            const upstream = await fetch(`${apiUrl}/health`, {
              signal: AbortSignal.timeout(8000),
            });
            const text = await upstream.text();
            res.statusCode = upstream.ok ? 200 : 503;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(
              upstream.ok
                ? text
                : JSON.stringify({ error: { code: "waking_up", message: "Server standby." } })
            );
          } catch {
            res.statusCode = 503;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ error: { code: "waking_up", message: "Server standby." } }));
          }
          return;
        }

        if (urlPath === "/api/kuon/chat" && req.method === "POST") {
          if (!useWorker && !apiKey) {
            res.statusCode = 503;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(
              JSON.stringify({
                error: {
                  code: "not_configured",
                  message: "Set KUON_API_KEY in .dev.vars to test live chat locally.",
                },
              })
            );
            return;
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          try {
            const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
            const mode = parsed.mode === "general" ? "general" : "business";
            // Default: same public Worker as the website, without forwarding local credentials.
            const chat = { messages: parsed.messages, mode, stream: parsed.stream !== false };
            const upstreamPayload = useWorker ? chat : {
              ...chat,
              model: "kuon-1",
              x_kuon_mode: mode,
              temperature: 0.4,
              max_tokens: 2048,
            };
            const upstream = await fetch(`${apiUrl}${useWorker ? "/chat" : "/v1/chat/completions"}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(!useWorker && { Authorization: `Bearer ${apiKey}` }),
              },
              body: JSON.stringify(upstreamPayload),
              signal: AbortSignal.timeout(120000),
            });
            res.statusCode = upstream.status;
            const ctype = upstream.headers.get("Content-Type") || "application/json";
            res.setHeader("Content-Type", ctype);
            if (ctype.includes("text/event-stream")) {
              res.setHeader("Cache-Control", "no-cache");
            }
            if (!upstream.body) {
              res.end();
              return;
            }
            const reader = upstream.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(Buffer.from(value));
            }
            res.end();
          } catch {
            if (res.headersSent) {
              res.destroy();
              return;
            }
            res.statusCode = 503;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(
              JSON.stringify({
                error: {
                  code: "waking_up",
                  message: "Kuon 1 server is waking up. Please try again shortly.",
                },
              })
            );
          }
          return;
        }

        next();
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Dev-only: frontend /demo-agentic memanggil sandbox lokal (kuon-agent-demo).
    // Produksi tidak terpengaruh; bila sandbox mati, UI menampilkan pesan yang jelas.
    proxy: {
      // Port sandbox demo bisa dioverride untuk uji paralel: DEMO_PORT=8791 bun run dev
      "/api/demo": `http://localhost:${process.env.DEMO_PORT ?? "8790"}`,
    },
  },
  plugins: [
    react(),
    mode === "development" && kuonDevProxyPlugin(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
