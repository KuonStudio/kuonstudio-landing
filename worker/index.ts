interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface DurableObjectStubLike {
  fetch(request: Request): Promise<Response>;
}

interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
}

interface Env {
  ASSETS: AssetsFetcher;
  KUON_API_URL?: string;
  KUON_API_KEY?: string;
  WHATSAPP_NUMBER?: string;
  SELISIK_INBOUND_URL?: string;
  SELISIK_INBOUND_TOKEN?: string;
  CASE_BY_CASE: DurableObjectNamespaceLike;
}

export { CaseByCaseDemo } from "./caseByCase/state";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages?: unknown;
  mode?: unknown;
  stream?: unknown;
}

const DEFAULT_KUON_API_URL = "https://api.kuonstudio.com";
const DEFAULT_SELISIK_INBOUND_URL = "https://selisik.kuonstudio.com/api/inbound/lead";
const LEAD_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const LEAD_RATE_LIMIT_MAX_REQUESTS = 8;
const LEAD_MAX_REQUEST_BYTES = 16_384;
const LEAD_UPSTREAM_TIMEOUT_MS = 30_000;
const leadRateLimitBuckets = new Map<string, number[]>();

const MAX_MESSAGES = 12;
const MAX_LATEST_CHARS = 2000;
const MAX_ATTACHMENT_MSG_CHARS = 320_000;
const MAX_HISTORY_CHARS = 1200;
const MAX_REQUEST_BYTES = 600_000; // ceiling before JSON parse (latest attachment may be a large spreadsheet)
const MAX_FULL_ATTACHMENTS_IN_HISTORY = 1;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 14;
const HEALTH_TIMEOUT_MS = 8_000;
// Header-phase timeout only: once upstream headers arrive, a streaming body
// may legitimately run for minutes. The abort timer is cleared at that point
// for streaming responses so long generations are not truncated mid-answer.
const UPSTREAM_HEADER_TIMEOUT_MS = 90_000;

const ATTACHMENT_BLOCK_RE = /\[Attachment:\s*([^\]\n]{1,160})\]\s*\n[\s\S]*?\n\[\/Attachment\]\s*/g;

const rateLimitBuckets = new Map<string, number[]>();

function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("X-Forwarded-For");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const existing = rateLimitBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateLimitBuckets.set(ip, recent);
  if (rateLimitBuckets.size > 500) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, kept);
      }
    }
  }
  return false;
}

function resolveApiBase(env: Env): string {
  return (env.KUON_API_URL || DEFAULT_KUON_API_URL).replace(/\/+$/, "");
}

function sanitizeMessages(raw: unknown): ChatMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const role = rec.role;
    const rawContent = typeof rec.content === "string" ? rec.content : "";
    // Strip NUL bytes and normalize CRLF at the edge
    // eslint-disable-next-line no-control-regex
    const content = rawContent.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
    if ((role === "user" || role === "assistant") && content.length > 0) {
      cleaned.push({ role, content });
    }
  }
  if (cleaned.length === 0) return null;
  const sliced = cleaned.slice(-MAX_MESSAGES);
  const last = sliced[sliced.length - 1];
  if (last.role !== "user") return null;
  const maxForLast = last.content.startsWith("[Attachment:")
    ? MAX_ATTACHMENT_MSG_CHARS
    : MAX_LATEST_CHARS;
  if (last.content.length > maxForLast) return null;

  // Keep at most the latest 2 attachment bodies intact; collapse older attachments in history
  // so multi-turn sessions stay fast and never overflow the backend context window.
  const attachmentIndices: number[] = [];
  for (let i = 0; i < sliced.length; i += 1) {
    if (sliced[i].role === "user" && sliced[i].content.startsWith("[Attachment:")) {
      attachmentIndices.push(i);
    }
  }
  const keepFullSet = new Set(attachmentIndices.slice(-MAX_FULL_ATTACHMENTS_IN_HISTORY));

  return sliced.map((msg, idx) => {
    if (idx === sliced.length - 1) return msg;
    if (msg.role === "user" && msg.content.startsWith("[Attachment:")) {
      if (keepFullSet.has(idx)) {
        return { role: msg.role, content: msg.content.slice(0, MAX_ATTACHMENT_MSG_CHARS) };
      }
      const collapsed = msg.content
        .replace(ATTACHMENT_BLOCK_RE, (_m, name: string) => `[Lampiran sebelumnya: ${name.trim()}]\n`)
        .trim();
      return { role: msg.role, content: collapsed.slice(0, MAX_HISTORY_CHARS) };
    }
    return { role: msg.role, content: msg.content.slice(0, MAX_HISTORY_CHARS) };
  });
}

async function handleHealth(env: Env): Promise<Response> {
  const baseUrl = resolveApiBase(env);
  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return jsonResponse(
        {
          status: "waking_up",
          error: {
            code: "waking_up",
            message: "Kuon 1 server is waking up from standby.",
          },
        },
        503
      );
    }
    const data = await res.json();
    return jsonResponse(data, 200);
  } catch {
    return jsonResponse(
      {
        status: "waking_up",
        error: {
          code: "waking_up",
          message: "Kuon 1 server is currently standby or unreachable.",
        },
      },
      503
    );
  }
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  if (!env.KUON_API_KEY) {
    return jsonResponse(
      {
        error: {
          code: "not_configured",
          message: "Kuon 1 API key is not configured on the server.",
        },
      },
      503
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return jsonResponse(
      {
        error: {
          code: "rate_limited",
          message: "Too many requests. Please wait a minute before trying again.",
        },
      },
      429,
      { "Retry-After": "60" }
    );
  }

  const contentLen = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(contentLen) && contentLen > MAX_REQUEST_BYTES) {
    return jsonResponse(
      {
        error: {
          code: "payload_too_large",
          message: "Request payload exceeds the maximum allowed size.",
        },
      },
      413
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return jsonResponse(
      { error: { code: "bad_request", message: "Invalid JSON body." } },
      400
    );
  }

  const messages = sanitizeMessages(body.messages);
  if (!messages) {
    return jsonResponse(
      {
        error: {
          code: "invalid_messages",
          message: `Messages must end with a non-empty user message under ${MAX_LATEST_CHARS} characters.`,
        },
      },
      400
    );
  }

  const mode = body.mode === "general" ? "general" : "business";
  const wantsStream = body.stream !== false;
  // Full 2048-token ceiling so complex business/document analyses never truncate mid-sentence.
  const maxTokens = 2048;

  // Forward the mode explicitly: `mode` for the updated kuon_agent API,
  // `x_kuon_mode` kept for back-compat with the previous upstream shape.
  const upstreamPayload: Record<string, unknown> = {
    model: "kuon-1",
    messages,
    mode,
    x_kuon_mode: mode,
    stream: wantsStream,
    temperature: 0.4,
    max_tokens: maxTokens,
  };

  const baseUrl = resolveApiBase(env);
  const upstreamController = new AbortController();
  const headerTimer = setTimeout(() => upstreamController.abort(), UPSTREAM_HEADER_TIMEOUT_MS);
  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.KUON_API_KEY}`,
      },
      body: JSON.stringify(upstreamPayload),
      signal: upstreamController.signal,
    });
  } catch {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is waking up. Please try again in a few seconds.",
        },
      },
      503
    );
  }
  // Headers arrived: streaming bodies run to completion without abort. The
  // timer stays armed only for non-streaming requests (until body is read).
  if (wantsStream) clearTimeout(headerTimer);

  if (upstream.status === 502 || upstream.status === 503 || upstream.status === 504) {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is starting up from auto-pause. Please retry shortly.",
        },
      },
      503
    );
  }

  if (!upstream.ok) {
    const errBody = await upstream.json().catch(() => null);
    const errMsg =
      errBody &&
      typeof errBody === "object" &&
      "error" in errBody &&
      typeof (errBody as { error?: { message?: unknown } }).error?.message === "string"
        ? (errBody as { error: { message: string } }).error.message
        : "Kuon 1 could not complete the request.";
    const errCode =
      errBody &&
      typeof errBody === "object" &&
      "error" in errBody &&
      typeof (errBody as { error?: { code?: unknown } }).error?.code === "string"
        ? (errBody as { error: { code: string } }).error.code
        : "upstream_error";
    clearTimeout(headerTimer);
    return jsonResponse(
      { error: { code: errCode, message: errMsg } },
      upstream.status === 400 ? 400 : 502
    );
  }

  const contentType = upstream.headers.get("Content-Type") || "";
  if (contentType.includes("text/event-stream") && upstream.body) {
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  let data: string;
  try {
    data = await upstream.text();
  } catch {
    clearTimeout(headerTimer);
    return jsonResponse(
      {
        error: {
          code: "waking_up",
          message: "Kuon 1 server is waking up. Please try again in a few seconds.",
        },
      },
      503
    );
  }
  clearTimeout(headerTimer);
  return new Response(data, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

// /api/demo/* dijalankan Durable Object CaseByCaseDemo (worker/caseByCase) —
// backend demo tinggal di repo & Worker yang sama, tanpa origin eksternal.

function isLeadRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - LEAD_RATE_LIMIT_WINDOW_MS;
  const existing = leadRateLimitBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);
  if (recent.length >= LEAD_RATE_LIMIT_MAX_REQUESTS) {
    leadRateLimitBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  leadRateLimitBuckets.set(ip, recent);
  if (leadRateLimitBuckets.size > 500) {
    for (const [key, timestamps] of leadRateLimitBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) leadRateLimitBuckets.delete(key);
      else leadRateLimitBuckets.set(key, kept);
    }
  }
  return false;
}

function handleWaRedirect(request: Request, env: Env): Response {
  const digits = (env.WHATSAPP_NUMBER || "").replace(/\D+/g, "");
  const reqUrl = new URL(request.url);
  if (!digits) {
    return Response.redirect(new URL("/#contact", reqUrl.origin).toString(), 302);
  }
  const text = (reqUrl.searchParams.get("text") || "").trim().slice(0, 1200);
  const target = text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function postLeadWithRetry(
  url: string,
  token: string,
  body: Record<string, string>
): Promise<{ ok: boolean; status: number }> {
  const payload = JSON.stringify(body);
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LEAD_UPSTREAM_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: payload,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return { ok: true, status: res.status };
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < 2) {
        await new Promise((r) => setTimeout(r, attempt === 0 ? 2_000 : 5_000));
        continue;
      }
      return { ok: false, status: res.status };
    } catch {
      clearTimeout(timer);
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, attempt === 0 ? 2_000 : 5_000));
        continue;
      }
      return { ok: false, status: 503 };
    }
  }
  return { ok: false, status: 503 };
}

async function handleLeadSubmit(request: Request, env: Env): Promise<Response> {
  const ip = getClientIp(request);
  if (isLeadRateLimited(ip)) {
    return jsonResponse(
      {
        error: {
          code: "rate_limited",
          message: "Terlalu banyak pengiriman dalam beberapa menit. Coba lagi sebentar lagi.",
        },
      },
      429,
      { "Retry-After": "120" }
    );
  }

  const contentLength = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(contentLength) && contentLength > LEAD_MAX_REQUEST_BYTES) {
    return jsonResponse(
      { error: { code: "payload_too_large", message: "Pesan terlalu panjang." } },
      413
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ error: { code: "bad_request", message: "Permintaan tidak valid." } }, 400);
  }
  if (rawText.length > LEAD_MAX_REQUEST_BYTES) {
    return jsonResponse(
      { error: { code: "payload_too_large", message: "Pesan terlalu panjang." } },
      413
    );
  }

  let parsed: Record<string, unknown>;
  try {
    const val = JSON.parse(rawText);
    if (!val || typeof val !== "object" || Array.isArray(val)) throw new Error("invalid");
    parsed = val as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: { code: "bad_json", message: "Format permintaan tidak valid." } }, 400);
  }

  // Honeypot anti-bot: kalau field tersembunyi terisi, balas sukses diam-diam tanpa diteruskan.
  if (typeof parsed.website === "string" && parsed.website.trim().length > 0) {
    return jsonResponse({ ok: true });
  }

  const name = typeof parsed.name === "string" ? parsed.name.replace(/\s+/g, " ").trim() : "";
  const email = typeof parsed.email === "string" ? parsed.email.trim().toLowerCase() : "";
  const whatsapp = typeof parsed.whatsapp === "string" ? parsed.whatsapp.trim().slice(0, 40) : "";
  const message = typeof parsed.message === "string" ? parsed.message.trim() : "";
  const source = typeof parsed.source === "string" ? parsed.source.trim().slice(0, 80) : "kuonstudio.com";
  const page = typeof parsed.page === "string" ? parsed.page.trim().slice(0, 160) : "/";

  if (name.length < 2 || name.length > 200) {
    return jsonResponse(
      { error: { code: "invalid_name", message: "Mohon isi nama atau nama usaha Anda." } },
      400
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
    return jsonResponse(
      { error: { code: "invalid_email", message: "Mohon masukkan alamat email kerja yang valid." } },
      400
    );
  }
  if (message.length < 5 || message.length > 3000) {
    return jsonResponse(
      { error: { code: "invalid_message", message: "Ceritakan singkat pekerjaan yang ingin dibantu (minimal 5 karakter)." } },
      400
    );
  }

  const token = (env.SELISIK_INBOUND_TOKEN || "").trim();
  const inboundUrl = (env.SELISIK_INBOUND_URL || DEFAULT_SELISIK_INBOUND_URL).trim();
  if (!token || !inboundUrl) {
    return jsonResponse(
      {
        error: {
          code: "lead_unavailable",
          message: "Formulir belum tersambung ke server penerima. Silakan kirim lewat email social@kuonstudio.com.",
        },
      },
      503
    );
  }

  const result = await postLeadWithRetry(inboundUrl, token, {
    name,
    email,
    whatsapp,
    message,
    source: source || "kuonstudio.com",
    page: page || "/",
  });
  if (!result.ok) {
    return jsonResponse(
      {
        error: {
          code: "lead_delivery_failed",
          message: "Server sedang sibuk. Silakan coba lagi sebentar atau kirim langsung ke social@kuonstudio.com.",
        },
      },
      503
    );
  }

  return jsonResponse({ ok: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/wa") {
      if (request.method !== "GET") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use GET." } }, 405);
      }
      return handleWaRedirect(request, env);
    }

    if (url.pathname === "/api/lead") {
      if (request.method !== "POST") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use POST." } }, 405);
      }
      return handleLeadSubmit(request, env);
    }

    if (url.pathname === "/api/kuon/health") {
      if (request.method !== "GET") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use GET." } }, 405);
      }
      return handleHealth(env);
    }

    if (url.pathname === "/api/kuon/chat") {
      if (request.method !== "POST") {
        return jsonResponse({ error: { code: "method_not_allowed", message: "Use POST." } }, 405);
      }
      return handleChat(request, env);
    }

    if (url.pathname.startsWith("/api/demo")) {
      const stub = env.CASE_BY_CASE.get(env.CASE_BY_CASE.idFromName("main"));
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
